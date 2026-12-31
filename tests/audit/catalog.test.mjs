// Release evidence checks, independent of the server's validator and migrations.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const data = JSON.parse(readFileSync(new URL('../../data/catalog.json', import.meta.url), 'utf8'))
const { projects, organizations, plazas, sources, rates, relationships, facts } = data
const entities = [...projects, ...plazas, ...organizations]
const records = [...entities, ...relationships, ...facts, ...rates]
const byId = new Map([...entities, ...sources].map(row => [row.id, row]))
const documents = new Map(sources.map(row => [row.id, row]))

function money(value, digits = 9) {
  assert.equal(typeof value, 'string')
  assert.match(value, /^(?:0|[1-9]\d*)(?:\.\d+)?$/)
  const [whole, fraction = ''] = value.split('.')
  assert.ok(fraction.length <= digits, 'Sub-paise value ' + value)
  return BigInt(whole) * (10n ** BigInt(digits)) + BigInt(fraction.padEnd(digits, '0'))
}

function date(value) {
  assert.match(value, /^\d{4}-\d{2}-\d{2}$/)
  assert.equal(new Date(value).toISOString().slice(0, 10), value)
}

test('Public catalogue has traceable, dated sources and contains no test fixtures', () => {
  date(data.asOf)
  assert.equal(byId.size, entities.length + sources.length, 'Shared identifier')
  for (const group of [projects, plazas, organizations, relationships, facts, rates, sources]) {
    assert.ok(group.length, 'Missing entire disclosure category in release')
  }
  for (const s of sources) {
    const url = new URL(s.url)
    assert.ok(['https:', 'http:'].includes(url.protocol))
    assert.doesNotMatch(url.hostname, /(^|\.)(localhost|example\.(org|com|net))$/i)
    assert.ok(!url.username && !url.password && !url.port, s.id)
    for (const field of ['title', 'publisher', 'method', 'period', 'locator', 'status']) {
      assert.ok(s[field]?.trim(), s.id + ' lacks ' + field)
    }
    date(s.retrieved)
    assert.ok(s.retrieved <= data.asOf, s.id + ' has a future retrieval date')
    if (s.published) {
      date(s.published)
      assert.ok(s.published <= s.retrieved, s.id + ' retrieved before publication')
    }
  }
  for (const row of records) {
    const label = row.id ?? row.subject
    assert.ok(row.sources.length > 0, label)
    assert.equal(new Set(row.sources).size, row.sources.length, label)
    for (const id of row.sources) assert.ok(documents.has(id), label + ' cites unknown ' + id)
    if (row.subject) assert.ok(entities.includes(byId.get(row.subject)), label)
    assert.doesNotMatch(label, /^(?:test|demo)-/)
  }
})

test('Plaza and company associations resolve to the correct types and locations', () => {
  for (const p of plazas) {
    const project = byId.get(p.projectId)
    assert.ok(projects.includes(project), p.id)
    assert.ok(project.states.includes(p.state), p.id)
  }
  for (const row of [...projects, ...plazas]) {
    assert.ok(['verified', 'approximate'].includes(row.precision), row.id)
    for (const [lon, lat] of row.path ?? [row.point]) {
      assert.ok(Number.isFinite(lon) && lon >= 67 && lon <= 99, row.id)
      assert.ok(Number.isFinite(lat) && lat >= 6 && lat <= 38, row.id)
    }
  }
  for (const r of relationships) {
    assert.ok(organizations.includes(byId.get(r.organizationId)), r.organizationId)
    assert.notEqual(r.subject, r.organizationId)
    if (r.from && r.to) assert.ok(r.from <= r.to, r.subject)
  }
})

test('Every financial observation has an explicit basis, unit precision and reporting window', () => {
  for (const f of facts) {
    assert.ok(f.period.trim() && f.basis.trim(), f.subject)
    assert.ok(money(f.amount) >= 0n)
  }
  for (const rate of rates) {
    assert.ok(plazas.includes(byId.get(rate.subject)), rate.subject)
    assert.ok(money(rate.amount, 2) >= 0n)
    date(rate.from)
    if (rate.to) {
      date(rate.to)
      assert.ok(rate.from <= rate.to, rate.subject)
    }
  }
  for (const row of [...facts, ...rates]) {
    assert.ok(row.status)
    if (row.status === 'disputed') assert.ok(row.notes?.trim(), row.subject)
    if (row.status === 'audited') {
      assert.ok(row.sources.some(id => documents.get(id).status === 'audited'), row.subject)
    }
  }
})

