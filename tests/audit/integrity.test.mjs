// Independent black-box checks. The fictional records in this file only reach
// per-test SQLite files. The production catalogue and database are never used.
import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtempSync, rmSync, rmdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { ingest } from '../../server/ingest.mjs'
import { createApp } from '../../server/index.mjs'

function example() {
  const sources = ['test-source']
  return {
    asOf: '2025-04-01',
    sources: ['test-source', 'test-secondary'].map((id) => ({
      id, title: 'Synthetic audit fixture ' + id, publisher: 'Synthetic publisher',
      url: 'https://example.org/' + id, published: '2025-03-31', retrieved: '2025-04-01',
      locator: 'Table A', period: 'FY 2024-25', method: 'Fictional test data', status: 'unverified',
    })),
    projects: [{
      id: 'test-road', name: 'Synthetic road', states: ['Maharashtra'], highway: 'NH TEST',
      category: 'National highway', start: 'Test A', end: 'Test B', path: [[74, 18], [75, 19]],
      precision: 'approximate', scope: 'Synthetic package', status: 'Operational',
      model: 'BOT', lengthKm: '160.05', sources,
    }],
    plazas: [{
      id: 'test-plaza', name: 'Synthetic plaza', state: 'Maharashtra', projectId: 'test-road',
      point: [74.5, 18.5], precision: 'approximate', location: 'Test C', sources,
    }],
    organizations: [{ id: 'test-spv', name: 'Synthetic company', kind: 'SPV', sources }],
    relationships: [{
      subject: 'test-road', role: 'concessionaire', organizationId: 'test-spv',
      from: '2024-02-29', sources,
    }],
    facts: [
      { subject: 'test-road', metric: 'grossToll', amount: '0.000000001', period: 'FY 2024-25',
        basis: 'One paise precision check', status: 'unverified', sources },
      { subject: 'test-plaza', metric: 'tollRevenue', amount: '0', period: 'FY 2024-25',
        basis: 'Explicit zero', status: 'unverified', sources },
    ],
    rates: [{ subject: 'test-plaza', vehicle: 'Car', amount: '10.50', from: '2024-04-01',
      to: '2025-03-31', status: 'unverified', sources }],
  }
}

function isolatedDb(t) {
  const directory = mkdtempSync(join(tmpdir(), 'roadledger-qa-'))
  const dbPath = join(directory, 'audit.sqlite')
  t.after(() => {
    for (const suffix of ['', '-shm', '-wal', '-journal']) rmSync(dbPath + suffix, { force: true })
    rmSync(join(directory, 'index.html'), { force: true })
    rmdirSync(directory)
  })
  writeFileSync(join(directory, 'index.html'), '<!doctype html><title>Local QA</title>')
  return { dbPath, distPath: directory }
}

async function withServer(paths, run) {
  const server = createApp(paths)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    const base = 'http://127.0.0.1:' + server.address().port
    await run(async (path, status = 200, method = 'GET') => {
      const response = await fetch(base + path, { method, signal: AbortSignal.timeout(5000) })
      assert.equal(response.status, status, method + ' ' + path)
      return response
    })
  } finally {
    await new Promise((done) => server.close(done))
  }
}

test('Malformed financial records and incomplete provenance cannot replace a valid snapshot', async (t) => {
  const paths = isolatedDb(t)
  const original = example()
  ingest(original, paths.dbPath)
  const corruptions = {
    'missing source': (d) => { d.facts[0].sources = [] },
    'retrieval after review': (d) => { d.sources[0].retrieved = '2025-04-02' },
    'unknown source': (d) => { d.rates[0].sources = ['absent'] },
    'non-web link': (d) => { d.sources[0].url = 'file:///invalid' },
    'credentials in link': (d) => { d.sources[0].url = 'https://test@example.org' },
    'duplicate subject': (d) => { d.plazas[0].id = 'test-road' },
    'audited fact with unrelated audit': (d) => {
      d.sources[1].status = 'audited'
      d.facts[0].status = 'audited'
    },
    'audited tariff without audited evidence': (d) => { d.rates[0].status = 'audited' },
    'derived fact without calculation': (d) => { d.facts[0].status = 'derived' },
    'derived rate without calculation': (d) => { d.rates[0].status = 'derived' },
    'duplicate relationship': (d) => { d.relationships.push({ ...d.relationships[0] }) },
    'orphaned concessionaire': (d) => { d.relationships[0].organizationId = 'absent' },
    'invalid project link': (d) => { d.plazas[0].projectId = 'test-spv' },
    'swapped coordinates': (d) => { d.plazas[0].point = [18.5, 74.5] },
    'invalid path point': (d) => { d.projects[0].path[1] = [75, 100] },
    'invalid date': (d) => { d.relationships[0].from = '2024-02-30' },
    'negative tariff window': (d) => { d.rates[0].to = '2024-03-31' },
    'overlapping tariff windows': (d) => {
      d.rates.unshift({ ...d.rates[0], from: '2025-03-31', to: '2026-03-31', amount: '20' })
    },
    'tariff for project': (d) => { d.rates[0].subject = 'test-road' },
    'unknown basis': (d) => { d.facts[0].basis = ' ' },
    'sub-paise tariff': (d) => { d.rates[0].amount = '0.001' },
    'sub-paise amount': (d) => { d.facts[0].amount = '0.0000000001' },
    'exponent': (d) => { d.facts[0].amount = '1e7' },
    'negative gross fee': (d) => { d.facts[0].amount = '-1' },
    'missing amount': (d) => { d.facts[0].amount = null },
    'implicit number': (d) => { d.facts[0].amount = 10 },
    'duplicated fact': (d) => { d.facts.push({ ...d.facts[0] }) },
    'dispute without explanation': (d) => { d.facts[0].status = 'disputed' },
    'unexplained competing figure': (d) => { d.facts.push({ ...d.facts[0], amount: '2', sources: ['test-secondary'] }) },
    'unexplained competing price': (d) => { d.rates.push({ ...d.rates[0], amount: '12', sources: ['test-secondary'] }) },
  }
  for (const [label, corrupt] of Object.entries(corruptions)) {
    await t.test(label, () => {
      const changed = structuredClone(original)
      corrupt(changed)
      assert.throws(() => ingest(changed, paths.dbPath), label)
    })
  }
  await withServer(paths, async (get) => {
    assert.deepEqual(await (await get('/api/catalog')).json(), original)
    assert.equal((await (await get('/api/snapshots')).json()).length, 1)
  })
})

