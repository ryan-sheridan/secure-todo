// Global teardown for playwright runs.
//
// The test suite creates throwaway accounts (usernames/emails prefixed with
// `e2e-` or `api-` on the `@securetodo.local` domain) against the persistent
// dev database. This script removes every such account after the run so the
// database is left exactly as it was found: todos are removed by
// ON DELETE CASCADE, audit_log rows referencing them are deleted explicitly
// (the schema only sets user_id to NULL).
//
// Real accounts are never touched - the cleanup only matches the prefixes
// used by the test fixtures.
const path = require('path');
const Database = require('better-sqlite3');

const DB_PATH = path.join(__dirname, '..', 'data', 'securetodo.db');

async function globalTeardown() {
  const db = new Database(DB_PATH);
  db.pragma('foreign_keys = ON');

  try {
    const testUsers = db
      .prepare(
        `SELECT id FROM users
          WHERE email LIKE '%@securetodo.local'
            AND (username LIKE 'e2e-%' OR username LIKE 'api-%')`
      )
      .all();

    const ids = testUsers.map((u) => u.id);

    if (ids.length === 0) {
      console.log('[teardown] no test accounts found - nothing to clean up.');
      return;
    }

    const placeholders = ids.map(() => '?').join(', ');

    const audit = db
      .prepare(`DELETE FROM audit_log WHERE user_id IN (${placeholders})`)
      .run(...ids).changes;
    // todos are removed via ON DELETE CASCADE
    const users = db
      .prepare(`DELETE FROM users WHERE id IN (${placeholders})`)
      .run(...ids).changes;

    // the schema sets audit_log.user_id to NULL on user delete; also sweep
    // anonymous login_fail rows the tests generated during this run
    // (e.g. the "unknown email" test). Scoped to the run's timespan and
    // localhost so real anonymous audit entries are never touched.
    // NOTE: timestamp columns use SQLite's CURRENT_TIMESTAMP format
    // ('YYYY-MM-DD HH:MM:SS', UTC), so format the cutoff to match exactly.
    const cutoff = new Date(Date.now() - process.uptime() * 1000)
      .toISOString()
      .replace('T', ' ')
      .slice(0, 19);
    const anon = db
      .prepare(
        `DELETE FROM audit_log
          WHERE user_id IS NULL
            AND action = 'login_fail'
            AND ip_address LIKE '%127.0.0.1%'
            AND timestamp >= ?`
      )
      .run(cutoff).changes;

    console.log(`[teardown] removed ${users} test account(s), ${audit + anon} audit row(s).`);
  } finally {
    db.close();
  }
}

module.exports = globalTeardown;
