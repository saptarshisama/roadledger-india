import { createServer } from 'node:http'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import { createApi, RequestError } from './api.mjs'
import { defaultDbPath, digest, isMain, openDatabase, root } from './database.mjs'
import { createSourceHealth } from './source-health.mjs'

const securityHeaders = {
  'Content-Security-Policy': [
    "default-src 'none'", "script-src 'self'", "style-src 'self' 'unsafe-inline'",
    "connect-src 'self'", "img-src 'self' data: blob:", "font-src 'self'",
    "base-uri 'none'", "frame-ancestors 'none'", "form-action 'none'", "object-src 'none'",
  ].join('; '),
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cache-Control': 'no-cache',
}
const json = 'application/json; charset=utf-8'
const types = new Map(Object.entries({
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': json, '.geojson': 'application/geo+json',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
}))

// Never turn a request path into a filesystem path. Load the small, trusted
// build once. Skip dotfiles, symlinks, archives, source maps and databases.
function staticFiles(folder, prefix = '', files = new Map()) {
  if (!existsSync(folder)) return files
  for (const item of readdirSync(folder, { withFileTypes: true })) {
    if (item.name.startsWith('.') || item.isSymbolicLink()) continue
    const path = join(folder, item.name)
    const url = prefix + '/' + item.name
    if (item.isDirectory()) staticFiles(path, url, files)
    else if (item.isFile()) {
      const type = types.get(extname(item.name))
      if (!type) continue
      const body = readFileSync(path)
      files.set(url, { body, type, sha256: digest(body) })
    }
  }
  return files
}

function send(request, response, status, body, type, headers, sha256) {
  const output = { ...securityHeaders, ...headers, 'Content-Type': type }
  if (status === 200) {
    const tag = '"' + (sha256 ?? digest(body)) + '"'
    output.ETag = tag
    const condition = request.headers['if-none-match']
    if (condition === tag || condition === '*') {
      response.writeHead(304, output)
      response.end()
      return
    }
  }
  output['Content-Length'] = Buffer.byteLength(body)
  response.writeHead(status, output)
  response.end(request.method === 'HEAD' ? undefined : body)
}

async function handle(request, response, api, files, sourceHealth) {
  if (request.method !== 'GET' && request.method !== 'HEAD') throw new RequestError(405, 'Use GET or HEAD')
  if (request.headers['transfer-encoding'] || Number(request.headers['content-length'] ?? 0) !== 0) {
    throw new RequestError(400, 'Request bodies are not supported')
  }
  if (request.url.length > 4096) throw new RequestError(414, 'URL too long')
  const [path] = request.url.split('?', 1)
  if (!/^\/[a-zA-Z0-9_./-]*$/.test(path) || path.includes('//') || path.includes('/.')) {
    throw new RequestError(400, 'Invalid request path')
  }
  if (path === '/api' || path.startsWith('/api/')) {
    const query = new URL(request.url, 'http://localhost/').searchParams
    if (path === '/api/source-health') {
      const seen = new Set()
      for (const [key, value] of query) {
        if (!['source', 'snapshot'].includes(key) || seen.has(key) ||
            !value.trim() || value.length > 256 || /[\u0000-\u001f\u007f]/u.test(value)) {
          throw new RequestError(400, 'Invalid source check parameters')
        }
        seen.add(key)
      }
      const source = query.get('source')
      if (!source || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(source)) throw new RequestError(400, 'Expected a source ID')
      const selected = new URLSearchParams()
      if (query.has('snapshot')) selected.set('snapshot', query.get('snapshot'))
      const record = api('/api/sources/' + source, selected)
      const result = await sourceHealth(record.data)
      send(request, response, 200, JSON.stringify(result), json,
        { 'X-Snapshot-Id': String(record.id), 'Cache-Control': 'no-store' })
      return
    }
    const { id, count, payload, data, sha256 } = api(path, query)
    const headers = {}
    if (id !== undefined) headers['X-Snapshot-Id'] = String(id)
    if (count !== undefined) headers['X-Total-Count'] = String(count)
    send(request, response, 200, payload ?? JSON.stringify(data), json, headers, sha256)
    return
  }
  const asset = files.get(path === '/' ? '/index.html' : path)
  if (!asset && path === '/') throw new RequestError(503, 'Run npm run build and restart the server')
  if (!asset) throw new RequestError(404, 'File not found')
  const headers = /^\/assets\/.+-[A-Za-z0-9_-]{8}\.(?:js|css|woff2)$/.test(path)
    ? {'Cache-Control':'public, max-age=31536000, immutable'} : {}
  send(request, response, 200, asset.body, asset.type, headers, asset.sha256)
}

export function createApp({ dbPath = defaultDbPath(), distPath = join(root, 'dist'), sourceChecker } = {}) {
  const files = staticFiles(distPath)
  const db = openDatabase(dbPath)
  try {
    const api = createApi(db)
    const sourceHealth = sourceChecker ?? createSourceHealth()
    const server = createServer({
      maxHeaderSize: 16384, headersTimeout: 10000, requestTimeout: 15000, keepAliveTimeout: 5000,
    }, async (request, response) => {
      try {
        await handle(request, response, api, files, sourceHealth)
      } catch (error) {
        const known = error instanceof RequestError
        const status = known ? error.status : 500
        const message = known ? error.message : 'Internal server error'
        if (!known) console.error(JSON.stringify({ event: 'request_failed', code: error.code ?? 'INTERNAL' }))
        const headers = { 'Cache-Control': 'no-store' }
        if (status === 405) headers.Allow = 'GET, HEAD'
        if (status === 405 || status === 400 || status === 414) headers.Connection = 'close'
        send(request, response, status, JSON.stringify({ error: message }), json, headers)
      }
    })
    server.maxRequestsPerSocket = 250
    server.maxConnections = 256
    server.setTimeout(30000)
    server.once('close', () => db.close())
    return server
  } catch (error) {
    db.close()
    throw error
  }
}

if (isMain(import.meta.url)) {
  const host = process.env.HOST || '127.0.0.1'
  const port = Number(process.env.PORT || 4173)
  try {
    if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Invalid PORT')
    const server = createApp()
    server.once('error', error => {
      console.error('Server error:', error.code)
      process.exitCode = 1
      server.close()
    })
    server.listen(port, host, () => console.log('RoadLedger listening on http://' + host + ':' + server.address().port))
    for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => server.close())
  } catch (error) {
    console.error('Startup failed:', error.message)
    process.exitCode = 1
  }
}
