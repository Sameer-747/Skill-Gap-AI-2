const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { getUserSkills, getUserCareer } = require('../lib/userSkills');
const { networkingSuggestions } = require('../lib/networking');
const { CAREERS } = require('../data/seed');

const router = express.Router();

router.get('/suggestions', requireAuth, async (req, res) => {
  try {
    const skills = getUserSkills(req.user.id);
    const career = getUserCareer(req.user.id) || CAREERS[0];
    const suggestions = await networkingSuggestions(skills, career);
    res.json({ suggestions });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to get networking suggestions: ' + err.message });
  }
});

module.exports = router;
