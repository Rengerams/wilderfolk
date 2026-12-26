# Optional housing moves reverse viable commutes

- Bug: An intact, housed couple can be relocated to extended family even when its existing commute is made much worse.
- Status: resolved locally; PR checks pending
- Severity: high
- Date discovered: 2026-12-23
- Version/build: 0.6.5.1, main dd7b1993
- Reporter: owner performance/relocation log, New Frontier, day 685
- Area: housing placement and commute
- Owner module: `src/game/housingPipeline.ts`

## Status history
- 2026-12-23 — identified repeated `commute` → `family-reunion` reversals in the owner log and reproduced optional travel regression in a controlled colony.
- 2026-12-23 — implemented and locally verified the optional move guard; real-time full game replay pending.

## Observed behavior
The report includes 213 household relocations, 25 repeats, and three pairs of named residents whose commute move is followed by a return to the former home (two examples: household IDs 7107/8930 and 5238/9368). Not all repeat moves are defects: divorce, new children, and other legitimate changes can require a relocation.

## Expected behavior
An intact household may voluntarily share with kin, but must not undo existing viable work or school travel. Mandatory household cohesion, custody, and homelessness repairs retain priority.

## Reproduction and root cause
`tests/residenceCommuteRelocation.test.ts`, case `does not undo a viable commute just to share with extended family`: two couples share a home next to their workplace; another residence has a relative but is far from work. The original code moves the employed couple into the distant kin home. The placement owner ranked the kin preference independently of the commute guard enforced in size packing.

## Fix
Reuse the existing optional-move commute gate for intact, housed kin reunions. Reject unpriced or regressing routes, and keep the current home as the ranked stay alternative. If the work location genuinely changes, the test verifies that a feasible reunion can still occur. No persisted fields or changes to mandatory custody and housing writers.

## Verification
The regression fails on baseline main (`expected 2 to be 1`) and passes on the patch. On the available Y2 day 305 save, eight fixed-world assignment pulses preserve 934 employed residents and have zero reported housing violations; this is not a full replay of the newer supplied performance report.


## Follow-up — 2026-12-26

The same root cause remained in the private-home, singles-separation and adult-child preferences: the optional move ranked a distant residence independently of the already accepted commute gate. A household with a bonded apprentice could also move or swap because the daily commute price only included explicit work/school assignments. In the affected fixtures the trainee had no normal job assignment, but had a valid reciprocal skilled mentor at a staffed training site.

- Reproduced: private-home/singles move and bonded apprentice commute pick fail on the original code (two assertions in the existing commute suite); a working adult child's scheduled move chooses a distant empty home (adultChild.moveOutTarget.test.ts). Removing just the apprentice swap guard reproduces the occupied-home swap failure.
- Fix: reuse the existing optional preference gate for every voluntary privacy/kin/singles destination and thread the same route index into the scheduled leave-home decision. Retain the current home when the optional move would worsen a commute or price is pending. Apply the established bonded-apprentice exclusion to daily commute picks and swaps as well as packing; mandatory custody, capacity and homelessness decisions remain available.
- Verification: the targeted regressions pass; the same private-home and leave-home preferences remain available when the candidate becomes reachable without regression. Existing commute and custody fixtures pass. Save layout and phase scheduling are unchanged. Hosted CI and a new elapsed-year replay have not yet been run against the combined follow-up patch.
