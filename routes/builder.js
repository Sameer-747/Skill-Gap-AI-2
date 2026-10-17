const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { getUserSkills, getUserCareer } = require('../lib/userSkills');
const {
  buildResume, getCompletedProjects, getEducation, getCertifications,
  getContact, getExperience, addExperience, updateExperience, deleteExperience,
} = require('../lib/resumeBuilder');
const { buildResumePdf, buildResumeDocx } = require('../lib/resumeDocs');
const { CAREERS } = require('../data/seed');

const router = express.Router();

// AI-powered (with rule-based fallback): a genuinely complete resume — header
// (incl. real contact/link fields), summary, skills, education, experience
// (student-entered) and projects (only ones actually marked complete in the
// Projects tab — never fabricated).
router.get('/generate', requireAuth, async (req, res) => {
  try {
    const user = db.prepare('SELECT name, email FROM users WHERE id = ?').get(req.user.id);
    const profile = db.prepare('SELECT preferred_location FROM profiles WHERE user_id = ?').get(req.user.id);
    const skills = getUserSkills(req.user.id);
    const career = getUserCareer(req.user.id) || CAREERS[0];
    const education = getEducation(req.user.id);
    const completedProjects = getCompletedProjects(req.user.id);
    const certifications = getCertifications(req.user.id);
    const contact = getContact(req.user.id);
    const experience = getExperience(req.user.id);

    const resume = await buildResume({
      name: user.name,
      email: user.email,
      career,
      skills,
      education,
      completedProjects,
      preferredLocation: profile && profile.preferred_location,
      certifications,
      contact,
      experience,
    });
    res.json(resume);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to generate resume: ' + err.message });
  }
});

/* ============================ EXPERIENCE / INTERNSHIPS (student-entered) ============================ */

router.get('/experience', requireAuth, (req, res) => {
  res.json({ experience: getExperience(req.user.id) });
});

function validateExperienceBody(body) {
  return body && typeof body.title === 'string' && body.title.trim().length > 0;
}

router.post('/experience', requireAuth, (req, res) => {
  if (!validateExperienceBody(req.body)) return res.status(400).json({ error: 'A title is required.' });
  const id = addExperience(req.user.id, req.body);
  res.json({ experience: getExperience(req.user.id), id });
});

router.put('/experience/:id', requireAuth, (req, res) => {
  if (!validateExperienceBody(req.body)) return res.status(400).json({ error: 'A title is required.' });
  updateExperience(req.user.id, req.params.id, req.body);
  res.json({ experience: getExperience(req.user.id) });
});

router.delete('/experience/:id', requireAuth, (req, res) => {
  deleteExperience(req.user.id, req.params.id);
  res.json({ experience: getExperience(req.user.id) });
});

function validateResumeBody(body) {
  return body && body.header && typeof body.header === 'object';
}

router.post('/download/pdf', requireAuth, async (req, res) => {
  try {
    if (!validateResumeBody(req.body)) return res.status(400).json({ error: 'A generated resume object is required — generate one first.' });
    const buffer = await buildResumePdf(req.body);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="resume.pdf"');
    res.send(buffer);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to build PDF: ' + err.message });
  }
});

router.post('/download/docx', requireAuth, async (req, res) => {
  try {
    if (!validateResumeBody(req.body)) return res.status(400).json({ error: 'A generated resume object is required — generate one first.' });
    const buffer = await buildResumeDocx(req.body);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', 'attachment; filename="resume.docx"');
    res.send(buffer);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to build DOCX: ' + err.message });
  }
});

module.exports = router;
