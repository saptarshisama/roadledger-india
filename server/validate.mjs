import { isIP } from 'node:net'

const statuses = ['official', 'audited', 'contract', 'corroborated', 'derived', 'estimated', 'unverified', 'disputed', 'company']
const roles = ['authority', 'owner', 'operator', 'collector', 'concessionaire', 'contractor', 'maintenance', 'parent', 'lender', 'beneficiary', 'investor', 'trust']
const metrics = [
  'projectCost', 'approvedCost', 'awardCost', 'revisedCost', 'actualExpenditure', 'constructionCost', 'landCost',
  'publicContribution', 'privateContribution', 'grant', 'debt', 'equity', 'grossToll', 'annuity',
  'maintenance', 'premium', 'revenueShare', 'tollRevenue', 'concessionFee',
]
const categories = ['National highway', 'Expressway', 'State highway', 'Other']
const precisions = ['verified', 'approximate']
const arrays = ['projects', 'plazas', 'organizations', 'relationships', 'facts', 'rates', 'sources']

function check(valid, message) {
  if (!valid) throw new Error(message)
}

function objectShape(row, label, required, optional = [], nonText = []) {
  check(row && typeof row === 'object' && !Array.isArray(row), label + ' must be an object')
  for (const key of required) check(Object.hasOwn(row, key), label + '.' + key + ' missing')
  for (const [key, value] of Object.entries(row)) {
    check(required.includes(key) || optional.includes(key), label + '.' + key + ' is not in the catalog contract')
    if (!nonText.includes(key)) checkText(value, label + '.' + key)
  }
}

function checkText(value, label) {
  check(typeof value === 'string' && value.trim() === value && value.length > 0 && value.length <= 16000
    && !/[\u0000-\u0008\u000b-\u001f\u007f]/u.test(value), label + ' must be nonempty, trimmed text')
}

function choice(value, options, label) {
  check(options.includes(value), label + ' must be one of ' + options.join(', '))
}

function verifyStatus(row, label) {
  choice(row.status, statuses, label + '.status')
  check(row.status !== 'disputed' || row.notes, label + ' must explain the dispute in notes')
}

function isoDate(value, label) {
  const date = new Date(value + 'T00:00:00Z')
  check(/^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(date.getTime())
    && date.toISOString().slice(0, 10) === value, label + ' must be a valid YYYY-MM-DD date')
}

function dateRange(start, end, label) {
  if (start !== undefined) isoDate(start, label + ' start')
  if (end !== undefined) isoDate(end, label + ' end')
  check(!start || !end || start <= end, label + ' ends before it starts')
}

function webUrl(value, label) {
  let url
  try { url = new URL(value) } catch { /* Reject below. */ }
  check(url && /^https?:\/\//i.test(value) && !/[\s\\]/u.test(value)
    && !url.username && !url.password && !url.port && !isIP(url.hostname)
    && /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(url.hostname)
    && !/\.(?:localhost|local|internal|test|invalid)$/i.test(url.hostname),
  label + ' requires a public HTTP(S) URL without credentials')
}

function stringList(list, label) {
  check(Array.isArray(list) && list.length > 0, label + ' must be a nonempty array')
  list.forEach((item, i) => checkText(item, label + '[' + i + ']'))
  check(new Set(list).size === list.length, label + ' has a repeated value')
}

function point(pair, label) {
  // Generous India-region bounds catch common longitude/latitude swaps.
  check(Array.isArray(pair) && pair.length === 2 && pair.every(Number.isFinite)
    && pair[0] >= 67 && pair[0] <= 99 && pair[1] >= 6 && pair[1] <= 38,
  label + ' must be [longitude, latitude] in the India region')
}

const decimal = /^(?:0|[1-9]\d*)(?:\.\d+)?$/

