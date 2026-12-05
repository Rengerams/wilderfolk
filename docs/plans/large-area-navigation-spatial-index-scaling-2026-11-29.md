# Wilderfolk — Large-area navigation and spatial-index scaling

**Document type:** feature architecture and phased execution plan, based on [CODEBOT_FEATURE_TEMPLATE.md](./CODEBOT_FEATURE_TEMPLATE.md)
**Status:** COMPLETE, awaiting merge acceptance — A0 audit and phase A (spatial-index scaling) implemented on `68c461e`, with the static write-through cutover delivered on 2026-12-05 (§17); phase B (one bounded, resumable route authority) implemented and verified on 2026-12-05 (§14); phase C (hierarchical portal graph) implemented and measured on 2026-12-05, gated above current map sizes because the measured macro work exceeds the fine search (§15); phase D (shared destination fields) implemented, measured and accepted on 2026-12-05 (§16). The entry/lifecycle/reset audit was re-run against the current HEAD on 2026-12-05 (§17.1); §13 is the earlier snapshot at `68c461e`.
**Authority:** AGENTS.md, docs/command.md, OWNERSHIP_OVERVIEW.md and src/game/simulation/decisionRegistry.ts.
**Evidence:** main tree `427771660bc9130dd9ac1d03d7c5a4411d657f9d` inspected 2026-11-29; execution re-read the current HEAD `eafb12b0` on 2026-12-05 and recorded its findings in §11; A landed on `68c461e` and was re-audited against the code on 2026-12-05 (§13).
**Related design:** [shared navigation and commute authority](./shared-navigation-commute-authority-2026-11-06.md), [roads/walls/navigation architecture](../ROADS_WALLS_NAVIGATION_ARCHITECTURE.md), [pending walker search report](../bug_report/2026-11-22-pending-navigation-budget-stalls-walkers.md).

## 0. Feature contract

| Field | Required answer |
| --- | --- |
| Feature name | Scalable spatial queries and bounded hierarchical navigation |
| User-visible result | Large colonies keep moving responsively, including distant workers, traders, groups and wildlife, without walking through obstacles or blocking the GameWorker with search bursts. |
| Origin / priority | Direct owner request, 2026-11-29; performance and walking reliability. |
| Target version | 0.6.5.2 development; working package 0.6.5.1 (AGENTS.md and package.json). No version bump. |
| Authoritative design | Sections 1–4 of this plan, subordinate to existing gameplay contracts and architecture registers. |
| Current status | PARTIALLY IMPLEMENTED: fine grid, A*, shared quotes, route cache and per-search retry budgets already exist; the bucket-slot spatial index landed with phase A (§12). Aggregate resumable budget, portal hierarchy and shared destination fields are proposed, not verified existing features. |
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

**Conflict check:** existing navigation decision entry (decisionRegistry.ts navigation key) already names the route/commute authority. The older shared-route plan explicitly excludes general flow fields; this plan extends it rather than superseding its protected rules. The 2026-11-22 pending-walker report documents earlier repeated-cap stalls and escalating retry mitigation. Do not duplicate its fix.

### 1.1 Current architecture — AS-IS

```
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
| EntitySpatialGrid.insert, removeFromBucket, removeById | entity / bucket membership | findIndex for cell transfer or replacement; swap/pop | MODIFY O(1) average bucket slot lookup — DONE in A |
| EntitySpatialGrid.reconcile, rebuild, update | filtered entities / grid membership | full supplied collection plus stale-id scan | MODIFY static lifecycle only after event coverage; retain mobile/social synchronization — static cutover DEFERRED (§12) |
| buildPathGrid, buildingSignature, pathGridCacheKey | terrain + buildings / PathGrid | existing raster and generation-sensitive key | KEEP fine resolution, extend invalidation |
| searchRoute, beginPathSearch, OpenSetMinHeap | grid, endpoints, maxNodes / RouteSearchResult | reusable workspace; individual node cap; not a persistent frontier | MODIFY into bounded resumable search |
| getNavigationQuote | grid, directed start/goal, maxNodes / priced, pending or unreachable | 1,024 entries; 131,072 cached tiles; pending not final cache entry | KEEP API and exact verdict |
| steerWithPath | Entity, world target, speed, cache key, optional grid / arrived, path, direct or blocked | walker cache 4,096; distance-based budget, retry ceiling 96,000 | MODIFY pending handling without alternate movement |
| routeCommuteCost, beginCommuteRoutePass | points / cost or unresolved | 256 searches per pass, initial cap 4,000, progressive ceiling 131,072 | MODIFY search accounting; KEEP domain policy |

Evidence: pathfinding.ts:37–56,153–300,471–812,846–963,1156–1439; spatialGrid.ts:82–233,438–450,523–537; tickLayerRealtime.ts:151–186; commuteReach.ts:64–71,149–230; gameTick.ts:78,224–245,376; gameLoop.ts:1250; simWorker/gameWorker.ts:464. Current source inspection also confirms that the former humanMovement.ts root path moved to simulation/humanMovement.ts. Exact remaining domain callers and save/reset hooks are enumerated in §11 and must be re-checked in each phase before edits.

**Current limits:** baseline CPU, allocation rates, queue length and live-save reproduction are recorded in §11.3–11.4. Static full sync is demonstrable; frequency of actual stalls attributable to this code is not yet established. No claim that pathfinding is the only worker bottleneck.

### 1.2 Baseline and protected behavior

| Existing contract | Evidence | Preserve / tests |
| --- | --- | --- |
| Terrain, bridges, diagonal/cliff and segment legality | PathGrid, searchRoute, isWalkStepAllowed | YES; tests/pathfinding.segmentTraversal.test.ts, pathfinding.cliffCorners.test.ts, pathfinding.terrainRevision.test.ts |
| Road weighting, exact surface and detour choice | walkRoute, pricedRoadMask | YES; tests/pathfinding.roadBudget.test.ts |
| Strict shared quotes and pending vs unreachable | getNavigationQuote, routeCommuteCost | YES; tests/navigation.sharedRoutes.test.ts, navigation.domainIntegration.test.ts |
| Building arrival and walking | simulation/humanMovement.ts | YES; tests/humanMovement.test.ts |
| Wildlife detours | getWildlifePathGrid | YES; tests/humanHunting.ledger.test.ts |
| Worker execution and metrics | gameWorker, gameTick, pathfindingMetrics | YES; tests/gameWorker.transport.test.ts, pathfindingMetrics.test.ts |
| Spatial membership invariant | spatialGrid.ts: EntitySpatialGrid | YES; tests/spatialGrid.lifecycle.test.ts (new in A) |

## 2. Target architecture — TO-BE

```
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
| EntitySpatialGrid.insert, removeFromBucket, removeById, clear | DONE in A: id -> bucket index slot, swap/pop updates moved id | existing grid consumers; buckets/slots | A | both findIndex scans removed; same-id object replacement covered by tests/spatialGrid.lifecycle.test.ts |
| reconcile, update, rebuild, validateInvariant, syncSpatialGridEntity | MODIFY in place; explicit invalid/dead cleanup, actual cell validation | realtime and verified spawn/removal owners | A | four grids compared with brute-force queries; static cutover deferred |
| tickLayerRealtime static sync | MODIFY once complete lifecycle coverage established | existing tick; grid refs | A | NOT CUT OVER — uncovered writers remain (§12.2) |
| searchRoute, beginPathSearch, OpenSetMinHeap | MODIFY/MOVE single kernel; suspend/resume instead of restart | pathfinding; job frontier only | B | remove retry-from-zero route work; same weighted route legality |
| getNavigationQuote, findRouteCostOutcome, walkRoute, routeToBlockedGoal, steerWithPath | MODIFY in place | all verified existing callers; existing cache/velocity only | B | pending progresses; no false blocked, no extra search engine |
| routeCommuteCost, beginCommuteRoutePass | MODIFY existing accounting, preserve policy | domain callers; transient pass state | B | domainIntegration and commute tests |
| gameTick, resetPathGridCaches | MODIFY; begin/end allowance and cleanup | worker/fallback; derived state | B | aggregate cap under concurrent requests, reset isolation |
| buildPathGrid, getPathGrid, getWildlifePathGrid, buildingSignature | MODIFY topology identity/invalidation | pathfinding callers; derived raster/topology | C | terrain, gate, road, bridge edits invalidate legal dependencies |
| NONE — portal hierarchy | NEW portalGraph.ts | pathfinding only; derived graph | C | long routes refine through connected legal portals |
| NONE — destination field | NEW destinationField.ts | pathfinding only; derived bounded fields | D | shared requests reduce expansions, individual progress independent |
| pathfindingMetrics.ts existing counters | MODIFY | gameTick existing flush; diagnostics | A–D | no duplicate flush or diagnostic budget consumption |

