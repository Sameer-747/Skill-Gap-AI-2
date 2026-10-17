const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { generateLanguageQuiz, gradeLanguageQuiz } = require('../lib/languageAssessment');

const router = express.Router();

// The same 5 languages the Coding Practice module actually supports —
// keeping the placement assessment scoped to languages this app can
// meaningfully act on elsewhere (roadmap, coding questions, etc.).
const LANGUAGES = ['Python', 'Java', 'C', 'C++', 'C#'];

router.get('/status', requireAuth, (req, res) => {
  const user = db.prepare('SELECT assessment_completed_at FROM users WHERE id = ?').get(req.user.id);
  const results = db.prepare('SELECT language, score, level, source, completed_at FROM language_assessment WHERE user_id = ?').all(req.user.id);
  res.json({ languages: LANGUAGES, completed: !!(user && user.assessment_completed_at), results });
});

// Generates a real, freshly-written placement quiz for one language (or
// reports self-declared mode if AI is off — see lib/languageAssessment.js).
// The answer key is cached server-side and never sent to the client.
router.post('/:language/quiz', requireAuth, async (req, res) => {
  const language = req.params.language;
  if (!LANGUAGES.includes(language)) return res.status(404).json({ error: 'Unknown language' });

  const quiz = await generateLanguageQuiz(language);
  if (!quiz) return res.json({ mode: 'self-declared' });

  db.prepare(`
    INSERT INTO assessment_quizzes (user_id, language, questions, source, created_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(user_id, language) DO UPDATE SET questions = excluded.questions, source = excluded.source, created_at = CURRENT_TIMESTAMP
  `).run(req.user.id, language, JSON.stringify(quiz.questions), quiz.source);

  const questions = quiz.questions.map(({ question, options }) => ({ question, options }));
  res.json({ mode: 'quiz', questions, source: quiz.source });
});

router.post('/:language/quiz/submit', requireAuth, (req, res) => {
  const language = req.params.language;
  const row = db.prepare('SELECT questions FROM assessment_quizzes WHERE user_id = ? AND language = ?').get(req.user.id, language);
  if (!row) return res.status(400).json({ error: 'No active quiz for this language — generate one first.' });

  const questions = JSON.parse(row.questions);
  const answers = Array.isArray(req.body.answers) ? req.body.answers : [];
  const result = gradeLanguageQuiz(questions, answers);

  db.prepare(`
    INSERT INTO language_assessment (user_id, language, score, level, source, completed_at) VALUES (?, ?, ?, ?, 'ai', CURRENT_TIMESTAMP)
    ON CONFLICT(user_id, language) DO UPDATE SET score = excluded.score, level = excluded.level, source = 'ai', completed_at = CURRENT_TIMESTAMP
  `).run(req.user.id, language, result.score, result.level);
  db.prepare('DELETE FROM assessment_quizzes WHERE user_id = ? AND language = ?').run(req.user.id, language);

  res.json({ language, ...result });
});

// AI-off fallback: an honest self-report of proficiency level, not a quiz
// score — clearly distinguished by source:'self-declared' wherever results
// are shown, same pattern as the skill mastery self-declare flow.
router.post('/:language/self-declare', requireAuth, (req, res) => {
  const language = req.params.language;
  if (!LANGUAGES.includes(language)) return res.status(404).json({ error: 'Unknown language' });
  const level = req.body.level;
  if (!['Beginner', 'Intermediate', 'Advanced'].includes(level)) return res.status(400).json({ error: 'level must be Beginner, Intermediate, or Advanced' });

  db.prepare(`
    INSERT INTO language_assessment (user_id, language, score, level, source, completed_at) VALUES (?, ?, NULL, ?, 'self-declared', CURRENT_TIMESTAMP)
    ON CONFLICT(user_id, language) DO UPDATE SET score = NULL, level = excluded.level, source = 'self-declared', completed_at = CURRENT_TIMESTAMP
  `).run(req.user.id, language, level);

  res.json({ language, level, source: 'self-declared' });
});

// Marks the whole placement assessment genuinely complete — only reachable
// once every chosen language has a real recorded result (or the student
// explicitly chose "I don't know any of these yet").
router.post('/complete', requireAuth, (req, res) => {
  db.prepare('UPDATE users SET assessment_completed_at = CURRENT_TIMESTAMP WHERE id = ?').run(req.user.id);
  res.json({ completed: true });
});

// Called when the frontend detects a real proctoring violation (left
// fullscreen, switched tabs/window focus, or no face visible for too long).
// Wipes anything recorded in this attempt so no unverified result survives
// — the student has to retake the whole assessment from scratch after
// logging back in.
router.post('/invalidate', requireAuth, (req, res) => {
  db.prepare('DELETE FROM language_assessment WHERE user_id = ?').run(req.user.id);
  db.prepare('DELETE FROM assessment_quizzes WHERE user_id = ?').run(req.user.id);
  db.prepare('UPDATE users SET assessment_completed_at = NULL WHERE id = ?').run(req.user.id);
  res.json({ invalidated: true });
});

module.exports = router;
