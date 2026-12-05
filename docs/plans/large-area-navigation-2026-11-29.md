# Wilderfolk — Large-area navigation and spatial-index scaling

**Document type:** feature architecture and phased execution plan, based on [CODEBOT_FEATURE_TEMPLATE.md](CODEBOT_FEATURE_TEMPLATE.md)  
**Status:** REVIEWED EXECUTION PLAN — ready for staged codebot execution starting at A0; no runtime changes or acceptance evidence yet.  
**Authority:** AGENTS.md, docs/command.md, OWNERSHIP_OVERVIEW.md and src/game/simulation/decisionRegistry.ts.  
**Evidence:** main tree 427771660bc9130dd9ac1d03d7c5a4411d657f9d inspected 2026-11-29; re-read current HEAD before each implementation checkpoint.  
**Related design:** [shared navigation and commute authority](shared-navigation-commute-authority-2026-11-06.md), [roads/walls/navigation architecture](../ROADS_WALLS_NAVIGATION_ARCHITECTURE.md), [pending walker search report](../bug_report/2026-11-22-pending-navigation-budget-stalls-walkers.md).

## 0. Feature contract

| Field | Required answer |
| --- | --- |
| Feature name | Scalable spatial queries and bounded hierarchical navigation |
| User-visible result | Large colonies keep moving responsively, including distant workers, traders, groups and wildlife, without walking through obstacles or blocking the GameWorker with search bursts. |
| Origin / priority | Direct owner request, 2026-11-29; performance and walking reliability. |
| Target version | 0.6.5.2 development; working package 0.6.5.1 (AGENTS.md and package.json). No version bump. |
| Authoritative design | Sections 1–4 of this plan, subordinate to existing gameplay contracts and architecture registers. |
| Current status | PARTIALLY IMPLEMENTED: fine grid, A*, shared quotes, route cache and per-search retry budgets already exist. Aggregate resumable budget, portal hierarchy and shared destination fields are proposed, not verified existing features. |
| Main simulation owner | pathfinding.ts remains navigation authority; spatialGrid.ts remains proximity authority; existing tick and movement owners remain authoritative. |
| State affected | Existing transient grid/index/cache state, existing entity velocity and walk targets through their current writers; no new persisted fields. |
| Existing save compatibility | Keep current schema and version; rebuild derived navigation state from terrain and buildings. |
| Scope excluded | Gameplay eligibility, assignment policy, stamina, social rules, traffic simulation, new terrain resolution, new clock, independent navigation worker. |
| Delivery | One draft PR initially containing this plan; four reviewable implementation checkpoints A–D, each independently usable. Prefer separate PRs if necessary; no speculative APIs or duplicate active algorithms. |

**Problem:** the current A* is bounded per invocation, not demonstrably by total work across all invocations in a simulation tick. Repeated walker retries can reach 96,000 nodes, while commute checks have separate per-pass caps. Spatial reconciliation scans several collections each realtime tick. Large simultaneous searches can produce spikes; the actual current worker-stall root cause and relative costs are NOT MEASURED.

**Solution:** improve the current proximity index first; make existing route search resumable and aggregate-budgeted; add a portal hierarchy over the current fine grid; add bounded, shared destination fields only for suitable repeated goals. Do not construct another fine grid or a second movement pipeline.

**Risks:** stale topology, invalid crossings, weighted travel-cost drift, starvation of deferred requests, nondeterministic scheduling, cache growth, expensive invalidation, delayed assignments and worker/fallback divergence.

**Done means:** (1) one route authority; (2) aggregate deterministic navigation work is bounded and pending jobs progress; (3) terrain/building changes invalidate affected routing data before use; (4) distant routes preserve legal crossings and exact arrival; (5) matching group requests reuse work without sharing mutable walker progress; (6) representative seeded benchmarks demonstrate reduced tail tick time without gameplay regressions.

### 0.1 Non-goals and invariants

No new gameplay rules, no path through a blocker when work is deferred, no teleporting, no independent timers, no forced changes of employment or school on pending results. Preserve existing road cost, bridge, cliff, wall, gate, body-clearance, wildlife and blocked-goal semantics. Preserve deterministic RNG and current save format. Do not treat an approximation as an exact commute price.

## 1. Mandatory repository reconnaissance

Before code: read AGENTS.md and docs/command.md fully, verify actual shell, package scripts, both registers, existing navigation architecture and open overlapping PRs. Inspect live source immediately before edits. Trace all search callers including wildlife, trade, schooling, housing, staffing, player commands and inspector; verify lifecycle hooks, reset/rollback and worker transfer. No local checkout or Windows shell was available for this planning snapshot; source excerpts and repository paths were read through GitHub. Exhaustive call-site and lifecycle inventory is an implementation-entry gate, not a claimed completed audit.

| Existing responsibility | Canonical owner + entrypoint | Caller/cadence | Reads / writes | Finding |
| --- | --- | --- | --- | --- |
| Proximity | spatialGrid.ts: EntitySpatialGrid, syncEntitySpatialGrid | tickLayerRealtime.ts: tickLayerRealtime, before tickHumans | alive entities and coordinates / transient grid buckets and WorldState grid references via realtime caller | Extend; four existing grids, no new proximity index |
| Fine raster | pathfinding.ts: buildPathGrid, getPathGrid, getWildlifePathGrid, getReadOnlyPathGrid | on-demand, navigation consumers | WorldMap, buildings / derived cache | Reuse PATH_CELL = 10 from gameTypes.ts; no 20/40 px replacement |
| Route search | pathfinding.ts: searchRoute, walkRoute, getNavigationQuote, findRouteCostOutcome | on demand from movement and commute | PathGrid / transient workspace and cache | Refactor existing search into resumable work |
| Movement | simulation/humanMovement.ts: resumeHumanWalk, steerHumanToward, commuteHumanToBuilding; pathfinding.steerWithPath | humanTick / realtime | entity and target / velocity through steering, physical position via existing movement owner | Keep arrival and step collision |
| Commute pricing | commuteReach.ts: quoteCommute, quoteBuildingCommute, routeCommuteCost | on-demand domain decisions; beginCommuteRoutePass resets separate pass counters | route costs / transient pass budgets | Retain eligibility authority; share search work |
| Execution | gameLoop.ts calls gameTick; simWorker/gameWorker.ts calls gameTick | main fallback and worker | world / existing tick writes | Same deterministic budget boundary |
| Diagnostics | pathfindingMetrics.ts; gameTick flushPathfinderTickToSession | end of tick when enabled | counters / transient metrics | Extend existing metrics; no UI decisions |

**Conflict check:** existing navigation decision entry (decisionRegistry.ts:109–116) already names the route/commute authority. The older shared-route plan explicitly excludes general flow fields; this plan extends it rather than superseding its protected rules. The 2026-11-22 pending-walker report documents earlier repeated-cap stalls and escalating retry mitigation. Do not duplicate its fix.

### 1.1 Current architecture — AS-IS

```text
gameLoop.ts / simWorker/gameWorker.ts
    -> gameTick.ts: gameTick
       -> tickLayerRealtime.ts: tickLayerRealtime
          -> syncEntitySpatialGrid (mobile, social, grass, tree)
          -> tickHumans
             -> simulation/humanMovement.ts (movement integration)
                -> pathfinding.ts: steerWithPath -> route search/cache
       -> existing systems/assignment/daily layers
          -> commuteReach.ts: routeCommuteCost / quoteCommute
             -> pathfinding.ts: findRouteCostOutcome / getNavigationQuote
       -> existing cleanup and metrics flush
```

| Current owner | Input / output | Existing cost or limit | Decision |
| --- | --- | --- | --- |
| EntitySpatialGrid.insert, removeFromBucket, removeById | entity / bucket membership | findIndex for cell transfer or replacement; swap/pop | MODIFY O(1) average bucket slot lookup |
| EntitySpatialGrid.reconcile, rebuild, update | filtered entities / grid membership | full supplied collection plus stale-id scan | MODIFY static lifecycle only after event coverage; retain mobile/social synchronization |
| buildPathGrid, buildingSignature, pathGridCacheKey | terrain + buildings / PathGrid | existing raster and generation-sensitive key | KEEP fine resolution, extend invalidation |
| searchRoute, beginPathSearch, OpenSetMinHeap | grid, endpoints, maxNodes / RouteSearchResult | reusable workspace; individual node cap; not a persistent frontier | MODIFY into bounded resumable search |
| getNavigationQuote | grid, directed start/goal, maxNodes / priced, pending or unreachable | 1,024 entries; 131,072 cached tiles; pending not final cache entry | KEEP API and exact verdict |
| steerWithPath | Entity, world target, speed, cache key, optional grid / arrived, path, direct or blocked | walker cache 4,096; distance-based budget, retry ceiling 96,000 | MODIFY pending handling without alternate movement |
| routeCommuteCost, beginCommuteRoutePass | points / cost or unresolved | 256 searches per pass, initial cap 4,000, progressive ceiling 131,072 | MODIFY search accounting; KEEP domain policy |

Evidence: pathfinding.ts:37–56,153–300,471–812,846–963,1156–1439; spatialGrid.ts:82–233,438–450,523–537; tickLayerRealtime.ts:151–186; commuteReach.ts:64–71,149–230; gameTick.ts:78,224–245,376; gameLoop.ts:1250; simWorker/gameWorker.ts:464. Current source inspection also confirms that the former humanMovement.ts root path moved to simulation/humanMovement.ts. Exact remaining domain callers and save/reset hooks must be enumerated in each phase before edits.

**Current limits:** baseline CPU, allocation rates, queue length and live-save reproduction NOT RUN. Static full sync is demonstrable; frequency of actual stalls attributable to this code is not yet established. No claim that pathfinding is the only worker bottleneck.

### 1.2 Baseline and protected behavior

