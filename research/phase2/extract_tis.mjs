// Historical NHAI archive. Never render source HTML. No external calls.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'

const root = import.meta.dirname
const raw = readFileSync(process.argv[2])
const hash = createHash('sha256').update(raw).digest('hex')
assert.equal(hash, '2f3783c60f35a1d64fae62fe3ecbde2684899eda83531550c146024547dd84dc')
const rows = JSON.parse(raw).d
const checked = JSON.parse(readFileSync(join(root, 'audit-tis.json'), 'utf8'))
const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
const vehicles = [
  'Car/Jeep/Van',
  'LCV',
  'Bus/Truck',
  'Upto 3 Axle Vehicle',
  '4 to 6 Axle',
  'HCM/EME',
  '7 or more Axle',
]
// Manually paired against station name, route and state. Later directories reuse numeric IDs.
const links = {
  135: 'bandanwara',
  185: 'lambiya-kalan',
  134: 'jojro',
  31: 'brijghat',
  24: 'joya',
  4502: 'narwana',
  4503: 'badopatti',
  4504: 'chaudhariwas',
  4520: 'tamalwadi',
  4515: 'yedashi',
  10: 'tundla',
  92: 'gurau',
  5631: 'belekeri',
  5632: 'holegadde',
  5633: 'shirur',
  136: 'khandi-obri',
  4603: 'pargaon',
  4604: 'padalshingi',
  4605: 'maliwadi',
  279: 'dankuni',
}
const clean = (s) => s.replace(/\s+/g, ' ').trim()
const output = rows.map((r) => {
  const id = r.TollPlazaID
  const subject = links[id]
  const name = clean(r.TollName)
  const html = r.HtmlPopup
  const [, highway, state] = html.match(/<\/b>\s*(NH-.*?) Of (.*?)\s*<\/lable>/i)
  const [, day, month, year] = html.match(/Fee Effective Date : <\/b>(\d{2})-([A-Z][a-z]{2})-(\d{4})/i)
  const from = [year, String(months.indexOf(month) + 1).padStart(2, '0'), day].join('-')
  assert.match(html, /<th>Single Journey<\/th>/i)
  const prices = [...html.matchAll(/<th>\s*([^<>]+?)\s*<\/th>\s*<td>\s*([\d.]+|NA)\s*<\/td>/gi)]
  assert.deepEqual(
    prices.map((m) => clean(m[1])),
    vehicles,
  )
  const amounts = prices.map(([, , v]) => {
    if (v === 'NA') return null
    assert.match(v, /^\d+(?:\.\d{1,2})?$/)
    const [whole, fraction = ''] = v.split('.')
    return whole + '.' + fraction.padEnd(2, '0')
  })
  const independent = checked.find((a) => a.tisId === id)
  assert.ok(independent)
  assert.equal(clean(independent.name), name)
  assert.equal(independent.from, from)
  assert.equal(independent.subject, subject)
  assert.deepEqual(independent.values, amounts)
  return {
    id: 'tis-' + id,
    kind: 'archive',
    name,
    state: clean(state),
    highway: clean(highway),
    from,
    period: 'Archived 1 March 2022',
    ...(subject ? { subject } : {}),
    vehicles,
    amounts,
    sources: ['nhai-tis-2022'],
  }
})
assert.equal(new Set(output.map((o) => o.id)).size, 712)
assert.equal(output.filter((o) => o.subject).length, 20)
const file = join(root, 'tis.json')
const serialized = JSON.stringify(output) + '\n'
if (process.argv.includes('--write')) writeFileSync(file, serialized)
else assert.equal(readFileSync(file, 'utf8').trim(), serialized.trim())
console.log(
  'Checked stations',
  output.length,
  'regions',
  new Set(output.map((r) => r.state)).size,
  'prices',
  output.flatMap((r) => r.amounts).filter((v) => v !== null).length,
)
