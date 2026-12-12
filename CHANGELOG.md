# Changelog

## 0.3.4

- Build the TypeScript 7 bridge with Bun. Verify ESM imports in Node and Bun using isolated packed dependencies.

- Move the native addon to Rust 2024. Keep the ESM API and exact histogram implementation unchanged.

## 0.3.3

- Compute exact merged histograms on leaf-heavy undirected graphs by folding pendant vertices and restoring all ordered pair counts.
- Avoid truncating bins above 2³²−1; keep the same JavaScript number[] and all existing exports.
- Refresh napi-rs and the ESM loader, remove unused AVA and OXC test tooling, and check six platform packages in CI.

## 0.3.2 — 2026-11-18

- Split native bindings into platform-specific scoped npm packages; the root package now ships the matching platform dependency only.
- Publish platform packages before the root package through the release workflow.

## 0.3.1 — 2026-11-18

- Upgrade napi-rs, Rayon-compatible transitive Rust dependencies, and development tooling.
- Verify native BFS tests and lint locally.
