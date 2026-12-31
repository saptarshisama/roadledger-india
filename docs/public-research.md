# R4 · Government road and expressway research

## Handover

| Field | Record |
| --- | --- |
| Task | R4, public infrastructure research, assigned to the public roads researcher under the research lead. Cutoff 31 December 2026. |
| Work | Seven projects across Delhi, Gujarat, Assam, Meghalaya, Maharashtra and Telangana. Five engineering, procurement and construction projects (EPC) and two hybrid annuity projects (HAM). The supplement contains 22 monetary disclosures, five new organisations, 20 relationships and 21 new sources. |
| Files | [Research records](../research/public.json) and this source ledger. The application uses the [integrated catalog](../data/catalog.json). |
| Checks | The combined catalog passed [server validation](../server/validate.mjs). All 75 supplemental records matched the integrated snapshot, and this ledger links all 21 new sources. Exact paise arithmetic confirmed the 2018 financing plan and the Ghoti approval totals. All seven projects have geographic and statutory evidence. A duplicate JICA ID was caught and fixed before handover. Independent financial review confirmed the corrected bridge amounts, Gazette designation and VK1 figures. |
| Sources | The evidence table below gives direct links and page locators. The JSON also records publication dates when established, periods, retrieval dates, evidence types and extraction methods. |
| Assumptions | Official lengths take precedence over distances inferred from maps. An inauguration supplies a formal opening date only. The statutory owner refers to the national highway as a whole. |
| Limitations | No plaza or tariff records are assigned from these sources. Package accounts, land parcels, cash drawdowns, final settlements and exact routes remain incomplete. |
| Open issues | The Ministry and project company use different cost figures for Package I. The Cabinet approval and later bidding update for the Kaziranga project differ. Package VIII has conflicting length indicators. Details follow. |
| Integration | The supplement reuses `union`, `nhai`, `irb`, `irb-fund`, `nh-act` and `geonames` from the primary catalog. Each `pub-` record belongs once in the integrated snapshot. Repeated ingestion uses the integrated catalog. Never add the supplement again to that snapshot. |
| Next actions | Check signed concession amendments, the Package VIII replacement award, package-level public payment records and updated Assam tender documents. Reconcile project cost scopes before computing any overruns. |

## Evidence by project

All amounts below are in nominal crore rupees unless a source unit is explicitly stated. Dates on inventories identify the reporting snapshot. Figures from different columns or dates can describe overlapping activity.

