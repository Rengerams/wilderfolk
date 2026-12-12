# Tick-cadence and social audit — 2026-12-09

**Purpose:** record which functions the realtime tick calls unnecessarily, the measured cost, what was
changed, and the social-system findings behind the "social feels inert" report.

## Method

1. Traced `gameTick` → four layers → `tickHumans` and read every per-tick caller.
2. Ran the non-invasive CPU profiler (`scripts/perf-life-bottleneck.ts`) at 300 settlers, 90 ticks
   after a 30-tick warm-up, full simulation.
3. Ran a 90-day bot colony (`producers`, seed 12345) and counted relationship/event outcomes.

## Measured hotspot and fix

Before: `tickHumans` inclusive **70.6%** of samples; `adaptiveSpatialQuery.ts` **35.0%** self;
`humanRelationships.ts` **10.9%** self. `findCourtshipPartner` alone was **54.1%** inclusive.

Cause: every awake, eligible settler ran a new-partner spatial scan on **every tick**. Established
pairs re-ran the same scan instead of reusing the partner they already had.

After: new-partner search runs on the shared `SOCIAL_STAGGER` bucket (one in six ticks); an already
mutual partner is reused on the intervening ticks, so contact progress stays per tick. The evening
idle scan uses the same bucket. A fresh affair-candidate scan runs on the existing hourly encounter
tick; known reciprocal meetings are still re-read every tick so pursuit continues.

Measured after: `tickHumans` inclusive **32.1%**, `adaptiveSpatialQuery.ts` **3.8%** self,
`humanRelationships.ts` **2.7%** self. The remaining tick is dominated by pathfinding/steering.

## Other per-tick work

| Call | Verdict |
| --- | --- |
| `reconcileOrphanedMarriages` | Was O(entities) every tick. Now runs only after a death (including hourly raid casualties), an assignment sweep or a daily sweep. |
| `syncResidenceOccupants` | Was O(entities + buildings) every tick. Now runs only after the same roster/assignment/daily changes; Moon Howler form repair still runs in realtime. |
| `tickPrisonPresence` | Cheap: returns immediately unless the tick is a clock-hour boundary. |
| `tickWinterHeating` | Cheap: non-midnight winter returns the cached daily flag; non-winter returns true. |
| `maybeStartSpotlightLore` | Cheap: weekend/19:00/cooldown/RNG gates before any roster scan. |
| `tickInventionFairRealtime` | Cheap: returns unless a demonstration is active. |
| `tickSpotlightGathering` | Cheap: returns unless a scene is active. |
| `maybeTriggerRenffrOmen` / `tickRenffrOmen` | Cheap gates; the omen animation itself is realtime by design. |
| `releasePrisoners` | Scans all entities every tick; kept because release restores a worker immediately and jail timing is tick-precise. Candidate for a cached "any prisoner" flag later. |
| `tickHotelLodging` | Scans buildings/entities every tick to expire beds at the exact checkout tick; kept for the same precision reason. |
| `reconcileHospitalDutyPlan` | Runs per hospital per tick to respond to a doctor becoming unavailable; bounded by hospital count. |
| `countWorkingAndIdleSettlers`, population counts, spatial-grid sync | Per-tick state published to UI/simulation; not redundant, but candidates for incremental counters at very large populations. |

## Social systems — measured

90-day bot colony: 42 living settlers, **16 marriages**, 10 births, **5 active marriages**, 5 active
courtships, 12 established affairs, 9 feuds started, 11 pregnancies. Affairs/gossip ran about 9,900
checks. The simulation is not inert; the **bonds were not visible** in the inspector, so the player saw
only occasional speech bubbles.

Changed:
- Added `relationships.summarizeSocialBonds` (read-only, sorted, threshold-aware) and an inspector
  section listing up to three friends (close/normal) and feuds, with a short empty-state explanation.
- Legacy tavern-window helpers were removed in favour of the configurable venue schedule owner.
- The old exported builder-assignment function was removed; tests now use the command boundary
  `assignStaffWorkerToBuilding`.

Deferred design question: ambient greetings/banter are still cosmetic and do not directly add
friendship — friendship grows from shared home/work/trade context at 06:00. If conversations should
build bonds, that needs a bounded pair-credit owner and its own balance pass.

## Verification

- `npm test -- standard` — PASS (492 files, 3,814 tests after the origin/main merge).
- `npm run test:types` — PASS.
- Affected suites: courtship, affair cadence/tryst, romance context, social-bond summary, close-friend
  crossing, staffing, tavern/festival.
- Profiler numbers above are from the same 300-settler fixture before/after.
- `npm test -- full` — PASS (14 steps: both integration files, the 360-day invariant run, worker-boundary
  audit, knip and the production bundle).
- `git fetch` + `git push origin main` — local `main` and `origin/main` were verified identical after the push.