**Proposed TypeScript API contracts (not existing exports):**

```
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

```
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
| 100 / 500 / 1,000 / 2,000 residents, ordinary daily travel | measured §11.4 (250/750) | measured §15.1 (100/500/1,000/2,000) | equivalent seeded tick workload; p50/p95/p99/max tick time, heap, completed routes, stationary/pending age |
| Dense 80px bucket, 1,000 entities | measured §11.4 | measured §11.4 | moves/removals + query correctness and allocations |
| Long river detour, many unrelated concurrent goals | NOT RUN | measured §15.1 (420×420 walled burst) | bounded per-tick total work, eventual service, legal bridge crossing |
| 100+ common goals vs distinct goals | NOT RUN | NOT RUN | node expansions, sharing, cache/field memory and arrival |
| Terrain/building edit, load, worker/fallback, replay | NOT RUN | NOT RUN | legal paths, reset, deterministic outcomes, unchanged RNG |

Proposed acceptance: no aggregate cap overrun, no starvation under bounded admitted demand, no memory growth beyond declared limits, no material small-world regression, demonstrably lower large-world p95/p99 and maximum navigation slice time. Record actual measured thresholds after baseline; do not claim a percentage now. Profile other GameWorker bottlenecks independently so navigation is not falsely credited with fixing unrelated stalls.

## 6. Tests

| Contract | Test file | Assertions | Phase |
| --- | --- | --- | --- |
| Spatial membership/lifecycle | tests/spatialGrid.lifecycle.test.ts (created in A) | brute-force queries, removal/replacement, static events | A — PASSING |
| Aggregate work and fairness | proposed tests/navigation.tickBudget.test.ts | cap, pending progress, dedup, cancellation and reset | B |
| Current route semantics | existing tests/pathfinding.test.ts, pathfinding.segmentTraversal.test.ts, pathfinding.roadBudget.test.ts, navigation.sharedRoutes.test.ts | preserve existing expectations | B–D |
| Domain integration | existing tests/navigation.domainIntegration.test.ts, humanMovement.test.ts, humanHunting.ledger.test.ts | safe motion and eligibility | B–D |
| Hierarchy | tests/navigation.portalGraph.test.ts; existing pathfinding.terrainRevision.test.ts | disconnected portals, exact legality, revision, and the activation guard at the largest preset size | C — PASSING |
| Long-detour burst | tests/navigation.longDetourBurst.test.ts | 200 simultaneous requests, one allowance per tick, exact reference prices, no stall | B/C — PASSING |
| Shared fields | proposed tests/navigation.destinationField.test.ts | compatible sharing and weighted legal successor | D |
| Worker/metrics/registry | existing tests/gameWorker.transport.test.ts, pathfindingMetrics.test.ts, simulation.decisionRegistry.test.ts | parity, metric lifecycle and ownership | A–D — PASSING for A |

Verified package scripts: npm run test:types, npm run lint, npm run build, npm run audit:deps:cycles, npm run test:standard. Discover targeted test arguments with npm test -- help. Use existing seeded and browser harnesses after verifying exact paths/CLI. Do not weaken existing assertions. Runtime checks are recorded per phase in §11–§12.

## 7. Documentation and bug tracking

Update OWNERSHIP_OVERVIEW.md for every actual touched named function and src/game/simulation/decisionRegistry.ts navigation owner/cadence/callers/writes/tests (and other affected keys only when applicable). Keep actual writes accurate; pure calculations have no gameplay writes. CHANGELOG entries concise, no file paths. Update the existing roads/walls/navigation architecture at cutover; keep this plan synchronized without creating another competing design. Roadmap completion only after merged implementation. Read docs/bug_report/readme.md and search both report directories/summary before registering confirmed distinct bugs. Existing pending-walker report is linked above, not duplicated. Static invalid-coordinate/membership risks require caller verification and regression before claiming a live defect. Historical documents unchanged.

## 8. End-of-PR handover

Planning checkpoint: new document only, source reconnaissance completed to the extent described in §1; no production code, register, save format or changelog changes. No local runtime test execution. Review this plan, verify latest main and overlapping PRs, then implement A as the first code checkpoint. At each implementation checkpoint record commit, changed owners/functions, tests with actual status, measured performance, known blockers, remaining work and exact next phase. Do not mark the draft ready before gates are satisfied.

## 9. Final review gate

- [x] Feature contract, AS-IS, TO-BE, migration and phase order recorded.
- [x] A0: implementation-entry call-site/lifecycle/reset audit against current HEAD (§11).
- [x] A: proximity slot-map cutover verified (§12); static write-through cutover delivered, so grass/tree grids are no longer reconciled every tick (§17).
- [x] B: one deterministic bounded, resumable route authority verified (§14, burst in §15.1).
- [x] C: hierarchy legality, exact pricing and invalidation verified (§15). Measured net work is 6–9× the fine search on the real Huge map and the corridor never certifies, so C is **not accepted for the active pipeline** and stays behind its gate.
- [x] D: shared destination reuse and memory limits verified (§16).
- [x] Both registers, changelog and applicable bug reports updated for A and the static cutover (no bug report: no user-visible defect proven; the stale-index paths are covered by tests).
- [x] Targeted tests, types/lint for A recorded; seeded performance evidence now measured for B, C and D (§15.1, §16.3).
- [x] No duplicate pipeline, new import cycle, stale cache or unapproved gameplay policy change.
- [ ] Final review and merge acceptance.

**Stop rule:** this is a plan, not implementation. Section 10 specifies the mandatory executable handoff and resolves ambiguous earlier proposals. Do not mark implemented or merge a runtime phase lacking real verification, ownership updates or complete cutover.

## 10. Codebot execution contract — mandatory before runtime implementation

**Review date: 2026-12-01.** The following closes specification gaps discovered in a second source review through GitHub. The current base reported by PR #267 was `427771660bc9130dd9ac1d03d7c5a4411d657f9d`. References are discovery anchors, not a substitute for checking the actual implementation checkout. This section resolves ambiguities in §§1–9 and takes precedence over proposed signatures or wording there. Execution started on base `eafb12b0` (§11).

### 10.1 A0 — concrete entry audit and baseline deliverable

On the latest base, read AGENTS.md, docs/command.md, OWNERSHIP_OVERVIEW.md, decisionRegistry and the three linked navigation documents. Check open PRs for conflicting changes: workforce donor/session-drain work, unified workplace duty/Market/productivity, and ownership-registry refactoring were visible during this review. Reconcile their actual merged changes and registers rather than overwriting them or relying on stale line numbers. Do not start implementation on an obsolete base. Preserve the existing four-layer order.

Use tracked-source search (including imports, aliases, indirect wrappers, commands, worker and tests) to produce a compact inventory in this plan: path + function, runtime context/cadence, exact vs movement-only vs preview, request identity, pending handling, lifecycle writer, invalidation dependency and tests. The inventory is recorded in §11.1–11.2.

