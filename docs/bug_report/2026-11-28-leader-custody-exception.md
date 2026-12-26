# Leader custody exception

- Bug: Ordinary separated-parent custody conflicts with the elected parent's manor entitlement.
- Status: investigating
- Severity: medium
- Date discovered: 2026-11-28
- Version/build: development target 0.6.5.2
- Reporter: player housing audit and New Frontier Y2 D43 save
- Area: housing / guardianship
- Owner module: `housingModel.ts`

## Status history
- 2026-11-28 — investigating: static cause confirmed against the saved family; owner rule corrected; CI and runtime replay pending.

## Observed behavior
The housing audit reports child #4913 living apart from custodian #2552. The save records child Stephane with her elected mother Shawnta (#2383) in manor #0, and father Nestor (#2552) in house #565. Both parents record separation at tick 88330.

## Expected behavior
The player's clarified rule gives the eligible elected biological parent priority over ordinary custody selection after separation. Ordinary custody applies when neither separated parent holds office, and dead or imprisoned parents remain ineligible.

## Reproduction steps
1. Load the reported family state with both parents alive and separated, the mother elected, and the child living with her in the manor.
2. Run the weekly housing assignment audit.
3. Before the change the custody hash selects the father and the audit reports a separation despite the child's legitimate manor residence.

## Evidence
The saved parent IDs, shared separation tick, occupation and residence IDs establish the static failure mode. The shared resolver's parity calculation selects the father before the change, while the manor entitlement includes the child.

## Root cause
The canonical `getChildCustodian` used ordinary custody even when one eligible separated parent held office, conflicting with leader housing policy.

## Fix
Prioritize the eligible elected biological parent within the existing separated-parent branch of `getChildCustodian`. Include elected leader identity in the existing housing signature. Keep the invariant observer and ordinary parent selection unchanged. Regressions cover both sexes, leaving office and the reported weekly audit scenario.

## Save/migration impact
No schema changes; existing leader occupation and family links are reused. Existing saves use the revised rule on reconciliation.

## Verification result
Static save and source trace confirmed; automated tests, TypeScript, lint and live replay not run locally. CI pending.


## Follow-up — 2026-12-26

A distinct entitlement mismatch was reproduced in the same weekly audit flow: a leader lives in the manor with a new spouse; her child from a prior divorced relationship has the other parent as canonical custodian and a free bed in that parent's home. The existing manor membership selector treated the spouse's child as protected based only on the reverse child list. The manor writer correctly refused to move a child without their custodian, but ordinary assignment excluded the same child as protected, leaving the child alone in the former home. The baseline regression expected the father's residence #3 and received #2, with a separation warning.

The fix applies the canonical custody resolver to dependent members in collectLeaderDescendants using the existing person index. Leader and partner membership are unchanged, and the original elected biological-parent priority remains intact. A child whose actual custodian is outside the manor household participates in normal housing reconciliation, rather than being trapped between the two decisions. No new persisted fields or schedule changes.

The new weekly assignment case in tests/housingPipeline.invariants.test.ts proves the child rejoins their non-manor custodian and the weekly Chronicle does not emit a false unresolved separation. This is a deterministic fixture, not a reconstruction of the exact prior long-run audit families.


A further regression starts the same stepchild in the manor itself (rather than the former ordinary home). Removing entitlement alone is insufficient: the writer correctly refuses to evict a dependent alone into homelessness. The leader phase now tries the canonical full custodian household at the existing guardian home and, if its beds are full, another fitting ordinary home through the normal ranking and writer. The full-home fixture keeps unrelated occupants housed, moves parent and child together, and clears the audit. The successful direct seating is not passed to the later homeless repair as a displaced unit. If no suitable joint placement exists, retain the unresolved shortage rather than illegally separating a child from their guardian.
