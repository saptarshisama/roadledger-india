// Validate a trusted, extracted release of this project. Run at the source root.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { once } from 'node:events'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from '@playwright/test'
import { digest, openDatabase } from '../server/database.mjs'

assert.ok(process.argv[2], 'Supply the extracted RoadLedger viewer directory')
const root = resolve(process.argv[2])
const dbPath = join(root, 'var', 'roadledger.sqlite')
const file = (path) => readFileSync(join(root, path))
const current = JSON.parse(readFileSync('data/catalog.json', 'utf8'))
const expected = file('catalog.sha256').toString('ascii').trim()
const same = (src, dst = src) => assert.equal(digest(file(dst)), digest(readFileSync(src)), src)
for (const script of ['index', 'database', 'api', 'source-health']) same('server/' + script + '.mjs')
same('docs/PORTABLE.md', 'README.md')
same('docs/phase2/PLAZAS.md', 'PLAZAS.md')
// Git exports the batch launcher with CRLF even when its working copy has LF.
// Compare every command. Other files must match byte for byte.
assert.equal(
  file('Start RoadLedger.cmd').toString('utf8').replaceAll('\r\n', '\n'),
  readFileSync('docs/Start RoadLedger.cmd', 'utf8').replaceAll('\r\n', '\n'),
  'Start RoadLedger.cmd',
)
const assets = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => join(f.parentPath, f.name))
for (const asset of assets) same(asset)
const db = openDatabase(dbPath)
const editions = db.prepare('select id,sha256,payload from snapshots order by id').all()
try {
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok')
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), [])
  assert.equal(editions.at(-1).sha256, expected)
  assert.deepEqual(JSON.parse(editions.at(-1).payload), current)
  for (const e of editions) assert.equal(digest(e.payload), e.sha256)
} finally {
  db.close()
}

const { createApp } = await import(pathToFileURL(join(root, 'server', 'index.mjs')).href)
const app = createApp({ dbPath })
let browser
try {
  app.listen(0, '127.0.0.1')
  await once(app, 'listening')
  const base = 'http://127.0.0.1:' + app.address().port
  const read = async (path) => {
    const r = await fetch(base + path)
    assert.equal(r.status, 200, path)
    return Buffer.from(await r.arrayBuffer())
  }
  assert.equal(digest(await read('/api/catalog')), expected)
  for (const e of editions) {
    assert.equal(digest(await read('/api/catalog?snapshot=' + e.id)), e.sha256)
    const prior = JSON.parse(e.payload)
    for (const key of ['plazas', 'schedules', 'matrices', 'facts', 'rates', 'relationships']) {
      assert.deepEqual(JSON.parse(await read('/api/' + key + '?snapshot=' + e.id)), prior[key] ?? [])
    }
  }
  console.log(
    'Packaged service, editions and digests',
    editions.map((e) => [e.id, e.sha256]),
    'assets',
    assets.length,
  )
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const links = [
    ...file('PLAZAS.md')
      .toString('utf8')
      .matchAll(/\(http:\/\/127\.0\.0\.1:4173\/(#\/[^)]+)\)/g),
  ].map((r) => r[1])
  assert.equal(new Set(links).size, 45)
  for (const link of links) {
    const [, section, id] = link.split('/')
    await page.goto(base + '/' + link)
    if (section === 'plaza') {
      const plaza = current.plazas.find((p) => p.id === id)
      await page.getByRole('heading', { name: plaza.name, exact: true, level: 1 }).waitFor({ timeout: 5000 })
      await page.getByText('Contractual right to collect', { exact: true }).first().waitFor({ timeout: 5000 })
    } else if (id) {
      const schedule = current.schedules.find((s) => s.id === id)
      await page
        .locator('.historic-fee')
        .filter({ hasText: 'TIS ' + id.slice(4) })
        .waitFor({ timeout: 5000 })
      assert.ok((await page.locator('.fee-caption').textContent()).includes(schedule.name))
    } else await page.locator('.register-count').waitFor({ timeout: 5000 })
  }
  assert.deepEqual(errors, [])
  console.log('Checked', links.length, 'local reading-list links in the packaged viewer')
} finally {
  await browser?.close()
  app.close()
}