| Existing contract | Evidence | Preserve / tests |
| --- | --- | --- |
| Terrain, bridges, diagonal/cliff and segment legality | PathGrid, searchRoute, isWalkStepAllowed | YES; tests/pathfinding.segmentTraversal.test.ts, pathfinding.cliffCorners.test.ts, pathfinding.terrainRevision.test.ts |
| Road weighting, exact surface and detour choice | walkRoute, pricedRoadMask | YES; tests/pathfinding.roadBudget.test.ts |
| Strict shared quotes and pending vs unreachable | getNavigationQuote, routeCommuteCost | YES; tests/navigation.sharedRoutes.test.ts, navigation.domainIntegration.test.ts |
| Building arrival and walking | simulation/humanMovement.ts | YES; tests/humanMovement.test.ts |
| Wildlife detours | getWildlifePathGrid | YES; tests/humanHunting.ledger.test.ts |
| Worker execution and metrics | gameWorker, gameTick, pathfindingMetrics | YES; tests/gameWorker.transport.test.ts, pathfindingMetrics.test.ts |

## 2. Target architecture — TO-BE

```text
KEEP gameLoop / gameWorker -> gameTick
  MODIFY: one deterministic navigation work allowance per tick
  KEEP tickLayerRealtime -> EntitySpatialGrid (proximity only)
  KEEP domain callers -> pathfinding.ts (single route authority)
      KEEP PathGrid / PATH_CELL = 10 / movement-profile rules
      MODIFY searchRoute: bounded resumable fine search
      NEW portal graph: high-level candidate corridor, same legal edges
      NEW destination field: optional shared reverse-cost search result
      MODIFY existing shared route cache and walker progress handling
  KEEP simulation/humanMovement.ts / wildlife movement -> legal physical steps
  KEEP commuteReach.ts -> existing eligibility, hours and domain writers
  KEEP read-only movement explanations and existing render/worker projection
```

The proposed hierarchy and flow field are optimizations inside the single route authority, not alternative movement systems. Only one selected strategy supplies a route for a request. Exact-cost callers cannot accept a merely approximate corridor or a field with mismatched costs; use bounded exact refinement in the same search owner. No simultaneous legacy retry loop.

### 2.1 Module and state ownership

| Module | Action | Sole role / APIs | Writes | Caller |
| --- | --- | --- | --- | --- |
| src/game/spatialGrid.ts | EDIT | EntitySpatialGrid membership and bucket slots; syncEntitySpatialGrid | transient bucket/slot maps | tickLayerRealtime, lifecycle owners |
| src/game/tickLayerRealtime.ts | EDIT | existing realtime ordering and static-grid integration | existing grid references | gameTick |
| src/game/pathfinding.ts | EDIT | authoritative raster, request selection, route verdicts/cache/steering; proposed beginNavigationTick, endNavigationTick | derived caches; existing steer velocity | gameTick and existing consumers |
| src/game/navigation/routeSearch.ts | CREATE B if extraction justified | move existing searchRoute, workspace and heap into resumable search kernel, no copy | private frontier | pathfinding |
| src/game/navigation/portalGraph.ts | CREATE C | chunk connectivity and admissible portal edges | private derived topology | pathfinding |
| src/game/navigation/destinationField.ts | CREATE D | bounded reverse weighted field and legal successor | private field data | pathfinding |
| src/game/commuteReach.ts | EDIT B | existing travel price and eligibility, shared request accounting | existing transient pass state | domain owners |
| src/game/pathfindingMetrics.ts | EDIT | aggregate work, pending age, cache/field stats | metrics only | existing path owner and tick flush |
| src/game/simulation/humanMovement.ts | EDIT only if required | existing movement/arrival integration | existing entity fields only | humanTick |
| src/game/gameTick.ts | EDIT B | existing tick lifecycle, no new scheduler | existing tick state | worker / main fallback |

No cosmetic facade, barrel, re-export, generic manager, second grid raster or independent worker. Keep road avoidance and viewport culling out of route decisions; physical file relocation is out of scope unless necessary for a verified boundary.

### 2.2 Core contracts and decisions

| Question | Decision |
| --- | --- |
| Trigger | Initialize deterministic allowance once at the existing gameTick boundary; route consumers enqueue/reuse on demand; advance queued work once at a defined tick boundary, with one shared ledger for any synchronous advances. |
| Eligibility | Valid grid, endpoints, profile, generation and live request; strict blocked-goal stand bands retained. |
| Input | Existing fine PathGrid, tile endpoints, profile, weighted directed legal edges; no RNG. |
| State transition | New request -> pending -> priced/unreachable only after definitive completion; stale request -> cancel/requeue on current generation; invalid input rejected as existing contract dictates. |
| Sole writer | pathfinding owns derived route results; existing movement owner owns velocity/position and domain owners own assignments. |
| UI | Existing movement explanations observe pending and definitive blocked status; no UI search consuming simulation allowance or mutating live queue. |
| Save/worker | Derived state only; reset on world replacement, load, rollback and grid generation change; deterministic same-tick behavior for equivalent runtime state. Explicitly test cold-cache replay and pending restart. |
| Complexity | O(1) average bucket lookup; fixed aggregate work units per tick; bounded queue, frontier memory, route tiles, portal storage and field tiles; all limits measured before tuning. |

**Proposed initial tuning, not measured:** chunks of 16×16 existing fine cells (160 px), compare 32×32. Node allowance and queue/memory limits must be set from benchmark results, not copied from per-query caps. Account for heap work, stale pops, reconstruction, raster/portal rebuilds and field generation; slice expensive maintenance too. Use stable ordering and fair round-robin/aging, not wall-clock decisions. Reserve progress for both walker and policy requests. No unbounded target-band retries.

### 2.3 AS-IS → TO-BE migration map

| Existing owner | Action / final owner | Caller / writes | Phase | Cutover proof |
| --- | --- | --- | --- | --- |
| EntitySpatialGrid.insert, removeFromBucket, removeById, clear | MODIFY in place; id -> slot, swap/pop updates moved id | existing grid consumers; buckets/slots | A | remove both findIndex scans; validate object replacement |
| reconcile, update, rebuild, validateInvariant, syncSpatialGridEntity | MODIFY in place; explicit invalid/dead cleanup, actual cell validation | realtime and verified spawn/removal owners | A | all four grids compared with brute-force queries |
| tickLayerRealtime static sync | MODIFY once complete lifecycle coverage established | existing tick; grid refs | A | retire repeated static reconciliation on verified covered paths; retain rebuild on load/map/object replacement |
| searchRoute, beginPathSearch, OpenSetMinHeap | MODIFY/MOVE single kernel; suspend/resume instead of restart | pathfinding; job frontier only | B | remove retry-from-zero route work; same weighted route legality |
| getNavigationQuote, findRouteCostOutcome, walkRoute, routeToBlockedGoal, steerWithPath | MODIFY in place | all verified existing callers; existing cache/velocity only | B | pending progresses; no false blocked, no extra search engine |
| routeCommuteCost, beginCommuteRoutePass | MODIFY existing accounting, preserve policy | domain callers; transient pass state | B | domainIntegration and commute tests |
| gameTick, resetPathGridCaches | MODIFY; begin/end allowance and cleanup | worker/fallback; derived state | B | aggregate cap under concurrent requests, reset isolation |
| buildPathGrid, getPathGrid, getWildlifePathGrid, buildingSignature | MODIFY topology identity/invalidation | pathfinding callers; derived raster/topology | C | terrain, gate, road, bridge edits invalidate legal dependencies |
| NONE — portal hierarchy | NEW portalGraph.ts | pathfinding only; derived graph | C | long routes refine through connected legal portals |
| NONE — destination field | NEW destinationField.ts | pathfinding only; derived bounded fields | D | shared requests reduce expansions, individual progress independent |
| pathfindingMetrics.ts existing counters | MODIFY | gameTick existing flush; diagnostics | A–D | no duplicate flush or diagnostic budget consumption |

**Proposed TypeScript API contracts (not existing exports):**
```ts
// pathfinding.ts, called solely by gameTick
beginNavigationTick(): void;
endNavigationTick(): void;
// routeSearch.ts, called solely by pathfinding; existing search types moved as needed
advanceRouteSearch(job: RouteSearchJob, allowance: number): SearchSlice;
// portalGraph.ts, called solely by pathfinding
buildPortalGraph(grid: Readonly<PathGrid>, chunkCells: number): PortalGraph;
invalidatePortalChunks(graph: PortalGraph, changedCells: readonly number[]): void;
// destinationField.ts, called solely by pathfinding
advanceDestinationField(field: DestinationField, allowance: number): FieldSlice;
```
Names/types above are proposed and must be reconciled with current code before creation. Topology construction/invalidation must itself be resumable or strictly bounded; buildPortalGraph establishes an empty/initial graph, never an unbudgeted full-map pass. SearchSlice/FieldSlice report consumed work, completion or pending; no WorldState writes. Existing public signatures remain as in main unless all callers are migrated in the same PR, including tests. Enumerate added private functions and any additional public signatures before each phase begins.

**Old → new:** existing search kernel is extracted or refactored once, not copied; old escalating restart/backoff paths are removed when equivalent pending/fairness handling is live. Existing strict quote and step validation remain. Keep directed cost and exact building access decisions. No parallel cache of the same complete route result.

### 2.4 Module boundaries and isolation

| Owner | Inputs | Outputs | Forbidden |
| --- | --- | --- | --- |
| spatialGrid | entities, coords, lifecycle events | nearby entities | terrain, movement policy, route searches |
| pathfinding | existing grid, requests, budget | route verdict, existing steering | job/relationship eligibility, position teleport, UI mutation |
| routeSearch | readonly grid/edge policy, frontier, allowance | search slice | WorldState, UI, tick/RNG, duplicated legality |
| portalGraph | readonly fine-grid geometry and edge rules, dirty cells | candidate corridor/topology | authoritative movement or approximate commute verdict |
| destinationField | readonly legal predecessor costs and destination set | field slice/successor | direct movement, separate cost rules |
| commuteReach | route verdict and existing policy inputs | hours/eligibility | independent route engine |
| gameTick | existing simulation state | one allowance lifecycle | routing algorithm or new timer |

