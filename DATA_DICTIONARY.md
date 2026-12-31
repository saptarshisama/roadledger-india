# Data dictionary

[docs/CONTRACT.ts](docs/CONTRACT.ts) defines the editorial JSON and HTTP field names. [migrations/001_catalog.sql](migrations/001_catalog.sql) defines the SQLite projection. The reviewed JSON is a whole edition. The database keeps the canonical JSON and relational tables together so clients can retrieve the original values without flattening scope, dates or conflicting disclosures.

## Shared conventions

- **Identity.** Project, plaza, organisation and source IDs are lowercase kebab-case slugs, unique across those types within an edition. Preserve a slug when the subject is unchanged. Use a new slug for a genuinely different package, plaza or legal entity. Do not equate companies by similar trading names. The loader catches normalized duplicate organisation names. Review name changes, group ownership and aliases manually.
- **Missing evidence.** Omit optional keys. Use an empty array for an unpopulated collection. A required value cannot be null, blank or padded with whitespace. SQL optional fields use NULL. The application cannot infer a measured zero, a current appointment or a free passage from an absence.
- **Dates.** Calendar dates use `YYYY-MM-DD`. A fully specified publication date cannot exceed retrieval. Retrieval cannot exceed the edition's `asOf` review cutoff. Do not infer a precise date from a month, fiscal year or contract duration. Keep partial dates in the appropriate period or note. A missing end date cannot establish continuing validity.
- **Location.** Positions are `[longitude, latitude]` pairs in decimal degrees. A project needs at least two distinct vertices. The importer checks a broad India-region box of 67–99° E and 6–38° N, plus a plaza's declared state against its project. It does not test legal boundaries, survey accuracy or the correct chainage. `verified` and `approximate` describe geography only.
- **Evidence.** Every project, plaza, organisation, role, financial fact and rate has at least one `sources` ID. `notes` preserve uncertainty, exceptions and scope. An entity's sources substantiate that record only. Inspect each amount and role's own sources.
- **Money.** Nonnegative decimal strings, no commas, exponents or currency symbols. Financial facts use nominal INR crore, up to nine fractional digits. One crore equals 1,000,000,000 paise. One-way rates use INR, up to two fractional digits. Both store a lossless text value and a signed-64-bit nonnegative integer paise projection, computed without binary floating point. Query large SQLite amounts as text or BigInt. Never sum values across overlapping bases.

## Catalogue records

| JSON collection | Definition and fields | SQLite projection |
| --- | --- | --- |
| Top level | `asOf`, seven base arrays and two optional historical fare collections introduced in 1.1. Every edition is a complete replacement for the active view | `snapshots` contains ID, review date, import timestamp, SHA-256 and canonical payload |
| `sources` | Original URL, title, publisher, optional exact publication date, retrieval, locator, period, extraction method, verification status and caveats | `sources` |
| `projects` | Named section or package, its highway label, category, states, endpoints, geographic path and precision, scope, model, status, optional route length in km, construction milestones, concession dates, duration, obligations and revenue terms | `entities`, `roads`, `projects`, `project_states`, `project_vertices`, `contract_terms` |
| `plazas` | Name, `projectId`, state, position and precision, reported location, optional traffic and revenue terms. Traffic remains source-qualified text | `entities`, `plazas` |
| `organizations` | Name and reported kind, including authorities, project vehicles, contractors, lenders or investors | `entities`, `organizations` |
| `relationships` | `subject` has a named `role` filled by `organizationId`, with optional `from`, `to` or descriptive `period` | `relationships` |
| `facts` | `subject`, `metric`, decimal `amount`, reporting `period`, precise `basis` and verification `status` | `facts`, projected views `funding_events` and `revenue_records` |
| `rates` | Plaza `subject`, vehicle class, one-way decimal `amount`, start, optional inclusive end and verification `status` | `rates` |
| `plazas[].directory` | NETC code string with official name, district, printed highway, locator, source and any discrepancy | `netc_stations` |
| `schedules` | `archive` or `notice` with a state, highway, period and optional historical plaza link. Pair each position in `vehicles` with its INR value in `amounts` | `fee_schedules`, `schedule_sources`, `schedule_prices` |
| `matrices` | One road per table, with stop codes, optional plaza links and a page per class. Index each INR grid by entry row then exit column | `fare_matrices`, `matrix_stops`, `matrix_sources`, `matrix_prices` |

[Migration 002](migrations/002_fares.sql) adds the eight supplementary tables. Only the historical price arrays permit null cells. In schedules, a missing value means unavailable. The matrix excludes same-stop pairs and represents each diagonal cell as null. Every populated cell keeps a decimal string and integer paise. Notice highways are linked project labels. Archive highways follow the archived station. A fiscal year describes the document's coverage. See [the historical evidence rules](FINANCIAL_METHODOLOGY.md).

