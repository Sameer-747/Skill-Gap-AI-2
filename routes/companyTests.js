const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { notifyUser } = require('../lib/notify');
const { getUserSkills } = require('../lib/userSkills');
const { matchPercent } = require('../lib/analysis');
const { buildPaper } = require('../lib/companyQuestions');
const { COMPANIES } = require('../data/seed');
const { PASS_MARK, LEVELS, LEVEL_NAMES, getPattern, minutesForLevel } = require('../data/companyTests');

const router = express.Router();
const MAX_VIOLATIONS = 3;
const GRACE_MS = 30 * 1000; // network slack after the deadline

const findCompany = (name) => COMPANIES.find((c) => c.name.toLowerCase() === String(name).toLowerCase());
const isFinished = (status) => status !== 'in_progress';

// Highest paper level the student may sit: level 1 is always open, and each
// later level opens only after a submitted (not terminated) attempt at the
// previous level scored at least PASS_MARK.
function progressFor(userId, company) {
  const rows = db.prepare(`SELECT level, status, score FROM company_test_attempts WHERE user_id = ? AND company = ? AND status != 'in_progress' AND status != 'abandoned'`).all(userId, company);
  const best = {}; const attempts = {}; const passed = new Set();
  for (const r of rows) {
    attempts[r.level] = (attempts[r.level] || 0) + 1;
    if (r.status === 'submitted' || r.status === 'expired') {
      best[r.level] = Math.max(best[r.level] ?? 0, r.score ?? 0);
      if ((r.score ?? 0) >= PASS_MARK) passed.add(r.level);
    }
  }
  let unlocked = 1;
  while (unlocked < LEVELS && passed.has(unlocked)) unlocked++;
  return { unlocked, passed: [...passed].sort(), best, attempts, total: rows.length };
}

function grade(questions, answers) {
  const sections = {};
  const topics = {};
  let correct = 0;
  questions.forEach((q, i) => {
    const ok = answers[i] === q.answer;
    if (ok) correct++;
    const s = sections[q.section] || (sections[q.section] = { key: q.section, label: q.sectionLabel, correct: 0, total: 0 });
    s.total++; if (ok) s.correct++;
    const t = topics[q.topic] || (topics[q.topic] = { topic: q.topic, correct: 0, total: 0 });
    t.total++; if (ok) t.correct++;
  });
  const sectionScores = Object.values(sections).map((s) => ({ ...s, pct: Math.round((s.correct / s.total) * 100) }));
  const topicScores = Object.values(topics).map((t) => ({ ...t, pct: Math.round((t.correct / t.total) * 100) }));
  return { correct, total: questions.length, score: Math.round((correct / questions.length) * 100), sectionScores, topicScores };
}

function publicQuestions(questions) {
  return questions.map((q, i) => ({ i, section: q.section, sectionLabel: q.sectionLabel, topic: q.topic, q: q.q, code: q.code || null, options: q.options }));
}

function sectionIndex(questions) {
  const out = [];
  questions.forEach((q, i) => {
    const last = out[out.length - 1];
    if (!last || last.key !== q.section) out.push({ key: q.section, label: q.sectionLabel, start: i, count: 1 });
    else last.count++;
  });
  return out;
}

function sanitizeAnswers(raw, n) {
  const arr = Array.isArray(raw) ? raw : [];
  return Array.from({ length: n }, (_, i) => (Number.isInteger(arr[i]) && arr[i] >= 0 && arr[i] < 4 ? arr[i] : null));
}

function finalize(row, status, answers) {
  const questions = JSON.parse(row.questions);
  const g = grade(questions, answers);
  db.prepare(`UPDATE company_test_attempts SET status = ?, answers = ?, score = ?, correct = ?, total = ?, section_scores = ?, submitted_at = ? WHERE id = ?`)
    .run(status, JSON.stringify(answers), g.score, g.correct, g.total, JSON.stringify({ sections: g.sectionScores, topics: g.topicScores }), new Date().toISOString(), row.id);
  return g;
}

