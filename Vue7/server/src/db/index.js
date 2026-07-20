const Database = require('better-sqlite3')
const path = require('path')
const fs = require('fs')

const DEFAULT_DB = path.join(__dirname, '../../data/henan.db')
const CONFIG_PATH = path.join(__dirname, '../../data/db-config.json')

let db = null
let currentPath = DEFAULT_DB

function ensureDataDir() {
  const dir = path.dirname(DEFAULT_DB)
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
}

function loadConfig() {
  ensureDataDir()
  if (fs.existsSync(CONFIG_PATH)) {
    try {
      const cfg = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'))
      if (cfg.dbPath) currentPath = cfg.dbPath
    } catch (_) {}
  }
}

function saveConfig(dbPath) {
  ensureDataDir()
  fs.writeFileSync(CONFIG_PATH, JSON.stringify({ dbPath }, null, 2))
}

function initSchema(database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      phone TEXT UNIQUE,
      role TEXT NOT NULL DEFAULT 'viewer',
      real_name TEXT,
      status INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      updated_at TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS regions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      parent_code TEXT,
      level INTEGER DEFAULT 2,
      lng REAL,
      lat REAL
    );

    CREATE TABLE IF NOT EXISTS indicators (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      region_code TEXT NOT NULL,
      year INTEGER NOT NULL,
      month INTEGER,
      gdp REAL,
      population REAL,
      industry REAL,
      agriculture REAL,
      service REAL,
      investment REAL,
      consumption REAL,
      export_val REAL,
      income REAL,
      employment REAL,
      energy REAL,
      tourism REAL,
      education REAL,
      medical REAL,
      category TEXT DEFAULT 'overview',
      remark TEXT,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      updated_at TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS chart_series (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      region_code TEXT NOT NULL,
      series_type TEXT NOT NULL,
      label TEXT,
      x_value TEXT,
      y_value REAL,
      z_value REAL,
      extra TEXT,
      created_at TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS operation_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      action TEXT,
      detail TEXT,
      created_at TEXT DEFAULT (datetime('now','localtime'))
    );
  `)
}

function getDb() {
  if (!db) {
    loadConfig()
    ensureDataDir()
    db = new Database(currentPath)
    db.pragma('journal_mode = WAL')
    initSchema(db)
  }
  return db
}

function reconnect(newPath) {
  if (db) {
    try { db.close() } catch (_) {}
    db = null
  }
  currentPath = newPath || DEFAULT_DB
  saveConfig(currentPath)
  ensureDataDir()
  const dir = path.dirname(currentPath)
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  db = new Database(currentPath)
  db.pragma('journal_mode = WAL')
  initSchema(db)
  return { path: currentPath, ok: true }
}

function getDbInfo() {
  loadConfig()
  const database = getDb()
  const tables = database.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all()
  return {
    path: currentPath,
    exists: fs.existsSync(currentPath),
    size: fs.existsSync(currentPath) ? fs.statSync(currentPath).size : 0,
    tables: tables.map((t) => t.name)
  }
}

module.exports = { getDb, reconnect, getDbInfo, DEFAULT_DB, CONFIG_PATH }
