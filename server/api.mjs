import { digest } from './database.mjs'

export class RequestError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const badRequest = message => { throw new RequestError(400, message) }
const missing = () => { throw new RequestError(404, 'Record or endpoint not found') }

const filters = new Map([
  ['projects', ['state', 'highway', 'model', 'category', 'status', 'bbox', 'source']],
  ['plazas', ['state', 'projectId', 'bbox', 'source', 'netc']],
  ['organizations', ['kind', 'source']],
  ['sources', ['publisher', 'status']],
  ['relationships', ['subject', 'organizationId', 'role', 'source']],
  ['facts', ['subject', 'metric', 'period', 'status', 'source']],
  ['rates', ['subject', 'vehicle', 'status', 'source']],
  ['schedules', ['kind', 'state', 'highway', 'subject', 'source']],
  ['matrices', ['subject', 'source']],
])
const detailTypes = new Set(['projects', 'plazas', 'organizations', 'sources', 'schedules', 'matrices'])

function parameters(query, allowed) {
  const params = Object.create(null)
  for (const [name, value] of query) {
    if (!allowed.includes(name) || Object.hasOwn(params, name)) badRequest('Unknown or repeated query parameter')
    if (!value.trim() || value.length > 256 || /[\u0000-\u001f\u007f]/u.test(value)) badRequest('Invalid query value')
    params[name] = value.trim()
  }
  return params
}

function integer(value, name, minimum = 1, maximum = Number.MAX_SAFE_INTEGER) {
  if (!/^(0|[1-9]\d*)$/.test(value) || Number(value) < minimum || Number(value) > maximum) {
    badRequest('Invalid ' + name)
  }
  return Number(value)
}

function parseBounds(value) {
  const parts = value.split(',')
  if (parts.length !== 4 || !parts.every(item => /^-?\d+(?:\.\d+)?$/.test(item))) {
    badRequest('Expected bbox=west,south,east,north')
  }
  const [west, south, east, north] = parts.map(Number)
  if (west < -180 || west > east || east > 180 || south < -90 || south > north || north > 90) {
    badRequest('Invalid bounding box')
  }
  return [west, south, east, north]
}

// Parametric segment clipping includes paths crossing a box with neither
// endpoint inside. Work on the supplied schematic line, never a road buffer.
function intersects(points, [west, south, east, north]) {
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i]
    if (west <= x && x <= east && south <= y && y <= north) return true
    if (i === 0) continue
    const [px, py] = points[i - 1]
    let start = 0
    let end = 1
    for (const [a, b, min, max] of [[px, x, west, east], [py, y, south, north]]) {
      if (a === b) {
        if (a < min || a > max) { end = -1; break }
      } else {
        const t1 = (min - a) / (b - a)
        const t2 = (max - a) / (b - a)
        start = Math.max(start, Math.min(t1, t2))
        end = Math.min(end, Math.max(t1, t2))
      }
    }
    if (start <= end) return true
  }
  return false
}

function filtered(rows, { q, bbox, limit, offset, source, state, netc, ...exact }) {
  const box = bbox ? parseBounds(bbox) : undefined
  const first = offset ? integer(offset, 'offset', 0) : 0
  const count = limit ? integer(limit, 'limit', 1, 1000) : rows.length
  const term = q?.toLowerCase()
  const fields = Object.entries(exact)
  const wanted = rows.filter(row => {
    if (netc && row.directory?.code !== netc) return false
    if (state && !(row.states ?? [row.state]).includes(state)) return false
    if (source && !row.sources.includes(source)) return false
    if (box && !intersects(row.path ?? [row.point], box)) return false
    if (!fields.every(([key, value]) => row[key] === value)) return false
    if (!term) return true
    return Object.values(row).some(value => {
      const contains = v => typeof v === 'string' && v.toLowerCase().includes(term)
      return Array.isArray(value) ? value.some(contains) : contains(value)
    })
  })
  return { data: wanted.slice(first, first + count), count: wanted.length }
}

const metadata = 'id, as_of AS asOf, imported_at AS importedAt, sha256'

export function createApi(db) {
  const latest = db.prepare('SELECT ' + metadata + ' FROM snapshots ORDER BY id DESC LIMIT 1')
  const lookup = db.prepare('SELECT ' + metadata + ' FROM snapshots WHERE id=?')
  const history = db.prepare('SELECT ' + metadata + ' FROM snapshots ORDER BY id DESC')
  const load = db.prepare('SELECT payload FROM snapshots WHERE id=?')
  // Only two editions in memory, including the latest one on first use.
  const cache = new Map()

  function getCatalog(meta) {
    if (!cache.has(meta.sha256)) {
      const { payload } = load.get(meta.id)
      if (digest(payload) !== meta.sha256) throw new Error('Stored edition digest differs')
      if (cache.size >= 2) cache.delete(cache.keys().next().value)
      cache.set(meta.sha256, { payload, data: JSON.parse(payload) })
    }
    return cache.get(meta.sha256)
  }

  return (path, query) => {
    if (path === '/api/snapshots') {
      parameters(query, [])
      return { data: history.all() }
    }
    if (path === '/api/health') {
      parameters(query, [])
      const meta = latest.get()
      if (!meta) throw new RequestError(503, 'Import a reviewed edition before serving')
      getCatalog(meta)
      return { data: { status: 'ok', snapshot: meta.id, asOf: meta.asOf }, id: meta.id }
    }
    const [, , collection, slug, ...extra] = path.split('/')
    const isCatalog = collection === 'catalog'
    if (extra.length || (!isCatalog && !filters.has(collection))
      || (slug !== undefined && (!slug || !detailTypes.has(collection)))) missing()
    const allowed = ['snapshot']
    if (!isCatalog && !slug) allowed.push(...filters.get(collection), 'q', 'limit', 'offset')
    const { snapshot, ...args } = parameters(query, allowed)
    const meta = snapshot ? lookup.get(integer(snapshot, 'snapshot')) : latest.get()
    if (!meta) missing()
    const { id, sha256 } = meta
    const { payload, data } = getCatalog(meta)
    if (isCatalog) return { id, payload, sha256 }
    if (slug) {
      const item = data[collection]?.find(row => row.id === slug)
      if (!item) missing()
      return { id, data: item }
    }
    return { id, ...filtered(data[collection] ?? [], args) }
  }
}
