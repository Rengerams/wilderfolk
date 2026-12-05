# Moon Howler transformation discards earned human work at day close

- Bug: A temporary Moon Howler transformation before 23:55 excludes earned human attendance from production and skill settlement.
- Status: resolved
- Severity: high
- Date discovered: 2026-12-04
- Version/build: 0.6.5.2 development, PR #266, review on b14e827f
- Reporter: Codex inline review
- Area: daily production, attendance, skills and physiology
- Owner module: dailyBuildingEconomy.ts (settlement), workAttendance.ts (witnessed work), playerHuman.ts (shift ownership), skills.ts (skill pricing/credit), humanPhysiology.ts (needs multiplier)
- Related PR/commit: [PR #266](https://github.com/Rengerams/wilderfolk/pull/266), [fix fd28a48](https://github.com/Rengerams/wilderfolk/commit/fd28a48e7d7bdc2c0519f851024bd463873ba8aa)

## Status history
- 2026-12-04 — open: review reproduced zero farm output after a transformation despite 108 verified work ticks.
- 2026-12-04 — resolved: real gameTick farm regression passes in human and transformed forms; all nine code-head workflows pass.

## Observed behavior
After the D8 move to final-tick settlement, full-moon transformation at 22:00 removes the worker from the ordinary human list before production. The review observed 15 food in human form and zero after transformation with the same 108 attendance ticks. Attendance is then reset, losing the unpaid work.

## Expected behavior
The earned human shift is settled once using its witnessed site/job and saved human needs, including output, skill and qualifying career credit. A transformed settler is not considered active human service staff. Zero attendance earns nothing.

## Reproduction steps
1. Create a completed farm and an adult assigned farmer with 108 witnessed ticks.
2. Compare a human control and the same worker after transformToWerewolfForm, before the final daily tick.
3. Execute gameTick at 23:55; compare farm ledger, skill, career history and cleared attendance. Advance one further tick and check credit is not duplicated.

## Evidence
[Review finding](https://github.com/Rengerams/wilderfolk/pull/266#discussion_r4798664044); the named regression in tests/production.attendancePacing.test.ts passes in [phase compliance](https://github.com/Rengerams/wilderfolk/actions/runs/47320648035) (365/365). An absent transformed control earns no output or career credit.

## Root cause
The production and related settlement readers used current human form instead of the existing human shift-owner predicate. Current roster membership and predator needs are not proof of earned human work.

## Fix / proposed fix
Production reads the canonical human shift owner and witnessed attendance, construction indexes earned Builder work by site, ecology/workshop readers retain eligible temporary forms, skill pricing and credit use the same shift ownership and needs pricing uses the saved human reserves. Live service staffing remains human-only. No second scheduler or persisted field introduced.

## Save/migration impact
Existing attendance and Moon Howler saved-human needs fields are reused; no schema bump. Worker transport and standard CI passed. Exhaustive transformed-form save/handoff/rollback and all other service-consumer behavior are not independently verified.

## Verification result
PASS: named real gameTick farm regression, 365 phase tests, 3,681 standard changed-suite tests, all three population comparisons with zero invariant errors, calendar, Knip, worker transport and housing gate on fd28a48. Browser inspection not run. No local execution claimed.
