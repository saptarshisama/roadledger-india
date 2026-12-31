// Optional same-environment regression. Run against dist and var, or an extracted portable viewer.
import { chromium } from '@playwright/test'
import { PNG } from 'pngjs'
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { once } from 'node:events'
import { createApp } from '../server/index.mjs'

const viewer = resolve(process.argv[2] || '.')
const frames = [
  ['atlas', 'explore', 1440, 900],
  ['phone', 'explore', 390, 844],
  ['finance', 'money/kishangarh-gulabpura', 1366, 850],
  ['register', 'tolls', 1366, 820],
  ['hyderabad', 'tolls/hyderabad', 1366, 880],
]
const server = createApp({
  dbPath: join(viewer, 'var', 'roadledger.sqlite'),
  distPath: join(viewer, 'dist'),
})
let browser
try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + server.address().port
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage({ deviceScaleFactor: 1 })
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  console.log('Chrome', browser.version(), process.platform)
  // Prime Chrome's local font cache before capturing native select controls.
  // An initial fallback face can survive document.fonts.ready in a mounted select.
  await page.goto(base, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  for (const [name, route, width, height] of frames) {
    await page.setViewportSize({ width, height })
    if (name === 'atlas') await page.reload({ waitUntil: 'networkidle' })
    await page.goto(base + '/#/' + route, { waitUntil: 'networkidle' })
    await page.locator(route === 'explore' ? '.map-canvas' : '.report h1').waitFor()
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    const screenshot = await page.screenshot({ animations: 'disabled' })
    const actual = PNG.sync.read(screenshot)
    const reference = PNG.sync.read(readFileSync('docs/previews/' + name + '.png'))
    assert.equal(actual.width, reference.width)
    assert.equal(actual.height, reference.height)
    // The same Chrome build can round individual terrain samples one level differently on resize.
    let changed = 0, rounding = 0
    for (let i = 0; i < actual.data.length; i += 4) {
      if (actual.data.readUInt32LE(i) === reference.data.readUInt32LE(i)) continue
      if (actual.data.subarray(i, i + 4).some((v, j) => Math.abs(v - reference.data[i + j]) > 1)) changed++
      else rounding++
    }
    console.log(name, changed, 'changed pixels out of', width * height, 'plus one-level changes', rounding)
    if (changed || rounding > 0.0001 * width * height) {
      mkdirSync('.tmp/visual', { recursive: true })
      writeFileSync('.tmp/visual/' + name + '.png', screenshot)
      process.exitCode = 1
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  server.close()
}
