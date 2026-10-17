const { SKILL_DICTIONARY } = require('../data/seed');
const { isAiEnabled, askAiForJson } = require('./ai');

const KNOWN_SKILLS = Object.keys(SKILL_DICTIONARY);

/* ============================ SKILL EXTRACTION ============================ */

// Rule-based fallback: match resume text against a fixed skill dictionary.
function extractSkillsRuleBased(rawText) {
  const text = ` ${rawText.toLowerCase()} `;
  const found = [];
  for (const [skill, synonyms] of Object.entries(SKILL_DICTIONARY)) {
    if (synonyms.some((syn) => text.includes(syn.toLowerCase()))) {
      found.push(skill);
    }
  }
  return found;
}

// AI-powered: The AI model reads the resume text and extracts skills, preferring
// the app's canonical skill names so downstream gap/roadmap matching still
// works, but also picking up real-world skills the dictionary doesn't know.
async function extractSkills(rawText) {
  if (!isAiEnabled()) return extractSkillsRuleBased(rawText);
  try {
    const data = await askAiForJson({
      system: 'You extract technical/professional skills from resume text. Always respond with valid JSON only, no prose.',
      prompt: `Known skill vocabulary (use these exact spellings when a match applies): ${KNOWN_SKILLS.join(', ')}.

Resume text:
"""
${rawText.slice(0, 6000)}
"""

Extract every skill genuinely demonstrated or listed in this resume. For skills that match the known vocabulary above, use the exact spelling from that list. You may also include other real technical/professional skills not in that list, using standard capitalized names (e.g. "Kubernetes", "Adobe Photoshop").

Respond with JSON only: {"skills": ["...", "..."]}`,
      maxTokens: 512,
    });
    const skills = Array.isArray(data.skills) ? data.skills.filter((s) => typeof s === 'string' && s.trim()) : [];
    return skills.length ? Array.from(new Set(skills)) : extractSkillsRuleBased(rawText);
  } catch (err) {
    console.error('[ai] extractSkills fell back to rule-based:', err.message);
    return extractSkillsRuleBased(rawText);
  }
}

/* ============================ RESUME ANALYSIS ============================ */

// Rule-based fallback — genuine heuristic checks against the extracted text.
function analyzeResumeRuleBased(rawText) {
  const text = rawText.toLowerCase();
  const wordCount = rawText.trim().split(/\s+/).filter(Boolean).length;

  const hasSection = (labels) => labels.some((l) => text.includes(l));

  const checks = {
    'Resume Format': wordCount > 80 && wordCount < 1200,
    'ATS Friendly': !/(table|<tab>)/.test(text) && wordCount > 0,
    'Grammar': !/(\bi\b\s+is\b)|(\bteh\b)/.test(text),
    'Skills Section': hasSection(['skills', 'technical skills', 'core competencies']),
    'Education Section': hasSection(['education', 'university', 'college', 'b.tech', 'bachelor']),
    'Projects Section': hasSection(['project', 'projects']),
    'Contact Info': /[\w.+-]+@[\w-]+\.[a-z]{2,}/i.test(rawText),
    'Measurable Achievements': /\d+%|\d+x\b|increased|reduced|improved|achieved/i.test(rawText),
    'GitHub / Portfolio Link': /github\.com|portfolio|linkedin\.com/i.test(rawText),
  };

  const passCount = Object.values(checks).filter(Boolean).length;
  const total = Object.keys(checks).length;
  const score = Math.round((passCount / total) * 100);

  const suggestions = [];
  if (!checks['Measurable Achievements']) suggestions.push('Add measurable achievements (e.g. "improved accuracy by 12%").');
  if (!checks['GitHub / Portfolio Link']) suggestions.push('Add a GitHub or portfolio link so recruiters can see your work.');
  if (!checks['Projects Section']) suggestions.push('Add a dedicated Projects section describing what you built and the impact.');
  if (!checks['Skills Section']) suggestions.push('Add a clear Skills section listing your technical competencies.');
  if (!checks['Contact Info']) suggestions.push('Make sure a professional email address is visible on your resume.');
  if (wordCount < 80) suggestions.push('Your resume looks quite short — add more detail on your projects and experience.');
  if (wordCount > 1200) suggestions.push('Your resume is quite long — aim to tighten it to 1 page for early-career roles.');
  if (suggestions.length === 0) suggestions.push('Strong resume overall — keep it updated as you finish new projects.');

  return { score, checks, suggestions, wordCount, source: 'rule-based' };
}

