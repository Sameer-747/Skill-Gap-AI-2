// Faculty / placement-officer portal. Faculty see only students who chose
// to join their college with its student code, and every query below is
// scoped to the signed-in faculty member's college_id.
const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { signToken, requireAuth } = require('../middleware/auth');
const { computeReadiness } = require('../lib/readiness');
const { PASS_MARK, LEVELS } = require('../data/companyTests');

const router = express.Router();

const DAY = 24 * 60 * 60 * 1000;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I to avoid misreading
const randomPart = (n) => Array.from(crypto.randomBytes(n), (b) => ALPHABET[b % ALPHABET.length]).join('');
function prefixFor(name) {
  const initials = String(name).split(/\s+/).filter((w) => /^[A-Za-z]/.test(w) && !/^(of|and|the|for|&)$/i.test(w)).map((w) => w[0].toUpperCase()).join('').slice(0, 4);
  return initials || 'COL';
}
function uniqueCode(prefix, column) {
  for (let i = 0; i < 20; i++) {
    const code = `${prefix}-${randomPart(5)}`;
    if (!db.prepare(`SELECT 1 FROM colleges WHERE ${column} = ?`).get(code)) return code;
  }
  throw new Error('Could not generate a unique code');
}
// SQLite CURRENT_TIMESTAMP is "YYYY-MM-DD HH:MM:SS" in UTC; other tables store ISO strings.
const ts = (s) => (!s ? 0 : Date.parse(String(s).includes('T') ? s : String(s).replace(' ', 'T') + 'Z') || 0);

/* ----------------------------- sign up ----------------------------- */

router.post('/register', (req, res) => {
  const { name, email, password, department, collegeName, facultyCode } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email and password are required.' });
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  if (!collegeName && !facultyCode) return res.status(400).json({ error: 'Enter your college name, or a faculty code from a colleague.' });
  const mail = String(email).toLowerCase().trim();
  if (db.prepare('SELECT id FROM users WHERE email = ?').get(mail)) return res.status(409).json({ error: 'An account with this email already exists. Log in instead.' });

  let college;
  if (facultyCode) {
    college = db.prepare('SELECT * FROM colleges WHERE faculty_code = ?').get(String(facultyCode).trim().toUpperCase());
    if (!college) return res.status(404).json({ error: 'That faculty code was not found. Check it with your colleague, or create a new college instead.' });
  } else {
    const nm = String(collegeName).trim();
    const prefix = prefixFor(nm);
    const info = db.prepare('INSERT INTO colleges (name, student_code, faculty_code) VALUES (?,?,?)').run(nm, uniqueCode(prefix, 'student_code'), uniqueCode('F' + prefix, 'faculty_code'));
    college = db.prepare('SELECT * FROM colleges WHERE id = ?').get(info.lastInsertRowid);
  }
  const hash = bcrypt.hashSync(password, 10);
  const info = db.prepare(`INSERT INTO users (name, email, password_hash, role, college_id, faculty_department) VALUES (?,?,?,?,?,?)`)
    .run(String(name).trim(), mail, hash, 'faculty', college.id, department ? String(department).trim() : null);
  const user = { id: Number(info.lastInsertRowid), name: String(name).trim(), email: mail, role: 'faculty' };
  res.json({ token: signToken(user), user });
});

/* ----------------------------- guard ----------------------------- */

function requireFaculty(req, res, next) {
  requireAuth(req, res, () => {
    const row = db.prepare('SELECT id, name, email, role, college_id, faculty_department FROM users WHERE id = ?').get(req.user.id);
    if (!row || row.role !== 'faculty' || !row.college_id) return res.status(403).json({ error: 'This area is for faculty accounts only.' });
    req.faculty = row;
    req.college = db.prepare('SELECT * FROM colleges WHERE id = ?').get(row.college_id);
    next();
  });
}

/* ------------------------- per-student metrics ------------------------- */

