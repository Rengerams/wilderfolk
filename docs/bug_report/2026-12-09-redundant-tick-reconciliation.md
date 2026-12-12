# Residency and marriage reconciliation ran on every simulation tick

- Bug: `syncResidenceOccupants` and `reconcileOrphanedMarriages` rebuilt whole-world indexes every tick even though their inputs change only on births/deaths, assignment sweeps or daily housing passes.
- Status: resolved
- Severity: medium
- Date discovered: 2026-12-09
- Version/build: 0.6.5.1
- Reporter: tick-cadence audit
- Area: Simulation tick / housing and relationships
- Owner module: `src/game/gameTick.ts`
- Related PR/commit: none yet

## Status history
- 2026-12-09 — resolved: both passes are gated by the events that can change their inputs.

## Observed behavior

At the end of every tick `gameTick` called:
- `syncResidenceOccupants(allAlive, updatedBuildings)` — allocates a Map and arrays and walks every
  entity and residence;
- `reconcileOrphanedMarriages(allAlive)` — allocates an id map and walks every settler.

Both are O(entities + buildings). Residency only moves during the assignment layer or the daily
housing pass; orphaned marriages only appear after a partner dies or a household/assignment repair.

## Expected behavior

A mirror/index reconciliation runs when its inputs change, not as per-tick kinematics. Deaths, births,
assignment sweeps and daily housing passes are the complete set of change sources.

## Reproduction steps
1. Run a 300-settler colony under the profiler.
2. Observe `gameTick` doing the two whole-world passes on ticks where no housing or marriage input
   changed.
3. Add a temporary counter to both calls: they run every tick.

## Evidence

- `src/game/gameTick.ts` — unconditional calls before the final population publish.
- `src/game/housingPipeline.ts` — `syncResidenceOccupants` builds `occupantsByResidenceId` each call.
- `src/game/humanLifecycleCleanup.ts` — `reconcileOrphanedMarriages` builds `byId` each call.

## Root cause

The final publish block was written defensively as "always reconcile" without using the existing
change signals (`deathsThisTick`, `newEntities`, assignment phase, daily layer).

## Fix

`gameTick` now tracks `assignRan` and computes `deathsThisTick` before the post-pass. It calls
`reconcileOrphanedMarriages` only on a death, an assignment sweep or a daily sweep, and
`syncResidenceOccupants` only when the roster or assignment/daily housing inputs changed. Moon Howler
form repair still reconciles its own residence changes inside `tickLayerRealtime`.

## Save/migration impact

None.

## Verification result

- PASS: `tests/gameTick.layerOrder.test.ts`, `tests/housingPipeline.invariants.test.ts`
- PASS: `npm run test:types`, full standard gate (see session log).
