# Affair contact starved by daily sampling

- Bug: actual eligible contact outside a single predetermined daily hour cannot advance an affair.
- Status: resolved
- Severity: high
- Date discovered: 2026-12-02
- Version/build: 0.6.5.2 development, main e563742155e9753657ac2e3e3a48286436167c26
- Reporter: owner, reported absence of affairs, scandals and divorces in the large colony
- Area: relationships
- Owner module: simulation/humanRelationships.ts, existing humanTick caller

## Status history
- 2026-12-12 — resolved: verified in the merged tree; the current standard and full gates pass.
- 2026-12-02 — investigating: static cause confirmed, implementation and regressions proposed; CI pending.

## Observed behavior
Realtime pursuit can bring two eligible adults together, but only one predetermined daily hour is allowed to progress the relationship. Gossip also depends on that scheduled opportunity. The player reports very few progress gains and no established affairs or scandals.

## Expected behavior
Contact in ordinary off-duty time can progress a pair multiple times in one day, with one canonical establishment writer, no progress during work/sleep/commute, and witnessed scandal rules unchanged.

## Reproduction steps
1. Keep a married adult and a suitable single paramour apart at the first opportunity.
2. Bring them together during a later eligible free hour in the same day.
3. Before the fix the later contact cannot advance unless it matches the sole scheduled daily hour.

## Root cause and evidence
The old affairEncounterHourOfDay gate in humanTick and the day-keyed roll in tryDailyAffairEncounter restrict contact to one daily opportunity. Existing realtime steering does not own progression. The lower-ID gossip gate also excludes a married initiator with a lower-ID single lover when only the married participant is eligible.

## Fix
Replace the daily encounter scheduler with one ID-staggered hourly pulse for married adults. Rename the sole encounter owner and use independent tick-seeded contact rolls; retain per-contact probability constants (now explicitly hourly), shared candidate writer, observed duty and proximity gates and one-time establishment. Gossip keeps its daily probability and retries during eligible hours; married initiators can expose a single lover regardless of ID. No extra tick pipeline.

## Save/migration impact
None. No new state fields. Existing progress and cooldowns retain their meaning.

## Verification result
Static inspection only; regression assertions cover a later same-day opportunity and deduplicated establishment. Tests, typecheck, lint, runtime distribution and CI not run. The hourly probability is a tuning choice that requires large-colony measurement. Amicable divorce rate is unchanged.

## 2026-12-04 — PR #278 follow-up
PR #277 was merged into main; #278 supersedes its tick-seeded encounter implementation with one ID-staggered hourly gate (`isAffairEncounterTick`) and a day/hour-keyed roll at the same per-opportunity probability. The nearest-stranger selection could displace a known interest; the previous site radius also allowed two lovers to be near a residence without actual close contact. Preserve existing reciprocal candidates and require the same strict 22-unit pair contact for movement, progression and exposure. Both movement and progression continue through existing owners; no additional scheduler, writer or persisted fields. The earlier blocked/later successful hour regression is retained and adapted to the single current roll; added known-candidate, repeated same-day opportunity, strict contact boundary and real-tick pursuit cases. Latest CI and live colony incidence are not yet verified. See the separate discovery/spouse-routing report for the exposure changes.
