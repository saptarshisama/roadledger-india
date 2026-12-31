/** Exact, non-negative decimal operations. Work in scaled integers, round ratios half up. */
function units(value, precision=9) {
  if (typeof value !== 'string' || !/^\d+(\.\d+)?$/.test(value)) return null
  const [whole, fraction=''] = value.split('.')
  if(fraction.length>precision) return null
  return BigInt(whole + fraction.padEnd(precision, '0'))
}
function decimal(n, precision=2) {
  const digits=n.toString().padStart(precision+1, '0')
  return digits.slice(0,-precision)+'.'+digits.slice(-precision)
}
export function costPerKm(amount, length) {
  const a=units(amount), b=units(length)
  if(a===null || !b) return null
  return decimal((a*100n+b/2n)/b)
}
export function tripCost(amount, trips) {
  const price=units(amount,2)
  if(price===null||!Number.isSafeInteger(trips)||trips<1||trips>100) return null
  return decimal(price*BigInt(trips))
}
export function displayNumber(value) {
  if(units(value)===null) return 'Unavailable'
  const [whole, fraction] = value.split('.')
  return BigInt(whole).toLocaleString('en-IN') + (fraction ? '.'+fraction : '')
}
export function eligible(status) {
  return ['official','audited','contract','corroborated','derived','company'].includes(status)
}
export function firstCost(facts,id) {
  const rows=facts.filter(f=>f.subject===id)
  for(const key of ['projectCost','approvedCost','constructionCost','revisedCost']) {
    const matches=rows.filter(f=>f.metric===key)
    if(matches.length===1 && eligible(matches[0].status)) return matches[0]
  }
  return undefined
}

