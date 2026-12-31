import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { readFileSync } from 'node:fs'
const catalog = JSON.parse(readFileSync('data/catalog.json', 'utf8'))
const failures = new WeakMap()
test.beforeEach(async ({ page }) => {
  const errors = []
  failures.set(page, errors)
  page.on('pageerror', (e) => errors.push(e.message))
})
test.afterEach(async ({ page }) => expect(failures.get(page)).toEqual([]))
const go = async (page, route = 'explore') => {
  await page.goto('/#/' + route)
  const [kind, id] = route.split('/')
  const expected =
    {
      analytics: 'Analytics',
      coverage: 'Data coverage',
      money: 'Follow the money',
      tolls: 'Toll register',
      models: 'How road contracts work',
      sources: 'Sources and methods',
    }[kind] ??
    [...catalog.projects, ...catalog.plazas, ...catalog.organizations].find((item) => item.id === id)?.name
  if (expected && kind !== 'explore') await expect(page.locator('.report h1')).toHaveText(expected)
  if (kind === 'analytics') await expect(page.locator('.rank-list .bar')).toHaveCount(24)
}
const button = (page, name) => page.getByRole('button', { name, exact: true })
const heading = (page, name) => page.getByRole('heading', { name, exact: true }).first()
const noOverflow = async (page) =>
  expect(await page.evaluate(() => document.querySelector('main').scrollWidth <= innerWidth + 1)).toBe(true)

