import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

let _db = null;

export function ensureDb(filePath) {
  if (!fs.existsSync(filePath)) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
  }
  _db = new Database(filePath);
  _db.pragma('journal_mode = WAL');
  _db.exec(`CREATE TABLE IF NOT EXISTS images (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    input_path TEXT,
    output_path TEXT,
    selections_json TEXT,
    prompt TEXT,
    created_at TEXT
  );`);
  _db.exec(`CREATE TABLE IF NOT EXISTS people (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    image_path TEXT,
    created_at TEXT
  );`);
  _db.exec(`CREATE TABLE IF NOT EXISTS catalog (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    descr TEXT,
    prompt TEXT,
    file_path TEXT,
    created_at TEXT
  );`);
}

export function db() {
  if (!_db) throw new Error('DB not initialized; call ensureDb first');
  return _db;
}
