# Policy retarget retains an obsolete route

- Status: resolved
- Severity: low
- Discovered: 2026-12-05 during the Phase B admission audit
- Affected build: 27cb2b4, opt-in sliced navigation
- Owner: `src/game/pathfinding.ts`, shared quote and subscription lifecycle
- Related PR: [#267](https://github.com/Rengerams/wilderfolk/pull/267)

## Reproduction and impact

On an open grid, submit a live policy quote for a named subscriber. Before service, submit a live same-tile quote for that subscriber. The second quote resolves immediately. On 27cb2b4 the next tick service admitted the obsolete route and spent search tickets on it. The same-tile and cache-hit branches only cancelled movement subscribers.

## Resolution and verification

Immediate live outcomes release the requester's existing subscription or waiting reservation. An observation with zero search budget preserves it. Other subscribers retain their demand. The regression `releases the obsolete policy job when its owner resolves a new same-tile target` in `tests/navigation.sharedRoutes.test.ts` failed on the parent (one admission) and passed with the fix (zero admissions). The state is transient and requires no save migration.

## Status history

- 2026-12-05 — Reproduced on the PR parent and verified the fix locally.
