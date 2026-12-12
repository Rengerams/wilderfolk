# Vocational test instrumentation in game engine

- Bug: Production simulation imports test-only vocational diagnostic code.
- Status: resolved
- Severity: low
- Date discovered: 2026-12-02
- Version/build: 0.6.5.1 / development 0.6.5.2, main e46f42080dc1a779cbc1f4ad8849f8825138f537
- Reporter: project owner
- Area: workforce, apprenticeship, skills, daily economy
- Owner module: existing gameplay owners; external census in tests/helpers/vocationalDiagnostics.ts

## Status history
- 2026-12-12 — resolved: verified in the merged tree; the current standard and full gates pass.
- 2026-12-02 — investigating: static defect confirmed; implementation prepared, CI pending.

## Observed behavior
Four gameplay modules import a module-scoped diagnostic sink and contain diagnostic-only branches, candidate arrays and payload construction. Normal play does not enable the sink, but the code remains in the engine.

## Expected behavior
Test-only analysis is outside the runtime dependency graph; canonical gameplay decisions and formulas remain unchanged.

## Reproduction steps
1. Inspect the base revision's workforce.ts, apprenticeships.ts, skills.ts and dailyBuildingEconomy.ts.
2. Locate their vocational diagnostic imports and callbacks.
3. Inspect the sink registrations in run-full-year.mts and the two tests.

## Evidence
The sink has no production gameplay consumer. The optional callbacks collect hiring, XP and production details solely for offline reporting. The existing external population census already reads canonical fit and workplace projections.

## Root cause
Test-oriented event instrumentation was embedded in the simulation owners.

## Fix / proposed fix
Delete the runtime sink and all emissions and diagnostic-only variables. Move the existing read-only census to the tests directory and reuse it from the harness. Preserve direct behavioral tests and seeded save/RNG parity, and add an existing source-guard row rejecting the diagnostic symbols in src. Exact per-decision receipts are deliberately retired rather than recreated with duplicate decision logic.

## Save/migration impact
None intended; no saved field, gameplay decision, RNG draw or cadence is changed.

## Verification result
Static edits and reference checks performed; npm run check:source, npm run test:types, targeted Vitest, full build and runtime performance measurements NOT RUN in this environment. CI required.
