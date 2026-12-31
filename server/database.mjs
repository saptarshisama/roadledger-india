import { DatabaseSync } from 'node:sqlite'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export const root = resolve(import.meta.dirname, '..')
export const defaultDbPath = () => resolve(process.env.ROADLEDGER_DB || join(root, 'var', 'roadledger.sqlite'))
export const isMain = url => process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === url
export const digest = bytes => createHash('sha256').update(bytes).digest('hex')

export function openDatabase(dbPath, readOnly = true) {
  if (readOnly && !existsSync(dbPath)) throw new Error('Database missing. Run npm run ingest first.')
  if (!readOnly) mkdirSync(dirname(dbPath), { recursive: true })
  const db = new DatabaseSync(dbPath, { readOnly })
  try {
    db.exec('PRAGMA foreign_keys=ON; PRAGMA trusted_schema=OFF; PRAGMA busy_timeout=3000;')
    // Node 22.11 ignores the readOnly option. Enforce no writes on the
    // serving connection as well, including when using later Node releases.
    if (readOnly) db.exec('PRAGMA query_only=ON')
    return db
  } catch (error) {
    db.close()
    throw error
  }
}

// The caller holds BEGIN IMMEDIATE. A failed migration or projection rollback
// leaves the previous edition and its schema intact.
export function migrate(db) {
  const folder = join(root, 'migrations')
  const files = readdirSync(folder).filter(name => /^\d{3}_\w+\.sql$/.test(name)).sort()
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    name TEXT PRIMARY KEY, sha256 TEXT NOT NULL, applied_at TEXT NOT NULL
  ) STRICT`)
  const applied = db.prepare('SELECT name, sha256 FROM schema_migrations ORDER BY name').all()
  const save = db.prepare('INSERT INTO schema_migrations VALUES (?, ?, ?)')
  if (!files.length || applied.length > files.length) throw new Error('Migration history is incomplete')
  files.forEach((name, i) => {
    const sql = readFileSync(join(folder, name), 'utf8').replaceAll('\r\n', '\n')
    const sha = digest(sql)
    if (applied[i]) {
      if (applied[i].name !== name || applied[i].sha256 !== sha) {
        throw new Error('Migration history differs at ' + name + '. Restore it and append a new migration.')
      }
    } else {
      db.exec(sql)
      save.run(name, sha, new Date().toISOString())
    }
  })
}
