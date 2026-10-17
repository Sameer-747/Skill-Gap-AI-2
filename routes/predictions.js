const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { getUserSkills, getUserCareer } = require('../lib/userSkills');
const { predictCareer, predictSalary } = require('../lib/predictions');
const { CAREERS } = require('../data/seed');

const router = express.Router();

router.get('/career', requireAuth, async (req, res) => {
  try {
    const skills = getUserSkills(req.user.id);
    const career = getUserCareer(req.user.id) || CAREERS[0];
    const prediction = await predictCareer(skills, career);
    res.json({ prediction });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to predict career: ' + err.message });
  }
});

router.get('/salary', requireAuth, async (req, res) => {
  try {
    const skills = getUserSkills(req.user.id);
    const career = getUserCareer(req.user.id) || CAREERS[0];
    const prediction = await predictSalary(skills, career);
    res.json({ prediction });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to predict salary: ' + err.message });
  }
});

module.exports = router;
