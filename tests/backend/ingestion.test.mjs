import assert from 'node:assert/strict'
import test from 'node:test'
import { existsSync } from 'node:fs'
import { ingest } from '../../server/ingest.mjs'
import { openDatabase } from '../../server/database.mjs'
import { paise, validate } from '../../server/validate.mjs'
import { fixture, workspace } from './fixtures.mjs'

test('money is exact to a paise and bounded by signed 64-bit storage', () => {
  assert.equal(paise('0.000000001', 'crore'), 1n)
  assert.equal(paise('1234.56', 'rupee'), 123456n)
  assert.equal(paise('9223372036.854775807', 'crore'), 9223372036854775807n)
  for (const value of [null, 0, '00', '-1', '1e2', '9223372036.854775808', '0.0000000001']) {
    assert.throws(() => paise(value, 'crore'))
  }
  assert.throws(() => paise('1.001', 'rupee'))
})

test('migrations and import replay are idempotent and preserve exact values and citations', t => {
  const { dbPath } = workspace(t)
  const data = fixture()
  const first = ingest(data, dbPath)
  const replay = ingest(Object.fromEntries(Object.entries(data).reverse()), dbPath)
  assert.deepEqual(replay, { ...first, created: false })
  const db = openDatabase(dbPath)
  try {
    assert.equal(db.prepare('SELECT count(*) AS n FROM schema_migrations').get().n, 2)
    assert.equal(db.prepare('SELECT count(*) AS n FROM snapshots').get().n, 1)
    assert.equal(db.prepare('SELECT count(*) AS n FROM citations').get().n, 6)
    assert.equal(db.prepare('SELECT count(*) AS n FROM records').get().n, 6)
    assert.equal(db.prepare('SELECT amount_paise FROM facts').get().amount_paise, 12045000001)
    assert.equal(db.prepare('SELECT amount_paise FROM rates').get().amount_paise, 3999)
    assert.equal(db.prepare('SELECT concession_end FROM contract_terms').get().concession_end, null)
    assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok')
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), [])
    assert.throws(() => db.exec('UPDATE snapshots SET as_of = NULL'), /readonly/)
  } finally { db.close() }
})

test('edition history is append-only and partial failures roll back atomically', t => {
  const { dbPath } = workspace(t)
  const data = fixture()
  ingest(data, dbPath)
  data.asOf = '2025-02-02'
  data.facts[0].amount = '16'
  assert.equal(ingest(data, dbPath).id, 2)
  assert.equal(ingest(fixture(), dbPath).id, 1)
  data.asOf = '2025-01-31'
  assert.throws(() => ingest(data, dbPath), /backdated/)
  const db = openDatabase(dbPath, false)
  try {
    db.exec("CREATE TRIGGER test_failure BEFORE INSERT ON rates BEGIN SELECT RAISE(ABORT, 'rate error'); END")
    data.asOf = '2025-02-03'
    assert.throws(() => ingest(data, dbPath), /rate error/)
    assert.equal(db.prepare('SELECT count(*) n FROM snapshots').get().n, 2)
    assert.deepEqual(db.prepare('SELECT amount_inr_crore FROM facts ORDER BY snapshot_id').all()
      .map(row => row.amount_inr_crore), ['12.045000001', '16'])
    db.exec("UPDATE schema_migrations SET sha256 = 'tampered'")
    assert.throws(() => ingest(data, dbPath), /Migration history differs/)
  } finally { db.close() }
})

test('invalid evidence fails before database creation', t => {
  const { dbPath } = workspace(t)
  for (const change of [
    data => { data.projects[0].path = [[20, 77], [21, 78]] },
    data => { data.projects[0].lengthKm = '0' },
    data => { data.projects[0].concessionStart = '2025-09-31' },
    data => { data.sources[0].url = 'javascript:alert(1)' },
    data => { data.sources[0].url = 'https://x:y@example.org' },
    data => { data.sources[0].url = 'http://127.0.0.1/test' },
    data => { data.sources[0].retrieved = '2025-02-02' },
    data => { data.sources[0].status = 'disputed' },
    data => { data.relationships[0].role = 'unrelated' },
    data => { data.relationships[0].organizationId = 'missing' },
    data => { data.organizations.push({ ...data.organizations[0], id: 'another' }) },
    data => { data.plazas[0].id = 'test-project' },
    data => { data.plazas[0].state = 'Missing' },
    data => { data.facts[0].sources = ['missing'] },
    data => { data.facts[0].amount = null },
    data => { data.facts.push({ ...data.facts[0] }) },
    data => { data.rates[0].to = '2024-01-01' },
    data => {
      data.rates[0].to = '2025-01-01'
      data.rates.push({ ...data.rates[0], from: '2024-12-01', to: '2025-02-01' })
    },
    data => { data.rates[0].subject = 'test-project' },
  ]) {
    const data = fixture()
    change(data)
    assert.throws(() => ingest(data, dbPath), String(change))
    assert.equal(existsSync(dbPath), false)
  }
})

test('conflicts require explicit status and explanation on both claims', t => {
  const { dbPath } = workspace(t)
  const data = fixture()
  data.facts.push({ ...data.facts[0], amount: '13' })
  assert.throws(() => validate(data), /conflicts/)
  for (const row of data.facts) { row.status = 'disputed'; row.notes = 'Test difference' }
  data.rates.push({ ...data.rates[0], to: '2025-01-01' })
  assert.throws(() => validate(data), /conflicts/)
  for (const row of data.rates) { row.status = 'disputed'; row.notes = 'Test end dates differ' }
  ingest(data, dbPath)
  const db = openDatabase(dbPath)
  try {
    assert.equal(db.prepare('SELECT count(*) n FROM facts').get().n, 2)
    assert.equal(db.prepare('SELECT count(*) n FROM rates').get().n, 2)
  } finally { db.close() }
})
