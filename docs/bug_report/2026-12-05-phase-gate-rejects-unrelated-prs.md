# Phase gate rejects unrelated pull requests

- Bug: Every unregistered branch fails the required phase check before its scope is inspected.
- Status: resolved
- Severity: high
- Date discovered: 2026-12-05
- Version/build: 0.6.5.2 development, 855a88c
- Reporter: review on PR #266; confirmed locally
- Area: acceptance CI
- Owner module: `scripts/check-phase-compliance.mjs`
- Related PR/commit: [PR #266](https://github.com/Rengerams/wilderfolk/pull/266)

## Status history
- 2026-12-05 — open: an unrelated branch hit the unknown-phase error without a diff check.
- 2026-12-05 — resolved: unregistered branches require verified out-of-scope evidence.

## Observed behavior
An unregistered docs-only PR fails Phase compliance despite being outside the feature scope.

## Expected behavior
Return explicit NOT_APPLICABLE only after inspecting a valid PR diff with no protected changes. An unknown phase with protected changes, or an unverifiable diff, must still fail.

## Reproduction steps
1. Compare a docs-only head commit to its actual base.
2. Run `node scripts/check-phase-compliance.mjs` with `PHASE_BRANCH=feature/unrelated-docs` and the full `PHASE_BASE_SHA` and `PHASE_HEAD_SHA` values.

## Evidence and root cause
The original check rejected any unknown branch before reading Git. The workflow applies to all pull requests, not only registered feature branches.

## Fix
Use the actual PR base and head to compute a merge-base diff, then compare paths to the manifest's protected source, proof and gate files. Check both old and new names for moves. Reject missing or unusable commit metadata and duplicate branch or acceptance identities.

## Save/migration impact
None.

## Verification result
The scope and identity fixtures in `node scripts/check-phase-compliance.mjs --self-test` pass. Local Git-diff behavior is verified separately from the workflow run.
