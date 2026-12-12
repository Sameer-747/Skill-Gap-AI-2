const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { getUserSkills, getUserCareer, addLearnedSkill } = require('../lib/userSkills');
const { computeSkillGap, generateRoadmap } = require('../lib/analysis');
const { reviewProject, fetchGithubRepoInfo } = require('../lib/projectReview');
const { generateSkillQuiz, gradeSkillQuiz, getLastFailure } = require('../lib/skillQuiz');
const { generatePracticeQuiz, gradePracticeQuiz, pickLevel } = require('../lib/practiceQuiz');
const { notifyUser } = require('../lib/notify');
const { buildSkillNotes, buildNotesPdf } = require('../lib/skillNotes');
const { CAREERS, RESOURCES_BY_SKILL, PROJECTS } = require('../data/seed');

const router = express.Router();

router.get('/gap', requireAuth, (req, res) => {
  const userSkills = getUserSkills(req.user.id);
  const career = getUserCareer(req.user.id) || CAREERS[0];
  const gap = computeSkillGap(userSkills, career.requiredSkills);
  res.json({ career: { id: career.id, title: career.title }, userSkills, ...gap });
});

function getStartedSkills(userId) {
  const rows = db.prepare('SELECT skill FROM skill_engagement WHERE user_id = ? AND click_count > 0').all(userId);
  return new Set(rows.map((r) => r.skill));
}

router.get('/roadmap', requireAuth, (req, res) => {
  const userSkills = getUserSkills(req.user.id);
  const career = getUserCareer(req.user.id) || CAREERS[0];
  const startedSkills = getStartedSkills(req.user.id);
  const roadmap = generateRoadmap(career.requiredSkills, userSkills, startedSkills);
  res.json({ career: { id: career.id, title: career.title }, roadmap });
});

router.get('/resources', requireAuth, (req, res) => {
  const started = getStartedSkills(req.user.id);
  res.json({ skills: Object.keys(RESOURCES_BY_SKILL), started: [...started] });
});

router.get('/resources/:skill', requireAuth, (req, res) => {
  const r = RESOURCES_BY_SKILL[req.params.skill];
  if (!r) return res.status(404).json({ error: 'No resources found for that skill' });
  const started = getStartedSkills(req.user.id).has(req.params.skill);
  const alreadyHave = getUserSkills(req.user.id).includes(req.params.skill);
  res.json({ skill: req.params.skill, resources: r, started, alreadyHave });
});

// Real engagement signal: called when the user actually clicks a video/docs/
// practice link on the Study Resources page — this is what makes a skill
// count as "in progress" on the Roadmap, instead of assuming.
router.post('/resources/:skill/started', requireAuth, (req, res) => {
  const skill = req.params.skill;
  if (!RESOURCES_BY_SKILL[skill]) return res.status(404).json({ error: 'Unknown skill' });
  db.prepare(`
    INSERT INTO skill_engagement (user_id, skill, click_count, first_viewed_at, last_viewed_at)
    VALUES (?, ?, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    ON CONFLICT(user_id, skill) DO UPDATE SET click_count = click_count + 1, last_viewed_at = CURRENT_TIMESTAMP
  `).run(req.user.id, skill);
  res.json({ skill, started: true });
});

// Real study notes for a skill — cached once per skill (not per user, since
// the content itself is skill-general) and regenerated on demand. See
// lib/skillNotes.js for the AI-cheat-sheet-with-honest-fallback logic.
router.get('/notes/:skill', requireAuth, async (req, res) => {
  const skill = req.params.skill;
  const resources = RESOURCES_BY_SKILL[skill];
  if (!resources) return res.status(404).json({ error: 'Unknown skill' });

  const regenerate = req.query.regenerate === 'true';
  if (!regenerate) {
    const cached = db.prepare('SELECT content, source FROM skill_notes_cache WHERE skill = ?').get(skill);
    if (cached) return res.json({ skill, sections: JSON.parse(cached.content), source: cached.source });
  }

  const notes = await buildSkillNotes(skill, resources);
  db.prepare(`
    INSERT INTO skill_notes_cache (skill, content, source, created_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(skill) DO UPDATE SET content = excluded.content, source = excluded.source, created_at = CURRENT_TIMESTAMP
  `).run(skill, JSON.stringify(notes.sections), notes.source);

  res.json({ skill, sections: notes.sections, source: notes.source });
});

