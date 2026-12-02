// services/database.js

const path = require('path');
const Database = require('better-sqlite3');

const DB_PATH = path.join(__dirname, '..', 'data', 'securetodo.db');

let instance = null;

function getInstance() {
  if (!instance) {
    // TODO: open connection, enable foreign keys
  }
  return instance;
}

module.exports = { getInstance };
