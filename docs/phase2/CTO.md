# T6 technical decision for phase 2

**Approved for the local historical research viewer.** The reviewed catalogue SHA-256 is `9d95bffe010a2bfd1698570a3d0577baa242c602d641194202a23796ec311d12`. The first and second editions both have the review cutoff 31 December 2026. Use the catalogue digest and database snapshot ID to distinguish them.

The release identifies historical fee evidence and project-level collection rights for all 24 target plazas. **None of those 24 has a newly verified current flat fee or current booth staffing contractor.** The four existing Chennai plazas remain the only entries with an official flat tariff window covering the review date. The catalogue keeps older tables, fee estimates, disputes and contractual obligations separate from that measure. Do not market this edition as a current trip-price service.

## Decision evidence

The director authored the phase 2 integration, schema changes, UI and release tests. Engineering independently reviewed the changes to its original service. [T4](audit.md) reviewed the source files and monetary evidence separately. The engineering checks below address what survives publication, storage, selection and display.

| Release gate | Engineering result |
| --- | --- |
| Migration | Passed on a disposable copy of the first portable release's SQLite file and a separate empty database. The applied 001 migration was unchanged. Migration 002 added eight tables. |
| Failure recovery | A test-only trigger interrupted the first phase 2 import after the migration began. Both the new schema and its data rolled back. The old database still had one migration and its original edition. |
| Edition integrity | The next import created snapshot 2. Replaying the candidate and then the original preserved snapshot 2 as latest. The canonical first payload was byte-identical in the verified backup. Its digest remained `ec376508b839bbc98e92011aef1dd920eb65d319a5400e88b4888d2a8ebc2663`. A fresh install produced the same new content as snapshot 1. |
| HTTP compatibility | 1,136 loopback checks passed across both editions, including a service kept open during migration. Optional collections were empty in the old edition and a lookup of a new detail there returned 404. All old and new collection and detail payloads matched their respective editions. All 20 exact NETC filters matched the intended station. |
| Storage fidelity | Every schedule and matrix position was compared with the catalogue, including the 165 missing schedule prices, 132 excluded same-stop cells and directional vehicle, interchange and page identifiers. All 33 new scoped role records and all seven remittances matched. SQLite integrity and foreign-key checks passed on the copy. |
| Presentation | A separate headless Chrome run at 360 × 800 opened all 28 plaza pages. All 177 values in the 26 linked flat fee sheets and 504 directional amounts from the four linked HMDA entries matched the catalogue. The six register filter counts, edition isolation, historical qualifications and the scoped premium check passed. No uncaught page errors or main-content horizontal overflow occurred on those plaza pages. |

### Where the amounts went

| Evidence | Populated amounts | Treatment |
| --- | ---: | --- |
| March 2022 TIS archive | 4,819 | 712 archived station tables from a third-party copy. Of 4,984 cells, 165 had no amount. Nine tables have no available fare. Twenty stations have a reviewed historical link to a target plaza. |
| NHAI tender documents | 37 | Six historical tables at four localities, with four fiscal-year references and two undated schedules. These four localities already have an archive link. |
| HMDA FY 2024–25 schedule | 2,772 | 22 entries × 21 distinct exits × six classes, retaining each direction. Four interchanges have linked plaza records. The printed diagonal zeros never become free trips. |
| Historical collection obligations | 7 | Six term amounts and one monthly obligation for the historic 137 km stretch. The single Eagle obligation stays at project scope despite three linked interchanges. |
| **New monetary observations** | **7,635** | A count of disclosures. Overlapping schedules and contractual obligations cannot be summed into a revenue figure. |

Amounts stored in the supplementary tables were checked in integer paise using an independent conversion from INR strings. Contract remittances were checked using 1,000,000,000 paise per INR crore. The 174 earlier flat tariff observations survived unchanged. Historical tender years describe the fiscal years covered. The `from` and `to` boundaries on those sheets do not prove the exact dates of enforcement. For an archived table, `from` records the printed fee-effective date and the end remains unknown. NETC codes, TIS IDs, interchange codes and current project IDs have distinct meanings.

