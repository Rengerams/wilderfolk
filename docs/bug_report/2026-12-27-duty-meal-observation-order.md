# Actual meal missed by historical duty observation

- Bug: An off-post worker who consumes a meal during duty was recorded as unknown or another non-meal reason before the meal happened.
- Status: resolved
- Severity: medium
- Date discovered: 2026-12-27
- Version/build: merged #310, 0.6.5.2
- Reporter: review of #310, reproduced in tick fixture
- Area: witnessed duty history
- Owner module: `humanTick.ts` (sampling order), `workAbsence.ts` (reason predicate), `workAttendance.ts` (actual recorder)

## Status history
- 2026-12-27 — resolved locally by moving final observation after the meal attempt.

## Observed behavior and reproduction
At a scheduled clock hour, an otherwise healthy hungry farmer away from the work site eats through the existing meal owner. Their last meal tick equals the current tick, but the earlier duty sample cannot see it.

## Expected behavior
Record the observed meal at the real duty tick. Do not invent historical reasons from later snapshots. Preserve the presence verdict and scheduled counts.

## Root cause and fix
`recordObservedDutyTick` ran before `tryEatColonyMeal`. It now finalizes after the actual meal attempt, before starvation cleanup or off-screen decision exits, using the same real presence and threat/ward observations.

## Save/migration impact
None. Already-recorded unknown samples are not retrospectively rewritten.

## Verification result
PASS: `tests/workAttendance.observedCauses.test.ts` includes a real on-duty absent farmer who actually eats, records precisely one `eating` miss, and retains linked save/worker/rollback coverage.
