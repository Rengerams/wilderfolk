# Browser portrait regression entry removed

Date: 2026-12-22
Status: restored and verified locally; CI pending.

## Evidence and cause

The full-project Knip audit reports an unresolved import from the browser smoke runner. Commit `c974c163eeed95f28c2384b395c78bbd14aeab7e` deleted both the portrait regression module and its HTML entry, but left the configured browser regression and Knip entry intact.

## Fix

Restore both original files from the immediate parent of the deletion. The existing real React Overview/Goals browser check remains intact, including same-tick freshness, closed-window projection avoidance and reopening assertions. No audit exemptions or changes to test expectations.

## Verification

Full-project Knip, the production-only file/dependency/import gate, and the test TypeScript project pass with the restored fixtures. The real Chromium portrait regression also passed: Nature 20 → 38, Trade 0 → 22; reopening restored the original values at the same tick.
