import assert from 'node:assert/strict'
import test from 'node:test'
import { once } from 'node:events'
import { createSourceHealth, isPublicAddress } from '../../server/source-health.mjs'
import { createApp } from '../../server/index.mjs'
import { ingest } from '../../server/ingest.mjs'
import { fixture, workspace } from './fixtures.mjs'

const source = { id: 'first-source', url: 'https://publisher.example/document.pdf#page=2' }
const publicAddress = [{ address: '93.184.216.34', family: 4 }]
const defaults = { resolveHost: async () => publicAddress, timeoutMs: 200 }
const successful = async () => ({ status: 200, headers: {} })

test('source checks reject local, metadata, reserved and mapped addresses', () => {
  for (const value of [
    '127.0.0.1', '0.0.0.0', '10.0.0.1', '100.64.1.1', '169.254.169.254', '172.31.0.1',
    '192.168.1.1', '192.0.0.8', '192.0.2.1', '192.88.99.1', '198.18.0.1', '198.51.100.2',
    '203.0.113.5', '224.0.0.1', '255.255.255.255', '::', '::1', 'fc00::1', 'fe80::1',
    '::ffff:127.0.0.1', '::ffff:7f00:1', '2001:db8::1', '2002:7f00:1::', '3fff::1', 'invalid',
  ]) assert.equal(isPublicAddress(value), false, value)
  for (const value of ['93.184.216.34', '1.1.1.1', '192.0.78.24', '2001:4860:4860::8888', '2606:4700::1111']) {
    assert.equal(isPublicAddress(value), true, value)
  }
})

test('only public DNS answers and reviewed HTTPS URLs can reach the transport', async () => {
  let attempts = 0
  const transport = async () => { attempts++; return successful() }
  const check = createSourceHealth({ ...defaults, transport })
  for (const url of ['http://publisher.example/file', 'https://127.0.0.1/file', 'https://[::1]/',
    'https://0x7f000001/', 'https://user:password@publisher.example/', 'https://publisher.example:8443/', 'https://localhost/']) {
    assert.equal((await check({ ...source, url })).reason, 'restricted')
  }
  for (const addresses of [[{ address: '10.0.0.1', family: 4 }], [...publicAddress, { address: '::1', family: 6 }],
    [{ address: '93.184.216.34', family: 6 }], []]) {
    const guarded = createSourceHealth({ ...defaults, resolveHost: async () => addresses, transport })
    assert.equal((await guarded(source)).reason, 'restricted')
  }
  assert.equal(attempts, 0)
})

test('successful checks preserve publisher metadata, deduplicate and expire', async () => {
  let calls = 0, time = Date.parse('2027-01-01T00:00:00Z'), finish
  const check = createSourceHealth({ ...defaults, now: () => time, ttlMs: 100,
    transport: () => new Promise(resolve => { calls++; finish = resolve }) })
  const first = check(source)
  const concurrent = check({ ...source, id: 'second-source', url: source.url.replace('page=2', 'page=5') })
  await new Promise(resolve => setImmediate(resolve))
  finish({ status: 200, headers: { 'last-modified': 'Thu, 31 Dec 2026 12:00:00 GMT' } })
  const [a, b] = await Promise.all([first, concurrent])
  assert.equal(calls, 1)
  assert.equal(a.cached, false)
  assert.equal(b.cached, true)
  assert.equal(b.source, 'second-source')
  assert.equal(a.checkedAt, '2027-01-01T00:00:00.000Z')
  assert.equal(a.lastModified, '2026-12-31T12:00:00.000Z')
  assert.equal(a.status, 'reachable')
  time += 50
  assert.equal((await check(source)).cached, true)
  time += 51
  const after = check(source)
  await new Promise(resolve => setImmediate(resolve))
  finish({ status: 200, headers: {} })
  assert.equal((await after).cached, false)
  assert.equal(calls, 2)
})

