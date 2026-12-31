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
| Top level | `asOf` and seven collection arrays. Every edition is a complete replacement for the active view | `snapshots` contains ID, review date, import timestamp, SHA-256 and canonical payload |
| `sources` | Original URL, title, publisher, optional exact publication date, retrieval, locator, period, extraction method, verification status and caveats | `sources` |
| `projects` | Named section or package, its highway label, category, states, endpoints, geographic path and precision, scope, model, status, optional route length in km, construction milestones, concession dates, duration, obligations and revenue terms | `entities`, `roads`, `projects`, `project_states`, `project_vertices`, `contract_terms` |
| `plazas` | Name, `projectId`, state, position and precision, reported location, optional traffic and revenue terms. Traffic remains source-qualified text | `entities`, `plazas` |
| `organizations` | Name and reported kind, including authorities, project vehicles, contractors, lenders or investors | `entities`, `organizations` |
| `relationships` | `subject` has a named `role` filled by `organizationId`, with optional `from`, `to` or descriptive `period` | `relationships` |
| `facts` | `subject`, `metric`, decimal `amount`, reporting `period`, precise `basis` and verification `status` | `facts`, projected views `funding_events` and `revenue_records` |
| `rates` | Plaza `subject`, vehicle class, one-way decimal `amount`, start, optional inclusive end and verification `status` | `rates` |

A road label groups the reported highway and category. It does not deduplicate overlapping projects or imply nationwide coverage. A contract-terms row is present only if at least one term is available. It inherits the project's evidence. Multiple counterparty roles can carry distinct dates and sources. Separate contract instruments or amendments that cannot be represented unambiguously require a schema extension before ingestion.

Project `status` is editorial project state. `status` on sources, rates and facts denotes evidence quality. A relationship's direction matters. For a `parent` link, the subject is the subsidiary. The other allowed roles are `authority`, `owner`, `operator`, `collector`, `concessionaire`, `contractor`, `maintenance`, `lender`, `beneficiary`, `investor` and `trust`. A relationship cannot reference itself. A concessionaire link cannot substitute for ownership.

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
| `annuity`, `maintenance`, `premium`, `revenueShare`, `concessionFee` | Separate obligations or payments. Specify payer, beneficiary and timing. Percentages belong in textual terms |

The SQL views select subsets of facts. They neither create additional cash flows nor certify that cash was paid. See [FINANCIAL_METHODOLOGY.md](FINANCIAL_METHODOLOGY.md).

| Evidence status | Meaning |
| --- | --- |
| `official` | Officially reported by the issuing authority |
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
