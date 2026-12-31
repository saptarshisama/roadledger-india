# Work queue

## 1.1 · Fee evidence and contracts

T0–T5 completed. T6 financial, UI and technical decisions are linked from [the release record](docs/phase2/REPORT.md). T7 delivered locally with verified backup and distinct edition digests. [The 24 investigations](docs/phase2/PLAZAS.md) remain open for contemporary schedules and staffing awards. Priority items are dated fee circulars, contracted staff assignments, term amendments and evidence of payments. [The work plan](docs/phase2/PLAN.md) records owners and dependencies.

## Original release

31 December 2026 UTC · Final local edition. Zero known blocking defects for the reviewed local scope. Priority 0 gates delivery. Priority 1 provides supporting operations. Hosted deployment has separate prerequisites in [the roadmap](KNOWN_LIMITATIONS.md).

| ID | Priority | Owner / department | Deliverable and acceptance test | Needs | Reviewer | State / blocker |
|---|---|---|---|---|---|---|
| D0 | 0 | Director | Inventory, isolated repo, DAG, scope, ownership | – | CTO | Done |
| R1 | 0 | Research | Confirm primary project and toll documents | D0 | Audit | Done |
| B1 | 0 | Engineering / CTO | Contract, reproducible runtime, snapshot architecture | D0 | Audit | Approved |
| Q1 | 0 | Audit | Establish evidence, money and uncertainty rules | D0 | Director | Approved subject to Q2 |
| U1 | 0 | Product / Director | Map-first design, phone/list alternatives, local assets | D0 | CTO | Approved |
| G1 | 0 | Director | Technical and financial gates recorded | R1 B1 Q1 U1 | Audit / CTO | Proceed |
| R2 | 0 | Research | Source-linked core, rates and corporate relationships | G1 | Audit | 15 projects reviewed |
| R4 | 0 | Government research | New public packages, costs, loans and evidence | G1 | Research / Audit | Seven projects reviewed |
| R3 | 0 | Research | Validate provenance, PDF tables and location evidence | R2 R4 | Audit | Merged catalogue passed |
| R5 | 0 | Director | Verify map inputs and transcribe parliamentary tables | G1 | Audit / CTO | 120 cells checked, assets reproduced |
| B2 | 0 | Engineering | Versioned schema, safe replay and recovery | G1 | Audit | Passed |
| B3 | 0 | Engineering | Read API, static hosting and backend checks | B2 | Audit | Seven lists and 164 details checked |
| U2 | 0 | Director | Atlas, responsive navigation, search and detail routes | G1 | CTO | Passed |
| U3 | 0 | Director | Explorer, taxpayer, analytics, models and coverage | U2 | Audit | Passed after F1 |
| S1 | 1 | Director / Engineering | CI, container configuration, backup, monitoring, local packaging | G1 | CTO / Audit | Native path tested. Docker engine unavailable. Hosted workflow unrun. |
| I1 | 0 | Director | Build, ingest, serve and smoke test | R3 R5 B3 U3 S1 | Audit | Passed |
| Q2 | 0 | Audit | Independent tests, provenance and financial checks | I1 | Director | [Reconciled](QA_REPORT.md) |
| Q3 | 0 | Audit + Director | Defensive review, browsers, desktop and phone, accessibility | Q2 | CTO | [Local checks passed](SECURITY_REPORT.md) |
| F1 | 0 | Owners | Resolve defects by severity with independent retests | Q3 | Audit / CTO | No open local blocker |
| Q4 | 0 | Audit | Regression and residual-risk review | F1 | CTO | [Local gate approved](docs/audit-handover.md) |
| Q5 | 0 | CTO | Cross-system review and decision | Q4 | Director | [Approved](docs/CTO_REVIEW.md) |
| Q6 | 0 | Release QA | Extract and independently run final Windows ZIP | F1 | Director | [Passed](docs/RELEASE_CHECK.md) |
| L1 | 0 | Director | Runbook, limits, clean installation and local delivery | Q5 Q6 | Gate evidence above | [Local edition released](FINAL_REPORT.md) |

