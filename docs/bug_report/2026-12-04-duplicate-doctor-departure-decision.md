# Duplicate doctor departure decision

- Bug: Duplicate doctor departure decision.
- Status: resolved
- Severity: medium
- Date discovered: 2026-12-04
- Version/build: 0.6.5.2 development, 57bfaa3b
- Reporter: Independent architecture audit
- Area: Work schedules and activity descriptions
- Owner module: workDuty.ts
- Related PR: [#266](https://github.com/Rengerams/wilderfolk/pull/266)

## Status history
- 2026-12-12 — resolved: verified in the merged tree; the current standard and full gates pass.
- 2026-12-04 — investigating: reproduced or traced in the audit. Corrected in the PR follow-up.

## Observed behavior

Movement and absence reporting calculated the same hospital departure predicate separately.

## Expected behavior

Both use the same decision with the absolute duty window and an existing route quote.

## Reproduction steps

Compare the doctor branches in the realtime tick and the absence projection.

## Evidence and root cause

The duty projection shared windows without owning the departure check.

## Fix

Share the predicate in the duty owner and request absence lookahead only after priority status checks.

## Save and migration impact

The existing save format remains supported.

## Verification

Regression coverage: tests/workDuty.window.test.ts and tests/workAbsence.reasons.test.ts. See the PR verification record for run results.
