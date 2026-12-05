# Phase gate mistakes shared integration for a phase branch

- Bug: A navigation change to shared integration points is rejected before the phase tests run.
- Status: resolved
- Severity: high
- Date discovered: 2026-12-05
- Version/build: 0.6.5.2 development, a7ba4fef
- Reporter: review on PR #281; reproduced locally
- Area: acceptance CI
- Owner module: `scripts/check-phase-compliance.mjs`
- Related PR: [PR #281](https://github.com/Rengerams/wilderfolk/pull/281)

## Expected behavior

After the four approved cutovers are on main, changes to shared integration run the shipped proof without acquiring a phase identity. Changes to protected owners, proof files, the workflow or the manifest still fail for an unregistered branch.

## Reproduction and root cause

Run `npm run test:phase` with the PR #281 branch, base ref, base SHA, head SHA and PR number. At a7ba4fef the path-only classifier reports unknown phase for the tick, worker prep and decision registry integration points.

## Fix and verification

Restrict this path to explicit shared files on a verified main base containing every cutover. Replay the cumulative A1/A2/B/C proof and source guards. The gate self-test covers the positive classifier and rejects dedicated, proof, manifest, workflow, stale-base and missing-cutover changes. No simulation or save behavior is changed.
