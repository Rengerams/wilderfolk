# Crew presence divided the building's base output by headcount

- Bug: A producer's fixed base yield was multiplied by the per-worker average attendance, so adding a helper who worked fewer hours could lower the day's output.
- Status: resolved
- Severity: high
- Date discovered: 2026-12-08
- Version/build: 0.6.5.1
- Reporter: gameplay audit of the current source
- Area: Daily production
- Owner module: `src/game/dailyBuildingEconomy.ts` (`tickBuildingProduction`); parity estimate in `src/game/workshopEconomy.ts`
- Related PR/commit: none yet

## Status history
- 2026-12-08 — resolved: production and the workshop estimate now price collective crew-hours over one shift.

## Observed behavior

`buildingWorkerStats.attendanceShare` was `getWorkplacePresenceShare(workedHoursSum / count, …)`, i.e.
the per-head average share. Every producer then multiplied its whole output by that share, including
the fixed base term:

`output = (12 + 5n) · (H / (n·S)) · rest = (12/n + 5) · H/S · rest`

For a fixed amount of labour, the base 12 is divided by the number of hands. One full-time farmer
produced 17; the same 9 crew-hours split across three farmers produced 9; adding a half-day helper to a
full-time farmer produced 16.5.

The same average was copied into `estimateWorkshopGold`, so the panel forecast shared the distortion.
Construction already priced each builder's own share, and the forge already used `count × share`
(`H/S`), so the file contained the correct collective rule beside the wrong one.

## Expected behavior

More attended hours never reduce a day's output, and the same crew-hours split across more hands must
not cut the base yield. This matches the forge's `crew = count × attendanceShare` and the construction
owner's monotonic contribution rule.

## Reproduction steps
1. Build a Farm with one assigned farmer and witness a full 9-hour shift.
2. In a second colony, assign two farmers and witness 9 and 4.5 hours respectively.
3. Run the 18:00 production tick: the two-worker farm produced less than the one-worker farm.

## Evidence

- `src/game/dailyBuildingEconomy.ts` — `attendanceShare` computed from `workedHoursSum / stats.count`.
- `src/game/dailyBuildingEconomy.ts` — the Farm, Quarry, Mine, Lumber Mill, Store, Market, Greenhouse and Workshop branches multiply `totalMult`, which included that share.
- `src/game/workshopEconomy.ts` — the same average was used for the forecast.

## Root cause

The presence share was defined per head but applied as a building-level activity factor, coupling the
fixed base yield to crew size.

## Fix

`attendanceShare` now passes `workedHoursSum` (the crew's collective hours) into the shared
`getWorkplacePresenceShare`, and the workshop estimate sums the same hours. Full-attendance output is
unchanged; partial shifts are monotone.

## Save/migration impact

None. Only the future production multiplier changes.

## Verification result

- PASS: `npx vitest run tests/production.attendancePacing.test.ts` (new cases: a half-day helper never lowers output; shift credit + accepted-output bonus remain separate).
- PASS: `npm run test:types`, `npm run lint`, full standard gate.
