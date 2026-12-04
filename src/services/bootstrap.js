const readline = require('readline');

const { getInstance } = require('./database');
const users = require('./userService');
const audit = require('./auditService');

const MIN_PASSWORD = 8;

// check if theres an admin in the database already
function hasAdmin() {
  return Boolean(
    getInstance().prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get()
  );
}

// like input() for python but we are node
function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

// passwords should be hidden in stdout
// help https://stackoverflow.com/questions/38822520/readline-write-does-not-arrive-at-stdout
function askHidden(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true
  });
  rl._writeToOutput = function () {};
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      process.stdout.write('\n');
      rl.close();
      resolve(answer);
    });
  });
}

// bootstrap interafce
async function createAdminInteractive() {
  const email = (await ask('Admin email: ')) || 'admin@securetodo.local';
  const username = (await ask('Admin username: ')) || 'admin';
  const password = await askHidden('Admin password: ');

  if (password.length < MIN_PASSWORD) {
    console.error(`Password must be at least ${MIN_PASSWORD} characters. Admin account not created.`);
    return false;
  }

  try {
    const id = await users.createUser(email, username, password, 'admin');
    audit.record(id, 'admin_created', null);
    console.log(`Admin account "${username}" created.`);
    return true;
  } catch (err) {
    console.error(`Could not create admin account: ${err.message}`);
    return false;
  }
}

async function ensureAdmin() {
  if (hasAdmin()) return;

  if (!process.stdin.isTTY) {
    console.log('No admin account exists. Run "npm run create-admin" from a terminal to create one.');
    return;
  }

  console.log('No admin account exists.');
  const answer = await ask('Would you like to create one now? [y/N] ');

  if (!/^y(es)?$/i.test(answer)) {
    console.log('Skipped. Run "npm run create-admin" later if you change your mind.');
    return;
  }

  await createAdminInteractive();
}

module.exports = { hasAdmin, ensureAdmin, createAdminInteractive };
