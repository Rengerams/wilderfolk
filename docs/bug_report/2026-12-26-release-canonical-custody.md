# Prison release leaves a divorced child with the wrong parent

- Bug: A child remains with the other natural parent after their deterministic divorce custodian is released.
- Status: resolved locally; integration checks pending.
- Severity: high
- Date discovered: 2026-12-26
- Area: prison release and dependent housing
- Owner modules: `src/game/housingPipeline.ts`, `src/game/workforce.ts`

## Reproduction

A father was the canonical custodian under the existing divorce rule, but while serving a prison sentence his child lived with the mother. No temporary adoption was required. On release the father had a reserved home with his new spouse and a free bed. `restoreCustodyAfterRelease` skipped minors without temporary adoption metadata and excluded those already living with the other natural parent, independent of the actual custody resolver. Even when a child was queued, the release pulse passed only released people and the queued children, potentially treating a released spouse as an isolated settler.

## Fix

Clear temporary guardian references when a natural parent returns and queue a separated minor only when the released parent is now the canonical custodian. Releasing both parents in one tick remains safe irrespective of iteration order. Build the existing canonical housing units over free player humans and pass only intact units intersecting the release/custody change to the existing housing pulse. Other households are not included; capacity, manor protection and commute rules remain intact.

## Verification

The production `releasePrisoners` regression in `tests/prisonStay.holdsHomeAndPost.test.ts` fails on parent HEAD 7771141 (`expected 901 to be 903`) and passes on the patch. All 47 tests in the prison reservation, jailed guardianship, jail release staffing and generated housing invariant suites passed. No saved state or scheduling change.
