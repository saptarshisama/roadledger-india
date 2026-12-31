// Independent SPV, project manager, concession term and remittance checks.
// The evidence table in docs/phase2/audit.md records the physical PDF pages.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const read = (name) => JSON.parse(readFileSync(new URL('../../' + name + '.json', import.meta.url), 'utf8'))
const data = read('data/catalog')
const source = (id) => data.sources.find((item) => item.id === id)
const role = (name) => data.relationships.filter((item) => item.role === name)
const filing =
  'https://nsearchives.nseindia.com/corporate/IRBIT_15032024031851_IntimationIMFilingofLOFfinalsd.pdf#page='

// Ordered by March 2024 issuer summary. Maintenance periods describe a separate obligation.
const concessions = [
  ['aetl', 'agra-etawah', 'tundla gurau', 170, '1 September 2015', 2030],
  ['cgtl', 'gulabpura-chittorgarh', 'lambiya-kalan jojro', 179, '9 December 2016'],
  ['ihmtl', 'hapur-moradabad', 'brijghat joya', 187, '29 May 2018'],
  ['iwtl', 'goa-border-kundapur', 'belekeri holegadde shirur', 195, '25 March 2013', 2030],
  ['kgtl', 'kishangarh-gulabpura', 'bandanwara', 202, '22 February 2017'],
  ['ktl', 'kaithal-rajasthan', 'narwana badopatti chaudhariwas', 210, '23 June 2014'],
  ['sytl', 'solapur-yedeshi', 'tamalwadi yedashi', 218, '3 March 2014'],
  ['utl', 'udaipur-gujarat', 'khandi-obri', 227, '9 December 2016', 2030],
  ['yatl', 'yedeshi-aurangabad', 'pargaon padalshingi maliwadi', 235, '30 May 2014', 2030],
  ['pdtpl', 'palsit-dankuni', 'dankuni', 242, '14 June 2021', 2032],
  ['igepl', 'nehru-orr', 'patancheru medchal ghatkesar shamshabad', 249, '26 May 2023', 2033],
]

test('24 linked plazas inherit project rights, separately from the named toll systems manager', () => {
  const rights = role('collectionRight')
  const systems = role('tollSystems')
  assert.equal(source('cc-irb-system').url, filing + 160)
  assert.equal(source('cc-irb-system').status, 'company')
  assert.equal(data.organizations.find((o) => o.id === 'irb').name, 'IRB Infrastructure Developers Limited')
  for (const [spv, project, names, page, agreementDate, maintenance] of concessions) {
    const plazas = data.plazas.filter((p) => p.projectId === project)
    assert.deepEqual(plazas.map((p) => p.id).sort(), names.split(' ').sort())
    for (const records of [rights, systems])
      assert.equal(records.filter((r) => r.subject === project).length, 1, project)
    const right = rights.find((r) => r.subject === project)
    assert.equal(right.organizationId, spv, project)
    assert.ok(right.sources.includes('cc-' + spv), spv)
    assert.equal(source('cc-' + spv).url, filing + page)
    assert.equal(source('cc-' + spv).status, 'company')
    assert.ok(right.notes.includes(agreementDate), spv)
    assert.match(right.notes, /exclusive/i)
    assert.equal(right.to, undefined)
    if (spv === 'igepl') {
      assert.equal(right.period, 'Appointed date to transfer')
      assert.equal(right.from, '2023-08-12')
      assert.match(right.notes, /28 May.*26 March.*unresolved/)
      for (const id of ['cc-orr-sign', 'cc-orr-start', 'private-terms'])
        assert.ok(right.sources.includes(id), id)
    } else {
      assert.equal(right.period, 'Commercial operation date to transfer')
      assert.equal(right.from, undefined)
    }
    const system = systems.find((r) => r.subject === project)
    assert.equal(system.organizationId, 'irb')
    assert.equal(system.period, 'March 2024 disclosure')
    assert.equal(system.from, undefined)
    assert.equal(system.to, undefined)
    assert.ok(system.sources.includes('cc-irb-system'))
    const signed = { igepl: '2 August 2023', pdtpl: '19 May 2022' }[spv] ?? '3 February 2020'
    assert.ok(system.notes.includes(signed), spv)
    assert.ok(system.sources.includes(maintenance ? 'cc-trust-maintenance' : 'cc-fund-maintenance'), spv)
    assert.ok(
      system.notes.includes(maintenance ? 'up to FY ' + maintenance : 'through the concession term'),
      spv,
    )
    for (const { id } of plazas) {
      assert.ok(!rights.some((r) => r.subject === id), id)
      assert.ok(!systems.some((r) => r.subject === id), id)
      assert.ok(!role('boothVendor').some((r) => [id, project].includes(r.subject)), id)
    }
  }
})

test('Signed NHAI clauses distinguish optional tolling contractors from responsibility for deposits', () => {
  const prefix = 'https://nhai.gov.in/nhai/sites/default/files/project_agreement/'
  for (const [name, spv, file] of [
    ['kaithal', 'ktl', 'N0800403001HR.pdf#page=84'],
    ['hapur', 'ihmtl', 'N0402002001UP.pdf#page=85'],
  ]) {
    const r = role('collectionRight').find((r) => r.organizationId === spv)
    const id = 'cc-' + name + '-signed'
    assert.ok(r.sources.includes(id))
    assert.equal(source(id).status, 'contract')
    assert.equal(source(id).url, prefix + file)
    assert.match(r.notes, /27\.7.*escrow/)
  }
})

