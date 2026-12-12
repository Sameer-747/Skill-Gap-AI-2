// Uses Node's built-in SQLite module (node:sqlite, available in Node 22.5+).
// This avoids native-addon compilation entirely, so `npm install` never
// needs to download/build a binary — it just works across Mac/Windows/Linux.
const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');

// DATA_DIR lets a host keep the database on a persistent disk (for example
// /var/data on Render). Without it, the file sits next to this script.
const DATA_DIR = process.env.DATA_DIR || __dirname;
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new DatabaseSync(path.join(DATA_DIR, 'skillgap.db'));
db.exec('PRAGMA journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS profiles (
    user_id INTEGER PRIMARY KEY,
    roll_number TEXT,
    college TEXT,
    department TEXT,
    graduation_year TEXT,
    cgpa TEXT,
    preferred_location TEXT,
    current_skills TEXT,
    career_id TEXT,
    phone TEXT,
    address TEXT,
    linkedin_url TEXT,
    github_url TEXT,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS resumes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    file_name TEXT,
    raw_text TEXT,
    score INTEGER,
    checks TEXT,
    suggestions TEXT,
    extracted_skills TEXT,
    source TEXT DEFAULT 'rule-based',
    uploaded_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS coding_progress (
    user_id INTEGER NOT NULL,
    question_id INTEGER NOT NULL,
    solved INTEGER DEFAULT 0,
    code TEXT,
    language TEXT,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, question_id)
  );

  CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    company TEXT NOT NULL,
    role TEXT NOT NULL,
    status TEXT DEFAULT 'Applied',
    applied_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS interview_attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    question TEXT,
    answer TEXT,
    confidence INTEGER,
    communication INTEGER,
    technical INTEGER,
    overall INTEGER,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS mentor_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    role TEXT NOT NULL,
    text TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS project_progress (
    user_id INTEGER NOT NULL,
    project_name TEXT NOT NULL,
    completed INTEGER DEFAULT 0,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, project_name)
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    read INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  -- Real engagement signal: recorded when a user actually clicks a Study
  -- Resources link (video/docs/practice) for a skill. Used to make the
  -- Roadmap's progress live — a skill counts as "in progress" once you've
  -- actually opened a resource for it, not just when you already have it.
  CREATE TABLE IF NOT EXISTS skill_engagement (
    user_id INTEGER NOT NULL,
    skill TEXT NOT NULL,
    click_count INTEGER DEFAULT 0,
    first_viewed_at TEXT DEFAULT CURRENT_TIMESTAMP,
    last_viewed_at TEXT DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, skill)
  );

  -- Caches the last AI-generated mastery quiz per user+skill (including the
  -- real answer key) so the grading endpoint can check submitted answers
  -- server-side without trusting anything the client sends back.
  CREATE TABLE IF NOT EXISTS skill_quizzes (
    user_id INTEGER NOT NULL,
    skill TEXT NOT NULL,
    questions TEXT NOT NULL,
    source TEXT DEFAULT 'ai',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, skill)
  );

  -- Caches the last AI-generated placement-quiz questions (+ real answer
  -- key) per user+language during the proctored onboarding assessment, so
  -- grading happens server-side. Real results only.
  CREATE TABLE IF NOT EXISTS assessment_quizzes (
    user_id INTEGER NOT NULL,
    language TEXT NOT NULL,
    questions TEXT NOT NULL,
    source TEXT DEFAULT 'ai',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, language)
  );

  -- The student's real recorded knowledge level per language from the
  -- proctored placement assessment. Only written once a language's quiz (or
  -- honest self-declaration) is completed inside a session that finishes
  -- without a proctoring violation — see routes/assessment.js.
  CREATE TABLE IF NOT EXISTS language_assessment (
    user_id INTEGER NOT NULL,
    language TEXT NOT NULL,
    score INTEGER,
    level TEXT,
    source TEXT,
    completed_at TEXT DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, language)
  );

  -- Real provenance for how a skill actually moved from "Missing" to "Have":
  -- written only by addLearnedSkill() (lib/userSkills.js), at the same
  -- moment a skill mastery quiz is passed or honestly self-declared on the
  -- Roadmap. This is what lets the resume builder auto-populate a real,
  -- non-fabricated "Verified Skills" section instead of just re-listing the
  -- flat skills array with no evidence behind it.
  CREATE TABLE IF NOT EXISTS skill_verifications (
    user_id INTEGER NOT NULL,
    skill TEXT NOT NULL,
    method TEXT NOT NULL,
    score INTEGER,
    verified_at TEXT DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, skill)
  );

  -- Manually entered by the student on the Resume Builder page — real work
  -- experience / internships this app has no other way of knowing about
  -- (unlike projects or verified skills, there's no in-app signal for a job
  -- someone held outside the platform). 'kind' is 'internship' or 'work'.
  -- Real, cached AI study notes per skill (see lib/skillNotes.js) — not
  -- user-scoped, since the notes content itself doesn't depend on who's
  -- asking, just the skill. Generated once per skill and reused after that.
  CREATE TABLE IF NOT EXISTS skill_notes_cache (
    skill TEXT PRIMARY KEY,
    content TEXT NOT NULL,
    source TEXT DEFAULT 'rule-based',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  -- Caches the one active mock-interview question set per user — real,
  -- role-aware questions (see lib/interviewQuestions.js), regenerated on
  -- demand rather than on every page load so a session's questions stay
  -- stable while the student is answering them.
  CREATE TABLE IF NOT EXISTS interview_question_sets (
    user_id INTEGER PRIMARY KEY,
    career_id TEXT,
    questions TEXT NOT NULL,
    source TEXT DEFAULT 'rule-based',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS resume_experience (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    kind TEXT DEFAULT 'internship',
    title TEXT NOT NULL,
    organization TEXT,
    location TEXT,
    start_date TEXT,
    end_date TEXT,
    is_current INTEGER DEFAULT 0,
    description TEXT,
    sort_order INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
`);

// Safe migration for databases created before `code`/`language` columns
// existed on coding_progress — SQLite has no "ADD COLUMN IF NOT EXISTS",
// so we just try the ALTER and ignore the "duplicate column" error.
for (const col of ['code TEXT', 'language TEXT']) {
  try { db.exec(`ALTER TABLE coding_progress ADD COLUMN ${col}`); } catch (e) { /* column already exists */ }
}

// Same pattern for project_progress: adds real AI-review storage (what the
// student submitted, optional GitHub repo link, and the resulting score/
// strengths/suggestions) to databases created before this feature existed.
for (const col of [
  'submission_text TEXT', 'submission_url TEXT', 'review_score INTEGER',
  'review_checks TEXT', 'review_suggestions TEXT', 'review_source TEXT', 'reviewed_at TEXT',
]) {
  try { db.exec(`ALTER TABLE project_progress ADD COLUMN ${col}`); } catch (e) { /* column already exists */ }
}

// Marks when a user has genuinely completed the proctored placement
// assessment (or explicitly skipped it) without a violation. Missing/NULL
// means they still need to take it — see routes/assessment.js.
try { db.exec('ALTER TABLE users ADD COLUMN assessment_completed_at TEXT'); } catch (e) { /* column already exists */ }

// Adds the Resume Builder's contact-info fields (phone/address/LinkedIn/
// GitHub) to databases created before this feature existed.
for (const col of ['phone TEXT', 'address TEXT', 'linkedin_url TEXT', 'github_url TEXT']) {
  try { db.exec(`ALTER TABLE profiles ADD COLUMN ${col}`); } catch (e) { /* column already exists */ }
}

// Real Google accounts (see routes/auth.js POST /google) are found-or-created
// by email and store the verified Google subject ID for provenance — a
// password_hash is still generated (a random, never-shown value) since that
// column is NOT NULL, but a Google-linked account can never actually log in
// with a password since nothing was ever set on its behalf.
try { db.exec('ALTER TABLE users ADD COLUMN google_id TEXT'); } catch (e) { /* column already exists */ }

// Adds read/unread tracking to notifications for databases created before
// this existed — see routes/notifications.js POST /:id/read.
try { db.exec('ALTER TABLE notifications ADD COLUMN read INTEGER DEFAULT 0'); } catch (e) { /* column already exists */ }

// Caches the one active 15-20 question AI practice quiz per user+skill (see
// lib/practiceQuiz.js) — bigger and purely informational compared to the
// 5-question skill_quizzes verification quiz, so it gets its own table
// rather than colliding on the same user+skill key.
db.exec(`
  CREATE TABLE IF NOT EXISTS practice_quizzes (
    user_id INTEGER NOT NULL,
    skill TEXT NOT NULL,
    questions TEXT NOT NULL,
    level TEXT DEFAULT 'beginner',
    source TEXT DEFAULT 'ai',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, skill)
  );
`);


// Company mock tests (see routes/companyTests.js). One row per paper a
// student starts. `questions` holds the full paper including the answer
// key and never leaves the server until the attempt is finished; `answers`
// is autosaved as the student works so a refresh or crash loses nothing.
db.exec(`
  CREATE TABLE IF NOT EXISTS company_test_attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    company TEXT NOT NULL,
    level INTEGER NOT NULL,
    paper_no INTEGER NOT NULL,
    questions TEXT NOT NULL,
    answers TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'in_progress',
    score INTEGER,
    correct INTEGER,
    total INTEGER,
    section_scores TEXT,
    violations INTEGER NOT NULL DEFAULT 0,
    violation_log TEXT NOT NULL DEFAULT '[]',
    duration_sec INTEGER NOT NULL,
    started_at TEXT NOT NULL,
    deadline TEXT NOT NULL,
    submitted_at TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
  CREATE INDEX IF NOT EXISTS idx_cta_user_company ON company_test_attempts(user_id, company);
`);


// Faculty portal: a college has two join codes. Students enter the student
// code to share their progress with that college's faculty (opt-in); new
// faculty members use the faculty code to join an existing college.
db.exec(`
  CREATE TABLE IF NOT EXISTS colleges (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    student_code TEXT NOT NULL UNIQUE,
    faculty_code TEXT NOT NULL UNIQUE,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
`);
for (const col of ["role TEXT DEFAULT 'student'", 'college_id INTEGER', 'college_joined_at TEXT', 'faculty_department TEXT']) {
  try { db.exec(`ALTER TABLE users ADD COLUMN ${col}`); } catch (e) { /* column already exists */ }
}

module.exports = db;
