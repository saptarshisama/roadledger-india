import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { validate } from '../../server/validate.mjs'
import { ingest } from '../../server/ingest.mjs'
import { openDatabase } from '../../server/database.mjs'
import { createApi } from '../../server/api.mjs'
import { fixture, workspace } from './fixtures.mjs'

const release = JSON.parse(readFileSync(new URL('../../data/catalog.json', import.meta.url), 'utf8'))
const sheet = (d) => d.schedules.find((s) => s.id === 'tis-10')
const matrix = (d) => d.matrices[0]
const right = (d) => d.relationships.find((r) => r.role === 'collectionRight')
const due = (d) => d.facts.find((f) => f.metric === 'contractRemittance')

test('independent role, rate and remittance evidence cannot be substituted with contextual tables', () => {
  for (const id of ['nhai-tis-2022', 'nr-tundla-2013', 'hmda-matrix', 'nr-ihmcl-directory']) {
    for (const target of [right, due]) {
      const altered = structuredClone(release)
      target(altered).sources = [id]
      assert.throws(() => validate(altered), /requires applicable evidence/)
    }
    for (const status of ['official', 'company', 'contract']) {
      const altered = structuredClone(release)
      const rate = altered.rates.find((r) => r.subject === 'tundla')
      Object.assign(rate, { status, sources: [id] })
      assert.throws(() => validate(altered), /requires applicable evidence/)
    }
  }
  const falseStatus = structuredClone(release)
  falseStatus.rates.find((r) => r.subject === 'tundla').status = 'official'
  assert.throws(() => validate(falseStatus), /requires applicable evidence/)
})

test('reject invalid directory codes, route cells and archive columns without changing the previous edition', (t) => {
  const { dbPath } = workspace(t)
  ingest(release, dbPath)
  for (const [edit, error] of [
    [
      (d) => {
        d.plazas[0].directory.code = d.plazas[1].directory.code
      },
      /duplicated/,
    ],
    [
      (d) => {
        d.plazas[0].directory.source = 'nhai-tis-2022'
      },
      /directory evidence/,
    ],
    [
      (d) => {
        sheet(d).amounts[0] = '0.001'
      },
      /fractions/,
    ],
    [
      (d) => {
        sheet(d).amounts[0] = '0'
      },
      /positive fare/,
    ],
    [
      (d) => {
        sheet(d).amounts.pop()
      },
      /mismatched fare columns/,
    ],
    [
      (d) => {
        sheet(d).sources = ['hmda-matrix']
      },
      /source status/,
    ],
    [
      (d) => {
        sheet(d).subject = 'bandanwara'
      },
      /inconsistent plaza/,
    ],
    [
      (d) => {
        matrix(d).stops[0].plazaId = 'bandanwara'
      },
      /cross-project stop/,
    ],
    [
      (d) => {
        matrix(d).stops[0].code = matrix(d).stops[1].code
      },
      /duplicated/,
    ],
    [
      (d) => {
        matrix(d).classes[0].amounts[0][0] = '1'
      },
      /same-stop/,
    ],
    [
      (d) => {
        matrix(d).classes[0].amounts[0].pop()
      },
      /wrong column/,
    ],
    [
      (d) => {
        matrix(d).classes[0].page = 0
      },
      /invalid page/,
    ],
    [
      (d) => {
        due(d).status = 'estimated'
      },
      /contractual remittance/,
    ],
  ]) {
    const d = structuredClone(release)
    edit(d)
    assert.throws(() => ingest(d, dbPath), error)
  }
  const db = openDatabase(dbPath)
  try {
    assert.equal(db.prepare('select count(*) as n from snapshots').get().n, 1)
  } finally {
    db.close()
  }
})

test('archived and matrix lookups respect the selected edition, nulls and exact paise', (t) => {
  const { dbPath } = workspace(t)
  const before = ingest(fixture(), dbPath)
  const after = ingest(release, dbPath)
  assert.equal(ingest(release, dbPath).created, false)
  const db = openDatabase(dbPath)
  const api = createApi(db)
  const read = (path, params) => api('/api/' + path, new URLSearchParams(params)).data
  try {
    for (const path of ['matrices', 'schedules']) {
      assert.deepEqual(read(path, { snapshot: before.id }), [])
      assert.deepEqual(read(path, { snapshot: after.id }), release[path])
      assert.throws(() => read(path + '/' + release[path][0].id, { snapshot: before.id }), /not found/i)
    }
    assert.equal(read('plazas', { netc: '193001' })[0].id, 'brijghat')
    assert.equal(read('schedules', { subject: 'brijghat', kind: 'notice' }).length, 2)
    assert.equal(read('schedules', { kind: 'archive', state: 'West Bengal', q: 'Nivedita' })[0].id, 'tis-278')
    assert.equal(read('matrices', { subject: 'nehru-orr' })[0].id, 'orr-fy24')
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM netc_stations').get().n, 20)
    assert.equal(
      db.prepare('SELECT COUNT(*) AS n FROM schedule_prices WHERE amount_paise IS NULL').get().n,
      165,
    )
    assert.equal(
      db.prepare("SELECT amount_paise FROM schedule_prices WHERE sheet='tis-339' AND vehicle='LCV'").get()
        .amount_paise,
      3750,
    )
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM matrix_prices').get().n, 2772)
    assert.equal(
      db
        .prepare("SELECT amount_paise FROM matrix_prices WHERE origin='3' AND destination='16' AND page=3")
        .get().amount_paise,
      27000,
    )
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), [])
  } finally {
    db.close()
  }
})
