# Running the local container

The repository includes a two-stage [Dockerfile](../Dockerfile). The builder installs dependencies from the lockfile with install scripts disabled, creates the reviewed database from `data/catalog.json`, and compiles the client. The non-root runtime includes the static build, three built-in-only server modules and the generated database. The build does not copy a workstation database, history, backups or test fixtures into the image.

## Build and verify

Run from the project root on a machine with a running Linux Docker engine. The build needs access to the public Node base image and the npm registry. The service itself needs no upstream API. The commands below bind to the local host only. If another local process uses port 4173, choose a free host port on the left side of the mapping and use that port for the browser and the checks.

```sh
docker build --pull -t roadledger:local .
docker run --rm --detach --name roadledger-local --read-only --cap-drop=ALL --security-opt=no-new-privileges --publish 127.0.0.1:4173:4173 roadledger:local
docker logs roadledger-local
curl --fail http://127.0.0.1:4173/api/health
curl --fail http://127.0.0.1:4173/api/snapshots
docker inspect --format '{{.State.Health.Status}}' roadledger-local
```

Wait for the health check to run before checking the reported status. Visit [the local atlas](http://127.0.0.1:4173/), open a project, inspect a citation and compare the edition SHA-256 with the approved release. The image has no browser tests inside it. Run the repository's tests separately. Stop this container after verification with `docker stop roadledger-local`.

## Updates and recovery

Rebuild the image from reviewed inputs. The bundled DB contains one release. To serve historical editions, prepare a standalone SQLite backup containing the required releases using [the importer and backup process](../ARCHITECTURE.md). Bind-mount that verified file read-only over `/app/var/roadledger.sqlite` at startup. The Node user must have read permission. Keep the database at the schema version associated with the deployed server. Never mount a writable editing directory into the network-facing runtime.

For repeatable promotion, choose a verified digest for the base image via `--build-arg NODE_IMAGE=node:24-bookworm-slim@sha256=…`. Record the source revision, image digest, database digest, checks and rollback image. The default tag is mutable. Scan the actual built image and check any upstream terms before publishing.

## Verification boundary

The Windows host had the Docker CLI installed, but the desktop-linux engine pipe was absent and Docker Desktop reported no running daemon. Container build, runtime permissions and health checks have not been executed on this host. The local Node service and the database workflow are tested separately. Run the commands above against a working Linux engine before relying on the container image.
