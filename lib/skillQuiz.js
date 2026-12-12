const { isAiEnabled, askAiForJson, describeAiError } = require('./ai');

// Why the last quiz could not be generated, for the route to report.
let lastFailure = null;
const getLastFailure = () => lastFailure;

// A real, freshly-generated multiple-choice quiz used to verify a student
// genuinely understands a skill before it's added to their verified profile
// (which is what moves it from "Missing" to "Have" everywhere in the app).
// There's no static question bank to fall back to here — a fake quiz would
// be worse than no quiz — so when AI is unavailable this returns null and
// callers fall back to an honest self-declared confirmation instead.
const PASS_THRESHOLD = 0.7; // 70%+ correct to pass

async function generateSkillQuiz(skill) {
  if (!isAiEnabled()) { lastFailure = describeAiError(null); return null; }
  try {
    const data = await askAiForJson({
      system: 'You write short knowledge-check quizzes that verify a learner genuinely understands a skill before it gets marked as mastered. Questions must test real practical understanding (not trivia or memorized syntax alone), be unambiguous, and have exactly one clearly correct answer out of 4 options. Target a beginner-to-intermediate learner who has just finished studying the topic. Respond with JSON only.',
      prompt: `Create a 5-question multiple choice quiz testing practical understanding of "${skill}".
Respond with JSON only, in this exact shape:
{
  "questions": [
    { "question": "...", "options": ["...", "...", "...", "..."], "correctIndex": 0 }
  ]
}
"correctIndex" is the 0-based index of the correct option in "options".`,
      maxTokens: 900,
    });

    const questions = (Array.isArray(data.questions) ? data.questions : [])
      .filter((q) => q && typeof q.question === 'string' && Array.isArray(q.options) && q.options.length === 4
        && Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < 4)
      .slice(0, 5)
      .map((q) => ({ question: q.question, options: q.options, correctIndex: q.correctIndex }));

    if (questions.length < 3) throw new Error('AI returned too few valid questions');
    return { questions, source: 'ai' };
  } catch (err) {
    console.error('[ai] generateSkillQuiz fell back to self-declared:', err.message);
    lastFailure = describeAiError(err);
    return null;
  }
}

function gradeSkillQuiz(questions, answers) {
  const total = questions.length;
  let correctCount = 0;
  questions.forEach((q, i) => {
    if (Number.isInteger(answers[i]) && answers[i] === q.correctIndex) correctCount += 1;
  });
  const score = total ? Math.round((correctCount / total) * 100) : 0;
  return { correctCount, total, score, passed: total > 0 && (correctCount / total) >= PASS_THRESHOLD };
}

module.exports = { generateSkillQuiz, gradeSkillQuiz, getLastFailure, PASS_THRESHOLD };
