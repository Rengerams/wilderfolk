# Prison guard lookup can choose another post

- Bug: Guard duty scanned the colony's buildings to infer a prison from overlapping roster IDs and could rank an oversized legacy crew using another post.
- Status: resolved
- Severity: medium
- Date discovered: 2026-12-05
- Version/build: 0.6.5.2 development, 223ca8c; also present on its main base
- Reporter: duty hot-path benchmark and a deterministic overlapping-roster fixture
- Area: prison duty, performance and legacy staffing
- Owner module: `src/game/prisonGuardDuty.ts`
- Related PR/commit: [PR #266](https://github.com/Rengerams/wilderfolk/pull/266)

## Status history
- 2026-12-05 — open: the legacy fixture returned guards 1, 2 and 3 instead of 2, 3 and 4 when a different prison appeared first.
- 2026-12-05 — resolved: callers pass their actual prison, and the same roster owner ranks guards against that post.

## Observed behavior
An oversized legacy crew could lose a guard standing near its correct post. Even a normal-sized crew paid for a full building search which could not affect its result.

## Expected behavior
Return the regular crew in its existing order. An oversized legacy crew retains the three closest guards to its actual post, with the established ID tie-breaker.

## Reproduction steps
1. Place a prison with five guards, and a different prison earlier in building order with a stale shared guard entry.
2. With the distant guard near the other prison, query the first crew's watch.
3. The old code included that distant guard. The updated regression expects the three closest to the assigned post.

## Fix
Accept the known post geometry and its occupants directly. Preserve the existing indexed living-entity lookup, guard eligibility and legacy distance sort. No scheduler or cache is introduced.

## Save/migration impact
None. Existing legacy overstaffed saves retain the existing recovery policy, now applied to the correct building.

## Verification result
`npm test -- unit prisonGuardOnDuty.postStay` reproduced the wrong 1, 2, 3 roster before the fix and passed afterward. The phase gate exercises that named fixture and verifies that specialization does not read the colony-wide building list or ordinary work schedule.
