import { test, expect } from '@playwright/test'

test('short phone map controls stay clear of the Results button', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 })
  await page.goto('/#/explore', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Map view', exact: true }).click()
  for (const name of ['Fit results', 'Share map view', 'Fit India', 'Zoom in', 'Zoom out']) {
    expect(
      await page.getByRole('button', { name, exact: true }).evaluate((el) => {
        const r = el.getBoundingClientRect(),
          hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
        return hit === el || el.contains(hit)
      }),
      name + ' must receive a tap',
    ).toBe(true)
  }
  await expect(page.getByRole('button', { name: /Results \(/ })).toBeVisible()
})

test('phone controls and input text stay usable at narrow widths', async ({ page }) => {
  for (const width of [320, 360, 390, 430]) {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('/#/explore', { waitUntil: 'networkidle' })
    await expect(page.locator('.result-head')).toContainText('32 projects')
    expect(
      await page.getByRole('searchbox').evaluate((el) => parseFloat(getComputedStyle(el).fontSize)),
    ).toBeGreaterThanOrEqual(16)
    for (const name of ['Navigation', 'Refresh published data']) {
      const box = await page.getByRole('button', { name, exact: true }).boundingBox()
      expect(box.width).toBeGreaterThanOrEqual(40)
      expect(box.height).toBeGreaterThanOrEqual(40)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await page.getByRole('button', { name: 'Navigation', exact: true }).click()
    await page.getByRole('link', { name: 'Follow the money', exact: true }).click()
    await expect(page.locator('.sankey')).toBeVisible()
    expect(await page.locator('main').evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
  }
})

test('short landscape map keeps every toolbar separate', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 })
  await page.goto('/#/explore', { waitUntil: 'networkidle' })
  const expand = await page.getByRole('button', { name: 'Expand map', exact: true }).boundingBox()
  for (const name of ['Fit results', 'Share map view', 'Fit India', 'Zoom in', 'Zoom out']) {
    const button = page.getByRole('button', { name, exact: true })
    const box = await button.boundingBox()
    const overlap =
      Math.min(expand.x + expand.width, box.x + box.width) - Math.max(expand.x, box.x) > 0 &&
      Math.min(expand.y + expand.height, box.y + box.height) - Math.max(expand.y, box.y) > 0
    expect(overlap, name + ' overlaps Expand map').toBe(false)
    expect(
      await button.evaluate((el) => {
        const r = el.getBoundingClientRect(),
          hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
        return hit === el || el.contains(hit)
      }),
    ).toBe(true)
  }
})
