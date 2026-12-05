# Known phase ignores base and change scope

- Bug: A registered branch could reach acceptance tests despite targeting the wrong base or containing a different phase's changes.
- Status: resolved
- Severity: high
- Date discovered: 2026-12-05
- Version/build: 0.6.5.2 development, 0d172f1
- Reporter: review against the binding phase acceptance plan
- Area: acceptance CI
- Owner module: `scripts/check-phase-compliance.mjs`
- Related PR/commit: [PR #266](https://github.com/Rengerams/wilderfolk/pull/266)

## Status history
- 2026-12-05 — open: the gate filtered unregistered branches but did not check a known phase against its actual PR base and allowed changes.
- 2026-12-05 — resolved: known phases now require correct base ancestry and audited change boundaries.

- 2026-12-05 — follow-up: GitHub supplied an event base of d18b0c5 while the merge checkout used its descendant eafb12b0. Pin the run SHA and validate the actual merge parent instead of requiring a stale event SHA to be identical.

## Observed behavior
After resolving a phase by branch name, the previous runner proceeded to the cumulative proof regardless of the advertised base name or the paths changed.

## Expected behavior
The PR must target current main with implemented predecessors, or the actual preceding stack phase. A standalone phase cannot carry unrelated changes. Only the approved combined PR can use the union.

## Reproduction steps
1. Run the phase gate with a real head and base SHA but a wrong base ref or unapproved PR number.
2. Run an A2 scenario that alters prison policy inside the shared duty file.
3. The updated gate rejects both before running behavioral proofs.

## Fix
Validate the GitHub merge parents, use the actual merge base to enumerate all affected paths, verify prerequisite commit ancestry and enforce per-phase path/region limits. Preserve a documented exception for combined PR #266.

## Save/migration impact
None.

## Verification result
The scope and metadata self-tests cover wrong targets, missing cutovers, stale branch ancestry, a restricted A2 source escape and a misused combined identity. The real diff and full named behavioral suite are checked independently.
