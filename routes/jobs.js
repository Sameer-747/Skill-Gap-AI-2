const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { getUserSkills } = require('../lib/userSkills');
const { matchPercent } = require('../lib/analysis');
const { buildJobSearchLinks } = require('../lib/jobLinks');
const { isJobSearchEnabled, searchLiveJobs } = require('../lib/jobSearch');
const { JOBS, COMPANIES } = require('../data/seed');

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  const userSkills = getUserSkills(req.user.id);
  const jobs = JOBS
    .map((j) => ({ ...j, match: matchPercent(userSkills, j.requiredSkills), links: buildJobSearchLinks(j.role, j.location) }))
    .sort((a, b) => b.match - a.match);
  res.json({ jobs });
});

// Real live listings from Adzuna's free job API (if a free key is configured
// via ADZUNA_APP_ID/ADZUNA_APP_KEY) — genuine current postings with a real
// link straight to the source, not fabricated data. If no key is set, this
// reports `enabled: false` rather than an error, so the UI can show setup
// instructions instead of breaking.
router.get('/live', requireAuth, async (req, res) => {
  if (!isJobSearchEnabled()) return res.json({ enabled: false, results: [] });
  try {
    const what = (req.query.what || '').toString().trim();
    const where = (req.query.where || '').toString().trim();
    const results = await searchLiveJobs({ what, where });
    res.json({ enabled: true, results });
  } catch (err) {
    res.status(502).json({ enabled: true, error: err.message, results: [] });
  }
});

router.get('/companies', (req, res) => {
  res.json({ companies: COMPANIES.map(({ requiredSkills, ...rest }) => rest) });
});

router.get('/companies/:name', requireAuth, (req, res) => {
  const c = COMPANIES.find((x) => x.name.toLowerCase() === req.params.name.toLowerCase());
  if (!c) return res.status(404).json({ error: 'Company not found' });
  const userSkills = getUserSkills(req.user.id);
  res.json({ company: { ...c, match: matchPercent(userSkills, c.requiredSkills) } });
});

module.exports = router;
