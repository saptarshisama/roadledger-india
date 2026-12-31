// Independent transcription tests against the public catalogue, without using the merger.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'

function read(file) {
  return JSON.parse(readFileSync(new URL('../../' + file + '.json', import.meta.url), 'utf8'))
}

const data = read('data/catalog')
const source = (id) => data.sources.find((row) => row.id === id)
const checkedArchive = read('research/phase2/audit-tis')
const checkedMatrix = read('research/phase2/audit-hmda')
// Pin the independent extraction results, ignoring differences in JSON whitespace.
const fingerprint = (record) => createHash('sha256').update(JSON.stringify(record)).digest('hex')
const historicClasses = [
  'Car/Jeep/Van',
  'LCV',
  'Bus/Truck',
  'Upto 3 Axle Vehicle',
  '4 to 6 Axle',
  'HCM/EME',
  '7 or more Axle',
]

test('All archived single fares keep their site, state, road, date, row label and NA cells', () => {
  assert.equal(
    fingerprint(checkedArchive),
    'a3cc9d334acd7e52a04dd38caf1236e8e9c3bd801cec327489b1ae770d690f32',
  )
  const id = 'nhai-tis-2022'
  assert.equal(source(id).status, 'archived')
  assert.equal(
    source(id).url,
    'https://github.com/geohacker/toll-plazas-india/blob/41ca1b53583f999fa697003b4610568e443ef570/data/01-03-2022/raw.json',
  )
  const sheets = data.schedules.filter((s) => s.kind === 'archive')
  const byId = new Map(sheets.map((s) => [s.id, s]))
  assert.equal(checkedArchive.length, 712)
  assert.equal(byId.size, sheets.length)
  assert.equal(byId.size, 712)
  assert.equal(new Set(sheets.map((s) => s.state)).size, 24)
  for (const reference of checkedArchive) {
    const key = 'tis-' + reference.tisId
    const sheet = byId.get(key)
    assert.ok(sheet, key)
    for (const field of ['name', 'state', 'highway', 'from', 'subject'])
      assert.equal(sheet[field], reference[field], key + ' ' + field)
    assert.equal(sheet.to, undefined, key)
    assert.equal(sheet.period, 'Archived 1 March 2022', key)
    assert.deepEqual(sheet.sources, [id], key)
    assert.deepEqual(sheet.vehicles, historicClasses, key)
    assert.deepEqual(sheet.amounts, reference.values, key)
    assert.ok(sheet.from <= '2022-03-01', key)
    assert.ok(
      sheet.amounts.every((v) => v === null || /^[1-9]\d*\.\d{2}$/.test(v)),
      key,
    )
    byId.delete(key)
  }
  assert.equal(byId.size, 0)
  const counts = sheets.map((s) => s.amounts.filter((v) => v !== null).length)
  assert.equal(
    counts.reduce((a, b) => a + b, 0),
    4819,
  )
  assert.equal(counts.filter((n) => n === 7).length, 665)
  assert.equal(counts.filter((n) => n === 0).length, 9)
  assert.equal(sheets.filter((s) => s.subject).length, 20)
})

test('All Hyderabad O/D amounts, codes, linked interchanges, classes and printed pages agree', () => {
  assert.equal(fingerprint(checkedMatrix), '1ba09205839dc730d4dcea3f6dec428b82aae86c4580c9f39b405937e01f35cd')
  assert.equal(data.matrices.length, 1)
  const matrix = data.matrices[0]
  assert.deepEqual(matrix.sources, ['hmda-matrix'])
  assert.equal(source('hmda-matrix').url, checkedMatrix.source)
  assert.equal(source('hmda-matrix').status, 'official')
  assert.equal(matrix.subject, 'nehru-orr')
  assert.equal(matrix.period, 'FY 2024–25')
  assert.equal(matrix.stops.length, 22)
  assert.equal(matrix.classes.length, 6)
  const links = { 3: 'patancheru', 6: 'medchal', 9: 'ghatkesar', 16: 'shamshabad' }
  for (const [i, stop] of matrix.stops.entries()) {
    assert.equal(stop.code, checkedMatrix.codes[i])
    assert.equal(stop.name, checkedMatrix.names[i])
    assert.equal(stop.plazaId, links[stop.code])
  }
  // Integer rupee checksums include each directed pair once.
  const sums = [42540, 68640, 121760, 157060, 225740, 274540]
  let observed = 0
  for (const [i, group] of matrix.classes.entries()) {
    const expected = checkedMatrix.classes[i]
    assert.equal(group.page, i + 1)
    assert.equal(group.page, expected.page)
    assert.equal(group.vehicle, expected.vehicle)
    assert.equal(group.amounts.length, 22)
    let sum = 0
    for (const [row, fares] of group.amounts.entries()) {
      assert.equal(fares.length, 22)
      for (const [col, price] of fares.entries()) {
        const label = [group.page, checkedMatrix.codes[row], checkedMatrix.codes[col]].join(' / ')
        const rupees = expected.values[row][col]
        if (row === col) {
          assert.equal(rupees, 0, label)
          assert.equal(price, null, label)
        } else {
          assert.ok(rupees > 0, label)
          assert.equal(price, String(rupees), label)
          sum += rupees
          observed++
        }
      }
    }
    assert.equal(sum, sums[i])
  }
  assert.equal(observed, 2772)
})

