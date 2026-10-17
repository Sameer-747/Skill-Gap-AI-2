const db = require('../db');
const { PROJECTS } = require('../data/seed');
const { isAiEnabled, askAiForJson } = require('./ai');

// Real projects the user has actually marked complete in the Projects tab —
// never fabricated. Cross-references project_progress against the seed
// PROJECTS catalog to pull each project's real name/desc/tags.
function getCompletedProjects(userId) {
  const rows = db.prepare('SELECT project_name FROM project_progress WHERE user_id = ? AND completed = 1').all(userId);
  const completedNames = new Set(rows.map((r) => r.project_name));
  const all = Object.values(PROJECTS).flat();
  return all.filter((p) => completedNames.has(p.name));
}

function getEducation(userId) {
  const row = db.prepare('SELECT college, department, graduation_year, cgpa FROM profiles WHERE user_id = ?').get(userId);
  if (!row || !row.college) return null;
  return {
    college: row.college,
    department: row.department || null,
    graduationYear: row.graduation_year || null,
    cgpa: row.cgpa || null,
  };
}

// Contact/link fields the student fills in themselves on the Resume Builder
// page (phone/address/LinkedIn/GitHub) — email comes from the real account
// record, never editable here.
function getContact(userId) {
  const row = db.prepare('SELECT phone, address, linkedin_url, github_url FROM profiles WHERE user_id = ?').get(userId);
  return {
    phone: (row && row.phone) || null,
    address: (row && row.address) || null,
    linkedin: (row && row.linkedin_url) || null,
    github: (row && row.github_url) || null,
  };
}

// Real work experience / internships — the one section of the resume this
// app has no other in-app signal for, so it's entirely student-entered
// (unlike projects/certifications, which are auto-populated from real
// platform activity).
function getExperience(userId) {
  const rows = db.prepare('SELECT * FROM resume_experience WHERE user_id = ? ORDER BY sort_order ASC, id ASC').all(userId);
  return rows.map((r) => ({
    id: r.id,
    kind: r.kind || 'internship',
    title: r.title,
    organization: r.organization || null,
    location: r.location || null,
    startDate: r.start_date || null,
    endDate: r.end_date || null,
    current: !!r.is_current,
    description: r.description || null,
  }));
}

function addExperience(userId, entry) {
  const info = db.prepare(`INSERT INTO resume_experience
      (user_id, kind, title, organization, location, start_date, end_date, is_current, description, sort_order)
      VALUES (?,?,?,?,?,?,?,?,?,?)`)
    .run(
      userId,
      entry.kind === 'work' ? 'work' : 'internship',
      entry.title,
      entry.organization || null,
      entry.location || null,
      entry.startDate || null,
      entry.endDate || null,
      entry.current ? 1 : 0,
      entry.description || null,
      entry.sortOrder || 0,
    );
  return info.lastInsertRowid;
}

function updateExperience(userId, id, entry) {
  db.prepare(`UPDATE resume_experience SET
      kind=?, title=?, organization=?, location=?, start_date=?, end_date=?, is_current=?, description=?
      WHERE id=? AND user_id=?`)
    .run(
      entry.kind === 'work' ? 'work' : 'internship',
      entry.title,
      entry.organization || null,
      entry.location || null,
      entry.startDate || null,
      entry.endDate || null,
      entry.current ? 1 : 0,
      entry.description || null,
      id, userId,
    );
}

function deleteExperience(userId, id) {
  db.prepare('DELETE FROM resume_experience WHERE id = ? AND user_id = ?').run(id, userId);
}

// Auto-populates a real "Certifications & Verified Learning" section — every
// entry here corresponds to something the student actually did (passed a
// quiz, completed the proctored language assessment), pulled straight from
// skill_verifications and language_assessment. Nothing here is inferred or
// guessed; a skill just typed into the onboarding profile form never shows
// up in this list, only ones verified through the Roadmap or the placement
// assessment. This is what lets the resume update itself the moment a
// student finishes a roadmap item — no manual re-entry needed.
function getCertifications(userId) {
  const { getVerifiedSkills } = require('./userSkills');
  const skillRows = getVerifiedSkills(userId);
  const languageRows = db.prepare('SELECT language, score, level, source, completed_at FROM language_assessment WHERE user_id = ?').all(userId);

  const skillItems = skillRows.map((r) => ({
    kind: 'skill',
    label: r.skill,
    detail: r.method === 'quiz'
      ? `Verified via AI skill-mastery quiz — ${r.score}%`
      : 'Self-declared proficiency (honest confirmation, no AI quiz available)',
    verifiedAt: r.verified_at,
  }));

  const languageItems = languageRows
    .filter((r) => r.level)
    .map((r) => ({
      kind: 'language',
      label: `${r.language} — ${r.level}`,
      detail: r.source === 'ai'
        ? `Proctored placement assessment — ${r.score}%`
        : 'Proctored placement assessment — self-declared level',
      verifiedAt: r.completed_at,
    }));

  return [...skillItems, ...languageItems].sort((a, b) => String(b.verifiedAt).localeCompare(String(a.verifiedAt)));
}

