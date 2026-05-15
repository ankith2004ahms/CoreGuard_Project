const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DATA_DIR = path.join(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = process.env.DB_PATH_OVERRIDE || path.join(DATA_DIR, 'coreguard.db');

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initSchema();
  }
  return db;
}

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS risk_events (
      id          TEXT PRIMARY KEY,
      supplier    TEXT NOT NULL,
      part_asset  TEXT NOT NULL,
      severity    TEXT NOT NULL CHECK(severity IN ('critical','high','medium','low')),
      status      TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','reviewed','escalated','ignored','resolved')),
      owner       TEXT,
      summary     TEXT NOT NULL,
      detected_at TEXT NOT NULL,
      source      TEXT NOT NULL,
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS evidence (
      id            TEXT PRIMARY KEY,
      event_id      TEXT NOT NULL REFERENCES risk_events(id),
      title         TEXT NOT NULL,
      description   TEXT NOT NULL,
      link          TEXT,
      created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS timeline_entries (
      id          TEXT PRIMARY KEY,
      event_id    TEXT NOT NULL REFERENCES risk_events(id),
      actor       TEXT NOT NULL,
      action      TEXT NOT NULL,
      detail      TEXT,
      occurred_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notes (
      id          TEXT PRIMARY KEY,
      event_id    TEXT NOT NULL REFERENCES risk_events(id),
      author      TEXT NOT NULL,
      content     TEXT NOT NULL,
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_log (
      id          TEXT PRIMARY KEY,
      event_id    TEXT NOT NULL REFERENCES risk_events(id),
      actor       TEXT NOT NULL,
      field       TEXT NOT NULL,
      old_value   TEXT,
      new_value   TEXT,
      changed_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

function closeDb() {
  if (db) {
    db.close();
    db = null;
  }
}

module.exports = { getDb, closeDb, DB_PATH };
