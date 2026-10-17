const db = require('../db');

// Writes a real notification row the moment something real actually
// happened (a skill got verified, a resume got scored, a project got
// reviewed, a mock interview finished) — never a scheduled/fake ping with no
// event behind it. Called from the routes where these things really occur.
function notifyUser(userId, title) {
  db.prepare('INSERT INTO notifications (user_id, title, created_at) VALUES (?, ?, CURRENT_TIMESTAMP)').run(userId, title);
}

module.exports = { notifyUser };
