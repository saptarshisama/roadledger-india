# Work queue

| ID | Priority | Owner / department | Deliverable and acceptance test | Needs | Reviewer | State / blocker |
|---|---|---|---|---|---|---|
| D0 | 0 | Director | Inventory, isolated repo, DAG, scope, ownership | – | CTO | Done |
| R1 | 0 | Research | Confirm primary project and toll documents | D0 | Audit | Feasible |
| B1 | 0 | Engineering / CTO | Contract, reproducible runtime, snapshot architecture | D0 | Audit | Approved |
| Q1 | 0 | Audit | Establish evidence, money and uncertainty rules | D0 | Director | Conditional pass, verify claims |
| U1 | 0 | Product / Director | Map-first design, phone/list alternatives, local assets | D0 | CTO | Approved |
| G1 | 0 | Director | Technical and financial gates recorded | R1 B1 Q1 U1 | Audit / CTO | Proceed |
| R2 | 0 | Research | Source-based connected projects, tolls, companies, flows and rates | G1 | Audit | Active |
| R3 | 0 | Research | Validate provenance and geography, hand over package | R2 | Audit | Queued |
| B2 | 0 | Engineering | Versioned schema and ingestion, rerun safely | G1 | Audit | Active |
| B3 | 0 | Engineering | Read API, static hosting and backend checks | B2 | Audit | Queued |
| U2 | 0 | Director | Atlas, responsive navigation, search and detail routes | G1 | CTO | Active |
| U3 | 0 | Director | Explorer, taxpayer, analytics, models and coverage | U2 | Audit | Queued |
| S1 | 1 | Director | CI, deployment, monitoring and recovery plan | G1 | CTO | Active |
| I1 | 0 | Director | Build, ingest, serve and smoke test | R3 B3 U3 S1 | Audit | Queued |
| Q2 | 0 | Audit | Independent tests, provenance and financial checks | I1 | Director | Active on available inputs |
| Q3 | 0 | Audit + Director | Defensive review, browser, desktop/mobile, a11y | Q2 | CTO | Queued |
| F1 | 0 | Owners | Resolve defects by severity with test evidence | Q3 | Audit | Queued |
| Q4 | 0 | Audit | Regression and residual-risk review | F1 | CTO | Queued |
| Q5 | 0 | CTO | Cross-system review and decision | Q4 | Director | Queued |
| L1 | 0 | Director | Runbook, limitations, report and local delivery | Q5 | Audit | Queued |