// The NHAI annexes use different vehicle definitions. Never assume TIS row positions.
const brij = [
  'Car / Jeep / Van / LMV',
  'LCV / LGV / Minibus',
  'Bus / Truck (2 axles)',
  '3-axle commercial',
  'MAV / HCM (4–6 axles)',
  'Oversized (7+ axles)',
]
const dankuni = [
  brij[0],
  brij[1],
  'Bus / Truck (up to 2 axles)',
  brij[3],
  'MAV (4–6 axles) / HCM / EME',
  brij[5],
]
const tundla = [brij[0], brij[1], dankuni[2], 'MAV (3 axles)', dankuni[4], brij[5]]
const khandi = [...brij.slice(0, 4), 'MAV (4–6 axles)', 'HCM / EME', brij[5]]
const notices = [
  [
    'nr-brij-2014',
    'brijghat',
    brij,
    2014,
    [45, 70, 145, 160, 230, 280],
    'Doc/19nov14/RFP%20Brijghat%2019%2011%202014.pdf#page=36',
  ],
  [
    'nr-brij-2015',
    'brijghat',
    brij,
    2015,
    [45, 70, 150, 165, 235, 285],
    'Doc/6nov15/RFP%20Brijghat.pdf#page=37',
  ],
  [
    'nr-dankuni-2017',
    'dankuni',
    dankuni,
    2017,
    [75, 125, 260, 280, 405, 490],
    'Doc/25sep17/RFP%20dankuni.pdf#page=40',
  ],
  [
    'nr-dankuni-2021',
    'dankuni',
    dankuni,
    2021,
    [90, 145, 300, 325, 470, 570],
    'sites/default/files/2020/RFP-Dankuni.pdf#page=42',
  ],
  [
    'nr-tundla-2013',
    'tundla',
    tundla,
    null,
    [45, 75, 160, 175, 250, 305],
    'Doc/31dec13/TUNDLA%20RFP%2030%2012%2013.pdf#page=35',
  ],
  [
    'nr-khandi',
    'khandi-obri',
    khandi,
    null,
    [25, 45, 95, 95, 95, 175, 95],
    'Doc/24oct11/Fee%20rate%20-%20Khandi%20Obri.pdf#page=1',
  ],
]

test('NHAI tender fees retain the original ordinary one-way classes and cover only stated years', () => {
  const official = data.schedules.filter((s) => s.kind === 'notice')
  assert.equal(official.length, notices.length)
  const coverDates = ['2014-11-19', '2015-11-06', '2017-09-25', '2021-08-16', '2013-12-30', undefined]
  assert.deepEqual(
    notices.map(([id]) => source(id).published),
    coverDates,
  )
  for (const [id, subject, classes, year, amounts, path] of notices) {
    const selected = official.filter((s) => s.sources.includes(id))
    assert.equal(selected.length, 1, id)
    const sheet = selected[0]
    assert.equal(source(id).url, 'https://nhai.gov.in/nhai/' + path)
    assert.equal(source(id).status, 'official')
    assert.deepEqual(sheet.sources, [id])
    assert.equal(sheet.subject, subject, id)
    assert.deepEqual(sheet.vehicles, classes, id)
    assert.deepEqual(sheet.amounts, amounts.map(String), id)
    assert.equal(sheet.from, year ? year + '-04-01' : undefined, id)
    assert.equal(sheet.to, year ? year + 1 + '-03-31' : undefined, id)
    if (year) assert.equal(sheet.period, 'FY ' + year + '–' + String(year + 1).slice(-2))
    else assert.match(sheet.period, /effective dates unstated/i)
  }
  assert.equal(official.flatMap((s) => s.amounts).length, 37)
})

