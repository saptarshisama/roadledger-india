# RoadLedger architecture

## Version 1.1 additions

[Migration 002](migrations/002_fares.sql) extends edition-scoped storage without changing migration 001. A directory code identifies a station. Schedules keep the source's own class labels and precision. Directional matrices use stop codes and source pages. Older payloads omit the two optional collections. The [API](docs/API.md) projects those omissions into empty lists when an older snapshot is pinned.

The [phase 2 merger](scripts/phase2.mjs) compares reviewed inputs with independent extractions. The [evidence tests](tests/audit/phase2-prices.test.mjs) verify each price and its meaning separately. The [reading list](docs/phase2/PLAZAS.md) is generated from the same catalogue by [a local script](scripts/plazas.mjs). Raw archive HTML and PDFs stay outside the viewer. Release verification includes an [upgrade and rollback rehearsal](docs/phase2/CTO.md) and a [test of the extracted service](tests/portable.mjs). A single-host, read-only application remains the deployment scope.

RoadLedger serves one reviewed collection of project, toll and organisation records at a time. Its atomic release unit is a complete edition of [the catalogue contract](docs/CONTRACT.ts). India-wide context outside that catalogue has its own scope and sources. It is never implicitly joined into package financials.

## Components and boundaries

```mermaid
flowchart LR
  Documents[Official and corporate disclosures] --> Review[Human extraction and review]
  Review --> JSON[data/catalog.json]
  JSON --> Checks[Shape, provenance, dates and financial checks]
  Migrations[Versioned SQL files] --> Writer[Transactional importer]
  Checks --> Writer
  Writer --> Store[(SQLite snapshots and relational tables)]
  Store --> Reader[Query-only Node connection]
  Reader --> HTTP[Same-origin API]
  Vite[Built local React assets] --> HTTP
  HTTP --> Browser[Browser and atlas]
  Browser -. User opens source .-> Documents
```

- **Editorial boundary.** A reviewer submits a full UTF-8 JSON file. An automated job may rerun a reviewed release. Newly scraped numbers must not automatically become evidence. The importer never follows a URL or executes embedded content. A JSON import alone cannot prove authenticity, licences, title, profitability or continued validity.
- **Storage boundary.** Only the loader writes. Each edition has its own indexed keys and immutable payload. All composite foreign keys include the edition ID. A source from another edition cannot fill a missing link. The [dictionary](DATA_DICTIONARY.md) explains the relational projections and units.
- **Request boundary.** A built-in Node HTTP server serves allowlisted files from the production build and a [read API](docs/API.md). It accepts GET and HEAD only. Static content is indexed once at startup. Route names never become filesystem paths or SQL identifiers. There is no session, upload endpoint, remote proxy or browser-side secret. Use a trusted build directory. Anyone reaching the service can read all editions.
- **Presentation boundary.** React and TypeScript consume the exact decimal strings and source IDs from one catalogue response. Reading a complete document in one request keeps the map, model comparisons, project-level details and filters consistent after refreshes. Map geometry is for discovery. Inspect precision and dates for every selected record. The built client and static context layers must be redeployed together.

## Import and migration protocol

From the repository root with Node 22.11 or a compatible newer release, run the following commands.

```sh
npm run ingest
npm run ingest
node --experimental-sqlite --test tests/backend/*.test.mjs
```

The first import of new content returns JSON with `created: true`. The replay returns the same `id` and `sha256` with `created: false`. Set `ROADLEDGER_DB` to a file path to isolate a staging database. A relative override resolves against the invoking process's working directory. The normal path is `var/roadledger.sqlite` in the repository. An optional first positional argument selects an alternative reviewed input, for example `npm run ingest -- ./incoming/edition.json`.

