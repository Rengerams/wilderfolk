# Auto-play demolishes functioning storage and unusable plots

- Bug: Auto-play treats duplicated buildings with empty staff rosters as redundant without checking their capacity, service, supply need or whether removal creates a legal home plot.
- Status: resolved
- Severity: high
- Date discovered: 2026-12-27
- Version/build: 0.6.5.2, main `82559e31`
- Reporter: seeded full-year producer verification and deterministic command reproductions
- Area: auto-play housing, logistics and production
- Owner module: `virtualPlayer.ts`; canonical capacity and placement are read from `economy.ts` and `placementUtils.ts`.

## Status history
- 2026-12-27 — reproduced harmful clearance, validated safer fallback and legal surplus clearance.

## Observed behavior
The standalone exact-main 360-day producer run completed at 571 settlers without simulation invariant errors or exhaustion deaths. At D330 food storage was 31,200 and food stock 26,697. At D360 capacity was 5,200, stock 13,225, 30-day net food -13,489, and 7-day net -9,306. The bot issued 48 demolition commands over the year. The benchmark did not retain individual demolition targets, so these numbers alone cannot assign every lost storage building to this defect.

A deterministic small land parcel with a full home and two storage buildings proved that the old bot demolished a Silo or Store instead of upgrading the home. Explicitly executing such a player command reduced capacity below the retained stock and left zero production headroom. The old bot also attempted to clear duplicate Silos, Stores, Roads and Quarries on an all-water map, even though no removal could make the terrain buildable.

## Expected behavior
Storage, infrastructure, service facilities and needed producers are not redundant merely because the staff roster is empty. The bot may clear only a duplicated, unstaffed, surplus producer if the canonical placement check confirms that a legal House plot becomes available after removal. Otherwise consider a lawful home upgrade.

## Root cause and fix
`findRedundantOutbuilding` only checked completion, occupants and duplicate type. It now uses the existing material demand and measured/forecast food need, preserves every storage capacity returned by `computeStorageMax`, and compares the real before/after placement through `findPlacementSpot`. A single clearance decision is evaluated only within the genuine no-plot housing branch; the second redundant call in the decision ladder is removed. Explicit player demolition remains unchanged and still preserves over-cap stock.

## Reproduction and verification
Tests show the rejected cases on water, protection of storage, roads and needed farms/quarries on a real land parcel, and a positive case in which removing a surplus empty Quarry exposes the plot and the next actual command builds a new House. The storage regression verifies zero intake headroom after a manually approved over-cap removal. Six affected suites: 215 tests passed. This is a demonstrated cause of production blocking, not yet full-year balance acceptance; the new annual observation will record actual demolition targets, capacities and heating.

## Save/migration impact
None.
