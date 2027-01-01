# Major roads added in phase 3

The supplement adds ten corridor overviews, three public bodies and ten responsibility links. It imports no financial amounts, tolls, traffic forecasts or concessions. The review cutoff is 1 January 2027. Source dates describe the publication rather than a continuous traffic survey.

Each map line is a manually drawn, approximate sequence of regional waypoints. It is useful for exploring the corridor. It cannot establish a driving route, a chainage, a parcel boundary or the length of a journey. Published lengths are stored separately.

| Corridor | Accepted length in km | Evidence and retained limits |
| --- | ---: | --- |
| Delhi–Mumbai | 1386 | [MoRTH, 14 June 2026](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2272639&lang=1&reg=1), Delhi–Mumbai section, gives an approximate planned total. [The 31 December 2026 notice](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2357628&lang=2&reg=48), first four paragraphs, still describes unfinished work in one package and a conditional trial opening. Status is partly operational. |
| Mumbai–Nagpur Samruddhi | 701 | [PIB, 5 October 2026](https://www.pib.gov.in/FactsheetDetails.aspx?Id=151069&lang=1&reg=3), Samruddhi entry, reports the rounded mainline length. [PMO, 5 June 2025](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2134278&reg=48&lang=2), first paragraph, records the inauguration. Earlier sections opened previously. |
| Bengaluru–Mysuru | 118 | [PMO, 12 March 2023](https://www.pib.gov.in/PressReleasePage.aspx?PRID=1906087&reg=48&lang=2), Background, identifies the inaugurated project. [NHAI, 18 July 2023](https://www.pib.gov.in/PressReleasePage.aspx?PRID=1940440&lang=2&reg=48), second body paragraph, repeats that length and the fourth names bypass towns. [A March authority release](https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=1908980&lang=2&reg=48) gives 117 km. The discrepancy is explicit. |
| Delhi–Meerut | 82 | [PIB, 5 October 2026](https://www.pib.gov.in/FactsheetDetails.aspx?Id=151069&lang=1&reg=3), Delhi–Meerut entry, gives the project total and 2021 completion reference. [The package account](https://www.pib.gov.in/newsite/PrintRelease.aspx?lang=2&reg=48&relid=193530) includes the Hapur branch. The mapped principal line and one journey need not equal this total. |
| Purvanchal | 340.824 | [UPEIDA project page](https://upeida.up.gov.in/en/article/the-purvanchal-expressway?brd=1), project-detail bullets, identifies Chand Sarai–Haidaria, the published length and 16 November 2021 inauguration. Salient Features identifies EPC delivery. |
| Bundelkhand | 296.070 | [UPEIDA project page](https://www.upeida.up.gov.in/en/page/bundelkhand-expressway), project-detail bullets, identifies Bharatkoop–Kudrail, length and 16 July 2022 inauguration. The implementation section names EPC. Older planning language remains on the page. |
| Atal Setu | 21.8 | [MMRDA overview](https://www.mmrda.maharashtra.gov.in/en/projects/transport/mumbai-trans-harbour-link/overview), Project Information and Present Status, separates the 12 January 2024 inauguration from public opening on 13 January. [FAQ p. 1](https://mmrda.maharashtra.gov.in/sites/default/files/2024-04/faq_atal_setu_15-03-2024_final_1_1.pdf#page=1), questions 1 and 3, identifies Sewri–Chirle and the approximate total. Rounded sea and land figures are not added. |
| Eastern Peripheral | 135 | [NHAI magazine p. 6](https://nhai.gov.in/nhai/sites/default/files/RajmaargJanFeb2020.pdf#page=6), Eastern Peripheral article, gives the length, Haryana–Uttar Pradesh route and inauguration date. [PMO, 27 May 2018](https://www.pib.gov.in/PressReleasePage.aspx?PRID=1533604&reg=48&lang=2), opening paragraph, independently confirms both. |
| Dwarka | Omitted | [PMO, 17 August 2025](https://www.pib.gov.in/newsite/erelcontent.aspx?lang=2&reg=48&relid=274793), Background, separately describes the Delhi and Haryana sections. Rounded section lengths are not converted into an exact total. Package I overlaps the existing detailed study. The recorded opening marks the later Delhi inauguration. |
| Raipur–Visakhapatnam | 464 | [MoRTH, 28 January 2026](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2219527&reg=48&lang=2), first paragraph, gives the programme length. Its construction account supplies no confirmed whole-corridor opening. [The later NHAI release](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2322232&lang=2&reg=48), Arogya Van paragraph, confirms NH-130CD and Koraput. |

## Responsibility evidence

UPEIDA's pages support its project role for both Uttar Pradesh expressways. MMRDA's overview states that Maharashtra assigned it project ownership and implementation. This does not establish individual land titles. NHAI's project publications identify its role on Bengaluru–Mysuru, Eastern Peripheral, Delhi–Mumbai and Raipur–Visakhapatnam. The existing parliamentary source `pub-dwarka` supports the Dwarka authority link.

[NHAI's 1 December 2026 inventory, physical p. 43, item 645](https://nhai.gov.in/nhai/sites/default/files/mix_file/Under_Implementation_01-Dec-2026.pdf#page=43), describes a connection to Samruddhi Mahamarg of MSRDC. It corroborates the named corporation's association. The VME connecting spur is a separate project and is excluded. No new collector or staffing vendor is assigned.

The Delhi–Meerut record has no new authority relationship because the accepted corridor summary does not independently establish the complete current contractual assignment.

## Source availability

The research used original PIB, UPEIDA, MMRDA and NHAI publications. Actual HTTPS GET checks returned 200 with the expected HTML or PDF content types for the core pages. NHAI also timed out on one retry before a subsequent download succeeded. Source availability can change. A successful response does not establish that the publication is current.

The MSRDC apex and www hostnames and the Maharashtra economic survey hostname returned TLS certificate name mismatches from this machine. Those URLs were excluded from the supplement. No certificate checks were bypassed. NHAI's inventory supplies the accepted MSRDC corroboration.

## Handover

1. **Task** · Add major roads with primary sources for the deployed map.
2. **Work** · Ten corridor records, three organisations, ten relationships and eighteen sources.
3. **Files** · [Structured supplement](../../research/phase3/roads.json) and this report. Temporary evidence belongs under `.tmp/phase3/research`.
4. **Checks** · The integrated catalogue passed the existing validator with 32 projects, 131 sources, 43 organisations and 174 relationships. Independent audit is reviewing original values and dates separately.
5. **Evidence** · The table links the relevant original publication, section or physical page for every length and opening.
6. **Assumptions** · Regional waypoints approximate the published connections. Models outside explicitly documented EPC cases remain labelled as corridor overviews.
7. **Limits** · No new current fares, finances, field measurements or current staffing appointments. Mixed opening and construction periods remain explicit.
8. **Open issues** · Bengaluru's 117/118 km discrepancy, incomplete Delhi–Mumbai sections and unconfirmed Raipur whole-road opening. Availability failures remain operational observations.
9. **Integration** · Append each array once and use the new review cutoff. Do not add corridor lengths or financial scopes to overlapping package studies. Keep maps approximate.
10. **Next steps** · Review package contracts, authoritative alignment data and newer dated operating notices before expanding the financial or navigation claims.