test('search, model and state filter, empty recovery and keyboard sources', async ({ page }) => {
  await go(page)
  await expect(page.locator('.result')).toHaveCount(catalog.projects.length)
  await page.keyboard.press('/')
  await expect(page.getByRole('searchbox')).toBeFocused()
  await page.keyboard.type('nh48')
  await expect(page.locator('.result').first()).toContainText('Kishangarh')
  await page.getByLabel('Filter state').selectOption('Gujarat')
  await page.getByLabel('Filter funding model').selectOption('HAM')
  await expect(heading(page, 'No matches')).toBeVisible()
  await button(page, 'Clear search and filters').click()
  await button(page, 'Filters').click()
  await page.getByLabel('Available data').selectOption('tariffs')
  await page.getByRole('button', { name: /Apply filters/ }).click()
  await expect(page.locator('.result')).toHaveCount(7)
  await button(page, 'Reset').click()
  await page.locator('.result').first().click()
  await expect(heading(page, 'Kishangarh–Gulabpura')).toBeVisible()
  await expect(page.locator('.report')).toContainText('₹16.96 cr')
  const link = page.locator('.fact .cite').first()
  await link.click()
  await expect(page.getByRole('dialog')).toContainText('Extraction')
  await expect(page.getByRole('dialog').getByText('Open original document').first()).toHaveAttribute(
    'href',
    /^https:/,
  )
  await page.keyboard.press('Escape')
  await expect(link).toBeFocused()
  await button(page, 'Back').click()
  await expect(heading(page, 'Road explorer')).toBeVisible()
})
test('map controls, layers, archive and a deep link to a location', async ({ page }) => {
  await go(page)
  await expect(page.locator('.map-canvas')).toBeVisible()
  const graphic = page.locator('.map-canvas>g').first()
  const start = await graphic.getAttribute('transform')
  await button(page, 'Zoom in').click()
  await expect(graphic).not.toHaveAttribute('transform', start)
  await button(page, 'Fit India').click()
  await expect(graphic).toHaveAttribute('transform', start)
  await button(page, 'Layers').click()
  await page.getByLabel('Historical plaza locations').check()
  await expect(page.locator('.archive circle').first()).toBeAttached()
  await page.getByLabel('Toll plazas', { exact: true }).uncheck()
  await expect(page.locator('.toll-point')).toHaveCount(0)
  await button(page, 'Restore defaults').click()
  await button(page, 'Close layers').click()
  await button(page, 'Toll plazas').click()
  await button(page, 'Search historical locations').click()
  await page.getByRole('searchbox').fill('Kondhali')
  await page.locator('.result').first().click()
  await expect(page.locator('.report')).toContainText('Historical plaza location')
  await button(page, 'See on map').click()
  await expect(page.locator('.pinned')).toContainText('Kondhali')
})
test('financing sources, disputed payments, taxpayer view, corporate links', async ({ page }) => {
  await go(page, 'money')
  await expect(page.locator('.sankey')).toContainText('₹1,526 cr')
  await page.getByRole('button', { name: /Equity/ }).click()
  await expect(page.locator('.plan .fact')).toContainText('₹506 cr')
  await button(page, 'Toll receipts').click()
  await expect(page.locator('.fact.disputed')).toContainText('arbitration')
  await page.getByLabel('Receipt scope').selectOption('bandanwara')
  await expect(page.locator('.report')).toContainText('₹18.275653 cr')
  await expect(page.locator('.fact.disputed')).toHaveCount(0)
  await button(page, 'Taxpayer view').click()
  await expect(heading(page, 'What remains unknown?')).toBeVisible()
  await page
    .getByRole('link', { name: /Kishangarh Gulabpura Tollway/ })
    .first()
    .click()
  await expect(page.locator('.report')).toContainText('IRB InvIT Fund')
  await expect(page.locator('.report')).toContainText('IRB Infrastructure Trust')
})
test('public package retains different cost bases and parent search finds related roads', async ({
  page,
}) => {
  await go(page, 'road/pub-padra-vadodara')
  const fact = (label) => page.locator('.fact').filter({ hasText: label }).first()
  await expect(fact('Awarded contract cost')).toContainText('₹2,043.00 cr')
  await expect(fact('Ministry project cost')).toContainText('₹4,374.64 cr')
  await expect(fact('Actual expenditure')).toContainText('₹2,647.76 cr')
  await expect(fact('Project company cost')).toContainText('₹2,094.00 cr')
  await go(page, 'explore')
  await page.getByRole('searchbox').fill('IRB InvIT Fund')
  await expect(page.locator('.result.company').first()).toContainText('IRB InvIT Fund')
  await expect(page.locator('.map-canvas .road-point').first()).toBeAttached()
  await button(page, 'Roads').click()
  await expect(page.locator('.result.road').first()).toContainText('Kishangarh')
})
test('government borrowing remains separate from sponsor funds and unknown payers', async ({ page }) => {
  await go(page, 'money/pub-dhubri-phulbari')
  await button(page, 'Taxpayer view').click()
  await expect(page.locator('.borrowing')).toContainText('₹1,946 cr')
  await expect(page.locator('.borrowing')).toContainText('Ministry of Finance')
  await expect(page.locator('.sponsor-funds')).not.toContainText('₹1,946 cr')
  await expect(page.locator('.sponsor-funds')).toContainText('No separate sponsor contribution')
  await go(page, 'money/pub-padra-vadodara')
  await button(page, 'Taxpayer view').click()
  await expect(page.locator('.report')).toContainText('no breakdown by payer')
  await expect(page.locator('.report')).toContainText('Lok Sabha 3159')
})
test('late historical references, new focus and layer visibility', async ({ page }) => {
  let release
  const wait = new Promise((r) => {
    release = r
  })
  await page.route('**/locations.json', async (r) => {
    await wait
    await r.continue()
  })
  await go(page, 'explore/gis-2')
  await expect(page.locator('.map-canvas')).toBeVisible()
  release()
  await expect(page.locator('.pinned')).toContainText('Kondhali')
  await go(page, 'explore/bandanwara')
  await expect(page.locator('.pinned')).toContainText('Bandanwara')
  await button(page, 'Layers').click()
  await page.getByLabel('Toll plazas', { exact: true }).uncheck()
  await expect(page.locator('.pinned')).toHaveCount(0)
})
test('plaza scenarios use only eligible rates and respect date windows', async ({ page }) => {
  await go(page, 'plaza/varadharajapuram')
  await page.getByLabel('One-way trips').fill('3')
  await expect(page.locator('.report')).toContainText('₹60 × 3 = ₹180.00')
  await page.getByLabel('Tariff period').selectOption('2025-04-01')
  await page.getByLabel('Vehicle', { exact: true }).selectOption('LCV / Minibus')
  await expect(page.locator('.report')).toContainText('₹95 × 3 = ₹285.00')
  await go(page, 'plaza/bandanwara')
  await expect(page.locator('.tariffs .estimated')).toHaveCount(6)
  await expect(page.locator('.scenario')).toHaveCount(0)
  await go(page, 'plaza/dankuni')
  await expect(page.locator('.tariffs .disputed')).toHaveCount(12)
  await expect(page.locator('.scenario')).toHaveCount(0)
})
test('public series, scoped comparisons, coverage, guides and snapshot downloads', async ({ page }) => {
  await go(page, 'analytics')
  await expect(page.locator('.bars')).toContainText('₹70,278.18 cr')
  await page.getByLabel('Select region').selectOption('Goa')
  await expect(page.locator('.bars')).toContainText('₹0.00 cr')
  await button(page, 'Project comparisons').click()
  await page.getByLabel('Measure').selectOption('expiry')
  await expect(page.locator('.compare').first()).toBeVisible()
  await go(page, 'coverage')
  await page.getByLabel('Coverage by state').selectOption('Tamil Nadu')
  await expect(page.locator('.stats')).toContainText('Toll plazas4')
  await go(page, 'models')
  await page.getByLabel('First model').selectOption('InvIT')
  await expect(page.locator('.report')).toContainText('Infrastructure investment trust')
  await button(page, 'Download data').click()
  await expect(page.getByRole('link', { name: 'Download JSON' })).toHaveAttribute(
    'href',
    /^\/api\/catalog\?snapshot=\d+$/,
  )
})
test('phone navigation, map view and narrow pages', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await go(page)
  await button(page, 'Map view').click()
  await expect(page.locator('.map-canvas')).toBeVisible()
  await page.getByRole('button', { name: /Results \(/ }).click()
  await button(page, 'Navigation').click()
  await page.getByRole('link', { name: 'Follow the money' }).click()
  await expect(page.locator('.sankey')).toBeVisible()
  await noOverflow(page)
  for (const url of [
    'road/pub-padra-vadodara',
    'company/irb-fund',
    'plaza/dankuni',
    'analytics',
    'coverage',
    'models',
    'sources',
  ]) {
    await go(page, url)
    await expect(page.locator('.report h1')).toBeVisible()
    await noOverflow(page)
  }
})
test('API and map failure paths preserve recovery', async ({ page }) => {
  await page.route('**/api/catalog', (r) => r.fulfill({ status: 503, body: 'Unavailable' }))
  await go(page)
  await expect(page.getByText(/catalogue is unavailable/)).toBeVisible()
  await page.unroute('**/api/catalog')
  await page.route('**/atlas.json', (r) => r.abort())
  await button(page, 'Retry').click()
  await expect(page.getByText(/Map data unavailable/)).toBeVisible()
  await page.locator('.result').first().click()
  await expect(heading(page, 'Kishangarh–Gulabpura')).toBeVisible()
})
test('WCAG automated scan of the major views', async ({ page }) => {
  test.setTimeout(120000)
  const violations = []
  for (const route of [
    'explore',
    'money',
    'tolls',
    'tolls/archive',
    'tolls/hyderabad',
    'plaza/brijghat',
    'road/kishangarh-gulabpura',
    'plaza/varadharajapuram',
    'company/kgtl',
    'sources',
    'analytics',
    'models',
    'coverage',
  ]) {
    await go(page, route)
    await expect(page.locator(route === 'explore' ? '.map-canvas' : '.report h1')).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    const report = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    violations.push(
      ...report.violations.map((v) => ({
        route,
        id: v.id,
        nodes: v.nodes.slice(0, 3).map((n) => [n.target, n.failureSummary]),
      })),
    )
  }
  expect(violations).toEqual([])
})
