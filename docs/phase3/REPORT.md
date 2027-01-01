# RoadLedger 1.2 · Map, roads and source refresh

Reviewed 1 January 2027. The catalogue now contains 32 project and corridor records across 17 states and union territories, 28 plazas, 43 organisations, 174 relationships and 131 sources. The ten additions cover Delhi–Mumbai, Samruddhi, Bengaluru–Mysuru, Delhi–Meerut, Purvanchal, Bundelkhand, Atal Setu, Eastern Peripheral, Dwarka and Raipur–Visakhapatnam. Eighteen primary sources support them. No financial facts or toll prices changed. See [research](roads.md) and [independent review](review.md).

The map adds plaza groups, Fit results, Zoom to selection, double-click zoom, corridor shortcuts and shared camera links. Pointer updates follow animation frames, geometry is cached and two-finger gestures follow their midpoint. Detail pages load on demand. Hashed assets are cached. Lossless terrain conversion cut 1,533,154 bytes to 807,340 with identical decoded RGBA pixels. The original PNG remains. Reproduce this with scripts/terrain_webp.py and Pillow 13.0.0.

In the reviewer's trusted 60-move drag benchmark, three trials improved from 2.81–3.24 seconds to approximately 0.61 seconds. These are local browser diagnostics without device-wide guarantees. Localhost page-load times cannot be compared directly with remote Render times.

The header refresh button loads the newest published edition without reloading the basemap. Failed checks retain displayed data. Each document has a live link check with its result and time. HTTP availability cannot establish a current fee or payment. New figures require review and publication. See [the source-check design](source-health.md) for DNS validation, timeouts and caching.

The integrated suite passed 89 repository tests and 63 browser cases across Chrome, Firefox and Edge. A new test initially captured the map before its layout settled. Waiting for initial loading corrected the expectation. Independent review checked road values, request safety, 28 viewport/page combinations, shared views, pinch gestures, refresh outcomes and stale-response guards.

The research agent produced the new evidence, the source-refresh engineer implemented the endpoint, the independent reviewer checked both and the director integrated map, client, data, loading and packaging. Free Render cold starts remain a platform limitation. Routes are approximate, corridor records can overlap packages, some openings are unconfirmed and older toll data stays historical.
