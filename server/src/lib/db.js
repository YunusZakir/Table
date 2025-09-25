import { Low } from 'lowdb';
import { JSONFile } from 'lowdb/node';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_DATA = { users: [], tables: [] };

let db;

export const getDb = () => db;

export async function initDb() {
  const dbFile = process.env.DB_FILE || './data/db.json';
  const absPath = path.isAbsolute(dbFile) ? dbFile : path.join(__dirname, '..', '..', dbFile);
  const dir = path.dirname(absPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const adapter = new JSONFile(absPath);
  db = new Low(adapter, DEFAULT_DATA);
  await db.read();
  // Only write the file on first-time initialization to avoid unnecessary writes
  // that can trigger nodemon restarts and cause EPERM on Windows during atomic rename.
  if (db.data == null) {
    db.data = { ...DEFAULT_DATA };
    await db.write();
  }
  // Ensure required keys exist in case the file is present but malformed/empty
  let mutated = false;
  if (typeof db.data !== 'object' || db.data === null) {
    db.data = { ...DEFAULT_DATA };
    mutated = true;
  } else {
    if (!Array.isArray(db.data.users)) { db.data.users = []; mutated = true; }
    if (!Array.isArray(db.data.tables)) { db.data.tables = []; mutated = true; }
  }
  if (mutated) {
    await db.write();
  }
  return db;
}
