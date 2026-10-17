const { COMPANIES } = require('../data/seed');
const { isAiEnabled, askAiForJson } = require('./ai');
const { computeSkillGap } = require('./analysis');

/* ============================ CAREER PREDICTION ============================ */

// Rule-based: derives a realistic timeline + 3-stage trajectory purely from
// the user's real skill-gap percentage against their target career.
function predictCareerRuleBased(userSkills, career) {
  const gap = computeSkillGap(userSkills, career.requiredSkills);
  const matchPct = gap.matchPct;

  let readiness, timeline;
  if (matchPct >= 80) { readiness = 'Job-ready now'; timeline = '0–2 months of interview prep'; }
  else if (matchPct >= 50) { readiness = 'Close, with focused upskilling'; timeline = '3–6 months'; }
  else if (matchPct >= 20) { readiness = 'Building toward it'; timeline = '6–12 months'; }
  else { readiness = 'Early stage — foundational learning needed'; timeline = '12+ months'; }

  const stages = [
    { stage: 'Entry-level', years: '0–2 yrs', focus: `Land a ${career.title} role, close remaining gaps: ${gap.missing.slice(0, 3).join(', ') || 'none — you\'re covered'}` },
    { stage: 'Mid-level', years: '2–5 yrs', focus: `Own larger projects independently, deepen ${career.requiredSkills.slice(0, 2).join(' & ')}, start mentoring juniors` },
    { stage: 'Senior-level', years: '5+ yrs', focus: `Lead architecture/strategy decisions, specialize, and mentor a team` },
  ];

  return {
    careerTitle: career.title,
    matchPct,
    readiness,
    timeline,
    missingSkills: gap.missing,
    stages,
    source: 'rule-based',
  };
}

async function predictCareer(userSkills, career) {
  const base = predictCareerRuleBased(userSkills, career);
  if (!isAiEnabled()) return base;
  try {
    const data = await askAiForJson({
      system: 'You are a career coach giving an honest, specific trajectory prediction for a student. Always respond with valid JSON only.',
      prompt: `Student's target career: ${career.title}
Skills they already have: ${userSkills.length ? userSkills.join(', ') : 'none recorded yet'}
Skills required for this career: ${career.requiredSkills.join(', ')}
Skills they're missing: ${base.missingSkills.join(', ') || 'none'}
Current skill match: ${base.matchPct}%

Give an honest, specific career trajectory prediction. Respond with JSON only:
{
  "readiness": "<short phrase, e.g. 'Job-ready now' or '6-12 months away'>",
  "timeline": "<specific realistic timeframe to become job-ready, e.g. '3-6 months'>",
  "narrative": "<2-3 sentences of specific, honest advice referencing their actual skills and gaps>"
}`,
      maxTokens: 650,
    });
    return {
      ...base,
      readiness: typeof data.readiness === 'string' ? data.readiness : base.readiness,
      timeline: typeof data.timeline === 'string' ? data.timeline : base.timeline,
      narrative: typeof data.narrative === 'string' ? data.narrative : null,
      source: 'ai',
    };
  } catch (err) {
    console.error('[ai] predictCareer fell back to rule-based:', err.message);
    return base;
  }
}

/* ============================ SALARY PREDICTION ============================ */

// Parses salary strings like "₹4.5–6.5 LPA" into { min, max } numbers.
function parseSalaryRange(str) {
  const match = str.match(/([\d.]+)\s*[–-]\s*([\d.]+)/);
  if (!match) return null;
  return { min: parseFloat(match[1]), max: parseFloat(match[2]) };
}

// Rule-based: builds a market range from real company salary data, weighted
// by how much each company's required skills overlap with the target career
// (a weighted average, not raw min/max — otherwise one loosely-related
// high-paying outlier company would blow out the whole range), then narrows
// it to a personal estimate based on the user's actual skill match.
function predictSalaryRuleBased(userSkills, career) {
  const gap = computeSkillGap(userSkills, career.requiredSkills);
  const matchPct = gap.matchPct;

  const pool = COMPANIES
    .map((c) => {
      const overlap = c.requiredSkills.filter((s) => career.requiredSkills.includes(s)).length;
      return { ...c, overlap, weight: overlap / career.requiredSkills.length, range: parseSalaryRange(c.salary) };
    })
    .filter((c) => c.overlap > 0 && c.range);

  const relevant = pool.length ? pool : COMPANIES.map((c) => ({ ...c, weight: 1, range: parseSalaryRange(c.salary) })).filter((c) => c.range);
  const totalWeight = relevant.reduce((sum, c) => sum + c.weight, 0) || relevant.length;

  const marketMin = +(relevant.reduce((sum, c) => sum + c.range.min * c.weight, 0) / totalWeight).toFixed(1);
  const marketMax = +(relevant.reduce((sum, c) => sum + c.range.max * c.weight, 0) / totalWeight).toFixed(1);
  const marketAvg = (marketMin + marketMax) / 2;

  // Personal estimate: interpolate within the market range based on skill match —
  // low match lands near the market floor, full match lands near the market ceiling.
  const t = Math.max(0, Math.min(1, matchPct / 100));
  const personalMin = +(marketMin + (marketAvg - marketMin) * t).toFixed(1);
  const personalMax = +(marketAvg + (marketMax - marketAvg) * t).toFixed(1);

  const topPaying = relevant.slice().sort((a, b) => b.range.max - a.range.max).slice(0, 3).map((c) => c.name);

  return {
    careerTitle: career.title,
    matchPct,
    currency: 'INR',
    unit: 'LPA',
    marketRange: { min: marketMin, max: marketMax },
    personalRange: { min: personalMin, max: personalMax },
    topPayingCompanies: topPaying,
    factors: [
      `Skill match to ${career.title}: ${matchPct}%`,
      gap.missing.length ? `Closing ${gap.missing.slice(0, 2).join(' & ')} would likely push you toward the top of this range` : 'You already meet all required skills for this range',
    ],
    source: 'rule-based',
  };
}

async function predictSalary(userSkills, career) {
  const base = predictSalaryRuleBased(userSkills, career);
  if (!isAiEnabled()) return base;
  try {
    const data = await askAiForJson({
      system: 'You are a compensation analyst giving a grounded salary estimate for an early-career candidate in India. Always respond with valid JSON only.',
      prompt: `Target career: ${career.title}
Skill match: ${base.matchPct}%
Market salary range for this career (from real company data): ₹${base.marketRange.min}–${base.marketRange.max} LPA
Computed personal estimate range: ₹${base.personalRange.min}–${base.personalRange.max} LPA
Top-paying companies for this role: ${base.topPayingCompanies.join(', ')}

Give a short, honest narrative explaining this estimate and what would move the candidate toward the top of the range. Respond with JSON only:
{"narrative": "<2-3 sentences, specific and honest, referencing the actual numbers above>"}`,
      maxTokens: 550,
    });
    return {
      ...base,
      narrative: typeof data.narrative === 'string' ? data.narrative : null,
      source: 'ai',
    };
  } catch (err) {
    console.error('[ai] predictSalary fell back to rule-based:', err.message);
    return base;
  }
}

module.exports = { predictCareer, predictCareerRuleBased, predictSalary, predictSalaryRuleBased };
