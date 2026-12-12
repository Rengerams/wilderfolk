# Hospital duty can start before legacy rest is proven

- Bug: Hospital duty can start before legacy rest is proven.
- Status: resolved
- Severity: high
- Date discovered: 2026-12-04
- Version/build: 0.6.5.2 development, 57bfaa3b
- Reporter: Independent architecture audit
- Area: Hospital rota and legacy migration
- Owner module: hospitalShifts.ts
- Related PR: [#266](https://github.com/Rengerams/wilderfolk/pull/266)

## Status history
- 2026-12-12 — resolved: verified in the merged tree; the current standard and full gates pass.
- 2026-12-04 — investigating: reproduced or traced in the audit. Corrected in the PR follow-up.

## Observed behavior

An old-save doctor without commitment history can start a midnight watch immediately after an evening watch.

## Expected behavior

A rota without trustworthy past duty must reserve eight hours before assigning that doctor again.

## Reproduction steps

Load an assigned legacy doctor one tick before midnight and inspect the first committed slot.

## Evidence and root cause

Missing commitments were treated as proof that any slot was safe.

## Fix

Persist a conservative earliest start on hydration when no trustworthy prior duty exists.

## Save and migration impact

The existing save format remains supported.

## Verification

Regression coverage: tests/saveLoad.valueIntegrity.test.ts. See the PR verification record for run results.