```text
gameTick -> pathfinding -> routeSearch / portalGraph / destinationField
existing domain callers -> pathfinding (direct owner import)
pathfinding -> existing terrain and building rule owners
tickLayerRealtime -> spatialGrid
existing motion -> pathfinding step validation
UI -> existing read-only explanation
```
Pure lower-level modules receive narrow typed edge inputs; no imports back to pathfinding orchestration, humanTick or UI. If shared edge logic needs extraction, move existing implementation once and migrate all direct consumers, not a copied rule or forwarding alias. Verify actual import cycle and function-overlap gates. Keep distinct responsibilities only; do not split files simply to populate folders.

### 2.5 Acceptance and boundary proof

A river separating start and target with a single far bridge must yield a pending route under load and eventually a legal route across that bridge, never an impossible verdict merely from exhaustion. Closing the bridge/gate cancels stale work. Hundreds of walkers targeting a school or rally point reuse compatible destination work while each retains independent position and arrival. Preserve exact weighted commute results; a macro corridor cannot prove unreachable unless connectivity proof is complete. Compare flow successor legality and costs to exact search, including asymmetric slope costs (reverse search traverses legal predecessors with forward edge cost). Fine-grid access, per-entity step collision and building arrival remain authoritative.

## 3. Persistence, migration and worker parity

N/A — no new persisted state. Current PathGrid and route caches are derived, as noted in existing shared-navigation plan and pending-walker bug report. Preserve gameTypes/saveSchema formats. Audit saveLoad, simPrep, simDelta and GameWorkerHost reset/rollback hooks before B; ensure transient state cannot leak across worlds or rollback. Existing save migration policy unchanged, no version bump. New game and supported old saves must rebuild correct navigation; valid data unchanged; malformed saved data continues through existing validators. Round-trip save, worker/fallback, rollback and RNG snapshot tests remain required. Compare replay from identical cold starts; if exact continuation across save/rollback cannot be achieved with derived jobs, explicitly resolve that contract before merging B, not by silently changing saved semantics.

## 4. Architecture migration phases

### 4.0 Phased cutover matrix

| Phase | Depends on | Starting active architecture | Change | Active after | Tests / rollback |
| --- | --- | --- | --- | --- | --- |
| A | plan | current grid + A* | spatial bucket slots, static lifecycle audit/incremental update, metrics baseline | same grid and A*, cheaper proximity | brute force parity; revert independently |
| B | A | current per-search budgets | resumable existing A*, aggregate tick allowance, fair request progress | one budgeted route authority | long detour, mixed demand, worker/reset; no schema change |
| C | B | fine-grid bounded search | hierarchy, portal connectivity, dirty chunk maintenance, exact refinement | same route API, hierarchy within owner | legal crossings, road cost, invalidation; revert to B |
| D | C | bounded hierarchical routing | compatible shared destination fields | one route owner selecting appropriate strategy | group reuse, cost and legal step parity; revert to C |

Every implementation PR updates actual ownership rows, relevant navigation decision entry, concise CHANGELOG and this plan; bug reports/summary for confirmed defects, no speculative registrations. Each phase ships usable code and tests, no future-phase dead APIs.

### PR A — Spatial-index scaling and baseline
- CREATE proposed tests/spatialGrid.lifecycle.test.ts only if existing spatial tests cannot be extended; verify test inventory first.
- EDIT spatialGrid.ts, tickLayerRealtime.ts, pathfindingMetrics.ts as needed, and verified lifecycle mutation owners; registers/changelog/plan.
- Implement bucket-slot map with correct swap/pop, same-id replacement, clear and invariants; remove invalid coordinates and dead membership. Audit all static birth/death/clear/replacement/hydration paths before replacing reconciliation. If immutable snapshots replace objects, retain correct generation rebuild or reference refresh; do not index stale objects. Keep static reconciliation until proven complete, then cut over in the same relevant checkpoint. Leave spatial cell sizes alone.
- Verify randomized brute-force rect/radius parity, dense bucket removals, object identity, dead/non-finite updates, reset and static same-tick visibility. Measure scan counts and tick latency.

### PR B — Global deterministic navigation allowance
- CREATE routeSearch.ts only as the actual moved resumable kernel; proposed tests/navigation.tickBudget.test.ts for mixed-demand integration.
- EDIT pathfinding.ts, commuteReach.ts, gameTick.ts, pathfindingMetrics.ts, affected movement/reset consumers, registers/changelog/plan.
- Preserve current heap tie-breaking and legal edges. Allocate bounded private frontier per active job, deduplicate by generation/profile/directed endpoints/goal semantics, cap queue/bytes and clean canceled/dead/retargeted jobs. No global mutable frontier shared between simultaneous jobs. Route requests return existing pending semantics; no re-search from zero. Pending cannot be cached as unreachable or trigger assignment churn. Retain safe direct/cached motion; blocked walkers wait and resume rather than walk illegally. Reserve work fairly across urgent and ordinary requests, including commute callers. Read-only previews must not mutate live job state; separately bound their cost, including inspector work.
- Account for all fallback/road/blocked-goal searches, maintenance and metrics; no bypass via a synchronous API on the hot path. Existing direct non-tick tooling/test queries may retain bounded synchronous completion through the same kernel, never an in-tick bypass. Test queue saturation, stable ordering, cancellation, stale generation and long-detour progress. Validate worker/main parity, rollback and save behavior before review.

### PR C — Hierarchical navigation
- CREATE portalGraph.ts and proposed tests/navigation.portalGraph.test.ts.
- EDIT pathfinding.ts and existing grid revision/invalidation owners verified before coding, metrics, registers/changelog/plan.
- Preserve 10px fine raster. Use chunks of 16×16 or benchmark-selected 32×32 fine cells. Represent separate connected components inside chunks and all legal inter-chunk crossings, not a single node per chunk. Directed portal costs respect terrain, roads, slopes, bridge/wildlife profile and clearance. Macro A* proposes a corridor; same fine search refines. Exact pricing uses admissible bounds/full refinement when needed; no false unreachable from incomplete graph. Use existing grid revision identity; derive precise dirty footprint and neighboring border dependencies, invalidate cached affected routes/jobs, use full conservative generation reset when mutation coverage cannot be proven. No new whole-map scan each tick.
- Test disconnected areas in one chunk, river/bridge detours, gate/road changes, nonaligned footprint and chunk boundaries, exact cost parity, legal paths, bounded dirty work and long route tail latency. Activate via existing getNavigationQuote/steerWithPath only.

### PR D — Shared destination fields
- CREATE destinationField.ts and proposed tests/navigation.destinationField.test.ts.
- EDIT pathfinding.ts, metrics and only necessary actual group callers, registers/changelog/plan.
- Promote repeated stable compatible requests after measured demand threshold. Reverse Dijkstra over legal directed predecessors, shared immutable costs/successors; retain per-walker route/progress. Key by grid identity/revision, movement profile, exact compatible goal/approach set and cost policy. Use bounded chunks/fields, eviction and shared tick allowance; prevent blocked corner cutting and successor loops. Dynamic moving prey normally remains on ordinary route requests; no new herd, pack, school or warfare behavior. Eligible common destinations include rally points and workplaces/schools with compatible legal approaches. Final endpoint and individual collision are still validated.
- Test 100+ same-goal walkers, incompatible profiles/goals, cancellation/invalidation, weighted predecessor correctness, exact quote parity or refinement, deterministic tie-breaking, field eviction and memory cap. Measure saved work against B/C rather than assuming improvement.

## 5. Determinism, gameplay and performance proof

No new full-population scan, wall-clock scheduling decision or RNG call. Fixed seed and stable request order; benchmark equivalent conditions, map size, runtime, warmup and tick count. Existing profiler and pathfindingMetrics are preferred. Verify harness availability and CLI using current repository scripts before running. Proposed scenarios:

| Scenario | Before | After | Method / gate |
| --- | --- | --- | --- |
| 100 / 500 / 1,000 / 2,000 residents, ordinary daily travel | NOT RUN | NOT RUN | equivalent seeded tick workload; p50/p95/p99/max tick time, heap, completed routes, stationary/pending age |
| Dense 80px bucket, 1,000 entities | NOT RUN | NOT RUN | moves/removals + query correctness and allocations |
| Long river detour, many unrelated concurrent goals | NOT RUN | NOT RUN | bounded per-tick total work, eventual service, legal bridge crossing |
| 100+ common goals vs distinct goals | NOT RUN | NOT RUN | node expansions, sharing, cache/field memory and arrival |
| Terrain/building edit, load, worker/fallback, replay | NOT RUN | NOT RUN | legal paths, reset, deterministic outcomes, unchanged RNG |

Proposed acceptance: no aggregate cap overrun, no starvation under bounded admitted demand, no memory growth beyond declared limits, no material small-world regression, demonstrably lower large-world p95/p99 and maximum navigation slice time. Record actual measured thresholds after baseline; do not claim a percentage now. Profile other GameWorker bottlenecks independently so navigation is not falsely credited with fixing unrelated stalls.

## 6. Tests

