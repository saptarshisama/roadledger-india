import assert from 'node:assert/strict'
import test from 'node:test'
import { once } from 'node:events'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { request } from 'node:http'
import { ingest } from '../../server/ingest.mjs'
import { createApp } from '../../server/index.mjs'
import { fixture, workspace } from './fixtures.mjs'

async function running(t, run) {
  const paths = workspace(t)
  const data = fixture()
  const first = ingest(data, paths.dbPath)
  writeFileSync(join(paths.distPath, '.secret.json'), '{}')
  writeFileSync(join(paths.distPath, 'bundle.js.map'), '{}')
  const server = createApp(paths)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    const base = 'http://127.0.0.1:' + server.address().port
    const get = async (path, status = 200, options = {}) => {
      const result = await fetch(base + path, { signal: AbortSignal.timeout(5000), ...options })
      assert.equal(result.status, status, path)
      return result
    }
    await run({ ...paths, data, first, get, base })
  } finally {
    await new Promise(done => server.close(done))
  }
}

test('GET, HEAD and revalidation preserve catalog identity across live refreshes', t =>
  running(t, async ({ data, get, first, dbPath }) => {
    const response = await get('/api/catalog')
    const tag = response.headers.get('etag')
    assert.equal(tag, '"' + first.sha256 + '"')
    assert.equal(response.headers.get('x-snapshot-id'), '1')
    assert.deepEqual(await response.json(), data)
    const headers = { 'If-None-Match': tag }
    const hit = await get('/api/catalog', 304, { headers })
    assert.equal(await hit.text(), '')
    const head = await get('/api/catalog', 200, { method: 'HEAD' })
    assert.equal(head.headers.get('content-length'), response.headers.get('content-length'))
    assert.equal(await head.text(), '')
    const next = structuredClone(data)
    next.facts = []
    ingest(next, dbPath)
    const changed = await get('/api/catalog', 200, { headers })
    assert.equal(changed.headers.get('x-snapshot-id'), '2')
    assert.deepEqual((await changed.json()).facts, [])
    assert.deepEqual(await (await get('/api/facts?snapshot=1')).json(), data.facts)
    assert.deepEqual((await (await get('/api/snapshots')).json()).map(row => row.id), [2, 1])
    assert.equal((await (await get('/api/health')).json()).snapshot, 2)
  }))

test('collection, link filters and detail routes match the evidence contract', t =>
  running(t, async ({ data, get }) => {
    const queries = {
      projects: 'state=Test%20State&model=Test+model&highway=TEST&q=ROUTE',
      plazas: 'projectId=test-project&bbox=78,21,78,21',
      organizations: 'kind=Test',
      sources: 'publisher=Test%20fixture',
      facts: 'subject=test-project&metric=projectCost&period=2023',
      rates: 'status=unverified&vehicle=Car',
      relationships: 'role=authority&organizationId=test-organization&source=test-source',
    }
    for (const [name, query] of Object.entries(queries)) {
      const list = '/api/' + name
      const response = await get(list + '?' + query)
      assert.deepEqual(await response.json(), data[name])
      assert.equal(response.headers.get('x-total-count'), '1')
      const [first] = data[name]
      if (first.id) assert.deepEqual(await (await get(list + '/' + first.id)).json(), first)
      const slice = await get(list + '?offset=1&limit=1')
      assert.deepEqual(await slice.json(), [])
      assert.equal(slice.headers.get('x-total-count'), '1')
    }
    assert.deepEqual(await (await get('/api/projects?q=' + encodeURIComponent("X' OR 1=1 --"))).json(), [])
    assert.deepEqual(await (await get('/api/projects?bbox=78,21,79,22')).json(), data.projects)
    assert.deepEqual(await (await get('/api/projects?bbox=78,22,78.4,22.5')).json(), [])
  }))

test('the server rejects ambiguous URLs and serves only application files', t =>
  running(t, async ({ get, base }) => {
    for (const query of [
      '/api/catalog?snapshot=-1', '/api/catalog?snapshot=1&snapshot=2', '/api/projects?sql=SELECT',
      '/api/plazas?bbox=91,22,80,24', '/api/plazas?bbox=,0,0,0', '/api/projects?limit=1001',
      '/api/projects?offset=-1', '/api/projects?q=', '/api/projects?__proto__=x', '/.secret.json',
    ]) await get(query, 400)
    for (const url of ['/api/catalog?snapshot=999', '/api/facts/no-id', '/bundle.js.map', '/var/roadledger.sqlite']) {
      await get(url, 404)
    }
    const method = await get('/api/catalog', 405, { method: 'PUT' })
    assert.equal(method.headers.get('allow'), 'GET, HEAD')
    await get('/api/projects?q=' + 'x'.repeat(4100), 414)
    assert.match(await (await get('/')).text(), /Test edition/)
    for (const path of ['/../package.json', '/%2E%2E/package.json', '//host/file', '/..\\file']) {
      const result = request(base, { path })
      result.end()
      const [response] = await once(result, 'response')
      response.resume()
      assert.equal(response.statusCode, 400)
    }
  }))

test('a missing database fails closed without creating a blank release', t => {
  const paths = workspace(t)
  assert.throws(() => createApp(paths), /Database missing/)
})
