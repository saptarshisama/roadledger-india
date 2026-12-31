# Architecture decisions

## 9. Separate historical schedules and concession functions

Approved in [the 1.1 review](docs/phase2/CTO.md). A historical schedule can cover a previous alignment, a financial year with unknown enforcement dates, or a pair of interchanges. Mixing these records with flat plaza tariffs would let old or route-dependent values appear to be payable today. Give them separate collections and database projections. Require qualifying evidence for official tariffs. Resolve every identity link by locality and section. The 2022 TIS archive, NETC directory, map references and HMDA codes use different identifiers.

Model contracts, toll systems, agencies and staffing with separate dated relationships. Keep each remittance at its disclosed scope. This preserves route-level obligations when users move between individual plazas. Recheck each new source family with a second extraction and manual review before release.

## 1. Local single origin, December 2026

Accepted at G1. A small static React/TypeScript application built by Vite talks to the same Node origin that serves the built assets. There are no third-party scripts, map requests, telemetry or accounts. The development server is a local convenience. No public launch is part of this work.

## 2. SQLite with immutable disclosure snapshots

Accepted at G1. The existing Node 22.11 installation supports SQLite with a flag. A single reviewer-approved JSON catalogue is the ingest boundary. Keep decimal strings and explicit units, validate links and retain snapshots. Use a query-only connection in the service, transactional writes in the separate loader. Revisit PostGIS for dense geometry, concurrent editorial teams or distributed reads. The first cohort does not need them.

## 3. Evidence before aggregation

Accepted at G1. The financial reviewer requires claim-specific scope, period and basis, separate cost measures, tariff windows, no summation of overlapping packages and no speculative allocations. Only calculate ratios across compatible observations. Route maps are for discovery. Position and financial verification are independent.

## 4. Small self-contained vector atlas

Accepted at G1. Local simplified geometry and accessible result lists remove the need for map API keys, tracking and a network connection. Fit SVG layers to the viewport and expose equivalent search and link navigation. No turn-by-turn routing or cadastral use.

## 5. Historical coordinates and parliamentary aggregates stay separate

Accepted at integration. Shared names, nearby points or overlapping reporting periods do not establish identity. The historical location index has a separate namespace and cannot supply a fee or a financial beneficiary to a reviewed project. The regional public series keeps its printed totals and provenance even where regional cells disagree by rounding. Static layers travel with the build. Archive the database and static release together. A database snapshot alone cannot reproduce a historical basemap.

## 6. Exact amounts and conditional financing diagrams

Accepted by financial and technical review. Keep original decimal strings, verify scale and store paise as SQLite integers. Use scaled BigInt arithmetic for ratios and fares. A proportional funding diagram needs one project, a common period and source, a single identified financial-close cost, one debt component and one sponsor component that reconcile to the paise. Otherwise display individual documents. Show borrowing separately from sponsor commitments, support awards and expenditure. Make payer uncertainty explicit. Contract award value is a separate measure, even when close to reported cost. See [the review decision](docs/CTO_REVIEW.md).

## 7. Human approval before import

Accepted at release. The loader verifies structure, edition identity, references, dates and precision. A reviewer has to establish that a source supports the stated meaning. The refresh command compares local inputs, flags age and expiry, backs up the existing database and replays approved data. A background scrape cannot promote content. The workflow provisions a disposable loopback container for its deployment test. No public target, credentials or publishing step is configured.

## 8. Local distribution

Accepted at release. The small viewer contains the client, notices, three built-in-only service modules, a checked SQLite backup and its catalogue digest. A user with Node can start it without a registry or compiler. Binding the launcher to loopback and clearing an inherited database override prevent accidental exposure or selection of an unrelated database. The source package contains the checked research and build instructions instead of machine-dependent binaries.

