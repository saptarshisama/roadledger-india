// No remote writes or scraping. Only version-controlled editions that match their inputs are accepted.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { backup } from '../server/backup.mjs'
import { ingest } from '../server/ingest.mjs'
import { defaultDbPath, root } from '../server/database.mjs'

const dbPath = defaultDbPath()
const catalog = JSON.parse(readFileSync(join(root, 'data/catalog.json'), 'utf8'))
const today = new Date().toISOString().slice(0, 10)
const expired = catalog.rates.filter((r) => r.to && r.to < today)
const stale = catalog.sources.filter((s) => Date.parse(today) - Date.parse(s.retrieved) > 90 * 86400000)
console.log(
  JSON.stringify({
    event: 'review',
    today,
    expiredTariffRows: expired.length,
    over90Days: stale.map((s) => s.id),
  }),
)
if (existsSync(dbPath)) console.log(JSON.stringify({ event: 'backup', ...backup(dbPath) }))
console.log(JSON.stringify({ event: 'ingest', ...ingest(catalog, dbPath) }))
