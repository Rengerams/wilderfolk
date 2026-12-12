# Witnessed shift lost after deployment or custody

- Bug: Witnessed shift lost after deployment or custody.
- Status: resolved
- Severity: medium
- Date discovered: 2026-12-04
- Version/build: 0.6.5.2 development, 57bfaa3b
- Reporter: Independent architecture audit
- Area: Work attendance and career credit
- Owner module: workAttendance.ts and careers/careerHistory.ts
- Related PR: [#266](https://github.com/Rengerams/wilderfolk/pull/266)

## Status history
- 2026-12-12 — resolved: verified in the merged tree; the current standard and full gates pass.
- 2026-12-04 — investigating: reproduced or traced in the audit. Corrected in the PR follow-up.

## Observed behavior

A worker with an earned daytime shift becomes deployed or imprisoned before close and loses the observed credit.

## Expected behavior

Preserve verified earlier work for settlement while preventing new attendance during interruption.

## Reproduction steps

Record a four-hour witnessed farm shift, deploy or imprison its worker, then run the real closing tick.

## Evidence and root cause

The read-side eligibility predicate and career writer used current custody status to reject historical current-day facts.

## Fix

Trust recorded current-day segments and preserve the conservative checks for unproven legacy counters.

## Save and migration impact

The existing save format remains supported.

## Verification

Regression coverage: tests/production.attendancePacing.test.ts. See the PR verification record for run results.
