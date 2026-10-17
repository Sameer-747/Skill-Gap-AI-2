const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { getUserSkills, getUserCareer } = require('../lib/userSkills');
const { generateCoverLetter, generateEmail, EMAIL_TYPES } = require('../lib/documentGen');
const { CAREERS } = require('../data/seed');

const router = express.Router();

router.post('/cover-letter', requireAuth, async (req, res) => {
  try {
    const { company, role } = req.body;
    if (!company || !company.trim()) return res.status(400).json({ error: 'company is required' });

    const user = db.prepare('SELECT name FROM users WHERE id = ?').get(req.user.id);
    const skills = getUserSkills(req.user.id);
    const career = getUserCareer(req.user.id) || CAREERS[0];

    const result = await generateCoverLetter({ name: user.name, careerTitle: career.title, skills, company, role });
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to generate cover letter: ' + err.message });
  }
});

router.get('/email-types', requireAuth, (req, res) => {
  res.json({ types: EMAIL_TYPES });
});

router.post('/email', requireAuth, async (req, res) => {
  try {
    const { type, recipientName, recipientRole, company, context } = req.body;
    if (!type || !EMAIL_TYPES[type]) return res.status(400).json({ error: `type must be one of: ${Object.keys(EMAIL_TYPES).join(', ')}` });

    const user = db.prepare('SELECT name FROM users WHERE id = ?').get(req.user.id);
    const result = await generateEmail({ type, name: user.name, recipientName, recipientRole, company, context });
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to generate email: ' + err.message });
  }
});

module.exports = router;
