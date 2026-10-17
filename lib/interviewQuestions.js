// Builds a real, role-aware mock interview question set — structured the
// way an actual interview is run (opening -> two technical questions
// specific to the candidate's target role -> one behavioral/situational
// question -> a closing question), not a flat list of generic trivia.
// AI-powered (with a genuine rule-based fallback from data/seed.js's
// INTERVIEW_QUESTION_BANK) — same pattern as buildResume/scoreInterviewAnswer
// elsewhere in this app: never fabricated, always degrades gracefully.

const { isAiEnabled, askAiForJson } = require('./ai');
const { INTERVIEW_QUESTION_BANK } = require('../data/seed');

const VALID_TYPES = ['intro', 'technical', 'behavioral', 'closing'];

function ruleBasedQuestions(career) {
  const bank = career && INTERVIEW_QUESTION_BANK[career.id];
  return bank || INTERVIEW_QUESTION_BANK.general;
}

async function buildQuestions(career) {
  const fallback = ruleBasedQuestions(career);
  if (!isAiEnabled()) return { questions: fallback, source: 'rule-based' };

  try {
    const roleLine = career
      ? `The candidate is targeting the role: ${career.title}. Their core skills for this role should be: ${career.requiredSkills.join(', ')}.`
      : 'The candidate has not picked a specific target role yet — ask general early-career software/tech questions.';

    const data = await askAiForJson({
      system: 'You are a senior technical interviewer designing a realistic mock interview for an early-career candidate. Always respond with valid JSON only.',
      prompt: `${roleLine}

Design a 5-question mock interview structured exactly like a real one:
1. One opening/intro question ("tell me about yourself" style).
2. Two technical questions genuinely specific to the target role above (not generic trivia).
3. One behavioral/situational question (e.g. a challenge, conflict, or teamwork story).
4. One closing question (e.g. inviting the candidate to ask questions, or a wrap-up prompt).

For each question, give: the question text, 4-6 keywords a strong real answer would naturally include, and a one-sentence "tip" describing what a strong answer covers.

Respond with JSON only:
{"questions":[{"type":"intro|technical|behavioral|closing","q":"<question text>","keywords":["...","..."],"tip":"<one sentence>"}]}`,
      maxTokens: 1000,
    });

    const raw = Array.isArray(data.questions) ? data.questions : [];
    const questions = raw
      .filter((q) => q && typeof q.q === 'string' && q.q.trim())
      .map((q) => ({
        type: VALID_TYPES.includes(q.type) ? q.type : 'technical',
        q: q.q.trim(),
        keywords: Array.isArray(q.keywords) ? q.keywords.filter((k) => typeof k === 'string' && k.trim()).slice(0, 8) : [],
        tip: typeof q.tip === 'string' && q.tip.trim() ? q.tip.trim() : null,
      }));

    // Too few usable questions (malformed AI response) — fall back rather
    // than running a half-built mock interview.
    if (questions.length < 3) return { questions: fallback, source: 'rule-based' };

    return { questions, source: 'ai' };
  } catch (err) {
    console.error('[ai] buildQuestions fell back to rule-based:', err.message);
    return { questions: fallback, source: 'rule-based' };
  }
}

module.exports = { buildQuestions, ruleBasedQuestions };