// Real PDF export of the exact cached notes (regenerates them first if
// nothing's cached yet, so this works even if the student never opened the
// Notes modal for this skill before).
router.post('/notes/:skill/download/pdf', requireAuth, async (req, res) => {
  const skill = req.params.skill;
  const resources = RESOURCES_BY_SKILL[skill];
  if (!resources) return res.status(404).json({ error: 'Unknown skill' });
  try {
    let cached = db.prepare('SELECT content, source FROM skill_notes_cache WHERE skill = ?').get(skill);
    if (!cached) {
      const notes = await buildSkillNotes(skill, resources);
      db.prepare(`
        INSERT INTO skill_notes_cache (skill, content, source, created_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(skill) DO UPDATE SET content = excluded.content, source = excluded.source, created_at = CURRENT_TIMESTAMP
      `).run(skill, JSON.stringify(notes.sections), notes.source);
      cached = { content: JSON.stringify(notes.sections), source: notes.source };
    }
    const buffer = await buildNotesPdf(skill, JSON.parse(cached.content), cached.source);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${skill.replace(/[^a-z0-9]+/gi, '-')}-notes.pdf"`);
    res.send(buffer);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to build notes PDF: ' + err.message });
  }
});

// Generates a real, fresh mastery quiz (Groq) for a skill the student wants
// verified. If AI isn't available, there's no honest static question bank
// to fall back to, so this reports mode:'self-declared' instead — the
// frontend then shows an honest self-report confirmation instead of a fake
// quiz. The answer key is cached server-side (skill_quizzes) and never sent
// to the client, so grading can't be gamed by reading the response.
router.post('/quiz/:skill', requireAuth, async (req, res) => {
  const skill = req.params.skill;
  if (!RESOURCES_BY_SKILL[skill]) return res.status(404).json({ error: 'Unknown skill' });
  if (getUserSkills(req.user.id).includes(skill)) return res.json({ mode: 'already-have' });

  const quiz = await generateSkillQuiz(skill);
  if (!quiz) { const f = getLastFailure() || {}; return res.json({ mode: 'self-declared', reason: f.reason, message: f.message }); }

  db.prepare(`
    INSERT INTO skill_quizzes (user_id, skill, questions, source, created_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(user_id, skill) DO UPDATE SET questions = excluded.questions, source = excluded.source, created_at = CURRENT_TIMESTAMP
  `).run(req.user.id, skill, JSON.stringify(quiz.questions), quiz.source);

  // Strip correctIndex before sending to the client.
  const questions = quiz.questions.map(({ question, options }) => ({ question, options }));
  res.json({ mode: 'quiz', questions, source: quiz.source });
});

// Grades against the server-cached answer key. 70%+ correct → the skill is
// genuinely added to the student's verified profile (addLearnedSkill), which
// is what moves it from Missing to Have everywhere in the app.
router.post('/quiz/:skill/submit', requireAuth, (req, res) => {
  const skill = req.params.skill;
  const row = db.prepare('SELECT questions FROM skill_quizzes WHERE user_id = ? AND skill = ?').get(req.user.id, skill);
  if (!row) return res.status(400).json({ error: 'No active quiz for this skill — generate one first.' });

  const questions = JSON.parse(row.questions);
  const answers = Array.isArray(req.body.answers) ? req.body.answers : [];
  const result = gradeSkillQuiz(questions, answers);

  if (result.passed) {
    addLearnedSkill(req.user.id, skill, { method: 'quiz', score: result.score });
    db.prepare('DELETE FROM skill_quizzes WHERE user_id = ? AND skill = ?').run(req.user.id, skill);
  }
  res.json({ skill, ...result });
});

