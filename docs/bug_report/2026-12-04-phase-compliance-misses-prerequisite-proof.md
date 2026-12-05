# Phase compliance omits prerequisite proof

- Bug: Downstream phases run only their own manifest entries instead of cumulative acceptance proof.
- Status: resolved
- Severity: medium
- Date discovered: 2026-12-04
- Version/build: 0.6.5.2, commit 45ffafb30
- Reporter: CI log and source review
- Area: CI acceptance
- Owner module: scripts/check-phase-compliance.mjs
- Related PR/commit: [PR #266](https://github.com/Rengerams/wilderfolk/pull/266)

## Status history
- 2026-12-04 — investigating: confirmed the A2-only proof selection; fix and self-test prepared, fresh CI pending.

- 2026-12-04 — resolved: cumulative proof execution and self-test pass on fd28a48.

## Observed behavior
The phase-compliance job on commit 45ffafb30 reports seven proof files for A2 on the combined A1/A2 branch. A1-only proof files are omitted by the phase gate.

## Expected behavior
The approved plan §6.2 requires cumulative phase proof before merging a later phase.

## Reproduction steps
1. Inspect commit 45ffafb30 with the manifest and script installed.
2. Run `node scripts/check-phase-compliance.mjs --branch=plan/scheduling-market-physiology`.
3. Observe seven A2-only proof files rather than the union of A1 and A2.

## Evidence
[Phase compliance run](https://github.com/Rengerams/wilderfolk/actions/runs/47230269191) passed seven proof files. The script selected only `manifest.phases[phase].ids`.

## Root cause
The canonical phase gate resolved branch identity correctly after the branch mapping fix but selected only the current phase's proofs.

## Fix / proposed fix
Select the deduplicated union in the existing phase order and reject missing prerequisites. Extend the existing self-test; leave the gameplay decision registry unchanged because no gameplay decision changes.

## Save/migration impact
None.

## Verification result
Previous run: PASS (seven A2 proof files, incomplete scope). New self-test and cumulative CI: PASS on fd28a48 (28 files / 365 tests), https://github.com/Rengerams/wilderfolk/actions/runs/47320648035. Complete criterion-to-proof audit remains open; no local execution claimed.
