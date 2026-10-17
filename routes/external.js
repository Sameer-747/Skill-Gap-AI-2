const express = require('express');
const { requireAuth } = require('../middleware/auth');
const {
  analyzeLinkedIn,
  fetchGitHubProfile, analyzeGitHub,
  fetchPortfolioSite, analyzePortfolio,
} = require('../lib/externalAnalysis');

const router = express.Router();

router.post('/linkedin', requireAuth, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || text.trim().length < 20) return res.status(400).json({ error: 'Paste at least a few sentences from your LinkedIn profile (headline/about/experience).' });
    const analysis = await analyzeLinkedIn(text);
    res.json({ analysis });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to analyze LinkedIn text: ' + err.message });
  }
});

router.post('/github', requireAuth, async (req, res) => {
  try {
    const { username } = req.body;
    if (!username || !username.trim()) return res.status(400).json({ error: 'username is required' });
    const stats = await fetchGitHubProfile(username.trim());
    const analysis = await analyzeGitHub(stats);
    res.json({ stats, analysis });
  } catch (err) {
    const status = /not found/i.test(err.message) ? 404 : /rate limit/i.test(err.message) ? 429 : 502;
    res.status(status).json({ error: err.message });
  }
});

router.post('/portfolio', requireAuth, async (req, res) => {
  try {
    const { url } = req.body;
    if (!url || !url.trim()) return res.status(400).json({ error: 'url is required' });
    const page = await fetchPortfolioSite(url.trim());
    const analysis = await analyzePortfolio(page);
    res.json({
      page: { url: page.url, title: page.title, description: page.description, wordCount: page.wordCount, hasContactInfo: page.hasContactInfo, hasProjectsSection: page.hasProjectsSection },
      analysis,
    });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

module.exports = router;
