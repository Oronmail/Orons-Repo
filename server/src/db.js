import Database from 'better-sqlite3';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { mkdirSync } from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url));
const dataDir = join(here, '..', 'data');
mkdirSync(dataDir, { recursive: true });

export const uploadsDir = join(dataDir, 'uploads');
mkdirSync(uploadsDir, { recursive: true });

const db = new Database(join(dataDir, 'pool.db'));
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS pool (
    id             INTEGER PRIMARY KEY CHECK (id = 1),
    name           TEXT,
    volume_liters  REAL,
    surface_type   TEXT,
    length_m       REAL,
    width_m        REAL,
    avg_depth_m    REAL,
    sanitizer_type TEXT,
    location       TEXT,
    notes          TEXT,
    updated_at     TEXT
  );

  CREATE TABLE IF NOT EXISTS components (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    type           TEXT NOT NULL,
    name           TEXT NOT NULL,
    brand          TEXT,
    model          TEXT,
    installed_date TEXT,
    notes          TEXT,
    created_at     TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS samples (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    taken_at         TEXT NOT NULL,
    photo            TEXT,
    free_chlorine    REAL,
    ph               REAL,
    total_alkalinity REAL,
    total_hardness   REAL,
    cyanuric_acid    REAL,
    bromine          REAL,
    confidence       TEXT,
    analysis_notes   TEXT,
    advice           TEXT,
    created_at       TEXT NOT NULL
  );
`);

// Ensure the single pool row exists.
const poolExists = db.prepare('SELECT 1 FROM pool WHERE id = 1').get();
if (!poolExists) {
  db.prepare(
    `INSERT INTO pool (id, name, sanitizer_type, updated_at)
     VALUES (1, 'My Pool', 'Chlorine', ?)`
  ).run(new Date().toISOString());
}

export default db;
