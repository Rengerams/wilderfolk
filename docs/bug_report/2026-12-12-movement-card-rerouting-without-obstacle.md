# Movement card called every detour "Rerouting" without naming the obstacle

- Bug: The settler movement card reported "Rerouting" whenever a walk had to go around a blocked direct line, without saying whether water, impassable ground, a building or a wall was in the way. In the supplied save 246 of 832 walking settlers showed this warning, making normal village detours look like a pathfinding fault.
- Status: resolved
- Severity: medium
- Date discovered: 2026-12-12
- Version/build: 0.6.5.1
- Reporter: player save report (`wilderfolk-New-Frontier-Y2-D164.json`)
- Area: settler inspector / movement explanation
- Owner module: `src/game/pathfinding.ts` (`getRouteBlockReason`); `src/game/movementExplanation.ts`
- Related PR/commit: none yet

## Status history
- 2026-12-12 — resolved: the path owner classifies the blocker and the card names it in neutral wording.

## Observed behavior

`getRouteObstruction` returns `rerouting` whenever a route exists around a blocked direct line. The
movement card printed the fixed line:

> Rerouting — the direct line is blocked, so they walk around.

with a warning tone. It did not distinguish an ordinary walk around a house from a water crossing. A
census of the supplied save found:

| Status | Settlers |
| --- | ---: |
| rerouting | 246 |
| clear | 45 |
| blocked | 2 |

Most were simply walking home around roads, buildings or water. Two shared house `#1380` whose access
pocket was enclosed by later construction; those are genuinely unreachable and remain a separate
placement issue.

## Expected behavior

A detour is a normal route, not a warning. The card should say what class of obstacle forced it:
water/impassable ground, or a building/wall.

## Reproduction steps
1. Load the supplied save.
2. Select settlers `#1579` (water detour), `#1618` (blocked-ground detour) or `#1644`
   (building detour).
3. Before the fix, all three show the same "Rerouting" warning.

## Evidence

- `movementExplanation.PATH_STATUS_LINES.rerouting` — one generic warning string.
- `getRouteObstruction` — returns only a status, no blocker.
- Save census above; `#1579` first blocker is water, `#1618` blocked ground, `#1644` a wood
  storehouse.

## Root cause

The path owner exposed a binary "detour" verdict without the obstacle class, and the inspector invented
a warning label instead of explaining the route.

## Fix

Added read-only `getRouteBlockReason`, which reuses the same path grid and supercover line check and
returns `terrain` (water or impassable ground) or `structure` (building/wall). The movement card now
prints:

- `Detour — water or impassable ground crosses the direct line; the walk goes around it.`
- `Detour — a building or wall crosses the direct line; the walk goes around it.`

Both use a neutral tone. The underlying status enum and steering behaviour are unchanged.

## Save/migration impact

None. Read-only inspector projection.

## Verification result

- PASS: `tests/pathfinding.segmentTraversal.test.ts` (new terrain/structure/clear cases; 31 tests).
- PASS: supplied-save probe: `#1579` now says water, `#1618`/`#1644` say building or wall, all neutral.
- PASS: `npm run test:types`, standard gate.
