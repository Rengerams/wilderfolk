# Spatial grid invalid coordinate membership

- Bug: A live entity updated with non-finite coordinates retains a stale spatial bucket entry and can reach proximity callbacks.
- Status: investigating
- Severity: medium
- Date discovered: 2026-12-04
- Version/build: 0.6.5.2 development, 5a6849c9b496b19d8c3aa7579338d83f44e8897d
- Reporter: source audit for PR #267
- Area: spatial queries
- Owner module: src/game/spatialGrid.ts — EntitySpatialGrid
- Related PR: [#267](https://github.com/Rengerams/wilderfolk/pull/267)

## Status history
- 2026-12-04 — investigating: static trace confirmed; owner-level fix and regression tests added, execution pending.

## Observed behavior
An indexed live object with NaN coordinates remains in the previous cell after update. A replacement object with the same ID and invalid coordinates leaves the previous reference in the bucket. A NaN distance fails the old greater-than exclusion, and NaN rectangle coordinates fail the old outside tests.

## Expected behavior
Non-finite or dead entities must not remain indexed or be emitted by grid queries. Eligible objects retain one entry in their correct cell.

## Reproduction steps
1. Create a grid and index a live entity at (20, 20).
2. Mutate its x coordinate to NaN and call update; query a rectangle or radius covering its old cell.
3. Repeat with an invalid same-ID replacement using reconcile. Verify no result and no stale reverse index.

## Evidence / root cause
Before the change, insert returned immediately on invalid coordinates without removing existing membership; update only removed dead objects. Reconcile marked an invalid live ID seen before calling update. Query comparisons did not reject NaN. This is separate from the archived same-cell valid replacement defect.

## Fix
Replace entityStored with a reverse slot index in the existing EntitySpatialGrid, preserve swap/pop ordering, remove invalid or dead IDs and reject non-finite query candidates. Validate object identity, correct bucket and both reverse indexes. Static reconciliation remains active.

## Save/migration impact
None intended: indexes are derived runtime caches, not persisted gameplay fields. Worker/rollback integration verification remains pending.

## Verification result
Static source trace confirmed. Added tests/spatialGrid.lifecycle.test.ts (dense transfer and replacement, four grid types, brute-force parity). Vitest, typecheck, lint, build and worker/save verification NOT RUN: no checkout; GitHub DNS unavailable from the Linux execution environment.
