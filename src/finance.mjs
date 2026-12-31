/** Exact, non-negative decimal operations. Work in scaled integers, round ratios half up. */
function units(value, precision = 9) {
  if (typeof value !== 'string' || !/^\d+(\.\d+)?$/.test(value)) return null
  const [whole, fraction = ''] = value.split('.')
  if (fraction.length > precision) return null
  return BigInt(whole + fraction.padEnd(precision, '0'))
}
function decimal(n, precision = 2) {
  const digits = n.toString().padStart(precision + 1, '0')
  return digits.slice(0, -precision) + '.' + digits.slice(-precision)
}
export function costPerKm(amount, length) {
  const a = units(amount),
    b = units(length)
  if (a === null || !b) return null
  return decimal((a * 100n + b / 2n) / b)
}
export function tripCost(amount, trips) {
  const price = units(amount, 2)
  if (price === null || !Number.isSafeInteger(trips) || trips < 1 || trips > 100) return null
  return decimal(price * BigInt(trips))
}
export function displayNumber(value) {
  if (units(value) === null) return 'Unavailable'
  const [whole, fraction] = value.split('.')
  return BigInt(whole).toLocaleString('en-IN') + (fraction ? '.' + fraction : '')
}
export function eligible(status) {
  return ['official', 'audited', 'contract', 'corroborated', 'derived', 'company'].includes(status)
}
export function firstCost(facts, id) {
  const rows = facts.filter((f) => f.subject === id)
  for (const key of ['projectCost', 'approvedCost', 'constructionCost', 'revisedCost', 'awardCost']) {
    const matches = rows.filter((f) => f.metric === key)
    if (matches.length === 1 && eligible(matches[0].status)) return matches[0]
  }
  return undefined
}

// Plot proportional flows only for non-overlapping sources at the same financial close.
export function matchedPlan(facts) {
  const rows = facts.filter((f) => eligible(f.status))
  const costs = rows.filter((f) => f.metric === 'projectCost' && /at financial close/i.test(f.basis))
  if (costs.length !== 1 || !units(costs[0].amount)) return null
  const cost = costs[0]
  const parts = rows.filter(
    (f) => ['debt', 'equity', 'privateContribution'].includes(f.metric) && f.period === cost.period,
  )
  if (parts.length !== 2 || parts.filter((f) => f.metric === 'debt').length !== 1) return null
  if (!parts.every((f) => f.subject === cost.subject && units(f.amount) !== null)) return null
  if (!cost.sources.some((id) => parts.every((f) => f.sources.includes(id)))) return null
  if (units(parts[0].amount) + units(parts[1].amount) !== units(cost.amount)) return null
  return { parts, cost }
}
