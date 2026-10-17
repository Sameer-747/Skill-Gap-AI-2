const { isAiEnabled, askAiForJson } = require('./ai');

// Real, freshly-generated placement quiz used during onboarding to actually
// gauge how much a student knows about a language they claim to know —
// not a fixed test they could look up answers for in advance. Like the
// skill-mastery quiz, there's no honest static fallback question bank: a
// fake quiz would misrepresent someone's knowledge worse than no quiz at
// all, so when AI is off this returns null and the caller falls back to an
// honest self-declared proficiency level instead.
const LEVEL_THRESHOLDS = [
  { min: 85, level: 'Advanced' },
  { min: 55, level: 'Intermediate' },
  { min: 0, level: 'Beginner' },
];

function scoreToLevel(score) {
  return LEVEL_THRESHOLDS.find((t) => score >= t.min).level;
}

async function generateLanguageQuiz(language) {
  if (!isAiEnabled()) return null;
  try {
    const data = await askAiForJson({
      system: 'You write placement quizzes that genuinely measure how much a person actually knows about a programming language, spanning easy/basic-syntax questions through harder/intermediate questions so the results can distinguish a beginner from someone more experienced. Questions must be unambiguous with exactly one correct answer out of 4 options, and must test real understanding of the language itself (syntax, semantics, common behavior) — not obscure trivia. Respond with JSON only.',
      prompt: `Create an 8-question multiple choice placement quiz for "${language}", ordered roughly from easier to harder, covering a spread of basic syntax, core language behavior, and slightly more advanced concepts appropriate for gauging real proficiency.
Respond with JSON only, in this exact shape:
{
  "questions": [
    { "question": "...", "options": ["...", "...", "...", "..."], "correctIndex": 0 }
  ]
}
"correctIndex" is the 0-based index of the correct option in "options".`,
      maxTokens: 1400,
    });

    const questions = (Array.isArray(data.questions) ? data.questions : [])
      .filter((q) => q && typeof q.question === 'string' && Array.isArray(q.options) && q.options.length === 4
        && Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < 4)
      .slice(0, 8)
      .map((q) => ({ question: q.question, options: q.options, correctIndex: q.correctIndex }));

    if (questions.length < 5) throw new Error('AI returned too few valid questions');
    return { questions, source: 'ai' };
  } catch (err) {
    console.error('[ai] generateLanguageQuiz fell back to self-declared:', err.message);
    return null;
  }
}

function gradeLanguageQuiz(questions, answers) {
  const total = questions.length;
  let correctCount = 0;
  questions.forEach((q, i) => {
    if (Number.isInteger(answers[i]) && answers[i] === q.correctIndex) correctCount += 1;
  });
  const score = total ? Math.round((correctCount / total) * 100) : 0;
  return { correctCount, total, score, level: scoreToLevel(score) };
}

module.exports = { generateLanguageQuiz, gradeLanguageQuiz, scoreToLevel };