// AI-off fallback: an honest self-report, not an automatic grant — the
// student explicitly confirms they've genuinely engaged with the material.
router.post('/self-declare/:skill', requireAuth, (req, res) => {
  const skill = req.params.skill;
  if (!RESOURCES_BY_SKILL[skill]) return res.status(404).json({ error: 'Unknown skill' });
  const confirmed = req.body.confirmed === true;
  if (!confirmed) return res.status(400).json({ error: 'Confirmation required.' });
  addLearnedSkill(req.user.id, skill, { method: 'self-declared', score: null });
  res.json({ skill, added: true });
});

// The real, longer (15-20 question) practice quiz behind the Study
// Resources "Quizzes" card — separate from the 5-question skill-verification
// quiz above. Difficulty is picked from real signals (see pickLevel), never
// guessed, and there's no fake-question fallback: if AI is off this reports
// mode:'unavailable' and the frontend says so honestly.
router.post('/practice-quiz/:skill', requireAuth, async (req, res) => {
  const skill = req.params.skill;
  if (!RESOURCES_BY_SKILL[skill]) return res.status(404).json({ error: 'Unknown skill' });

  const regenerate = req.query.regenerate === 'true';
  if (!regenerate) {
    const cached = db.prepare('SELECT questions, level, source FROM practice_quizzes WHERE user_id = ? AND skill = ?').get(req.user.id, skill);
    if (cached) {
      const questions = JSON.parse(cached.questions).map(({ question, options }) => ({ question, options }));
      return res.json({ mode: 'quiz', questions, level: cached.level, source: cached.source });
    }
  }

  const hasSkill = getUserSkills(req.user.id).includes(skill);
  const engaged = getStartedSkills(req.user.id).has(skill);
  const level = pickLevel({ hasSkill, engaged });

  const quiz = await generatePracticeQuiz(skill, level);
  if (!quiz || quiz.error) return res.json({ mode: 'unavailable', reason: quiz && quiz.error.reason, message: quiz && quiz.error.message, detail: quiz && quiz.error.detail });

  db.prepare(`
    INSERT INTO practice_quizzes (user_id, skill, questions, level, source, created_at) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(user_id, skill) DO UPDATE SET questions = excluded.questions, level = excluded.level, source = excluded.source, created_at = CURRENT_TIMESTAMP
  `).run(req.user.id, skill, JSON.stringify(quiz.questions), level, quiz.source);

  const questions = quiz.questions.map(({ question, options }) => ({ question, options }));
  res.json({ mode: 'quiz', questions, level, source: quiz.source });
});

// Grades against the server-cached answer key and returns a full per-question
// breakdown (your answer, correct answer, a real explanation) — this is a
// practice/study aid, so unlike the verification quiz it never gates
// anything in the student's profile, just gives honest feedback.
router.post('/practice-quiz/:skill/submit', requireAuth, (req, res) => {
  const skill = req.params.skill;
  const row = db.prepare('SELECT questions, level, source FROM practice_quizzes WHERE user_id = ? AND skill = ?').get(req.user.id, skill);
  if (!row) return res.status(400).json({ error: 'No active practice quiz for this skill — generate one first.' });

  const questions = JSON.parse(row.questions);
  const answers = Array.isArray(req.body.answers) ? req.body.answers : [];
  const result = gradePracticeQuiz(questions, answers);
  res.json({ skill, level: row.level, source: row.source, ...result });
});

function findProject(name) {
  for (const list of Object.values(PROJECTS)) {
    const found = list.find((p) => p.name === name);
    if (found) return found;
  }
  return null;
}

