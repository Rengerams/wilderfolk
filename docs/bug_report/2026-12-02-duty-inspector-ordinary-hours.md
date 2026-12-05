# Inspector shows ordinary work hours for hospital and prison workers

- Bug: A doctor or prison guard's activity projection reports the colony's ordinary 07:00–16:00 window instead of their actual shift, and their timing is recomputed in several consumers.
- Status: resolved
- Severity: medium
- Date discovered: 2026-11-28
- Version/build: 0.6.5.2 development tree (plan baseline 4277716; re-checked on the implementation head)
- Reporter: shift-scheduling plan review, confirmed by source trace and a regression test
- Area: workplace duty, inspector projection, movement and sleep timing
- Owner module: `src/game/workDuty.ts` (duty projection), `src/game/hospitalShifts.ts` (doctor rota), `src/game/prisonShifts.ts` (prison watch)
- Related PR/commit: PR #268 (A1 canonical duty windows)

## Status history
- 2026-11-28 — open: static source trace showed the projection reading the ordinary schedule for every non-venue workplace.
- 2026-12-02 — resolved: one absolute current/opt-in upcoming duty result now drives status, movement, sleep and absence reasons; regression added.

- 2026-12-04 — resolved: follow-up makes the duty projection read-only even on cold start; the simulation owns commitment.

- 2026-12-05 — resolved: special-duty labels now include the canonical times the inspector displays.

## Observed behavior
The inspector's schedule row was built from `getWorkScheduleLabel(getWorkSchedule(state))` for every workplace that was not a venue. A doctor on the 08:00–16:00 or 00:00–08:00 hospital rota, and a prison guard on a 23:00–08:00 watch, therefore displayed the ordinary 07:00–16:00 window even while their `onShift` flag was correct.

The same shift timing was also recomputed in several places: `humanTick` scanned two calendar days for a doctor's next start and called a separate hospital commute predicate, `workAbsence` repeated the hospital on-shift and commute checks, and `workAbsence` re-exported `resolveShift`. Each duplicate could drift from the roster owner.

On PR #266 the projection later carried the correct numeric fields but omitted them from special-duty labels. The panel renders only the label and status, so the times were not visible.

## Expected behavior
The inspector must show the effective duty window produced by the workplace's policy owner. `workDuty.resolveShift` is the single duty interface: `state.tick` is the only time input, the current absolute window is always returned, and an upcoming window is returned only when a caller opts in. Current-only queries must not search a future calendar.

## Reproduction steps
1. Create a completed Hospital with five posted doctors and set the tick to 10:00 on a workday.
2. Read `getHumanActivityProjection` for the doctor assigned the 08:00–16:00 slot.
3. Before the fix the schedule label read `07:00–16:00`; after the follow-up it reads `Hospital shift · 08:00–16:00 · on shift`.

## Evidence
`tests/workDuty.window.test.ts` asserts the doctor's projection schedule is `{ label: 'Hospital shift · 08:00–16:00', startHour: 8, endHour: 16, onShift: true }` and that a prison guard's current window spans midnight. `tests/hospitalShifts.test.ts` now reads the absolute `doctorHospitalDuty` window for the pre-midnight commute.

## Root cause
The projection did not consume the duty owner's actual window; it substituted the ordinary schedule, and the duty timing was duplicated across realtime, absence and projection callers.

## Fix / proposed fix
`workDuty.resolveShift` now returns one `ShiftDuty` with an absolute `DutyWindow` (`startTick`, exclusive `endTick`, kind) and an opt-in upcoming window. `hospitalShifts.doctorHospitalDuty` and `prisonShifts.prisonDutyWindows` expose the hospital and prison absolute intervals from their existing owners. The duplicated hospital on-shift/commute predicates and the `workAbsence` re-export were removed, and every consumer was migrated to the duty result.

Follow-up in 92c829c / 75c16cf removes plan initialization from query paths. Cold-start duty can be projected without persisted writes; the existing simulation pass reconciles the plan before realtime.

The subsequent projection fix formats the already-derived hours through the existing schedule label helper and renders them through the unchanged inspector. Regression coverage includes an overnight prison watch and a venue crew window.

## Save/migration impact
None. All duty state is derived; no persisted field changed.

## Verification result
PASS: `tests/workDuty.window.test.ts`, `tests/hospitalShifts.test.ts`, `tests/prisonShifts.test.ts`, `tests/workAbsence.reasons.test.ts`, `tests/hospitalWalk.regression.test.ts`, `tests/pregnancyHospitalWork.test.ts`, `tests/prisonFestivalWorkContinuity.test.ts`, `tests/prisonGuardOnDuty.postStay.test.ts`, `tests/humanStatus.projection.test.ts`. TypeScript app and vitest projects typecheck. Original verification above is retained. On fd28a48 standard CI and cumulative phase gate passed; browser inspection not run.
