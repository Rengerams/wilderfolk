# Unused realtime duty lookahead

- Bug: The realtime worker tick requests future schedules even for sites and watches that only use current duty.
- Status: resolved
- Severity: low
- Date discovered: 2026-12-04
- Version/build: 0.6.5.2 development, 9074957
- Reporter: Independent architecture audit
- Area: Work duty and simulation pacing
- Owner module: humanTick.ts selects what it reads from workDuty.ts
- Related PR: [#266](https://github.com/Rengerams/wilderfolk/pull/266)

## Status history

- 2026-12-04 — resolved: request upcoming duty only for departure and sleep planning.

## Observed behavior and reproduction

Tick a builder assigned to an unfinished building. The realtime duty caller explicitly searches for the next window, then ignores that result. An active prison watch also uses its current interval only.

## Expected behavior and fix

Use the current-only duty projection at unfinished workplaces and active prison watches. Request the upcoming projection for a prison guard without a current watch and for the existing sleep and departure consumers.

## Save and migration impact

None. Duty remains a read-only projection of existing simulated state.

## Verification

The production attendance suite observes calls during a real construction tick and checks that witnessed construction accrues without requesting a future window. The prison continuity suite exercises the overnight watch and weekly turnover.
