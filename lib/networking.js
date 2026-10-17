const { COMPANIES } = require('../data/seed');
const { matchPercent, computeSkillGap } = require('./analysis');
const { isAiEnabled, askAiForJson } = require('./ai');

// Generic, real communities/platforms grouped loosely by field — not fake,
// just genuinely useful starting points regardless of exact career title.
const GENERIC_COMMUNITIES = [
  { name: 'r/cscareerquestions', type: 'Community', note: 'Career advice, salary data, and interview experiences from real candidates.' },
  { name: 'LinkedIn alumni search', type: 'Platform', note: "Search your college's alumni on LinkedIn who work at your target companies — warm intros convert far better than cold ones." },
  { name: 'Local tech meetups (Meetup.com)', type: 'In-person', note: 'Search your city + your target skill (e.g. "Python", "Data Science") for regular meetups.' },
  { name: 'Company-hosted webinars/AMAs', type: 'Event', note: 'Target companies often run public tech talks — a great low-pressure way to ask questions and get noticed.' },
];

function networkingSuggestionsRuleBased(userSkills, career) {
  const gap = computeSkillGap(userSkills, career.requiredSkills);
  const ranked = COMPANIES
    .map((c) => ({ name: c.name, match: matchPercent(userSkills, c.requiredSkills) }))
    .sort((a, b) => b.match - a.match)
    .slice(0, 4);

  const searchStrings = ranked.slice(0, 3).map((c) => `site:linkedin.com/in "${career.title}" "${c.name}"`);

  const tips = [
    `Reach out to 2–3 people per week at your top-matching companies (${ranked.slice(0, 2).map((c) => c.name).join(', ')}) rather than mass-messaging — quality over volume.`,
    gap.missing.length
      ? `Mention you're actively closing the gap on ${gap.missing[0]} — recruiters respond well to demonstrated self-improvement, not just a finished skill set.`
      : `Lead with your strongest skill (${userSkills[0] || 'your top skill'}) — you already meet the bar for ${career.title} roles.`,
    'Comment thoughtfully on target companies\' engineers\' posts before DMing — it makes the eventual message feel warm, not cold.',
  ];

  return {
    careerTitle: career.title,
    topCompanies: ranked,
    linkedinSearchStrings: searchStrings,
    communities: GENERIC_COMMUNITIES,
    tips,
    source: 'rule-based',
  };
}

async function networkingSuggestions(userSkills, career) {
  const base = networkingSuggestionsRuleBased(userSkills, career);
  if (!isAiEnabled()) return base;
  try {
    const data = await askAiForJson({
      system: 'You are a career networking coach. Give specific, actionable networking advice, not generic platitudes. Always respond with valid JSON only.',
      prompt: `Student's target career: ${career.title}
Their top-matching companies (real computed match %): ${base.topCompanies.map((c) => `${c.name} (${c.match}%)`).join(', ')}
Skills they have: ${userSkills.length ? userSkills.join(', ') : 'none recorded yet'}

Give 3 specific, actionable networking tips tailored to this exact situation (not generic "network more" advice). Respond with JSON only:
{"tips": ["<tip 1>", "<tip 2>", "<tip 3>"]}`,
      maxTokens: 650,
    });
    const tips = Array.isArray(data.tips) && data.tips.length ? data.tips.filter((t) => typeof t === 'string') : base.tips;
    return { ...base, tips, source: 'ai' };
  } catch (err) {
    console.error('[ai] networkingSuggestions fell back to rule-based:', err.message);
    return base;
  }
}

module.exports = { networkingSuggestions, networkingSuggestionsRuleBased };
