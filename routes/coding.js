const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { isCodeExecutionEnabled, executeCode } = require('../lib/codeExecution');
const { CODING_QUESTIONS } = require('../data/seed');

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  const progressRows = db.prepare('SELECT question_id, solved, code, language FROM coding_progress WHERE user_id = ?').all(req.user.id);
  const progressByQ = new Map(progressRows.map((r) => [r.question_id, r]));

  const questions = CODING_QUESTIONS.map((q) => {
    const p = progressByQ.get(q.id);
    return {
      id: q.id,
      title: q.title,
      diff: q.diff,
      lang: q.lang,
      prompt: q.prompt,
      languages: Object.keys(q.starters),
      starters: q.starters,
      sqlSeed: q.sqlSeed || null,
      solved: !!(p && p.solved),
      savedCode: (p && p.code) || null,
      savedLanguage: (p && p.language) || null,
    };
  });

  const solvedCount = questions.filter((q) => q.solved).length;
  res.json({ questions, solvedCount, total: CODING_QUESTIONS.length });
});

router.post('/:id/toggle', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  if (!CODING_QUESTIONS.find((q) => q.id === id)) return res.status(404).json({ error: 'Question not found' });

  const existing = db.prepare('SELECT solved FROM coding_progress WHERE user_id = ? AND question_id = ?').get(req.user.id, id);
  const newSolved = existing ? (existing.solved ? 0 : 1) : 1;

  db.prepare(`
    INSERT INTO coding_progress (user_id, question_id, solved, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(user_id, question_id) DO UPDATE SET solved = excluded.solved, updated_at = CURRENT_TIMESTAMP
  `).run(req.user.id, id, newSolved);

  res.json({ questionId: id, solved: !!newSolved });
});

// Autosaves the code + selected language for a question, independent of
// solved status, so switching languages or coming back later picks up
// exactly where the student left off.
router.post('/:id/code', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const question = CODING_QUESTIONS.find((q) => q.id === id);
  if (!question) return res.status(404).json({ error: 'Question not found' });

  const { code, language } = req.body;
  if (typeof code !== 'string') return res.status(400).json({ error: 'code (string) is required' });
  if (!language || !question.starters[language]) {
    return res.status(400).json({ error: `language must be one of: ${Object.keys(question.starters).join(', ')}` });
  }

  db.prepare(`
    INSERT INTO coding_progress (user_id, question_id, code, language, updated_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(user_id, question_id) DO UPDATE SET code = excluded.code, language = excluded.language, updated_at = CURRENT_TIMESTAMP
  `).run(req.user.id, id, code, language);

  res.json({ ok: true });
});

// Real execution via OnlineCompiler.io (see lib/codeExecution.js) — actually
// compiles and runs the student's code and returns real stdout/stderr, it
// doesn't simulate or fake anything. Reports enabled:false (not an error)
// when no free COMPILER_API_KEY is configured, so the UI can show setup
// instructions. SQL isn't handled here at all — it runs client-side via
// sql.js instead (see public-src/app.jsx), which needs no key or route.
router.post('/:id/execute', requireAuth, async (req, res) => {
  if (!isCodeExecutionEnabled()) return res.json({ enabled: false });

  const id = Number(req.params.id);
  const question = CODING_QUESTIONS.find((q) => q.id === id);
  if (!question) return res.status(404).json({ error: 'Question not found' });

  const { code, language, stdin } = req.body;
  if (typeof code !== 'string') return res.status(400).json({ error: 'code (string) is required' });
  if (!language || !question.starters[language]) {
    return res.status(400).json({ error: `language must be one of: ${Object.keys(question.starters).join(', ')}` });
  }
  if (language === 'SQL') return res.status(400).json({ error: 'SQL runs client-side, not through this endpoint' });

  try {
    const result = await executeCode({ language, code, stdin });
    res.json({ enabled: true, ...result });
  } catch (err) {
    res.status(502).json({ enabled: true, error: err.message });
  }
});

module.exports = router;