1. Parse and validate the entire input before opening a writer. Reject unsupported keys, unknown evidence links, duplicate IDs, ambiguous disclosures, invalid dates and positions, sub-paise values and out-of-range amounts. The first edition requires at least one project and one source. Data quality rules are in [server/validate.mjs](server/validate.mjs). Input must be reviewed and bounded. JSON object keys must be unique before parsing.
2. Canonicalise by recursively sorting object keys. Preserve array order, UTF-8 text, decimal strings and trailing precision. Hash those bytes with SHA-256. The digest identifies an exact release. It cannot certify the source.
3. Acquire SQLite `BEGIN IMMEDIATE` with a three-second busy timeout, enforce foreign keys, disable trusted schema execution and apply outstanding numbered migrations. An existing migration with a different filename or digest stops the transaction. CRLF and LF line endings compare equally. Append new migrations instead of modifying applied SQL.
4. If the release digest is already stored, return its identity without changing the active edition. Reject a new edition earlier than the most recently imported review cutoff. Same-day corrections with different content create new IDs. To reconstruct an archive in a blank database, import the releases oldest first.
5. Insert the complete document and the relational rows inside the same transaction. Verify foreign keys. Commit the new version only after all steps pass. A SQL failure rolls the transaction back. The API selects the highest committed ID, so readers see either the prior edition or the complete successor.

The writer has no update or delete workflow for published evidence. This is an application invariant. Administrators with database write access can alter files, so retain reviewed source control revisions and backups independently. To retire a faulty release, restore a known good database while stopped or issue a corrected edition with a new review cutoff. Replaying an old digest does not reverse an import.

## Backup and restore

Run `node --experimental-sqlite server/backup.mjs` against the maintenance database. An optional first argument selects a destination directory. The default is a `backups` directory beside the source file. The command writes an SQLite `VACUUM INTO` copy to a unique temporary path, checks integrity, foreign keys and every catalogue payload digest, synchronizes the completed file and atomically renames it within that directory. It requires a writable maintenance connection and free disk space for a complete standalone database. It does not modify source records. A JSON summary reports the copy's absolute path, edition count, latest ID and latest catalogue digest. The digest refers to the latest JSON payload, not the whole database file.

Preserve the exact approved backup and manifest separately from the serving host. To restore, copy the standalone file to a fresh path. Start a separate service on an unused loopback port with `ROADLEDGER_DB` set to that path. Verify health, history, the latest digest and an older catalogue where available. After verification, stop the prior service, point its database configuration at the restored path and restart. Keep the prior database for rollback. The isolated restore test is in [tests/backend/backup.test.mjs](tests/backend/backup.test.mjs).

## Runtime and operational tradeoffs

A query-only reader selects immutable metadata and verifies payload digests on cache fill. The process caches up to two parsed catalogues. A new committed ID becomes available on the next request. Open browser tabs must reload to see it. Rebuild and restart after changing UI files. Restart after replacing the database file itself. Never swap files underneath an open SQLite connection.

The runtime uses `node:sqlite` with the experimental flag for the installed Node 22.11 environment. A local probe found that this version ignored the `readOnly` constructor option. The service supplies it for newer versions and separately enables `PRAGMA query_only`, which this environment enforced. Tests check that a reader cannot update a table. Run deployments as an unprivileged user against a read-only database. See [container instructions](docs/Docker.md).

The service is sized for a small single-origin collection. Exact, substring and spatial list filters operate on the selected cached JSON edition. They scan the relevant rows, and geometry filters additionally scan line segments. The database also exposes normalized tables for independent SQL audits. For larger releases benchmark memory, event-loop latency, import lock duration and payload size. Move high-volume reads to indexed pagination and spatial indexes before distributing a nationwide road network. A multi-editor service should use a versioned publishing queue, access control and transactional PostgreSQL/PostGIS storage. Current design decisions are recorded in [DECISIONS.md](DECISIONS.md).

## Review gates

Run the backend and independent audit tests against isolated SQLite files. Compare a staging import to the prior release, checking changes in units, scope, reporting dates, duplicate subjects, dropped records and all competing claims. Confirm the build and a browser session can inspect a road, follow a related plaza and organisation, reach evidence and distinguish known values from unknowns. The health endpoint only verifies that a catalogue can be served. Check the root page and static assets separately.
