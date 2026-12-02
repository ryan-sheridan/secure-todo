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
    .prepare(
      `SELECT audit_log.id, audit_log.user_id, audit_log.action,
              audit_log.ip_address, audit_log.timestamp,
              users.username
         FROM audit_log
    LEFT JOIN users ON users.id = audit_log.user_id
       ORDER BY audit_log.id DESC
        LIMIT ?`
    )
    .all(limit);
}

module.exports = { record, recent };
