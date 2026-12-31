import test from 'node:test'
import assert from 'node:assert/strict'
import { constants, copyFileSync, existsSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { openDatabase } from '../../server/database.mjs'
import { backup } from '../../server/backup.mjs'
import { ingest } from '../../server/ingest.mjs'
import { fixture, workspace } from './fixtures.mjs'

test('backup while the service is reading, then restore every edition to a fresh path', t => {
  const { dbPath } = workspace(t)
  const data = fixture()
  ingest(data, dbPath)
  data.asOf = '2025-02-02'
  data.facts = []
  const current = ingest(data, dbPath)
  const reader = openDatabase(dbPath)
  try {
    const copy = backup(dbPath)
    assert.equal(copy.editions, 2)
    assert.equal(copy.snapshot, current.id)
    assert.equal(copy.sha256, current.sha256)
    assert.equal(dirname(copy.path), join(dirname(dbPath), 'backups'))
    assert.equal(reader.prepare('SELECT count(*) n FROM snapshots').get().n, 2)
    assert.notEqual(backup(dbPath).path, copy.path)
    assert.equal(readdirSync(dirname(copy.path)).filter(file => file.endsWith('.partial')).length, 0)
    const restored = join(dirname(dbPath), 'restored.sqlite')
    copyFileSync(copy.path, restored, constants.COPYFILE_EXCL)
    const check = openDatabase(restored)
    try {
      const rows = check.prepare('SELECT payload FROM snapshots ORDER BY id').all()
      assert.deepEqual(rows.map(row => JSON.parse(row.payload)), [fixture(), data])
      assert.equal(check.prepare('SELECT count(*) n FROM facts').get().n, 1)
    } finally { check.close() }
    assert.equal(ingest(data, restored).created, false)
  } finally { reader.close() }
})

test('missing or tampered input cannot produce a published backup', t => {
  const { dbPath } = workspace(t)
  const folder = join(dirname(dbPath), 'backup folder')
  assert.throws(() => backup(dbPath, folder), /missing/)
  assert.equal(existsSync(dbPath), false)
  ingest(fixture(), dbPath)
  const db = openDatabase(dbPath, false)
  try { db.exec("UPDATE snapshots SET payload = '{}'") } finally { db.close() }
  assert.throws(() => backup(dbPath, folder), /payload mismatch/)
  assert.deepEqual(readdirSync(folder), [])
})
