import { lookup } from 'node:dns/promises'
import { request } from 'node:https'
import { isIP } from 'node:net'

// Reject non-public targets before opening a socket, including IPv4-mapped IPv6.
export function isPublicAddress(address) {
  if (isIP(address) === 4) {
    const [a, b, c] = address.split('.').map(Number)
    return !(a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && ((b === 0 && (c === 0 || c === 2)) || b === 168 || (b === 88 && c === 99))) ||
      (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
      (a === 203 && b === 0 && c === 113))
  }
  if (isIP(address) !== 6) return false
  const [left, right] = address.toLowerCase().split('::')
  const first = left ? left.split(':') : []
  const last = right ? right.split(':') : []
  const words = right === undefined ? first : [...first, ...Array(8 - first.length - last.length).fill('0'), ...last]
  const [a, b] = words.map(word => Number.parseInt(word, 16))
  return a >= 0x2000 && a < 0x3fff && a !== 0x2002 &&
    !(a === 0x2001 && (b === 0 || b === 2 || b === 0xdb8 || (b >= 0x10 && b <= 0x2f)))
}

function safeUrl(value, origin) {
  const url = new URL(value)
  const host = url.hostname.replace(/^\[|\]$/g, '')
  if (url.protocol !== 'https:' || url.username || url.password ||
      (url.port && url.port !== '443') || isIP(host) ||
      host === 'localhost' || !host.includes('.') ||
      (origin && url.origin !== origin)) throw new Error('restricted')
  url.hash = ''
  return url
}

// The checked address is pinned into this request. HTTPS still verifies the
// publisher's hostname and certificate. No default lookup or socket pool is used.
export function headMetadata(url, { address, family, signal }) {
  return new Promise((resolve, reject) => {
    const req = request(url, {
      method: 'HEAD',
      agent: false,
      signal,
      maxHeaderSize: 16384,
      lookup: (_hostname, options, callback) => {
        if (options?.all) callback(null, [{ address, family }])
        else callback(null, address, family)
      },
      headers: { 'User-Agent': 'RoadLedger/1.2 source-link-check', Accept: '*/*' },
    }, response => {
      resolve({ status: response.statusCode, headers: response.headers })
      response.destroy()
    })
    req.once('error', reject)
    req.end()
  })
}

export function createSourceHealth({
  resolveHost = hostname => lookup(hostname, { all: true, verbatim: true }),
  transport = headMetadata,
  now = Date.now,
  ttlMs = 15 * 60 * 1000,
  timeoutMs = 6000,
  concurrency = 3,
  maxQueued = 24,
} = {}) {
  const cache = new Map()
  const inFlight = new Map()
  const queue = []
  let active = 0

  function enqueue(work) {
    if (active >= concurrency && queue.length >= maxQueued) return Promise.resolve({ status: 'unverified', reason: 'busy' })
    return new Promise(resolve => {
      const item = { work, resolve, deadline: Date.now() + timeoutMs }
      item.timer = setTimeout(() => {
        const position = queue.indexOf(item)
        if (position >= 0) {
          queue.splice(position, 1)
          resolve({ status: 'unverified', reason: 'busy' })
        }
      }, timeoutMs)
      queue.push(item)
      drain()
    })
  }
  function drain() {
    while (active < concurrency && queue.length) {
      const { work, resolve, timer, deadline } = queue.shift()
      clearTimeout(timer)
      active++
      Promise.resolve().then(() => work(Math.max(1, deadline - Date.now())))
        .then(resolve, () => resolve({ status: 'unverified', reason: 'network' }))
        .finally(() => { active--; drain() })
    }
  }
  async function inspect(start, budget) {
    const controller = new AbortController()
    let onAbort
    const aborted = new Promise((_, reject) => {
      onAbort = () => reject(new Error('timeout'))
      controller.signal.addEventListener('abort', onAbort, { once: true })
    })
    const timer = setTimeout(() => controller.abort(), budget)
    try {
      let url = start
      for (let redirects = 0; redirects <= 3; redirects++) {
        const addresses = await Promise.race([resolveHost(url.hostname), aborted])
        if (!Array.isArray(addresses) || !addresses.length ||
            addresses.some(item => !isPublicAddress(item.address) || isIP(item.address) !== item.family)) {
          return { status: 'unverified', reason: 'restricted' }
        }
        const address = addresses.find(item => item.family === 4) ?? addresses[0]
        const meta = await Promise.race([transport(url, { ...address, signal: controller.signal }), aborted])
        const httpStatus = meta.status
        if ([301, 302, 303, 307, 308].includes(httpStatus)) {
          if (redirects === 3 || !meta.headers.location) return { status: 'unverified', reason: 'redirect', httpStatus }
          try { url = safeUrl(new URL(meta.headers.location, url), start.origin) }
          catch { return { status: 'unverified', reason: 'redirect', httpStatus } }
          continue
        }
        const result = { status: httpStatus >= 200 && httpStatus < 300 ? 'reachable' :
          [404, 410].includes(httpStatus) ? 'unavailable' : 'unverified', httpStatus }
        if (result.status === 'unverified') result.reason = [401, 403, 405, 429].includes(httpStatus) ? 'unsupported' : 'network'
        const modified = meta.headers['last-modified']
        if (typeof modified === 'string' && Number.isFinite(Date.parse(modified))) {
          result.lastModified = new Date(modified).toISOString()
        }
        return result
      }
    } catch (error) {
      return { status: 'unverified', reason: controller.signal.aborted ? 'timeout' : 'network' }
    } finally {
      clearTimeout(timer)
      controller.signal.removeEventListener('abort', onAbort)
    }
  }

  return async source => {
    let url
    try { url = safeUrl(source.url) }
    catch { return { source: source.id, checkedAt: new Date(now()).toISOString(), status: 'unverified', reason: 'restricted', cached: false } }
    const key = url.href
    const entry = cache.get(key)
    if (entry && entry.expires > now()) return { source: source.id, ...entry.result, cached: true }
    if (inFlight.has(key)) return { source: source.id, ...await inFlight.get(key), cached: true }
    const task = enqueue(async budget => {
      const status = await inspect(url, budget)
      return { ...status, checkedAt: new Date(now()).toISOString() }
    }).then(result => {
      // Busy responses have performed no check and remain eligible for a retry.
      if (!result.checkedAt) return { ...result, checkedAt: new Date(now()).toISOString() }
      if (cache.size >= 256) cache.delete(cache.keys().next().value)
      cache.set(key, { expires: now() + (result.status === 'reachable' ? ttlMs : Math.min(ttlMs, 60000)), result })
      return result
    }).finally(() => inFlight.delete(key))
    inFlight.set(key, task)
    return { source: source.id, ...await task, cached: false }
  }
}
