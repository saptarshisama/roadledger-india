// Editorial merge only. No code, markup or contact data is taken from the original registry.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

function input(name) {
  const file = fileURLToPath(new URL('../research/phase2/' + name + '.json', import.meta.url))
  return JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
}

export function addPhase2(catalog) {
  const supplement = input('supplement')
  const agreements = input('collection')
  const fees = input('national-rates')
  const role = {
    right: 'collectionRight',
    system: 'tollSystems',
    agency: 'collectionAgency',
    vendor: 'boothVendor',
  }
  const directory = input('national-stations')
  catalog.sources.push(...supplement.sources, ...agreements.sources, ...fees.sources, ...directory.sources)
  for (const { subject, state, sources, ...entry } of directory.stations) {
    const plaza = catalog.plazas.find((p) => p.id === subject)
    assert.ok(plaza && !plaza.directory && state === plaza.state && sources.length === 1)
    plaza.directory = { ...entry, source: sources[0] }
    plaza.sources.push(sources[0])
  }
  catalog.organizations.push(...agreements.organizations)
  catalog.facts.push(...supplement.facts)
  for (const { kind, ...row } of agreements.contracts) {
    assert.ok(Object.hasOwn(role, kind), 'Unknown toll contract role')
    catalog.relationships.push({ ...row, role: role[kind] })
  }

  const matrix = input('hmda')
  const audit = input('audit-hmda')
  assert.deepEqual(
    matrix.stops.map((s) => s.name),
    audit.names,
  )
  assert.deepEqual(
    matrix.stops.map((s) => s.code),
    audit.codes,
  )
  assert.equal(matrix.classes.length, audit.classes.length)
  for (const [index, cl] of matrix.classes.entries()) {
    const other = audit.classes[index]
    assert.equal(cl.vehicle, other.vehicle)
    assert.equal(cl.page, other.page)
    assert.deepEqual(
      cl.amounts,
      other.values.map((line, i) => line.map((v, j) => (i === j ? null : String(v)))),
    )
  }
  catalog.matrices = [matrix]
  const schedules = input('tis')
  const checked = new Map(input('audit-tis').map((item) => ['tis-' + item.tisId, item]))
  assert.equal(schedules.length, checked.size)
  for (const sheet of schedules) {
    const ref = checked.get(sheet.id)
    assert.equal(sheet.name, ref.name.replace(/\s+/g, ' ').trim())
    assert.equal(sheet.from, ref.from)
    assert.equal(sheet.subject, ref.subject)
    assert.deepEqual(sheet.amounts, ref.values)
  }
  // Earlier toll points may use other chainages. Keep primary historic annexes distinct
  // from valid pay-at-plaza rates even if the source has both window dates.
  const notices = new Map()
  for (const r of [...fees.rates, ...fees.observations]) {
    const p = catalog.plazas.find((p) => p.id === r.subject)
    const source = fees.sources.find((s) => s.id === r.sources[0])
    assert.ok(source && p && r.sources.length === 1 && source.status === 'official')
    const project = catalog.projects.find((q) => q.id === p.projectId)
    const key = source.id + '-' + p.id
    if (!notices.has(key)) {
      notices.set(key, {
        id: 'sheet-' + key,
        kind: 'notice',
        subject: p.id,
        name: p.name,
        state: p.state,
        highway: project.highway,
        period: source.period,
        ...(r.from ? { from: r.from } : {}),
        ...(r.to ? { to: r.to } : {}),
        vehicles: [],
        amounts: [],
        sources: r.sources,
        notes: r.notes,
      })
    }
    const sheet = notices.get(key)
    assert.equal(r.from, sheet.from)
    assert.equal(r.to, sheet.to)
    assert.equal(r.notes, sheet.notes)
    sheet.vehicles.push(r.vehicle)
    sheet.amounts.push(r.amount)
  }
  catalog.schedules = [...notices.values(), ...schedules]
}
