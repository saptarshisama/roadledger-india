# Phase 2 · Independent fee and contract audit

**Decision on 31 December 2026 UTC.** Approved the new figures for a historical research viewer. The independent review matched 7,628 published fare observations and seven contractual remittance figures. These 7,635 observations count distinct source entries. Some cover the same trip. None establishes the amount due today or a cash receipt.

**Coverage matters.** All 24 target plazas have a documented link to a project fee right. Four Hyderabad interchanges have an official historical distance-based table. Of the other 20, Brijghat and Dankuni have historical annual schedules from NHAI. Tundla and Khandi Obri have authority documents with no stated effective window. For the remaining 16, this review accepted archive evidence only. The 20 official directory entries confirm station identities. They carry no fee approval.

## What passed

| Evidence | Independent comparison | Verdict |
| --- | --- | --- |
| [NHAI Toll Information System copy](https://github.com/geohacker/toll-plazas-india/blob/41ca1b53583f999fa697003b4610568e443ef570/data/01-03-2022/raw.json) | 712 station IDs in 24 states and union territories, seven class labels in order, highway, state, effective date and every single journey cell | 4,819 positive fees matched. 165 marked unavailable. Archive evidence only. |
| [HMDA 2024–25 matrix](https://www.hmda.gov.in/wp-content/uploads/2020/07/ORR-Toll-Rates-for-2024.pdf) | Six class headings, origin and destination axes on each page, 22 by 22 cells per class | 2,772 directed fares matched. 132 same-interchange zeros excluded. |
| [Six NHAI schedule documents](national-rates.md) | Ordinary one-way column, printed vehicle definitions, issue date, location and any stated financial year | 24 historical annual and 13 undated values matched. |
| [IHMCL NETC directory](https://ihmcl.co.in/wp-content/uploads/2026/07/NH-Fee-Plazas-5.pdf) | Matched route, jurisdiction and station by name, then checked code, serial, page, district and printed highway | All 20 identities matched. Two highway conflicts retained. |
| [Concession and collection records](collection.md) | 11 rights, 11 separate toll systems roles, 11 historical agency rows at eight plazas. Seven disclosed amounts converted at exact paise precision | All 33 relationships and all seven amounts passed after the Udaipur correction. No staffing vendor established. |

### Archived single journeys

The [archive publisher](https://github.com/geohacker/toll-plazas-india) describes the source as a copy of the authority’s system. It cannot establish that the authority authenticated this particular file. The snapshot date is 1 March 2022. Each entry retains its own effective start. The review assigned no end date.

The independent [parser](../../research/phase2/audit_tis.py) reads each table structurally, identifies its seven class rows and extracts the ordinary single journey column. It rejects invalid dates, unexpected headers, missing rows and unrecognised tokens. A separate implementation used text patterns. The [independent results](../../research/phase2/audit-tis.json) retain exact two-place prices, including ₹37.50 for LCVs at TIS IDs 339 and 362. Of 712 records, 665 have all seven values, 38 have some values and nine have none. NA stays unavailable. No original HTML, phone numbers or contact details belong in the application.

The 20 cross-links use names, historic routes, states and station labels. Examples include Kedi at km 61.02 for Bandanwara and Yedeshi at 77.40 for Yedashi. Numeric TIS IDs are specific to this copy. [IHMCL](https://ihmcl.co.in/wp-content/uploads/2026/07/NH-Fee-Plazas-5.pdf#page=7) lists Tamalwadi and Yedashi under 65 (old 9) in rows 517–518 for Solapur–Yedeshi. The project uses NH 52. Keep both labels with their sources.

### Hyderabad interchanges

The independent [PDFium extraction](../../research/phase2/audit_hmda.py) measured the cells on each physical page of the [authority matrix](https://www.hmda.gov.in/wp-content/uploads/2020/07/ORR-Toll-Rates-for-2024.pdf). It also reconciled each complete line. A separate pdfplumber extraction agreed with the [independent copy](../../research/phase2/audit-hmda.json). One column spells Neopolis differently from its row. Both carry code 1A. The linked stops are Patancheru 3, Medchal 6, Ghatkesar 9 and Shamshabad 16. Class pages in order cover light vehicles, LCVs and minibuses, buses and two-axle trucks, three-axle trucks, the combined machinery and four-to-six-axle class, and oversized vehicles. Tests compare each directed cell using its own row and column before excluding the diagonal.

### Authority notices

The following reference rows use the printed class order. [The price tests](../../tests/audit/phase2-prices.test.mjs) pair each value with its exact class, station, source URL and dates. Fiscal years use April through March. Tender issue and notification dates alone supply no fee window.

| Schedule and physical page | Window | Ordinary single journey rupees in source order |
| --- | --- | --- |
| [Brijghat p. 36](https://nhai.gov.in/nhai/Doc/19nov14/RFP%20Brijghat%2019%2011%202014.pdf#page=36) | FY 2014–15 | 45, 70, 145, 160, 230, 280 |
| [Brijghat p. 37](https://nhai.gov.in/nhai/Doc/6nov15/RFP%20Brijghat.pdf#page=37) | FY 2015–16 | 45, 70, 150, 165, 235, 285 |
| [Dankuni p. 40](https://nhai.gov.in/nhai/Doc/25sep17/RFP%20dankuni.pdf#page=40) | FY 2017–18 | 75, 125, 260, 280, 405, 490 |
| [Dankuni p. 42](https://nhai.gov.in/nhai/sites/default/files/2020/RFP-Dankuni.pdf#page=42) | FY 2021–22 | 90, 145, 300, 325, 470, 570 |
| [Tundla p. 35](https://nhai.gov.in/nhai/Doc/31dec13/TUNDLA%20RFP%2030%2012%2013.pdf#page=35) | Unstated | 45, 75, 160, 175, 250, 305 |
| [Khandi Obri p. 1](https://nhai.gov.in/nhai/Doc/24oct11/Fee%20rate%20-%20Khandi%20Obri.pdf#page=1) | Unstated | 25, 45, 95, 95, 95, 175, 95 |

At Brijghat, the [2013 inventory](https://nhai.gov.in/nhai/Doc/24July13/Appendix%20B.pdf#page=14) and older tenders give km 88.500. The archive gives km 80.500 and the later project study gives km 90.661. These references cover different dates. No continuous booth operation is assumed. Dankuni’s FY 2021–22 combined heavy vehicle class matches two separately labelled rows in the archive. Khandi Obri has a distinct machinery class. The two [Jojro documents](national-rates.md) have incompatible values and station issues, so the official notice set excludes both.

## Rights, agencies and payment obligations

The independent [contract tests](../../tests/audit/phase2-contracts.test.mjs) specify each project, assigned plazas, legal entity, agreement date and physical fee page in the [March 2024 exchange filing](https://nsearchives.nseindia.com/corporate/IRBIT_15032024031851_IntimationIMFilingofLOFfinalsd.pdf#page=169). For ten projects the issuer describes rights from commercial operation to transfer. The Hyderabad right starts on the appointed date. The [commencement notice](https://www.irb.co.in/home/wp-content/uploads/2023/08/PressRelease_HydORR-FC-Tolling_Final_12thAugust.2023.pdf#page=1) and [valuation p. 70](https://www.irbinfratrust.co.in/home/wp-content/uploads/2026/11/IRBIT_03112026211437_ValReport_-_Sept_2026_-_IRB_Infrastructure_Trust-sd.pdf#page=70) support 12 August 2023. The reported signing dates of 26 March, 26 May and [28 May](https://www.irb.co.in/home/wp-content/uploads/2023/05/PressRelease_CA-HydORR_28thMay.2023_Final.pdf#page=1) remain unresolved.

I read the original signed [Kaithal](https://nhai.gov.in/nhai/sites/default/files/project_agreement/N0800403001HR.pdf#page=84) and [Hapur](https://nhai.gov.in/nhai/sites/default/files/project_agreement/N0402002001UP.pdf#page=85) clauses, including articles 3.1.2(d), 27.1, 27.7 and 31.2(b). They permit contractors while leaving the concessionaire responsible for collection and escrow. Neither clause identifies an appointed contractor. The [systems manager disclosure](https://nsearchives.nseindia.com/corporate/IRBIT_15032024031851_IntimationIMFilingofLOFfinalsd.pdf#page=160) describes IRB Infrastructure Developers’ systems role. The [valuation pages](collection.md) corroborate maintenance terms only.

The figures below are commitments. A crore equals ten million rupees or 100 lakh rupees. Whole terms and monthly obligations have different bases. I checked weekly instalments separately where disclosed and used the printed contract amount without multiplying rounded weekly amounts.

| Source and period | Reported obligation | Catalogue amount in ₹ crore |
| --- | --- | ---: |
| [MEP to NHAI, Brijghat pp. 171–172](https://www.sebi.gov.in/sebi_data/attachdocs/1412069092477.pdf#page=172), 4 Jan 2014 to 3 Jan 2015 | ₹294.30 million for term | 29.430 |
| [MEP to NHAI, Tundla p. 172](https://www.sebi.gov.in/sebi_data/attachdocs/1412069092477.pdf#page=172), 19 Mar 2014 to 18 Mar 2015 | ₹450.00 million for term | 45.000 |
| [MEP to NHAI, Dankuni p. 172](https://www.sebi.gov.in/sebi_data/attachdocs/1412069092477.pdf#page=172), 19 Mar 2014 to 19 Mar 2015 | ₹650.70 million for term | 65.070 |
| [MEP to NHAI, Gurau](https://www.mepinfra.com/pdf/financial-reports/quarterly-investor-update/MEP-Infra-Investor-Presentation.pdf#page=10), one year from 22 Jul 2015 | ₹594.0 million for term | 59.40 |
| [MEP to NHAI, Brijghat p. 21](https://www.mepinfra.com/pdf/financial-reports/quarterly-investor-update/Q4-FY16-Results-Update-250516-Final.pdf#page=21), 4 Jan 2016 to 3 Jan 2017 | ₹518.4 million for term | 51.84 |
| [MEP to NHAI, Brijghat p. 13](https://www.mepinfra.com/pdf/financial-reports/corporate-investor-presentation/MEP-Corporate-Presentation-SEP-17.pdf#page=13), 17 Jan 2017 to 16 Jan 2018 | ₹600.3 million for term | 60.03 |
| [Eagle Infra to HGCL](https://www.hmda.gov.in/maps/), 137 km stretch under the arrangement starting 19 Jan 2016 | ₹823.07 lakh per month | 8.2307 |

The historical Eagle arrangement includes three linked interchanges, with one payment obligation for the entire stretch. No Medchal assignment was inferred. The [Gurau station](https://nhai.gov.in/nhai/Doc/24July13/Appendix%20B.pdf#page=13) appears under several spellings. Its [annual report](https://www.mepinfra.com/pdf/financial-reports/annual-reports/MEP-Annual-Report-2015.pdf#page=16) gives 22 July 2016, the [year-end table](https://www.mepinfra.com/pdf/financial-reports/quarterly-investor-update/Q4-FY16-Results-Update-250516-Final.pdf#page=21) gives 21 July and the [completion report](https://www.mepinfra.com/pdf/financial-reports/quarterly-investor-update/MEP-Infrastructure-Developers-Earnings-Presentation-Q2FY17.pdf#page=4) gives 31 July. The end field remains empty. The Brijghat disclosures leave 4–16 January 2017 uncovered. [Joya’s two completed arrangements](https://www.sebi.gov.in/sebi_data/attachdocs/1412069092477.pdf#page=153) on pp. 153–154 include extensions through 9 October 2012 and 9 February 2013. Neither row gives an amount.

## Reproduce the checks

From the repository root, run the first two commands against the checked-in files with Node 22.11 or later. Source re-extraction used Python 3.12 and pypdfium2 5.13.0. The last four commands expect private local evidence copies. The scripts reject unreviewed file versions. Use the [raw archived file](https://raw.githubusercontent.com/geohacker/toll-plazas-india/41ca1b53583f999fa697003b4610568e443ef570/data/01-03-2022/raw.json) only for local extraction. The other local file names are listed in [the national fee review](national-rates.md) and [the contract review](collection.md).

```text
node scripts/prepare.mjs --check
node --test tests/audit/phase2-*.test.mjs
python research/phase2/audit_tis.py .tmp/phase2/tis.json
python research/phase2/audit_hmda.py .tmp/phase2/audit/hmda24.pdf
python research/phase2/national_verify.py .tmp/phase2/national
python research/phase2/contract_verify.py .tmp/phase2/contracts
```

The price tests pin both independent outputs, compare every cell in the integrated edition and separately check all 37 notice prices. The contract tests compare every new monetary fact in integer paise against an independent transcription and check period, scope and evidence. The first-release tariff and other monetary rows remain unchanged. A direct comparison establishes transcription accuracy within the cited publication. A second independent publisher was unavailable for many claims.

## Handover

1. **Task identifier.** T4, independent monetary and collection evidence review. T1, T2 and the director independently supplied the editorial candidates under the four-agent limit.
2. **Work completed.** Approved 7,635 monetary observations with the stated historical limits, 20 NETC identities, 24 target links and 33 role records. The canonical catalogue digest at review was `9d95bffe010a2bfd1698570a3d0577baa242c602d641194202a23796ec311d12`.
3. **Files created.** This report, `research/phase2/audit_tis.py`, `audit_hmda.py`, `audit-tis.json`, `audit-hmda.json` in the same directory, and `tests/audit/phase2-prices.test.mjs` and `phase2-contracts.test.mjs`. Raw evidence stayed outside the distributable files.
4. **Tests executed.** The merge check passed. Nine independent catalogue tests passed. All four offline source verifiers passed on the reviewed files. Q2-01 initially failed the maintenance-period check and passed after correction.
5. **Sources consulted.** The documents linked above include authority schedules, the archive, the directory, signed NHAI concessions, exchange disclosures, valuations and historic agency records.
6. **Assumptions.** Preserve source precision, printed vehicle definitions, direction, period and role. Use historical locality matches with disclosed route changes. Count entries once per source, with no sum across overlapping disclosures.
7. **Known limitations.** No assurance of present fees, pass eligibility, actual remittances, complete national coverage, booth staffing or continuous physical station identity. The archive is an external copy.
8. **Outstanding issues.** No open blocker for this evidence scope. Q2-01 was a medium-severity attribution error. The first draft gave Udaipur–Gujarat a concession-long maintenance term. The corrected record cites [UTL p. 60](https://www.irbinfratrust.co.in/home/wp-content/uploads/2026/11/IRBIT_03112026211437_ValReport_-_Sept_2026_-_IRB_Infrastructure_Trust-sd.pdf#page=60), through FY 2030. Underlying date and route conflicts remain disclosed.
9. **Integration requirements.** Retain separate archived, official and undated records. Keep the original dates and missing cells. Run parity tests after any rebuild. The director owns packaging and release.
10. **Recommended next actions.** Seek dated authority notices for the remaining stations, current agency awards and amendments, and settlement evidence. Recheck both extractions before updating a pinned source.
