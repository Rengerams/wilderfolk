# Malformed hospital plan breaks rollback capture

- Bug: Malformed hospital plan breaks rollback capture.
- Status: resolved
- Severity: high
- Date discovered: 2026-12-04
- Version/build: 0.6.5.2 development, 57bfaa3b
- Reporter: Independent architecture audit
- Area: Save hydration and worker rollback
- Owner module: hospitalShifts.ts
- Related PR: [#266](https://github.com/Rengerams/wilderfolk/pull/266)

## Status history
- 2026-12-12 — resolved: verified in the merged tree; the current standard and full gates pass.
- 2026-12-04 — investigating: reproduced or traced in the audit. Corrected in the PR follow-up.

## Observed behavior

Loading a plan with object-valued slots succeeds, then snapshot capture throws while spreading those slots.

## Expected behavior

Malformed rota data must be removed before the first snapshot. Valid current plans and commitments survive.

## Reproduction steps

Load a hospital with object-valued slots and call the real rollback snapshot extractor.

## Evidence and root cause

The load boundary passed raw plan data to the snapshot before the runtime roster could validate it.

## Fix

Validate plans and exact commitment intervals during save hydration.

## Save and migration impact

The existing save format remains supported.

## Verification

Regression coverage: tests/saveLoad.valueIntegrity.test.ts. See the PR verification record for run results.
