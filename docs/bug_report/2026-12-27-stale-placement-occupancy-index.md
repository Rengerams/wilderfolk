# Repeated commands overlap freshly placed buildings

- Bug: Consecutive placement commands on the same live worker roster can accept overlapping footprints and charge for each building.
- Status: resolved locally
- Severity: high
- Date discovered: 2026-12-27
- Version/build: 0.6.5.2, f47153edf559e62d10117aa50b51957950c9ae9e
- Reporter: player report and evidence-backed worker regression
- Area: construction and simulation placement
- Owner module: `placementUtils.ts` (shared decision/index), `buildingPlacementActions.ts` (command writer)

## Status history
- 2026-12-27 — reproduced on worker-owned live state; fixed and regression tested locally.

## Observed behavior
A player reported repeated green Barracks construction receipts at the same spot. In a separate preceding Day 338 save, twelve exact same-type, same-centre groups contained 26 building records. Some were already completed. That earlier save did not contain overlapping Barracks; it confirms existing duplicate structures, not the later screenshot's exact buildings.

## Expected behavior
The first valid placement reserves its footprint. Subsequent overlapping placements fail without allocating building IDs, consuming resources or logging a success. Edge-touching and the existing perpendicular-strip junction exception remain legal.

## Reproduction steps
1. Seed a dry 400-by-400 map with a completed house, sufficient materials and researched Barracks.
2. Place one Barracks through the worker's owned command path at (200, 200); immediately issue 100 additional identical commands.
3. Before the fix all 101 Barracks were accepted. An isolated-copy command path refused duplicates, showing the problem is specific to mutable occupancy input.
4. Run `vitest run tests/placementOverlapIndex.equivalence.test.ts`.

## Root cause and fix
The shared occupancy index keyed only on the buildings array object and map dimensions. Worker and stroke writers append structures to that same array. The cached buckets never learned their new footprints until the array changed. Capture the count at index construction and require it to match on reuse; existing removal and worker-delta paths replace the array. All callers retain the same canonical rule and paid command path.

## Regression and compatibility
Validate 100 repeated owned and isolated commands, unchanged post-first-placement resources and next ID, and acceptance on a separate legal plot. A single road stroke with repeated parallel pieces retains exactly one of each legal perpendicular piece. Existing crossing, terrain, ghost and reinforcement tests pass. No saved field or protocol change; already-paid existing overlaps are not silently removed because their occupants and economic contributions may require a deliberate recovery decision.
