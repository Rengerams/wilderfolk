# A failed outgoing raid could never trigger its promised retaliation

- Bug: `maybeQueueRaid` rejected every rival with an outgoing raid, and the failing raid called it while its own event was still in that list, so the advertised counter-raid was unreachable.
- Status: resolved
- Severity: medium
- Date discovered: 2026-12-08
- Version/build: 0.6.5.1
- Reporter: gameplay audit of the current source
- Area: Raids and rivals
- Owner module: `src/game/frontierCombat.ts` (`maybeQueueRaid`, `resolveOutgoingRaidCombat`)
- Related PR/commit: none yet

## Status history
- 2026-12-08 — resolved: the resolving raid id is ignored by the guard.

## Observed behavior

The failure branch of `resolveOutgoingRaidCombat` calls `maybeQueueRaid(...)` before the raid event is
removed or replaced. `maybeQueueRaid` returned when any outgoing raid for that rival existed — always
true for its own event. The fail consequence text promises "they may strike back", but the roll was
never evaluated through this path.

## Expected behavior

A failed raid can provoke a counter-raid from the same rival; the ordinary daily guard still prevents a
second outgoing raid from being queued while one is already marching.

## Reproduction steps
1. Resolve a failed outgoing raid against a tense rival.
2. Observe `pendingRaidEvents` never receives the counter-raid that the fail hint describes.

## Evidence

- `src/game/frontierCombat.ts` — fail branch keeps the event in `pendingOutgoingRaidEvents` when calling `maybeQueueRaid`.
- `src/game/frontierCombat.ts` — guard rejects any event with the same `rivalId`.

## Root cause

The guard had no way to distinguish "the raid currently resolving" from "another raid still marching".

## Fix

`maybeQueueRaid` accepts an optional `ignoreRaidId`; the fail branch passes the resolving event id. The
guard still blocks any other outgoing raid for that rival.

## Save/migration impact

None.

## Verification result

- PASS: `tests/frontierCombat.hostility.test.ts` (new case: without the ignored id the guard blocks; with the resolving id a high-grievance roll queues the counter-raid).
- PASS: `npm run test:types`, `npm run lint`, full standard gate.