| Project | Source checks and interpretation |
| --- | --- |
| Dwarka Expressway I | [Rajya Sabha question 1530](https://sansad.in/getFile/annex/260/AU1530.pdf?source=pqars#page=2), annexure row 1, identifies the authority and NH 248BB. [NHAI completed inventory](https://nhai.gov.in/nhai/sites/default/files/mix_file/Completed_01-12-2026.pdf#page=32), p. 32 row 271, gives the award, joint venture, appointed date and 5.9 km scope. The [Prime Minister’s Office announcement](https://www.pib.gov.in/Pressreleaseshare.aspx?PRID=2157281&lang=2&reg=48) confirms the Delhi section’s formal inauguration on 17 August 2025. Costs for the wider Delhi scheme are excluded. |
| Padra–Vadodara I | [NHAI completed inventory](https://nhai.gov.in/nhai/sites/default/files/mix_file/Completed_01-12-2026.pdf#page=32), p. 35 row 293, confirms a 23.74 km hybrid annuity award at ₹2,043. The [Lok Sabha reply](https://sansad.in/getFile/lsapps/loksabhaquestions/annex/188/AU2062_kO29gE.pdf#page=3), p. 3 row 1, reports ₹4,374.64 project cost and ₹2,647.76 expenditure. The fund reports a separate project company cost, discussed below. |
| Jujuwa–Gandeva VIII | The [Gujarat infrastructure brief](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2022/sep/doc2022921106801.pdf#page=4), p. 4, gives a ₹3,208.58 sanction. [Lok Sabha question 2062](https://sansad.in/getFile/lsapps/loksabhaquestions/annex/188/AU2062_kO29gE.pdf#page=3), pp. 3–4 row 8, reports ₹3,820.20 project cost, ₹198.02 spent, contract termination and new bidding. Its sanctioned length of 36 km differs from the 35.4 km between the stated kilometre markers. The [NHAI award inventory](https://nhai.gov.in/nhai/sites/default/files/mix_file/Balance_For_Award_01-Dec-2026.pdf#page=10), p. 10 row 152, identifies the same 35.4 km of remaining works. This is one package. |
| Dhubri–Phulbari | [NHIDCL procurement records](https://www.nhidcl.com/en/node/2984) identify EPC delivery. Compare the [January inventory](https://www.nhidcl.com/sites/default/files/2026-02/nhidcl_projects_status_as_on_31.01.2026_for_website_1.pdf#page=8), p. 8 row 100, and [November inventory](https://nhidcl.com/sites/default/files/2026-12/nhidcl-completed_and_ongoing_projects_status_per_pmp_data_lake_portal_30-11-2026.pdf#page=10), p. 10 row 114. The first gives ₹3,165.99 for the award and combines final sanction and total project cost under one heading. November rounds the award to ₹3,166 and identifies ₹4,997.04 as total project cost. [JICA](https://www.jica.go.jp/english/overseas/india/information/press/2023/20240220_01.html) gives approximately ₹1,946 for its second loan agreement of ¥34,537 million. The data do not establish cash drawn. |
| Ghoti–Palghar | The [Cabinet announcement](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2227984&lang=1&reg=6), project details table, gives ₹2,594.49 civil works and ₹725.89 land acquisition. These sum to ₹3,320.38 approved capital. The actual amount spent remains unknown. |
| Kaliabor–Numaligarh | The [Cabinet approval](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2173561&lang=2&reg=48) covers 85.675 km. Its ₹4,829 civil and ₹622 land components account for part of ₹6,957. The [March bidding update](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2239586&lang=1&reg=1) gives ₹6,956 for 85.6 km. The [December NHAI inventory](https://nhai.gov.in/nhai/sites/default/files/mix_file/Balance_For_Award_01-Dec-2026.pdf#page=10), p. 6 rows 86–87, also lists a separate HAM entry of 85.86 km. These figures have no demonstrated common breakdown. |
| Gudebellur–Mahabubnagar | The [Ministry approval announcement](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2227996&lang=2&reg=3), Appendix I, combines civil works and utilities in ₹1,868.90, and land and other pre-construction items in ₹459.11. Only the ₹3,175.08 total is entered as a standalone monetary fact. |

## Padra–Vadodara financing and ownership

The [2018 financial close announcement](https://www.irb.co.in/home/2018/10/19/irb-infra-achieves-financial-closure-for-3rd-ham-project-in-a-months-span-following-two-successive-closures-last-month/) reports a plan consisting of ₹817 from NHAI, ₹981 from lenders and ₹245 of equity. These reconcile to the ₹2,043 award. The announcement gives 23.40 km. Both NHAI and the fund subsequently report 23.74 km.

The [fund’s asset profile](https://www.irbinvit.co.in/projects/vadodara-kim-expressway-part-of-prestigious-delhi-mumbai-expressway-project/) and [2022–23 annual report](https://www.irbinvit.co.in/Annual_Report%E2%80%932022-23.pdf#page=117) (pp. 13, 18, 117 and 136) distinguish the agreement for share purchase on 13 October 2022 from the transfer of all VK1 shares on 31 October. VK1 became a public limited company on 27 April 2023. The [September 2024 report](https://www.irbinvit.co.in/wp-content/uploads/2024/11/Half_yearly_report_signed.pdf#page=80), PDF p. 80, Annexure B, gives ₹20,940 million for VK1. Dividing by ten gives ₹2,094 crore. It lists the scheduled concession end as 1 April 2037. A footnote links 2 April 2022 to annuity eligibility.

The [September 2026 valuation](https://nsearchives.nseindia.com/corporate/IRBINVIT_29102026150139_ValuationReportIRBInvITFundSd.pdf#page=60), PDF pp. 60–61, reports payment of the full 40% support against an adjusted bid of ₹2,331 crore. The ledger retains the original ₹817 commitment separately. The forecast of ₹1,018 in 21 remaining half-yearly instalments excludes GST, interest and maintenance. No future receipt is treated as realised cash. The fund report, parliamentary reply, bid and indexed bid describe different measures. Their differences cannot establish an overrun or profit.

For all seven national highways, ownership follows [section 4 of the National Highways Act](https://upload.indiacode.nic.in/showfile?actid=AC_CEN_30_42_00002_195648_1517807321068&filename=a1956-48.pdf&type=actfile#page=5). [Gazette notification S.O. 175(E)](https://egazette.gov.in/WriteReadData/2020/215497.pdf#page=2), p. 2 row 562, designates the Vadodara–Panvel expressway as national highway NE 4. Share ownership in a concessionaire and rights over individual parcels require distinct evidence.

## Geography and attribution

All paths use longitude first and are rounded to three decimal places. Length and financial calculations use reported package lengths. The paths show approximate locations and are unsuitable for routing or land boundaries.

- **Highway traces** come from MoRTH via GatiShakti, [India Geodata, National Highways (MoRTH)](https://yashveeeeeeer.github.io/india-geodata/datasets/infra-national-highways/), 2024 edition, accessed 31 December 2026. The catalog credits MoRTH, datta07 and ramSeraph and lists [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) for this collection. The specific file consulted was `GatiShakti_MORTH_National_Highways.geojsonl.7z`. The site distinguishes collection terms from its website licence. Check the source record when refreshing.
- **Town coordinates** come from [GeoNames](https://www.geonames.org/export/), [India gazetteer IN.zip](https://download.geonames.org/export/dump/IN.zip), accessed 31 December 2026, © GeoNames, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Selected points were rounded and joined in corridor order. Town and station locations may differ from a bypass or bridge landing.

| Project | Records used in map order or chainage calculation |
| --- | --- |
| Dwarka I | GatiShakti `gid` 3776, simplified. The mapped segment is shorter than the construction package. |
| Padra–Vadodara I and Jujuwa–Gandeva VIII | GatiShakti `gid` 10229, 10231, 10234 and 10233. Follow the connected lines south from the Vadodara end, taking the starting marker as km 378.740. Estimate positions along the line by cumulative segment distance, scaling longitude by the cosine of latitude. Reverse the sampled sections to display increasing chainage. |
| Dhubri–Phulbari | GeoNames 1272694, 1259749 |
| Ghoti–Palghar | GeoNames 11858171, 1254177, 1262849, 1269106, 1263646, 1260730 |
| Kaliabor–Numaligarh | GeoNames 12470121, 1269469, 1267353, 1275363, 1261142 |
| Gudebellur–Mahabubnagar | GeoNames 8441441, 1264216, 1263518, 1273110, 1264407 |

The researcher checked all 18 gazetteer identifiers against the local India extract. Each sampled highway vertex fell within 65 metres of an input line segment under the same local distance approximation. That test checks the transcription of the baseline. Survey accuracy and current road alignment remain unverified. Raw archives and unredacted project directories are outside this supplement.
