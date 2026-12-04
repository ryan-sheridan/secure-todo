const argon2 = require('argon2');
const { getInstance } = require('./database');

// account to be locked out after 5 attempts for 15 minutes
const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

// --- password management
function hashPassword(password) {
  return argon2.hash(password);
}

function verifyPassword(password, hash) {
  return argon2.verify(hash, password).catch(() => false);
}
// ---

// creates a user
async function createUser(email, username, password, role = 'user') {
  const hash = await hashPassword(password);
  const info = getInstance()
    .prepare('INSERT INTO users (email, username, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(email, username, hash, role);
  return Number(info.lastInsertRowid);
}

// find user by emaiul
function findByEmail(email) {
  return getInstance().prepare('SELECT * FROM users WHERE email = ?').get(email);
}

// find user by userId
function findById(id) {
  return getInstance().prepare('SELECT * FROM users WHERE id = ?').get(id);
}

// user locked out?
function isLocked(user) {
  return Boolean(user.locked_until) && new Date(user.locked_until) > new Date();
}

// user login failed
function recordFailedAttempt(userId) {
  const user = findById(userId);
  if (!user) return;

  const attempts = user.failed_attempts + 1;
  if (attempts >= MAX_ATTEMPTS) {
    getInstance()
      .prepare(
        `UPDATE users
            SET failed_attempts = 0,
                locked_until = datetime('now', '+${LOCK_MINUTES} minutes')
          WHERE id = ?`
      )
      .run(userId);
  } else {
    getInstance()
      .prepare('UPDATE users SET failed_attempts = ? WHERE id = ?')
      .run(attempts, userId);
  }
}

// after 15 minutes or login accepted
function resetFailedAttempts(userId) {
  getInstance()
    .prepare('UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE id = ?')
    .run(userId);
}

module.exports = {
  createUser,
  findByEmail,
  findById,
  verifyPassword,
  isLocked,
  recordFailedAttempt,
  resetFailedAttempts
};