function summary(row) {
  const ss = row.section_scores ? JSON.parse(row.section_scores) : null;
  return {
    id: row.id, company: row.company, level: row.level, levelName: LEVEL_NAMES[row.level - 1], paperNo: row.paper_no,
    status: row.status, score: row.score, correct: row.correct, total: row.total,
    passed: (row.status === 'submitted' || row.status === 'expired') && (row.score ?? 0) >= PASS_MARK,
    violations: row.violations, startedAt: row.started_at, submittedAt: row.submitted_at, durationSec: row.duration_sec,
    sections: ss ? ss.sections : [], topics: ss ? ss.topics : [],
  };
}

// A paper whose deadline passed while the student was away (closed tab,
// crash) is graded on its autosaved answers and marked expired, so it
// still counts toward progress instead of hanging around as "running".
function sweepExpired(userId) {
  const rows = db.prepare(`SELECT * FROM company_test_attempts WHERE user_id = ? AND status = 'in_progress'`).all(userId);
  for (const r of rows) {
    if (Date.now() > Date.parse(r.deadline) + GRACE_MS) {
      finalize(r, 'expired', sanitizeAnswers(JSON.parse(r.answers || '[]'), JSON.parse(r.questions).length));
    }
  }
}

function getOwnAttempt(req, res) {
  const row = db.prepare('SELECT * FROM company_test_attempts WHERE id = ? AND user_id = ?').get(Number(req.params.id), req.user.id);
  if (!row) { res.status(404).json({ error: 'That test attempt was not found.' }); return null; }
  return row;
}

/* ---------------------------- attempts ---------------------------- */

// Current state of one attempt. While it is running this returns the
// questions (no key), saved answers and remaining time so a refresh can
// resume; once finished it returns the full review with explanations.
router.get('/attempts/:id', requireAuth, (req, res) => {
  sweepExpired(req.user.id);
  const row = getOwnAttempt(req, res); if (!row) return;
  const questions = JSON.parse(row.questions);
  const answers = JSON.parse(row.answers || '[]');
  if (!isFinished(row.status)) {
    return res.json({
      attempt: summary(row), running: true, questions: publicQuestions(questions), sections: sectionIndex(questions),
      answers: sanitizeAnswers(answers, questions.length), deadline: row.deadline, serverNow: new Date().toISOString(), maxViolations: MAX_VIOLATIONS,
    });
  }
  const review = questions.map((q, i) => ({ ...publicQuestions([q])[0], i, answer: q.answer, yourAnswer: answers[i] ?? null, explanation: q.explanation || '' }));
  const prog = progressFor(req.user.id, row.company);
  res.json({ attempt: summary(row), running: false, review, sections: sectionIndex(questions), passMark: PASS_MARK, unlockedLevel: prog.unlocked, maxLevel: LEVELS });
});

router.put('/attempts/:id/answers', requireAuth, (req, res) => {
  const row = getOwnAttempt(req, res); if (!row) return;
  if (isFinished(row.status)) return res.status(409).json({ error: 'This test has already ended.', status: row.status });
  if (Date.now() > Date.parse(row.deadline) + GRACE_MS) return res.status(409).json({ error: 'Time is up for this test.', status: 'expired' });
  const n = JSON.parse(row.questions).length;
  db.prepare('UPDATE company_test_attempts SET answers = ? WHERE id = ?').run(JSON.stringify(sanitizeAnswers(req.body.answers, n)), row.id);
  res.json({ saved: true });
});