function studentMetrics(u) {
  const r = computeReadiness(u.id);
  const p = db.prepare('SELECT roll_number, department, graduation_year, cgpa FROM profiles WHERE user_id = ?').get(u.id) || {};
  const tests = db.prepare(`SELECT company, level, paper_no, score, status, violations, started_at, submitted_at FROM company_test_attempts WHERE user_id = ? AND status NOT IN ('in_progress','abandoned')`).all(u.id);
  const scored = tests.filter((t) => t.status === 'submitted' || t.status === 'expired');
  const passed = scored.filter((t) => (t.score ?? 0) >= PASS_MARK);
  const terminated = tests.filter((t) => t.status === 'terminated').length;
  const highest = {};
  for (const t of passed) highest[t.company] = Math.max(highest[t.company] || 0, t.level);
  const apps = db.prepare('SELECT company, role, status, applied_at FROM applications WHERE user_id = ?').all(u.id);
  const byStatus = (s) => apps.filter((a) => a.status === s).length;

  const times = [
    ts(u.created_at),
    ...tests.map((t) => ts(t.submitted_at || t.started_at)),
    ...apps.map((a) => ts(a.applied_at)),
    ts((db.prepare('SELECT MAX(uploaded_at) m FROM resumes WHERE user_id = ?').get(u.id) || {}).m),
    ts((db.prepare('SELECT MAX(created_at) m FROM interview_attempts WHERE user_id = ?').get(u.id) || {}).m),
    ts((db.prepare('SELECT MAX(created_at) m FROM mentor_messages WHERE user_id = ?').get(u.id) || {}).m),
    ts((db.prepare('SELECT MAX(updated_at) m FROM coding_progress WHERE user_id = ?').get(u.id) || {}).m),
    ts((db.prepare('SELECT MAX(last_viewed_at) m FROM skill_engagement WHERE user_id = ?').get(u.id) || {}).m),
    ts((db.prepare('SELECT MAX(verified_at) m FROM skill_verifications WHERE user_id = ?').get(u.id) || {}).m),
  ];
  const lastActive = Math.max(...times);
  const inactiveDays = lastActive ? Math.floor((Date.now() - lastActive) / DAY) : null;

  const flags = [];
  if (!r.hasResume) flags.push('No resume');
  if (!tests.length) flags.push('No company test');
  if (!apps.length) flags.push('Not applying');
  if (inactiveDays == null || inactiveDays > 14) flags.push('Inactive 14+ days');
  if (terminated) flags.push('Proctor ended a paper');

  return {
    id: u.id, name: u.name, email: u.email, joinedAt: u.college_joined_at,
    rollNumber: p.roll_number || null, department: p.department || null, year: p.graduation_year || null, cgpa: p.cgpa || null,
    career: r.career.title, readiness: r.stats.overall, stats: r.stats,
    missing: r.gap.missing, have: r.gap.have,
    tests: { taken: tests.length, scored: scored.length, passed: passed.length, terminated, best: scored.length ? Math.max(...scored.map((t) => t.score ?? 0)) : null, companies: [...new Set(tests.map((t) => t.company))], highest },
    applications: { total: apps.length, interviewing: byStatus('Interview Scheduled'), selected: byStatus('Selected'), rejected: byStatus('Rejected') },
    interviews: r.interviewCount,
    lastActive: lastActive ? new Date(lastActive).toISOString() : null, inactiveDays,
    flags,
  };
}

function collegeStudents(collegeId) {
  return db.prepare(`SELECT id, name, email, created_at, college_joined_at FROM users WHERE college_id = ? AND COALESCE(role,'student') = 'student' ORDER BY name`).all(collegeId);
}

/* ----------------------------- endpoints ----------------------------- */

router.get('/me', requireFaculty, (req, res) => {
  const faculty = db.prepare(`SELECT name, email, faculty_department AS department FROM users WHERE college_id = ? AND role = 'faculty' ORDER BY name`).all(req.college.id);
  res.json({
    me: { name: req.faculty.name, email: req.faculty.email, department: req.faculty.faculty_department },
    college: { name: req.college.name, studentCode: req.college.student_code, facultyCode: req.college.faculty_code },
    faculty,
  });
});

router.post('/codes/rotate', requireFaculty, (req, res) => {
  const code = uniqueCode(prefixFor(req.college.name), 'student_code');
  db.prepare('UPDATE colleges SET student_code = ? WHERE id = ?').run(code, req.college.id);
  res.json({ studentCode: code });
});

