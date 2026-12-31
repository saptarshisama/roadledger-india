// Produce a compact 24-site reading list from the reviewed release, with primary links.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
const file = new URL('../docs/phase2/PLAZAS.md', import.meta.url)
const data = JSON.parse(readFileSync(new URL('../data/catalog.json', import.meta.url), 'utf8'))
const url = (id) => data.sources.find((s) => s.id === id).url
const name = (id) => data.organizations.find((o) => o.id === id).name
const base = 'http://127.0.0.1:4173/#/'
const link = (label, dest) => '[' + label + '](' + dest + ')'
const rows = []
const matrix = data.matrices.find((m) => m.id === 'orr-fy24')
const rights = data.relationships.filter((r) => r.role === 'collectionRight')
const agencies = data.relationships.filter((r) => r.role === 'collectionAgency')
let countNotices = 0,
  countArchives = 0,
  countStops = 0,
  countAgency = 0
const price = (s) => {
  assert.match(s.vehicles[0], /^Car\s*\/\s*Jeep\s*\/\s*Van/)
  assert.match(s.amounts[0], /^\d+(\.\d{1,2})?$/)
  return '₹' + s.amounts[0].replace(/\.00$/, '')
}
for (const p of data.plazas.toSorted(
  (a, b) => a.state.localeCompare(b.state, 'en') || a.name.localeCompare(b.name, 'en'),
)) {
  const right = rights.find((r) => r.subject === p.projectId)
  if (!right) continue
  const stop = matrix.stops.find((s) => s.plazaId === p.id)
  const notices = data.schedules.filter((s) => s.subject === p.id && s.kind === 'notice')
  const archive = data.schedules.find((s) => s.subject === p.id && s.kind === 'archive')
  const history = agencies
    .filter((r) => r.subject === p.id)
    .sort((a, b) => a.period.localeCompare(b.period, 'en'))
  const holder = right.sources[0]
  const sourceName = holder.endsWith('-signed') ? 'signed' : 'issuer'
  const facility = link(p.name, base + 'plaza/' + p.id) + ' · ' + p.state
  const identifier = stop
    ? 'ORR ' + stop.code
    : link(
        'NETC ' + p.directory.code,
        url(p.directory.source) + '#page=' + p.directory.locator.match(/PDF p\. (\d+)/)[1],
      )
  assert.equal(Boolean(stop), !archive)
  assert.equal(Boolean(stop), !p.directory)
  const primary = stop
    ? link('FY 2024–25 by route', url(matrix.sources[0]))
    : notices
        .map((s) => link((s.from ? s.period : 'Dates unknown') + ' · ' + price(s), url(s.sources[0])))
        .join(' / ') || 'No accepted table'
  const historic = !archive
    ? 'See route matrix'
    : link('TIS ' + archive.id.slice(4), base + 'tolls/' + archive.id) +
      ' · ' +
      price(archive) +
      ' from ' +
      archive.from
  const grantee = link(name(right.organizationId), url(holder)) + ' (' + sourceName + ')'
  const appointments =
    history
      .map((r) =>
        link(
          (r.organizationId === 'eagle-infra' ? 'Eagle ' : 'MEP ') + r.period.split(' · ').at(-1),
          url(r.sources[0]),
        ),
      )
      .join(' / ') || 'Unconfirmed'
  const cols = [facility, identifier, primary, historic, grantee, appointments]
  for (const cell of cols) assert.doesNotMatch(cell, /[|\r\n]/)
  rows.push('| ' + cols.join(' | ') + ' |')
  countNotices += notices.length
  if (archive) countArchives++
  if (stop) countStops++
  if (history.length) countAgency++
}
assert.deepEqual([rows.length, countNotices, countArchives, countStops, countAgency], [24, 6, 20, 4, 8])
const body = [
  '# Toll evidence at 24 plazas',
  '',
  '**Review date 31 December 2026. No current price or separately appointed booth contractor was verified at any of these 24 sites.** The 11 project agreements identify the companies entitled to collect. The evidence includes two signed concessions and nine issuer summaries. A historical appointment may predate the concession.',
  '',
  'For a one-way car journey, the third column links directly to historical NHAI documents or ' +
    link('Hyderabad’s six-class matrix', url(matrix.sources[0])) +
    '. The fourth gives the fee and printed start date in a ' +
    link('third-party copy of NHAI’s system from 1 March 2022', url('nhai-tis-2022')) +
    '. There is no inferred expiry or extension. The two columns can cover different places along a road and different years. The NHAI car class includes LMVs. The archive groups cars, jeeps and vans.',
  '',
  'With ' +
    link('RoadLedger', base + 'tolls') +
    ' running, select a plaza to see all vehicle classes and documents or a TIS number to inspect that archive row. NETC numbers link to the identity directory. The ORR uses its own interchange codes. Agency years are shorthand for the disclosed terms.',
  '',
  '| Plaza and state | Code | Authority document · historical | Archive · historical | Right to collect | Past collection agency |',
  '| --- | --- | --- | --- | --- | --- |',
  ...rows,
  '',
  'The Eagle Infra India appointment covers one stretch, including three listed interchanges. MEP Infrastructure Developers had separate historical terms. A toll system operator can be different from the entity staffing the plaza. No payment is inferred from a contract. Jojro’s conflicting tenders were excluded. Tamalwadi and Yedashi carry disputed highway identifiers. Brijghat has several documented kilometre references.',
  '',
].join('\n')
if (process.argv.includes('--write')) writeFileSync(file, body)
else
  assert.equal(
    readFileSync(file, 'utf8').replaceAll('\r\n', '\n'),
    body,
    'Regenerate the 24-plaza evidence table after reviewing the input diff',
  )
console.log(
  'Checked 24 plaza summaries, six notices, 20 archive links, four route stops and eight agency sites.',
)
