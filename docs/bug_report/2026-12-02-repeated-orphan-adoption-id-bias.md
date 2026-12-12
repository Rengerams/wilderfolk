# Repeated orphan adoption ID bias

- Bug: unrelated orphans repeatedly select low-ID eligible households after previous dependents become adults.
- Status: resolved
- Severity: medium
- Date discovered: 2026-12-02
- Version/build: 0.6.5.2 development, main 4dac8f03aba235247651d1906bbe89a8447cfc55
- Reporter: owner, New Frontier Y2 D161 save
- Area: housing / guardianship
- Owner module: housingPipeline.ts
- Related PR: #261 (merged)

## Status history
- 2026-12-12 — resolved: verified in the merged tree; the current standard and full gates pass.
- 2026-12-02 — investigating: follow-up implementation and regression coverage; CI not run.

## Observed behavior
Ken Berrios (#1644) and Myung adopted Terence (#8923); the player reports repeated selection of Ken. The save records family links, not the complete pre-adoption candidate pool.

## Expected behavior
Prefer existing family/sibling custody; otherwise select randomly among suitable married couples, preserving capacity and eligibility. Singles remain the last-resort fallback.

## Reproduction steps
1. Create eligible unrelated married couples with different IDs and dependent histories.
2. Introduce a parentless minor and repeat across distinct simulation seeds.
3. Before the fix the minimum dependent count then minimum ID always wins within the same placement tier.

## Evidence and root cause
PR #261 retained the comparator by dependent count then guardian ID. Its grown-child regression explicitly expected the previous low-ID adoptive guardian to win again.

## Fix
Use the canonical reciprocal marriage predicate and a seed-derived stream scoped to the pending sibling set. Shuffle eligible candidates without replacement in the existing adoption owner, retain current-home/relocation tiers and transactional planner retries. Existing custody links are untouched.

## Save/migration impact
None. Existing seed and IDs suffice; no saved counters or schema changes.

## Verification result
Static source review and regression changes only. Local tests, typecheck, lint, integration and CI have not been run.
