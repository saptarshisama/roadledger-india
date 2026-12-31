import { randomUUID } from 'node:crypto'
import { closeSync, existsSync, fsyncSync, mkdirSync, openSync, renameSync, unlinkSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { defaultDbPath, digest, isMain, openDatabase } from './database.mjs'

function verify(path) {
  const db = openDatabase(path)
  try {
    if (db.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok'
      || db.prepare('PRAGMA foreign_key_check').get()) throw new Error('Backup integrity check failed')
    const rows = db.prepare('SELECT id, sha256 FROM snapshots ORDER BY id').all()
    if (!rows.length) throw new Error('Cannot back up an empty catalogue')
    const payload = db.prepare('SELECT payload FROM snapshots WHERE id = ?')
    for (const row of rows) {
      if (digest(payload.get(row.id).payload) !== row.sha256) {
        throw new Error('Backup payload mismatch in edition ' + row.id)
      }
    }
    const last = rows.at(-1)
    return { editions: rows.length, snapshot: last.id, sha256: last.sha256 }
  } finally {
    db.close()
  }
}

export function backup(dbPath = defaultDbPath(), folder = join(dirname(dbPath), 'backups')) {
  if (!existsSync(dbPath)) throw new Error('Source database missing')
  mkdirSync(folder, { recursive: true })
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const path = resolve(folder, 'roadledger-' + stamp + '-' + randomUUID() + '.sqlite')
  const pending = path + '.partial'
  try {
    // VACUUM INTO writes a consistent standalone database and requires a
    // maintenance connection. No source rows are modified.
    const db = openDatabase(dbPath, false)
    try {
      db.prepare('VACUUM INTO ?').run(pending)
    } finally {
      db.close()
    }
    const summary = verify(pending)
    const fd = openSync(pending, 'r+')
    try { fsyncSync(fd) } finally { closeSync(fd) }
    // Both paths are generated inside the same directory, so publication
    // does not expose a partially copied file to backup consumers.
    renameSync(pending, path)
    return { path, ...summary }
  } catch (error) {
    if (existsSync(pending)) unlinkSync(pending)
    throw error
  }
}

if (isMain(import.meta.url)) {
  try {
    console.log(JSON.stringify(backup(defaultDbPath(), process.argv[2])))
  } catch (error) {
    console.error('Backup failed:', error.message)
    process.exitCode = 1
  }
}