A road label groups the reported highway and category. It does not deduplicate overlapping projects or imply nationwide coverage. A contract-terms row is present only if at least one term is available. It inherits the project's evidence. Multiple counterparty roles can carry distinct dates and sources. Separate contract instruments or amendments that cannot be represented unambiguously require a schema extension before ingestion.

Project `status` is editorial project state. `status` on sources, rates and facts denotes evidence quality. For a `parent` link, the subject is the subsidiary. Base roles also include `authority`, `owner`, `operator`, `collector`, `concessionaire`, `contractor`, `maintenance`, `lender`, `beneficiary`, `investor` and `trust`. A relationship cannot reference itself. A concessionaire link cannot substitute for ownership.

In 1.1, `collectionRight` and `tollSystems` identify the project's right holder and systems manager. A `collectionAgency` appointment is recorded against a plaza with period and scope. The same agreement may cover several sites. `boothVendor` requires evidence naming an actual staffing contractor. No such record passed review. Legacy narrative references to collecting tolls describe concession terms. Use the dated links to resolve the precise role.

## Financial meanings

| Metric | Scope to preserve |
| --- | --- |
| `projectCost` | Reported project cost with the source's definition. It may contain more than civil work |
| `approvedCost`, `revisedCost` | Original sanction and revision at the corresponding stage |
| `awardCost` | Total awarded contract cost. An award is distinct from the sanction, civil-only cost and expenditure to date |
| `actualExpenditure`, `constructionCost`, `landCost` | Observed spending, explicitly construction-only cost and land-acquisition cost. Check overlap |
| `publicContribution`, `privateContribution`, `grant` | Capital source or support. Identify whether committed, scheduled or disbursed in the basis |
| `debt`, `equity` | Financing instruments. Arranged capital and drawn amounts differ |
| `grossToll`, `tollRevenue` | Gross toll collections and reported toll revenue on the disclosed accounting basis |
| `contractRemittance` | Amount the fee agency agreed to remit for a named term or month. Use the fact's subject and basis to distinguish a whole stretch from a single plaza. Payment remains unconfirmed |
| `annuity`, `maintenance`, `premium`, `revenueShare`, `concessionFee` | Separate obligations or payments. Specify payer, beneficiary and timing. Percentages belong in textual terms |

The SQL views select subsets of facts. They neither create additional cash flows nor certify that cash was paid. See [FINANCIAL_METHODOLOGY.md](FINANCIAL_METHODOLOGY.md).

| Evidence status | Meaning |
| --- | --- |
| `official` | Officially reported by the issuing authority |
| `archived` | Copy hosted by a third party. The 2022 station archive can only support historical readings |
| `audited` | Specifically within the scope of an audit |
| `contract` | Specified by a contract, subject to its terms |
| `corroborated` | Independently corroborated by evidence |
| `derived` | Reproducible from named disclosures |
| `estimated` | Estimated, with assumptions or source qualification |
| `company` | Corporate disclosure without implied audit assurance |
| `unverified` | Verification incomplete |
| `disputed` | Competing evidence. Explanatory notes are mandatory |

Not publicly available is an absence, represented by omission and a coverage gap. Do not insert a numeric row for it. Identical fact keys include subject, metric, period and basis. Identical rate keys include subject, vehicle and start. Combine identical observations' sources. Preserve different amounts or conflicting end dates as separate disputed observations with notes. A new rate starting within an earlier disclosed validity window also requires explicit dispute handling. Free-text differences can conceal overlaps, so automated checks cannot replace financial review.

## Joining evidence

Within a snapshot, `records.id` is an entity slug or an internal collection name followed by `#` and a zero-based array index. These positional keys have no identity across editions. `records.ordinal` preserves display order. `citations` holds the many-to-many evidence links. Always qualify joins with `snapshot_id`. This query returns one row per cited source per fact. It must not be used to sum amounts.

```sql
SELECT f.subject, f.metric, f.amount_inr_crore, f.period, f.basis, f.status,
       s.title, s.url, s.locator, s.retrieved
FROM facts AS f
JOIN citations AS c ON (c.snapshot_id, c.record_id) = (f.snapshot_id, f.id)
JOIN sources AS s ON (s.snapshot_id, s.id) = (c.snapshot_id, c.source_id)
WHERE f.snapshot_id = (SELECT max(id) FROM snapshots)
ORDER BY f.subject, f.metric, f.period;
```

`schema_migrations` stores applied filenames, normalized file digests and timestamps. [Architecture](ARCHITECTURE.md) covers publication, replay and historical reads.
