const { COMPANIES } = require('../data/seed');
const { matchPercent } = require('./analysis');
const { isAiEnabled, chatReply } = require('./ai');

// Rule-based fallback mentor that reasons over the user's *real* stored data
// (missing skills, career goal) rather than returning generic canned text.
function mentorReplyRuleBased(message, context) {
  const { missingSkills = [], careerTitle = 'your target role', userSkills = [] } = context;
  const msg = (message || '').toLowerCase();

  if (/skill|learn|next/.test(msg)) {
    if (missingSkills.length === 0) {
      return `You've covered every required skill for ${careerTitle} — great position to be in. Focus on deepening ${userSkills[0] || 'your strongest skill'} with a portfolio project next.`;
    }
    return `Based on your profile, focus on ${missingSkills[0]} next — it's the skill gap that unlocks the most progress toward ${careerTitle}. After that, tackle ${missingSkills[1] || 'the rest of your roadmap'}.`;
  }

  if (/compan(y|ies)/.test(msg)) {
    const ranked = COMPANIES
      .map((c) => ({ name: c.name, match: matchPercent(userSkills, c.requiredSkills) }))
      .sort((a, b) => b.match - a.match);
    const top = ranked.slice(0, 2).map((c) => `${c.name} (${c.match}% match)`).join(' and ');
    return `Given your current skills, ${top} are your strongest near-term fits. Companies further down the list are great stretch goals once you close a few more skill gaps.`;
  }

  if (/certif/.test(msg)) {
    const cert = missingSkills.includes('AWS') ? 'AWS Cloud Practitioner'
      : missingSkills.includes('Deep Learning') ? 'TensorFlow Developer Certificate'
      : missingSkills.includes('SQL') ? 'a SQL certification (e.g. Databricks SQL)'
      : 'a certification matching your strongest missing skill';
    return `${cert} would strengthen your profile most right now — it maps directly to a gap in your skill tree for ${careerTitle}.`;
  }

  if (/hr|interview/.test(msg)) {
    return "For HR rounds, structure answers with the STAR method (Situation, Task, Action, Result). Try the Mock Interview module — it scores your answers on confidence, communication, and technical depth.";
  }

  if (/resume/.test(msg)) {
    return "Upload your resume in the Resume Analysis tab — I'll score it and extract your skills automatically so your roadmap and job matches stay accurate.";
  }

  return `Based on your profile and roadmap toward ${careerTitle}, I'd recommend closing ${missingSkills[0] || 'your remaining skill gaps'} next, then revisiting your resume score before applying. Want a step-by-step plan?`;
}

// AI-powered mentor: the model gets the student's real profile data plus
// recent conversation history, and replies conversationally — not pattern-matched.
async function mentorReply(message, context, history = []) {
  if (!isAiEnabled()) return mentorReplyRuleBased(message, context);
  try {
    const { missingSkills = [], careerTitle = 'their target role', userSkills = [] } = context;
    const ranked = COMPANIES
      .map((c) => ({ name: c.name, match: matchPercent(userSkills, c.requiredSkills) }))
      .sort((a, b) => b.match - a.match)
      .slice(0, 3);

    const system = `You are the AI Career Mentor inside SkillGap AI, a student career-prep platform. You're warm, direct, and specific — you always ground advice in the student's actual data below, never generic platitudes. Keep replies to 2-4 sentences unless the student asks for a detailed plan.

Student's real profile:
- Target career: ${careerTitle}
- Skills they already have: ${userSkills.length ? userSkills.join(', ') : 'none recorded yet'}
- Skills they're missing for their target career: ${missingSkills.length ? missingSkills.join(', ') : 'none — they have full skill coverage'}
- Their best-matching companies right now: ${ranked.map((c) => `${c.name} (${c.match}%)`).join(', ')}`;

    // Include recent conversation turns (already stored in the DB by the route)
    // so the reply is contextually aware, not a one-shot answer.
    const turns = history.slice(-8).map((m) => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: m.text,
    }));

    return await chatReply({ system, history: turns, message, maxTokens: 650 });
  } catch (err) {
    console.error('[ai] mentorReply fell back to rule-based:', err.message);
    return mentorReplyRuleBased(message, context);
  }
}

module.exports = { mentorReply, mentorReplyRuleBased };
