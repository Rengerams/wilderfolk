# Housed recruits begin far from their assigned home

- Bug: A newly purchased settler starts at the first completed house even when their assigned residence is across the map.
- Status: resolved locally
- Severity: high
- Date discovered: 2026-12-27
- Version/build: 0.6.5.2, merged #310
- Reporter: owner D338 hotel crowding and exhaustion, source verification
- Area: newcomer arrival and housing
- Owner module: `settlerInteractionActions.ts`; existing `housingPipeline.seatRecruitedSettler` for assignment

## Status history
- 2026-12-27 — resolved locally by placing only the newly created resident at a validated assigned-home frontage if available.

## Evidence
Actual private D338 save: 519 of 1,676 adults below 20 rest, including 358 with zero. 111 of 112 staffed-hotel beds reserved: all guests assigned a permanent home, 90 more than 1,000 world units away from it. 200 of 204 adults not alive in the earlier D330 snapshot have rest below 20 (versus 319 of 1,472 continuing adults). This is a correlation, not evidence that every tired settler was caused by recruitment. The command's spawn origin was always the first house, before assignment to potentially remote residences.

## Expected behavior
A housed new arrival starts at a real walkable entrance to their residence. Existing residents never teleport, and an earlier homeless queue must still have priority.

## Fix and verification
Use the canonical building centre for the provisional anchor and the existing building-access owner to select a valid frontage after newcomer-only placement. No change to housing ranking rules, resource costs, RNG draws, population caps, or job admission. No approach is invented if none is valid. `tests/workerCommand.roundtrip.test.ts` verifies a distant villa, actual frontage, unchanged incumbents, and exact recruit cost.

Actual D338 replay assigned the recruit to residence #447, centre (2040,200), roughly 967 world units from the first house. The new arrival was at its validated entrance (2040,241), with one added settler and no invariant errors over the next 36 ticks.

## Save/migration impact
None. Already-spawned settlers retain position and their actual need history; the new admission behavior is prospective.
