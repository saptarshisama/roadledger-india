// Independent readings of the primary pages listed in docs/phase3/review.md.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const read = name => JSON.parse(readFileSync(new URL('../../' + name, import.meta.url), 'utf8'))
const supplement = read('research/phase3/roads.json')
const catalog = read('data/catalog.json')
const expected = [
  ['corridor-delhi-mumbai', '1386', undefined, 'Partly operational', 'corr-delhi-mumbai-overview'],
  ['corridor-samruddhi', '701', '2025-06-05', 'Operational', 'corr-national-overview'],
  ['corridor-bengaluru-mysuru', '118', '2023-03-12', 'Operational', 'corr-mysuru-nhai'],
  ['corridor-delhi-meerut', '82', undefined, 'Operational', 'corr-national-overview'],
  ['corridor-purvanchal', '340.824', '2021-11-16', 'Operational', 'corr-purvanchal'],
  ['corridor-bundelkhand', '296.070', '2022-07-16', 'Operational', 'corr-bundelkhand'],
  ['corridor-atal-setu', '21.8', '2024-01-13', 'Operational', 'corr-atal-setu'],
  ['corridor-eastern-peripheral', '135', '2018-05-27', 'Operational', 'corr-epe'],
  ['corridor-dwarka', undefined, '2025-08-17', 'Operational', 'corr-dwarka-opening'],
  ['corridor-raipur-visakhapatnam', '464', undefined, 'Construction reported January 2026', 'corr-raipur'],
]

test('major corridor records preserve published lengths and the scope of opening dates', () => {
  assert.deepEqual(supplement.projects.map(p => p.id).sort(), expected.map(r => r[0]).sort())
  for (const [id, length, opened, status, source] of expected) {
    const row = supplement.projects.find(p => p.id === id)
    assert.equal(row.lengthKm, length, id + ' length')
    assert.equal(row.opened, opened, id + ' opening')
    assert.equal(row.status, status, id + ' status')
    assert.ok(row.sources.includes(source), id + ' evidence')
    assert.equal(row.precision, 'approximate', id + ' map precision')
    assert.deepEqual(catalog.projects.find(p => p.id === id), row, id + ' integrated record')
  }
  const find = id => supplement.projects.find(p => p.id === id)
  assert.match(find('corridor-delhi-mumbai').scope, /planned/i)
  assert.match(find('corridor-delhi-mumbai').scope, /overlap/i)
  assert.match(find('corridor-dwarka').scope, /Package I/)
  assert.match(find('corridor-dwarka').notes, /rounded section lengths/)
  assert.match(find('corridor-bengaluru-mysuru').notes, /117 km/)
  assert.match(find('corridor-delhi-meerut').scope, /Dasna–Hapur branch/)
  assert.match(find('corridor-atal-setu').notes, /12 January/)
})

test('new corridor evidence does not invent prices, financial figures or on-site collection roles', () => {
  const ids = new Set(supplement.projects.map(p => p.id))
  for (const kind of ['plazas', 'facts', 'rates']) assert.deepEqual(supplement[kind], [], kind)
  assert.ok(catalog.facts.every(f => !ids.has(f.subject)))
  assert.ok(catalog.rates.every(f => !ids.has(f.subject)))
  assert.ok(supplement.relationships.every(r => ['authority', 'owner'].includes(r.role)))
  const originals = [
    ['corr-national-overview', 'https://www.pib.gov.in/FactsheetDetails.aspx?Id=151069&lang=1&reg=3'],
    ['corr-mysuru-nhai', 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=1940440&lang=2&reg=48'],
    ['corr-purvanchal', 'https://upeida.up.gov.in/en/article/the-purvanchal-expressway?brd=1'],
    ['corr-bundelkhand', 'https://www.upeida.up.gov.in/en/page/bundelkhand-expressway'],
    ['corr-atal-setu', 'https://www.mmrda.maharashtra.gov.in/en/projects/transport/mumbai-trans-harbour-link/overview'],
    ['corr-epe', 'https://nhai.gov.in/nhai/sites/default/files/RajmaargJanFeb2020.pdf#page=6'],
    ['corr-raipur', 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2219527&reg=48&lang=2'],
  ]
  for (const [id, url] of originals) assert.equal(supplement.sources.find(s => s.id === id).url, url, id)
  for (const source of supplement.sources) {
    assert.equal(source.status, 'official', source.id)
    assert.ok(new URL(source.url).hostname.endsWith('.gov.in'), source.id)
    assert.deepEqual(catalog.sources.find(s => s.id === source.id), source, source.id + ' integrated source')
  }
})
