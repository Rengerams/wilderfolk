# Legacy attendance crosses midnight

- Bug: Legacy attendance crosses midnight.
- Status: resolved
- Severity: high
- Date discovered: 2026-12-04
- Version/build: 0.6.5.2 development, 57bfaa3b
- Reporter: Independent architecture audit
- Area: Save and workday close
- Owner module: saveLoad.ts and dailyWorkAttendance.ts
- Related PR: [#266](https://github.com/Rengerams/wilderfolk/pull/266)

## Status history
- 2026-12-12 — resolved: verified in the merged tree; the current standard and full gates pass.
- 2026-12-04 — investigating: reproduced or traced in the audit. Corrected in the PR follow-up.

## Observed behavior

A legacy save at tick 575 with 48 already-accounted farm attendance ticks loads with all 48 still payable after tick 576.

## Expected behavior

Hydration closes the historical attendance facts after the old final sample and preserves the day marker without running production again.

## Reproduction steps

Save a legacy-format farm shift at 23:55, load it and advance the actual clock to 00:00.

## Evidence and root cause

The legacy tick is already past the new closing trigger and midnight no longer resets attendance.

## Fix

Restore the day marker and finalized historical hours at load. Existing modern closing markers remain authoritative.

## Save and migration impact

The existing save format remains supported.

## Verification

Regression coverage: tests/saveLoad.valueIntegrity.test.ts. See the PR verification record for run results.
