# Grass retirement retains stale spatial membership

- Bug: The canonical grass retirement updates alive and entity ID state but leaves a dead object in the grass bucket until the next reconciliation.
- Status: investigating
- Severity: low (derived index invariant; queries already skip dead objects)
- Date discovered: 2026-12-04
- Version/build: 0.6.5.2 development, 5341f1680eb5a5c67dbae98235dfbe87dbee4091
- Reporter: PR #267 static lifecycle audit
- Area: grass ecology / spatial membership
- Owner module: simulation/simulationEntities.ts — markGrassDead; spatialGrid.ts owns index operations
- Related PR: [#267](https://github.com/Rengerams/wilderfolk/pull/267)

## Evidence
markGrassDead sets alive=false, deletes the ID lookup and records population death. Its two direct callers then invoke syncEntityGrids, which delegates to syncSpatialGridEntity. The grass predicate requires alive=true, so that call does not remove a retired object. A dead entry remains until the next tick's reconciliation; an invariant check before that boundary can report a stale member. This is distinct from invalid-coordinate updates and from old render clone defects.

## Expected behavior
Retire an indexed grass patch immediately in the existing retirement owner, with no second lifecycle writer or additional cadence.

## Change
markGrassDead calls the existing grid.remove operation before finishing retirement. The grazing and daily-age callers no longer invoke ineffective duplicate synchronization. Daily energy/age changes do not affect stationary bucket positions. Per-tick reconciliation remains in place for other writers and generation/transport replacement.

## Regression
tests/dailySpawn.gridSync.test.ts exercises the real spawn and retirement owners with an indexed surviving neighbor, repeated retirement, ID lookup and full membership verification before any reconcile. NOT RUN on this commit; CI pending. No new persistent fields.

## Status history
- 2026-12-04 — investigating: static code trace confirmed and owner-level repair drafted; verification pending.
