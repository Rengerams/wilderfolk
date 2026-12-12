# Hospital retries unchanged vacant slots every tick

- Bug: Hospital retries unchanged vacant slots every tick.
- Status: resolved
- Severity: medium
- Date discovered: 2026-12-04
- Version/build: 0.6.5.2 development, 57bfaa3b
- Reporter: Independent architecture audit
- Area: Hospital rota scheduling
- Owner module: hospitalShifts.ts
- Related PR: [#266](https://github.com/Rengerams/wilderfolk/pull/266)

## Status history
- 2026-12-12 — resolved: verified in the merged tree; the current standard and full gates pass.
- 2026-12-04 — investigating: reproduced or traced in the audit. Corrected in the PR follow-up.

## Observed behavior

An unfillable future slot reruns candidate selection every realtime tick.

## Expected behavior

Retry failed allocation when applicable staffing, eligibility, rest commitments or shift changes.

## Reproduction steps

Leave a future slot without a rested candidate and advance within the same shift.

## Evidence and root cause

Vacancy reconciliation had no record of an unchanged failed allocation.

## Fix

Memoize failed candidate searches for the same plan and roster inputs. The persistent plan remains authoritative.

## Save and migration impact

The existing save format remains supported.

## Verification

Regression coverage: tests/hospitalShifts.test.ts. See the PR verification record for run results.