const RESUME_CHECK_KEYS = [
  'Resume Format', 'ATS Friendly', 'Grammar', 'Skills Section', 'Education Section',
  'Projects Section', 'Contact Info', 'Measurable Achievements', 'GitHub / Portfolio Link',
];

// AI-powered: The AI model reads the actual resume and gives real qualitative
// judgment instead of keyword heuristics.
async function analyzeResume(rawText) {
  const wordCount = rawText.trim().split(/\s+/).filter(Boolean).length;
  if (!isAiEnabled()) return analyzeResumeRuleBased(rawText);
  try {
    const data = await askAiForJson({
      system: 'You are an expert technical resume reviewer for early-career software/data roles. Always respond with valid JSON only, no prose outside the JSON.',
      prompt: `Review this resume and evaluate it honestly and specifically (reference what's actually in it, not generic advice).

Resume text:
"""
${rawText.slice(0, 8000)}
"""

Respond with JSON only, exactly this shape:
{
  "score": <integer 0-100, overall resume quality for early-career technical roles>,
  "checks": {
    "Resume Format": <boolean, well-structured and appropriately concise>,
    "ATS Friendly": <boolean, plain text extractable, no weird formatting artifacts>,
    "Grammar": <boolean, no obvious grammar/spelling issues>,
    "Skills Section": <boolean, has a clear skills section>,
    "Education Section": <boolean, has education info>,
    "Projects Section": <boolean, has project descriptions>,
    "Contact Info": <boolean, has an email or other contact info>,
    "Measurable Achievements": <boolean, has quantified impact e.g. percentages/numbers>,
    "GitHub / Portfolio Link": <boolean, links to GitHub/portfolio/LinkedIn>
  },
  "suggestions": [<3-5 specific, actionable suggestions referencing the actual resume content>]
}`,
      maxTokens: 1024,
    });
    const checks = {};
    for (const key of RESUME_CHECK_KEYS) checks[key] = !!(data.checks && data.checks[key]);
    const score = Number.isFinite(data.score) ? Math.max(0, Math.min(100, Math.round(data.score))) : 0;
    const suggestions = Array.isArray(data.suggestions) && data.suggestions.length ? data.suggestions : ['Resume reviewed — no specific issues flagged.'];
    return { score, checks, suggestions, wordCount, source: 'ai' };
  } catch (err) {
    console.error('[ai] analyzeResume fell back to rule-based:', err.message);
    return analyzeResumeRuleBased(rawText);
  }
}

/* ============================ SKILL GAP / ROADMAP / MATCH (pure, no AI needed) ============================ */

function computeSkillGap(userSkills, requiredSkills) {
  const have = requiredSkills.filter((s) => userSkills.includes(s));
  const missing = requiredSkills.filter((s) => !userSkills.includes(s));
  return { have, missing, matchPct: requiredSkills.length ? Math.round((have.length / requiredSkills.length) * 100) : 0 };
}

// A skill's state: 'have' (already in the user's real skill set), 'started'
// (they've actually clicked into Study Resources for it — a live, real
// signal, not assumed), or 'not-started' (untouched). Progress is no longer
// just "do you have the skill" — it credits real engagement too.
const STATE_SCORE = { have: 100, started: 50, 'not-started': 0 };

function skillState(skill, userSkills, startedSkills) {
  if (userSkills.includes(skill)) return 'have';
  if (startedSkills.has(skill)) return 'started';
  return 'not-started';
}