test('Financial-close commitments, disputed premium and receipts remain separate at Kishangarh', () => {
  // IRB 14 Feb 2018, opening paragraphs. Fund acquisition notes 10–11,
  // 29 Oct 2026. November disclosure p2. IHMCL Khedi, Ajmer row on p5.
  const road = 'kishangarh-gulabpura'
  const find = (metric, period, subject = road) => {
    const rows = facts.filter(f => f.subject === subject && f.metric === metric && f.period === period)
    assert.equal(rows.length, 1, [subject, metric, period].join(' '))
    return rows[0]
  }
  const cost = find('projectCost', 'February 2018')
  const debt = find('debt', 'February 2018')
  const equity = find('equity', 'February 2018')
  assert.equal(money(debt.amount), money('1020'))
  assert.equal(money(equity.amount), money('506'))
  assert.equal(money(cost.amount), money(debt.amount) + money(equity.amount))
  assert.ok([cost, debt, equity].every(f => f.sources.includes('kg-loans')))
  const premium = find('premium', 'Original concession')
  assert.equal(premium.status, 'disputed')
  assert.equal(money(premium.amount), money('186.30'))
  assert.equal(money(find('tollRevenue', 'Nov 2026').amount), money('20.5'))
  const electronic = find('tollRevenue', 'Nov 2026', 'bandanwara')
  assert.equal(money(electronic.amount), 182756530n * 100n)
  assert.match(electronic.basis, /electronic/i)
  const parents = relationships.filter(r => r.role === 'parent' && r.subject === 'kgtl')
  assert.equal(parents.find(r => r.organizationId === 'irb-trust')?.to, '2025-10-31')
  assert.equal(parents.find(r => r.organizationId === 'irb-fund')?.from, '2025-11-01')
  assert.ok(relationships.some(r => r.subject === road && r.role === 'owner' && r.organizationId === 'union'))
  const model = rates.filter(r => r.subject === 'bandanwara' && r.sources.includes('kg-rates'))
  assert.ok(model.length && model.every(r => r.status === 'estimated'))
  assert.deepEqual(model.map(r => Number(r.amount)).sort((a, b) => a - b), [155, 245, 515, 565, 810, 985])
})

test('Archive and map expose only location attributes, with no raw contact columns', () => {
  const archive = JSON.parse(readFileSync(new URL('../../public/locations.json', import.meta.url), 'utf8'))
  const allowed = new Set(['id', 'name', 'point', 'state', 'district', 'highway', 'section', 'updated'])
  assert.ok(archive.length)
  assert.equal(new Set(archive.map(p => p.id)).size, archive.length)
  for (const p of archive) {
    assert.ok(!byId.has(p.id))
    for (const [key, value] of Object.entries(p)) {
      assert.ok(allowed.has(key), key)
      if (typeof value === 'string') assert.doesNotMatch(value, /\d{10,}|@/)
    }
  }
})

test('Fund transfer dates and comparative monthly receipts agree with the exchange filing', () => {
  // 29 Oct 2026 consolidated results pp24 (notes 10–11) and 9 Dec 2026
  // disclosure p2. The prior-year comparator is not an earlier parent stake.
  const transfer = [
    ['ktl',   '2025-11-01', 133, 128],
    ['kgtl',  '2025-11-01', 236, 205],
    ['ihmtl', '2025-11-01', 330, 349],
    ['sytl',  '2026-09-30', 140, 137],
    ['cgtl',  '2026-09-30', 351, 312],
  ]
  for (const [spv, from, previous, current] of transfer) {
    const holder = relationships.find(r =>
      r.subject === spv && r.role === 'parent' && r.organizationId === 'irb-fund')
    assert.equal(holder?.from, from, spv)
    const concession = relationships.find(r => r.organizationId === spv && r.role === 'concessionaire')
    assert.ok(concession, spv)
    for (const [period, millions] of [['Nov 2025', previous], ['Nov 2026', current]]) {
      const rows = facts.filter(f => f.subject === concession.subject && f.period === period &&
        f.metric === 'tollRevenue' && f.sources.includes('inv-nov'))
      assert.equal(rows.length, 1, spv + ' ' + period)
      assert.equal(money(rows[0].amount), BigInt(millions) * 100000000n, spv + ' ' + period)
    }
  }
})

