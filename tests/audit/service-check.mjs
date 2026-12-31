// Run after npm run build. Uses an ephemeral database and a loopback-only server.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtempSync, readFileSync, rmSync, rmdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ingest } from '../../server/ingest.mjs'
import { createApp } from '../../server/index.mjs'

const catalog = JSON.parse(readFileSync(new URL('../../data/catalog.json', import.meta.url), 'utf8'))
const directory = mkdtempSync(join(tmpdir(), 'roadledger-service-'))
const dbPath = join(directory, 'service.sqlite')
let server

try {
  const start = performance.now()
  ingest(catalog, dbPath)
  const first = performance.now()
  ingest(catalog, dbPath)
  console.log('Import ms, new then repeated', (first - start).toFixed(1), (performance.now() - first).toFixed(1))
  server = createApp({ dbPath })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + server.address().port
  async function read(path) {
    const response = await fetch(base + path, { signal: AbortSignal.timeout(5000) })
    assert.equal(response.status, 200, path)
    assert.ok(response.headers.has('etag'), path)
    const buffer = Buffer.from(await response.arrayBuffer())
    assert.equal(Number(response.headers.get('content-length')), buffer.length, path)
    return buffer
  }
  const json = async path => JSON.parse((await read(path)).toString('utf8'))
  assert.equal((await json('/api/health')).status, 'ok')
  const history = await json('/api/snapshots')
  assert.equal(history.length, 1)
  const suffix = '?snapshot=' + history[0].id
  assert.deepEqual(await json('/api/catalog' + suffix), catalog)
  let details = 0
  const collections = Object.keys(catalog).filter(key => Array.isArray(catalog[key]))
  for (const group of collections) {
    const path = '/api/' + group
    assert.deepEqual(await json(path + suffix), catalog[group], group)
    for (const row of catalog[group]) {
      if (!row.id) continue
      assert.deepEqual(await json(path + '/' + row.id + suffix), row, row.id)
      details++
    }
  }
  console.log('Confirmed lists', collections.length, 'and detail lookups', details)
  const html = (await read('/')).toString('utf8')
  const bundles = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.(?:js|css))"/g)].map(m => m[1])
  assert.ok(bundles.some(name => name.endsWith('.js')) && bundles.some(name => name.endsWith('.css')))
  for (const path of bundles) assert.ok((await read(path)).length > 0)
  for (const name of ['series.json', 'atlas.json', 'locations.json', 'road.svg', 'relief.png']) {
    assert.deepEqual(await read('/' + name), readFileSync(new URL('../../public/' + name, import.meta.url)), name)
  }
  console.log('Confirmed script, style and reference assets')

  // Separate observations from assertions. These single-client samples are
  // diagnostic numbers on one machine, unsuitable as CI thresholds or SLAs.
  for (const path of ['/api/catalog', '/api/projects?q=HAM', '/api/plazas?bbox=70,15,85,30']) {
    const bytes = (await read(path)).length
    const times = []
    for (let i = 0; i < 20; i++) {
      const t = performance.now()
      await read(path)
      times.push(performance.now() - t)
    }
    times.sort((a, b) => a - b)
    console.log(path, { bytes, samples: times.length, medianMs: +((times[9] + times[10]) / 2).toFixed(2),
      p95Ms: +times[18].toFixed(2) })
  }
} finally {
  if (server) await new Promise(resolve => server.close(resolve))
  for (const suffix of ['', '-shm', '-wal', '-journal']) rmSync(dbPath + suffix, { force: true })
  rmdirSync(directory)
}
