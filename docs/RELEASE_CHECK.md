# Q6 · Windows portable viewer check

**Q6 passed on the final ZIP.** The Windows launcher and the command in the packaged README both served edition 1, dated 31 December 2026. Testing used Windows, PowerShell 7.7.0, Node.js 22.11.0 and headless Chrome.

## Files and evidence

| Artifact | SHA-256 |
| --- | --- |
| Final `release/RoadLedger-20270101-025250.zip`, 2,045,780 bytes | `a6c1e9efb2ae64d6cea9780809b524287490ead5a137ea692eaa0bb231ba8c6c` |
| Test candidate `RoadLedger-20270101-025047.zip` | `6c5077e7170116f2e4fafab5f8771d9053ef90917bae46c023990111701acf98` |
| Edition 1 payload in both archives | `ec376508b839bbc98e92011aef1dd920eb65d319a5400e88b4888d2a8ebc2663` |

Fresh extractions contained the same 17 file paths. SHA-256 matched for 16 files, including the startup instructions, launcher, server modules, static assets and catalogue checksum. The two 675,840-byte copies of `var/roadledger.sqlite` differed only at byte offset 43, counting from zero. SQLite reported `schema_version` 28 in the final release and 29 in the candidate, which went through an additional backup. The schema definitions and all 2,231 rows across 16 tables matched.

## Packaging and startup

The reviewer mirrored the inputs under `.tmp/release-qa/candidate`, using `server/backup.mjs` for the database copy. The mirrored `scripts/portable.ps1` rejected a build missing `dist/notices.txt`. With all inputs present it produced a 17-file archive.

The reviewer tested both archives in separate directories named `RoadLedger extract`. Each time, the reviewer ran `Start RoadLedger.cmd` from another directory with `PORT=4286`, `HOST=127.0.0.2` and a nonexistent database override. The launcher printed and used `127.0.0.1:4286` with the bundled database. Starting from the extracted directory with `node --experimental-sqlite server/index.mjs` also passed. The reviewer stopped all test processes and verified that port 4286 closed.

## Data and browser checks

| Check | Result |
| --- | --- |
| SQLite integrity and foreign keys | Integrity returned `ok`. No foreign key violations. |
| Active catalogue | `/api/health` returned `ok`. Edition 1 in `/api/snapshots`, the database payload, `catalog.sha256` and the bytes served by `/api/catalog` agreed. The parsed payload matched `data/catalog.json`. |
| Coverage | 22 projects, 28 plazas, 38 organizations, 131 relationships, 126 facts, 174 rates and 76 sources. |
| Offline browsing | All ten files under `dist` matched the HTTP responses byte for byte. The home page and grant review made no external requests and generated no page errors or failed responses. |
| Taxpayer view | All five `/api/facts?metric=grant` records displayed the expected amount, period and payment qualification. The six links across their evidence dialogs matched the source URLs. Escape closed each dialog and restored keyboard focus. |

The interface marked disbursement as unverified for Kaithal–Rajasthan border (₹234 crore), Solapur–Yedeshi (₹189 crore), Goa border–Kundapur (₹536.22 crore) and Yedeshi–Aurangabad (₹558 crore). Chennai Outer Ring Road II (₹197 crore) showed a contractual provision with no confirmed receipt. The review checked catalogue references `grant-awards`, `sy-loans` and `tn-annuity`. It did not authenticate the publications or establish payment.

## Handover

**Assumptions and limits.** These checks assume an extracted folder, a compatible Node installation on PATH and an available local port. The automation terminal did not confirm Ctrl+C handling, so the reviewer stopped each verified launcher process by PID. Explorer double-click behavior and other operating systems remain untested.

**Issues and severity.** The release owner fixed the inherited host and database overrides (medium), misleading port message (low) and missing notices check (low). Retesting passed. No blocking issues remain within Q6.

**Integration and next steps.** Include `docs/RELEASE_CHECK.md` in the review record and retain the final ZIP checksum with the release. The candidate and test harness under `.tmp/release-qa` are disposable. If the ZIP changes, repeat the extraction, checksum and startup checks. A manual Explorer launch and Ctrl+C check would close the remaining Windows interaction gap.
