const PDFDocument = require('pdfkit');
const { isAiEnabled, askAiForJson } = require('./ai');

// Real, structured study notes for a skill — a genuine AI-written cheat
// sheet (key concepts, common pitfalls, a quick-reference summary), not a
// fabricated wall of text. When AI is unavailable there's no honest way to
// invent real subject-matter content, so the fallback is a starter
// checklist that only ever references resources this app actually has
// (the same yt/docs/practice links shown on the Study Resources page) —
// scaffolding, never fake facts about the skill itself.
function ruleBasedNotes(skill, resources) {
  const sections = [
    {
      heading: 'Starter checklist',
      bullets: [
        resources && resources.yt ? `Watch: ${resources.yt.label}` : `Find a solid intro video for ${skill}`,
        resources && resources.docs ? `Read: ${resources.docs.label}` : `Read the official docs for ${skill}`,
        resources && resources.practice ? `Practice: ${resources.practice.label}` : `Do a hands-on exercise in ${skill}`,
        `Take the mastery quiz on this page once you can explain ${skill} without notes`,
      ],
    },
  ];
  return { sections, source: 'rule-based' };
}

const NOTES_SYSTEM = 'You are an expert technical instructor writing part of a complete, structured study guide. You always follow the requested section count exactly — never fewer. Always respond with valid JSON only.';

function cleanSections(data, maxBullets) {
  return (Array.isArray(data && data.sections) ? data.sections : [])
    .filter((s) => s && typeof s.heading === 'string' && Array.isArray(s.bullets) && s.bullets.length)
    .map((s) => ({ heading: s.heading.trim(), bullets: s.bullets.filter((b) => typeof b === 'string' && b.trim()).slice(0, maxBullets) }))
    .filter((s) => s.bullets.length);
}

// One big request asking a reasoning model for a long, multi-stage document
// is unreliable in practice — it tends to quietly settle back into a short
// 3-section shape no matter how firmly the prompt asks for more. Splitting
// the syllabus into three focused, independently-graded requests (basics,
// intermediate, core/reference) gets far more reliable compliance from each
// individual call, and a failure in one stage doesn't sink the whole thing —
// the other stages still come back real and specific.
const NOTES_STAGES = [
  {
    key: 'basics',
    minSections: 2,
    prompt: (skill) => `Write the BEGINNER/BASICS portion of a study guide for "${skill}", for someone learning it for the very first time.

Produce EXACTLY 2 sections:
1. A section on getting started / the absolute first concepts (setup, terminology, simplest building blocks).
2. A section on the fundamental building blocks a beginner must be fluent in before moving on.

Each section needs a specific heading (prefixed "Basics: ...") and 5-7 bullet points that are accurate, specific, and technically correct for "${skill}" — real facts, not generic filler.

Respond with JSON only: {"sections": [{"heading": "Basics: ...", "bullets": ["...", "..."]}]}`,
  },
  {
    key: 'intermediate',
    minSections: 2,
    prompt: (skill) => `Write the INTERMEDIATE portion of a study guide for "${skill}", for someone who already knows the basics and is ready for the next layer.

Produce EXACTLY 2 sections:
1. Everyday intermediate techniques/features used once someone is comfortable with the basics.
2. Best practices and idioms a competent (not expert) practitioner follows.

Each section needs a specific heading (prefixed "Intermediate: ...") and 5-7 bullet points that are accurate, specific, and technically correct for "${skill}" — real facts, not generic filler.

Respond with JSON only: {"sections": [{"heading": "Intermediate: ...", "bullets": ["...", "..."]}]}`,
  },
  {
    key: 'core',
    minSections: 3,
    prompt: (skill) => `Write the ADVANCED/CORE + reference portion of a study guide for "${skill}", for someone ready to become genuinely competent, not just familiar.

Produce EXACTLY 4 sections:
1. Core/advanced concepts that make someone truly competent in real-world use of "${skill}".
2. A second core/advanced section going deeper into a distinct major area of "${skill}" (pick whatever substantial area is most important that isn't covered elsewhere).
3. Common mistakes & pitfalls learners hit at various stages.
4. A quick-reference summary of key terms, syntax, or commands.

Each section needs a specific heading (prefix the first two "Core Concepts: ...") and 5-7 bullet points that are accurate, specific, and technically correct for "${skill}" — real facts, not generic filler.

Respond with JSON only: {"sections": [{"heading": "...", "bullets": ["...", "..."]}]}`,
  },
];

async function buildSkillNotes(skill, resources) {
  const fallback = ruleBasedNotes(skill, resources);
  if (!isAiEnabled()) return fallback;

  const results = await Promise.allSettled(
    NOTES_STAGES.map((stage) =>
      askAiForJson({ system: NOTES_SYSTEM, prompt: stage.prompt(skill), maxTokens: 1400 })
        .then((data) => cleanSections(data, 8))
    )
  );

  let sections = [];
  results.forEach((r, i) => {
    if (r.status === 'fulfilled' && r.value.length >= NOTES_STAGES[i].minSections) {
      sections = sections.concat(r.value);
    } else if (r.status === 'rejected') {
      console.error(`[ai] buildSkillNotes stage "${NOTES_STAGES[i].key}" failed:`, r.reason && r.reason.message);
    }
  });

  // Only a genuinely thin result (most stages failed) falls back to the
  // honest starter checklist — a partial success (e.g. core stage failed but
  // basics+intermediate came through) still returns real, AI-written content.
  if (sections.length < 4) return fallback;
  return { sections: sections.slice(0, 14), source: 'ai' };
}

// Real, downloadable PDF of the exact notes shown in the modal — same
// pdfkit approach as lib/resumeDocs.js, no native compile step.
function buildNotesPdf(skill, sections, source) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.font('Helvetica-Bold').fontSize(20).fillColor('#000').text(`${skill} — Study Notes`);
    doc.font('Helvetica').fontSize(9.5).fillColor('#777')
      .text(source === 'ai' ? 'AI-generated study guide' : 'Starter checklist').fillColor('#000');
    doc.moveDown(1);

    sections.forEach((sec) => {
      doc.font('Helvetica-Bold').fontSize(13).text(sec.heading);
      doc.moveTo(doc.x, doc.y + 2).lineTo(doc.page.width - doc.page.margins.right, doc.y + 2).strokeColor('#ccc').stroke();
      doc.moveDown(0.4);
      doc.font('Helvetica').fontSize(10.5);
      sec.bullets.forEach((b) => { doc.text(`•  ${b}`, { indent: 10 }); doc.moveDown(0.15); });
      doc.moveDown(0.7);
    });

    doc.end();
  });
}

module.exports = { buildSkillNotes, ruleBasedNotes, buildNotesPdf };
