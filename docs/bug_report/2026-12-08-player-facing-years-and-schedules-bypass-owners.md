# Player-facing years and schedules bypassed their owners

- Bug: The battle report and leader inspector printed the stored zero-based year ("Year 0"), and the settler explanation hardcoded/reformatted the work window instead of using the schedule owner.
- Status: resolved
- Severity: medium
- Date discovered: 2026-12-08
- Version/build: 0.6.5.1
- Reporter: UI/UX audit of the current source
- Area: Presentation, calendar and schedule
- Owner module: `src/game/dayCycleClock.ts` (`displayYear`), `src/game/workSchedule.ts` (`getWorkSchedule`, `getWorkScheduleLabel`)
- Related PR/commit: none yet

## Status history
- 2026-12-08 — resolved: all three surfaces use the existing owners.

## Observed behavior

`BattleReportScreen` received `Year ${world.year}` and `SelectedEntityPanel` printed
`state.leaderSinceYear` directly; `WarfareStatus` re-implemented `year + 1`. `WorldState.year` counts
closed years from 0 and every other player surface uses `displayYear`. During the first year the header
said "Y1" while the report said "Year 0" and the inspector "In office since Year 0".

`explainSettler` built `07:00 – 16:00` itself (or a hardcoded default) while the header and building panel
used `getWorkScheduleLabel`, which prints `07:00–16:00`; the same setting appeared as two values.

## Expected behavior

`displayYear` is the one year conversion; `getWorkSchedule` supplies the fallback and
`getWorkScheduleLabel` the format.

## Reproduction steps
1. Start a colony in year 0 and open a battle report or the leader inspector.
2. Observe "Year 0" beside the header's "Y1".
3. Open the settler explanation; observe a differently spaced/short-hour schedule label.

## Evidence

- `src/App.tsx`, `src/components/SelectedEntityPanel.tsx`, `src/components/WarfareStatus.tsx`.
- `src/game/dashboardData.ts` — `explainSettler` schedule row.
- `tests/displayYear.oneBased.test.ts` — the one-based contract.

## Root cause

Presentation code re-derived a display rule instead of importing the existing owner.

## Fix

Imported `displayYear` in the three surfaces; `explainSettler` now calls
`getWorkScheduleLabel(getWorkSchedule(state))`.

## Save/migration impact

None.

## Verification result

- PASS: `tests/displayYear.oneBased.test.ts` (new render case: the leader inspector prints "Year 1" for stored year 0), `tests/dashboardData.suggestionLabels.test.ts`, `tests/workSchedule.test.ts`
- PASS: `npm run test:types`, `npm run lint`, full standard gate.
