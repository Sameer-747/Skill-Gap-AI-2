// Real, global search across the app's actual reference data — no fake or
// simulated results. Matches are drawn straight from data/seed.js, the same
// source every other page (Resources, Companies, Jobs) already reads from.
const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { RESOURCES_BY_SKILL, COMPANIES, JOBS } = require('../data/seed');

const router = express.Router();

const MAX_PER_GROUP = 5;

router.get('/', requireAuth, (req, res) => {
  const q = (req.query.q || '').trim().toLowerCase();
  if (!q) return res.json({ skills: [], companies: [], jobs: [] });

  const skills = Object.keys(RESOURCES_BY_SKILL)
    .filter((name) => name.toLowerCase().includes(q))
    .slice(0, MAX_PER_GROUP)
    .map((name) => ({ type: 'skill', name }));

  const companies = COMPANIES
    .filter((c) => c.name.toLowerCase().includes(q))
    .slice(0, MAX_PER_GROUP)
    .map((c) => ({ type: 'company', name: c.name, salary: c.salary }));

  const jobs = JOBS
    .filter((j) =>
      j.role.toLowerCase().includes(q) ||
      j.company.toLowerCase().includes(q) ||
      j.location.toLowerCase().includes(q)
    )
    .slice(0, MAX_PER_GROUP)
    .map((j) => ({ type: 'job', id: j.id, role: j.role, company: j.company, location: j.location }));

  res.json({ skills, companies, jobs });
});

module.exports = router;
