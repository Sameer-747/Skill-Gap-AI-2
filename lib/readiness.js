// One place that computes a student's placement readiness, so the student
// dashboard and the faculty portal always show the same numbers.
const db = require('../db');
const { getUserSkills, getUserCareer } = require('./userSkills');
const { computeSkillGap } = require('./analysis');
const { CAREERS, PROJECTS, CODING_QUESTIONS } = require('../data/seed');

const TOTAL_PROJECTS = Object.values(PROJECTS).flat().length;

function computeReadiness(userId) {
  const resume = db.prepare('SELECT score FROM resumes WHERE user_id = ? ORDER BY uploaded_at DESC LIMIT 1').get(userId);
  const resumeScore = resume ? resume.score : 0;

  const userSkills = getUserSkills(userId);
  const careerSet = getUserCareer(userId);
  const career = careerSet || CAREERS[0];
  const gap = computeSkillGap(userSkills, career.requiredSkills);

  const attempts = db.prepare('SELECT overall FROM interview_attempts WHERE user_id = ?').all(userId);
  const interviewScore = attempts.length ? Math.round(attempts.reduce((s, a) => s + a.overall, 0) / attempts.length) : 0;

  const completedProjects = db.prepare('SELECT COUNT(*) as c FROM project_progress WHERE user_id = ? AND completed = 1').get(userId).c;
  const projectScore = TOTAL_PROJECTS ? Math.min(100, Math.round((completedProjects / TOTAL_PROJECTS) * 100)) : 0;

  const solvedCoding = db.prepare('SELECT COUNT(*) as c FROM coding_progress WHERE user_id = ? AND solved = 1').get(userId).c;
  const codingScore = CODING_QUESTIONS.length ? Math.min(100, Math.round((solvedCoding / CODING_QUESTIONS.length) * 100)) : 0;

  const overall = Math.round((resumeScore + gap.matchPct + interviewScore + projectScore) / 4);

  return {
    stats: { resume: resumeScore, skills: gap.matchPct, interview: interviewScore, projects: projectScore, coding: codingScore, overall },
    career: { id: career.id, title: career.title, chosen: !!careerSet },
    gap, userSkills, hasResume: !!resume, interviewCount: attempts.length,
  };
}

module.exports = { computeReadiness };
