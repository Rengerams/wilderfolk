# Already housed couples chase a single vacancy

- Bug: A separated, fully housed adult couple can repeat pointless relocations indefinitely when no home fits both partners.
- Status: resolved locally; integration checks pending.
- Severity: high
- Date discovered: 2026-12-26
- Area: housing convergence under pressure
- Owner module: `src/game/housingPipeline.ts`

## Reproduction

A generated-colony pressure sweep of 100 deterministic seeds (8 houses, 14 couples, 8 singles, normal child generation) exposed periodic whole-world housing cycles in 6 seeds: 15, 29, 41, 65, 95, 97. Seed 15 had 49 residents and one free ordinary bed. Housed partners #27 and #28 chased the same vacancy between houses, with four relocations at the final daily pulse and a three-day cycle. No family reunion ever occurred. In the minimized fixture both partners live in separate full homes and the third home has one vacancy; all other beds are legitimately reserved by prisoners.

## Fix

When no whole household fits, a non-dependent household that already holds all of its beds is a stable shortage, not an instruction to relocate each partner individually. The existing per-member last-resort placement fills missing beds only. A complete reunion is still considered on every matching pulse and whenever a suitable larger vacancy opens. Other mandatory housing/custody and commute guards are unchanged.

## Verification

The new invariant test fails on parent HEAD 2cc233b on the very first day, reporting two needless relocations. The patched scheduler converges for 360 consecutive final daily assignment pulses with zero relocations and zero invariant issues, then reunites the couple when a house upgrade provides a feasible destination. All 105 targeted housing/capacity/planner/custody tests pass. Re-running the same 100 generated pressure seeds finds zero cycles. Some exceptionally pressured seeds still lack enough beds or report a child/custodian mismatch; this scan does not assert that every shortage is repaired. The 360 assignment-pulse test is not a full elapsed-game-year simulation.
