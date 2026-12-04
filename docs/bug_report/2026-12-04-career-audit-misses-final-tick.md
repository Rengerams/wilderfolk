# Population benchmark misses career credits at final-tick settlement

- Bug: The hourly career audit can miss credits awarded at 23:55 when a resident is removed at the following midnight.
- Status: resolved
- Severity: medium
- Date discovered: 2026-12-04
- Version/build: 0.6.5.2, PR head b14e827f
- Reporter: GitHub Actions large-population benchmark
- Area: CI performance and career audit
- Owner module: scripts/perf-population-colony.mts
- Related PR/commit: [PR #266](https://github.com/Rengerams/wilderfolk/pull/266), [audit correction](https://github.com/Rengerams/wilderfolk/commit/716b20f585aef4f8a6c43b604b0df19ed8a87406)

## Status history
- 2026-12-04 — investigating: observed mismatch and corrected observation cadence; fresh large-tier CI pending.

- 2026-12-04 — resolved: strict large-tier audit passes on fd28a48.

## Observed behavior
The three-day, 1,800-resident PR benchmark exits with entity history delta 4,074 versus 4,073 recorded career events.

## Expected behavior
Every actual career credit has exactly one observed event; the independent lifetime history sum and event count must agree, including departed residents.

## Reproduction steps
1. Run the existing large-population performance workflow on commit b14e827f.
2. Allow the real three-day simulation and VirtualPlayer commands to finish.
3. Observe the career audit mismatch.

## Evidence
[Failed benchmark run](https://github.com/Rengerams/wilderfolk/actions/runs/47242496976), job 144736530449. The audit sampled histories only on clock-hour boundaries; the approved D8 settlement now writes career history one tick before midnight.

## Root cause
The observer still assumed midnight settlement. A credit can be written at 23:55 and the resident can leave the live collection before the next hourly observation. The timing gap explains the missing event; the identity of the missing resident was not independently recovered from the failed run.

## Fix / proposed fix
Sample immediately after the final daily tick as well as on existing hourly boundaries for comparisons with pre-cutover revisions. Keep per-person/job deduplication, independent removed-history accounting, observed hours and strict equality assertion unchanged. No gameplay writer is introduced.

## Save/migration impact
None; observer only.

## Verification result
Original large-tier workflow: FAIL (4,074 versus 4,073). New benchmark: PASS on fd28a48, 4,074 credited days and zero invariant errors. https://github.com/Rengerams/wilderfolk/actions/runs/47320648520. No local execution claimed.
