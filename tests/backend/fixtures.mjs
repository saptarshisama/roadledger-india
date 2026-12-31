import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

// Deliberately fictional, isolated from the public catalog and all release builds.
export function fixture() {
  const evidence = { sources: ['test-source'] }
  return {
    asOf: '2025-02-01',
    sources: [{ id: 'test-source', title: 'Test document', publisher: 'Test fixture', url: 'https://example.com/source',
      retrieved: '2025-01-20', locator: 'Test table', period: 'Test period', method: 'Test only', status: 'unverified' }],
    projects: [{ ...evidence, id: 'test-project', name: 'Test route', highway: 'TEST', states: ['Test State'],
      category: 'Other', start: 'A', end: 'B', path: [[77, 20], [80, 23]], precision: 'approximate',
      scope: 'Test section', model: 'Test model', status: 'Test status', lengthKm: '123.400', obligations: 'Test' }],
    plazas: [{ ...evidence, id: 'test-plaza', name: 'Test plaza', projectId: 'test-project', state: 'Test State',
      point: [78, 21], precision: 'approximate', location: 'Test midpoint' }],
    organizations: [{ ...evidence, id: 'test-organization', name: 'Test agency', kind: 'Test' }],
    relationships: [{ ...evidence, subject: 'test-project', role: 'authority', organizationId: 'test-organization' }],
    facts: [{ ...evidence, subject: 'test-project', metric: 'projectCost', amount: '12.045000001', period: '2023',
      basis: 'Test cost', status: 'unverified' }],
    rates: [{ ...evidence, subject: 'test-plaza', vehicle: 'Car', amount: '39.99', from: '2024-06-01', status: 'unverified' }],
  }
}

export function workspace(t) {
  const path = mkdtempSync(join(tmpdir(), 'roadledger-test-'))
  t.after(() => rmSync(path, { force: true, recursive: true }))
  const distPath = join(path, 'dist')
  mkdirSync(distPath)
  writeFileSync(join(distPath, 'index.html'), '<!doctype html><title>Test edition</title>')
  return { distPath, dbPath: join(path, 'test.sqlite') }
}
