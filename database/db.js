const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '..', 'nightfall.db'));

// Activer WAL pour de meilleures performances
db.pragma('journal_mode = WAL');

// Créer les tables au démarrage
db.exec(`
  CREATE TABLE IF NOT EXISTS warns (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    moderator_id TEXT NOT NULL,
    reason TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS mod_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    action TEXT NOT NULL,
    user_id TEXT NOT NULL,
    moderator_id TEXT,
    reason TEXT,
    details TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// ========== WARNS ==========

const stmtAddWarn = db.prepare(
  'INSERT INTO warns (user_id, moderator_id, reason) VALUES (?, ?, ?)'
);
const stmtGetWarns = db.prepare(
  'SELECT * FROM warns WHERE user_id = ? ORDER BY created_at DESC'
);
const stmtCountWarns = db.prepare(
  'SELECT COUNT(*) as count FROM warns WHERE user_id = ?'
);
const stmtClearWarns = db.prepare(
  'DELETE FROM warns WHERE user_id = ?'
);
const stmtRemoveWarn = db.prepare(
  'DELETE FROM warns WHERE id = ?'
);

function addWarn(userId, moderatorId, reason) {
  stmtAddWarn.run(userId, moderatorId, reason);
  return stmtCountWarns.get(userId).count;
}

function getWarns(userId) {
  return stmtGetWarns.all(userId);
}

function getWarnCount(userId) {
  return stmtCountWarns.get(userId).count;
}

function clearWarns(userId) {
  return stmtClearWarns.run(userId);
}

function removeWarn(warnId) {
  return stmtRemoveWarn.run(warnId);
}

// ========== SETTINGS ==========

const stmtGetSetting = db.prepare('SELECT value FROM settings WHERE key = ?');
const stmtSetSetting = db.prepare(
  'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)'
);

function getSetting(key) {
  const row = stmtGetSetting.get(key);
  return row ? row.value : null;
}

function setSetting(key, value) {
  stmtSetSetting.run(key, value);
}

// ========== MOD LOGS ==========

const stmtAddModLog = db.prepare(
  'INSERT INTO mod_logs (action, user_id, moderator_id, reason, details) VALUES (?, ?, ?, ?, ?)'
);

function addModLog(action, userId, moderatorId, reason, details = null) {
  stmtAddModLog.run(action, userId, moderatorId, reason, details);
}

module.exports = {
  db,
  addWarn, getWarns, getWarnCount, clearWarns, removeWarn,
  getSetting, setSetting,
  addModLog,
};
