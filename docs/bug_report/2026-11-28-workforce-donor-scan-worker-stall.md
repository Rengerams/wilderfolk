# Repeated workforce donor scans stall the simulation worker

- Bug: Rejected staffing donors repeatedly trigger full building and population scans during a single assignment pulse.
- Status: investigating
- Severity: high
- Date discovered: 2026-11-28
- Version/build: pre-fix live profile reported in PR #265; inspected PR head 15e3ac241ca52e68c9e633fb4cdbb18b25d57d3c
- Reporter: colony owner / PR performance investigation
- Area: workforce performance
- Owner module: `src/game/workforce.ts`
- Related PR: [#265](https://github.com/Rengerams/wilderfolk/pull/265)

## Status history
- 2026-11-28 — investigating: reported rebalance and assignment timings exceed the worker watchdog.
- 2026-12-01 — investigating: ranked donor scan, original roster reuse and regressions implemented in PR #265; fresh CI and live-save profiling pending.

## Observed behavior
The PR reports a live profile of workforce rebalance around 17 seconds and assignMissingWorkers around 18.2 seconds, exceeding the 10-second base watchdog. Repeated failed commute/eligibility searches amplify work in large colonies.

## Expected behavior
Exhaust eligible donors without repeating unchanged building rankings or scanning unrelated workers for each donor; preserve all staffing and travel rules.

## Reproduction steps
1. Run the large-colony save used for the reported live profile with worker profiling enabled (save not available in this review).
2. Observe an assignment pulse with many rejected donor sites.
3. Inspect workforce.rebalance / assignMissingWorkers timings and the worker stall log. Focused deterministic coverage is in tests/workforce.autoTransferCooldown.test.ts.

## Evidence
The PR diff replaces repeated findOverstaffedDonorBuilding calls with a sorted donor list per successful transfer and passes original indexed rosters to pickWorkerToTransfer. This is a different failure from the November 26 donor search stopping early or consuming a bounded swap budget on empty sites.

## Root cause
The earlier loop rescanned every building after every rejected donor and rebuilt candidate search context from the full workforce rather than the donor's original roster.

## Fix / proposed fix
Use rankOverstaffedDonorBuildings once per unchanged transfer snapshot, preserve ordinary-before-food-seeding order and stable ties, update counts after successful moves, and exclude already moved workers. Reuse indexed worker rosters and building lookup context; do not change simulation cadence or timeouts.

## Save/migration impact
None: transient indexing only; no persisted fields or save format changes.

## Verification result
Earlier head 15e3ac241ca52e68c9e633fb4cdbb18b25d57d3c: Node.js CI, calendar scheduler, dead-code audit, worker transport, housing and small/medium population workflows reported success. Large population workflow was in progress at inspection. Fresh-head CI and repeat of the reported live-save profile: NOT RUN in this review.