| Concern | Observed entrypoints / files on main | Required audit outcome |
| --- | --- | --- |
| Route search | pathfinding.ts: findPath, walkRoute, searchRoute, routeToBlockedGoal, findRouteCost, findRouteCostOutcome, getNavigationQuote, steerWithPath, explain/inspection helpers | Every runtime call accounted for, including endpoint recovery, road fallback and blocked-goal bands |
| Movement | simulation/humanMovement.ts: resumeHumanWalk, steerHumanToward, commuteHumanToBuilding; humanTick.ts; tickLayerSystems.ts | Humans, wildlife, special pursuit, commanded/group travel, off-screen resume, arrival and cancellation |
| Other route consumer | virtualPlayer.ts: buildRoadChain (findPath + getPathGrid) | Pending road corridor must defer construction decision, never masquerade as an empty definitive route; preserve placement authority |
| Leisure | humanLeisureBehavior.ts: getNavigationQuote and hasUnreachableWalkTarget | Unknown route must not be remembered as unreachable; retain existing leisure eligibility |
| Policy | commuteReach.ts: quoteCommute, quoteBuildingCommute, estimatedCommuteHours, isWithinAssignableCommute, routeCommuteCost; workforce.ts, housingPipeline.ts, education.ts, apprenticeships.ts, humanTick.ts | Preserve lower bounds, pair ordering, retry eligibility and existing decision cadence; no stale assignment writes |
| Read-only queries | getReadOnlyPathGrid in logisticsOverlayData.ts, spotlightFarewell.ts, commuteReach.ts, humanTick.ts; nearestWalkableWorldPoint, movement explanations | Classify by actual caller/context, not accessor name; no live queue/cache mutation by UI. Simulation callers cannot evade accounting by passing an override grid |
| Grid generation | setCurrentPathMap in humanTick.ts and saveLoad.ts; getPathGrid, getWildlifePathGrid, getReadOnlyPathGrid, pathGridCacheKey, buildingSignature, buildPathGrid | Trace all world, terrain, building completion, removal, move, rotate, road, bridge and gate mutation paths; prove invalidation before next use |
| Static index | tickLayerRealtime.ts: all four syncEntitySpatialGrid calls; simulation/simulationEntities.ts: pushNewEntity, markGrassDead, syncEntityGrids; dailyGrassEcology.ts, tickLayerSystems.ts, buildingPlacementActions.ts, worldEvents.ts, worldGen.ts, entityFactory.ts, groupEvents.ts, blueberryForaging.ts | Enumerate all insert, death, replacement, move/type change, clear and hydrate writers, including direct array writes and worker deltas |
| World boundaries | gameLoop.ts: adoptWorldSession, setSession, fallback and authoritative replacement; simWorker/gameWorker.ts: import/hydration, tick/command transaction; simWorker/simPrep.ts: applySimPrep; worldRuntimeCaches.ts: invalidate/hydrate/rebuildWorldRuntimeCaches; saveLoad.ts; simBuffers/simDelta.ts; GameWorkerHost.ts | Distinguish authoritative world replacement/rollback from display-only hydrate; include two worlds with identical IDs/seed and late worker replies |

Use scripts/perf-at-pop.ts, scripts/perf-population-colony.mts, scripts/perf-life-bottleneck.ts and scripts/perf-vs-pop.ts as verified harness candidates; inspect their actual CLI and workload first. Extend an existing harness if suitable rather than creating duplicate benchmarks. Baseline before changing behavior: commit, seed, map dimensions, population, actual route demand, number of ticks/warmup, runtime and machine, navigation work/time, pending age, tick p50/p95/p99/max, allocations/retained memory and arrival/assignment outcome. Run a small-world control plus 100/500/1,000/2,000 residents where feasible and a synthetic long-detour burst. Use equal workloads before/after, report at least three measured repetitions, and include cold and warm cache results separately. Do not choose a full-year run merely to satisfy duration; run enough ticks for repeated assignment pulses, completed routes and stable queues. If a harness cannot run or a population cannot be generated, report precisely and do not fabricate results.

### 10.2 A — slot-map and static lifecycle cutover

One membership invariant: each eligible ID appears exactly once in its correct bucket and its reverse slot points at that exact current object. Swap/pop updates the moved ID's slot, and replacement with the same ID replaces the reference even within the same cell. A dead, invalid-coordinate, removed or newly ineligible entity must not remain a query result. Clear/rebuild resets both maps. Check all four grid types, including tree and human-social membership, not merely the existing grass/mobile invariant assertion.

The existing pushNewEntity sync is an insertion hook, not full lifecycle coverage: markGrassDead sets alive=false and deletes the entity from the ID map without explicitly removing its grid membership. Find all equivalent removal/clear paths and route them through the current owner. Preserve phase ordering and same-tick visibility for births/deaths; check static object replacement after rollback, worker transport and load. A static grid may skip reconciliation only once all writers are verified and tested, with a conservative rebuild on world/layout/replacement boundaries. If coverage cannot be proved, retain reconciliation and report that the static portion of A remains incomplete; the slot-map subcheckpoint can still be tested independently. Do not add a periodic hidden second reconciliation as a substitute for correct lifecycle ownership.

### 10.3 B — scheduler and API contract

- One authoritative navigation context per active simulation world/epoch, with separate read-only contexts. Do not use a process-global frontier or an entity ID alone as world identity. Establish the budget at gameTick after the initial paused/destroyed guard and before any possible navigation work; close it in finally on success, exceptions and the second destroyed-settlement early return. Do not alter clock or layer ordering. Refresh/validate the current topology before advancing jobs. Use one fixed service point after existing demand collection and before metrics flush, with results visible on the next consumer invocation. If existing command transactions need synchronous routes, classify and migrate them explicitly: bounded same-kernel query or pending command continuation through the existing owner, never an unmetered in-tick bypass. A paused tick does not replenish or advance simulation jobs.
- In-tick calls should reuse finished results, register live demand or observe pending; any synchronous slice must debit the same ledger. A zero-node quote is a cache-only observation: no enqueue, no progression, no hidden fallback, no queue priority change. The existing maxNodes arguments must not multiply the tick allowance. Outside-tick tooling/preview may run the same kernel synchronously with a separate bounded context; this is not a second algorithm.
- Define a single deterministic work-unit model before B code. Count every heap pop including stale entries, push/relax work and neighbor check, endpoint scan, target-band iteration, reconstruction, smoothing/waypoint conversion, result publication/eviction and topology/field maintenance. Long loops must be sliceable; large allocations/clears and copying/freezing cannot be waved away as zero work. Bound admission and cache bookkeeping too. Record actual units per tick by category; assert total <= configured cap even on early returns and failed searches. Physical step collision remains mandatory and cannot be skipped when search allowance runs out; distinguish mandatory movement validation from discretionary route work in metrics. Long optional line-of-sight probes must be bounded or deferred, not bypassed. Calibrate operation weights and hard memory/queue/work caps from A0, commit constants and rationale before enabling the scheduler, and test deliberately tiny limits.
- Retain the current heap comparator/tie behavior and edge policy. Store a resumable state machine for endpoint resolution, blocked-goal stand bands, search frontier, reconstruction and result publication. Advance to a farther stand band only after definitive exhaustion of the nearer band, never on a slice cap. Preserve nearest-walkable start escape and exact-arrival semantics. Existing road-heuristic fallback is movement-only and can never populate an exact-cost cache; do not run two independent searches simultaneously for the same canonical request. Prefer one exact resumable search; if profiling warrants retaining the faster movement strategy, select one strategy explicitly and document its cost-quality contract and migration.
- Canonical request key includes world/epoch, immutable topology identity, profile, directed start and goal or normalized approach set, endpoint/stand-band semantics and exactness/cost policy. Use immutable completed geometry; separate per-walker progress and per-requester subscriptions. Multiple waiters on one key do not create multiple frontiers. Retarget, death, assignment change, map change, cancellation or expiry removes the relevant subscription, not another live subscriber's job. A moving start may adopt a completed route only through existing validated geometry; otherwise request current start. Coalesce obsolete requests from moving callers. Track unobserved policy demand by stable domain/request identity and a deterministic lifetime covering its actual decision cadence, not frame time. Never expire a continuously renewed admitted request merely because it is old.
- Stable FIFO admission and bounded round-robin service with reserved positive shares for movement and policy, work-conserving redistribution when one class is empty, deterministic tie by insertion sequence/key. Cap number of queued/active jobs, subscribers and total frontier/cache bytes across all profiles/generations; do not allocate full-map score/parent/stamp arrays per queued request. Allocate only admitted jobs, using bounded reusable/sparse/chunked storage as appropriate. Do not silently evict an active job and restart it forever. At saturation report backpressure as pending (not unreachable); give rejected live demands fair re-admission using bounded deterministic bookkeeping. Test overload, saturation recovery, mixed priorities, dedup and continuous high-priority arrivals. The fairness guarantee is for stable demand that fits declared capacity and unchanged topology; report overload separately. A job exceeding a hard complexity/memory cap remains explicitly unresolved, with a bounded retry/admission policy and observable diagnostic, never a false no-route. Do not claim eventual completion for workloads beyond the cap.
- Expose pending distinctly to runtime consumers. Currently steerWithPath returns arrived/path/direct/blocked, and commuteHumanToBuilding clears the saved walk target on blocked even if its quote was pending. Add a typed pending outcome to the existing owner and migrate all exhaustive branches, including resumeHumanWalk, steerHumanToward, wildlife/system callers, leisure and inspector. A pending blocked leg has zero unsafe velocity and retains its live target/subscription; a safe direct leg may continue while optional road optimization is pending. Definitive blocked/unreachable follows existing behavior. Do not introduce a new target writer. The existing findPath array-or-null API used by buildRoadChain must likewise get an explicit pending-aware runtime call contract; tests/tooling may preserve bounded synchronous compatibility through the same kernel. Preserve public signatures where possible, but update all callers atomically if a signature change is required.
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

