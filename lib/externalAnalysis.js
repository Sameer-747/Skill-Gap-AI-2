const { isAiEnabled, askAiForJson } = require('./ai');
const { SKILL_DICTIONARY } = require('../data/seed');

/* ============================ LINKEDIN PROFILE ANALYSIS ============================ */
// LinkedIn blocks automated scraping, so this analyzes profile text the
// student pastes in themselves (About section, headline, experience bullets)
// — the same honest approach as resume analysis, just for a different text source.

function analyzeLinkedInRuleBased(rawText) {
  const text = rawText.toLowerCase();
  const wordCount = rawText.trim().split(/\s+/).filter(Boolean).length;

  const mentionedSkills = Object.keys(SKILL_DICTIONARY).filter((skill) =>
    SKILL_DICTIONARY[skill].some((syn) => text.includes(syn.toLowerCase()))
  );

  const checks = {
    'Sufficient Length': wordCount >= 80,
    'Has Measurable Achievements': /\d+%|\d+x\b|increased|reduced|improved|grew|achieved|led \d/i.test(rawText),
    'Mentions Real Skills': mentionedSkills.length >= 2,
    'Has a Clear Headline/Summary': /\b(i am|i'm|aspiring|passionate|experienced|specializ)/i.test(rawText),
    'Action-Oriented Language': /\b(built|led|designed|shipped|launched|managed|created|developed|drove)\b/i.test(rawText),
    'Not Just Job Titles': wordCount > 30,
  };

  const passCount = Object.values(checks).filter(Boolean).length;
  const score = Math.round((passCount / Object.keys(checks).length) * 100);

  const suggestions = [];
  if (!checks['Has Measurable Achievements']) suggestions.push('Add quantified results (e.g. "reduced load time by 30%") — recruiters skim for numbers.');
  if (!checks['Mentions Real Skills']) suggestions.push('Explicitly name your key technical skills — LinkedIn search relies heavily on keyword matching.');
  if (!checks['Action-Oriented Language']) suggestions.push('Start bullet points with strong action verbs (Built, Led, Designed) instead of passive descriptions.');
  if (!checks['Sufficient Length']) suggestions.push('Your About section is thin — aim for 3-5 sentences that tell a specific story, not just a title list.');
  if (suggestions.length === 0) suggestions.push('Strong profile — keep it updated as you finish new projects.');

  return { score, checks, suggestions, mentionedSkills, wordCount, source: 'rule-based' };
}

async function analyzeLinkedIn(rawText) {
  if (!isAiEnabled()) return analyzeLinkedInRuleBased(rawText);
  try {
    const data = await askAiForJson({
      system: 'You are an expert LinkedIn profile reviewer for early-career tech candidates. Always respond with valid JSON only.',
      prompt: `Review this LinkedIn profile text (headline/about/experience pasted by the student) and evaluate it honestly, referencing what's actually written:
"""
${rawText.slice(0, 6000)}
"""

Respond with JSON only:
{
  "score": <integer 0-100>,
  "suggestions": [<3-5 specific, actionable suggestions referencing the actual text>]
}`,
      maxTokens: 600,
    });
    const base = analyzeLinkedInRuleBased(rawText);
    const score = Number.isFinite(data.score) ? Math.max(0, Math.min(100, Math.round(data.score))) : base.score;
    const suggestions = Array.isArray(data.suggestions) && data.suggestions.length ? data.suggestions : base.suggestions;
    return { ...base, score, suggestions, source: 'ai' };
  } catch (err) {
    console.error('[ai] analyzeLinkedIn fell back to rule-based:', err.message);
    return analyzeLinkedInRuleBased(rawText);
  }
}

/* ============================ GITHUB ANALYSIS ============================ */
// Real data via GitHub's public REST API (no auth required for public
// profiles, subject to GitHub's unauthenticated rate limit of 60 req/hr).

async function fetchGitHubProfile(username) {
  const headers = { 'User-Agent': 'SkillGap-AI-App', Accept: 'application/vnd.github+json' };

  const userRes = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, { headers });
  if (userRes.status === 404) throw new Error(`GitHub user "${username}" not found`);
  if (userRes.status === 403) throw new Error('GitHub API rate limit exceeded — try again in a few minutes');
  if (!userRes.ok) throw new Error(`GitHub API error: ${userRes.status}`);
  const user = await userRes.json();

  const reposRes = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`, { headers });
  if (!reposRes.ok) throw new Error(`GitHub API error fetching repos: ${reposRes.status}`);
  const repos = await reposRes.json();

  const ownRepos = Array.isArray(repos) ? repos.filter((r) => !r.fork) : [];
  const languageCounts = {};
  let totalStars = 0;
  let mostStarred = null;
  for (const r of ownRepos) {
    if (r.language) languageCounts[r.language] = (languageCounts[r.language] || 0) + 1;
    totalStars += r.stargazers_count || 0;
    if (!mostStarred || (r.stargazers_count || 0) > (mostStarred.stargazers_count || 0)) mostStarred = r;
  }
  const topLanguages = Object.entries(languageCounts).sort((a, b) => b[1] - a[1]).map(([lang]) => lang);

  const sixMonthsAgo = Date.now() - 1000 * 60 * 60 * 24 * 182;
  const recentlyActive = ownRepos.some((r) => new Date(r.pushed_at || r.updated_at).getTime() > sixMonthsAgo);
  const withDescription = ownRepos.filter((r) => r.description && r.description.trim()).length;

  return {
    username: user.login,
    name: user.name,
    bio: user.bio,
    avatarUrl: user.avatar_url,
    publicRepos: user.public_repos,
    followers: user.followers,
    following: user.following,
    createdAt: user.created_at,
    ownRepoCount: ownRepos.length,
    topLanguages,
    totalStars,
    mostStarredRepo: mostStarred ? { name: mostStarred.name, stars: mostStarred.stargazers_count, url: mostStarred.html_url } : null,
    recentlyActive,
    reposWithDescriptionPct: ownRepos.length ? Math.round((withDescription / ownRepos.length) * 100) : 0,
  };
}

function analyzeGitHubRuleBased(stats) {
  const checks = {
    'Has Bio': !!(stats.bio && stats.bio.trim()),
    '5+ Public Repos': stats.publicRepos >= 5,
    'Active in Last 6 Months': stats.recentlyActive,
    'Multiple Languages': stats.topLanguages.length >= 2,
    'Has Starred Work': stats.totalStars > 0,
    'Repos Have Descriptions': stats.reposWithDescriptionPct >= 50,
  };
  const passCount = Object.values(checks).filter(Boolean).length;
  const score = Math.round((passCount / Object.keys(checks).length) * 100);

  const suggestions = [];
  if (!checks['Has Bio']) suggestions.push('Add a bio to your GitHub profile — it\'s prime real estate recruiters check first.');
  if (!checks['5+ Public Repos']) suggestions.push('Push more of your work publicly — even small, finished projects show consistency.');
  if (!checks['Active in Last 6 Months']) suggestions.push('Your activity looks stale — commit something, even a small update, to show you\'re actively building.');
  if (!checks['Repos Have Descriptions']) suggestions.push('Add a one-line description to each repo — it\'s the first thing a visitor reads.');
  if (!checks['Has Starred Work']) suggestions.push('Pin your best 2-3 repos and polish their READMEs to earn stars and make a strong first impression.');
  if (suggestions.length === 0) suggestions.push('Strong GitHub presence — keep shipping and keep repos documented.');

  return { checks, score, suggestions, source: 'rule-based' };
}

async function analyzeGitHub(stats) {
  if (!isAiEnabled()) return analyzeGitHubRuleBased(stats);
  try {
    const data = await askAiForJson({
      system: 'You are a technical recruiter reviewing a GitHub profile for signal quality. Always respond with valid JSON only.',
      prompt: `GitHub profile data (real, fetched from the GitHub API):
Username: ${stats.username}
Bio: ${stats.bio || 'none'}
Public repos: ${stats.publicRepos} (${stats.ownRepoCount} non-fork)
Top languages: ${stats.topLanguages.slice(0, 5).join(', ') || 'none detected'}
Total stars across repos: ${stats.totalStars}
Most starred repo: ${stats.mostStarredRepo ? `${stats.mostStarredRepo.name} (${stats.mostStarredRepo.stars} stars)` : 'none'}
Recently active (last 6 months): ${stats.recentlyActive}
% of repos with a description: ${stats.reposWithDescriptionPct}%

Give an honest assessment of what this profile signals to a recruiter. Respond with JSON only:
{"score": <0-100>, "suggestions": [<3-4 specific, actionable suggestions>]}`,
      maxTokens: 500,
    });
    const base = analyzeGitHubRuleBased(stats);
    const score = Number.isFinite(data.score) ? Math.max(0, Math.min(100, Math.round(data.score))) : base.score;
    const suggestions = Array.isArray(data.suggestions) && data.suggestions.length ? data.suggestions : base.suggestions;
    return { ...base, score, suggestions, source: 'ai' };
  } catch (err) {
    console.error('[ai] analyzeGitHub fell back to rule-based:', err.message);
    return analyzeGitHubRuleBased(stats);
  }
}

/* ============================ PORTFOLIO WEBSITE ANALYSIS ============================ */
// Real fetch + lightweight parse of the given URL's actual HTML — no headless
// browser, so JS-rendered SPAs will show less text, which is itself a real signal.

function stripHtml(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchPortfolioSite(rawUrl) {
  let url = rawUrl.trim();
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;

  let res;
  try {
    res = await fetch(url, { headers: { 'User-Agent': 'SkillGap-AI-App' }, signal: AbortSignal.timeout(10000) });
  } catch (err) {
    throw new Error(`Could not reach ${url}: ${err.message}`);
  }
  if (!res.ok) throw new Error(`Site responded with status ${res.status}`);
  const html = await res.text();

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const descMatch = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i);
  const viewportMatch = /<meta[^>]+name=["']viewport["']/i.test(html);
  const text = stripHtml(html);
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  const hasContactInfo = /mailto:|linkedin\.com|github\.com/i.test(html);
  const hasProjectsSection = /\b(project|portfolio|work|case stud)/i.test(text);

  return {
    url,
    title: titleMatch ? titleMatch[1].trim() : null,
    description: descMatch ? descMatch[1].trim() : null,
    hasViewportMeta: viewportMatch,
    wordCount,
    hasContactInfo,
    hasProjectsSection,
    textSample: text.slice(0, 4000),
  };
}

function analyzePortfolioRuleBased(page) {
  const checks = {
    'Has Page Title': !!page.title,
    'Has Meta Description': !!page.description,
    'Mobile-Friendly Meta Tag': page.hasViewportMeta,
    'Has Visible Content': page.wordCount > 100,
    'Has Contact Info': page.hasContactInfo,
    'Has a Projects/Work Section': page.hasProjectsSection,
  };
  const passCount = Object.values(checks).filter(Boolean).length;
  const score = Math.round((passCount / Object.keys(checks).length) * 100);

  const suggestions = [];
  if (!checks['Has Page Title']) suggestions.push('Add a descriptive <title> tag — it\'s what shows up in browser tabs and search results.');
  if (!checks['Has Meta Description']) suggestions.push('Add a meta description — it\'s the snippet recruiters see when your site is shared or searched.');
  if (!checks['Mobile-Friendly Meta Tag']) suggestions.push('Add a viewport meta tag so your site renders properly on mobile — many recruiters browse on their phones.');
  if (!checks['Has Visible Content']) suggestions.push('Your page has very little crawlable text — if it\'s a JS-heavy SPA, consider server-rendering key content for both SEO and quick skimmability.');
  if (!checks['Has Contact Info']) suggestions.push('Make it easy to reach you — add a visible email, LinkedIn, or GitHub link.');
  if (!checks['Has a Projects/Work Section']) suggestions.push('Add a clear projects/work section — that\'s the first thing recruiters look for on a portfolio site.');
  if (suggestions.length === 0) suggestions.push('Solid portfolio fundamentals — keep it updated with your latest work.');

  return { checks, score, suggestions, source: 'rule-based' };
}

async function analyzePortfolio(page) {
  if (!isAiEnabled()) return analyzePortfolioRuleBased(page);
  try {
    const data = await askAiForJson({
      system: 'You are reviewing a candidate\'s portfolio website for how well it presents them to recruiters. Always respond with valid JSON only.',
      prompt: `Portfolio site data (real, fetched from the live URL):
URL: ${page.url}
Title: ${page.title || 'none'}
Meta description: ${page.description || 'none'}
Word count of visible text: ${page.wordCount}
Has contact info (email/LinkedIn/GitHub link): ${page.hasContactInfo}
Has a projects/work section: ${page.hasProjectsSection}
Sample of visible page text: """${page.textSample.slice(0, 1500)}"""

Give an honest assessment. Respond with JSON only:
{"score": <0-100>, "suggestions": [<3-4 specific, actionable suggestions>]}`,
      maxTokens: 500,
    });
    const base = analyzePortfolioRuleBased(page);
    const score = Number.isFinite(data.score) ? Math.max(0, Math.min(100, Math.round(data.score))) : base.score;
    const suggestions = Array.isArray(data.suggestions) && data.suggestions.length ? data.suggestions : base.suggestions;
    return { ...base, score, suggestions, source: 'ai' };
  } catch (err) {
    console.error('[ai] analyzePortfolio fell back to rule-based:', err.message);
    return analyzePortfolioRuleBased(page);
  }
}

module.exports = {
  analyzeLinkedIn, analyzeLinkedInRuleBased,
  fetchGitHubProfile, analyzeGitHub, analyzeGitHubRuleBased,
  fetchPortfolioSite, analyzePortfolio, analyzePortfolioRuleBased,
};
