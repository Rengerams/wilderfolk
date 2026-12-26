# Spouse grave visits forget historical partners

- Bug: The grave-visit owner only checked a living partner ID which death cleanup clears.
- Status: resolved (locally verified; awaiting merge)
- Severity: low
- Date discovered: 2026-12-26
- Version/build: 0.6.5.2, main b87c67f5
- Reporter: roadmap implementation source audit
- Area: leisure, family remembrance
- Owner module: humanLeisureBehavior (selection), genealogyRegistry (historical identity)

## Status history
- 2026-12-26 — resolved locally: use existing recorded relationships and real graveyard records without inventing memories.

## Observed behavior
After spousal death, the surviving settler's partner ID is cleared. The rare grave visit predicate only compared the grave's deceased ID to the living partner ID, biological parents or current children. A widowed person with a retained genealogy partner could not select the spouse's grave on that basis.

## Expected behavior
The visit can use a genuinely recorded deceased relative or former partner, at a completed graveyard containing that grave. No visit is inferred from surnames or fabricated history.

## Reproduction and evidence
The previous predicate in tickAdultLeisureMotive compared the current partnerId, which finalizeHumanDeath clears; the real retained genealogy record was ignored. The regression fixture in humanLeisureBehavior.test.ts creates a widowed settler with the live link cleared, historical recorded partner, a valid grave, unrelated grave and an invalid site. It selects only the valid historical record. Removing genealogy makes the result unavailable.

## Fix
Select remembered graves from the existing durable genealogy and real memorial records, plus actual current family references. Prefer the latest accessible-in-principle memorial with a completed graveyard; existing leisure pathfinding still determines actual arrival. Aptitude nudges the existing rare visit chance without extra scheduling.

## Save/migration impact
None. Existing genealogy and graveyard records retain authority; no new fields or backfilled memories.

## Verification
85/85 tests across humanLeisureBehavior, affair cadence, activity registry and personality/career inspector passed locally. Ownership checks passed; hosted CI pending.