| Contract | Test file | Assertions | Phase |
| --- | --- | --- | --- |
| Spatial membership/lifecycle | proposed tests/spatialGrid.lifecycle.test.ts or verified existing equivalent | brute-force queries, removal/replacement, static events | A |
| Aggregate work and fairness | proposed tests/navigation.tickBudget.test.ts | cap, pending progress, dedup, cancellation and reset | B |
| Current route semantics | existing tests/pathfinding.test.ts, pathfinding.segmentTraversal.test.ts, pathfinding.roadBudget.test.ts, navigation.sharedRoutes.test.ts | preserve existing expectations | B–D |
| Domain integration | existing tests/navigation.domainIntegration.test.ts, humanMovement.test.ts, humanHunting.ledger.test.ts | safe motion and eligibility | B–D |
| Hierarchy | proposed tests/navigation.portalGraph.test.ts; existing pathfinding.terrainRevision.test.ts | disconnected portals, exact legality and revision | C |
| Shared fields | proposed tests/navigation.destinationField.test.ts | compatible sharing and weighted legal successor | D |
| Worker/metrics/registry | existing tests/gameWorker.transport.test.ts, pathfindingMetrics.test.ts, simulation.decisionRegistry.test.ts | parity, metric lifecycle and ownership | A–D |

Verified package scripts: npm run test:types, npm run lint, npm run build, npm run audit:deps:cycles, npm run test:standard. Discover targeted test arguments with npm test -- help. Use existing seeded and browser harnesses after verifying exact paths/CLI. Do not weaken existing assertions. All runtime checks NOT RUN for this documentation-only PR.

## 7. Documentation and bug tracking

Update OWNERSHIP_OVERVIEW.md for every actual touched named function and src/game/simulation/decisionRegistry.ts navigation owner/cadence/callers/writes/tests (and other affected keys only when applicable). Keep actual writes accurate; pure calculations have no gameplay writes. CHANGELOG entries concise, no file paths. Update the existing roads/walls/navigation architecture at cutover; keep this plan synchronized without creating another competing design. Roadmap completion only after merged implementation. Read docs/bug_report/readme.md and search both report directories/summary before registering confirmed distinct bugs. Existing pending-walker report is linked above, not duplicated. Static invalid-coordinate/membership risks require caller verification and regression before claiming a live defect. Historical documents unchanged.

## 8. End-of-PR handover

Planning checkpoint: new document only, source reconnaissance completed to the extent described in §1; no production code, register, save format or changelog changes. No local runtime test execution. Review this plan, verify latest main and overlapping PRs, then implement A as the first code checkpoint. At each implementation checkpoint record commit, changed owners/functions, tests with actual status, measured performance, known blockers, remaining work and exact next phase. Do not mark the draft ready before gates are satisfied.

## 9. Final review gate

- [x] Feature contract, AS-IS, TO-BE, migration and phase order recorded.
- [ ] Exhaustive implementation-entry call-site/lifecycle/reset audit against current HEAD.
- [ ] A: proximity lifecycle and slot-map cutover verified.
- [ ] B: one deterministic bounded, resumable route authority verified.
- [ ] C: hierarchy legality, exact pricing and invalidation verified.
- [ ] D: shared destination reuse and memory limits verified.
- [ ] Both registers, changelog and applicable bug reports updated for actual implementation.
- [ ] Targeted tests, types/lint/build, worker/save/replay and seeded performance evidence recorded.
- [ ] No duplicate pipeline, new import cycle, stale cache or unapproved gameplay policy change.
- [ ] Final review and merge acceptance.

**Stop rule:** this is a plan, not implementation. Section 10 specifies the mandatory executable handoff and resolves ambiguous earlier proposals. Do not mark implemented or merge a runtime phase lacking real verification, ownership updates or complete cutover.


## 10. Codebot execution contract — mandatory before runtime implementation

**Review date: 2026-12-01.** The following closes specification gaps discovered in a second source review through GitHub. The current base reported by PR #267 was `427771660bc9130dd9ac1d03d7c5a4411d657f9d`. References are discovery anchors, not a substitute for checking the actual implementation checkout. This section resolves ambiguities in §§1–9 and takes precedence over proposed signatures or wording there. The plan is ready for staged execution, beginning with A0; it is not evidence that any runtime phase has passed.

### 10.1 A0 — concrete entry audit and baseline deliverable

On the latest base, read AGENTS.md, docs/command.md, OWNERSHIP_OVERVIEW.md, decisionRegistry and the three linked navigation documents. Check open PRs for conflicting changes: workforce donor/session-drain work, unified workplace duty/Market/productivity, and ownership-registry refactoring were visible during this review. Reconcile their actual merged changes and registers rather than overwriting them or relying on stale line numbers. Do not start implementation on an obsolete base. Preserve the existing four-layer order.

Use tracked-source search (including imports, aliases, indirect wrappers, commands, worker and tests) to produce a compact inventory in this plan: path + function, runtime context/cadence, exact vs movement-only vs preview, request identity, pending handling, lifecycle writer, invalidation dependency and tests. Search results below are verified leads, **not an exhaustive AST/call-graph audit**:

| Concern | Observed entrypoints / files on main | Required audit outcome |
| --- | --- | --- |
| Route search | pathfinding.ts: findPath, walkRoute, searchRoute, routeToBlockedGoal, findRouteCost, findRouteCostOutcome, getNavigationQuote, steerWithPath, explain/inspection helpers | Every runtime call accounted for, including endpoint recovery, road fallback and blocked-goal bands |
| Movement | simulation/humanMovement.ts: resumeHumanWalk, steerHumanToward, commuteHumanToBuilding; humanTick.ts; tickLayerSystems.ts | Humans, wildlife, special pursuit, commanded/group travel, off-screen resume, arrival and cancellation |
| Other route consumer | virtualPlayer.ts: buildRoadChain (findPath + getPathGrid, around line 1065) | Pending road corridor must defer construction decision, never masquerade as an empty definitive route; preserve placement authority |
| Leisure | humanLeisureBehavior.ts: getNavigationQuote and hasUnreachableWalkTarget | Unknown route must not be remembered as unreachable; retain existing leisure eligibility |
| Policy | commuteReach.ts: quoteCommute, quoteBuildingCommute, estimatedCommuteHours, isWithinAssignableCommute, routeCommuteCost; workforce.ts, housingPipeline.ts, education.ts, apprenticeships.ts, humanTick.ts | Preserve lower bounds, pair ordering, retry eligibility and existing decision cadence; no stale assignment writes |
| Read-only queries | getReadOnlyPathGrid in logisticsOverlayData.ts, spotlightFarewell.ts, commuteReach.ts, humanTick.ts; nearestWalkableWorldPoint, movement explanations | Classify by actual caller/context, not accessor name; no live queue/cache mutation by UI. Simulation callers cannot evade accounting by passing an override grid |
| Grid generation | setCurrentPathMap in humanTick.ts and saveLoad.ts; getPathGrid, getWildlifePathGrid, getReadOnlyPathGrid, pathGridCacheKey, buildingSignature, buildPathGrid | Trace all world, terrain, building completion, removal, move, rotate, road, bridge and gate mutation paths; prove invalidation before next use |
| Static index | tickLayerRealtime.ts: all four syncEntitySpatialGrid calls; simulation/simulationEntities.ts: pushNewEntity, markGrassDead, syncEntityGrids; dailyGrassEcology.ts, tickLayerSystems.ts, buildingPlacementActions.ts, worldEvents.ts, worldGen.ts, entityFactory.ts, groupEvents.ts, blueberryForaging.ts | Enumerate all insert, death, replacement, move/type change, clear and hydrate writers, including direct array writes and worker deltas |
| World boundaries | gameLoop.ts: adoptWorldSession, setSession, fallback and authoritative replacement; simWorker/gameWorker.ts: import/hydration, tick/command transaction; simWorker/simPrep.ts: applySimPrep; worldRuntimeCaches.ts: invalidate/hydrate/rebuildWorldRuntimeCaches; saveLoad.ts; simBuffers/simDelta.ts; GameWorkerHost.ts | Distinguish authoritative world replacement/rollback from display-only hydrate; include two worlds with identical IDs/seed and late worker replies |

Use scripts/perf-at-pop.ts, scripts/perf-population-colony.mts, scripts/perf-life-bottleneck.ts and scripts/perf-vs-pop.ts as verified harness candidates; inspect their actual CLI and workload first. Extend an existing harness if suitable rather than creating duplicate benchmarks. Baseline before changing behavior: commit, seed, map dimensions, population, actual route demand, number of ticks/warmup, runtime and machine, navigation work/time, pending age, tick p50/p95/p99/max, allocations/retained memory and arrival/assignment outcome. Run a small-world control plus 100/500/1,000/2,000 residents where feasible and a synthetic long-detour burst. Use equal workloads before/after, report at least three measured repetitions, and include cold and warm cache results separately. Do not choose a full-year run merely to satisfy duration; run enough ticks for repeated assignment pulses, completed routes and stable queues. If a harness cannot run or a population cannot be generated, report precisely and do not fabricate results.


#### 10.1.1 Measured ordinary-colony baseline — 2026-12-04

PR branch synchronized to main `d18b0c52e2a56458e87c6363aee9af9f5cc42f0a` by merge `b4b406e7e8fb47754bc0ef29bb3749e3670f3a09`; that merge retains only this plan relative to main. Owner supplied the original baseline and corrected repetitions 2/3 (earlier replacements discarded). Reports do not embed the checkout SHA or CPU model, so exact machine and checkout identity are not independently certified. Node v26.13.1, Windows x64, seed 12345, Large map (4096 × 3072 world pixels per current fixture source), full simulation, profiling on, 30 warmup + 864 measured ticks per population. Three separate process runs at 10:43:02, 10:49:31 and 10:50:33 UTC. Commands: `SIM_FULL_SIM=1 PERF_SEED=12345 PERF_POPS=50,100,500,1000,2000 PERF_TICKS=864 PERF_WARMUP=30 PERF_PROFILE=1 PERF_REPORT=<file> npx tsx scripts/perf-at-pop.ts` (set environment variables with PowerShell on Windows).

