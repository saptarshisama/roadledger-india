import test from 'node:test'
import assert from 'node:assert/strict'
import { eligible, firstCost, costPerKm, tripCost, displayNumber, matchedPlan } from '../../src/finance.mjs'

test('An absent or unrecognised evidence classification cannot qualify a cost for comparison', () => {
  for (const status of [undefined, null, 'unknown', 'estimated', 'disputed', 'unverified']) {
    assert.equal(eligible(status), false, 'qualification for ' + status)
  }
  const example = { subject: 'test-project', amount: '3', status: 'official' }
  for (const metric of ['grossToll', 'debt', 'premium', 'grant', 'landCost', 'annuity', 'privateContribution']) {
    assert.equal(firstCost([{ ...example, metric }], example.subject), undefined, metric)
  }
  const budget = { ...example, metric: 'approvedCost' }
  const award = { ...example, metric: 'awardCost' }
  const other = { ...example, subject: 'another', metric: 'projectCost' }
  assert.equal(firstCost([other, budget], example.subject), budget)
  assert.equal(firstCost([award], example.subject), award)
  assert.equal(firstCost([award, budget], example.subject), budget)
  assert.equal(firstCost([budget, budget], example.subject), undefined)
})

test('A financing band needs one scope, reporting period and source for the entire reconciliation', () => {
  const shared = {
    subject: 'test-project', period: 'September 2020', sources: ['release'], status: 'company',
  }
  const amount = { ...shared, metric: 'projectCost', amount: '10', basis: 'At financial close' }
  const debt = { ...shared, metric: 'debt', amount: '3' }
  const sponsor = { ...shared, metric: 'equity', amount: '7' }
  assert.deepEqual(matchedPlan([amount, debt, sponsor]), { cost: amount, parts: [debt, sponsor] })
  for (const broken of [
    [amount, debt],
    [amount, debt, debt],
    [amount, debt, sponsor, amount],
    [amount, debt, sponsor, sponsor],
    [amount, debt, { ...sponsor, subject: 'different-road' }],
    [amount, debt, { ...sponsor, period: 'another month' }],
    [amount, debt, { ...sponsor, amount: '7.000000001' }],
    [amount, debt, { ...sponsor, status: 'disputed' }],
    [amount, debt, { ...sponsor, status: 'estimated' }],
    [{ ...amount, basis: 'at completion' }, debt, sponsor],
    [{ ...amount, metric: 'approvedCost' }, debt, sponsor],
    [{ ...amount, sources: ['release', 'filing'] }, debt, { ...sponsor, sources: ['filing'] }],
  ]) assert.equal(matchedPlan(broken), null)
})

test('Money calculations preserve source precision, distinct zeros and half-up rounding', () => {
  assert.equal(displayNumber('9007199.254740993'), '90,07,199.254740993')
  assert.equal(displayNumber('0.000000001'), '0.000000001')
  assert.equal(displayNumber('0'), '0')
  for (const value of [undefined, '', null, '1e2', '2,000', '-1', NaN]) {
    assert.equal(tripCost(value, 1), null)
    assert.equal(costPerKm(value, '2'), null)
    assert.equal(costPerKm('2', value), null)
  }
  assert.equal(tripCost('900719925474099.03', 100), '90071992547409903.00')
  assert.equal(tripCost('10.005', 2), null)
  assert.equal(costPerKm('2.009999999', '2'), '1.00')
  assert.equal(costPerKm('2.010000000', '2'), '1.01')
  assert.equal(costPerKm('3.015', '3'), '1.01')
  assert.equal(costPerKm('999.995', '1'), '1000.00')
  assert.equal(costPerKm('2', '0.00'), null)
  assert.equal(costPerKm('10.00', '0.25'), '40.00')
})
