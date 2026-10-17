// Renders a resume JSON object (see lib/resumeBuilder.js for its shape) into
// real, downloadable PDF and DOCX files — both pdfkit and docx are pure-JS
// packages with no native compile step, matching the rest of this app's
// "works out of the box on any OS" approach.

const PDFDocument = require('pdfkit');
const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } = require('docx');

function educationLine(edu) {
  if (!edu) return null;
  const parts = [edu.college];
  if (edu.department) parts.push(edu.department);
  let line = parts.join(' — ');
  const extras = [];
  if (edu.graduationYear) extras.push(`Class of ${edu.graduationYear}`);
  if (edu.cgpa) extras.push(`CGPA ${edu.cgpa}`);
  if (extras.length) line += ` (${extras.join(', ')})`;
  return line;
}

function experienceDateRange(e) {
  const start = e.startDate || '';
  const end = e.current ? 'Present' : (e.endDate || '');
  return [start, end].filter(Boolean).join(' – ');
}

function experienceTitleLine(e) {
  const kindLabel = e.kind === 'work' ? '' : ' (Internship)';
  const org = e.organization ? ` — ${e.organization}` : '';
  return `${e.title}${org}${kindLabel}`;
}

// Students can toggle sections off in the Resume Builder UI before
// downloading (resume.sections, e.g. { certifications: false }) — a section
// with no explicit `false` entry is included by default, so older/plain
// resume objects with no `sections` key at all still render every section
// exactly as before this feature existed.
function sectionOn(resume, key) {
  return !resume.sections || resume.sections[key] !== false;
}

function buildResumePdf(resume) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const { header, summary, skills, education, experience, projects, certifications } = resume;

    doc.font('Helvetica-Bold').fontSize(22).text(header.name || 'Your Name');
    doc.font('Helvetica').fontSize(10.5).fillColor('#444');
    const contactLine = [header.email, header.phone, header.location].filter(Boolean).join('  ·  ');
    if (contactLine) doc.text(contactLine);
    const linksLine = [header.linkedin, header.github].filter(Boolean).join('  ·  ');
    if (linksLine) doc.fillColor('#3949AB').text(linksLine).fillColor('#444');
    if (header.address) doc.text(header.address);
    if (header.targetRole) doc.text(`Target Role: ${header.targetRole}`);
    doc.fillColor('#000').moveDown(1);

    const section = (title) => {
      doc.font('Helvetica-Bold').fontSize(13).fillColor('#000').text(title.toUpperCase());
      doc.moveTo(doc.x, doc.y + 2).lineTo(doc.page.width - doc.page.margins.right, doc.y + 2).strokeColor('#ccc').stroke();
      doc.moveDown(0.5);
      doc.font('Helvetica').fontSize(10.5);
    };

    if (summary && sectionOn(resume, 'summary')) {
      section('Summary');
      doc.text(summary, { align: 'left' });
      doc.moveDown(1);
    }

    if (education && sectionOn(resume, 'education')) {
      section('Education');
      const line = educationLine(education);
      if (line) doc.text(line);
      doc.moveDown(1);
    }

    if (skills && skills.length && sectionOn(resume, 'skills')) {
      section('Skills');
      doc.text(skills.join('  •  '));
      doc.moveDown(1);
    }

    if (experience && experience.length && sectionOn(resume, 'experience')) {
      section('Experience');
      experience.forEach((e) => {
        doc.font('Helvetica-Bold').fontSize(10.5).text(experienceTitleLine(e));
        const range = experienceDateRange(e);
        const metaLine = [range, e.location].filter(Boolean).join('  ·  ');
        if (metaLine) doc.font('Helvetica').fontSize(9).fillColor('#666').text(metaLine).fillColor('#000');
        if (e.description) doc.font('Helvetica').fontSize(10.5).text(e.description);
        doc.moveDown(0.6);
      });
    }

    if (projects && projects.length && sectionOn(resume, 'projects')) {
      section('Projects');
      projects.forEach((p) => {
        doc.font('Helvetica-Bold').fontSize(10.5).text(p.name);
        doc.font('Helvetica').fontSize(10.5).text(p.bullet);
        if (p.tags && p.tags.length) doc.fontSize(9).fillColor('#666').text(p.tags.join(', ')).fillColor('#000');
        doc.moveDown(0.6);
      });
    }

    if (certifications && certifications.length && sectionOn(resume, 'certifications')) {
      section('Certifications & Verified Learning');
      certifications.forEach((c) => {
        doc.font('Helvetica-Bold').fontSize(10.5).text(c.label);
        doc.font('Helvetica').fontSize(9.5).fillColor('#666').text(c.detail).fillColor('#000');
        doc.moveDown(0.4);
      });
      doc.moveDown(0.6);
    }

    doc.end();
  });
}

