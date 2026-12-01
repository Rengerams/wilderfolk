# Workforce repeatedly rebuilds indexes and rescans staffing populations

- Bug: One automatic workforce reconciliation unnecessarily rebuilds identical building indexes, repeats linear lookups and worker/pupil counts, and sorts construction donor candidates when only one is required.
- Status: investigating
- Severity: medium (potentially high at large population; runtime impact not yet measured)
- Date discovered: 2026-12-01
- Version/build: 0.6.5.2 development, PR #259 head 53cd08ef
- Reporter: project owner, source audit of workforce.ts
- Area: workforce performance and architecture
- Owner module: src/game/workforce.ts; commute reachability lookup owned by src/game/commuteReach.ts
- Related PR: [#259](https://github.com/Rengerams/wilderfolk/pull/259)
- Related implementation: [65b854f](https://github.com/Rengerams/wilderfolk/commit/65b854f2ea293d8e7ff3f079121480c9ef9806c8)

## Status history
- 2026-12-01 — investigating: static call-chain evidence confirmed; source remediation and focused regression cases committed; runtime verification pending.

## Observed behavior
At the inspected head, `assignMissingWorkers` calls `prepareWorkforce`, which constructs a building ID map; the root then constructs another, and `staffConstructionCrews` constructs another. Rebalance calls `pickWorkerToTransfer` repeatedly, each rebuilding a full building map. The swap pass builds yet another map. The tick already owns a building index. In the hiring and commute functions, a missing entry in a supplied index still caused an array lookup. Empty posts in a supplied worker-count map caused a full population scan.

Other same-file findings: construction borrowing sorts all candidates and re-counts the donor workplace inside a candidate search; school demand can repeatedly scan every human within workplace/donor loops; job building ordering is repeated in three phases; crew redistribution searches the incomplete list from the start on each empty site; blacksmith/church worker counts scan the population separately per matching building. The obsolete `clearJobAssignment` wrapper and `findHumanWorkplace` re-export violate direct owner imports.

## Expected behavior
One current building ID map per reconciliation, shared with every internal phase; use the existing tick index when valid. A missing indexed ID/count is authoritative. Count staffing and enrolled pupils in bulk and retain stable priority, tie order, coverage floors, cooldown and commute rules.

## Reproduction steps
1. Inspect PR #259 commit `53cd08ef`, `assignMissingWorkers` and its call chain into preparation, construction, hiring, rebalance and swaps.
2. Follow `pickWorkerToTransfer` inside the donor search; each invocation constructs a fresh Map of all buildings.
3. For an empty indexed post or absent residence ID, trace the nullish fallback to a population/array scan.
4. For a populated colony, run the established population performance jobs at 250, 750 and 1,800 residents on identical base and corrected seeds, with vocational diagnostics disabled. Compare workforce-stage timings and staffing outcomes.

## Evidence
The confirmed source costs include O(B) building-map allocation per donor search, O(N log N) sorting and possible repeated O(N) counts in construction borrowing, and O(B×N) worker counting for a building type. No measured frame-time improvement or reproduction of a worker stall is claimed. Existing reports about donor eligibility and unreachable jobs concern selection correctness, not redundant traversal.

## Root cause
Separate public entrypoints independently prepared snapshots even when invoked inside the same reconciliation; optional maps were treated as hints instead of authoritative indexes. Multiple loops calculated unchanged values or sorted more candidates than required.

## Fix
- Validate a supplied tick map once against building membership/object identity; construct one map at a standalone pass boundary or after a stale snapshot. Pass it into prepare, construction, idle selection, donor selection, priority rebalance and swaps.
- Reuse the ordered completed-job list across staffing phases. Read missing indexed worker counts as zero, and remove commute lookup fallback when the map is supplied.
- Extend the existing assignment index with pupil counts and reuse active worker counts. Review follow-up identified the prior total-donor count incorrectly included jailed reserved posts; use the same active-coverage definition as rebalance and update once after each borrow. See the separate donor-floor report.
- Replace builder donor sorting with a stable linear best-eligible selection and use a monotonic cursor to share existing crews. Aggregate completed-type staffing with one building membership pass and one human pass.
- Remove forwarding wrapper and convenience re-export; migrate the identified direct consumer.
- Keep necessary one-off fallback scans for index-free calls, full stale-roster cleanup, and policy/reachability checks. No new cache, scheduler, route authority or balance change.

## Save/migration impact
None. All indexes are transient, the existing fingerprint and state mutations retain their owners, and building membership changes are validated before reuse.

## Verification result
Static inspection: confirmed and source remediation committed. Added tests in `tests/workforce.transitions.test.ts` for authoritative supplied indexes/missing IDs, stale tick map identity and stable construction donor/crew behavior. Existing workforce, school, custody, commute and population performance suites remain relevant. Full CI, actual large-colony measurements and live save replay: NOT RUN by this agent; pending. No timing target or gameplay balance was changed.

- 2026-12-01 review follow-up: active donor count replaces total count. Multi-site and prisoner-floor regression cases added; owner confirmed temporary construction has no permanent-post two-hour admission limit; actual route reachability is separate. CI pending.