### Findings and closure

| Finding | Severity and owner | Verified resolution |
| --- | --- | --- |
| T6-01 | High, integration. A deliberately mislabelled official Tundla rate could pass validation with the archive, an undated tender or a route matrix as sole evidence. A contractual right could likewise cite only the archive. The reviewed catalogue did not contain those substitutions. | The importer now checks for a qualifying source beyond historical sheets, directory entries and matrices. Official flat rates need qualifying official evidence. All 77 separate in-memory mutations were rejected after the change, including combined reference-only citations, missing scope, repeated identity, invalid fare precision and route-cell errors. Regression coverage is in [the fee tests](../../tests/backend/fees.test.mjs). |
| T6-02 | Medium, presentation. The initial notice view described fiscal-year bounds as exact effective dates and could imply the current project number appeared in the historical document. | The rebuilt notice view qualifies the fiscal year and labels the project link. The four year-based and two undated notices were checked in Chrome. |
| T6-03 | Medium, regression expectations. Old browser assertions still expected only two projects with authority schedules and a project premium after switching to plaza receipts. | The filter now expects seven matching projects. The premium appears at project scope and disappears at Bandanwara. The independent browser check confirmed the latter behaviour. |
| Q2-01 | Medium, research. T4 identified an overstatement of the Udaipur maintenance period. | The corrected record specifies maintenance up to FY 2030 and separates this from booth staffing. The independent contract tests passed. |

## Ten-field handover

1. **Task.** T6, independent technical review of phase 2 for the programme director.
2. **Completed work.** Reviewed schema migration, editorial merge, source eligibility, API, archive, matrix, contract, fee and financing views. Tested a real upgrade and clean install, fallback to a prior edition, rollback, backup and adverse inputs.
3. **Files.** This review is the only tracked deliverable. Extracted copies and ad hoc checks were confined to the disposable `.tmp/phase2/cto/` workspace. The release database, original ZIP and shared implementation were left untouched.
4. **Tests.** `node scripts/prepare.mjs --check` and TypeScript no-emit checks passed. The final backend, audit and UI run passed 77 tests with no skips or failures. The independent service check matched nine lists, 922 detail responses, client bundles and reference assets. The additional 77 malformed-catalogue cases, isolated upgrade and targeted Chrome checks are separate from the repository test count.
5. **Sources.** [Phase plan](PLAN.md), [national fee review](national-rates.md), [collection terms](collection.md), [independent evidence review](audit.md), [catalogue contract](../CONTRACT.ts), [migration 002](../../migrations/002_fares.sql), merged inputs, application code, tests and the first portable release. T4 performed the original-document extraction checks.
6. **Assumptions.** The release input is reviewed as a whole. A link to a predecessor toll point indicates historical relevance. It does not establish continuous operation, an unchanged alignment or a current contract.
7. **Limits.** The independent browser check sampled four of 22 possible origins. The database and T4 transcription checks covered every directed cell. The review gives no field, legal or financial certification and no approval for public hosting. A compact single-host catalogue remains appropriate for this scope.
8. **Open issues.** No remaining local release blocker. Station identity within a state, correct source purpose, date semantics and contracting scope require editorial checks. The validator cannot prove them from a URL or source status alone. Further matrix sources need explicit per-document UI routing and period selection.
9. **Integration.** Preserve the original ZIP. Package the reviewed digest and verify the resulting archive against the prepared catalogue. A new installation may contain one edition while an upgraded database contains both. Avoid silently bundling pilot snapshots. Run the complete browser and packaging checks for the final build.
10. **Next review.** Prioritise contemporary fee notifications, dated awards, actual payment evidence and booth subcontracts. Keep the independent amount checks and the first-release migration test when expanding the database.
