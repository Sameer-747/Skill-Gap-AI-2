const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { scoreInterviewAnswer } = require('../lib/analysis');
const { buildQuestions, ruleBasedQuestions } = require('../lib/interviewQuestions');
const { getUserCareer } = require('../lib/userSkills');
const { notifyUser } = require('../lib/notify');
const { INTERVIEW_PREP } = require('../data/seed');

const router = express.Router();

// Only the question text/type/tip ever reaches the client — never the
// scoring keywords, so a candidate can't just stuff buzzwords into an
// answer to game the rule-based score (same "answer key stays server-side"
// pattern as the skill mastery quizzes).
function toClientQuestion(q) {
  return { type: q.type, q: q.q, tip: q.tip || null };
}

// Real, role-aware mock interview questions (see lib/interviewQuestions.js):
// AI-generated and specific to the student's chosen target career when
// available, with a genuine rule-based fallback otherwise. Cached per user
// so the question set stays stable while they're mid-interview — pass
// ?regenerate=true (the "New Mock Interview" action) to force a fresh set.
router.get('/questions', requireAuth, async (req, res) => {
  try {
    const career = getUserCareer(req.user.id);
    const careerId = career ? career.id : null;
    const regenerate = req.query.regenerate === 'true';

    if (!regenerate) {
      const existing = db.prepare('SELECT * FROM interview_question_sets WHERE user_id = ?').get(req.user.id);
      if (existing && existing.career_id === careerId) {
        return res.json({ questions: JSON.parse(existing.questions).map(toClientQuestion), source: existing.source, career });
      }
    }

    const { questions, source } = await buildQuestions(career);
    db.prepare(`
      INSERT INTO interview_question_sets (user_id, career_id, questions, source, created_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(user_id) DO UPDATE SET career_id = excluded.career_id, questions = excluded.questions, source = excluded.source, created_at = CURRENT_TIMESTAMP
    `).run(req.user.id, careerId, JSON.stringify(questions), source);

    res.json({ questions: questions.map(toClientQuestion), source, career });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to build interview questions: ' + err.message });
  }
});

router.post('/answer', requireAuth, async (req, res) => {
  const { questionIndex, answer } = req.body;
  if (!answer || !answer.trim()) return res.status(400).json({ error: 'Answer is required' });

  const row = db.prepare('SELECT questions FROM interview_question_sets WHERE user_id = ?').get(req.user.id);
  const questions = row ? JSON.parse(row.questions) : ruleBasedQuestions(getUserCareer(req.user.id));
  const qObj = questions[questionIndex];
  if (!qObj) return res.status(400).json({ error: 'No active interview question at that index — load questions first.' });

  try {
    const feedback = await scoreInterviewAnswer(qObj.q, answer, qObj.keywords || []);
    db.prepare(`
      INSERT INTO interview_attempts (user_id, question, answer, confidence, communication, technical, overall)
      VALUES (?,?,?,?,?,?,?)
    `).run(req.user.id, qObj.q, answer, feedback.confidence, feedback.communication, feedback.technical, feedback.overall);

    res.json({ question: qObj.q, feedback });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to score answer: ' + err.message });
  }
});

// Called once by the frontend when it reaches the report screen. Rather than
// trusting a score the client hands over, it recomputes the real average
// from this session's actual scored answers (everything logged since the
// current question set was generated) — so the notification always reflects
// something that genuinely happened server-side, never a client-supplied number.
router.post('/complete', requireAuth, (req, res) => {
  const qsRow = db.prepare('SELECT created_at FROM interview_question_sets WHERE user_id = ?').get(req.user.id);
  const since = qsRow ? qsRow.created_at : '1970-01-01 00:00:00';
  const rows = db.prepare('SELECT overall FROM interview_attempts WHERE user_id = ? AND created_at >= ?').all(req.user.id, since);
  if (rows.length === 0) return res.json({ notified: false });

  const avg = Math.round(rows.reduce((sum, r) => sum + r.overall, 0) / rows.length);
  const tip = avg < 60 ? 'Review the feedback and try again — repetition is what builds real interview confidence.'
    : avg < 80 ? 'Solid session — one more round will sharpen the weaker answers.'
    : 'Excellent session — that\'s genuinely interview-ready.';
  notifyUser(req.user.id, `🎤 Mock interview completed — overall score ${avg}/100. ${tip}`);
  res.json({ notified: true, avg });
});

router.get('/history', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT * FROM interview_attempts WHERE user_id = ? ORDER BY created_at DESC LIMIT 20').all(req.user.id);
  res.json({ attempts: rows });
});

router.get('/prep', (req, res) => {
  res.json({ prep: INTERVIEW_PREP });
});

module.exports = router;
