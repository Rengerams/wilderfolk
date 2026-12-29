# Auto-play abandons housing when one bed is free

- Bug: One free bed suppresses new housing even if several settlers are homeless or a child cannot join its family.
- Status: resolved
- Severity: high
- Date discovered: 2026-12-27
- Version/build: 0.6.5.2, main `82559e31`
- Reporter: 360-day producer checkpoint investigation
- Area: auto-play housing construction and waiting verdict
- Owner module: `virtualPlayer.ts`; capacity and family placement remain owned by `populationGrowth.ts` and `housingPipeline.ts`.

## Status history
- 2026-12-27 — reproduced in two focused fixtures; corrected shared demand verdict and verified real build/assignment path.

## Observed behavior
At year-test day 330 there was only one assignable bed and transient child/custodian gaps were logged before and after the checkpoint. The checkpoint itself had no homeless settlers; this is not proof of the cause of those individual gaps. A separate deterministic fixture reproduced a real bot defect: with five residents in a six-bed House and two homeless settlers, the bot proposed a Farm instead of housing. A second fixture reproduced the same refusal for a child whose family could not fit in the two occupied homes, although one isolated bed was free.

## Expected behavior
When raw beds are insufficient, or the canonical household search confirms there is no lawful placement for a homeless family, the bot should pursue legal housing construction. A home that can hold the waiting people should instead be left to the existing housing assignment pulse.

## Root cause and fix
The old guard returned early for any positive `getOpenPlayerBeds`, not sufficient usable housing. `hasUnmetHomelessHousing` compares the actual homeless count with that count and only consults the canonical family-shortage search when the numerical beds could otherwise suffice. Construction, no-plot recovery and the waiting text use the same result. A normal command still owns placement, affordability and charging; no direct residence writes or new allowance were added.

## Reproduction and verification
Both old assertions failed, proposing a Farm; the new tests pass, including the control where one waiting single can take one free bed. The family fixture commits the real building command, completes the home, verifies no duplicate proposal, and invokes the canonical planner to seat the child with its custodian. Six affected suites: 206 tests passed. This does not certify the full-year food, wood or housing balance.

## Save/migration impact
None.
