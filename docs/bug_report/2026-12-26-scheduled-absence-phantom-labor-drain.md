# Scheduled absences drain physiology as witnessed work

- Bug: scheduled workers spend labor stamina and extra nutrition without actually reaching their job; a witnessed builder without a regular employment pointer instead receives ordinary awake drain.
- Status: resolved locally — reproduced through real game ticks; focused regressions passed.
- Severity: high (large-colony work attendance, fatigue and production).
- Date discovered: 2026-12-26.
- Version/build: 0.6.5.2, main `b87c67f59bb9d9d50441567b523a1a1f12c73506`.
- Owner module: `humanTick.ts` (observations), `simulation/humanPhysiology.ts` (single needs mutation), existing `workAbsence.resolveWorkPresence` (witness).

## Status history

- 2026-12-26 — investigating: the D330 save has 2,094 living player humans, 1,463 adults; 120 adults had stamina below 15 and 25 exactly zero at 21:35. This is snapshot evidence of exhaustion, not proof of every prior cause. Deterministic game-tick tests verified a separate phantom-labor cost.

## Observed behavior and reproduction

A fully rested farmer remains far from the Farm while on shift. A game tick credits one scheduled tick and no presence, but deducts 0.5 stamina (6/h) regardless of whether the worker was stationary or walking. The intended costs are 2/h awake or 5/h walking. Conversely a builder with witnessed presence at an unfinished site but no regular `workerBuildingId` loses only the ordinary nutrition rate of 1.2/h instead of 1.36/h including the work cost.

Run `vitest run tests/settlers.indoors.test.ts -t 'charges absence|charges a witnessed'`. All three baseline tests fail. The same tests then observe actual workplace arrival and retain the established job.

## Root cause and repair

The realtime tick already computes canonical `workPresence` for attendance. Its needs observation independently treated any scheduled regular job/apprenticeship as work, and excluded builders without that pointer. Supply the actual presence instead; the physiology owner remains the only mutator and retains the existing labor aptitude, nutrition and recovery rules. Night recovery becomes owed only after witnessed overnight labor; a separate transient observation of duty progress prevents clearing owed recovery during a short absence inside a still-committed shift. The pending state, existing saved needs, and release after duty remain authoritative.

No staffing, pathfinding, overtime or attendance ledger eligibility changes. No schema change. Scheduled obligations continue to protect duty from discretionary sleep or social activity.

## Verification

- Baseline: three focused realtime cases and the new night-recovery interruption case fail as expected.
- Patched needs, sleep, indoor and related tests: passed, including production attendance pacing.
- A measured need deficit is not proof of a meal shortage: the inspected D330 colony had recent seven-day food net +702/day, 30-day net −56/day. No claim that wider late-game food or housing balance is solved by this change.
