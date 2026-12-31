# RoadLedger local viewer

Extract this folder before use. You need Node.js 22.11 or newer with the built-in SQLite module. Windows users can double-click **Start RoadLedger.cmd**. On any platform, run the following command in this folder.

```sh
node --experimental-sqlite server/index.mjs
```

Open [RoadLedger](http://127.0.0.1:4173/). If the port is taken, stop the earlier instance or set the PORT environment variable to a free port. Press Ctrl+C in the server window to stop. The SQLite experimental-feature warning on some Node versions is expected.

Browsing works offline. Original source links need a network connection. Use Sources and Data coverage for provenance, uncertainty and limitations. The release contains selected studies, not an inventory of all roads. The map is schematic. Check the applicable notification before travelling. The SHA-256 in catalog.sha256 refers to the active catalogue payload, available from /api/catalog. Open /api/snapshots for its edition identifier.

This viewer is intended for local use. Third-party notices are in dist/notices.txt. Use the source repository to rebuild, refresh or run tests.
