const { isAiEnabled, askAiForJson } = require('./ai');

/* ============================ GITHUB REPO GROUNDING (optional) ============================ */
// If the student includes a GitHub repo link with their submission, we pull
// real repo metadata (and README text) from GitHub's public API to ground
// the review in actual project content, not just their self-description.

function parseGithubRepoUrl(input) {
  const cleaned = (input || '').trim().replace(/\.git$/, '').replace(/\/$/, '');
  const match = cleaned.match(/github\.com\/([^\/\s]+)\/([^\/\s]+)/i) || cleaned.match(/^([^\/\s]+)\/([^\/\s]+)$/);
  if (!match) throw new Error('Could not parse a GitHub owner/repo from that URL');
  return { owner: match[1], repo: match[2] };
}

async function fetchGithubRepoInfo(url) {
  const { owner, repo } = parseGithubRepoUrl(url);
  const headers = { 'User-Agent': 'SkillGap-AI-App', Accept: 'application/vnd.github+json' };

  const repoRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers });
  if (repoRes.status === 404) throw new Error(`GitHub repo "${owner}/${repo}" not found (is it public?)`);
  if (repoRes.status === 403) throw new Error('GitHub API rate limit exceeded — try again in a few minutes');
  if (!repoRes.ok) throw new Error(`GitHub API error: ${repoRes.status}`);
  const data = await repoRes.json();

  let readmeExcerpt = null;
  try {
    const readmeRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/readme`, {
      headers: { ...headers, Accept: 'application/vnd.github.raw' },
    });
    if (readmeRes.ok) readmeExcerpt = (await readmeRes.text()).slice(0, 2000);
  } catch (e) { /* README is optional context — fine if it's missing or fails */ }

  return {
    name: data.name,
    fullName: data.full_name,
    description: data.description,
    language: data.language,
    stars: data.stargazers_count,
    url: data.html_url,
    readmeExcerpt,
  };
}

/* ============================ PROJECT SUBMISSION REVIEW ============================ */

const EVIDENCE_WORDS = {
  approach: /\b(built|implemented|used|designed|created|developed|approach|process|structured)\b/i,
  reflection: /\b(challenge|difficult|learned|improved|debug|struggled|iterat)\b/i,
  outcome: /\b(result|outcome|achieved|works|completed|deployed|working|final)\b/i,
};

function tagCoverage(text, tags) {
  const lower = text.toLowerCase();
  const mentioned = tags.filter((t) => lower.includes(t.toLowerCase()));
  return { mentioned, pct: tags.length ? mentioned.length / tags.length : 1 };
}

function reviewProjectRuleBased({ project, submissionText, repoInfo }) {
  const wordCount = submissionText.trim().split(/\s+/).filter(Boolean).length;
  const coverage = tagCoverage(submissionText, project.tags);

  const checks = {
    'Explains What Was Built': wordCount >= 40,
    'Mentions Expected Technologies': coverage.pct >= 0.5,
    'Describes Approach or Process': EVIDENCE_WORDS.approach.test(submissionText),
    'Mentions Challenges or Learnings': EVIDENCE_WORDS.reflection.test(submissionText),
    'Includes a Result or Outcome': EVIDENCE_WORDS.outcome.test(submissionText),
  };
  if (repoInfo) checks['Linked a Real GitHub Repo'] = true;

  const passCount = Object.values(checks).filter(Boolean).length;
  const score = Math.round((passCount / Object.keys(checks).length) * 100);

  const suggestions = [];
  if (!checks['Explains What Was Built']) suggestions.push('Write a bit more about what you actually built — a couple of sentences isn\'t enough for a reviewer to evaluate.');
  if (!checks['Mentions Expected Technologies']) suggestions.push(`This project is meant to use ${project.tags.join(', ')} — mention how you used them specifically.`);
  if (!checks['Describes Approach or Process']) suggestions.push('Describe your approach — how did you structure or build the solution?');
  if (!checks['Mentions Challenges or Learnings']) suggestions.push('Mention a challenge you ran into and how you solved it — this is what recruiters actually want to hear about.');
  if (!checks['Includes a Result or Outcome']) suggestions.push('Wrap up with the outcome — does it work end-to-end? What\'s the final result?');
  if (!repoInfo) suggestions.push('Link a public GitHub repo with your code for a much stronger, more verifiable review.');
  if (suggestions.length === 0) suggestions.push('Strong submission — clear, specific, and grounded in real work.');

  return { score, checks, suggestions, source: 'rule-based' };
}

async function reviewProject({ project, submissionText, repoInfo }) {
  const fallback = reviewProjectRuleBased({ project, submissionText, repoInfo });
  if (!isAiEnabled()) return fallback;
  try {
    const repoContext = repoInfo
      ? `\n\nThe student also linked a real public GitHub repo (fetched via the GitHub API, not self-reported):
Repo: ${repoInfo.fullName}
Description: ${repoInfo.description || 'none'}
Primary language: ${repoInfo.language || 'unknown'}
Stars: ${repoInfo.stars}
README excerpt: """${(repoInfo.readmeExcerpt || 'no README found').slice(0, 1200)}"""`
      : '\n\nNo GitHub repo was linked — evaluate based on the written description only.';

    const data = await askAiForJson({
      system: 'You are an experienced engineering mentor reviewing a student\'s self-reported project submission. You are evaluating the QUALITY AND SPECIFICITY of their explanation (and real repo data if given) — you cannot execute their code, so never claim to have verified correctness you cannot see. Be honest, specific, and encouraging but not falsely generous. Always respond with valid JSON only.',
      prompt: `Expected project: "${project.name}" — ${project.desc}
Expected technologies: ${project.tags.join(', ')}

Student's submission (their own description of what they built):
"""
${submissionText.slice(0, 3000)}
"""${repoContext}

Evaluate how well this submission demonstrates a genuine, complete implementation matching the expected project scope. Respond with JSON only:
{
  "score": <integer 0-100>,
  "checks": {
    "Explains What Was Built": <boolean>,
    "Mentions Expected Technologies": <boolean>,
    "Describes Approach or Process": <boolean>,
    "Mentions Challenges or Learnings": <boolean>,
    "Includes a Result or Outcome": <boolean>${repoInfo ? ',\n    "Linked a Real GitHub Repo": true' : ''}
  },
  "suggestions": [<3-4 specific, actionable suggestions referencing the actual submission>]
}`,
      maxTokens: 600,
    });

    const checks = {};
    for (const key of Object.keys(fallback.checks)) checks[key] = data.checks && key in data.checks ? !!data.checks[key] : fallback.checks[key];
    const score = Number.isFinite(data.score) ? Math.max(0, Math.min(100, Math.round(data.score))) : fallback.score;
    const suggestions = Array.isArray(data.suggestions) && data.suggestions.length ? data.suggestions.filter((s) => typeof s === 'string') : fallback.suggestions;

    return { score, checks, suggestions, source: 'ai' };
  } catch (err) {
    console.error('[ai] reviewProject fell back to rule-based:', err.message);
    return fallback;
  }
}

module.exports = { reviewProject, reviewProjectRuleBased, fetchGithubRepoInfo, parseGithubRepoUrl };
