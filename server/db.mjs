import { DatabaseSync } from 'node:sqlite'; import { mkdirSync, readdirSync, readFileSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const DIR = join(dirname(fileURLToPath(import.meta.url)), 'migrations');
export function openDb(file) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true }); const db = new DatabaseSync(file); db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 4000; CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY, at INTEGER NOT NULL)');
  const done = new Set(db.prepare('SELECT name FROM migrations').all().map(r => r.name)); for (const f of readdirSync(DIR).filter(f => f.endsWith('.sql')).sort()) { if (done.has(f)) continue; db.exec('BEGIN'); try { db.exec(readFileSync(join(DIR, f), 'utf8')); db.prepare('INSERT INTO migrations VALUES (?, ?)').run(f, Date.now()); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw new Error(`migration ${f}: ${e.message}`); } }
  const cache = new Map(), q = s => { let p = cache.get(s); if (!p) cache.set(s, p = db.prepare(s)); return p; };
  return { one: (s, ...a) => q(s).get(...a), all: (s, ...a) => q(s).all(...a), run: (s, ...a) => q(s).run(...a), tx(f) { db.exec('BEGIN IMMEDIATE'); try { const r = f(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } }, close: () => db.close() };
}