function generateRoadmap(requiredSkills, userSkills = [], startedSkills = new Set()) {
  const rank = { have: 0, started: 1, 'not-started': 2 };
  const ordered = [...requiredSkills].sort((a, b) => {
    return rank[skillState(a, userSkills, startedSkills)] - rank[skillState(b, userSkills, startedSkills)];
  });

  const months = [];
  for (let i = 0; i < ordered.length; i += 2) {
    const chunk = ordered.slice(i, i + 2);
    const focusStates = chunk.map((s) => ({ skill: s, state: skillState(s, userSkills, startedSkills) }));
    const avgScore = focusStates.length
      ? focusStates.reduce((sum, f) => sum + STATE_SCORE[f.state], 0) / focusStates.length
      : 0;
    months.push({
      month: `Month ${months.length + 1}`,
      focus: chunk,
      focusStates,
      progress: Math.round(avgScore),
    });
  }
  if (months.length === 0) {
    months.push({
      month: 'Month 1',
      focus: ['Deepen existing skills', 'Build a capstone project'],
      focusStates: [],
      progress: 0,
    });
  }
  return months;
}

function matchPercent(userSkills, requiredSkills) {
  if (!requiredSkills.length) return 0;
  const overlap = requiredSkills.filter((s) => userSkills.includes(s)).length;
  return Math.round((overlap / requiredSkills.length) * 100);
}

/* ============================ MOCK INTERVIEW SCORING ============================ */

// Rule-based fallback: scores derived from measurable properties of the answer.
function scoreInterviewAnswerRuleBased(answer, keywords = []) {
  const text = (answer || '').toLowerCase();
  const words = text.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  const lengthScore = Math.max(0, Math.min(100, Math.round((wordCount / 60) * 100)));
  const keywordHits = keywords.filter((k) => text.includes(k.toLowerCase())).length;
  const keywordScore = keywords.length ? Math.round((keywordHits / keywords.length) * 100) : 50;
  const fillerWords = (text.match(/\b(um|uh|like|basically|actually)\b/g) || []).length;
  const fillerPenalty = Math.min(20, fillerWords * 5);

  const communication = Math.max(0, Math.min(100, Math.round(lengthScore * 0.6 + 40) - fillerPenalty));
  const technical = Math.max(0, Math.min(100, keywordScore));
  const confidence = Math.max(0, Math.min(100, Math.round((communication + technical) / 2) - fillerPenalty / 2));
  const overall = Math.round((communication + technical + confidence) / 3);

  return { confidence, communication, technical, overall, feedback: null, source: 'rule-based' };
}

// AI-powered: The AI model evaluates the actual answer to the actual question.
async function scoreInterviewAnswer(question, answer, keywords = []) {
  if (!isAiEnabled()) return scoreInterviewAnswerRuleBased(answer, keywords);
  try {
    const data = await askAiForJson({
      system: 'You are an experienced technical interview coach evaluating a candidate practice answer. Always respond with valid JSON only.',
      prompt: `Interview question: "${question}"

Candidate's answer:
"""
${answer.slice(0, 3000)}
"""

Score this answer honestly on a 0-100 scale for each dimension, then give one sentence of specific, constructive feedback referencing the actual answer content.

Respond with JSON only:
{"confidence": <0-100>, "communication": <0-100>, "technical": <0-100>, "overall": <0-100, roughly the average>, "feedback": "<one specific, constructive sentence>"}`,
      maxTokens: 650,
    });
    const clamp = (v) => Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
    return {
      confidence: clamp(data.confidence),
      communication: clamp(data.communication),
      technical: clamp(data.technical),
      overall: clamp(data.overall),
      feedback: typeof data.feedback === 'string' ? data.feedback : null,
      source: 'ai',
    };
  } catch (err) {
    console.error('[ai] scoreInterviewAnswer fell back to rule-based:', err.message);
    return scoreInterviewAnswerRuleBased(answer, keywords);
  }
}

module.exports = {
  extractSkills, extractSkillsRuleBased,
  analyzeResume, analyzeResumeRuleBased,
  computeSkillGap, generateRoadmap, matchPercent,
  scoreInterviewAnswer, scoreInterviewAnswerRuleBased,
};
