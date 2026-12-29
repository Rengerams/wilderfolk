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

## Evidence and reproduction
The [360-day producer run](https://github.com/Rengerams/wilderfolk/actions/runs/52054778456) ended with 93 wood, 12 completed staffed level-one Lumber Mills and no pending mill. No new legal commutable producer was found by the bot. Its exact final synthetic save proposed an unrelated trade route despite the wood shortage and 180 idle settlers. The normal late upgrade rung refuses while there are idle settlers or housing reserve pressure. The new proposal upgrades Lumber Mill #17 from level one to two, retaining its three workers, spending exactly 50 wood (93 to 43), with zero invariant violations on applying the worker command. The new selector is shared with the existing food-staff upgrade rung.

## Expected behavior and fix
When a depleted material cannot be restored by a new producer, choose an eligible staffed producer if its normal upgrade cost and repair/heating reserve are affordable. Do not duplicate unfinished sites or upgrade empty sites on the assumption that a roster will appear. Existing normal construction remains preferred when available. Upgrades change production potential, not witnessed attendance or guaranteed output.

## Save impact
None.

## Verification
The actual final synthetic save accepts the paid command. The regression fixture exercises the blocked-plot/shortage case and refuses a second unaffordable upgrade. Seven affected suites: 239 tests passed. No claim of repaired annual balance until the subsequent run completes.
