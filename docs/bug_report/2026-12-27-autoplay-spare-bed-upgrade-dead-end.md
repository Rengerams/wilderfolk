# Spare-bed expansion stalls when all new home plots are blocked

- Bug: Auto-play will expand an existing residence when homeless settlers need beds but will not do the same when inhabited homes have no assignable spare capacity and legal new House plots are unavailable.
- Status: resolved locally
- Severity: medium
- Date discovered: 2026-12-27
- Version/build: 0.6.5.2, PR #312 head 9b3756d1fc3d62abc9b8e440f32056e9d913b675
- Reporter: annual verification follow-up
- Area: auto-play housing
- Owner module: `virtualPlayer.ts`

## Status history
- 2026-12-27 — deterministic blocked-plot fixture reproduces failure and verifies paid upgrade.

## Evidence and reproduction
A synthetic fixture has 48 residents in eight full six-bed Houses, no usable new plots, sufficient material and food, and no assignable spare beds. The old housing rung declined the home upgrade unless an actual homeless resident existed, while the optional-upgrade rung was suppressed by the spare-bed shortage. The new rule expands a valid home from six to eight beds using the ordinary upgrade command, with the existing food and repair reserve gates. No clearance is allowed for merely speculative housing. The [annual run](https://github.com/Rengerams/wilderfolk/actions/runs/52054778456) ended with only one spare bed and 56 affordable level-one Houses; however, that exact final snapshot also had a projected food deficit, so the new rule correctly does not override the food guard. The fixture isolates the separate dead-end defect rather than attributing all annual housing pressure to it.

## Save impact
None.

## Verification
The regression demonstrates two assignable beds after the actual command, and refusal when food is insufficient. Seven affected suites: 239 tests passed.
