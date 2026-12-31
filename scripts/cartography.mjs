// Optional offline preprocessing. See docs/CARTOGRAPHY.md for source archives, terms and IDs.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { PNG } from 'pngjs'
import { project } from '../src/projection.mjs'

function verified(name, hash, binary = false) {
  const bytes = readFileSync('.tmp/' + name)
  if (createHash('sha256').update(bytes).digest('hex') !== hash) throw new Error('Unreviewed input ' + name)
  return binary ? bytes : bytes.toString('utf8')
}
const region = ([x, y]) => x >= 46 && x <= 121 && y >= -10 && y <= 53
const format = (p) => project(p).map(Math.round).join(',')
function simplify(points, tol) {
  // Douglas-Peucker distances measured in approximate degrees. Retain both ends.
  const output = [points[0]]
  function split(lo, hi) {
    const [a, b] = points[lo],
      dx = points[hi][0] - a,
      dy = points[hi][1] - b
    const norm = dx * dx + dy * dy
    let best = tol * tol,
      pos = -1
    for (let j = lo + 1; j < hi; j++) {
      const x = points[j][0] - a,
        y = points[j][1] - b
      const k = norm ? Math.max(0, Math.min(1, (x * dx + y * dy) / norm)) : 0
      const d = (x - k * dx) ** 2 + (y - k * dy) ** 2
      if (d > best) {
        best = d
        pos = j
      }
    }
    if (pos >= 0) {
      split(lo, pos)
      output.push(points[pos])
      split(pos, hi)
    }
  }
  split(0, points.length - 1)
  output.push(points.at(-1))
  return output
}
function draw(points, tol, closed = false) {
  if (points.length < 2) return ''
  const pts = simplify(points, tol)
  if (closed && pts.length < 4) return ''
  return 'M' + pts.map(format).join(' ') + (closed ? 'Z' : '')
}
function polygons({ geometry: g }, tol) {
  const polys = g.type === 'MultiPolygon' ? g.coordinates : [g.coordinates]
  return polys
    .map((p) => p[0])
    .filter((a) => a.some(region))
    .map((a) => draw(a, tol, true))
    .join('')
}
function lines({ geometry: g }, tol) {
  const parts = g.type === 'MultiLineString' ? g.coordinates : [g.coordinates]
  return parts
    .filter((a) => a.some(region))
    .map((a) => draw(a, tol))
    .join('')
}
const world = JSON.parse(
  verified('world.geojson', '3e67a5a6ddeff3247ca8400cd2514fd4a5ac6e5432823b25d610a7028597d45f'),
).features
const land = world
  .filter((f) => f.properties.ADMIN !== 'India')
  .map((f) => polygons(f, 0.022))
  .join('')
const india = verified(
  'SOI_States.geojsonl',
  '4de6e915a208e8dd04691737dc9095792298f18f37af9780d56adc67e9a0f93b',
)
  .trim()
  .split('\n')
  .map((s) => JSON.parse(s))
  .map((f) => polygons(f, 0.014))
  .join('')
const rivers = JSON.parse(
  verified('rivers.geojson', 'f286e0ce978fde999ca2d7a78c764be08542e19b63cded52b05c12d5173ccc51'),
)
  .features.map((f) => lines(f, 0.012))
  .join('')
const roads = verified(
  'roads/GatiShakti_MORTH_National_Highways.geojsonl',
  '4f78765424d18e48ddd90bc7ed7575ec413c70597621b5f807a8ed0b588133d9',
)
const groups = { primary: '', secondary: '', express: '', state: '', construction: '' }
const counts = Object.fromEntries(Object.keys(groups).map((k) => [k, 0]))
const principal = new Set(['NH-44', 'NH-48', 'NH-27', 'NH-19', 'NH-16', 'NH-66', 'NH-53', 'NH-65', 'NH-52'])
for (const line of roads.trim().split('\n')) {
  const f = JSON.parse(line),
    p = f.properties
  if (!['EXISTING', 'UNDER CONSTRUCTION'].includes(p.status) || !p.road_name || /delete/i.test(p.road_name))
    continue
  let k =
    p.status === 'UNDER CONSTRUCTION'
      ? 'construction'
      : p.road_type === 'State Highway'
        ? 'state'
        : p.road_type === 'State Expressway' || p.layer === 'Expressway'
          ? 'express'
          : p.road_type === 'National Highway'
            ? principal.has(p.road_name)
              ? 'primary'
              : 'secondary'
            : null
  if (!k) continue
  groups[k] += lines(f, k === 'secondary' ? 0.017 : 0.008)
  counts[k]++
}
const historical = [],
  seen = new Set()