/* ============================ FULL RESUME BUILD ============================ */

function buildResumeRuleBased({ name, email, career, skills, education, completedProjects, preferredLocation, certifications, contact, experience }) {
  const topSkills = skills.slice(0, 3);
  const skillsPhrase = topSkills.length ? topSkills.join(', ') : 'core CS fundamentals';
  const hasExperience = experience && experience.length > 0;

  const summary = hasExperience
    ? `Results-driven aspiring ${career.title.toLowerCase()} skilled in ${skillsPhrase}, with real-world experience from ${experience[0].title}${experience[0].organization ? ' at ' + experience[0].organization : ''} and hands-on project work.`
    : `Results-driven aspiring ${career.title.toLowerCase()} skilled in ${skillsPhrase}, with hands-on project experience and a strong drive to build impactful, production-grade software.`;

  const projectBulletTemplates = [
    (p) => `Built ${p.name} — ${p.desc}, applying ${p.tags.slice(0, 2).join(' and ')}.`,
  ];
  const projects = completedProjects.map((p) => ({
    name: p.name,
    tags: p.tags,
    bullet: projectBulletTemplates[0](p),
  }));

  return {
    header: {
      name: name || 'Your Name', email, location: preferredLocation || null, targetRole: career.title,
      phone: (contact && contact.phone) || null,
      address: (contact && contact.address) || null,
      linkedin: (contact && contact.linkedin) || null,
      github: (contact && contact.github) || null,
    },
    summary,
    skills,
    education,
    experience: experience || [],
    projects,
    certifications: certifications || [],
    source: 'rule-based',
  };
}

async function buildResume({ name, email, career, skills, education, completedProjects, preferredLocation, certifications, contact, experience }) {
  const fallback = buildResumeRuleBased({ name, email, career, skills, education, completedProjects, preferredLocation, certifications, contact, experience });
  if (!isAiEnabled()) return fallback;
  try {
    const projectList = completedProjects.map((p) => `- ${p.name}: ${p.desc} (tags: ${p.tags.join(', ')})`).join('\n') || 'none completed yet';
    const experienceList = (experience || [])
      .map((e) => `- ${e.title}${e.organization ? ' at ' + e.organization : ''} (${e.kind}${e.current ? ', current' : ''})${e.description ? ': ' + e.description : ''}`)
      .join('\n') || 'none entered';
    const data = await askAiForJson({
      system: 'You write concise, honest resume content for early-career candidates. Never invent work experience, employers, or projects that were not given to you — only describe the real projects/experience listed. No generic filler like "hard worker" without concrete backing. Always respond with valid JSON only.',
      prompt: `Target career: ${career.title}
Real skills: ${skills.length ? skills.join(', ') : 'early-career, foundational skills'}
Real work experience / internships:
${experienceList}
Real completed projects:
${projectList}

Write:
1. A 1-2 sentence professional summary/objective, naturally referencing real experience above if any exists.
2. For EACH completed project listed above (by exact name), one polished resume bullet point describing what was built and its relevance — do not add projects not listed, do not invent metrics not implied by the description.

Respond with JSON only:
{"summary": "<summary text>", "projectBullets": {"<exact project name>": "<bullet text>", ...}}`,
      maxTokens: 700,
    });

    const summary = typeof data.summary === 'string' && data.summary.trim() ? data.summary : fallback.summary;
    const bulletsMap = (data.projectBullets && typeof data.projectBullets === 'object') ? data.projectBullets : {};
    const projects = completedProjects.map((p) => ({
      name: p.name,
      tags: p.tags,
      bullet: typeof bulletsMap[p.name] === 'string' && bulletsMap[p.name].trim() ? bulletsMap[p.name] : `Built ${p.name} — ${p.desc}, applying ${p.tags.slice(0, 2).join(' and ')}.`,
    }));

    return {
      header: fallback.header,
      summary,
      skills,
      education,
      experience: experience || [],
      projects,
      certifications: certifications || [],
      source: 'ai',
    };
  } catch (err) {
    console.error('[ai] buildResume fell back to rule-based:', err.message);
    return fallback;
  }
}

module.exports = {
  buildResume, buildResumeRuleBased, getCompletedProjects, getEducation, getCertifications,
  getContact, getExperience, addExperience, updateExperience, deleteExperience,
};