test('Targeted plaza links cover the 24 sites once across the archive and O/D table', () => {
  const linked = [
    ...data.schedules.filter((s) => s.kind === 'archive').map((s) => s.subject),
    ...data.matrices.flatMap((m) => m.stops.map((s) => s.plazaId)),
  ].filter(Boolean)
  assert.equal(linked.length, 24)
  assert.equal(new Set(linked).size, 24)
  assert.deepEqual(
    linked.sort(),
    data.plazas
      .filter((p) => !p.projectId.startsWith('chennai-orr-'))
      .map((p) => p.id)
      .sort(),
  )
  // Older notices and O/D legs are historical references separate from standalone plaza tariffs.
  assert.deepEqual(data.rates, [...read('research/core').rates, ...read('research/public').rates])
})

// Identified by station, section and jurisdiction, then transcribed from the NETC directory.
const directory = [
  ['jojro', 1, 22, '10002', 'Jojro Ka Kheda Toll Plaza', 'Rajasthan', 'Chittaurgarh', '48'],
  ['khandi-obri', 1, 24, '10006', 'Khandi Obri Toll Plaza', 'Rajasthan', 'Udaipur', '48'],
  ['tundla', 3, 173, '180001', 'Tundla Toll Plaza', 'Uttar Pradesh', 'Firozabad', '2 (New 19)'],
  ['gurau', 3, 174, '180002', 'Gurau (Semra Atikabad)', 'Uttar Pradesh', 'Firozabad', '2 (New 19)'],
  ['brijghat', 3, 185, '193001', 'Brijghat Toll Plaza', 'Uttar Pradesh', 'Hapur', '24 (New NH-9)'],
  ['joya', 3, 186, '194001', 'Joya Toll Plaza', 'Uttar Pradesh', 'Amroha', '24 (New NH-9)'],
  ['narwana', 4, 245, '312001', 'Narwana', 'Haryana', 'Jind', '65 (New NH-52)'],
  ['badopatti', 4, 246, '312002', 'Bado patti', 'Haryana', 'Hisar', '65 (New NH-52)'],
  ['chaudhariwas', 4, 247, '312003', 'Chaudhariwas', 'Haryana', 'Hisar', '65 (New NH-52)'],
  ['lambiya-kalan', 6, 411, '330007', 'Lambiya Kalan', 'Rajasthan', 'Bhilwara', '48'],
  ['bandanwara', 6, 412, '330008', 'Khedi', 'Rajasthan', 'Bhilwara', '48'],
  ['tamalwadi', 7, 517, '340002', 'Tamalwadi Toll Plaza', 'Maharashtra', 'Dharashiv', '65 (old 9)'],
  ['yedashi', 7, 518, '340003', 'Yedashi Toll Plaza', 'Maharashtra', 'Dharashiv', '65 (old 9)'],
  ['pargaon', 7, 519, '340004', 'Pargaon TP', 'Maharashtra', 'Osmanabad (Dharashiv)', '52 (211)'],
  ['padalshingi', 7, 520, '340005', 'Padalshingi TP', 'Maharashtra', 'Beed', '52 (211)'],
  ['maliwadi', 7, 521, '340006', 'Maliwadi TP', 'Maharashtra', 'Jalna', '52 (211)'],
  ['belekeri', 10, 718, '356006', 'Belekeri', 'Karnataka', 'Uttara Kannada', '66 (Old 17)'],
  ['holegadde', 10, 719, '356007', 'Holgegadde', 'Karnataka', 'Uttara Kannada', '66 (Old 17)'],
  ['shirur', 10, 720, '356008', 'Shirur', 'Karnataka', 'Udupi', '66 (Old 17)'],
  ['dankuni', 11, 791, '370021', 'Dankuni', 'West Bengal', 'Hooghly', '19 (Old NH-2)'],
]

test('The 20 official NETC identities keep their original spellings and road number conflicts', () => {
  const key = 'nr-ihmcl-directory'
  assert.equal(source(key).url, 'https://ihmcl.co.in/wp-content/uploads/2026/07/NH-Fee-Plazas-5.pdf')
  assert.equal(source(key).status, 'official')
  for (const [id, page, serial, code, name, state, district, highway] of directory) {
    const plaza = data.plazas.find((p) => p.id === id)
    const record = plaza.directory
    assert.equal(plaza.state, state, id)
    assert.equal(record.source, key, id)
    assert.equal(record.locator, 'PDF p. ' + page + ', serial ' + serial, id)
    assert.equal(record.code, code, id)
    assert.equal(record.name, name, id)
    assert.equal(record.district, district, id)
    assert.equal(record.highway, highway, id)
    assert.ok(
      checkedArchive.some((a) => a.subject === id && a.state === state),
      id,
    )
    if (['tamalwadi', 'yedashi'].includes(id)) assert.match(record.notes, /65.*NH 52.*discrepancy/)
  }
})
