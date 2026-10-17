const db = require('../db');
const { notifyUser } = require('./notify');

// A user's "real" skill set = union of what they typed into their profile
// and what was actually extracted from their most recently uploaded resume.
function getUserSkills(userId) {
  const profile = db.prepare('SELECT current_skills FROM profiles WHERE user_id = ?').get(userId);
  const resume = db.prepare('SELECT extracted_skills FROM resumes WHERE user_id = ? ORDER BY uploaded_at DESC LIMIT 1').get(userId);

  const profileSkills = profile && profile.current_skills ? JSON.parse(profile.current_skills) : [];
  const resumeSkills = resume && resume.extracted_skills ? JSON.parse(resume.extracted_skills) : [];

  return Array.from(new Set([...profileSkills, ...resumeSkills]));
}

function getUserCareer(userId) {
  const { CAREERS } = require('../data/seed');
  const profile = db.prepare('SELECT career_id FROM profiles WHERE user_id = ?').get(userId);
  if (!profile || !profile.career_id) return null;
  return CAREERS.find((c) => c.id === profile.career_id) || null;
}

// Really adds a skill to the user's verified profile (not just a UI flag) —
// this is what moves a skill from "Missing" to "Have" everywhere in the app
// (Skill Gap, Roadmap, Job match %), because everything reads through
// getUserSkills() above. Called only after a student passes a real mastery
// check (AI quiz) or explicitly self-declares, never automatically.
//
// `meta` (optional) records real provenance — method: 'quiz'|'self-declared',
// score: the actual quiz % (or null for self-declared) — into
// skill_verifications, so the resume builder can later show a genuine
// "Verified Skills" section instead of an unlabeled flat list. Skills added
// during onboarding profile setup call this with no `meta`, so they're
// correctly left out of that section (never fabricated as "verified").
function addLearnedSkill(userId, skill, meta) {
  const existing = db.prepare('SELECT current_skills FROM profiles WHERE user_id = ?').get(userId);
  const skills = existing && existing.current_skills ? JSON.parse(existing.current_skills) : [];
  if (!skills.includes(skill)) skills.push(skill);
  const skillsJson = JSON.stringify(skills);
  if (existing) {
    db.prepare('UPDATE profiles SET current_skills = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?').run(skillsJson, userId);
  } else {
    db.prepare('INSERT INTO profiles (user_id, current_skills) VALUES (?, ?)').run(userId, skillsJson);
  }

  if (meta && meta.method) {
    db.prepare(`
      INSERT INTO skill_verifications (user_id, skill, method, score, verified_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(user_id, skill) DO UPDATE SET method = excluded.method, score = excluded.score, verified_at = CURRENT_TIMESTAMP
    `).run(userId, skill, meta.method, Number.isInteger(meta.score) ? meta.score : null);

    const scoreNote = Number.isInteger(meta.score) ? ` (scored ${meta.score}%)` : '';
    notifyUser(userId, `🎉 ${skill} added to your verified skills${scoreNote} — great work!`);
  }

  return skills;
}

// Real, evidence-backed skills only — every row here corresponds to an
// actual passed quiz or explicit self-declaration made through the Roadmap
// "Verify & Add to My Skills" flow, never a skill just typed into onboarding.
function getVerifiedSkills(userId) {
  return db.prepare('SELECT skill, method, score, verified_at FROM skill_verifications WHERE user_id = ? ORDER BY verified_at DESC').all(userId);
}

module.exports = { getUserSkills, getUserCareer, addLearnedSkill, getVerifiedSkills };