| Player humans | Median mean ms | Median p50 | Median p95 | Median p99 | Median max | p95 range | Max range | Profiled searches per run |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 50 | 2.058 | 1.666 | 4.279 | 6.218 | 17.217 | 4.192–4.909 | 15.554–17.825 | 65 |
| 100 | 2.296 | 1.815 | 4.566 | 7.347 | 10.662 | 4.297–5.014 | 10.265–22.540 | 104 |
| 500 | 5.584 | 4.761 | 10.268 | 19.124 | 35.649 | 9.701–10.730 | 32.052–36.817 | 483 |
| 1000 | 9.914 | 8.385 | 18.901 | 36.347 | 86.265 | 18.349–19.501 | 86.179–87.140 | 841 |
| 2000 | 21.089 | 16.914 | 44.813 | 76.607 | 236.425 | 41.881–47.178 | 218.755–245.359 | 1420 |

15 tier runs, 12,960 measured ticks; zero reported invariant errors, identical population and relationship summaries for each tier. Raw delta fingerprints differ in all three repetitions; `sampleDelta` hashes the complete serialized transport delta, so this alone does not establish a gameplay determinism defect or parity. At 2,000, explicit `pathfinding.findPath` profiling is 30.97–40.78 ms across 864 ticks, 0.17–0.23% of total measured tick time. It does not cover all navigation, and the fixture does not establish that long-route bursts dominate ordinary tick latency. The city workload retains its existing replenishment policy; no roundtrip performed. Cold/warm navigation counters, queue age, allocations, arrivals and assignment-specific outcomes were not recorded. No runtime changes in this checkpoint.

**Predeclared ordinary-colony guard:** compare medians of three matching runs; mean, p95 and p99 at 50/100 must not worsen by more than 20% (covers the observed p95 variation of approximately 17% peak-to-peak); use 20% as an ordinary workload non-regression guard at all tiers, not as evidence of improvement. At 2,000, p95 range is 41.88–47.18 ms (about 12% of the median); require at least 15% lower median p95 and p99 to claim a material ordinary-colony tail improvement. The navigation-specific workload has separate benefit/limit gates to declare after measuring its baseline and before changing runtime; no arbitrary node/byte allowance chosen yet.

**A0 follow-up harness:** extend existing `scripts/perf-at-pop.ts` with opt-in `PERF_NAVIGATION=1` to measure dense 1,000-entity bucket transfers, same-ID replacements and removals, plus 32 directed long-detour quote requests on one 300×300 fine grid. Three repetitions, low-cap cold, exact-cap cold, exact-cap warm, actual verdict and existing pathfinder counters; process memory snapshots are not exact navigation retained bytes. These are isolated owner-level benchmarks, not gameTick or arrival/assignment tests. They do not prove scheduler fairness or save parity. Run in PowerShell: `$env:PERF_NAVIGATION = '1'; $env:PERF_REPORT = 'tmp/navigation-stress-baseline.json'; npx tsx scripts/perf-at-pop.ts`. Unset PERF_NAVIGATION before ordinary runs. Harness execution completed by owner; see §10.1.2. No local checkout (Linux Git cannot resolve github.com). Additional tracked-source call/lifecycle audit, warm-pending continuation and real arrival stress remain required.


#### 10.1.2 Owner-level stress baseline — measured 2026-12-04

Owner report `navigation-stress-baseline.json` from the existing harness on Windows x64, Node v26.13.1. Three repetitions in one process (JIT effects remain). All 32 limited quotes pending, 384,000 expansions per run; all 32 high-cap quotes priced, 1,843,549 expansions per run (57,610.90625 per call). All complete and warm cost arrays identical across runs; warm requests use zero expansions. No real simulation ticks or arrivals measured. The metric's flush counts activity batches, not real ticks; cacheHitRate counts waypoint-cache activity, not shared quote reuse.

| Measurement | Run 1 | Run 2 | Run 3 |
| --- | ---: | ---: | ---: |
| Limited burst total ms | 325.158 | 314.086 | 324.136 |
| Complete burst total ms | 1634.606 | 1619.140 | 1733.496 |
| Warm burst total ms | 0.694 | 0.669 | 0.563 |
| Transfer median ms / 1,000 | 0.2785 | 0.2846 | 0.2845 |
| Replacement median ms / 1,000 | 0.5308 | 0.5249 | 0.5250 |
| Removal median ms / 1,000 | 0.2800 | 0.2787 | 0.2786 |

A subcheckpoint quantitative guard: use the same harness (1,000 operations per batch, 100 batches, three repetitions), compare medians of batch medians; require at least 20% improvement for dense transfer/removal/replacement to claim performance benefit. Ordinary colony guards in §10.1.1 remain binding. Dense P95 is JIT-sensitive; report without claiming improvement from warmup alone. Test invariants without inter-batch rebuilds. Exact quotes, costs and expansions must not change in A. The 2–5 ms navigation slice and <200 ms complete burst discussed with owner are provisional goals for B/C, not acceptance gates or elapsed-time scheduling rules. B–D require integrated workload, declared deterministic budget/memory limits, and full source audit before starting.

#### 10.1.3 A slot subcheckpoint — draft implementation

Canonical `EntitySpatialGrid` owns the derived cell/slot maps; `insert` handles same-ID replacement and invalid/dead removal; `removeFromBucket` preserves previous swap/pop order and repairs the displaced ID slot. All existing direct callers retain their APIs. `validateInvariant` now checks identity, expected finite membership, correct cell and reverse maps. Rectangle/radius queries reject invalid positions even before synchronization. Realtime still calls `syncEntitySpatialGrid` for mobile/social/grass/tree; `simulationEntities.pushNewEntity` and `syncEntityGrids` retain insertion hooks. `worldRuntimeCaches` strips all four grids on runtime invalidation. Static lifecycle writers, render/worker replacement, full navigation consumer audit, and continuation still require checkout-wide verification; no reconciliation removed. No save schema or gameplay policy change. Added focused lifecycle tests for all four filters, dense swaps/replacements, and brute-force query parity. This is a draft isolated A subcheckpoint, not approval of A0 or A; actual performance, runtime regression, ownership/source/dependency gates NOT RUN. No dependent phase started.


#### 10.1.4 Static lifecycle audit and CI follow-up (2026-12-04)

| Source path / owner | Observed lifecycle and boundary |
| --- | --- |
| simulation/simulationEntities.ts: pushNewEntity, markGrassDead, syncEntityGrids | Context birth hook syncs grass/mobile/tree; grass retirement now removes its bucket and ID at the same owner call. |
| dailyGrassEcology.ts: tickGrassDaily; tickLayerSystems.ts: tickWildlife | Age expiry and grazing are the indexed default-branch markGrassDead call sites found by code search; both previously called the alive-only sync afterwards. Stable grass energy/age updates do not change positions. |
| dailyWorldEvents.ts, groupEvents.ts, worldGen.ts | Context spawns and replenishment use pushNewEntity callbacks; initialization and no-context paths also write the entity collection. |
| buildingPlacementActions.ts: clearTreesUnderFootprint | Placement and strip placement clone the world, then mark footprint trees dead. Cloned indexes lack class methods; the existing sync detects and rebuilds them. |
| worldEvents.ts: killEntityInDisaster | Generic disaster retirement uses unindexLivingEntity; affected static membership must be accounted for before dropping reconciliation. |
| blueberryForaging.ts, worldGen.ts | Generation places trees and blueberry bushes; regrowth changes yield, not position. Ordinary trees are stationary scenery and leisure destinations. Owner confirmed preserving leisure and blueberry behavior. |
| simWorker/simPrep.ts, simBuffers/simDelta.ts, worldRuntimeCaches.ts, saveLoad.ts | Entity arrays can be replaced; runtime grid invalidation and rehydration remain essential. |
| simBuffers/renderSoAEntities.ts, renderSnapshot.ts | Separate presentation grid reconciles refreshed grass shims per render tick; do not remove its reconciliation as a simulation optimization. |

CI on 5341f16: source checks and call-graph owner check passed (3,356/3,356 recorded owners); function overlap gate rejected one rectangle/radius pair at similarity 0.821. Added exact fingerprint review and a geometry/early-stop regression: distinct rectangular viewport and circular distance/early-stop contracts, not duplicate decisions. No generic exception. Both Knip jobs and calendar scheduler passed; build stopped at step 3 of 10. New CI verification pending. Static reconcile remains active until remaining lifecycle and replacement proof; no Phase B started.


#### 10.1.5 A stationary reconciliation cutover — conservative current-roster proof

The previous A commit 0694abc passed its CI build (10 steps, 238 files / 2,281 tests including the seven spatial lifecycle and four daily spawn tests), three benchmark comparisons, both Knip checks, calendar and render-worker stress. Producer-parity job skipped by its CI condition.

The current tick already walks its authoritative alive roster for calendar age sync. Fold stationary verification into that walk: check the exact grass/tree bucket reference sequence and count, refresh the existing type and ID lookup caches on disagreement, and use EntitySpatialGrid.hasCurrentMember plus memberCount to prove that each stationary grid already holds the correct current object and cell. Only a proven current membership skips reconcile; a layout mismatch rebuilds as before, and missing/invalid members, replacements or stale IDs use the existing reconcile. No separate per-tick static scan, no new generation map, periodic reconcile, or alternate spatial owner. Render SoA uses the unchanged default sync, as do calls without a proof. This is intentionally a conservative cutover, not an assertion that all stationary validation work is O(1): the existing live pass now performs constant-time membership checks per stationary entity and counts them. A future event-only fast path requires full writer proof and measured benefit. New tests cover stable real ticks, same-count replacement, moved objects, exact current reference and invalid coordinates. No new persistent state or gameplay decision. Run post-change stress, colony and parity gates before accepting A; B–D remain unimplemented pending these gates.


#### 10.1.6 Automated A0 integration evidence

