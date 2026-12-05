# Phase gate accepts an absent named proof

- Bug: A phase check can pass when a required named test in an otherwise green proof file is missing or skipped.
- Status: resolved
- Severity: high
- Date discovered: 2026-12-05
- Version/build: 0.6.5.2 development, c9b4437
- Reporter: review against the binding phase acceptance plan
- Area: acceptance CI
- Owner module: `scripts/check-phase-compliance.mjs`
- Related PR/commit: [PR #266](https://github.com/Rengerams/wilderfolk/pull/266)

## Status history
- 2026-12-05 — open: static inspection found the phase gate accepted Vitest's overall exit status, without checking named cases.
- 2026-12-05 — resolved: the named execution report now fails closed for missing evidence.

## Observed behavior
An unrelated passing case in a registered proof file could mask a skipped or removed case. The manifest also did not require all planned acceptance IDs.

## Expected behavior
Every applicable stable ID must have proof. Each mapped test must execute and pass exactly once in its registered file.

## Reproduction steps
1. Omit an expected assertion from a Vitest report, or change its result to pending.
2. Run `node scripts/check-phase-compliance.mjs --self-test` on the updated runner. The negative fixtures model the omitted and pending cases.

## Evidence and root cause
The earlier runner never inspected Vitest's assertions. The same file path and Vitest exit code could remain valid after losing the intended proof.

## Fix
Validate the plan's required acceptance ID inventory, then match the exact file and full test name in the existing runner's JSON report. Reuse the repository's structural-guard check and its mutation tests.

## Save/migration impact
None. A verification regression covers retired-field stripping without discarding witnessed work.

## Verification result
The phase self-test rejects absent, renamed, skipped and duplicate cases and missing acceptance IDs. The cumulative phase run independently verifies the current tree.
