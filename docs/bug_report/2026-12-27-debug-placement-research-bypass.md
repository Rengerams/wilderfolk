# Free debug construction bypasses physical placement rules

- Bug: Debug construction of a research-locked building can ignore later spatial rules and accept an illegal footprint.
- Status: resolved locally
- Severity: medium
- Date discovered: 2026-12-27
- Version/build: 0.6.5.2, f47153edf559e62d10117aa50b51957950c9ae9e
- Reporter: construction bug investigation
- Area: debug construction
- Owner module: `placementUtils.ts` and `buildingPlacementActions.ts`

## Status history
- 2026-12-27 — reproduced with actual free worker command, fixed and regression tested locally.

## Observed and expected behavior
A free unlocked-material debug Barracks should skip research and cost only, as documented at the command boundary. Instead a locked Barracks was accepted atop an existing House because research is checked before overlap. The debug path ignored the research reason and skipped all remaining rules.

## Reproduction and fix
On dry land with a completed house, issue an unresearched Barracks debug command at the house centre. Before the fix, the world had two buildings. Supply the explicit debug research exemption to the shared placement owner so the owner still checks bounds, uniqueness, terrain, overlap and access. A true legal debug plot continues to work.

## Verification and compatibility
The owned debug command regression checks both the occupied plot and water refusal, then a legal plot. Existing construction regressions pass. No save format change; existing structures remain untouched.
