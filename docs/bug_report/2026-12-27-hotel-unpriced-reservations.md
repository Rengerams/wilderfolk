# Hotels reserve beds for walks that cannot reach them

- Bug: geometric distance alone admitted travellers to hotel beds and the nightly report counted reserved beds as occupied.
- Status: resolved
- Severity: high
- Date discovered: 2026-12-27
- Version/build: 0.6.5.3 development, `74ce658`
- Reporter: owner settlement observation and save audit
- Area: settler lodging, navigation, nightly report
- Owner module: `hotelStay.ts` (canonical route pricing delegated to `commuteReach.ts` and `pathfinding.ts`)

## Status history
- 2026-12-27 — resolved locally: enforce real route admission, release confirmed invalid non-arrived reservations and report arrival separately.

## Observed behavior
The owner reported full hotels and exhausted settlers. An audit of the day 338 save at tick 201303 found 111 of 112 staffed beds reserved, 49 guests physically inside, and 62 still outside. Of those 62, a read-only route quote found 44 within two hours, 13 over two hours and five unreachable from the recorded point (an invalid origin can also produce this verdict). The old notification called all reservations occupied. This does not establish that all tired settlers were stuck or that all home routes were feasible.

## Expected behavior
A new bed must have a confirmed walkable route within two hours, not merely a short geometric distance. Pending routes cannot admit an unverified traveller; a still-valid existing reservation survives pending pricing. Confirmed invalid non-arrived reservations release capacity. Actual arrivals and staffed capacity must be distinguishable from reservations.

## Reproduction steps and evidence
1. In `tests/hotelSettlerLodging.night.test.ts`, use a narrow map with an inn across an impassable column or a far detour and the traveller's home much farther away. The traveller is geometrically close to the inn, but its actual route is blocked or over two hours.
2. Call `lodgingHotelFor` and `tickHotelLodging` on an existing non-arrived reservation. The old `isReachableHotel` only tests `commuteLeadHoursFor(commuteDistanceToBuilding(...))`, and cleanup checks no route at all.
3. The corrected owner refuses the new reservation, releases the confirmed invalid old one, preserves the arrived guest and accepts a reachable alternative. A live navigation ledger test verifies that pricing can remain pending and subsequently complete.
4. The nightly notification test records occupied buildings and unstaffed retained reservations: the report must distinguish reserved staffed beds, actual arrivals and additional unstaffed reservations.

## Root cause and fix
The lodging decision used a facade distance estimate as a route verdict. New reservations now require the shared `quoteBuildingCommute`, with an admissible geometric lower-bound prefilter and an indexed vacancy check ahead of route work. Actual indoor origins use building frontage, and blocked outdoor positions remain pending for normal movement recovery. A valid resident already in the hotel does not need another route. Cleanup keeps pending reservations and releases only confirmed invalid trips. Pricing uses the existing bounded commute passes and shared navigation ledger, not private synchronous pathfinding. The existing straight-line estimate of whether a settler needs a hotel remains unchanged; supervision, expiry, sleep credit and assignment commute limits also remain unchanged.

## Save/migration impact
None. Existing reservation fields remain authoritative until valid expiry, invalidation or checkout.

## Verification result
PASS: `vitest run tests/hotelSettlerLodging.night.test.ts tests/eventLog.duplicatesAndNotifications.test.ts tests/navigation.domainIntegration.test.ts tests/humanNeeds.restAndWell.test.ts` (44 tests), TypeScript, lint, import-cycle, duplicate-code, comments and documentation checks. A 24-tick continuation of the day 338 save using the corrected route owner changed 111 reserved/49 arrived to 107 reserved/79 arrived, with 10 original reservations no longer held and six new reservations. Zero-rest residents fell from 385 to 320 over the same period. This is a continuation, not a controlled comparison of fatigue or proof that all released beds were due to route rejection. The supplied save is not included. This change alone does not establish that every existing tired resident can find a reachable vacancy, or that all home trips are efficient.
