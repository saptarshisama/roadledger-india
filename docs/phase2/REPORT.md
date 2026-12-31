# RoadLedger 1.1 · National toll evidence and collection rights

**Local research release · 31 December 2026 UTC**

[Open the toll register](http://127.0.0.1:4173/#/tolls) · [Read the 24-plaza table](PLAZAS.md) · [Check the financial audit](audit.md) · [Run the viewer](../../README.md)

All **24 target plazas** now have a documented project-level collection right. **No newly verified current tariff or current booth staffing contractor was established for any of the 24.** Only the four earlier Chennai plazas have official flat prices covering the review date. Check an applicable authority notice before travel.

## What can a reader establish?

| Question | Supported conclusion | Remaining uncertainty |
| --- | --- | --- |
| What did the authority publish? | Four Hyderabad interchanges appear in an official FY 2024–25 route matrix. Six NHAI tender documents cover Brijghat, Dankuni, Tundla and Khandi Obri. | Brijghat and Dankuni have four historical financial-year tables between them. The other two have no confirmed fee window. Earlier stations may have moved. |
| What about the other 16? | All 20 highway sites have official directory matches and links to a March 2022 archive. Sixteen rely on that third-party copy for historical fare evidence. | A directory listing establishes identity. The archive does not establish today's charge. The 114 estimates and 12 disputed flat rates remain separate. |
| Who holds the right? | Eleven concessions cover the 24 sites. Signed NHAI agreements for [Kaithal](https://nhai.gov.in/nhai/sites/default/files/project_agreement/N0800403001HR.pdf#page=84) and [Hapur](https://nhai.gov.in/nhai/sites/default/files/project_agreement/N0402002001UP.pdf#page=85) cover five. The other nine use [issuer summaries](collection.md). | A power to subcontract cannot identify a particular contractor. A project systems manager can have different duties from a booth operator. |
| Who did collection work? | Nine historical agency arrangements at eight sites. Joya, Brijghat, Gurau, Tundla and Dankuni have MEP records. One Eagle arrangement links Patancheru, Ghatkesar and Shamshabad. | Medchal is outside the accepted historical link. No continuity between terms is assumed. |
| Did the authority get paid? | Six MEP contract totals and one monthly Eagle obligation appear with source, unit, payer, period and scope in [the audit](audit.md#rights-agencies-and-payment-obligations). | None proves actual settlement, public retention, profit or an allocation per journey. |

### Try it

1. Search for `NETC 193001` or open [Garh (Brijghat)](http://127.0.0.1:4173/#/plaza/brijghat). Switch between NHAI annual tables and the TIS copy. Compare the concession, systems role and older agency terms. Read the kilometre references before comparing prices.
2. In the [Hyderabad route table](http://127.0.0.1:4173/#/tolls/hyderabad), choose two distinct interchanges and a class. The source link opens the matching page in the [six-page HMDA matrix](https://www.hmda.gov.in/wp-content/uploads/2020/07/ORR-Toll-Rates-for-2024.pdf). The lookup covers 22 interchanges. Four have linked project records. The other 18 are table entries only.
3. In the [historical fee archive](http://127.0.0.1:4173/#/tolls/archive), select a state and vehicle. Search `TIS 339` for a fractional LCV amount or `TIS 278` for unavailable values. The [archived copy](https://github.com/geohacker/toll-plazas-india/blob/41ca1b53583f999fa697003b4610568e443ef570/data/01-03-2022/raw.json) is separate from the historical map layer and national parliamentary series.

![Toll register with evidence and collection rights](../previews/register.png)

## What was counted

| Evidence | Accepted new amounts | Independent control |
| --- | ---: | --- |
| Historical TIS copy, 712 stations across 24 states and UTs | 4,819 | Separate structure and text parsers checked all 4,984 cells. 665 complete stations, 38 partial and nine with no fee. The 165 missing cells stay unavailable. |
| NHAI one-way schedules | 37 | Coordinate extraction and an independent reading matched each class, amount and period. 24 have financial years and 13 have no effective dates. |
| Hyderabad ORR matrix | 2,772 | PDFium and pdfplumber results agreed across 2,904 cells. Each of six classes covers 22 origins and 21 other destinations. The 132 same-stop zeros are excluded. |
| Contract remittances | 7 | Independent transcriptions and exact paise conversions. One stretch-wide monthly amount is recorded once. |
| **New monetary observations** | **7,635** | Counted per published entry. Some overlap. No total revenue or distinct-trip count follows. |

Two readers or methods checked the transcription of every added figure. Many claims have one underlying publisher. An independent transcription cannot authenticate a mirrored file, verify a current charge or establish actual cash received. The [signed-off audit](audit.md) identifies the documents and physical pages. The [1.0 report](../../FINAL_REPORT.md) and prior audit remain the reference for unchanged observations.

The active edition has 22 project studies across 13 states and UTs, 28 reviewed plazas, 40 organisations, 164 relationships, 133 financial facts, 174 original flat rate observations and 113 source records. The historical layer adds 718 schedules and one route matrix. No records from the separate 673-point GIS reference layer were automatically assigned prices or contracts. The 712-station fee archive includes the 20 linked highway sites. These populations cannot be added to estimate national coverage.

## People and decisions

Five specialist agents worked with the director. The four simultaneous slots were used by three research and review agents plus the director. Engineering and UI review reused the slots as research finished. No further agents ran. The [work plan](PLAN.md) records ownership and dependencies.

| Workstream | Accountable contributor | Result |
| --- | --- | --- |
| T0, T3 | Programme director | Identified the two pricing systems, independently extracted HMDA and archived TIS tables, linked records and preserved uncertainty. |
| T1 | National rates agent | [Matched 20 IHMCL directory rows and six authority schedules](national-rates.md). Rejected incompatible Jojro documents. |
| T2 | Collection rights agent | [Separated 11 fee rights, 11 systems roles and 11 agency links](collection.md). Traced original agreements and historical counterparties. |
| T4 | Independent audit agent | [Checked each new amount, period and source](audit.md). Rechecked all 26 car readings, 24 right holders, 11 agency links and station codes in the generated table. |
| T5 | Programme director | Implemented the importer, relational projections, API, historical views, contract panels, scope checks and regression tests. |
| T6 | Engineering agent acting as CTO and independent UI reviewer | Separate [technical approval](CTO.md) and [UI approval](QA.md). Engineering also compared all 18 package files after extraction. |
| T7 | Programme director | Backed up and upgraded the local service, verified the archive and retained the earlier release. Approved local research distribution only. |

The [architecture decision](../../DECISIONS.md) keeps flat fares, historical notices and directional prices separate. [Migration 002](../../migrations/002_fares.sql) adds eight tables. [The API](../API.md) preserves old reads. The [financial methodology](../../FINANCIAL_METHODOLOGY.md) separates entitlements, contractual transfers and actual receipts. The [source guide](../../DATA_SOURCES.md) gives reproducible extraction steps.

## Verification and corrections

| Check | Outcome |
| --- | --- |
| Data | Six offline extraction and verification scripts passed, including 15 contract file digests. Catalogue and evidence table reproduced. |
| Service | 77 of 77 repository tests passed. Nine collection lists, 922 detail responses, client assets and repeated ingestion matched. Last local diagnostic for the 520,614-byte catalogue gave 3.61 ms median and 5.95 ms p95 across 20 requests. This single-host check gives no concurrency guarantee. |
| Independent engineering | 1,136 cross-edition HTTP checks and 77 separate adverse input tests passed. A forced failure rolled back migration and data on a test copy. Original and new editions survived backup and replay. |
| Browser | Production build passed. 51 of 51 cases passed in Chrome, Firefox and Edge. Automated WCAG 2.0 and 2.1 A/AA scans on 13 routes per browser reported no violations. Manual screen reader and physical device coverage remains open. |
| Independent UI | 28 plaza pages, all 4,984 archive cells, 48 route choices, 80 exact ID or label searches and 72 layout checks passed in Chrome emulation. |
| Portable viewer | All 45 local evidence links resolved to the expected views. All ten compiled assets and both catalogue payloads matched. Five visual references passed in three consecutive local and extracted runs after loading the font before capture. |
| Source distribution | A clean installation from the source archive reproduced the active catalogue digest and all ten built assets. All 77 tests and the service checks passed. Git exports the Windows launcher with CRLF line endings. The comparison normalises only that launcher's line endings. |
| Security | Dependency audit reported zero known vulnerabilities. No new runtime dependency. See [security review](../../SECURITY_REPORT.md) for scope. No hosted CI, container launch or public deployment was performed for this release. |

The importer's first draft could accept a misclassified current tariff relying solely on historical evidence. The technical reviewer reproduced this with synthetic input. Stronger source checks and regression tests now reject it. Independent audit corrected the Udaipur maintenance term to FY 2030. UI review corrected financial-year labels, premium scope, exact NETC and TIS searches, filter reset, phone wrapping and ambiguous staffing language. A test initially confused interchange code 16 with the sixteenth position. Verification against both matrix readings corrected the test. The packaged viewer's first visual comparison found a font timing difference in a native sort label. Warming the bundled font before measuring resolved the difference without excluding any pixels.

## Handover and next priorities

**Task and scope.** T0, T3, T5 and T7 cover triage, independent extraction, integration and delivery to the local workspace. The tables above record completed work, files, test results and source evidence. The edition assumes the printed units and stated periods apply within each document's own scope.

**Integration.** Extract the portable ZIP and run `Start RoadLedger.cmd` on Windows with Node 22.11 or newer. For source installs use `npm ci --ignore-scripts`, `npm run check:data`, `npm run setup` and `npm start` in sequence. Open [the viewer](http://127.0.0.1:4173/). To verify an extracted viewer against the original build, run `node --experimental-sqlite tests/portable.mjs PATH` and `node --experimental-sqlite tests/visual.mjs PATH`. See the [operations guide](../../README.md) for browser dependencies and port selection.

The portable database has snapshot 1 from the first release and snapshot 2 for 1.1. Both use 31 December 2026 as the editorial cutoff. A clean source install imports the latest content as its own snapshot 1. The active catalogue SHA-256 is `9d95bffe010a2bfd1698570a3d0577baa242c602d641194202a23796ec311d12`. The portable ZIP SHA-256 is `f52db3474c18d5bd5a09f6e370d3e583450894aa904acef580ef22c9b40ee613`.

**Outstanding evidence and next actions.** The former TIS site timed out. Three [Rajmargyatra](https://rajmargyatra.nhai.gov.in/ataglance) selector trials yielded no usable current amount. The newer unofficial archive had date and location inconsistencies. The [national review](national-rates.md) explains exclusions. Prioritise the following work.

1. Obtain dated authority notices for all 20 national sites and a current HMDA or operator-issued route matrix. Reconcile Jojro, the two Solapur road identifiers and Brijghat kilometre references. Compare each class, date and site with a second reading before enabling any journey calculation.
2. Obtain the nine outstanding executed project agreements and amendments, named staffing subcontracts, current award or extension records, and escrow or treasury evidence. Keep the unresolved Hyderabad signing date and Gurau end dates visible.
3. Expand beyond the existing project group via state road authorities and underrepresented regions. Match each new station by section and locality before assigning a contract. Check archive reuse rights and the [wider release prerequisites](../../KNOWN_LIMITATIONS.md) before public distribution.
