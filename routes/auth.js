const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { OAuth2Client } = require('google-auth-library');
const db = require('../db');
const { signToken, requireAuth } = require('../middleware/auth');

const router = express.Router();

// Real Sign-in with Google: verifies the ID token's signature/audience/
// issuer against Google's own public keys (google-auth-library does this,
// not a hand-rolled JWT decode) before ever trusting the email inside it.
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const googleClient = GOOGLE_CLIENT_ID ? new OAuth2Client(GOOGLE_CLIENT_ID) : null;

router.post('/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'name, email and password are required' });
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
  if (existing) return res.status(409).json({ error: 'An account with this email already exists' });

  const hash = bcrypt.hashSync(password, 10);
  const info = db.prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)').run(name, email.toLowerCase(), hash);
  const user = { id: info.lastInsertRowid, name, email: email.toLowerCase() };
  const token = signToken(user);
  res.json({ token, user });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email and password are required' });

  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());
  if (!row) return res.status(401).json({ error: 'Invalid email or password' });

  const ok = bcrypt.compareSync(password, row.password_hash);
  if (!ok) return res.status(401).json({ error: 'Invalid email or password' });

  const user = { id: row.id, name: row.name, email: row.email, role: row.role || 'student' };
  const token = signToken(user);
  res.json({ token, user });
});

router.get('/google/config', (req, res) => {
  // Lets the frontend know whether a real Client ID is configured, and what
  // it is, without hardcoding it into the built JS bundle — so swapping keys
  // never requires a rebuild, just an .env change + restart.
  res.json({ enabled: !!googleClient, clientId: GOOGLE_CLIENT_ID });
});

router.post('/google', async (req, res) => {
  const { credential } = req.body;
  if (!googleClient) return res.status(503).json({ error: 'Google Sign-In is not configured on this server (GOOGLE_CLIENT_ID missing)' });
  if (!credential) return res.status(400).json({ error: 'Missing Google credential' });

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: GOOGLE_CLIENT_ID });
    payload = ticket.getPayload();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid Google credential: ' + err.message });
  }

  if (!payload || !payload.email) return res.status(401).json({ error: 'Google did not return an email for this account' });
  if (!payload.email_verified) return res.status(401).json({ error: 'This Google account\'s email is not verified' });

  const email = payload.email.toLowerCase();
  const name = payload.name || email.split('@')[0];
  const googleId = payload.sub;

  let row = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!row) {
    // First time this Google account has signed in here — create a real
    // account row. password_hash is a random, unusable value (never sent
    // anywhere, never known by anyone) since this column is NOT NULL but a
    // Google-only account was never given a real password.
    const randomHash = bcrypt.hashSync(crypto.randomBytes(32).toString('hex'), 10);
    const info = db.prepare('INSERT INTO users (name, email, password_hash, google_id) VALUES (?, ?, ?, ?)').run(name, email, randomHash, googleId);
    row = { id: info.lastInsertRowid, name, email };
  } else if (!row.google_id) {
    // An account with this email already existed (e.g. registered with a
    // password first) — link it to this verified Google identity rather
    // than creating a duplicate account for the same person.
    db.prepare('UPDATE users SET google_id = ? WHERE id = ?').run(googleId, row.id);
  }

  const user = { id: row.id, name: row.name, email: row.email };
  const token = signToken(user);
  res.json({ token, user });
});

router.get('/me', requireAuth, (req, res) => {
  const row = db.prepare('SELECT id, name, email, assessment_completed_at, role, college_id FROM users WHERE id = ?').get(req.user.id);
  if (!row) return res.status(404).json({ error: 'User not found' });
  res.json({ user: { id: row.id, name: row.name, email: row.email, assessment_completed_at: row.assessment_completed_at, assessmentCompleted: !!row.assessment_completed_at, role: row.role || 'student', collegeId: row.college_id || null } });
});

module.exports = router;
