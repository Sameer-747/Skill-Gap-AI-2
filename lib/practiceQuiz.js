const { isAiEnabled, askAiForJson, describeAiError } = require('./ai');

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
// Returns { questions, source } on success, or { error: { reason, message } }
// explaining in plain words why no quiz could be made.
// Accepts the different shapes models actually return for a question
// (answer as index, letter or option text; options as array or A-D object;
// "A) " prefixes) and turns each into { question, options, correctIndex,
// explanation }, or null when it can't be read with certainty.
function normalizeQuestion(q) {
  if (!q || typeof q !== 'object') return null;
  const question = q.question || q.q || q.prompt || q.text;
  let options = q.options || q.choices || q.answers;
  if (options && !Array.isArray(options) && typeof options === 'object') options = Object.values(options);
  if (typeof question !== 'string' || !Array.isArray(options) || options.length !== 4) return null;
  const clean = options.map((o) => String(typeof o === 'object' && o ? (o.text || o.option || '') : o).replace(/^\s*[A-Da-d][).:]\s+/, '').trim());
  if (clean.some((o) => !o) || new Set(clean).size !== 4) return null;
  let idx = [q.correctIndex, q.correct_index, q.answerIndex, q.answer_index, q.correct, q.answer, q.correctAnswer, q.correct_answer].find((v) => v !== undefined && v !== null && v !== '');
  if (typeof idx === 'string') {
    const t = idx.trim();
    if (/^[0-3]$/.test(t)) idx = Number(t);
    else if (/^[A-Da-d]([).:]|$)/.test(t) && t.length <= 2) idx = 'abcd'.indexOf(t[0].toLowerCase());
    else idx = clean.findIndex((o) => o.toLowerCase() === t.replace(/^\s*[A-Da-d][).:]\s+/, '').trim().toLowerCase());
  }
  if (!Number.isInteger(idx) || idx < 0 || idx > 3) return null;
  const explanation = String(q.explanation || q.reason || q.rationale || '').trim();
  return { question: question.trim(), options: clean, correctIndex: idx, explanation: explanation || `The correct answer is "${clean[idx]}".` };
}

// Returns { questions, source } on success, or { error: { reason, message } }
// explaining in plain words why no quiz could be made. Asks for two small
// batches (smaller replies are far less likely to be cut off or hit Groq's
// per-minute token limit) and keeps every valid question it gets.
async function generatePracticeQuiz(skill, level) {
  if (!isAiEnabled()) return { error: describeAiError(null) };
  const ask = (part, avoid) => askAiForJson({
    system: 'You write real, accurate multiple-choice practice quizzes calibrated to a specific difficulty level. Every question must have exactly one clearly correct answer and a short factual explanation. Respond with JSON only.',
    prompt: `Write 8 multiple-choice questions testing real understanding of "${skill}" (set ${part} of 2), calibrated to this student: ${LEVEL_BRIEF[level]}
${avoid.length ? `Do not repeat these topics: ${avoid.slice(0, 8).map((x) => x.slice(0, 60)).join(' | ')}\n` : ''}Each question: exactly 4 options, one correct answer, and a 1-sentence explanation of why it is right. Cover different subtopics. Be accurate and specific to "${skill}".

Respond with JSON only, exactly this shape:
{"questions": [{"question": "...", "options": ["...","...","...","..."], "correctIndex": 0, "explanation": "..."}]}
"correctIndex" is the 0-based position of the correct option.`,
    maxTokens: 3000,
  });

  const questions = [];
  let lastErr = null;
  for (const part of [1, 2]) {
    try {
      const data = await ask(part, questions.map((q) => q.question));
      const list = Array.isArray(data) ? data : (Array.isArray(data.questions) ? data.questions : (Array.isArray(data.quiz) ? data.quiz : []));
      for (const raw of list) {
        const q = normalizeQuestion(raw);
        if (q && !questions.some((x) => x.question === q.question)) questions.push(q);
      }
      if (!list.length) lastErr = new Error('AI reply had no questions list');
    } catch (err) {
      lastErr = err;
      console.error(`[ai] generatePracticeQuiz part ${part} failed:`, err.status || '', err.message);
    }
  }
  if (questions.length >= 6) return { questions: questions.slice(0, 16), source: 'ai' };
  const err = lastErr || new Error(`AI returned too few valid questions (${questions.length})`);
  console.error('[ai] generatePracticeQuiz failed:', err.message);
  return { error: { ...describeAiError(err), detail: String(err.status ? err.status + ' ' : '') + String(err.message || '').slice(0, 160) } };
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
