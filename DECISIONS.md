# Architecture decisions

## 1. Local single origin, December 2026

Accepted at G1. A small static React/TypeScript application built by Vite talks to the same Node origin that serves the built assets. There are no third-party scripts, map requests, telemetry or accounts. The development server is a local convenience. No public launch is part of this work.

## 2. SQLite with immutable disclosure snapshots

Accepted at G1. The existing Node 22.11 installation supports SQLite with a flag. A single reviewer-approved JSON catalogue is the ingest boundary. Keep decimal strings and explicit units, validate links and retain snapshots. Use a query-only connection in the service, transactional writes in the separate loader. Revisit PostGIS for dense geometry, concurrent editorial teams or distributed reads. The first cohort does not need them.

## 3. Evidence before aggregation

Accepted at G1. The financial reviewer requires claim-specific scope, period and basis, separate cost measures, tariff windows, no summation of overlapping packages and no speculative allocations. Only calculate ratios across compatible observations. Route maps are for discovery. Position and financial verification are independent.

## 4. Small self-contained vector atlas

Accepted at G1. Local simplified geometry and accessible result lists remove the need for map API keys, tracking and a network connection. Fit SVG layers to the viewport and expose equivalent search and link navigation. No turn-by-turn routing or cadastral use.

