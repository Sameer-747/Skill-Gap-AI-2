const { isAiEnabled, askAiForJson } = require('./ai');

const PASS_THRESHOLD = 0.6; // practice quiz — informational, no hard gate

// Picks a real difficulty level from signals the app actually has about this
// student and this skill, instead of guessing:
//  - 'advanced'     — the skill is already in their verified/declared "Have"
//                      list (Skill Gap / Roadmap), so a beginner quiz would
//                      be pointless.
//  - 'intermediate' — they've genuinely clicked into a study resource for
//                      this skill before (skill_engagement), so they've
//                      started but haven't verified it yet.
//  - 'beginner'      — no signal they've touched this skill yet.
function pickLevel({ hasSkill, engaged }) {
  if (hasSkill) return 'advanced';
  if (engaged) return 'intermediate';
  return 'beginner';
}

const LEVEL_BRIEF = {
  beginner: 'The student is just starting out with this skill and has not engaged with study material for it yet. Focus on foundational, introductory concepts — nothing that assumes prior exposure.',
  intermediate: 'The student has already been studying this skill (watched/read real material) but has not yet verified mastery. Mix foundational checks with some everyday-practical questions a working learner would face.',
  advanced: 'The student already claims to know this skill well (it is in their verified "Have" list). Test real depth — practical scenarios, common gotchas, and non-trivial understanding, not just definitions.',
};

// A real, freshly-generated 15-20 question practice quiz — same "never fake
// a quiz" principle as lib/skillQuiz.js: there's no honest static bank to
// fall back to, so when AI is off this returns null and the frontend shows
// an honest "unavailable" state instead of fabricating questions.
async function generatePracticeQuiz(skill, level) {
  if (!isAiEnabled()) return null;
  try {
    const data = await askAiForJson({
      system: 'You write real, accurate multiple-choice practice quizzes calibrated to a specific difficulty level. Every question must have exactly one clearly correct answer and a short factual explanation. Respond with JSON only.',
      prompt: `Create an 18-question multiple-choice practice quiz testing real understanding of "${skill}", calibrated to this student: ${LEVEL_BRIEF[level]}

Requirements: exactly 4 options per question, one correct answer, a 1-sentence explanation of why the correct answer is right (shown to the student after they submit, so it must be genuinely educational). Cover a good spread of the subject — don't repeat the same narrow topic across many questions. Be accurate and specific to "${skill}" — real facts, never generic filler.

Respond with JSON only, in this exact shape:
{"questions": [{"question": "...", "options": ["...","...","...","..."], "correctIndex": 0, "explanation": "..."}]}`,
      maxTokens: 4000,
    });

    const questions = (Array.isArray(data.questions) ? data.questions : [])
      .filter((q) => q && typeof q.question === 'string' && Array.isArray(q.options) && q.options.length === 4
        && Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < 4
        && typeof q.explanation === 'string' && q.explanation.trim())
      .slice(0, 20)
      .map((q) => ({ question: q.question, options: q.options, correctIndex: q.correctIndex, explanation: q.explanation.trim() }));

    if (questions.length < 12) throw new Error(`AI returned too few valid questions (${questions.length})`);
    return { questions, source: 'ai' };
  } catch (err) {
    console.error('[ai] generatePracticeQuiz failed:', err.message);
    return null;
  }
}

function gradePracticeQuiz(questions, answers) {
  const total = questions.length;
  const breakdown = questions.map((q, i) => {
    const given = Number.isInteger(answers[i]) ? answers[i] : -1;
    return {
      question: q.question,
      options: q.options,
      correctIndex: q.correctIndex,
      givenIndex: given,
      correct: given === q.correctIndex,
      explanation: q.explanation,
    };
  });
  const correctCount = breakdown.filter((b) => b.correct).length;
  const score = total ? Math.round((correctCount / total) * 100) : 0;
  return { correctCount, total, score, passed: total > 0 && (correctCount / total) >= PASS_THRESHOLD, breakdown };
}

module.exports = { generatePracticeQuiz, gradePracticeQuiz, pickLevel, PASS_THRESHOLD };