for (const line of verified(
  'GatiShakti_MORTH_Toll_Plazas.geojsonl',
  'd565322933f4d3b9b157ae2a541056cd3707efaa1a62e243ee2075607d5ec0d1',
)
  .trim()
  .split('\n')) {
  const { properties: p, geometry: g } = JSON.parse(line)
  const [lon, lat] = g.coordinates
  if (!p.plaza_name?.trim() || !/^\d+$/.test(p.gid) || !(lon >= 67 && lon <= 99 && lat >= 6 && lat <= 38))
    continue
  const point = [+lon.toFixed(5), +lat.toFixed(5)]
  if (seen.has(point.join())) continue
  seen.add(point.join())
  // Whitelist columns. Upstream includes personal and contact fields that do not belong here.
  const clean = (value) => value?.trim().replace(/\s+/g, ' ') || undefined
  historical.push({
    id: 'gis-' + p.gid,
    name: clean(p.plaza_name),
    point,
    state: clean(p.sname.toLowerCase().replace(/\b[a-z]/g, (x) => x.toUpperCase())),
    district: clean(p.district),
    highway: clean(p.nhno_new)?.replace(/NH- */i, 'NH '),
    section: clean(p.project_na),
    updated: clean(p.updateddat)?.split(' ')[0],
  })
}
if (historical.some((x) => /[<>]|\d{9,}/.test(JSON.stringify(x)))) throw Error('Review unexpected text')
console.log(counts, historical.length)

// Terrain derivative from public Terrarium elevation samples. The raw height grid is in metres.
const n = 1280
const terrain = JSON.parse(readFileSync('research/terrain.json', 'utf8'))
const grid = new Float32Array(n * n)
for (let x = 0; x < 5; x++)
  for (let y = 0; y < 5; y++) {
    const name = 'dem-' + (x + 21) + '-' + (y + 11) + '.png'
    const tile = PNG.sync.read(verified(name, terrain[name], true))
    if (tile.width !== 256 || tile.height !== 256) throw Error('Unexpected elevation resolution')
    for (let j = 0; j < 256; j++)
      for (let i = 0; i < 256; i++) {
        const a = (j * 256 + i) * 4
        grid[(y * 256 + j) * n + x * 256 + i] =
          tile.data[a] * 256 + tile.data[a + 1] + tile.data[a + 2] / 256 - 32768
      }
  }
const shade = new PNG({ width: n, height: n })
for (let i = n + 1; i < n * n - n - 1; i++) {
  const h = grid[i]
  if (h <= 4) continue
  const slope = grid[i - 1] - grid[i + 1] + grid[i - n] - grid[i + n]
  const v = Math.min(1, Math.max(0, Math.abs(slope) / 1500))
  const green = Math.min(1, (Math.abs(grid[i - 1] - grid[i + 1]) + Math.abs(grid[i + n] - grid[i - n])) / 700)
  const rgb = slope > 0 || h > 2900 ? [84, 107, 112] : [75, 140, 93]
  shade.data.set(
    [...rgb, Math.min(195, (slope > 0 ? 120 : 35) * v + 74 * green + Math.min(37, h / 56))],
    i * 4,
  )
}
const assets = {
  'atlas.json': Buffer.from(JSON.stringify({ india, land, rivers, ...groups, counts })),
  'locations.json': Buffer.from(JSON.stringify(historical)),
  'relief.png': PNG.sync.write(shade),
}
for (const [name, bytes] of Object.entries(assets)) {
  if (process.argv.includes('--check')) {
    if (!readFileSync('public/' + name).equals(bytes)) throw new Error('Map differs from ' + name)
  } else {
    writeFileSync('public/' + name, bytes)
  }
}
