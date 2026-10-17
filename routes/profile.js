const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { CAREERS } = require('../data/seed');

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  const row = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(req.user.id);
  if (!row) return res.json({ profile: null });
  const career = CAREERS.find((c) => c.id === row.career_id) || null;
  res.json({
    profile: {
      ...row,
      current_skills: row.current_skills ? JSON.parse(row.current_skills) : [],
      career,
    },
  });
});

router.put('/', requireAuth, (req, res) => {
  // node:sqlite's parameter binder (unlike better-sqlite3) throws on `undefined` —
  // it only accepts null/number/string/bigint/Buffer. Coerce every optional field
  // to null so a partial profile update never crashes the server.
  const nn = (v) => (v === undefined ? null : v);
  const {
    rollNumber, college, department, graduationYear, cgpa, preferredLocation, currentSkills, careerId,
    phone, address, linkedinUrl, githubUrl,
  } = req.body;
  const existing = db.prepare('SELECT user_id FROM profiles WHERE user_id = ?').get(req.user.id);
  // Every field is a true partial update via COALESCE: a field omitted from
  // the request body keeps its existing value instead of being wiped to
  // null. This matters because the Resume Builder page saves just the one
  // or two fields a student edited (e.g. only `phone`) — it must never
  // clobber college/skills/career that were set elsewhere (onboarding).
  const skillsJson = currentSkills !== undefined ? JSON.stringify(currentSkills || []) : null;

  if (existing) {
    db.prepare(`UPDATE profiles SET
        roll_number=COALESCE(?, roll_number),
        college=COALESCE(?, college),
        department=COALESCE(?, department),
        graduation_year=COALESCE(?, graduation_year),
        cgpa=COALESCE(?, cgpa),
        preferred_location=COALESCE(?, preferred_location),
        current_skills=COALESCE(?, current_skills),
        career_id=COALESCE(?, career_id),
        phone=COALESCE(?, phone),
        address=COALESCE(?, address),
        linkedin_url=COALESCE(?, linkedin_url),
        github_url=COALESCE(?, github_url),
        updated_at=CURRENT_TIMESTAMP
      WHERE user_id=?`)
      .run(nn(rollNumber), nn(college), nn(department), nn(graduationYear), nn(cgpa), nn(preferredLocation), skillsJson, nn(careerId), nn(phone), nn(address), nn(linkedinUrl), nn(githubUrl), req.user.id);
  } else {
    db.prepare(`INSERT INTO profiles (user_id, roll_number, college, department, graduation_year, cgpa, preferred_location, current_skills, career_id, phone, address, linkedin_url, github_url) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(req.user.id, nn(rollNumber), nn(college), nn(department), nn(graduationYear), nn(cgpa), nn(preferredLocation), skillsJson || '[]', nn(careerId), nn(phone), nn(address), nn(linkedinUrl), nn(githubUrl));
  }
  const row = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(req.user.id);
  res.json({ profile: { ...row, current_skills: JSON.parse(row.current_skills || '[]') } });
});

router.put('/career', requireAuth, (req, res) => {
  const { careerId } = req.body;
  if (!CAREERS.find((c) => c.id === careerId)) return res.status(400).json({ error: 'Unknown career id' });
  const existing = db.prepare('SELECT user_id FROM profiles WHERE user_id = ?').get(req.user.id);
  if (existing) {
    db.prepare('UPDATE profiles SET career_id = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?').run(careerId, req.user.id);
  } else {
    db.prepare('INSERT INTO profiles (user_id, career_id) VALUES (?, ?)').run(req.user.id, careerId);
  }
  res.json({ ok: true, career: CAREERS.find((c) => c.id === careerId) });
});

router.get('/careers', (req, res) => {
  res.json({ careers: CAREERS.map(({ id, title, icon, desc }) => ({ id, title, icon, desc })) });
});

module.exports = router;
