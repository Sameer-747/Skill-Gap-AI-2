const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { computeReadiness } = require('../lib/readiness');

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  const r = computeReadiness(req.user.id);
  const applications = db.prepare('SELECT COUNT(*) as c FROM applications WHERE user_id = ?').get(req.user.id).c;
  res.json({ stats: r.stats, applicationsCount: applications, career: { id: r.career.id, title: r.career.title } });
});

module.exports = router;