The existing two-day population CI comparisons now enable `PERF_NAVIGATION_METRICS=1` on base and head. The existing colony observer samples actual movement immediately after gameTick (outside timed tick wall duration); its detached movement-only snapshot supplies observed assigned settlers, first shift arrivals, travel/idle ticks and partial/full calendar windows. The pathfinder session is enabled only during the measured gameTick, excludes warmup and bot commands, and records actual per-tick search/expanded-node/exhaustion distributions and cumulative counters. Process memory snapshots include unrelated allocations; pending age is explicitly null because the old restart architecture has no durable job ledger. CPU timing includes observer/audit overhead; compare like-for-like. These are observational schedule-arrival metrics, not proof of every individual duty's deadline.

Small two-day CI additionally runs the exact same head `perf-at-pop.ts` stress harness on base and head and uploads both reports with existing benchmark artifacts. No additional CI workflow or parallel simulation engine. This supplies automatically collected real colony navigation demand/arrival data and paired owner stress timings; it does not yet cover an integrated long-detour arrival fixture, bounded ledger, or warm-pending continuation. Latest CI and evidence not yet verified.


#### 10.1.7 A CI results and B pending-contract subcheckpoint

099a06d passed all ten build steps (2,285 affected tests / 239 files), Knip, render-worker stress, calendar scheduler, housing-90-day and all three existing population comparisons (producer-parity skipped by condition). 250/750/1,800 real colony outcomes identical to base: 436/1,238/4,320 credited days, 222/624/1,441 career workers, zero invariant errors. Mean tick times (base→head ms): 47.827→47.898; 127.073→127.645; 165.367→165.117. P95: 261.157→261.210; 497.301→495.148; 634.402→636.457. Small CI stress median of batch P95s improved from 1.6434→0.2725 ms transfers, 3.2870→0.1150 ms replacements, 0.3447→0.1585 ms removals; three exact bursts remained 32 priced, 1.6 s median. These are batch-P95 comparisons, not the predeclared median-of-medians gate. Raw artifacts are uploaded, but binary artifact retrieval is unavailable through the current connector. No claim of large-world ordinary tick improvement. A's previous functional checkpoint is green; event-only static lifecycle and owner-machine comparison remain incomplete.

B implementation begins with the explicit pending movement verdict, preserving the existing command/facade for stopped unresolved legs and retaining safe direct movement. Current direct steering callers in humanTick and tickLayerSystems branch on direct vs other outcomes; leisure uses definitive-only hasUnreachableWalkTarget, inspector already distinguishes pending. The zero-node shared quote now observes existing entries without recency changes, allocations or same-tile publication. Existing restart limits remain until the scheduler cutover. No aggregate budget or continuation claim yet.


#### 10.1.8 B retained A* frontier subcheckpoint

`RouteSearchFrontier` now owns the existing search heap, workspace, target predicate, heuristic, held node and cumulative work counters. The existing `searchRoute` still resolves endpoints, lends its reusable synchronous workspace and heap, advances the same kernel to the legacy node cap, reconstructs the existing geometry and records legacy metrics. A retained instance owns its workspace/heap. No second edge loop or search authority. The held non-goal at a cumulative expansion cap is preserved across advances; stale heap pops consume the same slice allowance. A slice of P pop/held-node operations probes at most 8P neighbors; successful relaxations, actual pops and expansions are observable. The exact same road/elevation/diagonal legality and tie comparator remain. Reconstruction, allocation, heap growth, endpoint work and topology are not yet sliceable/accounted; this is a frontier subcheckpoint, not the aggregate ledger. No retained frontier is yet scheduled by the simulation. Initial CI on 24fb8e7 passed ownership/overlap and Knip but failed TypeScript erasableSyntaxOnly on constructor parameter properties; corrected to explicit fields without changing the algorithm. 9170131 passed the type/overlap gates, benchmark comparisons and all but three affected tests: two legacy retry tests asserted blocked instead of the newly explicit pending, and the zero-budget same-tile arithmetic wrapper had regressed. The retry tests now require pending plus zero velocity and still require eventual legal path; the wrapper returns exact zero for a valid identical endpoint without cache publication. New CI pending. Tests compare tiny-slice routes and costs with the exact synchronous owner, interleave independent frontiers, and require definitive disconnection only after exhaustion. CI pending.


#### 10.1.9 B experimental world-scoped exact-route scheduler

Problem: independent exact quotes multiply search work and restart capped paths. Existing owner: pathfinding owns one frontier, directed exact quote cache and walker steering; commuteReach owns facade/assignment policy only. The experimental `SLICED_NAVIGATION=1` / `VITE_SLICED_NAVIGATION=1` mode selects the retained exact open-endpoint queue instead of synchronous searches for those live-grid calls. One weak world association, one active tick context (closed in finally), one fixed service point after demand, and no movement fallback for a scheduled exact pending route. A separate read-only grid retains the synchronous owner. Cached exact results use the same publication/eviction helper. Two lanes share a deterministic 1,024-pop-ticket tick allowance (64-ticket quanta; 16 quanta maximum), each active frontier receives alternating service when both lanes have demand; unused service goes to the other lane. Tickets count stale pops and up to eight neighbor probes/relaxations per ticket; counters expose actual work. The previous owner burst expanded about 1,843,549 nodes in 1.6 s, so 1,024 tickets is a deliberately conservative provisional frontier limit, not a 2–5 ms full navigation guarantee. Two admissions/active workspaces per tick, 128 queued/active jobs, 512 subscriptions, one million cells per admitted frontier, fixed 65,536-entry heap; typed-array reservation is at most 2 × (16 × 1,000,000 + 20 × 65,536) bytes (approximately 33 MiB), excluding result objects/grid and queue overhead. No workspace allocated for queued jobs. A capped job stays pending until demand expires or geometry changes; no false definitive disconnection. A movement subscriber coalesces retargets by entity ID; policy uses the directed request identity, TTL 576 ticks. Queue saturation reports pending; fairness beyond declared capacity is not claimed. The world context also owns its waypoint cursors; retarget to a completed cached route, arrival, invalid target or stuck-walker invalidation cancels the old movement subscription without touching other waiters.

This is NOT the full B cutover: road commands, raster construction, optional LOS, reconstruction, publication and allocations are not yet fully metered, exact continuation across warm-pending save/worker transfer is not implemented, and policy subscriber lifecycle/command cancellations and fair overload re-admission need completion. The experiment is disabled by default; no save fields changed. Reset on applySimPrep, and cancel old generation on setCurrentPathMap change. New tests exercise real-grid exact demand dedup, lane service, zero-work observation, independent world identity, reset and capacity. CI pending. No claim of B acceptance or C/D activation.


#### 10.1.10 B blocked endpoint and stand-band continuation

The existing nearest-walkable recovery now uses one resumable ring cursor, consumed synchronously by the legacy wrapper or in ticket slices by the retained walker job. The stand-band target mask is replaced by a sparse Set of tile IDs derived from the same existing nearest-band rule. Experimental steering requests for blocked starts/goals are queued under separate walker endpoint semantics (not mistaken for exact open-endpoint quotes); each admitted job keeps its nearest-start cursor, current band, frontier and cumulative previous-band expansions, reusing its workspace between definitive band exhaustions. A capped search never advances to the farther band. The existing snapped-start escape and one-tile outcome is shared with the synchronous wrapper. Queue reports include endpoint steps and stand-band count; four-ring collection, allocation, reconstruction, publication and topology still need precise ledger coverage. Tests use an actual blocked destination across a long river detour and assert pending at zero velocity then eventual path. CI pending.


#### 10.1.11 B reconstruction and immutable publication on the same queue

The retained frontier now slices parent-link collection and reversal; the existing synchronous finish consumes the same reconstruction owner. Scheduled jobs spend their same 1,024 tick tickets on search, endpoint scans, reconstruction, point freeze, array-freeze credit and cache eviction/publication, rather than performing all completion work on the goal pop. The hard 4,096-tile scheduled result cap remains pending if exceeded, not unreachable. Array freeze is atomic but credited by slot count and bounded by that cap; no extra map/copy of the reconstructed path. No partially reconstructed/frozen path is published. The quote eviction owner is shared by synchronous and scheduled publication, with bounded operations for the latter. Reports now call the allowance chargedTickets, alongside actual pops, neighbor/relax work, endpoint, reconstruction and publication counts. A search ticket covers a pop or held expansion and up to eight neighbor/relax operations; one fixed-capacity heap has at most 16 levels. This is still a conservative frontier/endpoint/result ticket model, not the complete world ledger: raster rebuild, optional LOS/waypoint conversion, stand-band collection, active-workspace allocation and admission bookkeeping still need measured accounting. The 68355d8 checkpoint passed build, Knip, render-worker, housing and all three CI benchmark comparisons. Later blocked-endpoint and completion changes require their own CI. 


The existing population harness also records optional per-tick retained-queue reports when navigation metrics and the experimental scheduler are enabled: ticket percentiles/max, queue/active peaks, stage work, admission/completion/backpressure and observed maximum pending-age distribution. Missing scheduler exports on copied baseline revisions are handled without substituting a zero-valued report. The duplicate publication counter getter was removed: publication advancement now returns consumed tickets directly, leaving its caller responsible for the report. CI verification of this checkpoint remains pending.
#### 10.1.12 B — budgeted blocked-destination stand selection (2026-12-05)

The previous scan assembled all four rings and sorted the bands in one quantum. The pathfinding owner now visits the clipped 9 × 9 neighborhood once and groups eligible tile indices by their rounded distance from the walker. The synchronous walker drains the same iterator. The experimental queue retains it and charges one endpoint step for each candidate, distance bucket and final completion check. A quantum permits at most 64 advances. A* still tries the nearest reachable band first.

