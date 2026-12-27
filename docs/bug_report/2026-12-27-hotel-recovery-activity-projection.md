# Hotel sleepers incorrectly shown walking home

- Bug: A recovering resident inside a hotel can be labelled as walking home to sleep, and stationary residents outdoors after checkout are inferred to be walking home without movement evidence.
- Status: resolved locally; integration pending.
- Severity: medium
- Date discovered: 2026-12-27
- Owner modules: `src/game/humanStatus.ts`, `src/game/movementExplanation.ts`

## Observed behavior

The owner reported a seemingly stationary resident at Y2 D338. A read-only save inspection at tick 201303 found the resident actually sleeping inside a reserved hotel approximately 1,882 world units from the permanent home. A 120-tick live continuation reproduced the misleading activity label while rest rose from 4.8 to 94.7, before ordinary hotel checkout. At 09:00 the resident was outdoors, fully recovered (rest 86.7, stamina 94.6), stationary with no commanded commute, yet still inferred to be walking home. The tracked local region held 100 humans at load; 80 were indoors and 66 moved during the continuation. None remained outdoors and motionless for all 120 ticks. Several other outdoor recovery journeys were initially route-pending after cold load but subsequently moved. This does not establish that all settlers have feasible or efficient homeward travel.

## Root cause and fix

The recovery label preceded the hotel owner's actual reservation and arrival checks. The home fallback assumed travel from distance, and recovery had no matching target. Check valid hotel lodging first; report actual commanded home/hotel travel or actual pending/blocked evidence, and distinguish a reservation or recovery need from confirmed movement. For home/hotel destinations the movement explanation reports the real path evidence even when a day has no multi-stop itinerary, and does not invent a clear route on a stationary unobserved leg. An indoor arrival is not an active route. The existing worker projection can confirm moving commutes but does not publish every pending request; where evidence is absent the inspector says no walk has been observed. No simulation, save, worker protocol or path budget change.

## Verification

The new selected-entity regressions fail on parent main for hotel recovery and pending homeward travel, then pass after the change. All 41 selected-human, hotel, dashboard and caravan explanation tests passed. The save is not included in the repository.