router.get('/overview', requireFaculty, (req, res) => {
  const students = collegeStudents(req.college.id).map(studentMetrics);
  const n = students.length;
  const pct = (x) => (n ? Math.round((x / n) * 100) : 0);
  const avg = (arr) => (arr.length ? Math.round(arr.reduce((s, x) => s + x, 0) / arr.length) : 0);

  const buckets = [
    { label: '0–24%', min: 0, max: 24 }, { label: '25–49%', min: 25, max: 49 },
    { label: '50–74%', min: 50, max: 74 }, { label: '75–100%', min: 75, max: 100 },
  ].map((b) => ({ label: b.label, count: students.filter((s) => s.readiness >= b.min && s.readiness <= b.max).length }));

  const funnel = [
    { key: 'joined', label: 'Joined', count: n },
    { key: 'resume', label: 'Uploaded a resume', count: students.filter((s) => !s.flags.includes('No resume')).length },
    { key: 'tested', label: 'Took a company test', count: students.filter((s) => s.tests.taken > 0).length },
    { key: 'passed', label: `Passed a paper (${PASS_MARK}%+)`, count: students.filter((s) => s.tests.passed > 0).length },
    { key: 'applied', label: 'Applied to a job', count: students.filter((s) => s.applications.total > 0).length },
    { key: 'interview', label: 'Got an interview', count: students.filter((s) => s.applications.interviewing + s.applications.selected > 0).length },
    { key: 'selected', label: 'Selected', count: students.filter((s) => s.applications.selected > 0).length },
  ];

  // Company test performance across the college.
  const ids = students.map((s) => s.id);
  const rows = ids.length ? db.prepare(`SELECT user_id, company, level, score, status FROM company_test_attempts WHERE user_id IN (${ids.map(() => '?').join(',')}) AND status NOT IN ('in_progress','abandoned')`).all(...ids) : [];
  const byCompany = {};
  for (const r of rows) {
    const c = byCompany[r.company] || (byCompany[r.company] = { company: r.company, papers: 0, scored: [], passed: 0, terminated: 0, students: new Set(), levels: Array.from({ length: LEVELS }, () => new Set()) });
    c.papers++; c.students.add(r.user_id);
    if (r.status === 'terminated') c.terminated++;
    else { c.scored.push(r.score ?? 0); if ((r.score ?? 0) >= PASS_MARK) { c.passed++; c.levels[r.level - 1].add(r.user_id); } }
  }
  const companies = Object.values(byCompany).map((c) => ({
    company: c.company, students: c.students.size, papers: c.papers, avgScore: avg(c.scored),
    passRate: c.scored.length ? Math.round((c.passed / c.scored.length) * 100) : 0, terminated: c.terminated,
    passedByLevel: c.levels.map((s) => s.size),
  })).sort((a, b) => b.students - a.students || b.papers - a.papers);

  // Skills the class is missing most, for planning workshops.
  const missCount = {};
  for (const s of students) for (const m of s.missing) missCount[m] = (missCount[m] || 0) + 1;
  const skillGaps = Object.entries(missCount).map(([skill, count]) => ({ skill, count, pct: pct(count) })).sort((a, b) => b.count - a.count).slice(0, 10);

  const careers = {};
  for (const s of students) careers[s.career] = (careers[s.career] || 0) + 1;

  const attention = students
    .filter((s) => s.flags.length)
    .sort((a, b) => b.flags.length - a.flags.length || a.readiness - b.readiness)
    .slice(0, 8)
    .map((s) => ({ id: s.id, name: s.name, department: s.department, readiness: s.readiness, flags: s.flags }));

  const nameOf = Object.fromEntries(students.map((s) => [s.id, s.name]));
  const recentTerminated = ids.length ? db.prepare(`SELECT user_id, company, level, submitted_at, violation_log FROM company_test_attempts WHERE user_id IN (${ids.map(() => '?').join(',')}) AND status = 'terminated' ORDER BY submitted_at DESC LIMIT 10`).all(...ids)
    .map((r) => { let reasons = []; try { reasons = [...new Set(JSON.parse(r.violation_log || '[]').map((v) => v.type))]; } catch (e) {} return { studentId: r.user_id, name: nameOf[r.user_id], company: r.company, level: r.level, at: r.submitted_at, reasons }; }) : [];

  const top = [...students].sort((a, b) => b.readiness - a.readiness).slice(0, 5).map((s) => ({ id: s.id, name: s.name, department: s.department, readiness: s.readiness, passed: s.tests.passed }));

  res.json({
    college: { name: req.college.name, studentCode: req.college.student_code },
    totals: {
      students: n, activeWeek: students.filter((s) => s.inactiveDays != null && s.inactiveDays <= 7).length,
      avgReadiness: avg(students.map((s) => s.readiness)),
      testsTaken: rows.length, applications: students.reduce((x, s) => x + s.applications.total, 0),
      selected: students.reduce((x, s) => x + s.applications.selected, 0),
      proctorEnded: rows.filter((r) => r.status === 'terminated').length,
    },
    buckets, funnel, companies, skillGaps, attention, top, recentTerminated, passMark: PASS_MARK, maxLevel: LEVELS,
    careers: Object.entries(careers).map(([career, count]) => ({ career, count })).sort((a, b) => b.count - a.count),
    departments: [...new Set(students.map((s) => s.department).filter(Boolean))].sort(),
    years: [...new Set(students.map((s) => s.year).filter(Boolean))].sort(),
  });
});

