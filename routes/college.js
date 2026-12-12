// Student side of the faculty portal: a student opts in to sharing their
// progress with their college by entering its student code, and can leave
// at any time.
const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

function current(userId) {
  const u = db.prepare('SELECT college_id, college_joined_at FROM users WHERE id = ?').get(userId);
  if (!u || !u.college_id) return null;
  const c = db.prepare('SELECT name FROM colleges WHERE id = ?').get(u.college_id);
  return c ? { name: c.name, joinedAt: u.college_joined_at } : null;
}

router.get('/', requireAuth, (req, res) => res.json({ college: current(req.user.id) }));

router.post('/join', requireAuth, (req, res) => {
  const code = String((req.body && req.body.code) || '').trim().toUpperCase();
  if (!code) return res.status(400).json({ error: 'Enter the college code your placement cell gave you.' });
  const me = db.prepare('SELECT role FROM users WHERE id = ?').get(req.user.id);
  if (me && me.role === 'faculty') return res.status(400).json({ error: 'Faculty accounts are already linked to a college.' });
  const c = db.prepare('SELECT id, name FROM colleges WHERE student_code = ?').get(code);
  if (!c) return res.status(404).json({ error: 'No college uses that code. Check it with your placement cell; codes look like MBU-7K2QX.' });
  db.prepare('UPDATE users SET college_id = ?, college_joined_at = ? WHERE id = ?').run(c.id, new Date().toISOString(), req.user.id);
  db.prepare('INSERT INTO notifications (user_id, title) VALUES (?, ?)').run(req.user.id, `Joined ${c.name}. Your placement cell can now see your progress.`);
  res.json({ college: current(req.user.id) });
});

router.post('/leave', requireAuth, (req, res) => {
  db.prepare(`UPDATE users SET college_id = NULL, college_joined_at = NULL WHERE id = ? AND COALESCE(role,'student') = 'student'`).run(req.user.id);
  res.json({ college: null });
});

module.exports = router;