const agencyTerms = [
  ['joya', '2011-09-20', '2012-10-09', 'cc-mep-joya'],
  ['joya', '2012-10-10', '2013-02-09', 'cc-mep-joya'],
  ['brijghat', '2014-01-04', '2015-01-03', 'cc-mep-2014'],
  ['tundla', '2014-03-19', '2015-03-18', 'cc-mep-2014'],
  ['dankuni', '2014-03-19', '2015-03-19', 'cc-mep-2014'],
  ['gurau', '2015-07-22', undefined, 'cc-gurau-term'],
  ['brijghat', '2016-01-04', '2017-01-03', 'cc-mep-2016'],
  ['brijghat', '2017-01-17', '2018-01-16', 'cc-mep-2017'],
  ['ghatkesar', '2016-01-19', undefined, 'cc-hmda-eagle'],
  ['shamshabad', '2016-01-19', undefined, 'cc-hmda-eagle'],
  ['patancheru', '2016-01-19', undefined, 'cc-hmda-eagle'],
]

test('Historical agency periods retain extensions, the gap at Brijghat and the disputed Gurau end', () => {
  const agencies = role('collectionAgency')
  for (const [subject, from, to, evidence] of agencyTerms) {
    const matches = agencies.filter((r) => r.subject === subject && r.from === from)
    assert.equal(matches.length, 1, subject)
    const row = matches[0]
    assert.equal(row.organizationId, evidence === 'cc-hmda-eagle' ? 'eagle-infra' : 'mep-infra')
    assert.equal(row.to, to, subject)
    assert.ok(row.sources.includes(evidence), subject)
    assert.match(row.period, /Historical/)
    if (subject === 'gurau') assert.match(row.notes, /22 July 2016.*21 July.*31 July/)
  }
  assert.ok(!agencies.some((r) => r.subject === 'medchal' && r.organizationId === 'eagle-infra'))
  assert.ok(!agencies.some((r) => r.subject === 'khandi-obri' && r.organizationId === 'mep-infra'))
  assert.equal(source('cc-hmda-eagle').url, 'https://www.hmda.gov.in/maps/')
  assert.equal(
    source('cc-mep-2014').url,
    'https://www.sebi.gov.in/sebi_data/attachdocs/1412069092477.pdf#page=172',
  )
  assert.equal(
    source('cc-mep-joya').url,
    'https://www.sebi.gov.in/sebi_data/attachdocs/1412069092477.pdf#page=153',
  )
  const reports = 'https://www.mepinfra.com/pdf/financial-reports/'
  const quarterly = reports + 'quarterly-investor-update/'
  assert.equal(source('cc-mep-2016').url, quarterly + 'Q4-FY16-Results-Update-250516-Final.pdf#page=21')
  assert.equal(
    source('cc-mep-2017').url,
    reports + 'corporate-investor-presentation/MEP-Corporate-Presentation-SEP-17.pdf#page=13',
  )
  assert.equal(source('cc-gurau-start').url, quarterly + 'MEP-Infra-Investor-Presentation.pdf#page=10')
  assert.equal(source('cc-gurau-term').url, source('cc-mep-2016').url)
  assert.equal(
    source('cc-gurau-close').url,
    quarterly + 'MEP-Infrastructure-Developers-Earnings-Presentation-Q2FY17.pdf#page=4',
  )
})

// Whole historical MEP terms in INR million and one monthly Eagle term in INR lakh.
const remittances = [
  ['brijghat', 'cc-mep-2014', '294.30', '4 January 2014 – 3 January 2015'],
  ['tundla', 'cc-mep-2014', '450.00', '19 March 2014 – 18 March 2015'],
  ['dankuni', 'cc-mep-2014', '650.70', '19 March 2014 – 19 March 2015'],
  ['gurau', 'cc-gurau-term', '594.0', 'One-year award from 22 July 2015'],
  ['brijghat', 'cc-mep-2016', '518.4', '4 January 2016 – 3 January 2017'],
  ['brijghat', 'cc-mep-2017', '600.3', '17 January 2017 – 16 January 2018'],
  ['nehru-orr', 'cc-hmda-eagle', '823.07', 'Monthly · agreement from 19 January 2016'],
]

function inPaise(amount, rupeesPerUnit) {
  assert.match(amount, /^\d+(?:\.\d{1,9})?$/)
  const [integer, fraction = ''] = amount.split('.')
  const numerator = BigInt(integer + fraction) * BigInt(rupeesPerUnit) * 100n
  const divisor = 10n ** BigInt(fraction.length)
  assert.equal(numerator % divisor, 0n)
  return numerator / divisor
}

test('Each new monetary fact is one documented obligation, converted exactly to the paise', () => {
  const facts = data.facts.filter((row) => row.metric === 'contractRemittance')
  assert.equal(facts.length, remittances.length)
  for (const [subject, ref, printed, period] of remittances) {
    const selected = facts.filter((f) => f.subject === subject && f.sources.includes(ref))
    assert.equal(selected.length, 1, ref)
    const fact = selected[0]
    const monthly = ref === 'cc-hmda-eagle'
    assert.equal(inPaise(fact.amount, 10_000_000), inPaise(printed, monthly ? 100_000 : 1_000_000), ref)
    assert.equal(fact.period, period)
    assert.equal(fact.status, monthly ? 'contract' : 'company')
    assert.equal(source(ref).status, monthly ? 'official' : 'company')
    assert.match(fact.basis, monthly ? /Eagle Infra India Ltd to HGCL.*137 km/ : /MEP to NHAI.*term/)
    assert.ok(fact.notes.includes('₹' + printed + (monthly ? ' lakh' : ' million')))
    assert.match(fact.notes, /unconfirmed|unknown|no payment evidence/i)
  }
  assert.deepEqual(
    data.facts.filter((f) => f.metric !== 'contractRemittance'),
    [...read('research/core').facts, ...read('research/public').facts],
  )
})
