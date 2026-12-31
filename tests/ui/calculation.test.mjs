import test from 'node:test'
import assert from 'node:assert/strict'
import { firstCost, tripCost, costPerKm, displayNumber } from '../../src/finance.mjs'
import { project, unproject } from '../../src/projection.mjs'
test('ratios and fares retain decimal accuracy', () => {
  assert.equal(costPerKm('1526', '90'), '16.96')
  assert.equal(costPerKm('1.005', '1'), '1.01')
  assert.equal(costPerKm('0', '10'), '0.00')
  assert.equal(costPerKm('4', '0'), null)
  assert.equal(costPerKm(undefined, '4'), null)
  assert.equal(tripCost('12.03', 11), '132.33')
  assert.equal(tripCost('0', 1), '0.00')
  for (const n of [0, -1, 1.5, 101, Infinity]) assert.equal(tripCost('120', n), null)
  assert.equal(displayNumber('123456789.37'), '12,34,56,789.37')
  assert.equal(displayNumber(null), 'Unavailable')
})
test('no disputed or duplicate project cost selected', () => {
  const f = { subject: 'road', metric: 'projectCost', amount: '50', status: 'official' }
  assert.equal(firstCost([f, f], 'road'), undefined)
  assert.equal(firstCost([{ ...f, status: 'disputed' }], 'road'), undefined)
  assert.equal(firstCost([f], 'road'), f)
})
test('projection round trip remains at source point', () => {
  for (const p of [
    [75, 14],
    [94, 29],
    [77.493, 28.585],
  ])
    unproject(project(p)).forEach((n, i) => assert.ok(Math.abs(p[i] - n) < 1e-8))
})
