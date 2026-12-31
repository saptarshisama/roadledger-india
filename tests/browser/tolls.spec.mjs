import { test, expect } from '@playwright/test'

test('register finds NETC codes and historic agencies without promoting them to present contracts', async ({
  page,
}) => {
  await page.goto('/#/tolls')
  const evidence = page.getByLabel('Evidence type')
  await evidence.selectOption('agency')
  await expect(page.locator('.register-count')).toContainText('8 plazas')
  await evidence.selectOption('active')
  await expect(page.locator('.register-count')).toContainText('4 plazas')
  await evidence.selectOption('')
  await page.getByLabel('Search plaza register').fill('193001')
  await expect(page.locator('.register-count')).toContainText('1 plaza')
  await page.getByRole('link', { name: /Garh \(Brijghat\)/ }).click()
  const report = page.locator('.report')
  await expect(report).toContainText('NETC 193001')
  await expect(report).toContainText('Contractual right to collect')
  await expect(report).toContainText('Toll system operator')
  await expect(report).toContainText('Historical agency appointments')
  await expect(report).toContainText('₹60.03 cr')
  await expect(report).toContainText('not been verified')
  await expect(page.locator('.scenario')).toHaveCount(0)
  await page.getByLabel('Historical fee document').selectOption('sheet-nr-brij-2014-brijghat')
  await expect(page.locator('.historic-fee')).toContainText('₹145')
  await page.getByLabel('Historical fee document').selectOption('tis-31')
  await expect(page.locator('.historic-fee')).toContainText('₹55')
  await expect(page.locator('.historic-fee')).toContainText('Archived copy')
})
test('historical archive keeps missing fees and fractional rupees intact', async ({ page }) => {
  await page.goto('/#/tolls/archive')
  const box = page.getByLabel('Search historical fees')
  await box.fill('Bagodara')
  await page.getByLabel('Archive vehicle').selectOption('LCV')
  await expect(page.locator('a.archive-row').filter({ hasText: 'TIS 339' })).toContainText('₹37.50')
  await box.fill('Nivedita Setu')
  const row = page.locator('a.archive-row').filter({ hasText: 'TIS 278' })
  await expect(row).toContainText('Unavailable')
  await row.click()
  await expect(
    page.locator('.historic-fee .fee-row strong').getByText('Unavailable', { exact: true }),
  ).toHaveCount(7)
  await expect(page.locator('.historic-fee')).not.toContainText('₹0')
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(box).toHaveValue('Nivedita Setu')
  await box.fill('TIS 31')
  await expect(page.locator('a.archive-row')).toHaveCount(1)
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(page.getByLabel('Archive vehicle')).toHaveValue('Car/Jeep/Van')
})
test('full NETC label selects one site in the register and the atlas', async ({ page }) => {
  await page.goto('/#/tolls')
  await page.getByLabel('Search plaza register').fill('NETC 193001')
  await expect(page.locator('.register-row a.action').filter({ hasText: 'Garh (Brijghat)' })).toHaveCount(1)
  await expect(page.locator('.register-count')).toContainText('1 plaza')
  await page.goto('/#/explore')
  await page.getByRole('searchbox').fill('NETC 193001')
  await expect(page.locator('.result')).toHaveCount(1)
  await expect(page.locator('.result')).toContainText('Garh (Brijghat)')
})
test('long interchange names keep the rupee amount together on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 })
  await page.goto('/#/tolls/hyderabad')
  await page.getByLabel('Entry interchange').selectOption('5')
  await page.getByLabel('Exit interchange').selectOption('2')
  await page.getByRole('button', { name: /Heavy construction/ }).click()
  const answer = page.locator('.fare-answer b')
  await expect(answer).toContainText('₹360')
  await page.evaluate(() => document.fonts.ready)
  expect(await answer.evaluate((el) => el.getBoundingClientRect().height)).toBeLessThan(42)
  expect(await page.locator('main').evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
})
test('route lookup follows the selected HMDA page and excludes the diagonal', async ({ page }) => {
  await page.goto('/#/tolls/hyderabad')
  await expect(page.getByLabel('Entry interchange')).toHaveValue('3')
  await expect(page.getByLabel('Exit interchange')).toHaveValue('6')
  await expect(page.locator('.fare-answer')).toContainText('₹70')
  await page.getByLabel('Exit interchange').selectOption('16')
  await page.getByRole('button', { name: /Bus\/ 2 Axle truck/ }).click()
  // Authority codes 3 → 16. Intervening 1A and 4A mean the numeric codes aren't array positions.
  await expect(page.locator('.fare-answer')).toContainText('₹270')
  await expect(page.getByRole('link', { name: /HMDA p. 3/ })).toHaveAttribute('href', /#page=3$/)
  await page.getByRole('button', { name: 'Reverse journey' }).click()
  await expect(page.locator('.fare-answer')).toContainText('Shamshabad → Patancheru')
  await expect(page.getByLabel('Exit interchange').locator('option[value="16"]')).toHaveCount(0)
  await page.getByLabel('Entry interchange').selectOption('3')
  await expect(page.getByLabel('Exit interchange')).toHaveValue('16')
  await page.getByRole('link', { name: 'Ghatkesar', exact: true }).click()
  await expect(page.getByLabel('Entry interchange')).toHaveValue('9')
  await expect(page.locator('.report')).toContainText('Historical HGCL contract')
  await page.goto('/#/plaza/medchal')
  await expect(page.getByLabel('Entry interchange')).toHaveValue('6')
  await expect(page.locator('.report')).not.toContainText('Historical HGCL contract')
})
test('narrow fee evidence and contract pages fit without document overflow', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  for (const url of [
    'tolls',
    'tolls/archive',
    'tolls/hyderabad',
    'plaza/tundla',
    'plaza/ghatkesar',
    'plaza/tamalwadi',
  ]) {
    await page.goto('/#/' + url)
    await expect(page.locator('.report h1')).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    expect(await page.locator('main').evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0)
  }
  await expect(page.locator('.report')).toContainText('highway discrepancy')
})