- `tests/navigation.sharedRoutes.test.ts` checks endpoint work together with pops, reconstruction and publication against the ticket cap while the walker waits for a detour. A one-row corner fixture verifies the complete route and cost against an exact quote to the expected stand.
- A checkout comparison against 69feb3a produced identical ordered target-band memberships in 4,164 cases across four grid shapes, four obstacle densities, map borders and three walker positions.
- Previous and updated branches ran the same 250-resident colony with sliced navigation enabled (seed 12345, 12 warmup ticks, 576 measured ticks). Both ended with 252 residents, 226 buildings, 425 credited workdays and zero invariant errors. Per-tick queue reports and observed arrivals matched. Both reached 1,024 tickets and 128 jobs, with 599 completions and 81,426 backpressure responses. This colony recorded zero endpoint steps. The detour and corner fixtures exercise the changed path. Concurrent test workloads preclude a timing comparison.
- B remains experimental. Fair overload re-admission, the rest of the navigation ledger, command migration and warm-pending continuation are still open. C and D depend on B acceptance.

#### 10.1.13 B — bounded re-admission under saturation (2026-12-05)

At 27cb2b4 a saturated caller could only race later callers on its next decision. The existing world queue now retains up to 64 excess subscriber requests per lane. The 128-job, 512-attached-subscriber and two-frontier limits still apply. Reservations contain endpoints and subscriber identity and allocate no frontier. Each lane admits in original request order. The service point alternates lanes and lends unused service to the other lane. Examining a nonempty head costs one ticket, including a blocked head, with a maximum of 64 such checks in the existing 1,024-ticket allowance. A caller can join an existing job without consuming a job slot while the final subscriber slot is reserved for ordered admission.

Renewal retains the original position. Retargeting replaces the reservation. The service point checks expiry, death and completed cache evidence before attaching a waiter. Geometry changes and world reset clear pending reservations. Requests beyond a full lane return pending and increment `waitingOverflow`. Eventual admission requires capacity to become available. Report counts are calls, so one caller may contribute many times. The existing `backpressure` count includes remembered waiters and renewals.

The mixed-demand regression fills the policy lane, renews and retargets waiting walkers, introduces fresh movement every tick and verifies completion in FIFO order. Other fixtures exercise subscriber saturation, completed-route deduplication, read-only observations, cancellation and reset. The explicit-policy retarget regression reproduces one wasted admission on 27cb2b4 and zero after the fix.

Matched two-day colony simulations used seed 12345, 12 warmup ticks, 576 measured ticks and sliced navigation. The arrival column covers the single complete calendar day. The harness also records two partial-day windows.

| Residents | Version | Completed routes | Full-day shift arrivals | Credited workdays | Backpressure calls | Waiting-list overflow |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 250 | 27cb2b4 | 599 | 77 | 425 | 81,426 | n/a |
| 250 | Separate waiting lists | 531 | 95 | 425 | 86,141 | 55,564 |
| 750 | 27cb2b4 | 654 | 191 | 1,240 | 226,153 | n/a |
| 750 | Separate waiting lists | 559 | 187 | 1,240 | 236,837 | 201,828 |

All four runs recorded zero invariant errors, a maximum of 1,024 tickets per tick and maximum pending age of 190 ticks. The updated runs charged 1,749 and 1,898 admission checks respectively. Peak waiting-list occupancy reached 128. A single shared waiting list in the initial 250-resident trial recorded 76 complete-day shift arrivals and let policy exhaust the waiting space. Separate lists provide each class a reservation under this load. Throughput and larger-colony arrivals remain open performance gates. Timing was measured under concurrent local workloads and cannot establish a speedup. The complete navigation ledger, policy caller lifetime, command migration and warm-pending continuation remain open before default activation or C/D.

#### 10.1.14 B — direct selection of runnable jobs

Previously each lane selection could visit every job, including another lane's jobs and requests parked at a complexity cap. The queue now indexes each runnable job once under its existing lane. Admission takes the oldest entry directly. Cancellation removes its entry, selection transfers it to the active slot, and a geometry change clears both indexes. The index holds at most 128 references to the existing jobs. It has no separate budget, request identity or route state.

Compared with 4f1bb47, the 250- and 750-resident runs each produced 576 identical per-tick scheduler reports, identical observed arrival windows and credited workdays, and zero reported invariant errors. The change removes the full-job scan from lane selection. Expiry and age reporting still visit bounded collections during tick service.

### 10.2 A — slot-map and static lifecycle cutover

One membership invariant: each eligible ID appears exactly once in its correct bucket and its reverse slot points at that exact current object. Swap/pop updates the moved ID's slot, and replacement with the same ID replaces the reference even within the same cell. A dead, invalid-coordinate, removed or newly ineligible entity must not remain a query result. Clear/rebuild resets both maps. Check all four grid types, including tree and human-social membership, not merely the existing grass/mobile invariant assertion.

The existing pushNewEntity sync is an insertion hook, not full lifecycle coverage: markGrassDead sets alive=false and deletes the entity from the ID map without explicitly removing its grid membership. Find all equivalent removal/clear paths and route them through the current owner. Preserve phase ordering and same-tick visibility for births/deaths; check static object replacement after rollback, worker transport and load. A static grid may skip reconciliation only once all writers are verified and tested, with a conservative rebuild on world/layout/replacement boundaries. If coverage cannot be proved, retain reconciliation and report that the static portion of A remains incomplete; the slot-map subcheckpoint can still be tested independently. Do not add a periodic hidden second reconciliation as a substitute for correct lifecycle ownership.

### 10.3 B — scheduler and API contract

- One authoritative navigation context per active simulation world/epoch, with separate read-only contexts. Do not use a process-global frontier or an entity ID alone as world identity. Establish the budget at gameTick after the initial paused/destroyed guard and before any possible navigation work; close it in finally on success, exceptions and the second destroyed-settlement early return (currently around line 145). Do not alter clock or layer ordering. Refresh/validate the current topology before advancing jobs. Use one fixed service point after existing demand collection and before metrics flush, with results visible on the next consumer invocation. If existing command transactions need synchronous routes, classify and migrate them explicitly: bounded same-kernel query or pending command continuation through the existing owner, never an unmetered in-tick bypass. A paused tick does not replenish or advance simulation jobs.
- In-tick calls should reuse finished results, register live demand or observe pending; any synchronous slice must debit the same ledger. A zero-node quote is a cache-only observation: no enqueue, no progression, no hidden fallback, no queue priority change. The existing maxNodes arguments must not multiply the tick allowance. Outside-tick tooling/preview may run the same kernel synchronously with a separate bounded context; this is not a second algorithm.
- Define a single deterministic work-unit model before B code. Count every heap pop including stale entries, push/relax work and neighbor check, endpoint scan, target-band iteration, reconstruction, smoothing/waypoint conversion, result publication/eviction and topology/field maintenance. Long loops must be sliceable; large allocations/clears and copying/freezing cannot be waved away as zero work. Bound admission and cache bookkeeping too. Record actual units per tick by category; assert total <= configured cap even on early returns and failed searches. Physical step collision remains mandatory and cannot be skipped when search allowance runs out; distinguish mandatory movement validation from discretionary route work in metrics. Long optional line-of-sight probes must be bounded or deferred, not bypassed. Calibrate operation weights and hard memory/queue/work caps from A0, commit constants and rationale before enabling the scheduler, and test deliberately tiny limits.
- Retain the current heap comparator/tie behavior and edge policy. Store a resumable state machine for endpoint resolution, blocked-goal stand bands, search frontier, reconstruction and result publication. Advance to a farther stand band only after definitive exhaustion of the nearer band, never on a slice cap. Preserve nearest-walkable start escape and exact-arrival semantics. Existing road-heuristic fallback is movement-only and can never populate an exact-cost cache; do not run two independent searches simultaneously for the same canonical request. Prefer one exact resumable search; if profiling warrants retaining the faster movement strategy, select one strategy explicitly and document its cost-quality contract and migration.
- Canonical request key includes world/epoch, immutable topology identity, profile, directed start and goal or normalized approach set, endpoint/stand-band semantics and exactness/cost policy. Use immutable completed geometry; separate per-walker progress and per-requester subscriptions. Multiple waiters on one key do not create multiple frontiers. Retarget, death, assignment change, map change, cancellation or expiry removes the relevant subscription, not another live subscriber's job. A moving start may adopt a completed route only through existing validated geometry; otherwise request current start. Coalesce obsolete requests from moving callers. Track unobserved policy demand by stable domain/request identity and a deterministic lifetime covering its actual decision cadence, not frame time. Never expire a continuously renewed admitted request merely because it is old.
- Stable FIFO admission and bounded round-robin service with reserved positive shares for movement and policy, work-conserving redistribution when one class is empty, deterministic tie by insertion sequence/key. Cap number of queued/active jobs, subscribers and total frontier/cache bytes across all profiles/generations; do not allocate full-map score/parent/stamp arrays per queued request. Allocate only admitted jobs, using bounded reusable/sparse/chunked storage as appropriate. Do not silently evict an active job and restart it forever. At saturation report backpressure as pending (not unreachable); give rejected live demands fair re-admission using bounded deterministic bookkeeping. Test overload, saturation recovery, mixed priorities, dedup and continuous high-priority arrivals. The fairness guarantee is for stable demand that fits declared capacity and unchanged topology; report overload separately. A job exceeding a hard complexity/memory cap remains explicitly unresolved, with a bounded retry/admission policy and observable diagnostic, never a false no-route. Do not claim eventual completion for workloads beyond the cap.
- Expose pending distinctly to runtime consumers. Currently steerWithPath returns arrived/path/direct/blocked, and commuteHumanToBuilding clears the saved walk target on blocked even if its quote was pending (around lines 523–538). Add a typed pending outcome to the existing owner and migrate all exhaustive branches, including resumeHumanWalk, steerHumanToward, wildlife/system callers, leisure and inspector. A pending blocked leg has zero unsafe velocity and retains its live target/subscription; a safe direct leg may continue while optional road optimization is pending. Definitive blocked/unreachable follows existing behavior. Do not introduce a new target writer. The existing findPath array-or-null API used by buildRoadChain must likewise get an explicit pending-aware runtime call contract; tests/tooling may preserve bounded synchronous compatibility through the same kernel. Preserve public signatures where possible, but update all callers atomically if a signature change is required.
- Remove old restart machinery at cutover: pathCache retryAfter/nextSearchBudget escalation; commuteReach pendingNodeBudgets, terminalRouteBudgets, per-pass search/node allowance and attempted-route mechanisms wherever superseded. Preserve beginCommuteRoutePass/wereCommuteRouteChecksDeferred only for actual domain pass semantics, not another work budget. Audit routeCostCache against sharedRouteCaches: do not maintain a second authoritative cache of the same tile cost; exact shared result is the route authority. Domain-derived doorstep cost/hours may remain owned by commuteReach. Preserve quoteBuildingCommute's cheapestPendingBound guard and exact world-coordinate endpoint corrections. A pending cheaper candidate cannot become a definitive higher-cost selection by dropping its subscription; existing domain rules still decide assignment.
- Separate terminal unreachable (complete legal graph exhausted), invalid input, pending due to budget/admission/maintenance and exact priced result. Never write pending as Infinity or a permanent negative cache entry. Tests must exercise real workforce/housing/school/apprenticeship retry owners across pulses, not just mocks of pathfinding. No unapproved change to job eligibility, deadlines, attendance or movement cadence.

