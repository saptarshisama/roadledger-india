# T6 · Independent toll register review

**QA sign-off — passed for the local historical research viewer.** All four reported issues passed retesting. No blocking issues remain within this UI review. The checks establish no new current toll amount or on-site staffing appointment.

## Scope and evidence

The QA reviewer tested the compiled Windows viewer from 31 December 2026 at 21:47:40 UTC against an isolated copy of `.tmp/phase2/candidate.sqlite`. The retest used the 21:52:51 UTC build (`index-OBPeTdHh.js`, `index-inyYkDXR.css`) with a separate copy of `.tmp/phase2/final.sqlite`. Both copies passed SQLite integrity and foreign-key checks. The stored JSON and the response from `/api/catalog` matched `data/catalog.json`. Both databases contained the same payload with SHA-256 `9d95bffe010a2bfd1698570a3d0577baa242c602d641194202a23796ec311d12`.

The review used [the phase plan](PLAN.md), [national rate research](national-rates.md), [collection evidence](collection.md), the local catalogue and browser-visible source links. Headless Chrome ran with touch and mobile viewport emulation on loopback. The completed checks recorded no external requests, page exceptions or HTTP errors. The reviewer verified that port 4286 closed after testing.

## Results

| Journey | Observed result |
| --- | --- |
| Mobile navigation | Opened the menu and tapped all three register sections. The active section matched the displayed content. The 28-plaza register narrowed to four official schedules in date, four historic document sites, four entry and exit sites, eight historical agency sites and 20 archive links. These counts overlap. |
| Brijghat | Matched all 19 vehicle and amount pairs across the two tender years and archived table. Each document opened its correct evidence. The three historical remittances were labelled contractual obligations with payment unconfirmed. |
| Collection roles | The five Brijghat role dialogs linked to the expected documents. The company profiles distinguished IRB Hapur Moradabad Tollway's collection rights, IRB Infrastructure Developers' disclosed systems role and MEP's historical appointments. The plaza page left the current staffing contractor unverified. |
| Historical archive | Loaded all 712 stations in batches. All seven vehicle selections and fare counts matched the catalogue. Of 4,984 displayed cells, 165 remained unavailable. Bagodara LCV retained ₹37.50. All seven Nivedita Setu prices were unavailable and Back restored the search. |
| Hyderabad ORR | Checked 48 displayed fees across four routes, both directions and six vehicle classes, including codes 1A and 4A. Prices, source pages, row codes and column codes matched. The exit list excluded the entry. The lookup identified FY 2024–25 as historical. |
| Price and staffing safeguards | All 28 plaza pages opened at 360 pixels wide. Only the four Chennai plazas offered the flat trip calculator. The remaining 24 carried staffing caveats. Dankuni showed disputed model prices. |
| Layout and accessibility | Tested nine views across 320, 360, 390, 440, 441, 768, 1,024 and 1,440 CSS pixels. No horizontal page overflow appeared in 72 combinations. Automated axe checks using WCAG 2.0 and 2.1 A/AA tags reported no violations on the register, Brijghat, archive or ORR views. |

## Findings and retest

| Severity | Initial failure | Retest result |
| --- | --- | --- |
| Medium | Pasting `NETC 193001` found no results. Searching for `193001` in the explorer included Joya alongside Brijghat under plazas. | Passed. All 20 codes, both bare and prefixed, returned exactly the correct plaza in both search boxes. Each of the 40 explorer searches also selected the plaza tab. |
| Medium | ORR entry 5, exit 2 and the heavy construction class split the ₹360 answer across lines at six tested widths. | Passed. The complete amount stayed on one line at all eight widths, including 320 pixels. |
| Low | Brijghat revenue terms said “The SPV collects tolls”, which could suggest a confirmed staffing role. | Passed. All six affected plaza pages now describe the concession company's right to collect. |
| Low | Searching `TIS 31` included seven other IDs beginning with 31. Clearing the archive filters retained the selected vehicle. | Passed. The exact label returned one record linked to Brijghat. Clear filters restored Car/Jeep/Van. |

## Handover

**Files and integration.** The review contributes `docs/phase2/QA.md`. Scripts, screenshots, database copies and build copies remain disposable under `.tmp/phase2/qa`. The reviewer made no application or catalogue changes.

**Assumptions and limits.** The local catalogue was the reference for display fidelity. The checks did not authenticate publications, establish present-day prices or certify accessibility. A single-edition copy was used. Browser emulation does not cover physical devices and other browser engines.

**Next actions.** The release owner should confirm the two-edition migration and compare the packaged assets and active payload with the retested build. The release ZIP is outside this UI sign-off.
