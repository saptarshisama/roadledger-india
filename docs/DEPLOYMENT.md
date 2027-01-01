# Deploy RoadLedger

Render is the simplest starting point for this version. The repository includes a [Blueprint](../render.yaml) for one Node web service in Singapore. It builds the reviewed catalogue into SQLite and serves the client and API from one address. The application has no API keys or separate database dependency.

The Blueprint defaults to a Free instance for evaluation. For a service that needs to stay available, select a paid instance before creating it. Free services sleep after 15 minutes without traffic and can take about a minute to wake. See [Render's current free-service limits](https://render.com/docs/free). Review the selected plan and account usage in Render before confirming creation.

## Deploy through Render

1. Sign in to [Render](https://dashboard.render.com/) with the GitHub account that can access this repository.
2. Choose **New → Blueprint**, connect GitHub and grant the Render GitHub app access to `saptarshisama/roadledger-india`. For a private repository, install or configure Render's GitHub app for this repository if it does not appear.
3. Select the repository and branch `main`. Render reads `render.yaml` from the repository root.
4. Review the service name, Singapore region and plan, then create the Blueprint. The first deployment builds the application. Subsequent deployments use **After CI Checks Pass**.
5. Open the HTTPS address shown by Render after the deployment succeeds. Test the atlas, `/#/tolls`, `/#/tolls/archive` and `/#/tolls/hyderabad`. Visit `/api/health` and `/api/snapshots` to confirm the active catalogue.

These steps follow [Render's Blueprint workflow](https://render.com/docs/infrastructure-as-code) and [CI integration](https://render.com/docs/deploys#integrating-with-ci). The selected plan creates a running web service. Repository privacy controls access to the code. The hosted application's URL is public unless you separately configure access controls.

## Configure a Web Service manually

Choose **New → Web Service**, select the repository and enter these values. Render may detect the Dockerfile, so explicitly select the **Node** runtime for this configuration. Leave the root directory blank.

| Setting | Value |
| --- | --- |
| Branch | `main` |
| Runtime | Node |
| Region | Singapore |
| Build command | `npm ci --include=dev --ignore-scripts && npm run check:data && npm run setup` |
| Start command | `npm start` |
| Health check | `/api/health` |
| Auto-deploy | After CI Checks Pass |
| `NODE_VERSION` | `24` |
| `NODE_ENV` | `production` |
| `HOST` | `0.0.0.0` |

Render supplies `PORT`. Leave it unset. Leave `ROADLEDGER_DB` unset so both build and runtime use `var/roadledger.sqlite`. Explicitly including development dependencies supplies TypeScript and Vite during the production build. The Blueprint pins the Node major version using [Render's supported environment setting](https://render.com/docs/node-version).

## How data updates work

The header refresh button loads the newest catalogue published by this service. Check live source on a document tests publisher availability. New figures require a reviewed catalogue update. Commit reviewed updates to publish them. Source checks require outgoing HTTPS access and use short timeouts and caching. The module is bundled with the container and portable runtime.

The service reads a database generated from the committed catalogue. On the hosted service, a fresh build includes the current reviewed edition as snapshot 1. The two-edition local portable database is a separate distribution. Compare `sha256` in `/api/snapshots` with the approved catalogue digest when checking a deployment.

Update the reviewed research inputs locally, run the checks, regenerate the catalogue, commit and push. After CI succeeds, Render builds a new release from those files. See [the data workflow](../README.md#update-and-operate).

Render's filesystem is ephemeral. Runtime imports, edits and backups will be lost across restarts or deploys. This configuration regenerates the published catalogue at build time and uses the service only for reads. A persistent disk is unnecessary for this workflow. If you later add uploads or live ingestion, design persistence before enabling those features. See [Render's storage rules](https://render.com/docs/disks).

## Other hosting options

| Option | Fit for this app | Deployment approach |
| --- | --- | --- |
| Render paid web service | A public service that should remain available | Use the same Blueprint and choose paid compute. |
| Railway | A comparable managed option, particularly if you prefer Docker | Connect this GitHub repository. Railway detects the root Dockerfile. Set `HOST=0.0.0.0`, use `/api/health` as the health check, then generate a public domain. The image includes the reviewed database. |

Railway documents [Dockerfile detection](https://docs.railway.com/builds/dockerfiles), [health checks](https://docs.railway.com/deployments/healthchecks) and [public domains](https://docs.railway.com/networking/public-networking). Check its [current pricing](https://railway.com/pricing) before creating a service. This repository's Docker workflow runs in GitHub Actions. A successful native Render build does not validate a Docker deployment.

Use a long-running Node web service for the current application. Its Node HTTP server and SQLite API must run alongside the frontend. A static-site upload of `dist` alone cannot serve `/api/catalog`.

## If deployment fails

- **No open port detected** usually means `HOST` was left on the local default. Set `HOST=0.0.0.0` and let the platform provide `PORT`.
- **Database missing** means ingestion did not run. Keep `npm run setup` in the build command and check that `ROADLEDGER_DB` is unset.
- **Vite or TypeScript missing** means the build dependencies were omitted. Use the full build command above with `--include=dev`.
- **Repository absent from Render** means its GitHub app needs access to this private repository.
- **CI checks fail** means automatic updates wait. Inspect the GitHub Actions run for the commit and fix the reported failure before redeploying.
