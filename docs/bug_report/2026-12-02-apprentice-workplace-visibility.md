# Apprentices remain visible at work

- Bug: stationary apprentices do not enter their mentor's workplace after arriving.
- Status: resolved
- Severity: low
- Date discovered: 2026-12-02
- Version/build: 0.6.5.2 development, main
- Reporter: player observation
- Area: human movement and map presentation
- Owner module: `src/game/humanTick.ts` (activity dispatch), `src/game/simulation/humanMovement.ts` (existing building entry)

## Status history
- 2026-12-12 — resolved: verified in the merged tree; the current standard and full gates pass.
- 2026-12-02 — investigating: static source trace confirms an explicit apprentice-only entry exclusion; removed on the fix branch; regression CI pending.

## Observed behavior
Apprentices remain visible at their training site while ordinary stationary workers enter the same building.

## Expected behavior
Apprentices use the ordinary workplace entry and departure rules. They remain visible while commuting and do not occupy a production roster seat.

## Reproduction steps
1. Place an adult apprentice with a reciprocal qualified master at a staffed farm during an ordinary workday.
2. Allow the apprentice to reach the canonical building access point during the shift.
3. Before the fix, the apprentice's indoorBuildingId stays unset even though work presence is credited.

## Evidence
The existing `resolveHumanWorkplace` returns the master's site for the apprentice. The ordinary work commute branch in `tickHumans` explicitly gated `enterHumanBuilding` on `!apprenticeSite`.

## Root cause
A special-case visibility exception bypassed the canonical entry function for apprentices.

## Fix / proposed fix
Remove the exception and call the existing `enterHumanBuilding(entity, workplace, onJobShift)` for both. Preserve duty, attendance, hunting and patrol paths; no renderer rule or new function.

## Save/migration impact
None. Existing indoorBuildingId and shift-end release are reused.

## Verification result
Static source trace: confirmed. Existing `tests/settlers.indoors.test.ts` extended to cover apprentice commute, arrival, witnessed attendance, retained indoor presence, departure and unchanged roster. Runtime tests, typecheck, lint, build and browser verification: NOT RUN in this GitHub-only environment; CI pending.
