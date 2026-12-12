const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { extractSkills, analyzeResume } = require('../lib/analysis');
const { extractPdfText } = require('../lib/pdfText');
const { notifyUser } = require('../lib/notify');

const router = express.Router();

const uploadDir = process.env.DATA_DIR ? path.join(process.env.DATA_DIR, 'uploads') : path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({
  dest: uploadDir,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = /pdf|docx?|msword|officedocument/.test(file.mimetype) || /\.(pdf|docx?)$/i.test(file.originalname);
    cb(ok ? null : new Error('Only PDF and DOCX files are supported'), ok);
  },
});

async function extractText(filePath, originalName) {
  const ext = path.extname(originalName).toLowerCase();
  if (ext === '.pdf') {
    return extractPdfText(filePath);
  }
  if (ext === '.docx') {
    const mammoth = require('mammoth');
    const result = await mammoth.extractRawText({ path: filePath });
    return result.value;
  }
  // .doc (legacy) - best effort raw read
  return fs.readFileSync(filePath, 'utf8').replace(/[^\x20-\x7E\n]/g, ' ');
}

router.post('/upload', requireAuth, upload.single('resume'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded (field name must be "resume")' });
  try {
    const rawText = await extractText(req.file.path, req.file.originalname);
    if (!rawText || rawText.trim().length < 20) {
      return res.status(422).json({ error: 'Could not extract readable text from this file. Try a different PDF/DOCX export.' });
    }
    const [analysis, skills] = await Promise.all([analyzeResume(rawText), extractSkills(rawText)]);

    const info = db.prepare(`
      INSERT INTO resumes (user_id, file_name, raw_text, score, checks, suggestions, extracted_skills, source)
      VALUES (?,?,?,?,?,?,?,?)
    `).run(req.user.id, req.file.originalname, rawText, analysis.score, JSON.stringify(analysis.checks), JSON.stringify(analysis.suggestions), JSON.stringify(skills), analysis.source || 'rule-based');

    // cleanup temp upload from disk once text is extracted & stored in DB
    fs.unlink(req.file.path, () => {});

    notifyUser(req.user.id, `📄 Resume analyzed — scored ${analysis.score}/100. ${analysis.score < 70 ? 'Check Resume Analysis for real fixes to raise it.' : 'Solid score — keep it updated as you add skills.'}`);

    res.json({
      id: info.lastInsertRowid,
      fileName: req.file.originalname,
      score: analysis.score,
      checks: analysis.checks,
      suggestions: analysis.suggestions,
      extractedSkills: skills,
      wordCount: analysis.wordCount,
      source: analysis.source || 'rule-based',
    });
  } catch (err) {
    fs.unlink(req.file.path, () => {});
    console.error(err);
    res.status(500).json({ error: 'Failed to parse resume: ' + err.message });
  }
});

router.get('/latest', requireAuth, (req, res) => {
  const row = db.prepare('SELECT * FROM resumes WHERE user_id = ? ORDER BY uploaded_at DESC LIMIT 1').get(req.user.id);
  if (!row) return res.json({ resume: null });
  res.json({
    resume: {
      id: row.id,
      fileName: row.file_name,
      score: row.score,
      checks: JSON.parse(row.checks),
      suggestions: JSON.parse(row.suggestions),
      extractedSkills: JSON.parse(row.extracted_skills),
      source: row.source || 'rule-based',
      uploadedAt: row.uploaded_at,
    },
  });
});

module.exports = router;
