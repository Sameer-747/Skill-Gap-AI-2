require('dotenv').config(); // loads GROQ_API_KEY (and any other config) from .env if present

const express = require('express');
const path = require('path');

require('./db'); // initializes the SQLite schema on boot

const app = express();
const PORT = process.env.PORT || 3000;

if (process.env.GROQ_API_KEY) {
  console.log('  AI features: ON (Groq, model ' + (process.env.AI_MODEL || 'openai/gpt-oss-120b') + ')');
} else {
  console.log('  AI features: OFF (no GROQ_API_KEY set — using rule-based fallback logic). See .env.example.');
}

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/profile', require('./routes/profile'));
app.use('/api/resume', require('./routes/resume'));
app.use('/api/skills', require('./routes/skills'));
app.use('/api/jobs', require('./routes/jobs'));
app.use('/api/applications', require('./routes/applications'));
app.use('/api/coding', require('./routes/coding'));
app.use('/api/interview', require('./routes/interview'));
app.use('/api/mentor', require('./routes/mentor'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/builder', require('./routes/builder'));
app.use('/api/predictions', require('./routes/predictions'));
app.use('/api/documents', require('./routes/documents'));
app.use('/api/networking', require('./routes/networking'));
app.use('/api/external', require('./routes/external'));
app.use('/api/assessment', require('./routes/assessment'));
app.use('/api/search', require('./routes/search'));
app.use('/api/company-tests', require('./routes/companyTests'));
app.use('/api/faculty', require('./routes/faculty'));
app.use('/api/college', require('./routes/college'));

app.get('/api/health', (req, res) => res.json({ ok: true }));
// Open http://localhost:3000/api/ai-status to test the AI connection live.
app.get('/api/ai-status', async (req, res) => res.json(await require('./lib/ai').checkAi()));

// SPA fallback: any non-API GET request serves the frontend shell.
app.get(/^\/(?!api).*/, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`\n  SkillGap AI running → http://localhost:${PORT}\n`);
});
