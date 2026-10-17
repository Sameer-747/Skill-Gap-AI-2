const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { getUserSkills, getUserCareer } = require('../lib/userSkills');
const { computeSkillGap } = require('../lib/analysis');
const { mentorReply } = require('../lib/mentor');
const { CAREERS } = require('../data/seed');

const router = express.Router();

router.get('/history', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT role, text, created_at FROM mentor_messages WHERE user_id = ? ORDER BY created_at ASC').all(req.user.id);
  res.json({ messages: rows });
});

router.post('/chat', requireAuth, async (req, res) => {
  const { message } = req.body;
  if (!message || !message.trim()) return res.status(400).json({ error: 'message is required' });

  try {
    const userSkills = getUserSkills(req.user.id);
    const career = getUserCareer(req.user.id) || CAREERS[0];
    const gap = computeSkillGap(userSkills, career.requiredSkills);
    const history = db.prepare('SELECT role, text FROM mentor_messages WHERE user_id = ? ORDER BY created_at ASC').all(req.user.id);

    const reply = await mentorReply(message, { missingSkills: gap.missing, careerTitle: career.title, userSkills }, history);

    db.prepare('INSERT INTO mentor_messages (user_id, role, text) VALUES (?, ?, ?)').run(req.user.id, 'user', message);
    db.prepare('INSERT INTO mentor_messages (user_id, role, text) VALUES (?, ?, ?)').run(req.user.id, 'ai', reply);

    res.json({ reply });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Mentor chat failed: ' + err.message });
  }
});

module.exports = router;
