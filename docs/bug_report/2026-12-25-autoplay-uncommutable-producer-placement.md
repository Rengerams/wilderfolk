# Auto-play places producers outside commutable range

- Bug: auto-play can build material and food producers on legal plots that cannot be reached from any occupied residence within the existing work commute limit. A completed but inaccessible producer can suppress a recovery build while its material stock is depleted.
- Status: investigating — focused game-policy fix and regression tests verified; longer-run verification in progress.
- Severity: high (growth, building supply, employment).
- Date discovered: 2026-12-25.
- Version/build: 0.6.5.1, main 5a864e7226d9967b1c5d1b9cc3d0ab1736abcd3c.
- Reporter: ongoing 360-day producer-parity comparison, seed 12345.
- Owner module: `virtualPlayer.ts`; commute evidence remains owned by `commuteReach.ts` and `pathfinding.ts`.

## Observed versus expected

The historical comparison ends at 214 living settlers, while current main's comparison ends at 53. The historical revision and current game do not share all terrain, lifecycle or setup behavior; exact population parity is not itself a correctness criterion. On the current 120-day run, at day 30 the existing Lumber Mill (17) was 11.5–12.4 hours from the occupied-home bank, the Quarry (20) 10.7–11.6 hours, and the newly proposed Farm (25) 3.3–4.4 hours. These are real facade-to-facade route quotes, not straight-line estimates. All exceed the canonical two-hour employment limit. By day 90 there were 15 completed Farms but only 5 staffed, 12 idle workers, and no stone.

The auto-player chose the first legal road-frontage or camp-ring placement without considering a producer's route. `decideIndustry` also treated owning an existing producer as sufficient even when it was empty and material stock was exhausted. Speculative reserve checks could prevent essential scaling when the very material being recovered was missing. The workforce correctly refused long commutes; relaxing it would hide rather than fix the defect.

## Fix

Use `workplaceOrigins` to collect visible residential locations of adults and positions of unhoused adults. `hasCommutableOrigin` applies the existing route lower bound and canonical building commute quote, never predicts individual staffing or changes jobs. Food and raw-material producer placements use this verdict at the candidate plot and its completed footprint in a preview grid. A depleted material shelf may request a reachable replacement for an empty site without confirmed access; existing active or reachable sites and construction still prevent unnecessary replacements. Genuine material shortage does not require the optional spending reserve. Pending routes are not accepted as confirmed reachable candidates.

No change to the commute limit, navigation terrain, starting fixture, workforce eligibility, or save model. Existing legal commands remain unchanged.

## Reproduction and verification

- `tests/virtualPlayerHealthVerdict.test.ts`: a stranded Quarry on the other side of a river and food expansion with inaccessible road frontage. Both fail the original main and pass the repair. The additional reserve/duplicate cases also pass, and the complete focused virtual-player suites passed.
- Identical seed, `--scenario=producers --bot --verbose`, 120-day main baseline and patched run; no restock. Read-only logs capture actual bot decisions and worker counts. At day 30, main → patch: 27 → 30 settlers, 20 → 26 working, 4 → 6 staffed Farms. At day 60: 37 → 60 settlers, 20 → 51 working, 8 → 2 idle, 5 → 8 staffed Farms, 9 → 11 residences, and 1,135 → 1,779 wood. Both day-60 checkpoints report zero invariant violations. Longer results pending.
- No save migration required. The bot does not cancel employment or move buildings itself.
