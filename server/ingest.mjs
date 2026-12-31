import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { defaultDbPath, digest, isMain, migrate, openDatabase, root } from './database.mjs'
import { paise, validate } from './validate.mjs'

function canonicalJSON(data) {
  // Preserve meaningful display order in arrays, ignore object-key order
  // and whitespace. Financial strings retain the precision of the source.
  return JSON.stringify(data, (_, value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return value
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]]))
  })
}

function projectSnapshot(db, snapshot, catalog) {
  const statements = new Map()
  function insert(table, ...values) {
    // Table names are literals or one of the closed entity types below.
    if (!statements.has(table)) {
      const placeholders = ['?', ...values.map(() => '?')].join(',')
      statements.set(table, db.prepare('INSERT INTO ' + table + ' VALUES (' + placeholders + ')'))
    }
    statements.get(table).run(snapshot, ...values.map(value => value ?? null))
  }

  function rows(kind, project) {
    catalog[kind].forEach((row, i) => {
      const id = row.id ?? kind + '#' + i
      insert('records', id, kind, i, row.notes)
      for (const source of row.sources) insert('citations', id, source)
      if (row.id) insert('entities', id, row.name)
      project(row, id)
    })
  }

  for (const s of catalog.sources) {
    insert('sources', s.id, s.title, s.publisher, s.url, s.published, s.retrieved,
      s.locator, s.period, s.method, s.status, s.notes)
  }
  const road = db.prepare('INSERT INTO roads VALUES(?,?,?) ON CONFLICT(snapshot_id,highway,category) DO NOTHING')
  rows('projects', p => {
    road.run(snapshot, p.highway, p.category)
    insert('projects', p.id, p.highway, p.category, p.start, p.end, p.precision, p.scope,
      p.model, p.status, p.lengthKm, p.started, p.opened)
    for (const state of p.states) insert('project_states', p.id, state)
    p.path.forEach(([x, y], i) => insert('project_vertices', p.id, i, x, y))
    const terms = [p.concessionStart, p.concessionEnd, p.duration, p.obligations, p.revenueShare]
    if (terms.some(value => value !== undefined)) insert('contract_terms', p.id, ...terms)
  })
  rows('plazas', p => insert('plazas', p.id, p.projectId, p.state, ...p.point, p.precision,
    p.location, p.traffic, p.revenueShare))
  for (const p of catalog.plazas) {
    const d = p.directory
    if (d) insert('netc_stations',p.id,d.code,d.name,d.district,d.highway,d.locator,d.source,d.notes)
  }
  rows('organizations', o => insert('organizations', o.id, o.kind))
  rows('relationships', (r, id) => insert('relationships', id, r.subject, r.role, r.organizationId, r.from, r.to, r.period))
  rows('facts', (f, id) => insert('facts', id, f.subject, f.metric, f.amount, paise(f.amount, 'crore'),
    f.period, f.basis, f.status))
  rows('rates', (r, id) => insert('rates', id, r.subject, r.vehicle, r.amount, paise(r.amount, 'rupee'),
    r.from, r.to, r.status))
  for (const s of catalog.schedules ?? []) {
    insert('fee_schedules', s.id, s.kind, s.name, s.state, s.highway, s.subject, s.period, s.from, s.to, s.notes)
    for (const ref of s.sources) insert('schedule_sources', s.id, ref)
    s.amounts.forEach((amt, i) => insert('schedule_prices', s.id, s.vehicles[i], amt,
      amt === null ? null : paise(amt, 'rupee')))
  }
  for (const m of catalog.matrices ?? []) {
    insert('fare_matrices', m.id, m.subject, m.period, m.notes)
    for (const ref of m.sources) insert('matrix_sources', m.id, ref)
    for (const s of m.stops) insert('matrix_stops', m.id, s.code, s.name, s.plazaId)
    for (const item of m.classes) {
      item.amounts.forEach((row, origin) => row.forEach((amt, dest) => {
        if (amt !== null) insert('matrix_prices', m.id, m.stops[origin].code, m.stops[dest].code,
          item.vehicle, item.page, amt, paise(amt, 'rupee'))
      }))
    }
  }
}

export function ingest(catalog, dbPath = defaultDbPath()) {
  validate(catalog)
  const payload = canonicalJSON(catalog)
  const sha256 = digest(payload)
  const db = openDatabase(dbPath, false)
  try {
    db.exec('BEGIN IMMEDIATE')
    migrate(db)
    const prior = db.prepare('SELECT id FROM snapshots WHERE sha256 = ?').get(sha256)
    let id = prior?.id
    if (!prior) {
      const latest = db.prepare('SELECT as_of FROM snapshots ORDER BY id DESC LIMIT 1').get()
      if (latest && catalog.asOf < latest.as_of) {
        throw new Error('Refusing to promote a backdated edition. Import earlier releases first in a new database.')
      }
      const save = db.prepare('INSERT INTO snapshots(as_of, imported_at, sha256, payload) VALUES (?, ?, ?, ?)')
      id = save.run(catalog.asOf, new Date().toISOString(), sha256, payload).lastInsertRowid
      projectSnapshot(db, id, catalog)
      if (db.prepare('PRAGMA foreign_key_check').get()) throw new Error('Snapshot has invalid references')
    }
    db.exec('COMMIT')
    return { id, asOf: catalog.asOf, sha256, created: !prior }
  } catch (error) {
    // If BEGIN itself failed, SQLite has no transaction to roll back.
    try { db.exec('ROLLBACK') } catch (rollbackError) {
      if (!rollbackError.message.includes('no transaction is active')) throw rollbackError
    }
    throw error
  } finally {
    db.close()
  }
}

if (isMain(import.meta.url)) {
  try {
    const path = process.argv[2] ?? join(root, 'data', 'catalog.json')
    const catalog = JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''))
    console.log(JSON.stringify(ingest(catalog)))
  } catch (error) {
    console.error('Import failed:', error.message)
    process.exitCode = 1
  }
}