export function paise(amount, unit, label = 'amount') {
  const scale = { crore: 9, rupee: 2 }[unit]
  check(Number.isInteger(scale), label + ' requires a valid monetary unit')
  check(typeof amount === 'string' && decimal.test(amount) && amount.length <= 30,
    label + ' must be a non-negative decimal string')
  const [whole, fraction = ''] = amount.split('.')
  check(fraction.length <= scale, label + ' cannot represent fractions of a paise')
  const value = BigInt(whole + fraction.padEnd(scale, '0'))
  check(value <= 9223372036854775807n, label + ' exceeds signed 64-bit paise')
  return value
}

function normalized(text) {
  return text.normalize('NFKC').toLowerCase().replace(/\s+/gu, ' ')
}

function claimKey(...fields) {
  return JSON.stringify(fields.map(value => typeof value === 'string' ? normalized(value) : value))
}

function checkClaim(map, key, value, row, label) {
  const previous = map.get(key)
  if (!previous) {
    map.set(key, { values: new Set([value]), row })
    return
  }
  check(!previous.values.has(value), label + ' duplicates a disclosure. Combine its sources.')
  check([previous.row, row].every(entry => entry.status === 'disputed' && entry.notes),
    label + ' conflicts with another disclosure. Mark each disputed and explain in notes.')
  previous.values.add(value)
}

