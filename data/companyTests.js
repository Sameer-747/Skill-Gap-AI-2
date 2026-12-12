// Per-company mock test patterns. Section mixes and timings are modelled on
// the publicly described shape of each company's online assessment (for
// example TCS NQT's numerical / verbal / reasoning / programming-logic
// split). The questions themselves are original to this app.
//
// Section keys map to question sources in lib/companyQuestions.js:
//   quant      - numerical ability (generated fresh with new numbers)
//   logical    - reasoning (generated: series, coding, directions, clocks...)
//   verbal     - English (original question bank)
//   technical  - CS fundamentals (original bank, plus AI-written when on)
//   pseudocode - programming logic / output prediction (generated)

const PASS_MARK = 85;
const LEVELS = 5;

const LEVEL_NAMES = ['Foundation', 'Standard', 'Advanced', 'Expert', 'Final round'];

const COMPANY_TESTS = {
  'TCS': { pattern: 'NQT-style', minutes: 35, sections: [['quant', 'Numerical ability', 7], ['verbal', 'Verbal ability', 6], ['logical', 'Reasoning ability', 7], ['pseudocode', 'Programming logic', 5]] },
  'Infosys': { pattern: 'InfyTQ / HackWithInfy-style', minutes: 35, sections: [['quant', 'Mathematical ability', 7], ['logical', 'Logical reasoning', 7], ['verbal', 'Verbal ability', 6], ['pseudocode', 'Pseudocode', 5]] },
  'Wipro': { pattern: 'Elite NLTH-style', minutes: 30, sections: [['quant', 'Quantitative', 6], ['logical', 'Logical', 6], ['verbal', 'Verbal', 6], ['technical', 'Technical', 6]] },
  'Accenture': { pattern: 'Cognitive + technical', minutes: 35, sections: [['verbal', 'English ability', 6], ['logical', 'Critical reasoning', 6], ['quant', 'Abstract and numerical', 5], ['technical', 'Common applications and MS Office / CS', 5], ['pseudocode', 'Pseudocode', 4]] },
  'Cognizant': { pattern: 'GenC-style', minutes: 30, sections: [['quant', 'Quantitative', 7], ['logical', 'Logical', 7], ['verbal', 'English comprehension', 6], ['technical', 'Technical', 5]] },
  'HCLTech': { pattern: 'TechBee-style', minutes: 30, sections: [['quant', 'Quantitative', 6], ['logical', 'Logical', 6], ['verbal', 'Verbal', 6], ['technical', 'Computer fundamentals', 6]] },
  'Capgemini': { pattern: 'Pseudocode-heavy', minutes: 35, sections: [['pseudocode', 'Pseudocode', 8], ['quant', 'Quantitative', 6], ['logical', 'Logical', 6], ['verbal', 'English', 5]] },
  'Tech Mahindra': { pattern: 'Aptitude-style', minutes: 30, sections: [['quant', 'Quantitative', 7], ['logical', 'Logical', 7], ['verbal', 'Verbal', 7], ['technical', 'Technical', 4]] },
  'Deloitte': { pattern: 'NLA-style', minutes: 30, sections: [['quant', 'Quantitative', 7], ['logical', 'Logical', 6], ['verbal', 'Verbal', 6], ['technical', 'Technical', 6]] },
  'IBM': { pattern: 'Cognitive + technical', minutes: 30, sections: [['quant', 'Numerical reasoning', 7], ['logical', 'Pattern and logic', 7], ['technical', 'Technical', 6], ['verbal', 'English', 5]] },
  'Zoho': { pattern: 'Written aptitude + C', minutes: 40, sections: [['quant', 'Aptitude', 10], ['pseudocode', 'C output prediction', 10], ['logical', 'Puzzles', 5]] },
  'Oracle': { pattern: 'OA-style', minutes: 35, sections: [['technical', 'CS fundamentals', 10], ['pseudocode', 'Code tracing', 6], ['quant', 'Aptitude', 5], ['logical', 'Reasoning', 4]] },
  'Amazon': { pattern: 'OA-style', minutes: 35, sections: [['technical', 'Data structures and CS', 12], ['pseudocode', 'Code tracing', 6], ['logical', 'Work-style reasoning', 4], ['quant', 'Aptitude', 3]] },
  'Microsoft': { pattern: 'OA-style', minutes: 35, sections: [['technical', 'Data structures and CS', 12], ['pseudocode', 'Code tracing', 7], ['logical', 'Reasoning', 3], ['quant', 'Aptitude', 3]] },
  'Google': { pattern: 'OA-style', minutes: 35, sections: [['technical', 'Algorithms and CS', 13], ['pseudocode', 'Code tracing', 7], ['quant', 'Problem solving', 5]] },
  'Flipkart': { pattern: 'OA-style', minutes: 35, sections: [['technical', 'Data structures and CS', 12], ['pseudocode', 'Code tracing', 7], ['logical', 'Reasoning', 3], ['quant', 'Aptitude', 3]] },
  // Startups don't publish their test patterns; these follow the common
  // startup online test: a short aptitude block, then programming-heavy.
  'Brainovision': { pattern: 'Aptitude and programming', minutes: 30, sections: [['quant', 'Aptitude', 5], ['logical', 'Reasoning', 5], ['technical', 'Programming and CS basics', 8], ['pseudocode', 'Code output', 7]] },
  'Sky Web Technologies': { pattern: 'Startup-style', minutes: 30, sections: [['quant', 'Aptitude', 5], ['logical', 'Reasoning', 5], ['technical', 'Web and CS basics', 8], ['pseudocode', 'Code output', 7]] },
  'Vstand4U Technologies': { pattern: 'Startup-style', minutes: 30, sections: [['quant', 'Aptitude', 6], ['logical', 'Reasoning', 6], ['verbal', 'English', 5], ['technical', 'Programming and CS basics', 4], ['pseudocode', 'Code output', 4]] },
  'Value Laden': { pattern: 'Startup-style', minutes: 30, sections: [['quant', 'Aptitude', 6], ['logical', 'Reasoning', 5], ['verbal', 'English', 4], ['technical', 'Programming and CS basics', 5], ['pseudocode', 'Code output', 5]] },
};

function getPattern(company) {
  const t = COMPANY_TESTS[company];
  if (!t) return null;
  const sections = t.sections.map(([key, label, count]) => ({ key, label, count }));
  return { company, pattern: t.pattern, minutes: t.minutes, sections, totalQuestions: sections.reduce((s, x) => s + x.count, 0) };
}

// Later papers give slightly less time per question.
function minutesForLevel(company, level) {
  const t = COMPANY_TESTS[company];
  return Math.max(15, Math.round(t.minutes * (1 - (level - 1) * 0.06)));
}

module.exports = { COMPANY_TESTS, PASS_MARK, LEVELS, LEVEL_NAMES, getPattern, minutesForLevel };