test('Closure finance, grants and later portfolio costs retain distinct accounting bases', () => {
  const expected = [
    ['gulabpura-chittorgarh', 'October 2017', '2090', '1400', '690'],
    ['hapur-moradabad', 'May 2019', '3345', '1541', '1804'],
  ]
  for (const [road, period, total, debt, sponsor] of expected) {
    const atClose = facts.filter(f => f.subject === road && f.period === period)
    for (const [metric, value] of [['projectCost', total], ['debt', debt], ['privateContribution', sponsor]]) {
      const observed = atClose.find(f => f.metric === metric)
      assert.equal(money(observed?.amount), money(value), road + ' ' + metric)
    }
    assert.equal(atClose.some(f => f.metric === 'equity'), false)
    assert.equal(money(total), money(debt) + money(sponsor))
  }
  for (const [road, expectedCost] of [['hapur-moradabad', '3393'], ['solapur-yedeshi', '1590']]) {
    const later = facts.find(f => f.subject === road && f.metric === 'projectCost' && f.sources.includes('inv-projects'))
    assert.equal(money(later?.amount), money(expectedCost))
    assert.ok(later.notes)
  }
  for (const [road, award] of [['kaithal-rajasthan', '234'], ['solapur-yedeshi', '189']]) {
    const grant = facts.find(f => f.subject === road && f.metric === 'grant' && f.sources.includes('grant-awards'))
    assert.equal(money(grant?.amount), money(award))
    assert.match(grant.basis, /award/i)
  }
})

test('IRB Infrastructure Trust fiscal-year gross collections reproduce the reported perimeter', () => {
  // March 2024 offer, p131. Independent control sums in INR crore. A dash at
  // Palsit in either of the first two years cannot introduce a zero observation.
  for (const [period, count, total] of [
    ['FY 2020-21', 9, '942.532'],
    ['FY 2021-22', 9, '1237.743'],
    ['FY 2022-23', 10, '2109.747'],
  ]) {
    const rows = facts.filter(f => f.metric === 'grossToll' && f.sources.includes('trust-gross') && f.period === period)
    assert.equal(rows.length, count)
    assert.equal(new Set(rows.map(f => f.subject)).size, count)
    assert.equal(rows.some(f => f.subject === 'palsit-dankuni'), count === 10)
    assert.equal(rows.reduce((sum, f) => sum + money(f.amount), 0n), money(total))
  }
})

test('Each conflicting 2026–27 Dankuni estimate remains disputed', () => {
  const rows = rates.filter(r => r.subject === 'dankuni' && r.from === '2026-04-01')
  assert.equal(rows.length, 12)
  assert.equal(new Set(rows.map(r => r.vehicle)).size, 6)
  for (const r of rows) {
    assert.ok(r.sources.includes('pd-rates'))
    assert.equal(r.status, 'disputed')
    assert.equal(rows.filter(a => a.vehicle === r.vehicle && a.amount !== r.amount).length, 1)
  }
})

test('Chennai one-way schedules retain separate plaza rates and the two-month evidence gap', () => {
  const categories = ['Car / Jeep / Van', 'LCV / Minibus', 'Bus / Truck (2 axles)',
    '3-axle commercial', '4–6 axles / Heavy machinery', 'Oversized (7+ axles)']
  // TNRDC, schedules 1 to 4, single-journey columns only.
  const expected = [
    ['varadharajapuram', [60, 95, 200, 220, 315, 385], [60, 100, 205, 225, 325, 395]],
    ['kolappancheri', [25, 40, 85, 90, 130, 160], [25, 40, 85, 95, 135, 165]],
    ['palavedu', [30, 50, 110, 120, 170, 205], [35, 55, 110, 120, 175, 210]],
    ['chinnamullaivoyal', [20, 35, 75, 80, 115, 140], [20, 35, 75, 85, 120, 145]],
  ]
  for (const [plaza, prior, newer] of expected) {
    for (const [source, start, end, values] of [
      ['tn-25', '2025-04-01', '2026-03-31', prior],
      ['tn-26', '2026-06-01', '2027-03-31', newer],
    ]) {
      const rows = rates.filter(r => r.subject === plaza && r.sources.includes(source))
      assert.equal(rows.length, categories.length, plaza)
      assert.ok(rows.every(r => r.status === 'official' && r.from === start && r.to === end))
      const actual = categories.map(vehicle => rows.find(r => r.vehicle === vehicle)?.amount)
      assert.deepEqual(actual, values.map(String), plaza + ' / ' + start)
    }
  }
})

