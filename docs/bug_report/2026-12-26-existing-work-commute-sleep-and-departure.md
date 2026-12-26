# Existing long commutes shorten sleep and cancel morning departure

- Bug: a retained job with a long home-to-work commute still plans sleep with a two-hour new-hire ceiling; departing workers can subsequently abandon the work route as the straight-line remaining ETA becomes shorter than the time until duty.
- Status: resolved locally; focused regressions passed.
- Severity: high (large-colony fatigue, late attendance and harvest reliability).
- Version/build: 0.6.5.2, roadmap integration `7f3b58414932cae398992a2bfc552c5fa55414ca`.
- Canonical owners: `humanTick.tickHumans`, `humanSchedule.preShiftSleepPlan`, `commuteReach.commuteLeadHoursFor`.

## Evidence

In the actual D330 colony at 21:35, 176 of 272 employed non-soldier adults with home-to-work centre distance at least 1,000 px had rest below 20; among 126 employed non-soldier adults within 200 px only two had rest below 20. These are geometric-distance correlations, not a route quote or proof of every prior cause. Late harvest viability depends on real attendance.

A deterministic real-game-tick fixture keeps an existing farm worker 1,200 px from home. At 19:00, the old hire-ceiling bedtime plan has not begun the homeward commute, despite the worker having less than its planned journey available before sleep. At 05:00 the worker begins the commute; when already near the site before 06:00, the shrinking remaining ETA cancels that same work journey. Both regressions fail on the original code.

## Repair

The existing commute-lead owner prices the planned home distance for retained ordinary, venue and hospital duty without the new-hire ceiling. The departure decision uses at least that planned lead, so closing the distance no longer cancels the planned commute. An active hotel lodging continues using its local remaining ETA. The specially scheduled prison route and rest interval, eligibility cap for assignments, witnessed attendance, movement and actual sleep credit remain unchanged.

## Verification

Run `vitest run tests/settlers.indoors.test.ts -t 'long existing home commute|keeps the existing day-job commute'`. Both new tests fail on the original and pass with the repair. Related indoor, human schedule, hotel, production attendance, prison, hospital and venue suites pass (303 tests across 11 files). The existing D330 overnight and full-year checks remain separate evidence; no claim that all late-year fatigue is eliminated.
