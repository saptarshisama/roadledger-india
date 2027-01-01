# Phase 3 independent review

**Approved for the reviewed catalogue, source-check boundaries and interaction changes.** This review used the candidate at port 4290 with catalogue digest `b5989d0105f2d1c5eadf1fada108e88922be1b35f8dfa2e7b43cdd0a88f266cc`. Final hosted deployment and repository CI remain the director's release checks. The source request invalidator was also reviewed after its correction.

## Baseline

On 1 January 2027, independent Chrome checks opened the deployed version at [RoadLedger](https://roadledger-india.onrender.com/). Desktop screenshots used 1,440 × 900 CSS pixels and the phone screenshot used 390 × 844. The warm Render service delivered the page and map in 1.57 seconds from this Windows machine. This includes the harness's network-idle wait and font readiness. It is a diagnostic sample, with no guarantee for a cold Render instance or other networks.

The largest transferred resource was terrain shading at 1,533,454 bytes. Other observed transfers were about 230 kB for the compressed atlas, 110 kB for JavaScript, 66 kB for the catalogue and 27 kB for archived locations. Three trusted 60-move mouse drags took 2.81–3.24 seconds. Measured animation-frame gaps had medians of 40–50 ms and 95th percentiles of 60–80 ms. Five search samples reached the next frame in 39–103 ms. No uncaught page errors occurred. The first synthetic-input experiment was discarded because artificial pointer events cannot establish native pointer capture.

The reproducible harness, full diagnostic output and screenshots are local review artifacts under `.tmp/phase3/audit/`. They are excluded from the repository. Compare the candidate using the same browser, viewport and trusted gestures before claiming an improvement. Page timing combines network, browser and test overhead. Pan timing concerns the displayed map after network activity has settled.

## Official source checks

The following checks are independent readings of the original publications. Several sources share the same publisher. No second publisher or field survey is implied.

| Corridor | Independently checked evidence | Treatment |
| --- | --- | --- |
| Delhi–Mumbai | [MoRTH through PIB, 14 June 2026](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2272639&lang=1&reg=1), Delhi–Mumbai subsection | The planned approximate length is 1,386 km. Descriptions of individual openings do not establish the whole corridor as open. |
| Samruddhi | [PIB factsheet, 5 October 2026](https://www.pib.gov.in/FactsheetDetails.aspx?Id=151069&lang=1&reg=3), expressways subsection, and [5 June 2025 inauguration release](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2134278&reg=48&lang=2) | The published length is 701 km. A phase opening in 2022 and the later inauguration have different scopes. |
| Bengaluru–Mysuru | [NHAI through PIB, 18 July 2023](https://www.pib.gov.in/PressReleasePage.aspx?PRID=1940440&reg=48&lang=2), second paragraph, and [12 March inauguration](https://www.pib.gov.in/PressReleasePage.aspx?PRID=1906087&lang=2&reg=48) | Both describe 118 km on NH 275. A [29 March release](https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=1908980&lang=2&reg=48) says 117 km. Preserve the reported basis and discrepancy. |
| Delhi–Meerut | [PIB factsheet, 5 October 2026](https://www.pib.gov.in/FactsheetDetails.aspx?Id=151069&lang=1&reg=3), expressways subsection | The 82 km is a published project length, with package and branch scope. It is not a measurement of the schematic line to Meerut. |
| Purvanchal | [UPEIDA project page](https://upeida.up.gov.in/en/article/the-purvanchal-expressway?brd=1), project details and salient features | The source gives 340.824 km, inauguration on 16 November 2021 and EPC implementation. |
| Bundelkhand | [UPEIDA project page](https://www.upeida.up.gov.in/en/page/bundelkhand-expressway), access-controlled project section | The source gives 296.070 km and inauguration on 16 July 2022. |
| Atal Setu | [MMRDA overview](https://www.mmrda.maharashtra.gov.in/en/projects/transport/mumbai-trans-harbour-link/overview), project information and present status | The source gives approximately 21.8 km, MMRDA ownership and implementation, inauguration on 12 January 2024 and traffic opening on 13 January. Do not sum the rounded sea and land components. |
| Eastern Peripheral | [PIB inauguration release, 27 May 2018](https://www.pib.gov.in/PressReleasePage.aspx?PRID=1533604&lang=2&reg=3), opening paragraph | The source independently supports 135 km and that day's inauguration. The NHAI magazine reference will also be checked. |
| Dwarka | [PIB release, 17 August 2025](https://www.pib.gov.in/newsite/erelcontent.aspx?lang=2&reg=48&relid=274793) | The release records the Delhi-section inauguration. Package lengths must not silently become a whole-corridor total. |
| Raipur–Visakhapatnam | [MoRTH through PIB, 28 January 2026](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2219527&reg=48&lang=2), opening and concluding project paragraphs, and [Odisha NHAI release, 12 October 2026](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2322232&lang=2&reg=48) | The construction report gives 464 km. Completion dates were projections. The later release confirms NH 130CD and does not establish through-opening. |

The NHAI January–February 2020 magazine was independently downloaded and extracted. Physical page 6 agrees with the Eastern Peripheral length, states and opening date. [The December 2026 inventory](https://nhai.gov.in/nhai/sites/default/files/mix_file/Under_Implementation_01-Dec-2026.pdf#page=43), physical page 43 item 645, identifies Samruddhi as MSRDC's road while describing a separate spur. The spur's quantities were excluded. [MoRTH's highway list](https://morth.gov.in/sites/default/files/Details-of-National-Highways-as-on-31.03_1.pdf#page=42) supports NE 2 for Eastern Peripheral. The checked [Delhi–Vadodara trial notice](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2357628&lang=2&reg=48) preserves the distinction between an interim trial and completed construction. The Maharashtra economic survey URL failed certificate-name validation and was excluded. No TLS restriction was bypassed.

## Candidate results

The independent road checks passed two tests against the supplement and integrated catalogue. All nine published length strings, seven recorded opening dates and ten record identities matched their qualified source readings. Dwarka's total length remains omitted. A direct comparison with the preceding committed catalogue confirmed all 133 financial facts, 174 flat tariff observations, 718 historical schedules and the one route matrix were unchanged.

The independent source-health and existing HTTP suites passed 14 tests. Code review covered fixed source identifiers, edition selection, method and query validation, DNS checks, the address pinned into the TLS connection, same-origin HTTPS redirects, HEAD-only requests, bounded concurrency, queue limits, timeouts and caching. Requests cannot supply an arbitrary destination. A live UPEIDA check returned HTTP 200 and reachable. A live PIB check returned HTTP 401 and inconclusive, although the publication was readable through an ordinary browser request. This distinction is appropriate. Availability checks cannot certify new content, fee validity or actual payments.

The independent browser checks passed the following journeys with no uncaught page errors.

- Zoom, reset, double-click and grouped toll markers changed the viewport as expected. The initial overview displayed eight toll groups. A filtered Samruddhi result fitted the map and opened its detailed record.
- A generated share link restored the same map transform. An invalid coordinate and zoom link fell back to the normal overview. The link describes a viewport, with no implied navigation route.
- Twenty-eight combinations of four views and seven widths from 320 to 1,440 CSS pixels had no document or main-content horizontal overflow. Visual inspection at 320 pixels confirmed that the refresh and navigation buttons were visible and usable.
- Chrome touch emulation doubled the zoom when the two-finger distance doubled. The geographic anchor error was below 0.0001 projected units. Moving both fingers 25 by 20 pixels moved the displayed map by the same amount. These checks used trusted Chrome DevTools touch input.
- Reachable, unavailable, inconclusive and failed source-check responses all produced the corresponding interface messages. A checked link did not relabel a figure as newly reviewed.
- A pinned previous-edition browser fixture containing 22 roads refreshed to the current 32-road edition. The snapshot query parameter was cleared and the map transform was preserved. An unsuccessful update retry left the current data and map available.

SourceCard's first request invalidator covered source ID and snapshot ID. The independent review identified that Render rebuilds can reuse snapshot 1 while changing a source URL. The director added the URL to the invalidator. The reviewed counter now also invalidates on cleanup, preventing late responses from assigning a check to a changed source. This last correction was reviewed in source code. The director's final compiled regression run covers the release build.

## Performance observations

The same trusted 60-move drag harness on the candidate took about 0.61 seconds per trial, compared with 2.81–3.24 seconds on the deployed baseline. Candidate frame gaps had a median of 10 ms and a 95th percentile near 10.1 ms. All three trials completed without long tasks or page exceptions. Search samples were 28–59 ms. They produced different result counts because coverage grew from 22 to 32 roads. These measurements concern one Windows Chrome environment and are unsuitable as a device-wide frame-rate guarantee.

Independent byte comparison confirmed that the 1,280 × 1,280 terrain images have identical RGBA values. The source PNG is 1,533,154 bytes and its WebP replacement is 807,340 bytes, a reduction of about 47 percent. The local candidate loaded in 0.77 seconds in this harness. It cannot be compared directly with the remote baseline's page readiness because the network and server locations differ. The source-check cache and external publisher latency are separate from map rendering.

## Handover

1. **Task.** Independent review of the phase 3 road expansion, map, refresh behaviour and source availability checks.
2. **Completed work.** Verified the new nonfinancial claims, preserved observation sets, reviewed source-request boundaries and exercised the candidate on desktop and phone layouts.
3. **Files.** This report and `tests/audit/phase3-roads.test.mjs`. Diagnostic scripts, screenshots, source copies and JSON results are ignored local artifacts under `.tmp/phase3/audit`.
4. **Tests.** Two new road evidence tests and 14 source-health or HTTP tests passed independently. Browser journeys and the repeated gesture diagnostics above passed. Global test totals belong to the director's final run.
5. **Sources.** Official publications linked in the evidence table, the two NHAI PDFs, the checked input supplement, integrated catalogue and application source. Several readings share one underlying publisher.
6. **Assumptions.** Published lengths retain their stated project scope. Opening dates can describe a stage. All new road lines are schematic and carry approximate precision.
7. **Limits.** No field survey, physical mobile device, manual screen-reader session, concurrent load certification or present-day tariff verification. The latest-data button retrieves a published reviewed edition. Link checking does not import financial revisions.
8. **Findings.** The Bengaluru length discrepancy was retained. An economic-survey link with a certificate mismatch was excluded. The source URL was added to the asynchronous result invalidator. No remaining blocker was found within the reviewed scope.
9. **Integration.** Run the final browser and backend suites, preserve the catalogue digest, then verify the hosted build and source-check endpoint. The independent comparison used the candidate build on port 4290. Later asset caching and deployment packaging checks remain with the director.
10. **Next actions.** Monitor source availability without inferring that an automatic failure means a document is absent. Review newly published figures before importing them. Repeat the gesture measurements on physical phones and under slower networks as coverage expands.
