import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, '../../homework.db');

let db = null;

export function initDB() {
  db = new Database(dbPath);
  // 设置UTF-8编码
  db.pragma('encoding = "UTF-8"');
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  return db;
}

export function getDB() {
  if (!db) {
    db = new Database(dbPath);
    // 设置UTF-8编码
    db.pragma('encoding = "UTF-8"');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

export function runSQL(sql, params = []) {
  const stmt = getDB().prepare(sql);
  return stmt.run(...params);
}

export function getRow(sql, params = []) {
  const stmt = getDB().prepare(sql);
  return stmt.get(...params);
}

export function getAll(sql, params = []) {
  const stmt = getDB().prepare(sql);
  return stmt.all(...params);
}

export function exec(sql) {
  return getDB().exec(sql);
}

export function transaction(fn) {
  const txn = getDB().transaction(fn);
  return txn();
}

export function closeDB() {
  if (db) {
    db.close();
    db = null;
  }
}
