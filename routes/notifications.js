const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { getUserSkills, getUserCareer } = require('../lib/userSkills');
const { computeSkillGap } = require('../lib/analysis');
const { CAREERS } = require('../data/seed');

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 30').all(req.user.id)
    .map((r) => ({ ...r, read: !!r.read }));

  // A real, live-computed nudge from the student's actual current progress
  // (never stored — it's recalculated every time, so it can never go stale
  // or contradict what the Roadmap page itself shows). Only shown when
  // there's genuinely something left to do. It's marked read:true from the
  // start since it isn't a real DB row and can't be "marked as read" — it's
  // an ambient status indicator, not counted in the unread badge.
  const userSkills = getUserSkills(req.user.id);
  const career = getUserCareer(req.user.id) || CAREERS[0];
  const gap = computeSkillGap(userSkills, career.requiredSkills);
  const nudges = [];
  if (gap.missing.length > 0) {
    nudges.push({
      id: 'nudge-roadmap',
      title: `You've proven ${gap.matchPct}% of the skills for ${career.title}. ${gap.missing.length} skill${gap.missing.length===1?'':'s'} left on your roadmap.`,
      created_at: new Date().toISOString(),
      read: true,
    });
  }

  res.json({ notifications: [...nudges, ...rows] });
});

// Marks every notification as read in one go ("Mark all as read").
router.post('/read-all', requireAuth, (req, res) => {
  const info = db.prepare('UPDATE notifications SET read = 1 WHERE user_id = ? AND read = 0').run(req.user.id);
  res.json({ updated: info.changes });
});

// Marks one real notification as read — the frontend calls this the instant
// the student clicks it, which is what actually decrements the unread badge.
router.post('/:id/read', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid notification id' });
  const info = db.prepare('UPDATE notifications SET read = 1 WHERE id = ? AND user_id = ?').run(id, req.user.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Notification not found' });
  res.json({ id, read: true });
});

// Really deletes the row — the student dismissing a seen notification should
// make it gone for good, not just hidden client-side.
router.delete('/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid notification id' });
  const info = db.prepare('DELETE FROM notifications WHERE id = ? AND user_id = ?').run(id, req.user.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Notification not found' });
  res.json({ id, deleted: true });
});

module.exports = router;
