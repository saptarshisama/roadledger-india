# RoadLedger · Release report

This is the original 1.0 record. Use the [1.1 release report](docs/phase2/REPORT.md) and [plaza-by-plaza evidence](docs/phase2/PLAZAS.md) for the expanded local edition.

**Approved for local research use** · Edition 1 · 31 December 2026 UTC

[Open RoadLedger](http://127.0.0.1:4173/) · [Run and verify](README.md) · [Quality report](QA_REPORT.md) · [Security assessment](SECURITY_REPORT.md) · [Limitations and roadmap](KNOWN_LIMITATIONS.md)

RoadLedger connects the roads in a disclosure to the companies, authorities and financial claims behind it. A reader can distinguish a legal owner from a concessionaire, an expenditure figure from a funding commitment, and a gross receipt from a distribution. The publication boundary is the checked local edition. No public deployment, paid service, remote data feed or public release of third-party documents was authorised or performed.

## Start here

Extract `RoadLedger-20270101-025250.zip`. With Node.js 22.11 or newer on PATH, run **Start RoadLedger.cmd** on Windows or use `node --experimental-sqlite server/index.mjs` inside the extracted folder. Open [the atlas](http://127.0.0.1:4173/). The timestamp in the ZIP filename is local time in India. The editorial cutoff is UTC. Use an existing instance if it already occupies the port.

From the source folder the equivalent setup is as follows.

```sh
npm ci --ignore-scripts
npm run check:data
npm run setup
npm start
```

The [runbook](README.md) covers ports, browser setup, data refresh, backup, verification and recovery. No external connection is required for browsing after setup. Following a link to a publisher requires connectivity.

## What a reader can establish

[Follow the money for Kishangarh–Gulabpura](http://127.0.0.1:4173/#/money/kishangarh-gulabpura). Its [financial close disclosure](https://www.irb.co.in/home/2018/02/14/irb-infras-spv-achieves-financial-closure-for-its-project-of-6-laning-of-90-kms/) identifies ₹1,020 crore in arranged debt and ₹506 crore in committed equity against a ₹1,526 crore plan. The selectable diagram reconciles those commitments. It provides no evidence that all funds were drawn or that the plan equals final expenditure.

The [legal basis for national highway ownership](https://upload.indiacode.nic.in/showfile?actid=AC_CEN_30_42_00002_195648_1517807321068&filename=a1956-48.pdf&type=actfile#page=5) and [concession disclosure](https://nsearchives.nseindia.com/corporate/IRBIT_15032024031851_IntimationIMFilingofLOFfinalsd.pdf#page=144) distinguish the Union, the granting authority and the concession company. The [gross toll table](https://nsearchives.nseindia.com/corporate/IRBIT_15032024031851_IntimationIMFilingofLOFfinalsd.pdf#page=131) gives receipts. The [later valuation](https://nsearchives.nseindia.com/corporate/IRBINVIT_29102026150139_ValuationReportIRBInvITFundSd.pdf#page=78) qualifies the contractual picture. The viewer flags the disputed premium schedule and competing end dates. It leaves the division of each rupee, operating profit and ultimate public retention unresolved.

For a public works example, [Dhubri–Phulbari](http://127.0.0.1:4173/#/money/pub-dhubri-phulbari) separates a reported [government loan tranche](https://www.jica.go.jp/english/overseas/india/information/press/2023/20240220_01.html) from the contract award. For [Padra–Vadodara](http://127.0.0.1:4173/#/road/pub-padra-vadodara) the [ministry's package expenditure](https://sansad.in/getFile/lsapps/loksabhaquestions/annex/188/AU2062_kO29gE.pdf#page=3) and the [company's project cost](https://www.irbinvit.co.in/wp-content/uploads/2024/11/Half_yearly_report_signed.pdf#page=80) remain separate. An unexplained difference cannot establish a cost overrun.

The taxpayer view identifies the road section, status, operator and maintenance obligations when evidenced. It explicitly leaves service quality, safety benefits, time savings, missing disbursements and return on public investment open. These questions need additional records and outcome measurements.

## Evidence coverage

| Layer | Observed coverage |
| --- | --- |
| Reviewed roads | 22 projects and packages across Assam, Bihar, Delhi, Gujarat, Haryana, Karnataka, Maharashtra, Meghalaya, Rajasthan, Tamil Nadu, Telangana, Uttar Pradesh and West Bengal. Status at the reporting date includes 14 operational, one under construction, one tolling during construction, five approved and one awaiting re-award. |
| Plazas and organisations | 28 plazas in eight jurisdictions, 38 organisations, 131 sourced relationships and 13 scheduled concession ends. Only three plazas have coordinate matches across publications. |
| Financial evidence | 126 monetary observations. The classifications are 45 official, 70 company-reported, three contractual, three disputed, four estimated and one derived. None is classified as audited in this release. Four financing plans support proportional diagrams. Sixteen projects support a qualified cost-per-kilometre calculation. |
| Vehicle fees | 48 official one-way observations at four Chennai plazas across six vehicle categories and two windows. Of the other 126 observations, 114 are study estimates and 12 are disputed. Both types are excluded from trip calculations. |
| Provenance | 76 source records, with 51 distinct URL strings after removing page fragments. Several records can reference the same publication. All 519 evidence-bearing rows have links, 826 links in total. [Source guide](DATA_SOURCES.md), [research handover](docs/research-handover.md) and [government package ledger](docs/public-research.md). |
| Separate public series | [Rajya Sabha 1219](https://sansad.in/getFile/annex/271/AU1219_prheFA.pdf?source=pqars#page=4) supplies 120 observations over 24 jurisdictions and five years. The annexure omits the unit. Four matching totals in [Lok Sabha 3159](https://sansad.in/getFile/loksabhaquestions/annex/186/AU3159_OcAAK8.pdf?source=pqals#page=2) support the labelled crore inference. Regional data, annual passes and overlapping project receipts are never added together. |
| Map context | [Reproducible background layers](docs/CARTOGRAPHY.md) include selected highway, expressway, state and construction geometry and a separate 673-point historical index. These records do not expand financial coverage. |

Primary sources include MoRTH and parliamentary returns, NHAI and NHIDCL inventories, Cabinet releases, Tamil Nadu notifications, IHMCL payment tables, JICA and statutory texts. Exchange filings, InvIT valuations, project accounts and company announcements supply additional evidence. The evidence register records source locators and claim scope. Review copies and fingerprints cover a subset. Original files are not redistributed. Some hosts restrict retrieval. The [methodology](FINANCIAL_METHODOLOGY.md) explains nominal units, uncertainty, arithmetic, competing dates and overlapping records.

## Programme, ownership and decisions

Six distinct agents worked on this release, including the director. Four slots could run concurrently. Research, engineering and audit began alongside orchestration and product work. The director allocated freed slots to government roads research and portable QA, and reactivated engineering for the final technical review. All five specialist agents were directly launched by the director. The government specialist's research work was coordinated under the research lead. There were no additional recursive launches.

| Actual agent | Department and work | Review record |
| --- | --- | --- |
| `/root` | Programme direction, product design, frontend, cartography, parliamentary transcription, integration, release engineering and documentation | Director handover below |
| `/root/research` | Research lead, core disclosures, legal and corporate evidence, tariffs, coordinates and PDF verification | [R1–R3](docs/research-handover.md) |
| `/root/public_roads` | Government construction, public financing, package scope, approvals and supplementary geography | [R4](docs/public-research.md) |
| `/root/engineering` | CTO, schema, API, storage, backup, container configuration and final technical review | [B1–B3 and S1](docs/backend-handover.md) · [Q5](docs/CTO_REVIEW.md) |
| `/root/audit` | Independent accounting, evidence, QA, adverse testing, interface checks and security | [Q1–Q4 and retests](docs/audit-handover.md) |
| `/root/release_qa` | Independent portable release and Windows startup verification | [Q6](docs/RELEASE_CHECK.md) |

The slot limit meant design and implementation shared a lead, and the same independent reviewer handled finance, QA and security. The CTO authored the backend. The separate auditor reviewed that implementation. The CTO independently challenged the integrated client and financial presentation. A separate QA agent tested the packaged result. These are agent reviews with documented overlap, without external professional certification. Work proceeded in one isolated Git repository with explicit file ownership and director-only staging. The shared working tree exposed draft interfaces to reviewers for continuous testing. [Plan and dependencies](PROJECT_PLAN.md) · [task outcomes](TASK_BOARD.md) · [working agreement](AGENTS.md).

The [architecture](ARCHITECTURE.md) uses React, TypeScript, local SVG and a same-origin Node service backed by SQLite. Decimal strings preserve disclosed precision and exact integer amounts support reconciliation. Full reviewed editions are immutable in the application. An offline loader validates references and migrations before atomic publication. A query-only reader serves the current edition and retained history. A separate source register, comparison views, a six-model guide and linked records make the data usable beyond the map. [Decisions](DECISIONS.md) · [API](docs/API.md) · [dictionary](DATA_DICTIONARY.md).

## Verification and remediation

| Check performed | Outcome |
| --- | --- |
| Fresh installation from Git archive | Clean install with lifecycle scripts disabled and a local package cache. TypeScript and production build passed. Ten output files matched the original build byte for byte. Fresh database reproduced the reviewed digest. |
| Source and data checks | 19 source fingerprints checked. Eight original PDFs matched 70 financial observations and 150 tariffs. Independent review checked all 48 official fares and 120 regional cells. All 30 geographic inputs reproduced the three map assets. |
| Storage and service | Fresh and repeated imports, migration and transaction tests, backup and restore passed. All 300 financial and tariff values reconciled to paise. Seven API lists and 164 detail responses matched the catalogue. One local run measured a 3.64 ms p95 across 20 warm catalogue reads. This is a single-client observation. |
| Automated test suites | 65 of 65 Node checks passed, including 51 independent cases. All 33 browser cases passed across installed Chrome, Edge and Playwright Firefox. Nine routes per browser had no axe violations for the selected WCAG 2.0/2.1 A and AA tags. The independent reviewer also passed five targeted Chrome journeys. These retests overlap the suite. |
| Visual comparisons | Windows Chrome 159.0.8154.113 compared the original build, clean build and extracted viewer with the saved [desktop](docs/previews/atlas.png), [phone](docs/previews/phone.png) and [finance](docs/previews/finance.png) frames. Desktop and finance matched exactly. Ten phone terrain pixels varied by one channel level. The test reports these variations and fails above 0.01% or on any larger channel change. |
| Security and packaging | npm audit reported zero known vulnerabilities in the installed tree at review time. Independent review covered request handling, malicious and inconsistent records, supply chain and privacy. The extracted ZIP passed both startup modes, integrity checks, all ten assets, all five grant records and six associated source links. All 2,231 database rows matched the review candidate. |

A high-severity defect placed a government loan under private financing. The corrected taxpayer view separates borrowing, sponsor capital, public support and expenditure with an unidentified payer. Independent Chrome checks and cross-browser regression covered the correction. Other fixes include premature assumptions about ownership and premiums, contradictory tariff handling, evidence validation, a numeric zero fallback, hidden map layers, delayed location data, parent search, pinned downloads and focus restoration. The [findings table](QA_REPORT.md#findings-and-retests) lists severity, owners and retests. The [technical review](docs/CTO_REVIEW.md) and [portable checks](docs/RELEASE_CHECK.md) provide the release decisions.

## Director handover and release boundary

| Required item | Record |
| --- | --- |
| Task IDs | D0, G1, R5, U1–U3, S1, I1, Q3, F1 and L1 |
| Work completed | Discovered the Windows environment and isolated the repository. Defined contracts and gates, built and integrated the atlas and evidence views, coordinated reviews and released a local viewer. |
| Files | Root programme documents, README, client under `src`, static context under `public`, catalogue merger, map preprocessing, package and refresh scripts, browser and visual tests, CI configuration and release archives. |
| Tests and results | See the execution table above and the independent reports. The live loopback service returned 200 for the root, health, snapshots, catalogue, three detail routes and both reference JSON checks. |
| Sources consulted | User brief, team handovers, primary documents in [the evidence guide](DATA_SOURCES.md), parliamentary tables, map attributions, local runtime probes and observed test output. |
| Assumptions | A bounded, English-language local research edition is useful without national microdata completeness. The review cutoff uses UTC. Monetary figures retain their historical prices. |
| Known limitations | Purposive coverage, incomplete payer and settlement data, approximate geography, dated tariffs, partial automated extraction, no physical-device or assistive-technology certification. |
| Open issues | Docker engine unavailable. Hosted CI, public infrastructure, sustained load and external release controls untested. Windows Explorer double-click and interactive Ctrl+C were outside the automated launcher checks. |
| Integration | Use the reviewed database with its matching static assets. Verify catalogue SHA-256 `ec376508b839bbc98e92011aef1dd920eb65d319a5400e88b4888d2a8ebc2663`. The portable archive's SHA-256 is `a6c1e9efb2ae64d6cea9780809b524287490ead5a137ea692eaa0bb231ba8c6c`. Repacking may change the latter. |
| Next actions | Prioritise gazette schedules and collection contracts, verified public disbursements, broader state coverage and independently measured outcomes. Follow [the expansion plan](KNOWN_LIMITATIONS.md#prioritised-roadmap) before any additional release. |