test('redirects remain on the same HTTPS origin and stop after three hops', async () => {
  for (const location of ['https://other.example/file', 'http://publisher.example/file',
    'https://127.0.0.1/file', 'https://publisher.example:8443/file', 'https://x:y@publisher.example/file']) {
    let calls = 0
    const check = createSourceHealth({ ...defaults, transport: async () => { calls++; return { status: 302, headers: { location } } } })
    assert.equal((await check(source)).reason, 'redirect', location)
    assert.equal(calls, 1)
  }
  let calls = 0, dnsCalls = 0
  const check = createSourceHealth({ ...defaults,
    resolveHost: async () => { dnsCalls++; return publicAddress },
    transport: async url => {
      calls++
      assert.equal(url.origin, 'https://publisher.example')
      return { status: 302, headers: { location: '/next/' + calls } }
    } })
  assert.equal((await check(source)).reason, 'redirect')
  assert.equal(calls, 4)
  assert.equal(dnsCalls, 4)
})

test('DNS is checked again on every accepted redirect and the actual socket address is supplied', async () => {
  let dnsCalls = 0, calls = 0
  const check = createSourceHealth({ ...defaults,
    resolveHost: async () => ++dnsCalls === 1 ? publicAddress : [{ address: '169.254.169.254', family: 4 }],
    transport: async (_url, options) => {
      calls++
      assert.equal(options.address, '93.184.216.34')
      assert.equal(options.family, 4)
      return { status: 301, headers: { location: '/next.pdf' } }
    } })
  assert.equal((await check(source)).reason, 'restricted')
  assert.equal(calls, 1)
  const success = createSourceHealth({ ...defaults, transport: async url => url.pathname === '/document.pdf' ?
    { status: 301, headers: { location: '/new.pdf' } } : { status: 200, headers: {} } })
  assert.equal((await success(source)).status, 'reachable')
})

test('failed HEAD checks distinguish missing documents, blocked checks and network timeouts', async () => {
  for (const [httpStatus, status] of [[200, 'reachable'], [204, 'reachable'], [404, 'unavailable'],
    [410, 'unavailable'], [403, 'unverified'], [405, 'unverified'], [429, 'unverified'], [500, 'unverified']]) {
    const check = createSourceHealth({ ...defaults, transport: async () => ({ status: httpStatus, headers: {} }) })
    const result = await check(source)
    assert.equal(result.status, status)
    assert.equal(result.httpStatus, httpStatus)
  }
  const timed = createSourceHealth({ ...defaults, timeoutMs: 20, transport: () => new Promise(() => {}) })
  assert.equal((await timed(source)).reason, 'timeout')
  const dnsTimed = createSourceHealth({ ...defaults, timeoutMs: 20, resolveHost: () => new Promise(() => {}), transport: successful })
  assert.equal((await dnsTimed(source)).reason, 'timeout')
  const failed = createSourceHealth({ ...defaults, transport: async () => { throw new Error('private TLS failure') } })
  const result = await failed(source)
  assert.equal(result.reason, 'network')
  assert.equal(JSON.stringify(result).includes('private TLS failure'), false)
})

test('concurrency and pending requests do not create unbounded work', async () => {
  const releases = []
  let active = 0, maximum = 0, calls = 0
  const check = createSourceHealth({ ...defaults, concurrency: 2, maxQueued: 1,
    transport: async () => {
      calls++; active++; maximum = Math.max(maximum, active)
      await new Promise(resolve => releases.push(resolve))
      active--
      return successful()
    } })
  const first = check(source)
  const second = check({ ...source, url: 'https://publisher.example/b' })
  const third = check({ ...source, url: 'https://publisher.example/c' })
  const busy = await check({ ...source, url: 'https://publisher.example/d' })
  assert.equal(busy.reason, 'busy')
  assert.equal(busy.cached, false)
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(calls, 2)
  releases.splice(0).forEach(resolve => resolve())
  await Promise.all([first, second])
  await new Promise(resolve => setImmediate(resolve))
  releases.splice(0).forEach(resolve => resolve())
  assert.equal((await third).status, 'reachable')
  assert.equal(maximum, 2)
})

