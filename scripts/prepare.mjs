import { readFileSync, existsSync, writeFileSync, renameSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { validate } from '../server/validate.mjs'
import { addPhase2 } from './phase2.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const read = (name) =>
  JSON.parse(readFileSync(join(root, 'research', name + '.json'), 'utf8').replace(/^\uFEFF/, ''))
const catalog = read('core')
const additions = read('public')
if (catalog.asOf !== additions.asOf) throw new Error('Review cutoffs differ')
for (const key of Object.keys(catalog)) {
  if (key !== 'asOf') catalog[key].push(...additions[key])
}
if (existsSync(join(root, 'research', 'locations.json'))) {
  const patch = read('locations')
  catalog.sources.push(...patch.sources)
  const ids = new Set()
  for (const p of patch.plazas) {
    const index = catalog.plazas.findIndex((t) => t.id === p.id && t.projectId === p.projectId)
    if (index < 0 || ids.has(p.id)) throw new Error('Unmatched or repeated location correction ' + p.id)
    ids.add(p.id)
    catalog.plazas[index] = p
  }
}
// Present a range of financing structures first, without changing record identity or evidence.
const featured = [
  'kishangarh-gulabpura',
  'nehru-orr',
  'pub-padra-vadodara',
  'chennai-orr-i',
  'pub-dhubri-phulbari',
  'palsit-dankuni',
  'pub-dwarka-1',
  'solapur-yedeshi',
]
const priority = (p) => (featured.includes(p.id) ? featured.indexOf(p.id) : featured.length)
catalog.projects.sort((a, b) => priority(a) - priority(b))
addPhase2(catalog)
const corridors = read('phase3/roads')
if (corridors.asOf < catalog.asOf) throw new Error('Backdated corridor review')
for (const key of ['projects','plazas','organizations','relationships','facts','rates','sources']) {
  catalog[key].push(...corridors[key])
}
catalog.asOf = corridors.asOf
validate(catalog)
const data = JSON.stringify(catalog, null, 2) + '\n'
const output = join(root, 'data', 'catalog.json')
if (process.argv.includes('--check')) {
  if (readFileSync(output, 'utf8').replaceAll('\r\n', '\n') !== data)
    throw new Error('Regenerate and review data/catalog.json with npm run prepare:data')
} else {
  writeFileSync(output + '.pending', data)
  renameSync(output + '.pending', output)
}
console.log(Object.fromEntries(Object.entries(catalog).map(([k, v]) => [k, Array.isArray(v) ? v.length : v])))
