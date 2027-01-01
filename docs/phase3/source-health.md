# Checking source availability

The source checker answers whether the linked publisher responds to a metadata request at the time shown. It cannot establish that a tariff, construction status or financial figure is current. The catalogue remains the reviewed evidence record. The app's catalogue refresh is a separate action.

The endpoint is `GET /api/source-health?source=ID`, with optional `snapshot=ID`. It resolves the source through the existing edition-aware API. It accepts no caller-supplied URL. A successful response contains `source`, `checkedAt`, `status` and `cached`. When the publisher supplied them, it also contains `httpStatus` and `lastModified`.

| Status | Meaning |
| --- | --- |
| `reachable` | The publisher answered the HTTPS HEAD request with a 2xx response. |
| `unavailable` | The publisher answered 404 or 410. The evidence may have moved. |
| `unverified` | The check could not establish availability. A server restriction, timeout, redirect or network failure may be responsible. |

The optional `reason` is `unsupported`, `timeout`, `network`, `redirect`, `restricted` or `busy`. A 403 or 405 does not turn into a claim that the document has disappeared. A publisher's `Last-Modified` header is metadata supplied by that publisher. It does not certify a newer applicable fee or financial disclosure.

The checker sends HEAD requests only. It downloads no PDF or HTML body, imports no figures and writes no catalogue or database rows. A source ID can be checked with the edition the reader is viewing. The HTTP response identifies that edition in `X-Snapshot-Id`.

The network budget is six seconds including queue wait. Up to three checks run concurrently and up to 24 wait. Requests to the same document share an in-flight check. A successful result is cached for 15 minutes. Other completed results have a maximum one-minute cache. Cached results keep their original check time. Cache and pending work are bounded, and caches reset when the host restarts.

Requests allow HTTPS on port 443 only. Credentials and IP-literal URLs are rejected. DNS answers must all pass a conservative public-address check. The checked address is pinned into the HTTPS socket while normal certificate and hostname verification remains enabled. Redirects stay on the same origin, repeat the DNS check and stop after three hops. The request uses a separate connection and a maximum header size. External responses, error messages and redirect URLs are not reflected to the caller.

The address checks were reviewed against the [IANA IPv4 registry](https://www.iana.org/assignments/iana-ipv4-special-registry/) and [IANA IPv6 registry](https://www.iana.org/assignments/iana-ipv6-special-registry/). The transport follows [Node's HTTP request options](https://nodejs.org/api/http.html#httprequesturl-options-callback) and [lookup interface](https://nodejs.org/api/dns.html#dnslookuphostname-options-callback). Conservative rejection can leave a valid publisher unverified. Use its original link to inspect such a document directly.

The deterministic tests cover address restrictions, DNS pinning and rebinding, redirect limits, publisher failures, timeouts, concurrency, queue bounds, cache expiry, eviction, deduplication, snapshot isolation and malformed API queries. Run them with `node --experimental-sqlite --test tests/backend/source-health.test.mjs`. They use injected DNS and metadata results and perform no external requests.

For distribution, include `server/source-health.mjs` alongside the three existing service modules. Hosting does not need additional dependencies or credentials.