test('an expired DNS lookup cannot open a later socket or retain the concurrency slot', async () => {
  let finishDns, lookups = 0, sockets = 0
  const check = createSourceHealth({ ...defaults, concurrency: 1, timeoutMs: 20,
    resolveHost: () => ++lookups === 1 ? new Promise(resolve => { finishDns = resolve }) : Promise.resolve(publicAddress),
    transport: async () => { sockets++; return successful() } })
  const result = await check(source)
  assert.equal(result.reason, 'timeout')
  finishDns(publicAddress)
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(sockets, 0)
  assert.equal((await check({ ...source, url: 'https://publisher.example/next' })).status, 'reachable')
  assert.equal(sockets, 1)

  let aborted = false
  const stalled = createSourceHealth({ ...defaults, timeoutMs: 20,
    transport: async (_url, { signal }) => new Promise(() => {
      signal.addEventListener('abort', () => { aborted = true }, { once: true })
    }) })
  assert.equal((await stalled(source)).reason, 'timeout')
  assert.equal(aborted, true)
})

test('completed checks evict older cache entries instead of retaining every URL', async () => {
  let calls = 0
  const check = createSourceHealth({ ...defaults, transport: async () => { calls++; return successful() } })
  for (let i = 0; i < 257; i++) await check({ ...source, url: 'https://publisher.example/' + i })
  await check({ ...source, url: 'https://publisher.example/0' })
  assert.equal(calls, 258)
})

test('source health API resolves only known sources with the requested snapshot', async t => {
  const paths = workspace(t), data = fixture()
  const original = ingest(data, paths.dbPath)
  const changed = structuredClone(data)
  changed.sources[0].url = 'https://publisher.example/revised.pdf'
  ingest(changed, paths.dbPath)
  const seen = []
  const server = createApp({ ...paths, sourceChecker: async item => {
    seen.push(item)
    return { source: item.id, checkedAt: '2027-01-01T00:00:00Z', status: 'reachable', httpStatus: 200, cached: false }
  } })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    const base = 'http://127.0.0.1:' + server.address().port
    const get = async (path, status = 200, options = {}) => {
      const response = await fetch(base + path, options)
      assert.equal(response.status, status, path)
      return response
    }
    const latest = await get('/api/source-health?source=test-source')
    assert.equal(latest.headers.get('x-snapshot-id'), '2')
    assert.equal(latest.headers.get('cache-control'), 'no-store')
    assert.equal((await latest.json()).source, 'test-source')
    assert.equal(seen[0].url, changed.sources[0].url)
    const earlier = await get('/api/source-health?source=test-source&snapshot=' + original.id)
    assert.equal(earlier.headers.get('x-snapshot-id'), String(original.id))
    assert.equal(seen[1].url, data.sources[0].url)
    const head = await get('/api/source-health?source=test-source', 200, { method: 'HEAD' })
    assert.equal(await head.text(), '')
    for (const query of ['', '?source=', '?source=test-source&source=test-source', '?source=test-source&url=https://other.example',
      '?source=test-source&snapshot=1&snapshot=2', '?source=test-source&snapshot=-1', '?source=https://other.example', '?source=test-source&x=1']) {
      await get('/api/source-health' + query, 400)
    }
    await get('/api/source-health?source=missing-source', 404)
    await get('/api/source-health?source=test-source&snapshot=999', 404)
    await get('/api/source-health?source=test-source', 405, { method: 'POST' })
    assert.equal(seen.length, 3)
    const catalog = await get('/api/catalog?snapshot=' + original.id)
    assert.equal(catalog.headers.get('etag'), '"' + original.sha256 + '"')
  } finally {
    server.closeAllConnections()
    await new Promise(resolve => server.close(resolve))
  }
})