// The browser reports each proctoring event it detects. The count lives on
// the server, so reloading the page does not reset strikes.
router.post('/attempts/:id/violation', requireAuth, (req, res) => {
  const row = getOwnAttempt(req, res); if (!row) return;
  if (isFinished(row.status)) return res.json({ violations: row.violations, maxViolations: MAX_VIOLATIONS, terminated: row.status === 'terminated' });
  const type = String(req.body.type || 'unknown').slice(0, 40);
  const log = JSON.parse(row.violation_log || '[]');
  log.push({ type, at: new Date().toISOString() });
  const violations = row.violations + 1;
  db.prepare('UPDATE company_test_attempts SET violations = ?, violation_log = ? WHERE id = ?').run(violations, JSON.stringify(log), row.id);
  let terminated = false;
  if (violations >= MAX_VIOLATIONS) {
    const n = JSON.parse(row.questions).length;
    finalize({ ...row, violations }, 'terminated', sanitizeAnswers(JSON.parse(row.answers || '[]'), n));
    notifyUser(req.user.id, `${row.company} Paper ${row.level} was ended after ${MAX_VIOLATIONS} proctoring warnings`);
    terminated = true;
  }
  res.json({ violations, maxViolations: MAX_VIOLATIONS, terminated });
});

router.post('/attempts/:id/submit', requireAuth, (req, res) => {
  const row = getOwnAttempt(req, res); if (!row) return;
  if (isFinished(row.status)) return res.json({ attempt: summary(row), alreadyFinished: true });
  const n = JSON.parse(row.questions).length;
  const late = Date.now() > Date.parse(row.deadline) + GRACE_MS;
  // After the deadline only the autosaved answers count.
  const answers = late ? sanitizeAnswers(JSON.parse(row.answers || '[]'), n) : sanitizeAnswers(req.body.answers, n);
  const before = progressFor(req.user.id, row.company).unlocked;
  finalize(row, late ? 'expired' : 'submitted', answers);
  const fresh = db.prepare('SELECT * FROM company_test_attempts WHERE id = ?').get(row.id);
  const s = summary(fresh);
  const after = progressFor(req.user.id, row.company).unlocked;
  const unlockedNext = after > before;
  notifyUser(req.user.id, s.passed
    ? `Passed ${row.company} Paper ${row.level} with ${s.score}%${unlockedNext ? ` — Paper ${after} unlocked` : ''}`
    : `${row.company} Paper ${row.level}: ${s.score}%. You need ${PASS_MARK}% to unlock the next paper.`);
  res.json({ attempt: s, passMark: PASS_MARK, unlockedNext, unlockedLevel: after, maxLevel: LEVELS });
});

/* ---------------------------- companies ---------------------------- */

router.get('/', requireAuth, (req, res) => {
  sweepExpired(req.user.id);
  const companies = COMPANIES.map((c) => {
    const p = getPattern(c.name);
    if (!p) return null;
    const prog = progressFor(req.user.id, c.name);
    return {
      name: c.name, type: c.type || 'Company', salary: c.salary, pattern: p.pattern, minutes: p.minutes, totalQuestions: p.totalQuestions,
      unlockedLevel: prog.unlocked, passedLevels: prog.passed.length, attempts: prog.total,
      bestScore: Object.values(prog.best).length ? Math.max(...Object.values(prog.best)) : null,
    };
  }).filter(Boolean);
  res.json({ passMark: PASS_MARK, maxLevel: LEVELS, companies });
});