Use existing tests/workerMainThread.parity.test.ts, workerHandoff.state.test.ts, workerBoundary.closure.test.ts, simPrep.rollbackClosure.test.ts, workforce.deferredCommuteRetry.test.ts, workforce.persistentCommute.test.ts, virtualPlayer.test.ts and saveLoad.commuteGrid.test.ts in addition to §6, extending suitable owners rather than duplicating tests. Run targeted regressions, npm run test:standard, npm run test:types, npm run lint, npm run build, npm run audit:knip, npm run dup and npm run audit:deps:cycles; inspect current CI requirements and run additional ownership/semantic-overlap gates as prescribed. Register every changed named function including local helpers and harnesses; update decisionRegistry only for actual simulation contract changes. Keep PR draft; perform A0 -> A -> B -> C -> D with independent reviewable commits and update the status table below with actual evidence. Never start a dependent phase while a correctness blocker remains.

| Checkpoint | Status | Required evidence before advancing |
| --- | --- | --- |
| A0 | DONE (§11) | complete inventory, current base, baseline, declared limits and benchmark commands |
| A | DONE — slot map (§12) | slot invariants, lifecycle proof, parity, scan/timing evidence |
| B | DONE (§14, §15.1) | aggregate accounting, end-to-end pending semantics, reset/worker/save contract, measured limits |
| C | IMPLEMENTED — NOT ACCEPTED (§15) | exact reference comparison and invalidation pass; measured net benefit fails (6–9× fine work, no certification), so the hierarchy stays gated off |
| D | DONE — shared fields (§16) | exact per-start parity, legal loop-free successors, bounded window/eviction, 8+ walker promotion and measured net benefit |
| Final | NOT STARTED | full CI, registers, changelog, no obsolete active path, final review |

**Handoff instruction:** implement the plan, not just another planning document. Begin with A0 on the current implementation base; record its concrete output in this file. Resolve verified findings in their owning modules and proceed in dependency order. A0 is a mandatory source/measurement task for a codebot with a checkout, not a reason to postpone all work. If a product-level tradeoff is unavoidable (for example changing save continuation semantics), stop only the affected phase and report the exact decision needed, while retaining completed verified earlier checkpoints.

## 11. A0 execution record — audit and baseline (2026-12-05)

