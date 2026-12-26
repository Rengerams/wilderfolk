# Remarriage sends a new family back to a former spouse

- Bug: A remarried couple's household can be placed in the former partner's home because the move includes a child who is not in their custody.
- Status: resolved locally; integration checks pending.
- Severity: medium
- Date discovered: 2026-12-26
- Area: marriage-triggered residence assignment
- Owner module: `src/game/housingPipeline.ts`

## Reproduction

A mother remarries, has a child in her own custody and a child assigned to the former spouse by the deterministic divorce custody rule. All adults have beds, but an ordinary vacant House is available. `syncPartnerResidence` used the reverse `childrenIds` lists of both partners, regardless of each child's actual custodian. The former spouse's house is the only destination accepted for the incorrectly composed household, so the couple and their actual dependent move into that residence instead of the available private home. The normal housing pulse must undo the unnecessary relocation.

## Fix

The existing `indexMinorCustody` owner determines the couple's actual unpartnered dependent minors from authoritative parent/adoptive links. The same canonical relocation writer, capacity checks and shortage fallback remain unchanged. Biological children whose custody belongs to a former spouse stay with that custodian; adult children do not join the new household.

## Verification

The new `tests/residencyCapacity.writers.test.ts` regression fails on parent HEAD 7f3b584 (`expected 2 to be 3`) and passes on the patch. All 43 tests in the capacity, blended-custody and generated housing invariant suites passed. No saved state or scheduling change.
