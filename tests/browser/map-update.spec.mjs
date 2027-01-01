import { test, expect } from '@playwright/test'

test('refresh retains the atlas after a failed update check', async ({ page }) => {
  await page.goto('/#/explore')
  await expect(page.locator('.result-head')).toContainText('32 projects')
  await page.getByRole('button', { name: 'Refresh published data' }).click()
  await expect(page.getByRole('status')).toContainText('latest published data')
  await page.getByRole('button', { name: 'Dismiss refresh message' }).click()
  await page.route('**/api/snapshots', (route) => route.abort())
  await page.getByRole('button', { name: 'Refresh published data' }).click()
  await expect(page.getByRole('status')).toContainText('current data is still available')
  await expect(page.locator('.map-canvas')).toBeVisible()
})

test('live link check preserves the review qualification', async ({ page }) => {
  await page.route('**/api/source-health?*', (route) =>
    route.fulfill({
      json: { checkedAt: '2027-01-01T10:00:00Z', status: 'reachable', httpStatus: 200, cached: false },
    }),
  )
  await page.goto('/#/road/corridor-atal-setu')
  await page.locator('.report .cite').first().click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Check live source' }).first().click()
  await expect(dialog.getByRole('status').first()).toContainText('Publisher link responded')
  await expect(dialog).toContainText('New or revised figures require review')
})

test('clusters and fit results keep the map interactive', async ({ page }) => {
  await page.goto('/#/explore', { waitUntil: 'networkidle' })
  const graphic = page.locator('.map-canvas>g').first()
  const start = await graphic.getAttribute('transform')
  await page.locator('.toll-cluster').first().click()
  await expect(graphic).not.toHaveAttribute('transform', start)
  await page.getByRole('button', { name: 'Fit India', exact: true }).click()
  await expect(graphic).toHaveAttribute('transform', start)
  await page.getByRole('button', { name: 'Atal Setu', exact: true }).click()
  await expect(page.locator('.result')).toHaveCount(1)
  await page.getByRole('button', { name: 'Fit results', exact: true }).click()
  await page.locator('.road-point').click()
  await expect(page.locator('.pinned')).toContainText('Atal Setu')
})

test('shared links restore the map and reject invalid coordinates', async ({ page }) => {
  await page.goto('/#/explore')
  await page.getByRole('button', { name: 'Zoom in', exact: true }).click()
  await page.getByRole('button', { name: 'Share map view' }).click()
  const link = await page.getByLabel('Map link', { exact: true }).inputValue()
  expect(new URL(link).searchParams.get('map')).toMatch(/^[\d.,]+$/)
  const before = await page.locator('.map-canvas>g').first().getAttribute('transform')
  await page.goto(link)
  await expect(page.locator('.map-canvas')).toBeVisible()
  const after = await page.locator('.map-canvas>g').first().getAttribute('transform')
  const scale = (s) => Number(s.match(/scale\(([^)]+)/)[1])
  expect(scale(after)).toBeCloseTo(scale(before), 3)
  await page.goto('/?map=0,0,999#/explore')
  await expect(page.locator('.map-canvas')).toBeVisible()
  await expect(page.locator('.result-head')).toContainText('32 projects')
})
