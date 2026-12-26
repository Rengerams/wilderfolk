# Portal macro final-slice work is missing from the navigation ledger

- Bug: Completing the macro search within a partial slice did not charge its remaining work, and a fallback could spend one extra fine node without a fresh slice.
- Status: resolved
- Severity: medium
- Date discovered: 2026-12-26
- Version/build: 0.6.5.2, PR #310 development
- Reporter: roadmap scalability audit
- Area: navigation budget
- Owner module: `src/game/pathfinding.ts`

## Status history
- 2026-12-26 — resolved in PR #310 development: charge the partial slice and yield before fallback.

## Reproduction and evidence
Force the existing portal test seam on a 64×64 open map. Drive the same macro graph independently, sum all yielded slices plus the final used portion, then compare that total plus actual fine expansions against the real navigation ledger. The old ledger omitted the final macro work.

## Fix
`portalRouteSteps` accounts for the consumed portion of its last macro slice and passes the exact unused budget to refinement; an uncertified refinement yields before unrestricted exact fallback. The route price, bounded proof requirement and preset eligibility are unchanged.

## Verification
`tests/navigation.portalGraph.test.ts` checks the exact charged total and per-tick limit. A supported preset benchmark found a large macro overhead on blocked and road-bearing long trips, so the existing activation boundary remains intact.

## Save/migration impact
None.