async function buildResumeDocx(resume) {
  const { header, summary, skills, education, experience, projects, certifications } = resume;
  const children = [];

  children.push(new Paragraph({ text: header.name || 'Your Name', heading: HeadingLevel.TITLE }));
  const contactLine = [header.email, header.phone, header.location].filter(Boolean).join('   ·   ');
  if (contactLine) children.push(new Paragraph({ children: [new TextRun({ text: contactLine, color: '555555' })] }));
  const linksLine = [header.linkedin, header.github].filter(Boolean).join('   ·   ');
  if (linksLine) children.push(new Paragraph({ children: [new TextRun({ text: linksLine, color: '3949AB' })] }));
  if (header.address) children.push(new Paragraph({ children: [new TextRun({ text: header.address, color: '555555' })] }));
  if (header.targetRole) children.push(new Paragraph({ children: [new TextRun({ text: `Target Role: ${header.targetRole}`, color: '555555' })] }));
  children.push(new Paragraph({ text: '' }));

  const sectionHeading = (title) => new Paragraph({ text: title.toUpperCase(), heading: HeadingLevel.HEADING_2 });

  if (summary && sectionOn(resume, 'summary')) {
    children.push(sectionHeading('Summary'));
    children.push(new Paragraph({ children: [new TextRun(summary)] }));
    children.push(new Paragraph({ text: '' }));
  }

  if (education && sectionOn(resume, 'education')) {
    children.push(sectionHeading('Education'));
    const line = educationLine(education);
    if (line) children.push(new Paragraph({ children: [new TextRun(line)] }));
    children.push(new Paragraph({ text: '' }));
  }

  if (skills && skills.length && sectionOn(resume, 'skills')) {
    children.push(sectionHeading('Skills'));
    children.push(new Paragraph({ children: [new TextRun(skills.join('  •  '))] }));
    children.push(new Paragraph({ text: '' }));
  }

  if (experience && experience.length && sectionOn(resume, 'experience')) {
    children.push(sectionHeading('Experience'));
    experience.forEach((e) => {
      children.push(new Paragraph({ children: [new TextRun({ text: experienceTitleLine(e), bold: true })] }));
      const range = experienceDateRange(e);
      const metaLine = [range, e.location].filter(Boolean).join('  ·  ');
      if (metaLine) children.push(new Paragraph({ children: [new TextRun({ text: metaLine, color: '777777', size: 18 })] }));
      if (e.description) children.push(new Paragraph({ children: [new TextRun(e.description)] }));
      children.push(new Paragraph({ text: '' }));
    });
  }

  if (projects && projects.length && sectionOn(resume, 'projects')) {
    children.push(sectionHeading('Projects'));
    projects.forEach((p) => {
      children.push(new Paragraph({ children: [new TextRun({ text: p.name, bold: true })] }));
      children.push(new Paragraph({ children: [new TextRun(p.bullet)] }));
      if (p.tags && p.tags.length) children.push(new Paragraph({ children: [new TextRun({ text: p.tags.join(', '), color: '777777', size: 18 })] }));
      children.push(new Paragraph({ text: '' }));
    });
  }

  if (certifications && certifications.length && sectionOn(resume, 'certifications')) {
    children.push(sectionHeading('Certifications & Verified Learning'));
    certifications.forEach((c) => {
      children.push(new Paragraph({ children: [new TextRun({ text: c.label, bold: true })] }));
      children.push(new Paragraph({ children: [new TextRun({ text: c.detail, color: '777777', size: 18 })] }));
    });
    children.push(new Paragraph({ text: '' }));
  }

  const doc = new Document({ sections: [{ properties: {}, children }] });
  return Packer.toBuffer(doc);
}

module.exports = { buildResumePdf, buildResumeDocx };
