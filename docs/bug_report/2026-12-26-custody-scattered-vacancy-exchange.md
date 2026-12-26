# Scattered family beds prevent an otherwise feasible reunion

- Bug: A separated child and both parents can remain apart in a full colony even when a short, lawful exchange could reunite them.
- Status: resolved locally for the bounded one- and two-support cases; integration checks pending.
- Severity: high
- Date discovered: 2026-12-26
- Area: custody convergence in full colonies
- Owner module: `src/game/housingPipeline.ts`

## Reproduction

Generated pressure seed 66 (52 settlers, 52 ordinary beds) repeatedly reports a child apart from the custodian even after 10 daily sweeps. The family has a member in each of three homes. Their reunion releases two beds, but they are in different houses, so the existing donor couple cannot fit in either one. Moving an intact single from one of those homes into the other joins the released capacity, permitting the displaced couple to take both beds and the family to reunite. The minimized regression holds the other beds with prisoners, so relying on unrelated capacity changes cannot satisfy the test.

## Fix

Extend the existing projected-occupancy `planFamilyReunion` search with one optional supporting household relocation (`consolidateReunionBeds`), not an unbounded global rearrangement. Both the added supporting move and its newly enabled donor move must preserve existing work/school travel, using the existing canonical commute guard; an unavailable commute context only permits households with no such assignments or bonds. The original one-hop exchanges remain unchanged. The resulting move list is committed through `commitHouseholdMoves`, which releases the departing beds before taking them, and checks capacity and custody without intermediate visible eviction. Read-only shortage diagnostics use the same search and report a shortage when safe travel cannot be confirmed.

## Verification

The new minimized regression fails on parent HEAD 4472e82, leaving the three family members in separate homes, and passes after the change. The companion case positions a supporting settler's workplace near the current home and the alternative far away: no move occurs and custody pressure remains explicit. 82 focused housing/custody/planner tests passed, with both positive and negative commute cases also passing independently. The 100-seed pressure audit now repairs the seed 66 discrepancy at its next scheduled pulse. Seed 53 still needs a different, deeper arrangement with no free ordinary bed, and over-capacity colonies can still have genuine shortages. This change neither forces those arrangements nor relaxes custody and commute rules to manufacture a passing audit.

### Residual case: generated pressure seed 53

After initial convergence and 40 scheduled pulses (ten days), this deterministic fixture has 52 residents in 52 ordinary beds and still reports `child #49 lives apart from custodian #21 without the required youngest-child placement`. All residents are housed. A separate exact integer capacity assignment of the existing canonical household units, with the two prison-reserved beds fixed, found an optimal solution changing **six** resident homes:

| Intact household | Existing home(s) | Destination |
| --- | --- | --- |
| Parent #21, partner #22, child #49 | #101, #107, #100 | #107 |
| Couple #5, #6 | #107 | #104 |
| Single #35 | #104 | #100 |
| Single #36 | #104 | #101 |

Every ordinary home remains at its existing capacity (eight beds in homes #100 and #105, six in each other home), prisoners #29 and #30 retain their beds in home #101, and no resident has a work, school or apprenticeship assignment in this fixture. Custody and travel therefore do not prohibit this arrangement. The assignment requires two supporting moves into the two separate vacancies and a donor couple moving to an originally full home, beyond the shipped one-support search. This is proof of a feasible fixture arrangement, not a production implementation or authorization for unrestricted colony reshuffling.

The 90-day producer replay of integration base 7f3b584 stopped deliberately after its healthy day-30 checkpoint (40 settlers, 68 beds, zero homelessness, no logged housing audit/invariant failures); later checkpoints remain unverified. A separate real 360-day restocked replay passed all 103,680 ticks with three settlers and no sampled housing repeat moves; that low-pressure result does not cover this residual. A no-restock seven-day producer run on commit 2cc233b passed 2,016 ticks with ten settlers and eight new buildings.

### Follow-up: bounded two-support exchange

The exact seed-53 plan above is now implemented through the existing `consolidateReunionBeds` owner, not a general search. Initial proof remains the documented historical evidence. When an intact pair cannot fit and the family has released exactly two separate one-bed vacancies, look for a full ordinary residence containing two intact singles. The two-support branch shares a deterministic 64-step candidate budget across all targets in the reunion search. Check both supporting destinations and the displaced pair's commute using the same existing policy before committing; verify all relocation and capacity decisions against projected occupancy. Return one combined set of moves or nothing. No new persistent state or scheduling, and no search for longer chains.

The minimal four-home seed-53 arrangement failed on parent HEAD 613a746 (`[101, 107, 100]` rather than all `107`) and passes on the patch. Its blocked-work-commute companion leaves every resident and reserved prisoner in place. The exact generated pressure fixture with 52 residents/52 ordinary beds and two reserved prisoners also converges on the first day of forty quarter-day assignment pulses, with zero housing violations thereafter, no final homeless residents, no moved prisoners, and an unchanged subsequent sweep. Across 100 generated pressure seeds no feasible-capacity colony has a persistent custody discrepancy after ten days; actual over-capacity colonies can still have genuine shortages. The real 360-day low-pressure and seven-day producer results above are still the only completed elapsed-game runs; this is housing-specific pressure evidence, not proof for every future settlement.
