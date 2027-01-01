# RoadLedger · India

RoadLedger is a road atlas and evidence browser. Look up a project, find the organisations responsible, inspect its financing and follow a reported amount to its source. The 1 January 2027 edition covers 32 project and corridor records across 17 states and union territories. A separate national series provides context. The sample is deliberately selective.

[Open the local viewer](http://127.0.0.1:4173/) · [Release report](docs/phase2/REPORT.md) · [Coverage and roadmap](KNOWN_LIMITATIONS.md) · [Source guide](DATA_SOURCES.md)

To host the app, use the [Render deployment guide](docs/DEPLOYMENT.md). The included `render.yaml` configures a Node web service, builds the reviewed database and exposes a health check. The guide also covers Railway.

**New in 1.2** · [The map update](docs/phase3/REPORT.md) adds ten major corridors, grouped toll markers, Fit results, double-click zoom and shared map links. The header refresh button loads the latest published edition. Each source document offers a live availability check. New figures require review before publication.

**New in 1.1** · The [toll register](http://127.0.0.1:4173/#/tolls) traces all 24 additional investigations to 11 concession rights. See [the plaza-by-plaza table](docs/phase2/PLAZAS.md) for fee documents and historical agencies. The [fee archive](http://127.0.0.1:4173/#/tolls/archive) spans 712 stations in 24 states and UTs. It comes from a third-party copy dated 1 March 2022. The [Hyderabad lookup](http://127.0.0.1:4173/#/tolls/hyderabad) covers FY 2024–25. The four Chennai plazas remain the only ones with official flat rates covering the review date.

![Road explorer with project list and map](docs/previews/atlas.png)

## Run the viewer

Use Node.js 22.11 or newer with built-in SQLite. The tested machine used Node 22.11.0 on Windows. The SQLite experimental-feature warning is expected on that version. There are no API keys, Docker requirements or runtime npm downloads.

**From the portable ZIP**, extract the archive first. On Windows, run **Start RoadLedger.cmd**. The [portable instructions](docs/PORTABLE.md) also cover direct command-line startup. The ZIP includes a reviewed database and the compiled web application.

**From source**, use a terminal in the project root and run these commands in order. The first command needs access to the npm registry or a populated cache. Only proceed after each step succeeds.

```sh
npm ci --ignore-scripts
npm run check:data
npm run setup
npm start
```

Open [http://127.0.0.1:4173/](http://127.0.0.1:4173/). The server defaults to this computer only. Keep the terminal open and use Ctrl+C there to stop. If another copy is running, use its address or set a different port before starting, e.g. `$env:PORT='4180'` in PowerShell. The reviewed database is created at `var/roadledger.sqlite`. Keep `ROADLEDGER_DB` unset unless testing another database. Source links to publishers require internet access. The map, catalogue, charts, search and citations work locally.

## Investigate a road

1. Open [Kishangarh–Gulabpura](http://127.0.0.1:4173/#/money/kishangarh-gulabpura). Select debt and equity in the financing diagram. Inspect a source, then compare **Toll receipts** and **Taxpayer view**. The financing plan records commitments at financial close. The available receipts leave the final distribution unresolved.
2. Compare [Padra–Vadodara Package I](http://127.0.0.1:4173/#/road/pub-padra-vadodara) with [Dhubri–Phulbari](http://127.0.0.1:4173/#/money/pub-dhubri-phulbari). Check the reporting period and scope of each cost, loan and public contribution before comparing amounts.
3. Open [Varadharajapuram](http://127.0.0.1:4173/#/plaza/varadharajapuram) to test a published schedule. Compare it with [Dankuni](http://127.0.0.1:4173/#/plaza/dankuni), which has competing estimates. The trip calculator requires an eligible rate within its date window.

4. Try `NETC 193001` in Explore or the register. At [Garh (Brijghat)](http://127.0.0.1:4173/#/plaza/brijghat) switch among the two NHAI schedules and the archived entry. Compare the right to collect, systems manager and MEP’s older appointments. Select a source to see its period and location.

Press `/` in Explore to focus search. On the map use the arrow keys to pan, plus and minus to zoom, and Home to reset. Browse the equivalent results by road, plaza or company. On a phone choose **Map view** to expand the map. Escape closes dialogs. The download button exports the edition you are viewing. [Coverage](http://127.0.0.1:4173/#/coverage) and [Sources](http://127.0.0.1:4173/#/sources) explain the boundaries.

[Toll register](docs/previews/register.png) · [Route lookup](docs/previews/hyderabad.png) · [Financing diagram](docs/previews/finance.png) · [Phone preview](docs/previews/phone.png)

## Verify changes

| Command | Purpose |
| --- | --- |
| `npm run check:data` | Reassemble all reviewed inputs in memory, compare the catalogue, then check the 24-site table. For document-level checks see the [independent audit](docs/phase2/audit.md). |
| `npm test` | Run database, HTTP, audit, geographic and financial regression cases. |
| `npm run check:service` | Create a disposable database, replay ingestion and exercise all lists, details and compiled assets. Run after setup. |
| `npm run test:e2e` | Start a temporary server on port 4273 and test major journeys, responsive layouts and automated accessibility checks. Override the port with `TEST_PORT`. |
| `node --experimental-sqlite tests/visual.mjs` | Optional pixel comparison with the five release images. Use the same Windows Chrome environment. Supply an extracted viewer directory as the last argument to check a bundle. |
| `node --experimental-sqlite tests/portable.mjs PATH` | Verify a trusted extracted package against this build on Windows with Chrome. Checks every retained digest, API compatibility and all local links from the 24-plaza table. |

For browser tests, Windows uses installed Chrome and Edge and the Firefox version from `node node_modules/@playwright/test/cli.js install firefox`. Other systems use `node node_modules/@playwright/test/cli.js install chromium firefox`. On a clean Linux CI runner also install system browser dependencies as shown in the [workflow](.github/workflows/verify.yml). Downloading browsers requires network access. For development keep the API running on port 4173 and use `npm run dev` in another terminal.

## Update and operate

- Edit reviewed inputs under [research](research) using the [contract](docs/CONTRACT.ts) and [methodology](FINANCIAL_METHODOLOGY.md). Run `npm run prepare:data`, inspect the catalogue diff and check citations, overlaps and dates. Repeat independent review and tests. For map inputs use [the separate reproduction procedure](docs/CARTOGRAPHY.md).
- Run `npm run refresh` with an approved edition. It checks reproducibility, lists expired rate records and retrievals older than 90 days, backs up an existing database and imports transactionally. This is a replay of reviewed files. It does not fetch new disclosures. The scheduled [CI workflow](.github/workflows/verify.yml) performs checks on its own temporary copy. No external scheduler or publishing operation is active.
- Monitor [health](http://127.0.0.1:4173/api/health), [edition metadata](http://127.0.0.1:4173/api/snapshots), the root page and a sample record. Review standard error for failed requests. Investigate an unexpected edition digest or a failed check before serving. Run `npm run backup` and test a separate restore following [the recovery procedure](ARCHITECTURE.md#backup-and-restore).
- Rebuild and restart for static changes. For a Windows package, check all retained editions for release eligibility, run `npm run setup`, verify the build and run `.\scripts\portable.ps1` from PowerShell. Output goes to `release/`. Recheck the final ZIP using [the release protocol](docs/RELEASE_CHECK.md).
- The [container guide](docs/Docker.md) describes a separate deployment option pending a working Docker engine. Check [security](SECURITY_REPORT.md) and [QA](QA_REPORT.md) before any wider use.

## Project records

[Architecture](ARCHITECTURE.md) · [API](docs/API.md) · [Data dictionary](DATA_DICTIONARY.md) · [Decisions](DECISIONS.md) · [Change log](CHANGELOG.md) · [Plan](PROJECT_PLAN.md) · [Board](TASK_BOARD.md) · [Working agreement](AGENTS.md) · [Third-party notices](public/notices.txt)
