# Checkpoint estimates miss temporary housing gaps

- Bug: The annual report loses short periods without housing and overcounts residents who happen to lack housing at a checkpoint.
- Status: resolved
- Severity: medium
- Date discovered: 2027-01-02
- Version/build: 0.6.5.2, a8f3698
- Reporter: #314 replay
- Area: Colony health reporting
- Owner module: scripts/run-full-year.mts
- Related PR/commit: #321 identifies the outstanding goal

## Status history
- 2027-01-02 — Resolved locally. Reproduced on a 90-day producer replay and verified continuous counters over the first 45 days.

## Observed behavior
The checkpoint estimate reports zero homeless days. Seven child housing gaps last 6, 47, 58, 33, 28, 10 and 15 ticks.

## Expected behavior
Report the time all settlers actually spend without housing, including partial days.

## Reproduction steps
1. Run `npx tsx scripts/run-full-year.mts --scenario=producers --days=90 --seed=12345 --bot --verbose`.
2. Count settlers matching `isHomelessSettler` after each tick and bot action.
3. Compare the sum divided by ticks per day with the final report.

## Evidence
The instrumented replay recorded 197 person-ticks across 25,920 ticks. All seven gaps ended within one housing cycle. At day 90 all 141 settlers had homes and 29 ordinary beds were free.

## Root cause
The observer multiplied a point count by 30 even for the final partial checkpoint interval.

## Fix
Accumulate person-ticks with the existing housing predicate. Convert once per checkpoint using the simulation clock. Log child and custodian IDs, household size and vacancies on entry and elapsed ticks on exit. A gap can end for reasons other than assignment, so the end record includes the resulting residence ID.

## Save/migration impact
None. These counters belong to the run log.

## Verification result
Reproduced with Node 24 running the command above through a local TypeScript loader with independent per-tick observation. The former estimator returned zero despite 197 person-ticks. No simulation invariants failed.

PASS using the updated runner with `--days=45` and otherwise identical settings. Child 1377 entered at tick 11982 and joined residence 64 at 11988. The report counted 6 person-ticks, 0.0208333 person-days, one gap and zero invariant violations.
