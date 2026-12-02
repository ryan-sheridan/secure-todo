const { getInstance } = require('./database');

// record a user interaction
function record(userId, action, ipAddress) {
  getInstance()
    .prepare('INSERT INTO audit_log (user_id, action, ip_address) VALUES (?, ?, ?)')
    .run(userId || null, action, ipAddress || null);
}

// get the most recent user interactions
function recent(limit = 50) {
  return getInstance()
    .prepare('SELECT * FROM audit_log ORDER BY id DESC LIMIT ?')
    .all(limit);
}

module.exports = { record, recent };
