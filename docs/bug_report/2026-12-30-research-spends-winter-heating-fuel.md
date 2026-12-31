# Research spends winter heating fuel

- Bug: Ordinary auto-play research can consume wood already needed for winter heating.
- Status: resolved
- Severity: medium
- Date discovered: 2026-12-30
- Version/build: 0.6.5.2, main 741366b6
- Reporter: investigation of issue #314
- Area: auto-play, research, winter economy
- Owner module: `virtualPlayer.ts`; heating cost remains owned by `economy.ts`
- Related PR/commit: PR #317; related issue #314

## Status history
- 2026-12-30 — reproduced by a focused test and fixed in the existing auto-play decision owner.

## Observed behavior
During winter, ordinary research costing 10 wood was proposed with 12 wood available even though three wood had to remain for heating until the next workday. The accepted research command leaves two wood, below the three-wood reserve.

## Expected behavior
Ordinary research must leave the canonical winter heating reserve. Research needed during an active medical emergency retains its existing priority.

## Reproduction steps
1. Run the new `keeps winter heating fuel before starting ordinary research` test in `tests/virtualPlayer.test.ts` on the parent revision.
2. At day 291, give the two-resident village 12 wood and a research option costing 10 wood.
3. Observe that auto-play proposes the research even though it consumes one wood of the heating reserve.

## Evidence
The focused regression failed against the parent with `startResearch`, then passed with the policy fix. The reported annual run does not record enough detail to attribute its unheated days to this defect.

## Root cause
The ordinary research proposal checked only the research owner's immediate affordability, unlike ordinary repair and optional upgrade decisions, which preserve winter heating fuel.

## Fix / proposed fix
Keep the research owner's eligibility check and additionally require ordinary research to leave the existing `winterHeatingReserve`; zero-wood research and medical-emergency research remain possible. The actual command and heating debit are unchanged.

## Save/migration impact
None. This only changes future automatic proposals.

## Verification result
The regression failed before the change. The affected virtual-player suites passed after the change (178 tests), including emergency medical research. `npm run test:types`, `npm run lint`, and `npm run build` passed. Annual verification is pending.
