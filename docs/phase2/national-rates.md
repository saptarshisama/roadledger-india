# T1 · National highway fee evidence

The 31 December 2026 UTC review matched all 20 national highway sites to a public IHMCL directory and found six usable NHAI tender fee schedules at four localities. These are historical records. No new current-year national single-journey price passed the direct publication check.

## Direct official schedules

| Document | Tender issued | Period in table | Single-journey rows | Local file and physical page |
| --- | --- | --- | --- | --- |
| [Brijghat](https://nhai.gov.in/nhai/Doc/19nov14/RFP%20Brijghat%2019%2011%202014.pdf#page=36) | 2014-11-19 | FY 2014–15 | 6 | brij-2014.pdf, p. 36 |
| [Brijghat](https://nhai.gov.in/nhai/Doc/6nov15/RFP%20Brijghat.pdf#page=37) | 2015-11-06 | FY 2015–16 | 6 | brij-2015.pdf, p. 37 |
| [Dankuni](https://nhai.gov.in/nhai/Doc/25sep17/RFP%20dankuni.pdf#page=40) | 2017-09-25 | FY 2017–18 | 6 | dankuni-2017.pdf, p. 40 |
| [Dankuni](https://nhai.gov.in/nhai/sites/default/files/2020/RFP-Dankuni.pdf#page=42) | 2021-08-16 | FY 2021–22 | 6 | dankuni-2021.pdf, p. 42 |
| [Tundla](https://nhai.gov.in/nhai/Doc/31dec13/TUNDLA%20RFP%2030%2012%2013.pdf#page=35) | 2013-12-30 | December 2013 tender · effective dates unstated | 6 | tundla-2013.pdf, p. 35 |
| [Khandi Obri](https://nhai.gov.in/nhai/Doc/24oct11/Fee%20rate%20-%20Khandi%20Obri.pdf#page=1) | Unstated | Undated tender annex · effective dates unstated | 7 | khandi.pdf, p. 1 |

The [fee records](../../research/phase2/national-rates.json) preserve one-way rupees per vehicle. The ordinary one-way price appears in Schedule I column (3), except Khandi Obri where the sheet labels it “Single journey”. No return, monthly or local commercial discounts were transcribed. Tender dates come from the first page. Fiscal-year windows represent the printed year from April through March. No validity dates are assigned from a file path, notification date or tender date alone. No tender by itself identifies a successful bidder or a cash receipt.

- **Brijghat** used km 88.500 on NH 24 for Hapur to Garhmukteshwar. The catalogue's later project record uses km 90.661 and the archived TIS entry uses another chainage. Treat these as local history. The original fifth class repeats HCM. The transcription preserves the category without expanding it to an inferred extra class.
- **Dankuni** is identified at km 646.005 on NH 2. The 2021–22 official one-way amounts agree with the [March 2022 TIS copy](https://github.com/geohacker/toll-plazas-india/blob/41ca1b53583f999fa697003b4610568e443ef570/data/01-03-2022/raw.json) at ID 279 after mapping the combined machinery and four-to-six-axle row to two separate classes. Keep the two disclosures separate. Neither resolves the competing 2026–27 estimates.
- **Tundla** is named at km 225.000 on the tender cover. The older notification cited by Schedule I supplies no validity window for these amounts. **Khandi Obri** is identified at km 348.450 on the Kherwara–Ratanpur section of NH 8. Its separate HCM/EME category differs from the four-to-six-axle row.
- **Jojro** has conflicting [fee sheet](https://nhai.gov.in/nhai/Doc/24oct11/Fee%20rate%20-%20Jojro%20ka%20Kheda.pdf) and [draft Schedule I, p. 61](https://nhai.gov.in/nhai/Doc/24oct11/RFP-Jojro%20ka%20Kheda.pdf#page=61) figures. The draft lacks a completed notification reference. The historic locality at km 163.650 differs from the current project study at km 184.020. Both proposed fee sets are excluded. The [Joya invitation](https://nhai.gov.in/nhai/Doc/21apr17/NIT%20Joya.pdf) is a call for bids without a vehicle tariff table.

## Station identity and scope

The [IHMCL directory page](https://ihmcl.co.in/nh-toll-plaza/) was updated on 7 July 2026 and links to [the official list](https://ihmcl.co.in/wp-content/uploads/2026/07/NH-Fee-Plazas-5.pdf). No separate effective date appears on the list. [Twenty mapped records](../../research/phase2/national-stations.json) preserve serial number, physical page, NETC plaza code as text, state, district, highway and the published station name. The reviewer checked name, state and highway section together. These IDs do not replace TIS archive IDs.

| Sites | IHMCL pages and serials | Direct historical fee sheets found |
| --- | --- | --- |
| Khedi (Bandanwara), Lambiya Kalan, Jojro Ka Kheda, Khandi Obri | p. 6 rows 412, 411 and p. 1 rows 22, 24 | Khandi Obri. Jojro held out. |
| Brijghat, Joya, Tundla, Gurau | p. 3 rows 185, 186, 173, 174 | Brijghat and Tundla |
| Narwana, Badopatti, Chaudhariwas | p. 4 rows 245–247 | None confirmed |
| Tamalwadi, Yedashi, Pargaon, Padalshingi, Maliwadi | p. 7 rows 517–521 | None confirmed |
| Belekeri, Holegadde, Shirur | p. 10 rows 718–720 | None confirmed |
| Dankuni | p. 11 row 791 | Dankuni |

The source spells Badopatti as Bado patti and Holegadde as Holgegadde. The IHMCL Solapur–Yedeshi entries list 65 (old 9), whereas the project record lists NH 52. The names, state and section agree. Both highway descriptions remain visible without a forced resolution.

## Current-price search

The former NHAI TIS website timed out. [Rajmargyatra](https://rajmargyatra.nhai.gov.in/ataglance) loaded and its public selector recognised Narwana, Khedi and Tundla. None of these trials displayed an amount. A public fee-detail request for Narwana returned HTTP 200 with application code 430, a failure message and no payload. The selector trials cover three stations. There is no basis for treating the entire public service as unavailable. No authentication, identity substitution or attempts to bypass a restriction were used.

The [July 2026 secondary archive](https://github.com/ForceGT/india-toll-plazas/blob/4c65db5c43094237d8c272ac5a3aaf8d231739b5/data/sources/nhai.json) is normalised. It contains inconsistent location labels, a future Khedi start and older windows for the Solapur pair. No price or contractor was promoted from this copy. Public directory inclusion, earlier fee schedules, bid offers and study estimates cannot establish present payable fees.

## Reproduction

Place the six PDF copies in the table above and the IHMCL list as `ihmcl.pdf` in a private input folder. Use Python with pypdfium2 5.13.0. The offline check reads reviewed SHA-256 digests before extracting one-way price columns by coordinates, matching class order, dates and site IDs and checking directory row fields.

```sh
python research/phase2/national_verify.py .tmp/phase2/national
```

## Handover

| Field | Record |
| --- | --- |
| Task | T1, national fee schedules and identity checks |
| Work | Matched 20 NETC codes and transcribed six historical one-way schedules. Forwarded the signed Kaithal and Hapur agreements to the collection researcher. |
| Files | [Rates](../../research/phase2/national-rates.json), [stations](../../research/phase2/national-stations.json), [offline verifier](../../research/phase2/national_verify.py) and this note. Local originals stay under the ignored research folder. |
| Verification | All 37 one-way values passed independent review and coordinate extraction, with 24 dated and 13 undated observations. Four deliberate edits to amount, date, site and class were rejected. All 20 directory rows matched. A checker initially missed the parenthesis at the end of Pargaon’s district field. The corrected field delimiter passed all rows. |
| Sources | Official documents in the two tables above. The old TIS archive was reviewed separately. |
| Assumptions | A station name, section and state establish a documentary association. They do not prove an unchanged physical location. |
| Limits | Lack of current official schedules, contradictory Jojro sheets, changed locations and conflicting road identifiers. |
| Open issues | Seek dated current revisions for the 20 sites and a signed notification clarifying Jojro. |
| Integration | The director owns import. Preserve all six schedules as historic only. Never use these tables in current price filters or calculations. |
| Next steps | Obtain NHAI regional fee circulars, local-language newspaper notices and supporting issuer orders with exact start/end dates. Repeat source and independent checks for each vehicle class. |
