# Construction donor floor counts jailed reserved posts

- Bug: Construction borrowing treats jailed workers' reserved jobs as live coverage, allowing active donor staffing to fall below its protected floor.
- Status: investigating
- Severity: high (can remove the last active producer or reduce protected food/guard coverage)
- Date discovered: 2026-12-01
- Version/build: 0.6.5.2 development, PR #259 head 3708505
- Reporter: review feedback
- Area: construction staffing / workforce
- Owner module: src/game/workforce.ts
- Related PR: [#259](https://github.com/Rengerams/wilderfolk/pull/259)

## Status history
- 2026-12-01 — investigating: source defect confirmed; active count fix and targeted regressions added, execution pending.

- 2026-12-01 — investigating: CI exposed an over-capacity Farm test fixture; corrected to the actual two-worker capacity, with additional post-transition checks. Fresh CI pending.

## Observed behavior
The donor count includes alive settlers with a workerBuildingId even while imprisoned. A Quarry with three active workers and one prisoner retaining its post can lend three times under the old total count, leaving zero active workers despite a floor of one. A Farm with two active workers (its configured capacity) and a jailed worker retaining a separate reserved post can incorrectly lend one worker below its active floor of two. Existing construction-only members have no workerBuildingId and are not themselves included in that count; removal changes one employment pointer, not every roster membership's count.

## Expected behavior
The construction donor floor must use the same active coverage as normal job rebalance, excluding imprisoned reserved posts. Every committed loan removes exactly one active post from the same donor count. Unfinished construction crew members are tracked separately.

## Reproduction steps
1. Run the new multi-site and protected farm cases in tests/workforce.transitions.test.ts.
2. With three active Quarry workers, one prisoner retaining that post, and three empty eligible construction sites, only two loans are permitted.
3. With two active Farm workers and one prisoner retaining a post, no loan is permitted below the configured food floor of two; an existing one-person construction crew remains unchanged.

## Root cause and evidence
The old countWorkersAtBuilding path included prisoners. The traversal refactor preserved that total in buildWorkforceAssignmentIndex.totalCounts and decremented it after removeWorkerTransition. This was consistent with employment pointers but not active coverage. Reusing the existing counts map corrects the policy mismatch without duplicating count logic. No evidence of double counting a valid construction-only member.

## Fix
Use buildWorkforceAssignmentIndex(...).counts for construction loans, remove unused totalCounts, retain one decrement after the canonical removal transition. Preserve priority ordering and cooldown. Owner decision (2026-12-01): the two-hour admission limit applies only to permanent employment, not temporary construction crews, so remote development remains possible. Automatic assignment and crew sharing retain that exception; real movement and attendance still govern progress. Manual job and residential assignment are retired. The retained construction-only command surface is not a permanent job assignment.

## Save/migration impact
None; all donor counts are transient. No state schema or genetic balance change.

## Verification result
CI on dc36883 passed 3,639 of 3,640 tests and all seven other workflows, including the 1,800-population performance gate. The only failed test used an invalid three-active-worker Farm fixture despite the configured capacity of two. The production floor is already capped at configured capacity; the fixture was corrected in 74d282b2 and now also checks active counts, employment pointers, and unchanged construction/prison rosters. No production policy or assertion protecting valid capacity was weakened. Fresh CI is required; full multi-year vocational behavior remains unverified.
