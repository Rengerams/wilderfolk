# Reserved beds hide housing pressure

- Bug: Vacant beds reserved for the leader reduce the reported housing pressure for ordinary settlers.
- Status: resolved
- Severity: medium
- Date discovered: 2026-12-30
- Version/build: 0.6.5.2, main 7d6907b2
- Reporter: 360-day producer-run investigation, issue #314
- Area: housing diagnostics and auto-play
- Owner module: `housingDiagnostics.ts`
- Related PR/commit: issue #314

## Status history
- 2026-12-30 — resolved locally: use the existing effective bed capacity for the pressure ratio.

## Observed behavior
In the original producer run, day 60 had one homeless person, zero assignable beds and a `comfortable` pressure report. The 86 total beds included the Leader's House, whose unoccupied beds are reserved. A focused six-resident fixture with a full ordinary house and an empty Leader's House also reported `comfortable`.

## Expected behavior
Pressure should reflect capacity available to the colony. A full ordinary house with no assignable beds should report critical pressure, regardless of vacant reserved beds.

## Reproduction steps
1. Run `node node_modules/vitest/vitest.mjs run tests/housingDiagnostics.test.ts --maxWorkers=1` on the parent revision with the new regression test.
2. The fixture fills the ordinary house and leaves a completed Leader's House empty.
3. Observe zero open beds and the incorrect `comfortable` pressure.

## Evidence
The [original annual run](https://github.com/Rengerams/wilderfolk/actions/runs/52061202594) recorded the day-60 state. The focused regression failed against the parent implementation with expected `critical`, received `comfortable`.

## Root cause
`collectHousingDiagnostics` divided occupied beds by total beds, including unoccupied Leader's House reservations. Auto-play reads that pressure when considering ahead-of-need housing.

## Fix / proposed fix
Use the existing `getEffectiveBedCapacity` owner, which counts ordinary beds and occupied Leader's House beds. Keep the existing pressure thresholds and housing assignment rules.

## Save/migration impact
None. This is a read-only projection; no saved data changes.

## Verification result
The regression failed before the fix. After the fix, `node node_modules/vitest/vitest.mjs run tests/housingDiagnostics.test.ts tests/virtualPlayerHealthVerdict.test.ts --maxWorkers=1` passed 78 tests; `npm run test:types`, `npm run lint` and `npm run build` passed. The annual investigation remains open; this fix does not establish the causes of the reported family separations.
