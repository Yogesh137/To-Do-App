const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const DB_FILE = process.env.DATABASE_FILE || path.join(__dirname, 'todo.db');
const dbExists = fs.existsSync(DB_FILE);

const db = new sqlite3.Database(DB_FILE, (err) => {
  if (err) console.error('Failed to open DB', err);
  else console.log('Opened DB:', DB_FILE);
});

function init() {
  if (!dbExists) {
    const initSql = fs.readFileSync(path.join(__dirname, 'migrations', 'init.sql'), 'utf8');
    db.exec(initSql, (err) => {
      if (err) console.error('DB init error:', err);
      else console.log('DB initialized');
    });
  } else {
    console.log('DB file exists, skipping init.');
  }
}

module.exports = { db, init };
