# Hospital rota never rotates with three doctors and moves started shifts on roster changes

- Bug: A hospital with exactly three posted doctors kept the same doctor on the same clock slot every day, and a roster reorder, transfer, death or jail/release could change who held an already-started shift.
- Status: resolved
- Severity: medium
- Date discovered: 2026-12-02
- Version/build: 0.6.5.2 development tree (A1 duty contract head `447459a7`; re-checked on the A2 implementation head)
- Reporter: shift-scheduling plan review, confirmed by source trace and a new regression test
- Area: hospital doctor rota, duty, coverage projection
- Owner module: `src/game/hospitalShifts.ts`
- Related PR/commit: PR #269 (A2 hospital rotation and safe roster transitions)

## Status history
- 2026-12-02 — open: static source trace showed the roster index advancing by `HOSPITAL_SHIFTS_PER_DAY` per calendar day, which is a no-op for a three-doctor roster, and no committed identity behind an in-progress shift.
- 2026-12-02 — resolved: daily `+1` rotation, identity-committed daily slots, minimum rest and immutable started shifts are implemented and covered by `tests/hospitalShifts.test.ts`.

- 2026-12-04 — resolved: a future reservation retains the prior started interval, and cancellation restores it even with destination-first reconciliation.

## Observed behavior
`hospitalDoctorRoster` selected `posted[(day * 3 + slot) % posted.length]`. For `n = 3` the day term is a multiple of the roster size, so slot 0 was always the first occupant, slot 1 always the second and slot 2 always the third. No doctor ever rotated into another shift, and no doctor ever received a rest day. Because duty was derived only from the current occupant array, `syncJobBuildingOccupants` rebuilding that array from human order could also move an already-started shift to another doctor after a transfer, death or reorder.

## Expected behavior
D1/D2: advance the roster offset by one crew index per absolute calendar day. For a stable roster `P` of size `n`, day `d` slot `s` uses `P[(d + s) mod n]` for `0 <= s < min(n, 3)`; the remaining doctors are explicitly off duty. A committed shift that has started is immutable: a doctor who becomes ineligible stops active duty but cannot erase their last committed shift, and a vacated started slot stays uncovered rather than being backfilled. Across days and hospitals, a doctor has at most one committed shift per calendar day and at least eight hours between committed shifts.

## Reproduction steps
1. Create a completed Hospital with exactly three posted doctors and read `hospitalDoctorRoster(ward, day)` for consecutive days.
2. Before the fix every day returned the same three doctor/slot pairs; after the fix day 0 is `[A, B, C]`, day 1 is `[B, C, A]`, day 2 is `[C, A, B]`.
3. Mid-day, transfer the doctor on a started evening shift away and reconcile the roster. Before the fix the formula moved the started slot to the new occupant order; after the fix the slot keeps its committed doctor and becomes genuinely uncovered.

## Evidence
`tests/hospitalShifts.test.ts` covers the stable `+1` rotation for rosters of 1–5 doctors across two full cycles, one night/day/evening shift per doctor per cycle, one shift per calendar day, at least eight hours of rest, uncovered clock slots for one and two doctors, transfer before and during a shift, occupant reordering, removal and re-addition, death, cross-hospital transfer, insufficient rested staff, save round-trip, cold start and the upcoming projection. `tests/hospitalWalk.regression.test.ts`, `tests/workDuty.window.test.ts` and `tests/workAbsence.reasons.test.ts` read the same committed duty.

## Root cause
The roster index formula multiplied the day by the number of shifts per day instead of rotating by one roster position, so a three-doctor roster was a fixed point. Duty was also stateless: the occupant array was both the membership and the schedule, so membership changes silently rewrote the day's assignments.

## Fix / proposed fix
`hospitalShifts.ts` now commits one identity-based daily plan (`Building.hospitalDutyPlan`) at the day boundary and reconciles only not-yet-started slots before realtime in the existing simulation building pass. Each committed doctor carries `Entity.hospitalDutyCommitment`, the last committed shift that bounds rest and one-shift-per-day across hospitals. Started slots are never changed or backfilled. The pure `+1` projection remains the roster/upcoming view before a plan exists and the cold-start baseline.

Follow-up 92c829c / 75c16cf preserves a bounded optional prior commitment on a cancellable future reservation, and read-only coverage/forecast use the same allocator. A destination-first transfer cannot bypass yesterday's rest interval.

## Save/migration impact
Two optional fields only: `Building.hospitalDutyPlan` and `Entity.hospitalDutyCommitment`. Both round-trip through the existing whole-entity save; older saves without them load and commit a safe cold-start day in the simulation building pass; read queries do not commit. No format bump and no backfill of historical shifts.

## Verification result
PASS: `tests/hospitalShifts.test.ts` (24 cases), `tests/hospitalWalk.regression.test.ts`, `tests/workDuty.window.test.ts`, `tests/workAbsence.reasons.test.ts`, the hospital/prison/save/worker/simDelta regression batch (25 files, 339 tests), the full unit suite (486 files, 3679 tests) and the A2 phase gate (7 files, 168 tests). TypeScript projects, lint, source guards, owners, duplicate-code and import-cycle gates pass. Original verification above is retained. Standard CI and cumulative phase gate passed on fd28a48; exhaustive affected save/rollback transition evidence remains open.