function rowToReview(row) {
  if (!row || row.review_score == null) return null;
  let checks = {};
  let suggestions = [];
  try { checks = JSON.parse(row.review_checks || '{}'); } catch (e) { /* corrupt/old data — ignore */ }
  try { suggestions = JSON.parse(row.review_suggestions || '[]'); } catch (e) { /* corrupt/old data — ignore */ }
  return {
    score: row.review_score,
    checks,
    suggestions,
    source: row.review_source,
    submissionText: row.submission_text,
    submissionUrl: row.submission_url,
    reviewedAt: row.reviewed_at,
  };
}

router.get('/projects', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT project_name, completed, submission_text, submission_url, review_score, review_checks, review_suggestions, review_source, reviewed_at
    FROM project_progress WHERE user_id = ?
  `).all(req.user.id);
  const byName = new Map(rows.map((r) => [r.project_name, r]));
  const withProgress = {};
  for (const [level, list] of Object.entries(PROJECTS)) {
    withProgress[level] = list.map((p) => {
      const row = byName.get(p.name);
      return { ...p, completed: !!(row && row.completed), review: rowToReview(row) };
    });
  }
  res.json({ projects: withProgress });
});

router.post('/projects/:name/toggle', requireAuth, (req, res) => {
  const name = decodeURIComponent(req.params.name);
  const existing = db.prepare('SELECT completed FROM project_progress WHERE user_id = ? AND project_name = ?').get(req.user.id, name);
  const newVal = existing ? (existing.completed ? 0 : 1) : 1;
  db.prepare(`
    INSERT INTO project_progress (user_id, project_name, completed, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(user_id, project_name) DO UPDATE SET completed = excluded.completed, updated_at = CURRENT_TIMESTAMP
  `).run(req.user.id, name, newVal);
  res.json({ project: name, completed: !!newVal });
});

// Real AI project review: the student writes what they actually built (and
// optionally links a public GitHub repo, which we fetch for real via
// GitHub's API to ground the review), and Groq (with a full rule-based
// fallback) scores it and marks the project complete.
router.post('/projects/:name/submit', requireAuth, async (req, res) => {
  const name = decodeURIComponent(req.params.name);
  const project = findProject(name);
  if (!project) return res.status(404).json({ error: 'Unknown project' });

  const submissionText = (req.body.submissionText || '').trim();
  const submissionUrl = (req.body.submissionUrl || '').trim();
  if (submissionText.length < 20) {
    return res.status(400).json({ error: 'Please describe what you built in a bit more detail (at least 20 characters).' });
  }

  let repoInfo = null;
  let repoWarning = null;
  if (submissionUrl) {
    try {
      repoInfo = await fetchGithubRepoInfo(submissionUrl);
    } catch (err) {
      // Don't block the review over a bad/unreachable repo link — just
      // review the written description and let the student know why.
      repoWarning = err.message;
    }
  }

  const review = await reviewProject({ project, submissionText, repoInfo });

  db.prepare(`
    INSERT INTO project_progress (
      user_id, project_name, completed, submission_text, submission_url,
      review_score, review_checks, review_suggestions, review_source, reviewed_at, updated_at
    ) VALUES (?, ?, 1, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    ON CONFLICT(user_id, project_name) DO UPDATE SET
      completed = 1, submission_text = excluded.submission_text, submission_url = excluded.submission_url,
      review_score = excluded.review_score, review_checks = excluded.review_checks,
      review_suggestions = excluded.review_suggestions, review_source = excluded.review_source,
      reviewed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
  `).run(
    req.user.id, name, submissionText, submissionUrl || null,
    review.score, JSON.stringify(review.checks), JSON.stringify(review.suggestions), review.source
  );

  notifyUser(req.user.id, `✅ "${name}" reviewed — scored ${review.score}/100. ${review.score < 70 ? 'Revisit the suggestions and resubmit to build more confidence.' : 'Nice work — that\'s a real project for your portfolio.'}`);

  res.json({ project: name, completed: true, review: { ...review, submissionText, submissionUrl }, repoWarning });
});

module.exports = router;
