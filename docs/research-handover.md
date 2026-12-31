# Research handover

## 1. Task identifiers

R1–R3 cover government and corporate evidence, concession economics, tariff data and location checks. The programme director assigned R4 to the separate public roads researcher. Its [handover and evidence table](public-research.md) supplement this one.

## 2. Work completed

The core contains 15 projects, 28 plazas, 33 organisations, 111 relationships, 104 monetary disclosures, 174 rate observations and 53 source records. It covers ten national highway toll concessions, Hyderabad's ring road, two Chennai state highway phases and two hybrid annuity approvals. The location review adds two source records and replaces three existing markers. R4 adds seven projects and no new plazas.

The combined edition checked on 31 December 2026 UTC contains 22 projects across 13 states and union territories, 28 plazas, 38 organisations, 131 relationships, 126 monetary disclosures, 174 rates and 76 source records. Source records can cite different tables in the same publication.

## 3. Files

I prepared the core catalog, retained by the integration lead as [research/core.json](../research/core.json), the [location evidence](../research/locations.json), [original-file manifest](../research/evidence.json), [offline verifier](../research/verify_tables.py), [source guide](../DATA_SOURCES.md) and this handover. The integration lead maintains the merge script and [generated catalog](../data/catalog.json). The R4 researcher maintains [public.json](../research/public.json).

## 4. Tests and review

- Server validation passed for the core records and merged location replacements. The final `node scripts/prepare.mjs --check` matched the generated catalog, including the revised R4 inputs.
- Recomputed byte counts and SHA-256 digests for all 19 manifest entries against the local review copies. Every listed source ID resolved in the merged edition.
- The offline verifier matched **70 facts and 150 rates** from eight PDFs. It checked all six vehicle classes against both totals for 19 electronic collection rows. A deliberate change to an annual gross receipt failed the comparison. A separate zero-byte input failed before parsing. Both probes used temporary files.
- The independent auditor reviewed numerical claims, tariff tables, dates, role assignments and source references. Corrections included an explicit NH 48 cross-reference, a misleading opening-date sentence, a stale coordinate note and physical PDF locators for West Coast and Hyderabad. I rechecked the original page indices. The older Chennai scan required a visual second reading.
- As research lead I spot-checked all seven R4 projects, including 14 monetary rows. These covered the [Delhi award](https://nhai.gov.in/nhai/sites/default/files/mix_file/Completed_01-12-2026.pdf#page=32), [Gujarat costs and expenditure](https://sansad.in/getFile/lsapps/loksabhaquestions/annex/188/AU2062_kO29gE.pdf#page=3), [annuity forecast](https://nsearchives.nseindia.com/corporate/IRBINVIT_29102026150139_ValuationReportIRBInvITFundSd.pdf#page=61), [bridge loan](https://www.jica.go.jp/english/overseas/india/information/press/2023/20240220_01.html), and approvals for [Maharashtra](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2227984&lang=1&reg=6), [Assam](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2173561&lang=2&reg=48) and [Telangana](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2227996&lang=2&reg=3). The figures matched on the stated bases.

## 5. Sources consulted

[The source guide](../DATA_SOURCES.md) links the Act, NHAI records, Tamil Nadu notices, parliamentary answers, IHMCL tables, company financing releases, exchange filings, valuation studies and geographic datasets. Each material record carries source IDs. The catalog supplies direct links, locators, dates where established, reporting periods, extraction methods and qualifications.

## 6. Assumptions

Use one record per reported section or package, with stable IDs across editions. Keep original scheduled concession dates visible where extensions are unresolved. Store nominal INR crore and rupees per standard crossing separately. Preserve the reporting entity, financial period, scope and confidence of each amount. Use published lengths in preference to map distances. Missing amounts have no numeric value.

## 7. Known limitations

This sample overrepresents one infrastructure group. Most plazas lack a verified official fee schedule. Only the four Chennai plazas have official dated single-trip rates in this edition. Model years cannot establish enforceable tariffs. All paths and 25 plaza markers are approximate. Three coordinate matches are documentary checks and may share a common source. NETC restricted direct automated downloads. Access to external hosts can change. The local source files are outside the repository, and the digest manifest covers a subset of the source register.

## 8. Outstanding issues

The available documents leave unresolved premium-payment disputes, extension outcomes, the duplicate-year Dankuni rates, the April–May 2026 Chennai tariff gap, and differences in certain package cost bases. Many records lack actual grant transfers, debt draws, maintenance outlays, toll collection subcontracts and escrow distributions. No general taxpayer return or net profit can be established from the available receipts.

## 9. Integration requirements

Maintain source IDs and subject IDs when revising the inputs. Edit the three complete plaza replacement rows alongside any changed core counterparts. Run `npm run prepare:data`, inspect the diff, check the source tables, then run `npm run ingest` and the application tests. Keep modelled and disputed rates out of payable-price calculations. Keep annual project figures, monthly reports and plaza transactions distinct.

## 10. Recommended next actions

Prioritise dated fee notifications and exact collection contracts for the 20 modelled plazas. Obtain amendments, payment certificates and escrow reports before extending money-flow calculations. Add independent concession groups and directly operated public roads. Preserve old editions and recheck source digests, names, package boundaries and effective dates before every refresh.
