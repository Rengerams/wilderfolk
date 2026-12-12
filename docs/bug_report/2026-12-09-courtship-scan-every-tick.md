# Courtship scanned the whole social grid for every settler every tick

- Bug: Every awake, eligible settler ran a new-partner spatial scan on every realtime tick, and an established pair repeated the same scan instead of reusing its partner; at 300 settlers this consumed about 54% of tick time.
- Status: resolved
- Severity: high
- Date discovered: 2026-12-09
- Version/build: 0.6.5.1
- Reporter: tick-cadence audit + CPU profiler
- Area: Social simulation / performance
- Owner module: `src/game/humanTick.ts` (caller); `src/game/simulation/humanRelationships.ts` (`findCourtshipPartner`)
- Related PR/commit: none yet

## Status history
- 2026-12-09 — resolved: new-partner search moved to the shared social-stagger bucket; established pairs reuse their partner between searches.

## Observed behavior

`tickHumans` called `findCourtshipPartner` for every awake eligible settler on every tick. The call
runs an adaptive spatial query across `humanSocialGrid`, tests every candidate for sleep, gender,
marriage, remarriage bar and availability, then repeats next tick. A settler with an existing mutual
partner still went through the full scan.

CPU profile at 300 settlers, 90 ticks after warm-up:

| Metric | Before | After |
| --- | ---: | ---: |
| `tickHumans` inclusive | 70.6% | 32.1% |
| `adaptiveSpatialQuery.ts` self | 35.0% | 3.8% |
| `humanRelationships.ts` self | 10.9% | 2.7% |
| `findCourtshipPartner` inclusive | 54.1% | below the profiler's reporting threshold |

## Expected behavior

A new-partner search is a social decision, not per-tick kinematics. It belongs on the shared
`SOCIAL_STAGGER` cadence, like ambient greetings and neighbour scans. Contact progress for an already
mutual pair remains per tick, so the relationship advances at the same rate once the pair is bound.

## Reproduction steps
1. Seed a colony with ~300 adult settlers and run the headless profiler.
2. Observe `findCourtshipPartner` dominating the profile.
3. Place two eligible settlers together and trace one evening: the scan repeats every tick with the
   same result.

## Evidence

- `src/game/humanTick.ts` — the courtship block called `findCourtshipPartner` unconditionally.
- `scripts/perf-life-bottleneck.ts` — before/after numbers above.
- `tests/courtship.exclusivity.test.ts` — partner selection contracts.

## Root cause

The caller treated a spatial social search as a per-tick movement decision. There was no cache of the
current mutual partner and no social-cadence gate.

## Fix

`tickHumans` now:
- searches for a **new** partner only on `isSocialStaggerTick(entity, state.tick)`;
- reuses the existing mutual partner on the intervening ticks, subject to the same sleep/distance/
  shared-duty gates;
- applies the same stagger to the evening idle scan;
- runs a fresh affair-candidate scan only on the existing hourly encounter tick, while known reciprocal
  meetings remain available every tick so pursuit continues.

No progression amount, eligibility rule or marriage transition changed.

## Save/migration impact

None.

## Verification result

- PASS: `tests/courtship.exclusivity.test.ts` (38), `tests/personality.romanceContext.test.ts` (11), `tests/affair.cadence.test.ts` (23), `tests/affairTrystSite.walkIn.test.ts` (12)
- PASS: `npm run test:types`
- Profiler: before/after table above.
