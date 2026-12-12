# Bonded apprentices looked assignable as builders but the writer refused them

- Bug: The construction picker and refusal surface accepted a bonded apprentice, while `addToConstructionCrew` rejects one, so the Assign action silently failed.
- Status: resolved
- Severity: medium
- Date discovered: 2026-12-08
- Version/build: 0.6.5.1
- Reporter: simulation-ownership audit of the current source
- Area: Workforce and construction
- Owner module: `src/game/buildingStaffingActions.ts`; writer `src/game/workforce.ts`
- Related PR/commit: none yet

## Status history
- 2026-12-08 — resolved: the picker's candidate gate refuses apprentices, matching the writer.

## Observed behavior

`staffCandidateRefusal` checked player ownership, life, adulthood, existing assignment and imprisonment,
but not `apprenticeOfId`. The canonical workforce candidate gate excludes bonded apprentices, and
`addToConstructionCrew` returns false for them. The panel therefore enabled Assign and reported no
refusal, then announced "No idle settlers!" when the writer rejected the settler.

## Expected behavior

One candidate rule: a bonded apprentice is not available for an ordinary construction crew until the
apprenticeship ends.

## Reproduction steps
1. Give a settler `apprenticeOfId`.
2. Select an unfinished building and inspect/assign that settler.
3. Observe the picker accepts them while the assignment does nothing.

## Evidence

- `src/game/buildingStaffingActions.ts` — `staffCandidateRefusal`.
- `src/game/workforce.ts` — `isIdleWorkforceCandidate` and `addToConstructionCrew` both exclude `apprenticeOfId`.

## Root cause

A second eligibility formula omitted one gate from the canonical writer.

## Fix

`staffCandidateRefusal` returns a new `apprentice` refusal; `dashboardData` supplies its player-facing
wording. The writer is unchanged.

## Save/migration impact

None.

## Verification result

- PASS: `tests/buildingPanel.staffingRule.test.ts` (new apprentice case)
- PASS: `npm run test:types`, `npm run lint`, full standard gate.
