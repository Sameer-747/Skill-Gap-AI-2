const { isAiEnabled, askAiForJson } = require('./ai');

/* ============================ COVER LETTER ============================ */

// Rule-based: a genuine, structured 3-paragraph cover letter template filled
// in with the student's real name/skills/target company+role.
function generateCoverLetterRuleBased({ name, careerTitle, skills = [], company, role }) {
  const topSkills = skills.slice(0, 4);
  const skillsPhrase = topSkills.length ? topSkills.join(', ') : 'strong technical fundamentals';
  const roleLabel = role || careerTitle || 'this role';
  const companyLabel = company || 'your company';

  const body = `Dear Hiring Manager,

I'm writing to express my interest in the ${roleLabel} position at ${companyLabel}. As an aspiring ${careerTitle || roleLabel}, I've built hands-on experience with ${skillsPhrase}, and I'm eager to bring that foundation to a team that's shipping real, production-grade work.

In my recent projects, I've applied ${topSkills[0] || 'my core skills'} to solve concrete problems end-to-end — not just in theory, but by building, testing, and iterating on working software. I'm especially drawn to ${companyLabel} because of the opportunity to grow alongside a team that values ${topSkills[1] ? topSkills[1] + ' and ' : ''}strong engineering practices.

I'd welcome the chance to discuss how my background in ${skillsPhrase} could contribute to your team. Thank you for your time and consideration.

Sincerely,
${name || 'Your Name'}`;

  return { letter: body, source: 'rule-based' };
}

async function generateCoverLetter({ name, careerTitle, skills = [], company, role }) {
  if (!isAiEnabled()) return generateCoverLetterRuleBased({ name, careerTitle, skills, company, role });
  try {
    const data = await askAiForJson({
      system: 'You write specific, honest, non-generic cover letters for early-career candidates. Avoid clichés like "team player" or "hard worker" without backing them with something concrete. Always respond with valid JSON only.',
      prompt: `Write a cover letter for:
Candidate name: ${name || 'the candidate'}
Target role: ${role || careerTitle || 'the open role'}
Target company: ${company || 'the company'}
Candidate's real skills: ${skills.length ? skills.join(', ') : 'early-career, foundational skills'}
Candidate's target career track: ${careerTitle || role || 'not specified'}

Write a genuine, specific 3-paragraph cover letter (opening, body referencing real skills, closing). Sign off with the candidate's name. Respond with JSON only:
{"letter": "<the full cover letter text, with \\n\\n between paragraphs>"}`,
      maxTokens: 600,
    });
    const letter = typeof data.letter === 'string' && data.letter.trim() ? data.letter : null;
    if (!letter) throw new Error('AI returned empty letter');
    return { letter, source: 'ai' };
  } catch (err) {
    console.error('[ai] generateCoverLetter fell back to rule-based:', err.message);
    return generateCoverLetterRuleBased({ name, careerTitle, skills, company, role });
  }
}

/* ============================ EMAIL GENERATOR ============================ */

const EMAIL_TYPES = {
  'networking-intro': 'Networking Introduction',
  'follow-up': 'Post-Interview Follow-Up',
  'thank-you': 'Thank You Note',
  'cold-outreach': 'Cold Outreach to Recruiter',
};

function generateEmailRuleBased({ type, name, recipientName, recipientRole, company, context }) {
  const recipient = recipientName || 'there';
  const co = company || 'your company';
  const senderName = name || 'Your Name';
  let subject, body;

  switch (type) {
    case 'follow-up':
      subject = `Thank you — following up on our conversation`;
      body = `Hi ${recipient},

Thank you for taking the time to speak with me${co ? ' about the role at ' + co : ''}. I really enjoyed our conversation${context ? ' about ' + context : ''}, and it reinforced how excited I am about the opportunity.

I wanted to follow up and reiterate my interest — please let me know if there's any additional information I can provide to help with your decision.

Looking forward to hearing from you.

Best,
${senderName}`;
      break;
    case 'thank-you':
      subject = `Thank you for your time`;
      body = `Hi ${recipient},

I wanted to send a quick note to thank you for ${context || 'your time and guidance'}. It meant a lot, and I've already started acting on the advice you shared.

I hope to stay in touch and update you on my progress.

Thanks again,
${senderName}`;
      break;
    case 'cold-outreach':
      subject = `Quick question about opportunities at ${co}`;
      body = `Hi ${recipient},

My name is ${senderName}, and I'm reaching out because I'm very interested in ${co}'s work${context ? ' — specifically ' + context : ''}. I'd love to learn more about potential opportunities on your team.

Would you be open to a brief chat, or could you point me to the right person to speak with? I've attached my resume for context.

Thank you for considering my note.

Best,
${senderName}`;
      break;
    case 'networking-intro':
    default:
      subject = `Introduction — would love to connect`;
      body = `Hi ${recipient},

My name is ${senderName}${co ? ', and I noticed your work at ' + co : ''}. ${context ? `I really enjoyed ${context}, and would love to learn more about your experience.` : "I'm exploring opportunities in this space and would really value your perspective."}

Would you be open to a short 15-minute call sometime in the next couple of weeks? I'd love to hear about your experience and learn from it.

Thanks so much for considering,
${senderName}`;
      break;
  }

  return { subject, body, source: 'rule-based' };
}

async function generateEmail({ type, name, recipientName, recipientRole, company, context }) {
  if (!isAiEnabled()) return generateEmailRuleBased({ type, name, recipientName, recipientRole, company, context });
  try {
    const label = EMAIL_TYPES[type] || 'Professional Outreach';
    const data = await askAiForJson({
      system: 'You write concise, genuine, non-generic professional emails for a student navigating job search and networking. Always respond with valid JSON only.',
      prompt: `Write a "${label}" email.
Sender name: ${name || 'the sender'}
Recipient name: ${recipientName || 'not specified'}
Recipient role: ${recipientRole || 'not specified'}
Company: ${company || 'not specified'}
Extra context from sender: ${context || 'none given'}

Keep it under 150 words, warm but professional, no generic filler. Respond with JSON only:
{"subject": "<email subject line>", "body": "<full email body with \\n\\n between paragraphs, signed with the sender's name>"}`,
      maxTokens: 650,
    });
    const subject = typeof data.subject === 'string' && data.subject.trim() ? data.subject : null;
    const body = typeof data.body === 'string' && data.body.trim() ? data.body : null;
    if (!subject || !body) throw new Error('AI returned incomplete email');
    return { subject, body, source: 'ai' };
  } catch (err) {
    console.error('[ai] generateEmail fell back to rule-based:', err.message);
    return generateEmailRuleBased({ type, name, recipientName, recipientRole, company, context });
  }
}

module.exports = {
  generateCoverLetter, generateCoverLetterRuleBased,
  generateEmail, generateEmailRuleBased,
  EMAIL_TYPES,
};