### 10.4 Grid rebuild, invalidation and transaction semantics

The current getPathGrid hashes building lists, buildPathGrid iterates all cells and footprints, getWildlifePathGrid copies/scans the grid, and blocked-goal routing allocates a full-size target mask. These are independent sources of work even with a bounded heap. B must inventory and account for them; do not claim a bounded complete navigation slice while any mandatory rebuild is still unbounded. Reuse one grid construction authority. Separate immediate safety invalidation from discretionary rebuild: invalidate old geometry before use after a mutation; pending jobs cannot publish against an old revision. If a replacement raster is not ready, defer route decisions and block movement whose current legality cannot be established; do not fall through to the existing no-grid direct-motion behavior. Existing valid step checks must still use authoritative current geometry. Establish a bounded topology-generation strategy in B if needed for the budget claim, with C adding only hierarchical dirty repair. A staged build must not publish half-built geometry or mix building revisions. Maintain a dependency halo derived from actual edge/clearance geometry, including diagonal cross-chunk neighbors. Terrain/road cost changes invalidate exact prices even if passability stays identical; conservative generation reset is correct until precise dependency coverage is proved.

A cached quote is safe only for its immutable revision. Current pathGridCacheKey relies on map identity, terrain revision and building signatures; a signature hash alone is not a collision-proof mutation contract. Reuse existing revision owners or extend their actual mutation events; no per-agent whole-building signature scan. Include wildlife profile restrictions in the identity and invalidate their derived grids too. Account for retained old generations, and release canceled jobs/caches without unbounded disposal work.

World/session replacement, load, rollback, worker import/fallback and read-only replica hydration are different boundaries. Hook authoritative reset into existing lifecycle owners, not indiscriminately into every hydrateWorldRuntimeCaches call (display cloning also calls it). applySimPrep currently rebuilds world runtime caches; navigation state, queue sequence, completed results, walker targets/access caches and commute pass data must not leak from an aborted transaction. Inspect setCurrentPathMap, resetPathGridCaches and all weak-map caches. Preserve world identity, RNG and existing saves. For deterministic execution require equivalent worker/fallback results from the same authoritative start, same demand/order and same navigation state. Run a warm-pending handoff, mid-search save/load, rollback after partial advancement, paused/resumed tick and same-seed world replacement. With derived jobs only, a cold restart can alter *when* gameplay receives a quote. Do not assert exact continuation simply because RNG matches. If existing contracts require uninterrupted-equivalent state and tests show derived reset changes outcomes, B is blocked until an explicit reviewed solution preserves continuation (including handoff/rollback state as needed); no silent save-schema change, no extra simulation pipeline, and no weakening parity tests. Record which continuation contract is actually verified.

### 10.5 C — hierarchical algorithm acceptance

Use the existing fine-grid directed edge predicate/cost, extracted once if required. Each legal crossing (including diagonal crossings) must remain representable; disconnected or directionally asymmetric regions of a chunk cannot be collapsed into one bidirectionally connected node. Portal-to-portal reachability and directed costs must derive from legal intra-chunk paths, not Euclidean guesses. Chunk graph construction, local portal searches and invalidation/repair are jobs on the same ledger, not hidden precomputations. Partial graph is unknown. A candidate corridor is only an upper-bound route; exact quote requires a proven optimal bound covering all possible cheaper routes outside it, or completion of unrestricted exact fine-grid search using the same kernel. Never certify unreachable from a restricted or incomplete corridor. Preserve exact cost within the existing numeric tolerance, not necessarily identical equal-cost geometry unless required by replay/steering. Test against the B exact reference on small exhaustive seeded maps with asymmetric slopes, road discounts, disconnected components, diagonal borders, bridge/gate edits and blocked-goal stand bands. Compare long-distance latency and total work including graph construction; do not enable C by default if it adds net work without a demonstrated benefit. No second active grid, edge predicate or path authority.

### 10.6 D — field sharing, promotion and retirement

Count distinct live compatible subscribers, not repeated calls from one walker. A field key includes actual normalized legal goal set, world/epoch, profile and exact cost policy; walker-relative stand-band goals and changing targets do not share unless proven equivalent. Reverse Dijkstra relaxes a legal predecessor using the *forward* predecessor-to-successor cost (destination road discount and signed slope). Store only settled distances and legal successors as consumable. Unsettled/outside-window cells are pending or use the existing selected route strategy, never unreachable; a finite field window alone cannot prove disconnectedness. Strictly decreasing positive cost toward a goal prevents loops; deterministic tie-break is required. No shared mutable cursor, velocity or target, no change to physical integration. For exact queries require a settled cost for the actual start and compatible goal, plus existing endpoint corrections; otherwise use the exact B/C owner. Select field promotion/eviction thresholds and byte cap from measured repeated-goal workload; deterministic stable demand and eviction, no wall-clock LRU. Do not build a competing field and full route for the same admitted request at once merely to collect metrics. On mutation cancel stale fields before use; under memory pressure continue through existing route authority. Test cold/warm fields, moving starts, goals with differing access sets, asymmetric costs, invalidation, bounded memory and actual 100+ arrivals (not just cache hits).

### 10.7 Checkpoint and release criteria

Record baseline and proposed quantitative limits before each runtime checkpoint, then run the same workloads afterward. Hard gates: zero ledger overruns; zero false definitive failures from exhaustion; zero illegal steps attributable to navigation; zero stale-world/revision publication; bounded retained bytes/queue; every continuously admitted feasible stable request serviced under mixed demand; existing route and assignment semantics preserved. Use measured p95/p99 and max tick/slice time, throughput, route-age distribution, arrived count, policy retry/assignment outcomes and memory against A0 and the previous phase. Do not improve latency by leaving more entities permanently stationary. Declare a numerical small-world regression tolerance and large-world improvement target from baseline variability before the optimization; document any failure, do not move the goalposts afterward. Treat a C/D optimization that fails its measured benefit gate as not accepted, rather than forcing it into the active pipeline.

Use existing tests/workerMainThread.parity.test.ts, workerHandoff.state.test.ts, workerBoundary.closure.test.ts, simPrep.rollbackClosure.test.ts, workforce.deferredCommuteRetry.test.ts, workforce.persistentCommute.test.ts, virtualPlayer.test.ts and saveLoad.commuteGrid.test.ts in addition to §6, extending suitable owners rather than duplicating tests. Run targeted regressions, npm run test:standard, npm run test:types, npm run lint, npm run build, npm run audit:knip, npm run dup and npm run audit:deps:cycles (all scripts observed in package.json); inspect current CI requirements and run additional ownership/semantic-overlap gates as prescribed. Register every changed named function including local helpers and harnesses; update decisionRegistry only for actual simulation contract changes. Runtime implementation is not approved by this planning review. Keep PR draft; perform A0 -> A -> B -> C -> D with independent reviewable commits and update the status table below with actual evidence. Never start a dependent phase while a correctness blocker remains. No tests were executed in this documentation review; no performance thresholds are claimed measured.

| Checkpoint | Status | Required evidence before advancing |
| --- | --- | --- |
| A0 | PARTIAL — ordinary and owner-level stress baseline measured | full inventory, integrated demand/arrival baseline, remaining declared limits |
| A | DRAFT — slot checkpoint CI passed; stationary full reconciliation skipped only on exact current-roster proof | new integration regression execution, post-change timings, remaining full writer audit and parity; A0 remains partial |
| B | IN PROGRESS — pending steering, retained frontier and opt-in exact-route scheduler coded | full aggregate accounting, command migration, subscription lifecycle, reset/worker/save continuation and measured limits |
| C | NOT STARTED | exact reference comparison, invalidation and measured net benefit |
| D | NOT STARTED | shared field correctness, bounded memory, completed arrivals and net benefit |
| Final | NOT STARTED | full CI, registers, changelog, no obsolete active path, final review |

**Handoff instruction:** implement the plan, not just another planning document. Begin with A0 on the current implementation base; record its concrete output in this file. Resolve verified findings in their owning modules and proceed in dependency order. A0 is a mandatory source/measurement task for a codebot with a checkout, not a reason to postpone all work. If a product-level tradeoff is unavoidable (for example changing save continuation semantics), stop only the affected phase and report the exact decision needed, while retaining completed verified earlier checkpoints.