test('Rajya Sabha 1219 keeps printed national totals, regional precision and separate pass receipts', () => {
  const series = JSON.parse(readFileSync(new URL('../../public/series.json', import.meta.url), 'utf8'))
  const rows = Object.values(series.states)
  assert.equal(rows.length, 24)
  assert.equal(series.years.length, 5)
  assert.ok(rows.every(values => values.length === 5))
  assert.deepEqual(series.states.Goa, ['0.00', '0.00', '0.00', '0.00', '1.202'])
  assert.equal(series.states.Delhi[4], '142.371')
  assert.equal(series.states['Uttar Pradesh'][4], '8862.123')
  assert.match(series.unitEvidence, /3159/)
  assert.deepEqual(series.total, ['33928.66', '48032.40', '55882.12', '61408.15', '68483.00'])
  assert.deepEqual(series.annualPass, [null, null, null, null, '1795.18'])
  assert.deepEqual(series.grandTotal, [...series.total.slice(0, 4), '70278.18'])
  const sums = ['33928.68', '48032.41', '55882.13', '61408.14', '68482.999']
  for (const [i, expected] of sums.entries()) {
    assert.equal(rows.reduce((sum, values) => sum + money(values[i]), 0n), money(expected))
  }
  assert.equal(money(series.total[4]) + money(series.annualPass[4]), money(series.grandTotal[4]))
})

test('The Padra HAM bid, company cost, ministry cost, expenditure and annuity remain distinct', () => {
  const road = 'pub-padra-vadodara'
  const rows = facts.filter(f => f.subject === road)
  const getAmount = (metric, source) => {
    const claims = rows.filter(f => f.metric === metric && f.sources.includes(source))
    assert.equal(claims.length, 1, [metric, source].join(' '))
    return money(claims[0].amount)
  }
  const project = byId.get(road)
  assert.equal(project.lengthKm, '23.74')
  assert.equal(project.concessionEnd, '2037-04-01')
  const award = getAmount('awardCost', 'pub-nhai-dec')
  assert.equal(award, money('2043'))
  const financing = ['publicContribution', 'debt', 'equity'].map(m => getAmount(m, 'pub-vk-close'))
  assert.deepEqual(financing, ['817', '981', '245'].map(value => money(value)))
  assert.equal(financing.reduce((a, b) => a + b), award)
  assert.equal(getAmount('projectCost', 'pub-vk-half'), 20940n * 100000000n)
  assert.equal(getAmount('projectCost', 'pub-vme'), money('4374.64'))
  assert.equal(getAmount('actualExpenditure', 'pub-vme'), money('2647.76'))
  assert.equal(getAmount('annuity', 'pub-vk-value'), money('1018'))
  assert.equal(rows.find(f => f.metric === 'annuity').status, 'estimated')
})

test('Bridge TPC, precise works award and second-tranche estimate are not interchangeable', () => {
  const rows = facts.filter(f => f.subject === 'pub-dhubri-phulbari')
  const cost = rows.find(f => f.metric === 'projectCost')
  const award = rows.find(f => f.metric === 'awardCost')
  const tranche = rows.find(f => f.metric === 'debt')
  assert.equal(money(cost.amount), money('4997.04'))
  assert.equal(money(award.amount), money('3165.99'))
  assert.ok(award.sources.includes('pub-bridge-jan') && award.sources.includes('pub-bridge'))
  assert.match(award.notes, /3,166/)
  assert.equal(money(tranche.amount), money('1946'))
  assert.equal(tranche.status, 'estimated')
  assert.match(tranche.notes, /34,537/)
})

test('Documentary location matches retain longitude first and both registry references', () => {
  // NHAI 2014 telecom tender rows 283, 204 and 298. NETC codes as printed.
  for (const [plaza, code, lon, lat] of [
    ['tundla', '180001', 78.272821, 27.218247],
    ['khandi-obri', '10006', 73.627895, 23.993636],
    ['dankuni', '370021', 88.288862, 22.698891],
  ]) {
    const p = byId.get(plaza)
    assert.deepEqual(p.point, [lon, lat])
    assert.equal(p.precision, 'verified')
    assert.ok(p.sources.includes('nhai-geo') && p.sources.includes('netc-geo'))
    assert.ok(p.notes.includes(code))
  }
})
