# Persisted observation and district types form a type-only dependency cycle

- Bug: Main Node CI failed `tests/importCycleTypes.test.ts` after #310 merged.
- Status: resolved
- Severity: medium
- Date discovered: 2026-12-27
- Version/build: merged f47153ed, 0.6.5.2
- Reporter: GitHub Actions run 52026261274
- Area: dependency architecture
- Owner modules: `gameTypes.ts`, `districtTypes.ts`, `workObservationTypes.ts`

## Status history
- 2026-12-27 — resolved locally; imported persistence contracts no longer depend on their simulation owners.

## Observed behavior
Main's full suite had 3,959 passing tests and one failure: a type-only cycle through commuteReach, districts, gameTypes, workAttendanceHistory, and workforceDecisionHistory. No runtime import cycle.

## Expected behavior
Both type-only and runtime import-cycle gates remain empty. Persistence shapes must not pull in simulation consumers.

## Root cause and fix
GameTypes imported types directly from behavior owners which themselves depended on GameTypes (and each other via commute pricing). Move the two independent persistence contracts to dedicated leaf type modules; every consumer imports directly from the canonical contract or behavior owner. No duplicate declarations/re-exports, no weakened checks.

## Save/migration impact
None. Field names and runtime contracts unchanged.

## Verification result
PASS: `node scripts/check-import-cycles.mjs --strict` and `tests/importCycleTypes.test.ts`, both graph cycle categories empty.