test('A cited audit and explicit derivation survive import for financial facts and rates', async (t) => {
  const paths = isolatedDb(t)
  const catalog = example()
  catalog.sources[1].status = 'audited'
  for (const row of [catalog.facts[0], catalog.rates[0]]) {
    row.status = 'audited'
    row.sources = ['test-source', 'test-secondary']
  }
  catalog.facts[1].status = 'derived'
  catalog.facts[1].notes = 'Two synthetic values of one rupee less two rupees'
  catalog.rates.push({
    ...catalog.rates[0], vehicle: 'Bus', amount: '21.00', status: 'derived',
    notes: 'Two times the test car tariff',
  })
  ingest(catalog, paths.dbPath)
  await withServer(paths, async (get) => {
    assert.deepEqual(await (await get('/api/facts?status=audited')).json(), [catalog.facts[0]])
    assert.deepEqual(await (await get('/api/rates?status=derived')).json(), [catalog.rates[1]])
    assert.deepEqual(await (await get('/api/catalog')).json(), catalog)
  })
})

test('Conflict evidence, one paise, explicit zero and missing values survive round trips', async (t) => {
  const paths = isolatedDb(t)
  const first = example()
  ingest(first, paths.dbPath)
  ingest(structuredClone(first), paths.dbPath)
  const revised = structuredClone(first)
  revised.asOf = '2025-04-02'
  for (const row of [revised.facts[0], revised.rates[0]]) {
    row.status = 'disputed'
    row.notes = 'Test reporting sources disagree'
  }
  revised.facts.push({ ...revised.facts[0], amount: '2.05', sources: ['test-secondary'] })
  revised.rates.push({ ...revised.rates[0], amount: '12.50', sources: ['test-secondary'] })
  // A paise count beyond JS Number precision, within the SQLite integer range.
  revised.facts.push({ ...first.facts[0], metric: 'projectCost', amount: '9007199.254740993' })
  ingest(revised, paths.dbPath)
  const stale = structuredClone(first)
  stale.projects[0].name = 'Unapproved rollback'
  assert.throws(() => ingest(stale, paths.dbPath))
  await withServer(paths, async (get) => {
    const history = await (await get('/api/snapshots')).json()
    assert.equal(history.length, 2)
    assert.equal(history[0].asOf, revised.asOf)
    assert.notEqual(history[0].sha256, history[1].sha256)
    const prior = await (await get('/api/catalog?snapshot=' + history[1].id)).json()
    assert.deepEqual(prior, first)
    assert.deepEqual(await (await get('/api/catalog')).json(), revised)
    assert.equal(prior.facts.some((row) => row.metric === 'actualExpenditure'), false)
  })
  const db = new DatabaseSync(paths.dbPath, { readOnly: true })
  try {
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), [])
    assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok')
    const q = db.prepare("SELECT CAST(amount_paise AS TEXT) AS exact FROM facts WHERE metric = 'projectCost'")
    assert.equal(q.get().exact, '9007199254740993')
  } finally {
    db.close()
  }
})

test('Read-only HTTP surface has truthful errors, response boundaries and spatial filtering', async (t) => {
  const paths = isolatedDb(t)
  ingest(example(), paths.dbPath)
  await withServer(paths, async (get) => {
    const home = await get('/')
    assert.match(home.headers.get('content-security-policy') ?? '', /frame-ancestors 'none'/)
    assert.equal(home.headers.get('x-content-type-options'), 'nosniff')
    const response = await get('/api/catalog')
    assert.match(response.headers.get('content-type') ?? '', /^application\/json/)
    assert.equal(response.headers.has('set-cookie'), false)
    assert.equal(response.headers.get('access-control-allow-origin'), null)
    await get('/api/catalog', 405, 'POST')
    await get('/api/absent', 404)
    await get('/api/plazas/absent', 404)
    await get('/api/projects?bbox=80,18,75,19', 400)
    const inBounds = await (await get('/api/plazas?bbox=74.5,18.5,75,19')).json()
    assert.deepEqual(inBounds.map((p) => p.id), ['test-plaza'])
    const outside = await (await get('/api/plazas?bbox=77,18,78,19')).json()
    assert.deepEqual(outside, [])
    assert.equal((await (await get('/api/projects?bbox=74.4,18.4,74.6,18.6')).json()).length, 1)
    assert.deepEqual(await (await get('/api/projects?bbox=74.8,18.1,74.9,18.2')).json(), [])
    await get('/api/health')
  })
})
