const db = require('../db');

// Records a real click on a Study Resources link (video/docs/practice) for a
// skill — this is the live signal the Roadmap uses to know a skill is
// actually being worked on, not just theoretically "missing."
function trackSkillView(userId, skill) {
  db.prepare(`
    INSERT INTO skill_engagement (user_id, skill, click_count, first_viewed_at, last_viewed_at)
    VALUES (?, ?, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    ON CONFLICT(user_id, skill) DO UPDATE SET click_count = click_count + 1, last_viewed_at = CURRENT_TIMESTAMP
  `).run(userId, skill);
}

// Returns the set of skill names the user has clicked at least one resource for.
function getStartedSkills(userId) {
  const rows = db.prepare('SELECT skill FROM skill_engagement WHERE user_id = ?').all(userId);
  return new Set(rows.map((r) => r.skill));
}

module.exports = { trackSkillView, getStartedSkills };
