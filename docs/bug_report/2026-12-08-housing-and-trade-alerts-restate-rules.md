# Housing and trade alerts restated the residence and route rules

- Bug: The priority strip counted only House/Mansion as shelter and re-derived trade readiness with a reputation check, producing a false critical "build shelter" alert in Villa/Leader housing and missing the coin→materials Market exemption.
- Status: resolved
- Severity: medium
- Date discovered: 2026-12-08
- Version/build: 0.6.5.1
- Reporter: UI/UX audit of the current source
- Area: Priority alerts
- Owner module: `src/game/priorityAlerts.ts`
- Related PR/commit: none yet

## Status history
- 2026-12-08 — resolved: the strip consumes `housingModel` and `tradeCaravans` owners.

## Observed behavior

`getPriorityAlerts` counted completed `House | Mansion` buildings. Villas and the Leader's House are
residences but were not counted, so a colony housed entirely in them met `houses === 0` and received the
critical "Build shelter — Settlers need a house before night" alert; the correct `housing-short` alert was
also suppressed.

For trade, the strip used `villageReputation >= 15` and `!active && reputation >= required`. That drops
the Market requirement entirely and ignores the owner's exemption for gold-for-materials rescue routes,
while the Trade panel uses `canEstablishTradeRoute`.

## Expected behavior

Housing eligibility is `housingModel.isAssignableHome`; trade readiness is
`tradeCaravans.summarizeTradeRouteBlocks` / `canEstablishTradeRoute` / `hasCompletedMarket`.

## Reproduction steps
1. Create a colony whose only completed residences are Villas and/or a Leader's House.
2. Observe the priority strip's critical "Build shelter" alert despite beds.
3. Create a completed coin→materials route without a Market: the strip demands a Market while the Trade panel offers the route.

## Evidence

- `src/game/priorityAlerts.ts` — local House/Mansion set and local reputation rule.
- `src/game/housingModel.ts` — `isAssignableHome` includes Villa and LeaderHouse.
- `src/game/tradeCaravans.ts` — `isMaterialPurchaseRoute` and the aggregate route answer.

## Root cause

A presentation owner restated two gameplay rules instead of asking their owners.

## Fix

The residence count uses `isAssignableHome`; the trade block uses the trade owner's aggregate and
per-route gate. Copy is unchanged.

## Save/migration impact

None.

## Verification result

- PASS: `tests/priorityAlerts.housing.test.ts` (new Villa-only case: no critical shelter alert, housing-short still fires; new coin-for-materials case: no Market demand, route ready).
- PASS: `npm run test:types`, `npm run lint`, full standard gate.
