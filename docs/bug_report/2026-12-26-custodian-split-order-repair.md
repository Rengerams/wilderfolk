# Custodian split fails to repair reversed sibling placement

- Bug: A necessary split can be judged settled even when the guardian lives apart from the youngest or all children; independently committed placements cannot exchange siblings between full homes.
- Status: resolved (locally verified; hosted CI pending)
- Severity: high
- Date discovered: 2026-12-26
- Version/build: 0.6.5.2, main b87c67f59bb9d9d50441567b523a1a1f12c73506
- Reporter: roadmap 0.6.5.2 housing-reconciliation follow-up
- Area: housing / dependent custody
- Owner module: housingPipeline
- Related: [earlier housing audit](2026-11-11-audit-remediation-housing.md) established the necessary-split rule; this report covers the distinct reversed-sibling and atomic-exchange defect in the current implementation.

## Status history

- 2026-12-26 — reproduced: two fully occupied cottages, guardian and six minors, youngest in overflow; assignment left the violation unchanged. A guardian living apart from all children was accepted without a warning.
- 2026-12-26 — repaired and locally verified: use the audit's youngest-first predicate when deciding a settled split, prefer the custodian's actual home when feasible, and validate projected departures before atomic placement.

## Observed behavior

In a necessary split with no single house large enough, the existing owner checked bed capacity and the existence of a whole-family home but failed to test sibling order when deciding a group was placed. The audit separately reported the youngest child living apart. Where both houses are filled, individually moving the older child into the overflow house (before moving the youngest out) was refused even though the full exchange was legal.

## Expected behavior

Keep the custodian with the youngest children, preserve all legal bed assignments, and never move only part of an intended swap or evict unrelated residents to resolve it. A settled necessary split must remain stable on further sweeps. Where the existing primary home cannot seat the custodian with even one child, choose an eligible alternative instead of approving a guardian-only home.

## Reproduction

Run node_modules/.bin/vitest run tests/housing.custodianSplit.test.ts. The two deterministic regression fixtures use one guardian, six minors and five unrelated occupants in two six-bed houses. In the first, the youngest is in the overflow home; in the second, the guardian is in a separate full house while all minors share the second. They run the real assignment entry point and verify zero violations, youngest-first placement, capacity, and no move on the next sweep.

## Root cause and repair

isCustodianGroupPlaced did not call the already-owned custodianSplitKeepsYoungest predicate, which also erroneously accepted a split with zero retained children. planCustodianGroupPlacement only preferred the current home if all members already shared one. Finally, placeCustodianGroup performed disjoint destinations sequentially, so capacity at intermediate states could invalidate a feasible full placement. Reuse the audit verdict in the planner, choose the actual custodian home, project all outgoing occupants, validate using the current writer guards and apply all moves through commitHouseholdMoves. The writer still checks live capacity; no new persisted fields or extra planner exist.

## Save/migration impact

None. The housing sweep can repair the existing assignments and preserves ordinary mandatory custody, capacity and leader protections. An actual lack of beds still stays visible, rather than fabricating a placement.

## Verification

- Original code: reversed-sibling case fails with an invariant violation; eight existing split tests pass.
- After the first repair: reversed-sibling test passes; the guardian-alone case fails until zero retained children is also rejected.
- After both repairs: the two regressions and existing housing/custody suites pass; a further stable sweep reports no moves in either fixture.
- This is a deterministic reproduction of two real decision defects, not an assertion that the specific historical D330/360 audit IDs were reproduced. No full elapsed-year replay has yet been run against this combined follow-up.
