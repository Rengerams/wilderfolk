# Guard transfers can bypass inter-shift rest

- Status: resolved
- Date discovered: 2026-12-05
- Severity: medium
- Owners: `workSchedule.ts`, `prisonGuardDuty.ts`, `hospitalShifts.ts`
- Related: [PR #283](https://github.com/Rengerams/wilderfolk/pull/283)

A week-derived watch could change when a guard transferred or the roster was reordered. It did not preserve the guard's last started watch or enforce recovery before a new one. Doctors already applied a minimum rest rule using committed intervals.

The shared rest predicate uses the latest relevant committed end. The prison keeps weekly preference, nine-hour watches and overlaps; valid rested alternatives can relieve at the scheduled start, otherwise coverage stays vacant. The simulation records started watch receipts before movement; readers do not change commitments. Older prisons bootstrap their active watches once and saved receipts are validated at load and worker upload.