router.get('/:company', requireAuth, (req, res) => {
  const c = findCompany(req.params.company);
  const p = c && getPattern(c.name);
  if (!p) return res.status(404).json({ error: 'Company not found' });
  sweepExpired(req.user.id);
  const prog = progressFor(req.user.id, c.name);
  const levels = Array.from({ length: LEVELS }, (_, i) => {
    const level = i + 1;
    return {
      level, name: LEVEL_NAMES[i], minutes: minutesForLevel(c.name, level), questions: p.totalQuestions,
      status: prog.passed.includes(level) ? 'passed' : level <= prog.unlocked ? 'open' : 'locked',
      best: prog.best[level] ?? null, attempts: prog.attempts[level] || 0,
    };
  });
  const rows = db.prepare(`SELECT * FROM company_test_attempts WHERE user_id = ? AND company = ? AND status NOT IN ('in_progress','abandoned') ORDER BY id DESC LIMIT 30`).all(req.user.id, c.name);
  const attempts = rows.map(summary);
  // Weak topics across every finished paper for this company.
  const topicAgg = {};
  for (const r of rows.filter((x) => x.status === 'submitted' || x.status === 'expired')) {
    const ss = r.section_scores ? JSON.parse(r.section_scores) : null;
    for (const t of (ss && ss.topics) || []) { const a = topicAgg[t.topic] || (topicAgg[t.topic] = { topic: t.topic, correct: 0, total: 0 }); a.correct += t.correct; a.total += t.total; }
  }
  const topics = Object.values(topicAgg).map((t) => ({ ...t, pct: Math.round((t.correct / t.total) * 100) })).sort((a, b) => a.pct - b.pct);
  const running = db.prepare(`SELECT id, level, deadline FROM company_test_attempts WHERE user_id = ? AND company = ? AND status = 'in_progress' ORDER BY id DESC LIMIT 1`).get(req.user.id, c.name);
  const active = running && Date.now() <= Date.parse(running.deadline) + GRACE_MS ? { id: running.id, level: running.level } : null;
  res.json({
    company: { ...c, requiredSkills: undefined, match: matchPercent(getUserSkills(req.user.id), c.requiredSkills) },
    pattern: p, passMark: PASS_MARK, maxLevel: LEVELS, unlockedLevel: prog.unlocked, levels, attempts, topics, active,
  });
});

router.post('/:company/start', requireAuth, async (req, res) => {
  const c = findCompany(req.params.company);
  const p = c && getPattern(c.name);
  if (!p) return res.status(404).json({ error: 'Company not found' });
  const level = Number(req.body.level) || 1;
  if (level < 1 || level > LEVELS) return res.status(400).json({ error: 'Choose a paper between 1 and ' + LEVELS + '.' });
  sweepExpired(req.user.id);
  const prog = progressFor(req.user.id, c.name);
  if (level > prog.unlocked) return res.status(403).json({ error: `Paper ${level} is locked. Score ${PASS_MARK}% or more on Paper ${level - 1} to unlock it.` });

  // Only one live paper at a time: anything left running is closed out with
  // the answers saved so far.
  for (const old of db.prepare(`SELECT * FROM company_test_attempts WHERE user_id = ? AND status = 'in_progress'`).all(req.user.id)) {
    finalize(old, 'abandoned', sanitizeAnswers(JSON.parse(old.answers || '[]'), JSON.parse(old.questions).length));
  }

  const seen = new Set();
  for (const r of db.prepare('SELECT questions FROM company_test_attempts WHERE user_id = ? AND company = ?').all(req.user.id, c.name)) {
    for (const q of JSON.parse(r.questions)) if (q.id) seen.add(q.id);
  }
  let questions;
  try { questions = await buildPaper({ company: c.name, level, sections: p.sections, seen }); }
  catch (e) { return res.status(500).json({ error: 'Could not build a paper right now: ' + e.message }); }

  const paperNo = db.prepare('SELECT COUNT(*) AS n FROM company_test_attempts WHERE user_id = ? AND company = ? AND level = ?').get(req.user.id, c.name, level).n + 1;
  const durationSec = minutesForLevel(c.name, level) * 60;
  const now = new Date();
  const deadline = new Date(now.getTime() + durationSec * 1000);
  const info = db.prepare(`INSERT INTO company_test_attempts (user_id, company, level, paper_no, questions, answers, duration_sec, started_at, deadline) VALUES (?,?,?,?,?,?,?,?,?)`)
    .run(req.user.id, c.name, level, paperNo, JSON.stringify(questions), JSON.stringify(Array(questions.length).fill(null)), durationSec, now.toISOString(), deadline.toISOString());

  res.json({
    attempt: { id: Number(info.lastInsertRowid), company: c.name, level, levelName: LEVEL_NAMES[level - 1], paperNo, durationSec },
    questions: publicQuestions(questions), sections: sectionIndex(questions), answers: Array(questions.length).fill(null),
    deadline: deadline.toISOString(), serverNow: now.toISOString(), maxViolations: MAX_VIOLATIONS, passMark: PASS_MARK,
    aiQuestions: questions.filter((q) => q.source === 'ai').length,
  });
});

module.exports = router;
