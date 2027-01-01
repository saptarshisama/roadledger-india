# Catalogue API

Version 1.2 adds GET and HEAD on `/api/source-health?source=ID&snapshot=N`. The source must be a reviewed ID in the selected edition. The response reports `source`, `checkedAt`, `status` (reachable, unavailable or unverified), `cached` and optional `httpStatus`, `reason` and `lastModified`. It performs a bounded HEAD request to that source. It cannot accept a caller-supplied URL or modify the catalogue. See [source checking](phase3/source-health.md).

Start the built application with `npm start` from the repository root after setup. The default address is [http://127.0.0.1:4173](http://127.0.0.1:4173). `HOST`, `PORT` and `ROADLEDGER_DB` override binding and storage. Requests need no API key. The server sets no cookies and grants no cross-origin read permission. It makes no upstream requests.

## Discover and pin an edition

| GET path | Result |
| --- | --- |
| [/api/health](http://127.0.0.1:4173/api/health) | Object with `status` equal to `ok`, current `snapshot` ID and editorial review date `asOf` |
| [/api/snapshots](http://127.0.0.1:4173/api/snapshots) | Newest-first array of objects with `id`, `asOf`, `importedAt` and `sha256` |
| [/api/catalog](http://127.0.0.1:4173/api/catalog) | Full [Catalog](CONTRACT.ts) object, without an envelope |
| [/api/catalog?snapshot=1](http://127.0.0.1:4173/api/catalog?snapshot=1) | The first retained edition on this database |

Inspect `X-Snapshot-Id` on successful catalogue, collection, detail or health responses. Supply `?snapshot=ID` on catalogue, collection and detail reads to keep all calls on the same edition during a refresh. IDs are positive integers local to each database. The default is the latest committed ID. To compare imports across installations use the catalogue SHA-256 digest from the edition metadata. It identifies exact content and display order, including source precision. `asOf` is a review cutoff. `importedAt` is an ISO timestamp for the database import. Neither is a financial reporting period.

## Collections and lookups

Each collection returns a JSON array in editorial order. Append `/{id}` to a collection that supports detail to retrieve a single object by its lowercase slug. An empty array means no matching records in that edition. Never infer an amount of zero from an empty result.

| Collection path | Detail | Exact filters in addition to common parameters |
| --- | --- | --- |
| `/api/projects` | Yes | `state`, `highway`, `category`, `model`, `status`, `source`, spatial `bbox` |
| `/api/plazas` | Yes | `projectId`, `state`, `source`, `netc` (code only), spatial `bbox` |
| `/api/organizations` | Yes | `kind`, `source` |
| `/api/sources` | Yes | `publisher`, `status` |
| `/api/relationships` | No | `subject`, `role`, `organizationId`, `source` |
| `/api/facts` | No | `subject`, `metric`, `period`, `status`, `source` |
| `/api/rates` | No | `subject`, `vehicle`, `status`, `source` |
| `/api/schedules` | Yes | `kind` (archive or notice), `state`, `highway`, `subject` (linked plaza), `source` |
| `/api/matrices` | Yes | `subject` (project), `source` |

- `q` searches case-insensitive literal substrings of text fields and string-array members in each record. It does not expand linked records. Combine filters with `&` for intersection. Other filters match values exactly, including case. A project may belong to several states. A record matches a source filter when the source ID appears in its evidence list.
- `bbox=west,south,east,north` takes four signed decimal degree values. Longitude comes first. The box is inclusive, must be ordered, and cannot span the antimeridian. A point on an edge qualifies. A project qualifies when any recorded line segment intersects the box. Coordinates retain their original precision classification. Approximate lines cannot verify a physical alignment.
- `limit` accepts an integer from 1 to 1,000. `offset` accepts a nonnegative safe integer. The default returns every matching row from this small edition. `X-Total-Count` gives the number before slicing.
- Use URL encoding for spaces and special characters. Empty, repeated, unknown or overlong parameters are rejected. Individual query values are limited to 256 UTF-16 code units and the request target to 4,096 characters. Slugs are ASCII and must be passed literally.

The following requests can be used directly against a local server.

```sh
curl "http://127.0.0.1:4173/api/snapshots"
curl "http://127.0.0.1:4173/api/projects?category=National%20highway&limit=5"
curl "http://127.0.0.1:4173/api/plazas?bbox=72,18,80,27"
curl "http://127.0.0.1:4173/api/facts?metric=grossToll&snapshot=1"
curl "http://127.0.0.1:4173/api/plazas?netc=193001"
curl "http://127.0.0.1:4173/api/schedules?subject=brijghat"
curl "http://127.0.0.1:4173/api/schedules?kind=archive&state=Karnataka"
curl "http://127.0.0.1:4173/api/schedules/tis-31"
curl "http://127.0.0.1:4173/api/matrices/orr-fy24"
curl "http://127.0.0.1:4173/api/relationships?role=collectionRight"
curl "http://127.0.0.1:4173/api/facts?metric=contractRemittance"
```

The 1.1 additions are optional in a full catalogue. On a retained 1.0 edition, both new lists return empty arrays and missing details return 404. The edition returned by a new installation can have ID 1 even when it contains the new collections. Read the digest before comparing databases.

Match schedule amounts to vehicles at the same index. For a matrix, locate the origin and destination by `stops[].code`, then read `classes[k].amounts[originIndex][destinationIndex]` and the source `page`. Codes 1A and 4A are separate stops. All prices in these collections are historical INR strings. A null denotes an unavailable observation or an excluded same-stop pair. Only dated and eligible entries from `rates` support a flat trip scenario.

The amount in a fact is a nominal decimal string in INR crore. A rate amount is a nominal decimal string in INR per one-way passage. See [the data dictionary](../DATA_DICTIONARY.md) and [financial methodology](../FINANCIAL_METHODOLOGY.md) before comparing or aggregating values.

## Response behavior

All successful data responses use UTF-8 JSON and have a strong `ETag`. A matching single `If-None-Match` tag or `*` returns 304. Responses require revalidation. HEAD sends the same response headers without a body. Static assets are served only from the built directory.

The application uses a JSON object with a single `error` string for handled failures. A malformed HTTP request rejected by Node before routing can instead return a bare protocol error.

| HTTP status | Meaning |
| --- | --- |
| 400 | Invalid query, unsafe path or unsupported request body |
| 404 | Endpoint, file, edition or entity unavailable |
| 405 | Unsupported method. See the `Allow` header |
| 414 | Target too long |
| 500 | Internal failure. No stack trace is returned |
| 503 | Missing build on the root page or no imported edition on the health check |

A missing database fails startup. The service does not create an empty database for a read. The health check covers database readability and the cached catalogue, not upstream availability, factual accuracy or a deployed browser build.
