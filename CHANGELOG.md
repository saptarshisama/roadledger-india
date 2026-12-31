# Release history

## 1.0.0 · 31 December 2026 UTC

First locally reviewed edition. Packaging on the Windows host used local time on 1 January 2027. Review dates, observation dates and concession terms remain independent.

### Added

- A searchable national map with layers, keyboard controls, responsive results, an optional historical plaza index and links between project, plaza and organisation records.
- Follow the money, a taxpayer view, project comparisons, dated trip illustrations, a six-model reference guide, a coverage dashboard and a source register with edition downloads.
- A reviewed 22-project catalogue, a separate five-year parliamentary series, source manifests, selective PDF checks and a reproducible local atlas.
- Transactional SQLite ingestion with migrations, historical editions, a read API, query-only serving, refresh reports, verified backup, CI configuration and a portable Windows viewer.
- Backend, finance, independent audit, browser, accessibility and visual regression checks. [QA results](QA_REPORT.md) and [release verification](docs/RELEASE_CHECK.md) record the tested configurations.

### Corrected before release

- Separated public borrowing from private sponsor capital and unidentified payers. Kept award, construction and total project cost distinct. Required a common cited closing plan for financing bands.
- Preserved competing tariff rows, concession dates, premium disputes and dated ownership. Rejected unsupported audit labels, missing derivation notes and inconsistent evidence.
- Restored keyboard focus after citations, fixed search through corporate parents, handled late map data and hidden layers, improved contrast and pinned downloaded data to the viewed edition.
- Protected the Windows launcher from inherited database and host overrides and required third-party notices in the package.

See [limitations and next priorities](KNOWN_LIMITATIONS.md) for remaining evidence, accessibility and hosting gaps.
