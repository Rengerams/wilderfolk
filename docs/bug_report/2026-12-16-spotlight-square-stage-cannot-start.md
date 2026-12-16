# Spotlight cannot start at a built-up Village Square

- Bug: a completed Village Square with a clear painted stage mark can never host Spotlight Lore when a neighbouring building shares only the mark's 10 px grid tile, and a 10-singer ring offers no fallback to the six-to-nine singers that would fit.
- Status: resolved
- Severity: high
- Date discovered: 2026-12-16
- Version/build: 0.6.5.1 save loaded by the 0.6.5.2 working tree
- Reporter: owner-provided save, "spotlight lore is not working"
- Area: Spotlight Lore stage selection and ring seating
- Owner module: `src/game/spotlightLore.ts` — `squareStagePoint`, `buildSpotlightLoreScene`; `src/game/pathfinding.ts` — `isExactWorldPointWalkable`
- Related: [Spotlight stage lands off the middle of the Village Square](2026-11-03-spotlight-stage-off-square-centre.md), [Spotlight chorus slots stacked](2026-11-03-spotlight-chorus-slots-stacked.md)

## Status history
- 2026-12-16 — resolved: exact-point stage validation and largest-fitting chorus seating were added, with regression cases for the exact mark and the crowded ring.

## Observed behavior

The owner's save (`wilderfolk-New-Frontier-Y2-D231.json`, tick 170339, day 591) has a completed Village Square at `(2100, 1380)` on a 2560×1920 map. The painted stage mark is `(2100, 1346)`. A completed School at `(2120, 1320)` has its solid footprint ending at `y = 1343`, so the mark is physically clear on the square; the school only stamps the shared grid tile `(210, 134)`.

The natural event could not start because `squareStagePoint` rejected the mark. The debug preview also failed:

- `nearestWalkableWorldPoint` returned `(2095, 1355)` for the mark, because its start tile was blocked by the school. The equality check then rejected the exact mark.
- With 482 adult men available, the preview selected the 10 nearest men and `buildSpotlightLoreScene` failed at slot 5 on the crowded ring. Re-seating the same mark with 8 men succeeded, but no smaller-cast attempt existed.

## Expected behavior

The painted square middle remains the authoritative stage mark: a solid building blocks it only when the footprint actually covers the point, never because it shares a grid tile. A completed square hosts a 6–10-man chorus; the stage selects the largest cast that can be seated instead of failing whenever the maximum does not fit.

## Reproduction steps

1. Load the owner save, or create the deterministic fixture with a completed square at `(520, 360)`, a completed school at `(540, 300)` and a 10-man off-duty chorus nearby.
2. Run the `?debug=1` Guide action **Run Spotlight Event** (or call `maybeStartSpotlightLore` at an eligible weekend 19:00).
3. Observe that the event refuses to start. The owner save's stage mark used to be rejected; after that fix, the 10-man ring still failed while an 8-man ring succeeded.

## Evidence

- Save: `spotlightLore` is `null`, `spotlightLoreLastDay` is `132`, the square is completed and no festival/election/raid gate is active.
- Source trace: `squareStagePoint` compared the tile-snapped point with the exact mark; `buildSpotlightLoreScene` required every initially selected singer to find a slot and returned `null` on the first failure.
- Deterministic fixture measurements at the painted mark: 10 singers fail at slot 5, 9 fail at slot 4, 8 succeed, 7 fail at slot 3, 6 succeed.
- After the fix, the owner save's debug preview starts at `(2100, 1346)` with 8 performers.

## Root cause

Two independent assumptions stacked up. The stage-location check delegated exact-point acceptance to a 10 px tile snapshot, so a neighbouring solid's tile coverage could reject a clear painted point. The ring builder also fixed the cast at the maximum selected size before placing even one singer, so a blocked arc could reject an otherwise valid 6–10-person performance.

## Fix / proposed fix

- `pathfinding.isExactWorldPointWalkable` reuses the shared grid for terrain and bridge passability but tests solid building footprints by their exact geometry. `spotlightLore.squareStagePoint` now accepts the exact painted centre only when that point is truly clear.
- `buildSpotlightLoreScene` tries the ordered chorus candidates from their largest size down to `SPOTLIGHT_MIN_CHORUS` and returns the largest ring that fully seats.
- `stageSpotlightLoreCast` clears and places only the selected prefix, so unselected candidates keep their normal state.

## Save/migration impact

None. No saved fields change; existing valid scenes and `normalizeSpotlightLoreOnLoad` keep their current contract. The reported save needs no migration.

## Verification result

- `npx vitest run tests/spotlightLore.test.ts tests/pathfinding.test.ts` — PASS (69 tests).
- `startSpotlightLoreDebug` on the owner save — PASS: ready scene at `(2100, 1346)` with 8 performers.
- `npm test -- standard` — PASS: 492 test files and 3,833 tests, including type-check, lint, ownership, semantic and duplicate gates.
- `npm run build` — PASS, including the production bundle.
- Browser presentation capture — NOT RUN; the simulation scene state was verified through the real save loader and debug command.
