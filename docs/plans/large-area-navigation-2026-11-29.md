# Wilderfolk — Large-area navigation and spatial-index scaling

**Document type:** feature architecture and phased execution plan, based on [CODEBOT_FEATURE_TEMPLATE.md](CODEBOT_FEATURE_TEMPLATE.md)  
**Status:** PROPOSED — planning only; no runtime changes or acceptance evidence yet.  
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

**Stop rule:** this is a plan, not implementation. Do not mark implemented or merge a runtime phase lacking real verification, ownership updates or complete cutover.