router.get('/students', requireFaculty, (req, res) => {
  const students = collegeStudents(req.college.id).map(studentMetrics);
  res.json({ students, passMark: PASS_MARK });
});

router.get('/students/:id', requireFaculty, (req, res) => {
  const u = db.prepare(`SELECT id, name, email, created_at, college_joined_at FROM users WHERE id = ? AND college_id = ? AND COALESCE(role,'student') = 'student'`).get(Number(req.params.id), req.college.id);
  if (!u) return res.status(404).json({ error: 'That student is not part of your college.' });
  const m = studentMetrics(u);
  const tests = db.prepare(`SELECT id, company, level, paper_no, score, correct, total, status, violations, started_at, submitted_at FROM company_test_attempts WHERE user_id = ? AND status NOT IN ('in_progress','abandoned') ORDER BY id DESC LIMIT 40`).all(u.id);
  const applications = db.prepare('SELECT company, role, status, applied_at FROM applications WHERE user_id = ? ORDER BY applied_at DESC').all(u.id);
  const verified = db.prepare('SELECT skill, method, score, verified_at FROM skill_verifications WHERE user_id = ? ORDER BY verified_at DESC').all(u.id);
  const languages = db.prepare('SELECT language, score, level FROM language_assessment WHERE user_id = ?').all(u.id);
  const resume = db.prepare('SELECT score, file_name, uploaded_at FROM resumes WHERE user_id = ? ORDER BY uploaded_at DESC LIMIT 1').get(u.id) || null;
  const interviews = db.prepare('SELECT COUNT(*) n, ROUND(AVG(overall)) avg, MAX(created_at) last FROM interview_attempts WHERE user_id = ?').get(u.id);
  res.json({ student: m, tests, applications, verified, languages, resume, interviews, passMark: PASS_MARK });
});

const csvCell = (v) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };

router.post('/export', requireFaculty, (req, res) => {
  const students = collegeStudents(req.college.id).map(studentMetrics);
  const head = ['Name', 'Email', 'Roll number', 'Department', 'Graduation year', 'CGPA', 'Target role', 'Readiness %', 'Resume %', 'Skill match %', 'Interview %', 'Company tests taken', 'Papers passed', 'Best test %', 'Papers ended by proctor', 'Applications', 'Interviews', 'Selected', 'Missing skills', 'Last active', 'Flags'];
  const lines = [head.join(',')].concat(students.map((s) => [
    s.name, s.email, s.rollNumber, s.department, s.year, s.cgpa, s.career, s.readiness, s.stats.resume, s.stats.skills, s.stats.interview,
    s.tests.taken, s.tests.passed, s.tests.best, s.tests.terminated, s.applications.total, s.applications.interviewing, s.applications.selected,
    s.missing.join('; '), s.lastActive ? s.lastActive.slice(0, 10) : '', s.flags.join('; '),
  ].map(csvCell).join(',')));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${req.college.name.replace(/[^A-Za-z0-9]+/g, '_')}_placement_report.csv"`);
  res.send('﻿' + lines.join('\n'));
});

module.exports = router;