export function validate(catalog) {
  objectShape(catalog, 'catalog', ['asOf', ...arrays], [], arrays)
  isoDate(catalog.asOf, 'asOf')
  for (const key of arrays) check(Array.isArray(catalog[key]), key + ' must be an array')
  check(catalog.projects.length && catalog.sources.length, 'At least one project and one source are required')
  const ids = new Set()
  const sourceIds = new Set()
  const auditedSources = new Set()
  const entities = new Set()
  const byProject = new Map()
  const plazas = new Set()
  const organizations = new Set()
  const uniqueness = new Set()
  const claims = new Map()

  function unique(key, label) {
    check(!uniqueness.has(key), label + ' is duplicated')
    uniqueness.add(key)
  }

  function register(id, label) {
    check(id.length <= 128 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id), label + '.id must be a lowercase slug')
    check(!ids.has(id), label + '.id duplicates ' + id)
    ids.add(id)
  }

  function evidence(row, label, required, optional = [], structured = []) {
    objectShape(row, label, [...required, 'sources'], [...optional, 'notes'], [...structured, 'sources'])
    stringList(row.sources, label + '.sources')
    for (const id of row.sources) check(sourceIds.has(id), label + ' has unknown source ' + id)
    if (label.startsWith('facts[') || label.startsWith('rates[')) {
      check(row.status !== 'audited' || row.sources.some(id => auditedSources.has(id)),
        label + ' requires audited source evidence')
      check(row.status !== 'derived' || row.notes, label + ' requires a derivation in notes')
    }
    if (required.includes('id')) {
      register(row.id, label)
      entities.add(row.id)
    }
    if (required.includes('subject')) check(entities.has(row.subject), label + ' has unknown subject ' + row.subject)
  }

  catalog.sources.forEach((row, i) => {
    const label = 'sources[' + i + ']'
    objectShape(row, label, ['id', 'title', 'publisher', 'url', 'retrieved', 'locator', 'period', 'method', 'status'], ['published', 'notes'])
    register(row.id, label)
    sourceIds.add(row.id)
    if (row.status === 'audited') auditedSources.add(row.id)
    webUrl(row.url, label + '.url')
    dateRange(row.published, row.retrieved, label + ' publication/retrieval')
    check(row.retrieved <= catalog.asOf, label + ' was retrieved after the review cutoff')
    verifyStatus(row, label)
  })

  catalog.projects.forEach((row, i) => {
    const label = 'projects[' + i + ']'
    evidence(row, label,
      ['id', 'name', 'highway', 'states', 'category', 'start', 'end', 'path', 'precision', 'scope', 'model', 'status'],
      ['lengthKm', 'started', 'opened', 'concessionStart', 'concessionEnd', 'duration', 'obligations', 'revenueShare'],
      ['states', 'path'])
    unique(claimKey('project', row.name, row.highway, row.scope, row.start, row.end), label)
    choice(row.category, categories, label + '.category')
    choice(row.precision, precisions, label + '.precision')
    dateRange(row.started, row.opened, label + ' construction')
    dateRange(row.concessionStart, row.concessionEnd, label + ' concession')
    if (row.lengthKm !== undefined) {
      check(decimal.test(row.lengthKm) && Number.isFinite(Number(row.lengthKm)) && Number(row.lengthKm) > 0,
        label + '.lengthKm must be a positive decimal string')
    }
    stringList(row.states, label + '.states')
    check(Array.isArray(row.path) && row.path.length >= 2, label + '.path requires at least two coordinates')
    row.path.forEach(pair => point(pair, label + '.path'))
    check(row.path.some(([x, y]) => x !== row.path[0][0] || y !== row.path[0][1]), label + '.path has no extent')
    byProject.set(row.id, row)
  })

  catalog.plazas.forEach((row, i) => {
    const label = 'plazas[' + i + ']'
    evidence(row, label, ['id', 'name', 'projectId', 'state', 'point', 'precision', 'location'], ['traffic', 'revenueShare'], ['point'])
    check(byProject.has(row.projectId), label + ' has unknown project ' + row.projectId)
    check(byProject.get(row.projectId).states.includes(row.state), label + '.state is absent from project.states')
    unique(claimKey('plaza', row.projectId, row.name, row.location), label)
    choice(row.precision, precisions, label + '.precision')
    point(row.point, label + '.point')
    plazas.add(row.id)
  })

  catalog.organizations.forEach((row, i) => {
    const label = 'organizations[' + i + ']'
    evidence(row, label, ['id', 'name', 'kind'])
    unique(claimKey('organization', row.name), label)
    organizations.add(row.id)
  })

  catalog.relationships.forEach((row, i) => {
    const label = 'relationships[' + i + ']'
    evidence(row, label, ['subject', 'role', 'organizationId'], ['from', 'to', 'period'])
    choice(row.role, roles, label + '.role')
    check(organizations.has(row.organizationId), label + ' has unknown organization ' + row.organizationId)
    check(row.subject !== row.organizationId, label + ' cannot be self-referential')
    dateRange(row.from, row.to, label)
    unique(claimKey('relationship', row.subject, row.role, row.organizationId, row.from, row.to, row.period), label)
  })

  catalog.facts.forEach((row, i) => {
    const label = 'facts[' + i + ']'
    evidence(row, label, ['subject', 'metric', 'amount', 'period', 'basis', 'status'])
    choice(row.metric, metrics, label + '.metric')
    verifyStatus(row, label)
    const key = claimKey('fact', row.subject, row.metric, row.period, row.basis)
    checkClaim(claims, key, paise(row.amount, 'crore', label + '.amount').toString(), row, label)
  })

  const datedRates = new Map()
  catalog.rates.forEach((row, i) => {
    const label = 'rates[' + i + ']'
    evidence(row, label, ['subject', 'vehicle', 'amount', 'from', 'status'], ['to'])
    check(plazas.has(row.subject), label + ' must reference a plaza')
    verifyStatus(row, label)
    dateRange(row.from, row.to, label)
    const key = claimKey('rate', row.subject, row.vehicle, row.from)
    const amount = paise(row.amount, 'rupee', label + '.amount').toString()
    checkClaim(claims, key, claimKey(amount, row.to), row, label)
    const group = claimKey(row.subject, row.vehicle)
    if (!datedRates.has(group)) datedRates.set(group, [])
    datedRates.get(group).push(row)
  })

  for (const rates of datedRates.values()) {
    let latestEnd = ''
    let undisputedEnd = ''
    for (const row of rates.sort((a, b) => a.from.localeCompare(b.from))) {
      // An absent end date does not assert continuing validity. Always check
      // the start against prior disclosed, inclusive end dates.
      const disputed = row.status === 'disputed'
      check(row.from > (disputed ? undisputedEnd : latestEnd),
        'Overlapping tariff windows at ' + row.subject + ' for ' + row.vehicle + '. Check classes or explain both disputes.')
      if (row.to && row.to > latestEnd) latestEnd = row.to
      if (!disputed && row.to && row.to > undisputedEnd) undisputedEnd = row.to
    }
  }
}
