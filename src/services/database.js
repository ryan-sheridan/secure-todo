const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const DB_PATH = path.join(__dirname, '..', 'data', 'securetodo.db');
const SCHEMA_PATH = path.join(__dirname, '..', '..', 'database', 'create.sql');

let instance = null;

function getInstance() {
  if (!instance) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

    instance = new Database(DB_PATH);
    instance.pragma('journal_mode = WAL');
    instance.pragma('foreign_keys = ON'); // cascade / set-null rules

    instance.exec(fs.readFileSync(SCHEMA_PATH, 'utf8'));
  }
  return instance;
}

module.exports = { getInstance };
