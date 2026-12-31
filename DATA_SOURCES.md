# Evidence and source guide

## Toll evidence added in 1.1

The [24-plaza index](docs/phase2/PLAZAS.md) links directly to the evidence for each car fare and right holder. The [national research](docs/phase2/national-rates.md) identifies original files, pages and unresolved inconsistencies. [Collection research](docs/phase2/collection.md) records the counterparties, historical terms and signed instruments. The [independent audit](docs/phase2/audit.md) reconciles every new monetary entry. Use these supplements alongside the first edition below.

The editorial inputs in [research/phase2](research/phase2) supplement the original three inputs. The raw [March 2022 TIS copy](https://github.com/geohacker/toll-plazas-india/blob/41ca1b53583f999fa697003b4610568e443ef570/data/01-03-2022/raw.json) and [HMDA matrix](https://www.hmda.gov.in/wp-content/uploads/2020/07/ORR-Toll-Rates-for-2024.pdf) stay outside the distribution. With the pinned files placed at the paths below, reproduce the first extraction with Node 22.11 and Python 3.12 with pdfplumber 0.11.9. Reproduce the separate extraction and document checks using [the audit instructions](docs/phase2/audit.md#reproduce-the-checks). The normal build requires no PDF software or live publisher connection.

```sh
node research/phase2/extract_tis.mjs .tmp/phase2/tis.json
python research/phase2/extract_hmda.py .tmp/phase2/orr/rates.pdf
npm run check:data
npm test
```

## First-edition inputs

The 31 December 2026 UTC edition follows 22 selected projects across 13 states and union territories and identifies 28 plazas. The selection favours records where published financing, responsibility and collection data can be compared. Related IRB concessions account for much of the toll evidence. These projects cannot support national totals, state rankings or conclusions about the wider industry.

## Trace a claim

Open [the generated catalog](data/catalog.json) and find the stable `id` of a project, plaza or organisation. Financial facts and tariffs point to that ID through `subject`. Each entry's `sources` array leads to one or more records in the top-level `sources` list. A source ID can point to a specific table or section of a larger document. Several IDs can therefore share a publication. Use the locator, period, status, method and notes as well as the link.

For example, the `grossToll` fact for `kishangarh-gulabpura` in FY 2022–23 cites `trust-gross`. In the [trust’s gross toll table](https://nsearchives.nseindia.com/corporate/IRBIT_15032024031851_IntimationIMFilingofLOFfinalsd.pdf#page=131), find the KGTL row and the full financial year column on PDF page 131, printed page 127. The company reports ₹2,024.38 million. Dividing by ten gives ₹202.438 crore. The value covers the entire concession. The final destination of those receipts cannot be inferred from this table.

- A retrieval date records when the evidence was reviewed. A publication date is omitted when unverified. A PDF upload directory alone does not establish an effective date.
- Page references use physical PDF pages unless a printed page is explicitly identified. If a browser ignores a page fragment, use the table, heading or row in the locator.
- Financial amounts use nominal INR crore. Divide rupees by 10,000,000 or INR millions by ten. Toll schedules use rupees per vehicle per standard one-way crossing. Decimal strings preserve reported precision.
- The Indian financial year runs from April through March. A company can report a partial operating year in an annual column. Missing observations remain absent. A copied table or exchange-hosted filing retains the original reporting party.

## What the sources establish

| Evidence | Reading rule |
| --- | --- |
| [National Highways Act, section 4](https://upload.indiacode.nic.in/showfile?actid=AC_CEN_30_42_00002_195648_1517807321068&filename=a1956-48.pdf&type=actfile#page=5), [trust project descriptions](https://nsearchives.nseindia.com/corporate/IRBIT_15032024031851_IntimationIMFilingofLOFfinalsd.pdf#page=134) and [fund ownership notes 10–11](https://nsearchives.nseindia.com/corporate/IRBINVIT_29102026145252_OutcomeofBM_IRBINVITFUND_sd.pdf#page=24) | Keep statutory ownership, the granting authority, the concession company and ownership of that company's shares separate. Use the effective dates of transfers. A toll right alone does not identify the booth contractor. |
| [Kishangarh financial close](https://www.irb.co.in/home/2018/02/14/irb-infras-spv-achieves-financial-closure-for-its-project-of-6-laning-of-90-kms/), [concession summary](https://nsearchives.nseindia.com/corporate/IRBIT_15032024031851_IntimationIMFilingofLOFfinalsd.pdf#page=144) and [September 2026 valuation](https://nsearchives.nseindia.com/corporate/IRBINVIT_29102026150139_ValuationReportIRBInvITFundSd.pdf#page=78) | The ₹1,526 crore financing plan includes ₹1,020 crore arranged debt and ₹506 crore committed equity. No drawdown is implied. The ₹186.30 crore base annual premium is disputed as to timing. The original scheduled end, [fund portfolio date](https://www.irbinvit.co.in/projects/) and valuation extension scenario differ. |
| [Construction grant awards](https://www.irbinfratrust.co.in/home/wp-content/uploads/2023/05/IRBIT_25052023200744_IntimationValReport31032023IRBInfrastructureTrustfinalsd.pdf#page=13) and [Hyderabad concession fee](https://www.irbinfratrust.co.in/home/wp-content/uploads/2026/11/IRBIT_03112026211437_ValReport_-_Sept_2026_-_IRB_Infrastructure_Trust-sd.pdf#page=70) | A grant award gives no payment date. For Hyderabad the issuer reports a ₹7,380 crore fee paid by IRB Golconda Expressway to HMDA for a concession over an existing road. The original construction cost remains separate. |
| [Trust gross receipts](https://nsearchives.nseindia.com/corporate/IRBIT_15032024031851_IntimationIMFilingofLOFfinalsd.pdf#page=131), [fund monthly revenue](https://www.irbinvit.co.in/wp-content/uploads/2026/12/Update_of_IRB_InvIT_Tollcollection_sd.pdf#page=2), [parliamentary return for Maharashtra](https://sansad.in/getFile/loksabhaquestions/annex/187/AU2_fJsZKK.pdf?source=pqals#page=4) and [IHMCL FASTag table](https://ihmcl.co.in/wp-content/uploads/2026/12/VC_wise_etc_data_nov-26.pdf) | Annual project totals, monthly project revenue and individual plaza records can overlap. Compare only like periods, collection channels and locations. FASTag counts describe transactions. Settlement adjustments are possible. |
| [Tamil Nadu gazette](https://stationeryprinting.tn.gov.in/gazette/2025/18_II_2_2025.pdf#page=2), [state road schedules](https://tnidb.tn.gov.in/media/tender_documents/1-tansha-corr-2025-DCA_Schedules_CORR.pdf#page=2), [project accounts](https://www.ashokabuildcon.com/files/investors/subs/4-GVR-Financial-Statement-31032025-Final.pdf#page=24) and [Ashoka portfolio](https://www.ashokabuildcon.com/files/investors/presentations/ABL_BSE_NSE_%20Investor_Presentation_Q4%20FY2026.pdf#page=20) | The two Chennai Outer Ring Road phases are separate annuity contracts. Collection authority and construction responsibility differ. The phase II ₹119.97 crore figure is a scheduled half-yearly instalment. A toll-to-annuity percentage is unavailable. |
| [Varanasi approval](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2284813&lang=1&reg=48), [Muzaffarpur–Sonbarsa approval](https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=2301144&lang=2&reg=48), [NHIDCL project status](https://nhidcl.com/sites/default/files/2026-12/nhidcl-completed_and_ongoing_projects_status_per_pmp_data_lake_portal_30-11-2026.pdf#page=10) and [JICA financing](https://www.jica.go.jp/english/overseas/india/information/press/2023/20240220_01.html) | Keep approval, award, construction and financing measures separate and retain the scope of individual packages and loan tranches. See [public road evidence](docs/public-research.md) for the supplemental records. |

### Toll rates and traffic

Four Chennai plazas have 48 official rate records across six vehicle categories and two dated schedules. The [earlier notice](https://tnidb.tn.gov.in/media/tender_documents/1-tansha-corr-2025-Toll_Rates_Revision.pdf#page=2) covers 1 April 2025 through 31 March 2026. The [later notice](https://tnrdc.com/wp-content/uploads/2026/11/CORR-TOLL-Rate-2026-2027.pdf) starts 1 June 2026 and ends 31 March 2027. April and May 2026 remain unverified. The car group includes light motor vehicles and motorised three-wheelers in these schedules. Exemptions, passes, local discounts, return journeys and penalties are outside these figures.

The [public fund traffic studies](https://nsearchives.nseindia.com/corporate/IRBINVIT_29102026150139_ValuationReportIRBInvITFundSd.pdf#page=461) and [private trust traffic studies](https://www.irbinfratrust.co.in/home/wp-content/uploads/2026/11/IRBIT_03112026211437_ValReport_-_Sept_2026_-_IRB_Infrastructure_Trust-sd.pdf#page=241) supply 114 estimates and 12 disputed values for FY 2026–27. Their dates represent a modelling period. They cannot establish the fee payable on a given day. Matching bus and truck rates share a category. [Table 7-3 for Dankuni](https://www.irbinfratrust.co.in/home/wp-content/uploads/2026/11/IRBIT_03112026211437_ValReport_-_Sept_2026_-_IRB_Infrastructure_Trust-sd.pdf#page=475) prints two rows for the same year. Both sets are preserved and neither is selected as a fare. Daily traffic averages and monthly payment counts measure different things.

### Parliamentary series outside the project catalogue

The separate [regional series](public/series.json) contains 24 jurisdictions by five fiscal years, FY 2021–22 through FY 2025–26. The director transcribed the rows and the independent auditor compared all 120 cells and printed summaries against [Rajya Sabha 1219, Annexure B, physical pp. 4–5](https://sansad.in/getFile/annex/271/AU1219_prheFA.pdf?source=pqars#page=4). The annexure omits the unit. The viewer marks ₹ crore as an inference from four overlapping totals in [Lok Sabha 3159, p. 2](https://sansad.in/getFile/loksabhaquestions/annex/186/AU3159_OcAAK8.pdf?source=pqals#page=2). Printed totals take precedence over recomputing an aggregate from rounded regional cells. Pass revenue appears separately in the final year. No amount is assigned to a state without evidence.

The excluded FY 2018–19 has different totals in that Lok Sabha reply and [the ministry's year-end review, section 7](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2209837&lang=2&reg=48). The interface preserves both values. For reconciliation rules see [the methodology](FINANCIAL_METHODOLOGY.md). Neither these tables nor the historical GIS layer enlarges the reviewed project sample.

### Location evidence and attribution

The [map reproduction guide](docs/CARTOGRAPHY.md) identifies all background layers, geographic scope, preprocessing and attribution. The 673 historical locations are an optional research index and can include the same facilities as the project catalogue.

All project paths and 25 plaza markers are approximate. Published corridor descriptions, traffic studies, road numbers, chainages and localities were matched manually. The core paths use rounded, linked place coordinates from [GeoNames](https://www.geonames.org/), © GeoNames, [India gazetteer](https://download.geonames.org/export/dump/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Coordinates are stored as longitude, latitude. Supplemental traces and their sources are listed in [the public roads note](docs/public-research.md). The geometry serves orientation only.

Three markers have matching published coordinates in the [NHAI tender](https://nhai.gov.in/nhai/Doc/8oct14/RFP%20Telecom%2008%20Oct%202014.pdf#page=47) and [NETC plaza master](https://www.netc.org.in/PDF/netc/Plaza-Master-June-2025.pdf#page=33). Chainages were checked against the project studies.

| Plaza | NHAI row | NETC code and PDF page | Siting check |
| --- | --- | --- | --- |
| Khandi Obri | 204 | 10006, p. 50 | [Km 348.450 on former NH 8](https://www.irbinfratrust.co.in/home/wp-content/uploads/2026/11/IRBIT_03112026211437_ValReport_-_Sept_2026_-_IRB_Infrastructure_Trust-sd.pdf#page=356) |
| Tundla | 283 | 180001, p. 59 | [Km 224.950 on former NH 2](https://www.irbinfratrust.co.in/home/wp-content/uploads/2026/11/IRBIT_03112026211437_ValReport_-_Sept_2026_-_IRB_Infrastructure_Trust-sd.pdf#page=242), rounded to km 225 in the tender |
| Dankuni | 298 | 370021, p. 33 | [Km 646.005 on former NH 2](https://www.irbinfratrust.co.in/home/wp-content/uploads/2026/11/IRBIT_03112026211437_ValReport_-_Sept_2026_-_IRB_Infrastructure_Trust-sd.pdf#page=475) |

“Verified” here means a documentary match. The registers may share an upstream source. No field survey was performed. The NETC host denied direct automated downloads. The check used publicly indexed primary table rows, with an additional [bank-hosted NPCI list](https://www.idfcfirst.bank.in/content/dam/idfcfirstbank/images/fast-tag/NPCI-List-for-Toll-Plazas.pdf#page=2) for Tundla and Khandi Obri. Conflicting kilometre markers at Jojro and differing coordinates at Joya prevented an upgrade. An older published location may predate a move.

## Rebuild and check the data

The editorial inputs are [15 core projects](research/core.json), [seven public road studies](research/public.json) and [three complete plaza replacements plus two source records](research/locations.json). An edit to a replaced plaza belongs in the replacement too. The merge verifies identity and project membership. The catalog is generated locally. No document fetch or credentials are required.

```sh
npm run prepare:data
node scripts/prepare.mjs --check
npm run ingest
```

Run the middle command on its own to test whether a checked-in catalog matches its inputs without modifying it. Before a refresh, record the original publication, page and table, match the legal entity and road section, and retain the reporting period, unit and measurement basis. Have a second reader compare changed cells with the original and investigate conflicting reports. Keep superseded observations by period. Review the generated diff before ingestion.

### Optional source-level verification

[The evidence manifest](research/evidence.json) records file sizes, SHA-256 digests, URLs and source IDs for 18 PDFs and one gazetteer snapshot used during research. The catalog remains the full source register. The repository does not redistribute the source files. Use permitted local copies of the exact editions. If a host replaces a file, review its contents and provenance before changing a digest.

With Python 3.11+ and `pypdfium2==5.13.0`, place the eight files below in one local directory with the indicated names. The [offline verifier](research/verify_tables.py) checks file sizes and digests before parsing each input. It makes no network requests and writes no data.

| Local file | Check |
| --- | --- |
| `nse.pdf` | 28 annual project gross receipts and two monthly Hyderabad receipts |
| `nov.pdf` | 19 plaza electronic collections with both count and amount subtotals |
| `grossNov.pdf` | Ten monthly project observations |
| `maha.pdf` | Six annual plaza observations |
| `grant.pdf` | Four construction grant awards |
| `private.pdf`, `kpmg.pdf` | Hyderabad fee and 126 modelled or disputed rates |
| `tncurrent.pdf` | 24 official one-way rates effective 1 June 2026 |

```sh
python research/verify_tables.py /path/to/local-copies
```

A successful run reports 70 financial facts and 150 rates. The verifier compares the source, subject, metric or vehicle class, date or period, evidence status and amount. It preserves duplicate-year disputes. The older scanned Chennai schedules and the remaining facts, narratives, relationships, coordinates and legal interpretations require human review. Source availability and later corrections depend on the original publishers.
