# Stale carrier identity can mutate the wrong actor

- Bug: A leftover carrier can settle a newer trip, or an invalid tracked ID can despawn an unrelated settler at the route deadline.
- Status: resolved
- Severity: high (save/route data integrity and settler loss)
- Date discovered: 2026-12-05
- Version/build: 0.6.5.1 development, reproduced on PR head `da1eea4`
- Reporter: implementation acceptance audit
- Area: trade route lifecycle
- Owner module: `src/game/tradeCaravans.ts`
- Related PR: [#266](https://github.com/Rengerams/wilderfolk/pull/266)

## Status history

- 2026-12-05 — resolved: validate tracked carrier identity at movement, arrival, and deadline resolution.

## Observed behavior

An old entity with the same caravan group could receive a target for a different carrier's current trip. An inbound call for the old entity could unload the current route's cargo. A live settler referenced by a stale saved carrier ID was accepted by the systems pass and despawned at the caravan deadline.

## Expected behavior

Only the live trade-faction entity whose group and ID both match the route may advance that trip, deliver, or be removed at its deadline. A stale reference must not affect another actor or grant cargo.

## Reproduction and verification

1. Run `node node_modules/vitest/vitest.mjs run tests/tradeCaravan.carrierRetention.test.ts tests/tradeImports.iron.test.ts -t 'stale carrier'`.
2. The inbound fixture places an old same-group caravan at the hub while a different ID is assigned. The deadline fixture points a live route at an unrelated settler.
3. Before the fix both regressions failed: the old carrier received the route target, and the unrelated settler was marked dead. After the fix the stale actor cannot move on or complete the route, the genuine arrival pays exactly once, and the deadline leaves the unrelated settler alive.

## Root cause and fix

Movement and arrival accepted any active route with the entity's group. Timeout treated any living entity at the recorded ID as a carrier. The same canonical identity check now guards both paths. The systems pass resolves the assigned carrier once and passes it to the existing countdown/deadline owners.

## Save and migration impact

No new fields, migration writer, or timer. Invalid references use the existing missing-carrier reset path at the next systems pulse. Valid saved carriers resume normally; genuine timeout still follows the prior reserved-export/refund policy.
