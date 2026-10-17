const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { JOBS } = require('../data/seed');

const router = express.Router();

const STATUSES = ['Applied', 'Interview Scheduled', 'Rejected', 'Selected'];

router.get('/', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT * FROM applications WHERE user_id = ? ORDER BY applied_at DESC').all(req.user.id);
  res.json({ applications: rows });
});

router.post('/', requireAuth, (req, res) => {
  const { jobId, company, role } = req.body;
  let finalCompany = company, finalRole = role;
  if (jobId) {
    const job = JOBS.find((j) => j.id === jobId);
    if (job) { finalCompany = job.company; finalRole = job.role; }
  }
  if (!finalCompany || !finalRole) return res.status(400).json({ error: 'company and role are required' });

  // Idempotent: tracking the same role at the same company twice shouldn't
  // spam duplicate rows and duplicate "Applied to..." notifications — return
  // the existing real application instead of creating noise.
  const existing = db.prepare('SELECT * FROM applications WHERE user_id = ? AND company = ? AND role = ?').get(req.user.id, finalCompany, finalRole);
  if (existing) return res.json({ application: existing, alreadyTracked: true });

  const info = db.prepare('INSERT INTO applications (user_id, company, role, status) VALUES (?,?,?,?)').run(req.user.id, finalCompany, finalRole, 'Applied');
  db.prepare('INSERT INTO notifications (user_id, title) VALUES (?, ?)').run(req.user.id, `📌 Applied to ${finalRole} @ ${finalCompany}`);
  const row = db.prepare('SELECT * FROM applications WHERE id = ?').get(info.lastInsertRowid);
  res.json({ application: row });
});

router.patch('/:id/status', requireAuth, (req, res) => {
  const { status } = req.body;
  if (!STATUSES.includes(status)) return res.status(400).json({ error: `status must be one of ${STATUSES.join(', ')}` });
  const app = db.prepare('SELECT * FROM applications WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!app) return res.status(404).json({ error: 'Application not found' });
  db.prepare('UPDATE applications SET status = ? WHERE id = ?').run(status, req.params.id);
  if (status === 'Interview Scheduled') {
    db.prepare('INSERT INTO notifications (user_id, title) VALUES (?, ?)').run(req.user.id, `🎤 Interview scheduled: ${app.role} @ ${app.company}`);
  }
  res.json({ application: db.prepare('SELECT * FROM applications WHERE id = ?').get(req.params.id) });
});

module.exports = router;
