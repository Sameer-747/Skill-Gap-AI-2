const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { getUserSkills, getUserCareer } = require('../lib/userSkills');
const { computeSkillGap } = require('../lib/analysis');
const { CAREERS, PROJECTS, CODING_QUESTIONS } = require('../data/seed');

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  const userId = req.user.id;

  const resume = db.prepare('SELECT score FROM resumes WHERE user_id = ? ORDER BY uploaded_at DESC LIMIT 1').get(userId);
  const resumeScore = resume ? resume.score : 0;

  const userSkills = getUserSkills(userId);
  const career = getUserCareer(userId) || CAREERS[0];
  const gap = computeSkillGap(userSkills, career.requiredSkills);

  const attempts = db.prepare('SELECT overall FROM interview_attempts WHERE user_id = ?').all(userId);
  const interviewScore = attempts.length ? Math.round(attempts.reduce((s, a) => s + a.overall, 0) / attempts.length) : 0;

  const totalProjects = Object.values(PROJECTS).flat().length;
  const completedProjects = db.prepare('SELECT COUNT(*) as c FROM project_progress WHERE user_id = ? AND completed = 1').get(userId).c;
  const projectScore = totalProjects ? Math.round((completedProjects / totalProjects) * 100) : 0;

  const solvedCoding = db.prepare('SELECT COUNT(*) as c FROM coding_progress WHERE user_id = ? AND solved = 1').get(userId).c;
  const codingScore = CODING_QUESTIONS.length ? Math.round((solvedCoding / CODING_QUESTIONS.length) * 100) : 0;

  const overall = Math.round((resumeScore + gap.matchPct + interviewScore + projectScore) / 4);

  const applications = db.prepare('SELECT COUNT(*) as c FROM applications WHERE user_id = ?').get(userId).c;

  res.json({
    stats: {
      resume: resumeScore,
      skills: gap.matchPct,
      interview: interviewScore,
      projects: projectScore,
      coding: codingScore,
      overall,
    },
    applicationsCount: applications,
    career: { id: career.id, title: career.title },
  });
});

module.exports = router;