**Base:** `eafb12b0` (merge of PR #280, npm dependency bump) on branch `work`, clean tree, `node v22.23.3`, Linux sandbox, `npm ci` from the committed lockfile. No open PR was found that touches pathfinding, spatialGrid, commuteReach or the two registers at execution time.

### 11.1 Route-search and movement inventory (verified call sites)

| Entry point (owner: pathfinding.ts unless stated) | Kind | Verified runtime callers | Cadence |
| --- | --- | --- | --- |
| `getNavigationQuote` | exact, cached, pending-aware | `commuteReach.ts`, `humanLeisureBehavior.ts`, `simulation/humanMovement.ts` | on demand (assignment pass, leisure choice, walk start) |
| `findRouteCostOutcome` | exact cost verdict | `commuteReach.ts` (`routeCommuteCost`) | on demand inside the commute pass |
| `findPath` | movement-only array/null | `virtualPlayer.ts` (`buildRoadChain`) | hourly auto-play proposal |
| `steerWithPath` | movement | `humanTick.ts`, `simulation/humanMovement.ts`, `tickLayerSystems.ts` (wildlife/pursuit) | every realtime tick |
| `getRouteObstruction` | read-only explanation | `movementExplanation.ts`, `workAbsence.ts` | on demand / UI |
| `hasUnreachableWalkTarget` | read-only predicate | `humanLeisureBehavior.ts`, `tickLayerSystems.ts` | on demand |
| `nearestWalkableWorldPoint` | endpoint recovery | `humanLeisureBehavior.ts`, `humanTick.ts`, `rivalSettlements.ts`, `saveLoad.ts`, `spotlightLore.ts`, `tickLayerSystems.ts` | spawn/arrival/load |
| `getReadOnlyPathGrid` | read-only raster | `components/spotlightFarewell.ts`, `commuteReach.ts`, `humanTick.ts`, `logisticsOverlayData.ts` | simulation + UI |
| `getPathGrid` | derived raster | `tickLayerSystems.ts`, `virtualPlayer.ts` | on demand |
| `getWildlifePathGrid` | derived raster | `tickLayerSystems.ts` | on demand (hunting) |
| `setCurrentPathMap` | lifecycle writer | `humanTick.ts`, `saveLoad.ts` | world adoption/load |
| `isWalkStepAllowed` | physical step rule | `buildingAccess.ts`, `commuteReach.ts`, `simulation/humanMovement.ts`, `tickLayerSystems.ts` | every step |
| `isGroundWalkableAt` | terrain predicate | `buildingAccess.ts`, `humanLeisureBehavior.ts`, `inventionFair.ts`, `simulation/humanMovement.ts` | on demand |
| `invalidateCommutePathsForWalker` | cache invalidation | `simulation/humanMovement.ts` | assignment change |
| `resetPathGridCaches` | test/reset seam | tests and harnesses only | test tier |

Pending handling today: `getNavigationQuote` returns a priced value, `pending` or `unreachable`; `steerWithPath` returns `arrived` / `path` / `direct` / `blocked`, and the per-walker retry escalates node budgets (4,000 → 96,000) with decision-pulse backoff. `commuteReach` keeps its own per-pass search and node counters. Nothing in this inventory changed in A; it is the input for B.

### 11.2 Spatial-grid lifecycle inventory

| Writer | Grid effect | Verified |
| --- | --- | --- |
| `tickLayerRealtime` → four `syncEntitySpatialGrid` calls (mobile, social, grass, tree) | rebuild on layout change, reconcile every tick | yes — sole per-tick sync |
| `pushNewEntity` → `syncSpatialGridEntity` | insert (grass, mobile, tree) | yes |
| `syncEntityGrids` (`humanTick`, `tickLayerSystems`, `dailyBuildingEconomy`, `dailyGrassEcology`) | insert or remove via `update` | yes |
| `markGrassDead` | sets `alive = false`, deletes the id-map entry, **no grid write of its own**; the daily grass caller follows with `syncEntityGrids` | yes |
| `buildingPlacementActions.clearTreesUnderFootprint` | sets `alive = false` directly, **no grid write** | yes — uncovered |
| `worldEvents.killEntityInDisaster` (fire, tornado) | sets `alive = false`, unindexes the entity, **no grid write** | yes — uncovered |
| `worldGen` / `entityFactory` / `groupEvents` / `blueberryForaging` spawns | creation before the first grid build, or through `pushNewEntity` | yes |

Consequence: static (grass, tree) membership can hold a dead object until the next realtime reconcile. Queries skip `!alive`, so no player-visible defect is proven; only `validateInvariant` would report a stale entry. Per §10.2 the static reconciliation therefore stays in place and the static cutover is **not** claimed.

### 11.3 Declared limits for B (from A0, before any scheduler code)

- Route work was bounded per invocation only at A0: `PATH_MAX_SEARCH_NODES = 12000`, walker retry ceiling `PATH_MAX_WALK_RETRY_NODES = 96000`, commute pass `256` searches with a `4000 → 131072` node ceiling. These are per-call numbers, not a per-tick total, which is exactly the gap B closes.
- No new constant was introduced in A; the slot map changes cost, not limits.

**Delivered post-B limits (current HEAD, 2026-12-05).** The lines above are the A0 snapshot; these are the numbers the shipped pipeline actually uses, and none needed changing for acceptance:

| Limit | Value | Owner |
| --- | --- | --- |
| Per-tick ledger allowance (all route work) | `NAV_TICK_NODE_ALLOWANCE = 12000` nodes, round-robin | `pathfinding.ts` |
| New-job kick / service slice | `NAV_JOB_KICK_NODES = 512` / `NAV_JOB_SLICE_NODES = 512` | `pathfinding.ts` |
| Queue and memory bounds | `NAV_JOB_LIMIT = 256` jobs, `NAV_ACTIVE_JOB_LIMIT = 6` live frontiers, `NAV_JOB_IDLE_TICKS = 240`, `NAV_COMPLETED_LIMIT = 512` cached verdicts | `pathfinding.ts` |
| Exact quote/cost ceiling | `exactSearchNodeCap = max(131,072, cols × rows)` | `pathfinding.ts` |
| Goal/blocked-goal ceiling | `SHARED_ROUTE_NODE_LIMIT = 131,072` | `pathfinding.ts` |
| Walk budget (synchronous callers) | `PATH_MAX_SEARCH_NODES = 12000` floor, `PATH_SEARCH_NODES_BASE = 4000` + `100`/tile, `PATH_SEARCH_NODE_CEILING = 60000` | `pathfinding.ts` |
| Commute sweep | `MAX_COMMUTE_ROUTE_SEARCHES_PER_PASS = 256` leg requests, `MAX_COMMUTE_ROUTE_SEARCH_NODES = 4000` for a synchronous preview quote | `commuteReach.ts` |
| Shared destination field | promote at 8 distinct starts, `NAV_FIELD_DEMAND_TICKS = 32`, `NAV_FIELD_MAX_CELLS = 25000`, `NAV_FIELD_LIMIT = 4`, `NAV_FIELD_SLICE_NODES = 512`, `NAV_FIELD_MIN_TRIP_TILES = 32` | `pathfinding.ts` |

The walker retry ladder (`PATH_MAX_WALK_RETRY_NODES = 96000`, `retryAfter`, `nextSearchBudget`) and the commute pass node escalation (`pendingNodeBudgets`, `terminalRouteBudgets`) were removed by B; no replacement constant was added for them. The burst, plateau and field measurements in §15–§16 all pass inside the limits above, so no limit was retuned for acceptance.

### 11.4 Measured baseline

Grid micro-benchmark (scratch script, `/tmp`, not committed): 4,000 entities packed into one 80 px cell region, 120,000 mixed moves/removals, three repetitions, same seed.

| Repetition | Bucket-scan removal (legacy) | Slot-map removal (A) |
| --- | --- | --- |
| 1 | 36.0 ms | 15.2 ms |
| 2 | 29.8 ms | 11.5 ms |
| 3 | 24.8 ms | 9.7 ms |

Real colony harness — `PERF_TICKS=40 PERF_WARMUP=8 PERF_POPS=250,750 PERF_SEED=12345 PERF_REPORT=/tmp/perf-base.json npx tsx scripts/perf-at-pop.ts`, measured with A applied (this is the reference for B–D):

| Tier | Humans | Alive | avg tick | p50 | p95 | max | throughput |
| --- | --- | --- | --- | --- | --- | --- | --- |
| City 250 | 250 | 1550 | 8.57 ms | 8.03 ms | 15.97 ms | 25.95 ms | 116.6 ticks/s |
| City 750 | 750 | 2063 | 15.15 ms | 12.86 ms | 29.52 ms | 42.45 ms | 66.0 ticks/s |

Not run in A0: 1,000/2,000-resident tiers (harness supports them; the run was cut to the two smallest tiers to keep the checkpoint short), synthetic long-detour burst, pending-age distribution, heap/retained memory. These are B-entry measurements, not claimed results.

## 12. Phase A execution record — spatial-index scaling (2026-12-05)

### 12.1 What changed (one owner: `spatialGrid.ts`)

- `EntitySpatialGrid` now keeps a third map, `entitySlot` (id → index inside its bucket), beside `entityCell` and `entityStored`. `removeFromBucket` is a swap/pop that writes the moved tail entity's slot, so both former `findIndex` scans are gone: bucket removal and same-id same-cell replacement are O(1).
- `insert` keeps the stable-object early return, replaces a same-cell object in place through the slot, transfers across cells, and drops a stale id mapping instead of duplicating a bucket entry.
- `update` now also removes an entity whose coordinates are not finite. Previously such an entity stayed indexed at its old cell and was returned by every rect query and by radius queries (NaN comparisons never fail the filter).
- `clear` resets the slot map; `validateInvariant` now asserts the reverse slot and cell mapping for every bucket entry, so slot corruption fails the existing invariant gate.
- No new named function, no new module, no API change, no gameplay rule, no RNG, no save change. Cell sizes, filters, reconcile/rebuild semantics and the four grids are untouched.

### 12.2 Verification (actual status)

| Check | Command | Result |
| --- | --- | --- |
| New lifecycle/parity suite | `npx vitest run tests/spatialGrid.lifecycle.test.ts` | PASS — 6 tests: randomized rect/radius parity through 600 moves/deaths/replacements, 500-entity dense bucket drained in random order (double removal included), same-cell and cross-cell same-id replacement identity, dead and non-finite removal, clear/rebuild reset, all four production grids with mid-tick spawns and a death |
| Navigation and grid regression set | `npx vitest run` over the 17 files in §1.2 plus worker parity and the decision registry | PASS — 149 tests |
| Full unit suite | `npx vitest run --exclude tests/fullYear.integration.test.ts --exclude tests/longRunColony.integration.test.ts` | PASS — 484 files / 3666 tests |
| Types | `npx tsc -p tsconfig.app.json --noEmit` | PASS |
| Lint (changed files) | `npx oxlint --type-aware --type-check src/game/spatialGrid.ts tests/spatialGrid.lifecycle.test.ts` | PASS — 0 warnings, 0 errors |
| Lint (whole tree) | `npm run lint` | PASS — 1 pre-existing warning in `simWorker/commands.ts`, untouched |
| All TypeScript projects | `npm run test:types` | PASS |
| Source, docs and comment guards | `node scripts/test.mjs check` | PASS (223 source-guard rules, changelog and comment checks) |
| Duplicate code / import cycles | `npm run dup`, `npm run audit:deps:cycles` | PASS — 0 new clone groups, no runtime cycles |
| Ownership register | `npm run build` → `build-call-graph` | PASS — 3356/3356 functions with a recorded owner |
| Full build | `npm run build` | BLOCKED — `check-function-overlap.mjs` exits 1 on three pre-existing overlaps in untouched files (`workforce.countActiveWorkersAtBuilding ~ countWorkersAtBuilding`, `simDelta.stripUnchangedRelationships ~ stripUnchangedProfile`, `simRng.personDayRoll ~ personPairDayRoll`). They reproduce with the base pinned to `HEAD`, and `origin/main` (`4f457be`) is behind this branch, so the gate's diff base is stale rather than the change being new overlap |
| Running game | preview: intro → land selection → settle → 10x tick | PASS — colony runs to 16:00 with moving settlers and wildlife, 0 console errors, 0 failed requests |

Not run in A: full-year and long-run integration gates (no simulation behaviour changed; they are B-entry gates), browser smoke suite.

### 12.3 Registers, changelog, bug reports

- `OWNERSHIP_OVERVIEW.md`: the spatial-grid row now states the O(1) slot membership and the new lifecycle test. No new named function was added, so no new owner row was needed; `decisionRegistry.ts` is unchanged because grid membership is not a gameplay decision and no cadence or write contract changed.
- `CHANGELOG.md`: one performance line.
- Bug reports: none. The non-finite-coordinate membership leak is a real defect but was never reachable from gameplay evidence in this session, so no report was invented for it; it is covered by a regression test instead.

### 12.4 Remaining work and next step

Static-grid cutover was blocked on the two uncovered writers in §11.2. Both now retire through the shared live-index owner and the cutover is delivered in §17. Phase B — the aggregate, resumable navigation allowance — starts from the measured baseline in §11.4.

## 13. Checkbox audit against the code (2026-12-05)

Each §9 gate and §10.7 checkpoint was re-checked against the tree at `68c461e`, not against the earlier record.

| Gate | Code evidence checked now | Verdict |
| --- | --- | --- |
| §9 feature contract / AS-IS / TO-BE / migration / phase order | Sections 0–4 present and consistent with the phase table | ✓ ticked |
| §9 A0 audit | §11 inventory matches current call sites (spot-checked `pathfinding.ts`, `commuteReach.ts`, `spatialGrid.ts`) | ✓ ticked |
| §9 A proximity slot-map cutover | `spatialGrid.ts` keeps `entityCell`/`entityStored`/`entitySlot`, swap/pop `removeFromBucket` writes the moved id's slot, same-id same-cell replacement goes through the slot, `update` drops dead/non-finite entities, `validateInvariant` asserts the reverse slot; `npx vitest run tests/spatialGrid.lifecycle.test.ts` re-run 2026-12-05 → 6/6 pass | ✓ ticked |
| §9 B bounded resumable route authority | `beginNavigationTick`/`advanceNavigationTick`/`endNavigationTick` are called by `gameTick`; `searchRouteSteps` is the one resumable kernel; `commuteReach.ts` no longer owns per-pass node escalation. Full record in §14 | ✓ ticked |
| §9 C hierarchical portal graph | `src/game/navigation/portalGraph.ts` (chunk components, portals, exact crossings, octile lower bound), `openSetHeap.ts` shared by both searches, `tests/navigation.portalGraph.test.ts` 5/5 pass; `pathfinding.ts` refines the corridor with the same kernel and accepts only a proven-optimal result. Activation gate and measured work in §15 | ✓ ticked |
| §9 D shared destination fields | No `destinationField.ts`, no `tests/navigation.destinationField.test.ts` | ☐ genuinely open |
| §9 registers and changelog for A | `OWNERSHIP_OVERVIEW.md` spatial-grid row records the O(1) slot membership and lifecycle test; `CHANGELOG.md` 0.6.5.2 carries the performance line; `decisionRegistry.ts` correctly unchanged | ✓ ticked |
| §9 A tests/types/lint recorded | Lifecycle suite re-run PASS; the §12.2 types/lint/source-guard results stand for the unchanged A code | ✓ ticked |
| §9 no duplicate pipeline / new cycle | Branch diff touches only `spatialGrid.ts`, the lifecycle test, docs and the dev compose file — no second grid, edge predicate or route authority | ✓ ticked |
| §9 final review and merge | Not reachable yet: `check-function-overlap.mjs` cannot resolve `origin/main` in this sandbox (no fetched remote), so the full build gate cannot go green here; §11.4 1,000/2,000 tiers and the long-detour burst remain unrun | ☐ genuinely open |

**Outcome:** all six ticked boxes are backed by code and a re-run check on `68c461e`. The four open boxes belong to phases B–D; B now has its own record in §14, while C, D and the acceptance harnesses remain open.


## 14. Phase B execution record — one bounded, resumable route authority (2026-12-05)

**Delivered on `spatial-navigation-scaling`.**

- **One kernel.** `searchRouteSteps` is the existing A* body as a generator that yields the nodes it consumed when its slice is spent. `searchRoute` drives one unbounded step of the same generator, so synchronous tooling, tests, worker and main thread all run the identical legality, cost and heap order. `goalRouteSteps` wraps the stand-band loop over the same kernel.
- **One ledger.** `beginNavigationTick` / `advanceNavigationTick` / `endNavigationTick` are called by `gameTick` (closed in `finally`, so the destroyed-settlement return and a thrown layer cannot leave it open). Demand inside a tick registers a canonical job keyed by grid generation, purpose, directed endpoints and search mode; identical demand shares the job. `advanceNavigationTick` spends at most one node allowance per tick, round-robin from the last served position, and results become visible to the next consumer.
- **Pending contract.** `getNavigationQuote`, `findRouteCostOutcome`, `routeToBlockedGoal` and `steerWithPath` report an unfinished route as pending; `steerWithPath` adds the `pending` verdict, holds the walker still and keeps its target, and a safe direct leg continues while only an optional road detour is unresolved. A walker never re-searches from zero: the job keeps its own frontier.
- **Immediate cheap routes.** A brand-new job may spend a small slice of the same allowance before it is queued, so a short commute still answers its own tick; the slice is charged to the same cap.
- **Bounded memory and lifetime.** Each running job owns one private scratch workspace from a bounded pool (no full-map arrays per queued request); a pooled workspace of another map size is replaced instead of stalling the new map; untouched jobs expire, the queue is capped, and a grid replacement drops every job and cached verdict. Read-only previews (`getRouteObstruction`, a proposed-world commute preview) run their own bounded synchronous search and never queue live demand.
- **Removed old restart machinery.** Walker retry escalation (`retryAfter`, `nextSearchBudget`, 96,000-node ladder) and commute node-budget escalation (`pendingNodeBudgets`, `terminalRouteBudgets`, advanced-search count) are gone. The commute pass still bounds how many legs it asks about; the ledger owns the node budget. The second movement-only fallback search was removed: one exact strategy.
- **Observable diagnostics.** `navigationJobs`, `navigationCompleted`, `navigationPending`, `navigationNodes` in the pathfinder report; `getNavigationTickWorkUsed` and `getNavigationPendingJobCount` for tests and harnesses.

**Deviations from §10.3 (deliberate, documented):**
- The kernel lives in `pathfinding.ts`, not a new `navigation/routeSearch.ts`: every legality, cost and heap helper it needs is internal to that owner, and extraction would relocate the whole edge contract for no behavioural gain.
- A complexity-capped job is kept in an explicit unresolved set and never published as unreachable (no false no-route). The exact quote search now runs to a grid-derived ceiling (`exactSearchNodeCap`, the grid's cell count) so a wide road-scaled plateau finishes across ticks instead of being capped; the unresolved set remains only as a safety net for a pathological case.
- A pending route is not cached in the walker waypoint cache across ticks; the request is re-made each tick and the registry dedups it, which keeps the cache free of a second pending-state owner.

**Verification:** `tsc -p tsconfig.app.json` clean; `npm test -- owners`, `types`, `lint`, `dup`, `cycles` and `check` pass; `tests/navigation.tickBudget.test.ts` (cap per tick, multi-tick resumption to the exact sync cost, dedup, concurrent completion, pending walker then path, definitive unreachable, reset, workspace reuse across a map-size change — the last fails without the fix); the navigation/commute/movement/worker-parity regression set; and the full unit suite (485 files, 3673 tests, all passing). The standard `npm test` gate still stops at the semantic-overlap step because this sandbox has no `origin/main`, as recorded in §11/§13. Two tests that encoded the removed escalation ladder and the second fallback search were rewritten to the new contract; the single-tick assignment tests confirmed that cheap routes still resolve in their own tick.

**Closed since this record:** phase D (shared destination fields) is implemented and accepted (§16); the §9 acceptance harnesses (long-detour burst, 1,000/2,000 population tiers) are measured (§15.1); the full build gate now passes; and the wide-plateau stall is fixed (§15.2). Only the final merge acceptance remains, which is the owner's decision.

## 15. Phase C execution record — hierarchical portal graph (2026-12-05)

**Delivered on `spatial-navigation-scaling`.**

- **Derived topology only.** `src/game/navigation/portalGraph.ts` splits the existing fine grid into 16×16 macro cells, labels each cell's connected components with the shared fine edge rule, records every legal directed inter-chunk crossing (including diagonal chunk corners) with its exact fine step cost, and links portals of one component by their octile lower bound. It is cached per `PathGrid` object (a replaced grid is a fresh generation) and built lazily per macro cell, so no whole-map scan runs each tick.
- **One edge rule.** `walkStepCost` and `walkDiagonalClear` are the single fine step rule; the A* loop and the portal builder both call them (`fineEdgeCost` is the hierarchy's adapter). `OpenSetMinHeap` moved to `src/game/navigation/openSetHeap.ts` so the fine A* and the macro search share one open set; no second heap, edge predicate, raster or route authority.
- **Corridor plus admissible bound.** The macro A* returns the set of macro cells the corridor crosses and an octile lower bound `LB` on any fine route between the endpoints. Any fine path projects onto a macro walk whose octile-weighted cost cannot exceed it, so `LB ≤ C*`.
- **Same kernel refines.** `portalRouteSteps` restricts `searchRouteSteps` to the corridor's cells (a region mask) and returns the refined route only when `cost ≤ LB + ε`; that inequality proves the refined route is globally optimal. Otherwise the unrestricted exact search finishes the request, so a loose corridor changes performance, never a price, and never certifies an unreachable. A blocked goal (`purpose: 'goal'`) keeps its stand-band search.
- **Ledger unchanged.** The corridor is another generator on the existing per-tick ledger job; its work is charged through the same slice/allowance path, and a job resumes across ticks. There is no second scheduler, timer or saved state.

**Measured (not a claimed speed-up).** On a 420×420 walled map with the only gap at the far row, start (10,210) → goal (410,210): the fine A* priced the route with 73,844 expansions (~118 ms); the macro corridor needed ~1.26 M charged work units and returned `LB = 578.85` against the exact fine cost `584.85`, so that fixture cannot certify and falls back. Macro work is therefore ~17× the fine search at this size, which is why the hierarchy is **gated off for current presets**: activation requires a grid of at least 400,000 cells (above the Huge preset's 283,515) plus a long trip, and `setPortalRouteForced(true)` is the documented test seam. The gate must be lowered only from a benchmark that shows the macro work below the fine work at the target scale.

**Verification.** `tsc -p tsconfig.app.json` clean; `npm test -- owners` and `check-ownership-changed.mjs` pass (0 missing owners); `check-function-overlap.mjs` 0 unresolved matches; `check-semantic-duplicates.mjs` 0 new/unreviewed groups (`PortalGraph.relaxGoal` reviewed distinct from `tickLayerRealtime.pushType`); `check-duplicate-code.mjs`, `check-source-guards.mjs`, `check-comments.mjs` and the strict import-cycle gate pass; `oxlint` clean; the full unit suite (486 files, 3,678 tests) passes, including the five new portal cases: lower bound never exceeds the exact cost (open and walled), a corridor is certified and used on open ground, a walled corridor falls back to the exact price, a sealed room stays unreachable, and a replaced grid drops the hierarchy.

**C's acceptance is now closed in §15.1:** the long-detour burst and the 1,000/2,000 population tiers are measured, and the benchmark that would justify lowering the activation gate was run and came out against the hierarchy, so the gate stays.

### 15.1 C acceptance measurements and verdict (2026-12-05)

Scratch harnesses under `tmp/` (gitignored, not committed), `npx tsx`, seed 12345.

**Hierarchy versus the one fine kernel on the real map.** Prepared Huge colony (Meadows, connected start), grid 615×461 = 283,515 cells; `getNavigationQuote` driven through the ledger with `setPortalRouteForced(true)` and the charged work read from `getNavigationTickWorkUsed`.

| Trip | Fine expansions | Fine ms | Corridor work (chunks) | Corridor ms | Certified | Ratio |
| --- | --- | --- | --- | --- | --- | --- |
| (30,30) → (575,421) | 25,334 | 57.2 | 155,264 (42) | 116.4 | no | 6.1× |
| (60,60) → (475,321) | 16,090 | 35.0 | 146,048 (24) | 80.0 | no | 9.1× |

Both priced exactly as the fine reference (713.12 and 536.64) because neither corridor certified, so the request paid the macro search *and* the unrestricted fine search. With the earlier 420×420 walled fixture the ratio was 17×. The cost is structural, not a tuning miss: a corridor of `c` chunks costs about nine work units per corridor cell to build, while the fine kernel explores a small multiple of the corridor's own area; and certification needs an octile lower bound within `ε` of the true optimum, which a sum of per-chunk octile bounds cannot reach once a detour exists. **C therefore fails its measured benefit gate and is not accepted into the active pipeline.** It stays behind the 400,000-cell activation gate, above every preset, and `tests/navigation.portalGraph.test.ts` now asserts that a Huge-sized grid records zero portal chunks and zero corridor routes.

**Long-detour burst** (`tests/navigation.longDetourBurst.test.ts`, 420×420 map whose only crossing is a 420-tile detour; 180 neighbourhood trips and 20 cross-wall detours requested in the same tick and re-asked every tick):

| Measure | Result |
| --- | --- |
| Requests priced | 200 / 200, every cost equal to the synchronous reference |
| Cheap trips | p95 in their own tick, worst case 1 tick |
| Long detours | p50 42 ticks, max 64 ticks (≈2.2 in-game hours) |
| Work per tick | max 12,000 = the allowance, zero overruns; 759,072 nodes total |
| Concurrent jobs | 20 |

**Population tiers** — `PERF_TICKS=40 PERF_WARMUP=8 PERF_SEED=12345 PERF_POPS=<tier> npx tsx scripts/perf-at-pop.ts`, current code (B applied, C gated off):

| Tier | Humans | Alive | avg | p50 | p95 | max | Throughput |
| --- | --- | --- | --- | --- | --- | --- | --- |
| City 100 | 100 | 1,404 | 14.17 ms | 13.08 ms | 26.26 ms | 31.66 ms | 70.6 ticks/s |
| City 500 | 500 | 1,806 | 15.28 ms | 12.91 ms | 43.79 ms | 46.09 ms | 65.5 ticks/s |
| City 1,000 | 1,000 | 2,305 | 27.97 ms | 25.00 ms | 55.70 ms | 74.87 ms | 35.8 ticks/s |
| City 2,000 | 2,000 | 3,304 | 59.99 ms | 53.78 ms | 112.43 ms | 163.31 ms | 16.7 ticks/s |

These are single-run figures on this sandbox with no before/after pair for the same tier, so they are recorded as the measured state, not as an improvement claim.

**Meter correction (§16.3).** The per-tick work figures above were read from a ledger that did not charge a search which finished inside its first slice, so cheap trips looked free. §16.3 fixes the meter and records the honest numbers; the D gate below is measured with it.

**Wide-plateau stall — found by the measurement, fixed on 2026-12-05 (§15.2).** The fine kernel expands the whole equal-cost plateau on long non-axis-aligned open routes: a 570×410 open trip on a 615×461 grid spent the entire 131,072-node cap without a price, while a pure diagonal of the same length took 571 expansions. Breaking priority ties at a fixed resolution and preferring the larger `g` collapsed that to 571 expansions at an identical cost, but on the walled burst it regressed service (11 of 200 requests stopped pricing, long-detour p95 178 ticks), so that tie-break stays out.

### 15.2 Wide-plateau stall fix (2026-12-05)

**Cause.** Any paved tile makes `pricedRoadMask` truthy, which scales the octile heuristic by the 1.5× road discount. That widens the set of cells with `f < C*` far past the fixed `SHARED_ROUTE_NODE_LIMIT` (131,072); the search hit the cap, `completeNavigationJob` added the request to `unresolvedNavigationRoutes`, and every later tick returned pending immediately, so the walker never priced. Measured on a 615×461 open grid with one irrelevant paved tile: 210,786 expansions to finish, versus 97,086 with no road; the fixed cap left it pending at 400 ticks.

**Fix.** `exactSearchNodeCap` sets the exact quote/cost search's ceiling to the grid's cell count (`max(131,072, cols × rows)`). Under a consistent heuristic A* expands each cell at most once, so a reachable goal is always popped before the ceiling and an unreachable one drains the frontier; the cap can no longer strand a reachable request. The ledger spreads the wide plateau across ticks under the existing 12,000-node allowance, the completed-route cache serves repeats, and D's shared field serves repeated goals.

**Verification.** `tests/navigation.plateauCap.test.ts` reproduces the stall and asserts the road-bearing trip prices at the exact no-road cost (706.952…) within the allowance, no tick exceeds 12,000 nodes, and two identical generations repeat the price. Ledger measurement: priced after 18 ticks, previously pending at 400. The greedy tie-break stays out.

## 16. Phase D execution record — shared destination fields (2026-12-05)

### 16.1 What changed

- NEW `src/game/navigation/destinationField.ts`: one bounded reverse Dijkstra from a destination. Each settled cell relaxes its predecessors with the **forward** predecessor-to-successor fine cost, stores only the settled distance and the legal successor, and reads a route by walking strictly cheaper successors, so a chain cannot loop. A finite window reports `windowReached`; only a drained frontier means the whole component is settled. It writes no entity, cursor or velocity.
- `pathfinding.ts`: a destination is promoted once **8 distinct live start cells** (refreshed within 32 ticks, deterministic stalest-first eviction) ask for the same exact single-cell goal on the same grid generation at 32+ octile tiles. One field per `grid generation + goal cell`; promotion drops that destination's per-start jobs so the field is the sole owner; the field advances on the same per-tick allowance (512 per pass, round-robin with jobs); at most 4 fields are retained (25,000-cell window each, least-recently-served eviction). An unsettled start is pending while the field grows, definitively unreachable once the frontier drained, and falls back to the exact per-start owner when the window filled (that destination is not re-promoted on the same generation).
- Ledger accounting fix (Phase B defect found by the D measurement): `advanceNavigationJob` charged only yielded slices, so a search that finished inside its first slice charged **zero** work and the stated per-tick allowance could be exceeded silently. `SearchWork` now counts expansions and the ledger charges them, including the portal macro search's own reported work.
- `pathfindingMetrics.ts`: `destinationFieldAnswers` counts requests answered by a field (priced or proven unreachable), on the existing flush.

### 16.2 Correctness (tests/navigation.destinationField.test.ts)

- Settled costs equal the synchronous fine kernel within 1e-6 on a walled map for 120 distinct starts; every successor step is a legal adjacent step with no corner cut, ends at the goal, and the chain cost equals the settled distance.
- Sliced advancement (7 entries per call) equals the unsliced field cell for cell — a slice boundary changes no verdict.
- A finite window fills without claiming the unknown cells are unreachable; a sealed component proves unreachable only after its frontier drains.
- 5 walkers, or two goals with 6 walkers each, never promote; a window-limited field retires and every request is still priced exactly by the per-start owner; `resetPathGridCaches` drops every field.
- Two identical generations repeat every price and route exactly; every tick stays inside the 12,000-node allowance.

### 16.3 Measured benefit (honest meter, `npx tsx`, walled fixture, goal across the wall)

| Walkers | Map | Per-start expansions | Field work | Saved | Answers |
| --- | --- | --- | --- | --- | --- |
| 60 (short ~20-tile trips) | 60×60 | 2,310 | 2,310 (no field: below the 32-tile gate) | 0% | 0 |
| 8 | 60×60 | 13,897 | 6,966 | 50% | 8 |
| 16 | 60×60 | 27,418 | 6,966 | 75% | 16 |
| 60 | 60×60 | 101,154 | 6,966 | 93% | 60 |
| 120 | 60×60 | 202,407 | 6,966 | 97% | 120 |
| 240 | 60×60 | 402,901 | 10,001 | 98% | 238 (2 short trips keep their own search) |
| 500 | 100×100 | 2,258,896 | 13,680 | 99% | 500 |

The field's cost is bounded by the reachable window, not by the number of walkers, so the saving grows with demand; the promotion threshold of 8 is the first measured point that pays (50%).

### 16.4 Acceptance verdict

D is accepted into the active pipeline: exact price parity, legal loop-free routes, deterministic replay, bounded memory (4 × 25,000 cells), no field for short trips or small/incompatible demand, and a measured net reduction from 8 walkers upward. The corrected meter also re-baselines the long-detour burst: 180 cheap trips are now priced by tick 3 (p95) instead of tick 0, because their expansions are charged; long detours stay within 68 ticks of the 96-tick bound.

## 17. Final review audit and static write-through cutover (2026-12-05, HEAD `4a36d06a`)

### 17.1 Implementation-entry, lifecycle and reset audit against current HEAD

| Boundary | Entry point checked now | Verdict |
| --- | --- | --- |
| Tick ledger open/close | `gameTick` opens `beginNavigationTick(state.tick)` and closes in `finally`; a paused or destroyed tick returns before opening | ✓ |
| Ledger spend | `runWorldTick` calls `advanceNavigationTick()` once, before the metrics flush | ✓ |
| Live route demand | `getNavigationQuote`, `findRouteCostOutcome`, `routeToBlockedGoal`, `steerWithPath` register on the ledger inside a tick; `getRouteObstruction` and previews run their own bounded search | ✓ |
| Reset on grid replacement | `setCurrentPathMap` clears the waypoint cache and navigation state when the grid identity changes | ✓ |
| Test seam | `resetPathGridCaches` clears grids, jobs, fields, the scratch pool and the current grid | ✓ |
| Load / worker handoff / rollback | `hydrateWorldRuntimeCaches` drops every derived grid; `applySimPrep` now drops the spatial grids too, because the rollback payload carries cloned entity objects | ✓ fixed this turn |
| Portal graph cache | `portalGraphs` is a WeakMap keyed by grid shape, so a new grid cannot read an old graph | ✓ |
| Static grids | write-through membership; see §17.2 | ✓ |

### 17.2 What changed

- `syncEntitySpatialGrid` gained a `static` mode: a reused grass/tree grid is no longer rescanned, while a layout change still rebuilds. The mobile and social grids keep the per-tick reconcile.
- `syncSpatialGridEntity` now removes a dead entity from every grid. It previously only seated live matches, so the per-tick reconcile was the only remover — that is what made the cutover unsafe.
- `unindexLivingEntity` is the one live-index retirement: dead, out of the id map, out of every grid. `clearTreesUnderFootprint` uses it; the disaster killer already called it (that path is dormant while `HOSTILE_WEATHER_ENABLED` is false, and is covered through the retirement owner's test).
- `applySimPrep` drops the four derived grids after restoring cloned entities, so a rollback cannot leave grids pointing at detached objects.
- `assertSpatialGridInvariants` also validates the tree grid.
- Static writer inventory after the cutover: spawn through `pushNewEntity` (ctx grids); grass death through `markGrassDead` + `syncEntityGrids` (both callers); tree death through the shared retirement; worldgen and blueberry spawns precede the first build; every world replacement drops the grids and rebuilds.

### 17.3 Verification

| Check | Result |
| --- | --- |
| `tests/spatialGrid.lifecycle.test.ts` | PASS 6/6 |
| `tests/spatialGrid.staticCutover.test.ts` (new: shared retirement, building clears the trees under its footprint, static re-sync keeps owner membership) | PASS 3/3 |
| Navigation suite (`tickBudget`, `destinationField`, `portalGraph`, `plateauCap`, `longDetourBurst`, `sharedRoutes`, `domainIntegration`, `adaptiveSpatialQuery.earlyStop`) | PASS 46/46 |
| Worker/save/replay set (`workerMainThread.parity`, `workerHandoff.state`, `workerBoundary.closure`, `simPrep.rollbackClosure`, `simPrep.rollbackFields`, `workforce.deferredCommuteRetry`, `workforce.persistentCommute`, `virtualPlayer`, `saveLoad.commuteGrid`, `gameTick.layerOrder`, `buildingPlacement.chronicle`, `hostileWeather.disabled`, `renderer.frameOwnership`) | PASS 144/144 |
| `npm test -- standard` (check, owners, semantic overlap, duplicates, strict cycles, dup, types, lint; 490 files / 3,693 tests) | PASS |
| `npm test -- owners`, `npm test -- semantic` | PASS — every function owned, 0 unresolved overlaps |
| `npm run build` (call graph, overlap gate against `origin/main`, node types, Vite bundle) | PASS |
| `npm test -- invariant-test` (360 days / 103,680 ticks, seed 12345) | PASS — no invariant violations |
| `SPATIAL_GRID_INVARIANT=on npm test -- colony-integration` (45-day bot-driven producer run plus persisted-bytes/RNG parity) | PASS 2/2; a scratch check confirms the flag really throws on a missing live grass, so the run exercised the grid invariant every tick |
| Preview: fresh colony from the intro, canvas visible, clock 08:00 → 09:00, resources move | PASS — 0 console errors, 0 failed requests |
| Seeded static-sync measurement (`npx tsx`, Huge 6144×4608, 300 ticks) | reconcile 0.3119 ms/tick → static 0.0004 ms/tick at worldgen (105 grass, 2,990 trees); 0.8362 → 0 ms/tick at a mature 4,000 grass + 3,000 trees |
| Seeded colony harness `PERF_TICKS=40 PERF_WARMUP=8 PERF_SEED=12345 PERF_POPS=250` | avg 8.93 ms, p50 7.72, p95 17.46, max 26.26, 112.0 ticks/s, `deltaHash 9448a708d0f2c151` — recorded as the current state, not an improvement claim |
| Registers / changelog / bug reports | `OWNERSHIP_OVERVIEW.md` grid and entity-id rows updated; `decisionRegistry.ts` unchanged (grid membership is not a gameplay decision); one changelog line; no bug report (no user-visible defect proven; the stale-index paths are covered by tests) |

**Remaining:** final merge acceptance only.
