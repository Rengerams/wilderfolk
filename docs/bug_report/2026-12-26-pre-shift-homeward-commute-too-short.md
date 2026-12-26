# Pre-shift sleep plan underestimates homeward travel

- Bug: a planned two-hour commute leaves only one hour for returning home before a seven-hour sleep window, even though departure for the next shift correctly reserves two hours.
- Status: resolved locally — deterministic reproduction confirmed; focused regressions passed.
- Severity: medium (sleep debt, long-commute workers).
- Date discovered: 2026-12-26.
- Version/build: 0.6.5.2, main `b87c67f59bb9d9d50441567b523a1a1f12c73506`.
- Owner module: `humanSchedule.preShiftSleepPlan`; `humanTick.observeHumanSleep` retains the actual arrival observation.

## Status history

- 2026-12-26 — investigating: in the D330 save, 197 adults had exactly zero rest at 21:35 and 267 were below 20%. The schedule test isolates a reproducible short return allowance, not the historical cause of each person's rest debt.

## Observed and expected behavior

For Monday 07:00 duty and a two-hour planned commute, the settler must depart by 05:00 and sleep by 22:00 to obtain seven hours. The old plan begins the mandatory homeward journey at 21:00, allowing just one hour for a two-hour trip. A return starting at 20:00 allows the full planned journey while preserving bedtime and departure.

Run `vitest run tests/humanSchedule.defaultWindow.test.ts -t 'longer return commute'`: fails on the original code at the expected 20:00 homeward transition.

## Root cause / repair

`preShiftSleepPlan` used the planned commute for wake time but a fixed one-hour return lead. Use the same planned commute in both directions, with a one-hour minimum for nearby workers. This does not claim that every free-time activity is at the workplace, that every path can be traversed in the planned time, or that sleep has already begun. Actual indoor arrival, duty priority, age-aware child schedules and the physics owner still determine sleep.

## Save/migration impact

None. Modify only a read-only schedule projection; no new state or sleep credit.

## Verification

- Baseline: the two-hour return boundary test failed.
- Patched schedule and related tests: passed.
