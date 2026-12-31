# Depleted material shelf ignores viable staffed producer upgrades

- Bug: Auto-play cannot recover a depleted material when a new producer is blocked even if existing staffed producers can be upgraded with normal costs.
- Status: resolved locally
- Severity: high
- Date discovered: 2026-12-27
- Version/build: 0.6.5.2, PR #312 head 9b3756d1fc3d62abc9b8e440f32056e9d913b675
- Reporter: instrumented annual verification
- Area: auto-play economy
- Owner module: `virtualPlayer.ts`

## Status history
- 2026-12-27 — verified annual save and fixed shared staffed-upgrade selection.
- 2026-12-30 — merged #315 annual evidence revealed a remaining bypass while a same-type producer is unfinished; two focused cases reproduced the defect and were corrected.

## Evidence and reproduction
The [360-day producer run](https://github.com/Rengerams/wilderfolk/actions/runs/52054778456) ended with 93 wood, 12 completed staffed level-one Lumber Mills and no pending mill. No new legal commutable producer was found by the bot. Its exact final synthetic save proposed an unrelated trade route despite the wood shortage and 180 idle settlers. The normal late upgrade rung refuses while there are idle settlers or housing reserve pressure. The new proposal upgrades Lumber Mill #17 from level one to two, retaining its three workers, spending exactly 50 wood (93 to 43), with zero invariant violations on applying the worker command. The new selector is shared with the existing food-staff upgrade rung.

## Expected behavior and fix
When a depleted material cannot be restored by a new producer, choose an eligible staffed producer if its normal upgrade cost and repair/heating reserve are affordable. Do not duplicate unfinished sites or upgrade empty sites on the assumption that a roster will appear. Existing normal construction remains preferred when available. Upgrades change production potential, not witnessed attendance or guaranteed output.

## Save impact
None.

## Verification
The actual final synthetic save accepts the paid command. The regression fixture exercises the blocked-plot/shortage case and refuses a second unaffordable upgrade. Seven affected suites: 239 tests passed. No claim of repaired annual balance until the subsequent run completes.

## Follow-up, 2026-12-30

[The exact #315 producer year](https://github.com/Rengerams/wilderfolk/actions/runs/52626575049) showed 14 staffed level-one mills and one pending mill at D300 (113 wood, 559 residents) through D314 (117 wood, 582 residents). D308 lacked one wood for heating. D360 ended at two wood, with 18 staffed level-one mills and a 19.8%-completed mill. This is evidence of material pressure, not proof that the pending construction alone caused every heating miss.

`decideIndustry` returned early whenever it found an unfinished producer of the same type, before its existing upgrade fallback. `industryDemands` compared winter wood against the raw shelf, including already-committed heating fuel. The shortage projection now subtracts the existing heating reserve for wood only; capacity fullness still uses physical stock. The placement branch continues to forbid duplicate unfinished producers, while the shared paid upgrade fallback is allowed during a shortage. Costs, crew eligibility, reserve floor, storage caps, construction and output are unchanged.

The table in `tests/virtualPlayer.test.ts` (pending site at 19.8%) failed on the parent with 93 wood in spring and 120 wood on the winter weekend. It verifies the actual worker command, its 50-wood cost and unchanged construction progress, and refuses duplicate starts, non-shortage upgrades and upgrades that would spend protected heating/repair fuel. Both red cases and all three controls now pass. Four focused suites: 184 tests passed. A fresh year is required to quantify the colony-level outcome; no guarantee of eliminating every unheated day is made.

Full local verification on merged #315: 502 standard files, 4,004 tests passed; all four TypeScript configs, type-aware lint, actual production bundle, Knip, strict import cycles, source guards and owner/semantic duplicate gates passed. The sandbox denied tsx CLI IPC; the equivalent direct DNA command passed. The annual run remains pending integration.

### Follow-up: capacity-limited winter reserve (31 December 2026)

A review of PR #320 identified the opposite boundary: a near-full wood shelf can hold less than both the canonical heating reserve and the minimum material stock. A 1,200-settler winter-Friday fixture with an 800-wood capacity and a 720-wood reserve reproduced an unnecessary paid Lumber Mill upgrade even though a legal Store plot existed. The same demand projection now labels this capacity constraint, defers wood producer starts/upgrades and prioritizes the existing affordable Store path only when the housing reserve permits. The normal cost, construction queue, food/repair/heating reserves and pure decision/worker-command boundary remain intact. The regression checks the real Store command, 35-wood cost, accurate 80-wood unreserved waiting message, and no duplicate producer or Store while construction is pending. The earlier five genuinely depleted-shelf regression cases still pass.

The original integrated PR head (75e1bd6) completed a 360-day no-restock seed-12345 run with 0/90 unheated winter days, 5,398 minimum winter-dawn wood, 5,921 final wood, 761 settlers, zero checkpoint homelessness and no invariant violations. That run does not cover the capacity-limited 1,200-settler boundary; the targeted regression is the evidence for this follow-up, and a fresh annual run will verify the updated head.
