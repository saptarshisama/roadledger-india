# Q5 technical release review

**Local release approved for the reviewed edition of 31 December 2026.** The browser, API and SQLite store agree on the record model and units. The financial presentation defects raised during this review were corrected and retested. Approval covers a single-machine research viewer and the specified evidence sample. Public deployment, container execution and assurance on the publishers' accounts remain outside this decision.

The canonical catalogue SHA-256 was `ec376508b839bbc98e92011aef1dd920eb65d319a5400e88b4888d2a8ebc2663`. The default release database contained one matching edition. For a different digest repeat the evidence and release checks.

## Accountability

The engineering lead reviewed the director's integration, user interface, financial calculations, editorial changes and operational scripts. The same engineering lead authored the original database, API, backup and container configuration. The independent auditor separately reviewed those components and wrote adverse-data and financial tests. [QA](../QA_REPORT.md) and [security](../SECURITY_REPORT.md) record that separate review. The director owns final release and browser-suite results.

## Cross-system findings

| Finding | Risk and owner | Resolution verified in the rebuilt application |
| --- | --- | --- |
| FIN-01 | High. Product grouped all borrowing with private money. The Dhubri–Phulbari JICA loan to the Ministry of Finance appeared under private investment. | Sponsor commitments, loans, public support and spending now occupy separate sections. The ₹1,946 crore estimate appears only under borrowing, with its lender and second-tranche qualification. Padra's ₹981 crore financing remains separate from ₹245 crore in equity. A new browser test covers both cases. |
| QF6 | Medium. Audit identified that expressway classification alone could obscure a documented national-road relationship. | The taxpayer view checks the recorded Union owner as well as road category and qualifies the general rule. The national explanation appeared for Padra and Dwarka. Chennai Phase II retained the state-road qualification. |
| Earlier integration issues | Engineering flagged a React ref type error, numeric-zero fallback and search normalization. Product owned the changes. | The corrected TypeScript check passed. Shared data rows use a nullish fallback and search preserves Unicode letters, numbers and combining marks. |

No release-blocking issue remained in the reviewed local scope. The evidence release continues to include explicit disputes and historical estimates.

## Checks performed by engineering

The final checks used Windows, Node 22.11.0 and the built-in SQLite module. Synthetic tests create isolated databases. A separate service check exercised the real catalogue through loopback HTTP.

| Check | Result |
| --- | --- |
| `node scripts/prepare.mjs --check` | The merged research packages reproduced the reviewed catalogue exactly. It included 22 projects, 28 plazas, 38 organisations, 131 relationships, 126 financial facts, 174 rates and 76 source records across 13 states and union territories. |
| `node node_modules/typescript/bin/tsc --noEmit` | Passed after integration. An earlier sandbox path error prevented Node from loading. A normal-permission run and the final local rerun both passed. |
| `node --experimental-sqlite --test --test-reporter=spec tests/backend/*.test.mjs tests/audit/*.test.mjs tests/ui/*.test.mjs` | 65 passed, zero failed and zero skipped, including nested checks. |
| Independent SQLite import, replay, backup and query of the copy | Matching digest on replay and backup, 519 evidence-bearing rows, 826 citation links and zero uncited rows. A separate integer conversion agreed with all 126 fact values and 174 tariff values in paise. |
| `node --experimental-sqlite tests/audit/service-check.mjs` | All seven collections and 164 detail lookups matched the input. Health, snapshot, JS, CSS, SVG, PNG and reference JSON checks passed. |
| Targeted headless Chrome regression on the rebuilt app | At 360 × 800, Dhubri, Padra, Dwarka I and Chennai II passed the applicable sponsor, debt, payer and national-rule checks. No horizontal main-content overflow or uncaught page errors on those four views. |
| Product and operational review | Inspected desktop and phone captures, map and list navigation, evidence dialogs, scenarios, comparison selectors, version-pinned downloads, the refresh and portable packaging scripts and the GitHub Actions workflow. |

In the last service run, a fresh import took 57.7 ms and replay took 20.8 ms. The catalogue response was 192,243 bytes. Twenty warm single-client requests per endpoint gave a median of 2.05 ms for the catalogue, 2.07 ms for a project query and 1.04 ms for a plaza bounding box. These measurements describe one workstation. They provide no concurrency or availability guarantees.

## Financial and schema decision

- The new `awardCost` metric is consistent across the editorial contract, validator, SQL projection, UI labels and tests. The existing text metric column supports it without changing an applied migration. It remains distinct from actual spending, approval, project cost and construction-only cost. The two Padra project costs remain visible. When the viewer selects a different eligible numerator, it labels the measure and date.
- Audited claims must cite an audited source. Derived amounts require notes. These controls enforce evidence presence. Reviewers still need to confirm the precise audit scope, arithmetic, contract variation and reporting period.
- Four project financing plans met the shared-source, subject, period and exact reconciliation checks. Sixteen projects qualified for a labelled cost per kilometre. Estimated, disputed and unverified tariffs cannot feed the trip illustration. The 48 eligible tariffs are kept apart from 114 estimates and 12 disputed observations.
- Regional and national figures have a separate file and evidence basis. The view explains the inferred unit, annual passes and historical discrepancy. Historical map locations are excluded from financial coverage. The primary risks are incomplete coverage, historical changes in ownership and incompatible reporting periods.

## Limits and next review

1. Before a public release, run the configured CI and Linux image checks, pin and scan the release image, verify source redistribution rights, and test ingress limits, logging, restoration and rollback. The Docker daemon was unavailable locally. The review covered configuration only.
2. The client loads a whole catalogue and the server scans selected cached arrays. Benchmark memory, event-loop latency and query load before expanding substantially. Introduce pagination and spatial indexes as the measurements warrant.
3. Continue reviewing financial stage and accounting scope manually. The present reconciliation rule uses a phrase in the reported cost basis. Replace it with an explicit evidence-linked financing event before generalising to arbitrary multi-source or multi-stage plans.
4. Keep maps and the parliamentary series versioned with the application release. The database snapshot selector controls the project catalogue alone. Archive matching static assets with each distributed edition. Check every edition in a database before creating a portable copy, since a backup retains history.
5. Automated accessibility checks and targeted browser tests leave manual screen-reader, physical mobile-device and sustained-load testing outstanding. Recheck overlapping markers, keyboard interaction and the list alternative after significant catalogue growth.
