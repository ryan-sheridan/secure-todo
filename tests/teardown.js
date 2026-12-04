const { getInstance } = require('../src/services/database');

// remove accounts created by tests
async function teardown() {
  const db = getInstance();
  const info = db
    .prepare("DELETE FROM users WHERE email LIKE '%@test.com'")
    .run();
  console.log(`[teardown] removed ${info.changes} test account(s) (@test.com)`);
}

module.exports = teardown;
