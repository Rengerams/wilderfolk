# Wilderfolk v0.6.5.2 — Feature Implementation Roadmap

**Target version:** 0.6.5.2  
**Updated:** 1 January 2027

**Status on [main at cc612b3](https://github.com/Rengerams/wilderfolk/commit/cc612b3fdc798e039831fa86155c3b8699d49025)** — Two goals carry forward to [0.6.5.3 — The Living Town](roadmap_V.0.6.5.3.md). Large colonies still need faster simulation and more responsive controls ([#313](https://github.com/Rengerams/wilderfolk/issues/313), §17). Families still need reliable housing, food and heating as the settlement grows ([#314](https://github.com/Rengerams/wilderfolk/issues/314), §20).

**Release scope** — The 0.6.5.2 release change ([#308](https://github.com/Rengerams/wilderfolk/pull/308)) merged before the remaining feature work ([#310](https://github.com/Rengerams/wilderfolk/pull/310)). This roadmap includes both. The [changelog](CHANGELOG.md) records #310 and subsequent fixes under 0.6.5.3 (unreleased). The application version remains 0.6.5.2.

**Purpose:** record which gameplay features have been implemented and which feature scope remains open. This is **not** an implementation plan, test checklist or release-verification log.

**Acceptance policy** — A checked item means the implementation has merged into `main`. An unchecked item identifies remaining work. See the [merged feature register](#21-merged-feature-implementation-register) for representative PRs and code owners.

## Version 0.6.5.2 — merged feature overview

### Merged and implemented

- [x] **Housing and family lifecycle:** ordered housing ownership, custody, reserved beds, fixed 20-bed leader home and linked annex ([#40](https://github.com/Rengerams/wilderfolk/pull/40), [#56](https://github.com/Rengerams/wilderfolk/pull/56)).
- [x] **Raids and rivals:** strategic world-map settlements, six-hour battles, persistent casualties, surrender choices, recovery, destruction and civic merit ([#58](https://github.com/Rengerams/wilderfolk/pull/58)).
- [x] **Roads, walls and navigation:** continuous drag construction/demolition, junctions, gates, collision, entrance snapping, terrain-based path costs and road speed ([#59](https://github.com/Rengerams/wilderfolk/pull/59), [#65](https://github.com/Rengerams/wilderfolk/pull/65), [#66](https://github.com/Rengerams/wilderfolk/pull/66)).
- [x] **Watchtowers — simulated, passive defense:** buildable Watchtowers provide +15 barricade strength each (+27 after forged Tower Ballistae) and can be built by the Virtual Player. The former on-map raider detection is retired with strategic-only warfare; no active tower firing or real-time combat (`defenseStructures.ts`, `virtualPlayer.ts`, [#165](https://github.com/Rengerams/wilderfolk/pull/165)).
- [x] **Indoor presentation:** hide settlers who are physically inside buildings while maintaining their simulation activity ([#60](https://github.com/Rengerams/wilderfolk/pull/60)).
- [x] **Human needs and food systems:** separate persistent nutrition/rest/stamina, real meals and sleep, workforce and automated farm adjustments ([#62](https://github.com/Rengerams/wilderfolk/pull/62)).
- [x] **Distinct biomes and map presets:** terrain-based habitats, consistent rivers/scenery, original-site production bonuses and generator compatibility ([#63](https://github.com/Rengerams/wilderfolk/pull/63)).
- [x] **Reduced simulation copying:** fewer whole-world copies, smaller unchanged-history worker deltas and rollback profiling ([#64](https://github.com/Rengerams/wilderfolk/pull/64)).
- [x] **Canonical engineering ownership:** consolidate duplicate aliases and remove obsolete compatibility-only facades ([#67](https://github.com/Rengerams/wilderfolk/pull/67), [#68](https://github.com/Rengerams/wilderfolk/pull/68)).
- [x] **Situational wartime morality:** surrender, mercy, tribute and razing affect standing in context rather than assigning universal moral rewards ([#70](https://github.com/Rengerams/wilderfolk/pull/70)).
- [x] **Workforce performance:** reuse staffing indexes and avoid unnecessary reassignment passes ([#71](https://github.com/Rengerams/wilderfolk/pull/71)).
- [x] **Natural riverbanks and forest groves (terrain v3):** riparian transitions, flow-shaped river footprints and biome-weighted vegetation ([#73](https://github.com/Rengerams/wilderfolk/pull/73)).
- [x] **Build workflow maintenance:** repair GitHub Actions dependency lockfile and npm caching setup ([#74](https://github.com/Rengerams/wilderfolk/pull/74)).
- [x] **Food-chain autoplayer:** curb nonessential housing during deficits, improve staffed food-production upgrades, and select feasible Greenhouses, Fishing Spots, Hunting Spots and Farms ([#72](https://github.com/Rengerams/wilderfolk/pull/72)).
- [x] **River surface effects:** flow-aligned water glints, localized waterfall whitewater and varied sediment banks ([#75](https://github.com/Rengerams/wilderfolk/pull/75)).
- [x] **Richer terrain relief:** ridge/valley shading, exposed rock materials and terrain-grounded vegetation ([#76](https://github.com/Rengerams/wilderfolk/pull/76)).
- [x] **2.5D ground mesh:** cached raised terrain chunks, terrain-aligned objects and inverse pointer picking; older save projections stay intact ([#77](https://github.com/Rengerams/wilderfolk/pull/77)).
- [x] **Continuous ecotones and licensed nature art:** smoothly blended biome materials and vegetation with bundled, credited sprites for world generation v4 ([#79](https://github.com/Rengerams/wilderfolk/pull/79)).
- [x] **Silo expansion on storage pressure:** build additional Silos when food storage reaches 90% occupancy, without treating food shortages as a reason for expansion ([#81](https://github.com/Rengerams/wilderfolk/pull/81)).
- [x] **Food-first workforce protection:** preserve staffed food producers, allow transferable Quarry surplus and keep the Virtual Player's donor rule consistent with actual staffing ([#82](https://github.com/Rengerams/wilderfolk/pull/82)).
- [x] **Illustrated strategic world map:** the New Frontier illustration, stable settlement markers and marching overlays are integrated into the in-game map ([#84](https://github.com/Rengerams/wilderfolk/pull/84)).
- [x] **Terrain v4 river effect parity:** flow-aligned river surface details also render in v4 terrain, not just v3 ([#86](https://github.com/Rengerams/wilderfolk/pull/86)).
- [x] **DNA phase A — shared trait catalog:** all fourteen traits have contextual benefits and drawbacks evaluated by one deterministic, bounded, read-only owner ([#85](https://github.com/Rengerams/wilderfolk/pull/85)).
- [x] **DNA phase B — live work, school and danger effects:** the catalog now influences production, construction, schooling, research, apprenticeships, militia, hunting, pursuit, escape and work stamina; legacy settlers get deterministic DNA backfill ([#90](https://github.com/Rengerams/wilderfolk/pull/90)).
- [x] **DNA phase C — exact social/family/civic parity cutover:** feuds, workplace banter, courtship, married/youth conception, civic prisoner reactions and spousal grief now use the single catalog/evaluator; legacy gameplay numbers and seeded decision owners are preserved ([#97](https://github.com/Rengerams/wilderfolk/pull/97)).
- [x] **Human dialogue trees — single pipeline (phases A–D):** typed JSON 1.3 event/solo-pair routing, one chat-state owner, domain cutovers, worker bank parity and legacy selector removal; merged PR [#93](https://github.com/Rengerams/wilderfolk/pull/93). The Spotlight staged overlay was subsequently merged in PR #91.

- [x] **The Look — juvenile Spotlight Lore:** rare weekend performance with 6–10 real adult male singers, a juvenile heroine, canonical JSON dialogue, cinematic reveal, instrumental soundtrack, two seven-second poses, camera follow, applause, Skip and state restoration (merged [#91](https://github.com/Rengerams/wilderfolk/pull/91)).

### Additional implementation since the previous roadmap inventory

- [x] **Career and education system:** witnessed career days and descriptive milestones, shared vocational aptitudes, actual school attendance and reachable school assignment (§§11, 16).
- [x] **Automatic staff policy and duty schedules:** configurable workforce priorities, persistent jobs, hospital/prison rotations, ordinary and venue hours, witnessed workday settlement (§§18, 20).
- [x] **Household reconciliation, supervised lodging and child life:** family reunion, size-aware shared housing, seeded orphan adoption, stable school/work commutes, supervised hotel stays and preschool schedule (§22).
- [x] **Valley ecology and animal care:** live staged ecological stress and recovery, grazing accounting, tamed-animal rations (§§15, 20).
- [x] **Market-centered trade, civic life and expanded story events:** trade carrier identity, rewards and market hub, election buildup and merit, Invention Fair demonstration, relationship reporting (§22).
- [x] **Navigation, save/worker and large-colony performance:** shared resumable routes, spatial membership, indexed assignments, confirmed worker recovery and compatibility independent of release version (§17).
- [x] **Auto-play reachable producers:** material shortage repair and actual travel constraint, with adult-based industrial scaling labels (§20).
- [x] **Fishing Spot shore access:** new placements require a walkable approach, existing blocked posts release active fishers without demolishing docks, and staffing explains inaccessible sites ([#307](https://github.com/Rengerams/wilderfolk/pull/307)).
- [x] **Player-facing inspection:** family/education/workforce views, route reasons and actual staffing/policy/schedule impact (§18).

## 1. Warfare design goals — implemented

- [x] Raids produce persistent casualties, losses, reports and consequences rather than only resource deductions.
- [x] A lost defense need not destroy the village; defeated settlements can recover.
- [x] An outgoing victory never automatically razes its rival; the player chooses its fate.
- [x] War remains **simulation-only**. No real-time fighting, projectile-firing towers or tactical minigame is planned.

## 2. Raid lifecycle and strategic rivals — implemented

- [x] Incoming raid warning, preparation, defense choices and six-game-hour combat phases.
- [x] Outgoing march, engagement, six-game-hour battle and return, including reserved soldiers and durable midpoint casualties.
- [x] Raid phases and outcomes are recorded in the **ordinary Chronicle event log** as well as supplemental battle reports, with one resolved result across reloads.
- [x] Up to **six strategic settlements total** (friendly and hostile combined) on the **world map only**. Founding opportunities begin on colony day 10, recur every 30 days and require six living player settlers; older saves above the cap remain intact.
- [x] The in-game New Frontier map uses an illustrated background, stable positions for settlements, interactive rival selection and visible march routes ([#84](https://github.com/Rengerams/wilderfolk/pull/84)).
- [x] Cancelled expeditions and razed rivals release deployed troops; peace clears war state.

## 3. Battle outcomes, village survival and recovery — implemented

- [x] Distinct defended, costly, lost and devastating outcomes; battle outcome is separate from village survival.
- [x] Destruction is conditional on razing intent, overwhelming force, failed last resistance and insufficient remaining shelter/defenses — **not strength ratio alone**.
- [x] Survivors, damaged buildings, food shortages and repair needs persist through a recovery state. A seven-day raid-protection interval limits immediate repeat attacks.
- [x] Persisted terminal state stops the simulation, preserves saves and offers final-state export, Chronicle, a new village or main menu.
- [x] Terminal screen includes the last recorded battle leader (or an explicit unavailable fallback), reached Chronicle chapters and up to five saved historical highlights, alongside existing outcome and export controls.

## 4. Victory decisions for a defeated rival — implemented

- [x] Persistent pending decision after a successful outgoing raid: **Withdraw / mercy**, **one-time tribute**, or **Raze settlement**.
- [x] Razing requires a separate confirmation, removes the rival once and cancels its pending events. Mercy and tribute leave it alive with distinct truces and consequences.
- [x] The battle report shows player/enemy losses and surviving rival population before a fate decision.
- [x] Separate raze confirmation describes permanent removal, the death of all remaining inhabitants (no refugees or released survivors), and possible diplomatic reactions by witnesses, without moral judgement.

## 5. Valley diplomacy and consequences — implemented

- [x] Persistent **trust, fear and grievance** memory; nearby witnesses react to a settlement's fate.
- [x] Mercy, tribute and razing affect diplomatic relations, future hostility/raid timing and civic responses.
- [x] Effects depend on context and the village population; neither mercy nor razing receives a universal moral reward or penalty.
- [x] Repeated low-risk victories cannot farm unlimited leadership merit.

## 6. Live raid reports and casualties — implemented

- [x] Live event commentary for both sides, with stable records for confirmed casualties.
- [x] Named **village dead in green** and **enemy dead in red**, also identified in text.
- [x] Abstract/off-map enemy losses are shown as counts; no invented enemy names or prisoners.
- [x] Historical battle reports include losses, damaged buildings, stolen supplies and leadership merit.
- [x] Only player villagers occupy the player's graveyard. Existing saves with enemy memorial history preserve the history without using player grave capacity.

## 7. Leadership merit — implemented

- [x] Battle merit is assigned at resolution to the leader who served during the battle, with no retroactive credit to a successor.
- [x] Significant defenses award up to **+60** merit; successful credible offensive raids award **+15 to +30**, while major failed defenses and reckless losses can reduce merit.
- [x] One award per raid ID, a 30-day repeat-victory cooldown per rival and a bounded total election contribution.
- [x] Civic reactions to a settlement's fate are situational rather than automatic approval or condemnation.

## 8. Warfare integration — implemented

- [x] The existing simulation owners handle raids (`frontierCombat.ts`), recovery and diplomatic memory (`raidAftermath.ts`), world-state persistence, and the game UI.
- [x] Save/load and worker state preserve relevant pending decisions, casualties, recovery and scoring. A terminal outcome cannot restart simulation through ordinary actions.

## 9. Raid feature implementation status

- [x] **Expanded final-settlement report:** last recorded leader, Chronicle chapters and retained historical highlights (§3); merged PR [#89](https://github.com/Rengerams/wilderfolk/pull/89).
- [x] **Clearer raze confirmation:** permanent rival removal and contextual diplomatic reactions (§4); merged PR [#89](https://github.com/Rengerams/wilderfolk/pull/89), subsequently revised to the current extermination outcome in `frontierCombat.ts` and `RazeConfirmation.tsx`.
- [x] Strategic rivals, six-hour raids, player choice, aftermath, recovery, terminal defeat, diplomatic memory and leadership merit are in merged PR [#58](https://github.com/Rengerams/wilderfolk/pull/58).
- [x] Civic wartime decisions were extended in merged PR [#70](https://github.com/Rengerams/wilderfolk/pull/70).

## 10. Warfare scope boundary

The raid overhaul is an implemented **aggregate simulation**, not a tactical battle system. Existing Watchtowers contribute passive barricade defense; the old village-map raider detection is not part of the current strategic-only system. Active turret fire, projectile combat, manual combat and physical siege minigames are **not planned**.

## 11. DNA aptitudes — fourteen inherited dimensions implemented

**Design:** [Genetic aptitudes and personality overhaul](docs/plans/genetic-aptitudes-personality-overhaul-2026-11-02.md) · **Implemented architecture:** [DNA aptitudes architecture](docs/architecture/DNA_APTITUDES_ARCHITECTURE.md). Every PR must update both ownership registries and follow [the bug-report protocol](docs/bug_report/readme.md).

- [x] **Fourteen inherited aptitude dimensions** replace the old three-of-fourteen labels: one genome per settler, a seeded founder draw, biological allele inheritance and a deterministic old-save backfill with no Lucky locus.
- [x] **Every dimension has an upward and a downward weight** in one signed activity registry, and both directions are reachable in live owner decisions. Property tests prove every generated settler has at least one buff and one debuff, so no DNA set is universally superior.
- [x] **One bounded evaluator** drives production/construction crews, apprenticeship training, school credits and research, on-shift labour, hunting/pursuit/flight, individual militia defence, friendship/reconciliation/feud friction, courtship, workplace company, grief recovery and civic voices. Conception is deliberately non-genetic: the old inherited Lucky ×1.15 rule is retired, but the acquired lucky mark still provides a bounded nudge via the canonical conception activity.
- [x] **The inspector** shows all fourteen aptitudes, three derived highlight descriptors and the same per-activity effects the simulation uses; the retired labels are not a second genetics source.
- [x] **Personal marks** — lucky, pretty, scarred and sickly are born once or earned from a survived raid or a rare windfall, never inherited, and feed the same activity evaluator; the inspector lists them beside the aptitudes.
- [x] **Whole-life DNA extension:** contextual social, quiet and outdoor leisure; eligible parental company; adult romantic temptation and remembrance of deceased family using durable genealogy. Existing grief, life-cycle and relationship owners remain authoritative ([#310](https://github.com/Rengerams/wilderfolk/pull/310)).
- [x] **Vocational aptitude and career experience:** job-specific inherited factors are shared by reachable hiring, apprenticeship choice, earned skill growth and crew output; actual experience provides a descriptive history and tie-break, not permanent career locking ([#259](https://github.com/Rengerams/wilderfolk/pull/259), `careers/workerFit.ts`, `careers/careerHistory.ts`).

## 12. Raid prisoners — removed

- [x] **12.1 Enemy captivity removed:** the enemy war-captive subsystem (`captureRaidPrisoners`, POW
  decisions, custody records and their save fields) was deleted because capture was unreachable: no
  rival-faction humans are ever spawned. Abstract off-map losses still never invent prisoners or names.
- [x] **12.2 Player imprisonment retained:** jailing for scandals, prison guards, sentences, escapes and
  release continue through the existing player prison owner.
- [x] **12.3 Civic consequences retained:** mercy, tribute and razing still drive situational community
  reactions through `raidAftermath.applyWarCommunityReaction`; no execution/release choice exists.

## 13. Roads, walls and towers — implemented core

- [x] **13.1 Construction:** drag-to-build roads and walls, geometry-aware joins, demolition, bridges, gates, entrance snapping and appropriate resource/collision rules ([#59](https://github.com/Rengerams/wilderfolk/pull/59), [#65](https://github.com/Rengerams/wilderfolk/pull/65), [#66](https://github.com/Rengerams/wilderfolk/pull/66)).
- [x] **13.2 Travel and access:** real road surfaces affect pathfinding and travel speed; gates, bridges and terrain affect routes.
- [x] **13.3 Visuals:** connected infrastructure geometry, previews and compatible terrain rendering.
- [x] **13.4 Watchtowers:** passive **+15** barricade strength each (**+27** with forged Tower Ballistae); the Virtual Player can construct them. No current local raider-detection owner remains.
- [x] **13.5 Combat boundary:** walls/gates/towers contribute to simulated defense, not active attacks.
- [x] **13.6 Persistence:** infrastructure remains compatible with existing save data.

## 14. Districts and neighbourhood identity — implemented

- [x] Editable residential, farming, industrial, civic, defensive and mixed districts; draw, name, inspect, locate and preview boundary changes; retain boundaries in saves ([#310](https://github.com/Rengerams/wilderfolk/pull/310)).
- [x] District-level population, workplace, school, local amenities, actual route and access verdicts, present predators and assigned defense, happiness and neighborhood building mix; compatible opt-in auto-play expansion priority retains lawful fallback ([#310](https://github.com/Rengerams/wilderfolk/pull/310)).

## 15. Seasons, ecology and local emergencies — implemented

- [x] Seasons and seasonal simulation effects remain implemented. Weather is selected once per colony day and presentation reuses cached weather/daylight state ([#276](https://github.com/Rengerams/wilderfolk/pull/276)).
- [x] **Live valley ecology** is enabled (`ValleyEcology.ENABLED = true`): stable, strained, damaged and collapse stages reflect grazing, predators, overhunting and footprint pressures, with warning/recovery hysteresis, yield and illness effects and save migration. Wildlife metabolism, grazing and ecology updates share authoritative inputs ([#240](https://github.com/Rengerams/wilderfolk/pull/240), `ecologyStage.ts`, `dailyEcology.ts`, `gameConstants.ts`). This is not the disabled disaster system.

**Scope** — Local emergencies run independently of the legacy global disaster system. Global floods, plagues, tornadoes and earthquakes remain disabled (`HOSTILE_WEATHER_ENABLED = false`).

- [x] Seasonal preparedness view for recorded food flow/reserves, actual heating and storage costs, assignable shelter and critical stock reserves ([#310](https://github.com/Rengerams/wilderfolk/pull/310)).
- [x] Rare local storm and road damage, preventable drought fires and paid recovery priority through existing repair mechanisms ([#310](https://github.com/Rengerams/wilderfolk/pull/310)). The bounded medical-pressure advisory uses real ecological risk, observed household care demand and inadequate existing coverage to temporarily prioritize lawful healthcare staffing and hospital access; measured or projected food shortages take precedence. No diagnosis or fabricated infection is inferred.

## 16. More meaningful professions, education and career paths — implemented core

**Codebot implementation:** [Executable DNA + career PR tickets A–E](docs/plans/personality-career-codebot-tasks-0.6.5.2.md). Shared trait evaluation, separate bounded career-history owner; no aliases or re-exports.

- [x] Existing school-age rules, age-18 adulthood, job skills, employment and selective apprenticeship mechanics remain the foundation.
- [x] Schooling, research and apprentice skill gain apply contextual DNA factors through the shared evaluator ([#90](https://github.com/Rengerams/wilderfolk/pull/90)); school attendance, graduation and apprenticeships reconcile with the actual age and job rules ([#198](https://github.com/Rengerams/wilderfolk/pull/198), [#199](https://github.com/Rengerams/wilderfolk/pull/199), [#204](https://github.com/Rengerams/wilderfolk/pull/204), [#254](https://github.com/Rengerams/wilderfolk/pull/254)).
- [x] **Persistent adult career history:** witnessed work at a matching completed workplace credits at most one day per profession and settled day; milestones are Practiced (15), Experienced (60), Master (180) plus actual apprenticeship completion. Tiers describe history, not an automatic production bonus. Unverified construction work is not invented as a career receipt, and old saves do not gain fabricated experience (`careers/careerHistory.ts`, `careers/careerProgression.ts`, `dailyWorkAttendance.ts`).
- [x] **Vocational fit** derives from the existing genome; the canonical projection combines skill, aptitude, credited days and optional reasons. Reachable hiring ranks quarter-hour commute bands before fit and tie-breaks, while apprenticeship and work output consume the same factor. Existing employment is retained in normal automatic assignment; apprenticeships are selective, not mandatory ([#126](https://github.com/Rengerams/wilderfolk/pull/126), [#259](https://github.com/Rengerams/wilderfolk/pull/259), [#299](https://github.com/Rengerams/wilderfolk/pull/299)).
- [x] **School access and education totals:** ages 6–17, weekdays 09:00–15:00, teacher present, with a baseline half-day of witnessed attendance for credit adjusted by the learning aptitude. Education tiers at 120/135/150 credited days; staffed school capacity and reachable vacancies determine enrollment under the shared two-hour limit. Invalid/impossible assignments are repaired and the dashboard exposes education totals ([#242](https://github.com/Rengerams/wilderfolk/pull/242), [#254](https://github.com/Rengerams/wilderfolk/pull/254), [#302](https://github.com/Rengerams/wilderfolk/pull/302), `education.ts`).
- [x] The Personality & Career inspector exposes actual skill, aptitude reasons, work history and tiers, and the staff/school panels explain availability and blockers. The inspector is not a full historical hiring-decision trace (`PersonalityCareerDetails.tsx`, `education.ts`).
- [x] **Further progression and explainability:** witnessed construction-career receipts; eight productive trade specializations, plus actual doctor treatment, official civic service and specialist-taught education bonuses. Recorded automatic hires display actual rank factors, route verdicts and bounded observed alternatives; a current vacancy preview shows eligible/rejected/pending candidates. Old or unobserved decisions are not reconstructed ([#310](https://github.com/Rengerams/wilderfolk/pull/310)).

## 17. Simulation performance and large-colony scalability — implemented core; further scaling open

- [x] Reduced world-state copies and unchanged worker history transfers ([#64](https://github.com/Rengerams/wilderfolk/pull/64)).
- [x] More efficient workforce indexes and fewer redundant reassignment passes ([#71](https://github.com/Rengerams/wilderfolk/pull/71)).
- [x] Existing adaptive radius queries and centralized world runtime-cache rebuild/invalidation are implemented (`adaptiveSpatialQuery.ts`, `worldRuntimeCaches.ts`); this does not complete the further large-colony work below.
- [x] **Shared navigation and commute authority:** jobs, schools, optional household moves, construction/auto-play placement and settler travel use actual route evidence. Routes pending calculation are not treated as reachable; new work and school assignments obey the two-hour cap ([#127](https://github.com/Rengerams/wilderfolk/pull/127), [#305](https://github.com/Rengerams/wilderfolk/pull/305), `commuteReach.ts`, `pathfinding.ts`).
- [x] **Bounded route processing:** one resumable, shared per-tick route ledger (24,000 node allowance), reuse identical requests and shared destination fields, deferred pending jobs resume fairly, and indexed spatial-grid membership supports inexpensive updates. Portal hierarchy exists but is gated to maps larger than current presets or test forcing; it is not a generally deployed speed-up ([#281](https://github.com/Rengerams/wilderfolk/pull/281), [#286](https://github.com/Rengerams/wilderfolk/pull/286), `pathfinding.ts`, `navigation/destinationField.ts`, `spatialGrid.ts`).
- [x] **Reduced repeated work:** event/roster-triggered occupancy and relationship repair, indexed kin and workforce candidate searches, reusable household/relocation contexts, protected existing commute improvements, cached terrain/weather/minimap, and write-through grass/tree membership ([#264](https://github.com/Rengerams/wilderfolk/pull/264), [#276](https://github.com/Rengerams/wilderfolk/pull/276), [#281](https://github.com/Rengerams/wilderfolk/pull/281), [#287](https://github.com/Rengerams/wilderfolk/pull/287), [#304](https://github.com/Rengerams/wilderfolk/pull/304)).
- [x] **Worker/save scalability:** changed-only history/profile/entity deltas, stable render buffers, authoritative in-place worker commands, confirmed-state watchdog recovery without repeating unconfirmed commands, and versioned save-format compatibility ([#187](https://github.com/Rengerams/wilderfolk/pull/187), [#265](https://github.com/Rengerams/wilderfolk/pull/265), [#285](https://github.com/Rengerams/wilderfolk/pull/285), `simWorker/GameWorkerHost.ts`, `saveSchema.ts`, `simBuffers/simDelta.ts`).
- [x] Additional scaling: stable counting-based render overflow, impossible blocked-origin child-search preflight, prepared grid reuse and newcomer-only recruitment instead of whole-colony optimization ([#310](https://github.com/Rengerams/wilderfolk/pull/310)). Corrected portal ledger accounting; supported-preset activation remains off because real route-work benchmarks show large regressions. See [measurements](docs/plans/recruit-and-portal-scaling-2026-12-26.md).
- [ ] **Large-colony responsiveness** ([#313](https://github.com/Rengerams/wilderfolk/issues/313)). Reduce simulation, routing and worker delays so players can select residents, filter lists and inspect the map while 2,000 or more residents are active. Keep actual travel costs, fair route retries and the two-hour commute limit.

[PR #315](https://github.com/Rengerams/wilderfolk/pull/315) caches diagonal clearance on stable navigation grids. [PR #318](https://github.com/Rengerams/wilderfolk/pull/318) indexes residents once per housing snapshot. The housing check runs faster, but the effect on slow simulation ticks, worker replies and browser responsiveness remains unverified.

## 18. Player tools and explainability — implemented

- [x] The settler inspector already shows current activity, schedule, destination and work/blocked reasons (`SelectedEntityPanel.tsx`, `humanStatus.ts`).
- [x] A severity-ranked priority strip provides clickable action links for urgent colony needs (`priorityAlerts.ts`, `AlertBar.tsx`); council filters can hide noncritical categories but never critical alerts ([#310](https://github.com/Rengerams/wilderfolk/pull/310)).
- [x] **Concrete explanations already available:** staffing shows eligible idle adults and potentially reachable candidates rather than a list of unavailable IDs; school summaries explain enrollment, teacher and two-hour access blockers; movement identifies routes, detours and obstacles; job and residence IDs can be highlighted; food and housing alerts read canonical ledgers ([#217](https://github.com/Rengerams/wilderfolk/pull/217), [#298](https://github.com/Rengerams/wilderfolk/pull/298), [#302](https://github.com/Rengerams/wilderfolk/pull/302), `movementExplanation.ts`, `education.ts`, `priorityAlerts.ts`).
- [x] **Policy and schedule tools:** player-selectable workforce presets and sector priorities; editable ordinary work, tavern and hotel hours with read-only assigned-workplace/worker impact previews (not forecasts of attendance or output) ([#169](https://github.com/Rengerams/wilderfolk/pull/169), [#189](https://github.com/Rengerams/wilderfolk/pull/189), `workforcePolicy.ts`, `scheduleFeedback.ts`).
- [x] **People and colony inspection:** searchable citizen/family list, generation-linked family tree including retained deceased relatives, live home/work highlighting, friendship/feud and career details, authoritative dashboard education/work/needs/resource totals and village portrait (`PopulationPanel.tsx`, `FamilyTreeWindow.tsx`, `SelectedEntityPanel.tsx`, `PersonalityCareerDetails.tsx`, `villagePortrait.ts`).
- [x] A consolidated cross-system **Why is this happening?** view combines actual hiring receipts, seven observed duty days, resource ledger and Chronicle; current/legacy unknown causes stay unknown. Configurable noncritical alerts and budget-ordered mass repairs ([#310](https://github.com/Rengerams/wilderfolk/pull/310)).
- [x] Predictive infrastructure/policy impact: paged before/after route quotes for actual assigned journeys affected by selected removals; projected storage/refunds/direct links; a fixed-stock sequential trade policy round-trip scenario using canonical eligibility and reward gates ([#310](https://github.com/Rengerams/wilderfolk/pull/310)). These are current-state what-if scenarios, not simulated future population/production forecasts.
- [x] Bulk filtered selection for repair and confirmed building removal, bounded to 50 removals with no partial stale-ID action; paged searchable rosters and deferred filtering of large settlements ([#310](https://github.com/Rengerams/wilderfolk/pull/310)).

## 19. Implementation status policy

This roadmap records **feature availability only**. Specifications and implementation plans stay in their separate documents. Neither acceptance tests nor performance benchmarks are tracked as roadmap tasks; only unfinished gameplay or engineering features appear unchecked.

## 20. Human needs and food economy — implemented core

- [x] Independent persistent **nutrition**, **rest** and **stamina** for player humans, replacing the old combined hunger/exhaustion mechanic ([#62](https://github.com/Rengerams/wilderfolk/pull/62)).
- [x] Actual meals debit the food ledger once; sleep, exertion, activity and break behaviors affect the correct needs.
- [x] Distinct work/health consequences, gradual deprivation, visible needs and save/worker compatibility.
- [x] Food demand, forecast and production planning integrate with human needs. The Virtual Player has food-first construction/staffing improvements ([#72](https://github.com/Rengerams/wilderfolk/pull/72), [#81](https://github.com/Rengerams/wilderfolk/pull/81), [#82](https://github.com/Rengerams/wilderfolk/pull/82)).
- [x] **Witnessed work and duty scheduling:** one authoritative workday close at the last tick of the day (288 ticks/day), with actual workplace/job hours credited to production, skill and careers. Nutrition, rest and stamina replace separate fatigue penalties; hospital shifts, prison guards and venue schedules read their own commitment owners. Hospitals and prison posts protect an eight-hour rest interval ([#129](https://github.com/Rengerams/wilderfolk/pull/129), [#266](https://github.com/Rengerams/wilderfolk/pull/266), `workAttendance.ts`, `dailyWorkAttendance.ts`, `hospitalShifts.ts`, `prisonShifts.ts`).
- [x] **Food/material recovery and auto-play:** measured food demand and output, protected essential staffing, capacity-driven storage, adult-vs-total population labels, route-aware placement of food/material producers and shortage recovery from inaccessible empty producers. The reachability fix is merged, not merely an open proposal ([#303](https://github.com/Rengerams/wilderfolk/pull/303), [#305](https://github.com/Rengerams/wilderfolk/pull/305), `virtualPlayer.ts`).
- [x] **Tamed animal care:** food ledger-backed daily rations restore animal energy; early payment and the daily pass cannot double charge, and shortages remain visible ([#296](https://github.com/Rengerams/wilderfolk/pull/296), `animalCare.ts`).
- [x] Further balancing: witnessed labor charges, preserved interrupted sleep and realistic retained-work departure lead; defer speculative material industry when stocks suffice, prioritize actual shortages, use actual storage caps, and exclude one-off windfalls/refunds from recurring meal supply ([#310](https://github.com/Rengerams/wilderfolk/pull/310)).
- [ ] **Late-game housing, food and heating** ([#314](https://github.com/Rengerams/wilderfolk/issues/314)). Resolve avoidable family separations and sustain food and heating reserves under pressure. Distinguish missed placements from real bed shortages while preserving custody, commute limits and resource costs.

Auto-play now protects essential buildings, expands existing homes and excludes reserved leader beds from available housing ([#312](https://github.com/Rengerams/wilderfolk/pull/312), [#315](https://github.com/Rengerams/wilderfolk/pull/315)). It protects heating fuel during ordinary research and can address material shortages while construction is pending ([#317](https://github.com/Rengerams/wilderfolk/pull/317), [#320](https://github.com/Rengerams/wilderfolk/pull/320)).

In the [31 December simulation](https://github.com/Rengerams/wilderfolk/actions/runs/53008277831/job/164131379960), the village could heat its homes on all 90 winter days. On day 360 all 761 settlers had housing and 51,079 food remained, but there were **no assignable spare beds**. That final snapshot cannot rule out temporary separations earlier in the year.

## 21. Merged feature implementation register

The register lists representative merged changes and the code that owns each feature. The [changelog](CHANGELOG.md) records individual fixes.

| Area | Merged and accepted PRs | Added/changed behavior in current code | Primary references |
| --- | --- | --- | --- |
| Housing and families | [#40](https://github.com/Rengerams/wilderfolk/pull/40), [#56](https://github.com/Rengerams/wilderfolk/pull/56) | Ordered housing ledger and phase pipeline; protected prisoner beds; 20-bed leader home and one linked annex; adult-child independence, deterministic divorce custody and distance-aware family relocation | [Housing architecture](docs/architecture/HOUSING_ARCHITECTURE.md), `housingPipeline.ts`, `leaderHouse.ts`, `leaderHouseExpansion.ts` |
| Raids, strategic rivals | [#58](https://github.com/Rengerams/wilderfolk/pull/58) | Up to six strategic-only rivals, six-hour incoming/outgoing battles, durable casualties, victory choice/mercy/tribute/razing, settlement recovery/destruction, diplomatic memory and bounded leadership merit | `frontierCombat.ts`, `raidAftermath.ts`, `rivalSettlements.ts` |
| Illustrated strategic world map | [#84](https://github.com/Rengerams/wilderfolk/pull/84) | Illustrated New Frontier background, stable rival marker projection, interactive rival selection and visible marching routes | `src/components/StrategicWorldMap.tsx`, `src/game/strategicMapProjection.ts` |
| Roads, walls, gates and navigation | [#59](https://github.com/Rengerams/wilderfolk/pull/59), [#65](https://github.com/Rengerams/wilderfolk/pull/65), [#66](https://github.com/Rengerams/wilderfolk/pull/66) | Drag road/wall build and demolition, geometry-aware joins and building-entrance snapping, gate open/close and collision, A* road-cost preference and speed only on real road surfaces; corrected previews and legacy save tests | [Brief](docs/plans/roads-walls-navigation-overhaul.md), [Architecture](docs/architecture/ROADS_WALLS_NAVIGATION_ARCHITECTURE.md), `stripTopology.ts`, `pathfinding.ts` |
| Existing Watchtowers — passive simulation | Existing `BuildingType.Watchtower` system | Buildable and Virtual Player-buildable; +15 passive barricade strength each or +27 with forged Tower Ballistae; no local raider detection, active firing or real-time combat | `src/game/defenseStructures.ts`, `src/game/virtualPlayer.ts` |
| Human needs and food | [#62](https://github.com/Rengerams/wilderfolk/pull/62) | Serialized nutrition/rest/stamina for player humans, one physiology update before offscreen branching, meal ledger integration, gradual deprivation, shift/rest behavior, Moon Howler restoration, UI readouts, food-production bot/staffing fixes and regressions | [Needs architecture](docs/architecture/HUMAN_NEEDS_ARCHITECTURE.md), [PR mapping](docs/architecture/human-needs-pr62.md), `simulation/humanPhysiology.ts`, `simulation/humanNeeds.ts` |
| Map terrain/biomes | [#63](https://github.com/Rengerams/wilderfolk/pull/63) | Map presets with distinct relief, habitats and scenery; connected waterways, consistent terrain classification, original-site production bonuses, versioned generator/save behavior, terrain regressions | [Terrain architecture](docs/architecture/TERRAIN_ARCHITECTURE.md), `terrain/terragen.ts`, `terrain/terrainGrid.ts`, `renderer/terrain.ts` |
| World-copy overhead | [#64](https://github.com/Rengerams/wilderfolk/pull/64) | Narrower world/building copying, fingerprinted and omitted unchanged worker histories, leaner save serialization, rollback snapshot profiling | [Optimization note](docs/plans/world-copy-optimization-2026-10-27.md), `simBuffers/simDelta.ts`, `simWorker/simPrep.ts` |
| Canonical names, ownership, compatibility | [#67](https://github.com/Rengerams/wilderfolk/pull/67), [#68](https://github.com/Rengerams/wilderfolk/pull/68) | Removed redundant aliases, strengthened ownership/decision checks, introduced a guarded facade migration script, removed the `buildingActions.ts` and `rendererLoader.ts` compatibility-only files, rewired imports directly to owners | `OWNERSHIP_OVERVIEW.md`, `scripts/migrate-compat-facades.mjs` |
| Indoor settler rendering | [#60](https://github.com/Rengerams/wilderfolk/pull/60) | No outdoor settler sprite while inside a building, without pausing work, healthcare or other simulation progression | `humanTick.ts` and related renderer tests |
| Food-chain planning and Silo capacity | [#72](https://github.com/Rengerams/wilderfolk/pull/72), [#81](https://github.com/Rengerams/wilderfolk/pull/81) | Food-first Virtual Player decisions, productive site selection, housing restraint during shortages and additional Silos at 90% food-storage occupancy | `src/game/virtualPlayer.ts`, `workforcePolicy.ts` |
| Food-production workforce coverage | [#82](https://github.com/Rengerams/wilderfolk/pull/82) | Preserve essential Farm, Greenhouse, Hunting Spot and Fishing Spot staffing; borrow from eligible Quarry surplus; no repeated ineligible transfer commands | `src/game/workforce.ts`, `src/game/virtualPlayer.ts` |
| Raid civic consequences | [#70](https://github.com/Rengerams/wilderfolk/pull/70) | Contextual social and diplomatic reactions to mercy, tribute, surrender and razing, rather than universal moral scores | Raid, diplomacy and leadership owners |
| Workforce assignment efficiency | [#71](https://github.com/Rengerams/wilderfolk/pull/71) | Reuse worker and donor indexes across assignments and avoid redundant workforce work | `src/game/workforce.ts` |
| Rivers and terrain ecology | [#73](https://github.com/Rengerams/wilderfolk/pull/73), [#75](https://github.com/Rengerams/wilderfolk/pull/75), [#86](https://github.com/Rengerams/wilderfolk/pull/86) | Flow-shaped rivers, riparian transitions, forest groves, directional water surfaces, localized whitewater and sediment banks, including v4 terrain rendering | `src/game/renderer/whittakerTerrain.ts`, `src/game/terrain/` |
| Terrain relief and 2.5D display | [#76](https://github.com/Rengerams/wilderfolk/pull/76), [#77](https://github.com/Rengerams/wilderfolk/pull/77) | Ridgeline and valley shading, elevated cached mesh chunks, grounded vegetation and accurate inverse-picking of raised surfaces | `src/game/terrainAtlas.ts`, `docs/architecture/TERRAIN_ARCHITECTURE.md` |
| Biome transitions and nature artwork | [#79](https://github.com/Rengerams/wilderfolk/pull/79) | Climate-weighted ecotones, textured vegetation and bundled licensed terrain/nature assets for new generation-v4 maps | `src/game/renderer/`, `public/sprites/nature/`, `THIRD_PARTY_NOTICES.md` |
| CI workflow configuration | [#74](https://github.com/Rengerams/wilderfolk/pull/74) | Node workflow dependency caching and lockfile setup corrected | `.github/workflows/` |
| Fourteen-dimension inherited aptitudes | [#124](https://github.com/Rengerams/wilderfolk/pull/124) design | One genome of fourteen allele pairs with founder draw, biological inheritance and deterministic old-save backfill; one signed activity registry where every dimension has a reachable upward and downward effect; one bounded evaluator wired into work, school, danger, social, civic and physiology owners; Old inherited Lucky bonus retired; only the acquired lucky mark can nudge conception; inspector shows all fourteen plus derived highlights | [Design](docs/plans/genetic-aptitudes-personality-overhaul-2026-11-02.md), `src/game/settlerTraits.ts`, `src/game/personality/activityAptitudes.ts`, `src/game/personality/traitEvaluation.ts` |
| Human dialogue trees — canonical speech pipeline | [#93](https://github.com/Rengerams/wilderfolk/pull/93) | Typed indexed event bank (originally 94 keys), typed solo/pair scenes, one speech writer, ambient/social/health/civic/election/omen callers (obsolete visitor routes retired), stable session cleanup and worker/serialization parity. Spotlight overlay hookup is merged separately (#91); later hourly dialogue/cooldown and session-isolation fixes are merged | [Architecture](docs/plans/dialogue-single-pipeline-0.6.5.2.md), [Implementation](docs/plans/dialogue-codebot-tasks-0.6.5.2.md), `src/game/dialogueTrees.ts`, `src/game/humanChat.ts` |
| The Look — juvenile Spotlight Lore | [#91](https://github.com/Rengerams/wilderfolk/pull/91) | Rare deterministic weekend event, real settler gathering and stage movement, 44 authored JSON captions via the canonical dialogue registry, two 7-second presentation-only poses, blackout/spotlight/music, farewell camera tracking, clapping and real applause; finish/skip restores controls. Browser acceptance is tracked separately from implementation status | [Architecture](docs/architecture/SPOTLIGHT_LORE_ARCHITECTURE.md), [Codebot plan](docs/plans/spotlight-lore-2026-10-28.md), `src/game/spotlightLore.ts`, `src/components/SpotlightLoreOverlay.tsx` |
| Settler explanations and priority alerts | [#310](https://github.com/Rengerams/wilderfolk/pull/310) | The inspector explains activity, routes and blocked work. The dashboard combines recorded decisions, route and trade previews, and bulk actions. Players can filter noncritical alerts (§18). | `src/components/SelectedEntityPanel.tsx`, `src/game/priorityAlerts.ts`, `src/components/AlertBar.tsx`, `src/components/dashboard/GameDashboard.tsx` |
| Career and vocational aptitude | [#259](https://github.com/Rengerams/wilderfolk/pull/259), [#266](https://github.com/Rengerams/wilderfolk/pull/266) | Persistent witnessed work credits, descriptive milestones, derived vocational factor, worker fit and inspector | `src/game/careers/`, `src/game/dailyWorkAttendance.ts`, `src/components/PersonalityCareerDetails.tsx` |
| Employment, education and duties | [#126](https://github.com/Rengerams/wilderfolk/pull/126), [#189](https://github.com/Rengerams/wilderfolk/pull/189), [#254](https://github.com/Rengerams/wilderfolk/pull/254), [#266](https://github.com/Rengerams/wilderfolk/pull/266), [#299](https://github.com/Rengerams/wilderfolk/pull/299), [#302](https://github.com/Rengerams/wilderfolk/pull/302) | Persistent automatic jobs, sector focus, route-qualified jobs and schools, witnessed attendance, venue and special-duty staffing | `src/game/workforce.ts`, `src/game/workforcePolicy.ts`, `src/game/education.ts`, `src/game/workAttendance.ts`, `src/game/hospitalShifts.ts`, `src/game/prisonShifts.ts` |
| Household, adoption and child life | [#274](https://github.com/Rengerams/wilderfolk/pull/274), [#293](https://github.com/Rengerams/wilderfolk/pull/293), [#297](https://github.com/Rengerams/wilderfolk/pull/297), [#300](https://github.com/Rengerams/wilderfolk/pull/300), [#301](https://github.com/Rengerams/wilderfolk/pull/301), [#304](https://github.com/Rengerams/wilderfolk/pull/304) | Household-atomic placement, size packing and protected commutes, seeded adoption, actual caregiver follow and supervised hotel reservations | `src/game/housingPipeline.ts`, `src/game/humanLeisureBehavior.ts`, `src/game/humanSchedule.ts`, `src/game/hotelStay.ts` |
| Ecology and animal care | [#240](https://github.com/Rengerams/wilderfolk/pull/240), [#276](https://github.com/Rengerams/wilderfolk/pull/276), [#296](https://github.com/Rengerams/wilderfolk/pull/296) | Enabled valley stages, resource/ecosystem feedback, daily weather and ration needs | `src/game/ecologyStage.ts`, `src/game/dailyEcology.ts`, `src/game/animalCare.ts` |
| Market and caravan roles | [#170](https://github.com/Rengerams/wilderfolk/pull/170), [#266](https://github.com/Rengerams/wilderfolk/pull/266) | Market merchants/research own trade rewards, actual hub/carrier route identity, Town Hall civic role | `src/game/tradeCaravans.ts`, `src/components/TradeRoutesPanel.tsx` |
| Story, social and election life | [#142](https://github.com/Rengerams/wilderfolk/pull/142), [#201](https://github.com/Rengerams/wilderfolk/pull/201), [#230](https://github.com/Rengerams/wilderfolk/pull/230), [#257](https://github.com/Rengerams/wilderfolk/pull/257), [#278](https://github.com/Rengerams/wilderfolk/pull/278), [#290](https://github.com/Rengerams/wilderfolk/pull/290) | Invention Fair, election buildup and earned merit, stable courtship and witnessed affair discovery, relationship summary | `src/game/inventionFair.ts`, `src/game/villageLeadership.ts`, `src/game/simulation/humanRelationships.ts`, `src/game/relationships.ts` |
| Navigation/performance | [#127](https://github.com/Rengerams/wilderfolk/pull/127), [#281](https://github.com/Rengerams/wilderfolk/pull/281), [#286](https://github.com/Rengerams/wilderfolk/pull/286), [#304](https://github.com/Rengerams/wilderfolk/pull/304) | Shared exact route quotes, resumable bounded search and destination fields, indexed housing/workforce | `src/game/commuteReach.ts`, `src/game/pathfinding.ts`, `src/game/housingPipeline.ts`, `src/game/workforce.ts` |
| Save/worker reliability | [#187](https://github.com/Rengerams/wilderfolk/pull/187), [#265](https://github.com/Rengerams/wilderfolk/pull/265), [#285](https://github.com/Rengerams/wilderfolk/pull/285) | Save format decoupled from game release, guarded import and recovery, no replay of unconfirmed commands | `src/game/saveSchema.ts`, `src/game/saveLoad.ts`, `src/game/simWorker/GameWorkerHost.ts` |
| Auto-play recovery and UI | [#303](https://github.com/Rengerams/wilderfolk/pull/303), [#305](https://github.com/Rengerams/wilderfolk/pull/305), [#298](https://github.com/Rengerams/wilderfolk/pull/298) | Adult-vs-total population messaging, reachable producers and material shortage recovery, useful staffing counts | `src/game/virtualPlayer.ts`, `src/game/workforce.ts` |
| Strategic-only warfare | [#159](https://github.com/Rengerams/wilderfolk/pull/159), [#162](https://github.com/Rengerams/wilderfolk/pull/162), [#165](https://github.com/Rengerams/wilderfolk/pull/165), [#223](https://github.com/Rengerams/wilderfolk/pull/223), [#224](https://github.com/Rengerams/wilderfolk/pull/224) | Single map-level battle narrative and saved casualty timeline; retired local raiders, camps, idle visitors and obsolete watchtower detection | `src/game/frontierCombat.ts`, `src/components/BattleReportScreen.tsx`, `src/game/rivalSettlements.ts` |

### 21.1 Features merged after the 0.6.5.2 release change

These seven feature groups merged in [#310](https://github.com/Rengerams/wilderfolk/pull/310). Sections 17 and 20 describe the two remaining goals.

- [x] **Whole-life DNA personalities:** contextual leisure, fidelity, parental priorities and remembrance (§11, #310).
- [x] **District identity:** neighborhoods, local amenities and actual residential character (§14, #310).
- [x] **Seasons and emergencies:** seasonal resilience, bounded local damage/fire prevention, medical-pressure care priority and recovery (§15, #310).
- [x] **Professions and education extensions:** productive/service specialization, construction credits and actual recorded hiring evidence (§16, #310).
- [x] **Additional scalability:** measured render, child-search and recruitment improvements, portal work accounting and activation benchmark (§17, #310). Broader high-population throughput remains an open improvement.
- [x] **Player explainability extensions:** configurable noncritical alerts, recorded decision history, bounded route/trade what-if previews and bulk repair/removal actions (§18, #310).
- [x] **Further economy balancing:** measured stock-aware industry and food priorities, work/sleep pacing, recurring food accounting and bounded household churn repairs (§20, #310); remaining late pressure is explicitly open above.

### 21.2 Canonical document and implementation boundary

The root `roadmap_V.0.6.5.2.md` is canonical. The redundant `docs/` roadmap copy was removed to prevent contradictory status reports. Older architecture descriptions retain historical value, but pre-merge draft language must not override accepted merged implementation.


## 22. Additional merged gameplay families — December inventory

### 22.1 Housing, family and childhood
- [x] One canonical relocation plan handles custody, homelessness, capacity, adult independence, household reunion, shared housing and commutes. Intact units prefer smaller appropriate family homes and consolidate singles into larger shared homes; voluntary moves preserve work/school travel, including bonded apprenticeship training. Leader residency remains event-driven, not a normal optional move ([#293](https://github.com/Rengerams/wilderfolk/pull/293), [#297](https://github.com/Rengerams/wilderfolk/pull/297), [#304](https://github.com/Rengerams/wilderfolk/pull/304)).
- [x] Orphan adoption selects a seeded eligible household, prioritizes relatives and siblings, checks dependent-minor capacity, restores biological custody when applicable, and does not invent parentage ([#234](https://github.com/Rengerams/wilderfolk/pull/234), [#261](https://github.com/Rengerams/wilderfolk/pull/261), [#274](https://github.com/Rengerams/wilderfolk/pull/274)).
- [x] Children play in stable daily circles, use walkable dry play sites and may follow a caregiver only under actual duty/schedule conditions. Preschool children head home at 18:00 and sleep 20:00–06:00 after arriving ([#188](https://github.com/Rengerams/wilderfolk/pull/188), [#245](https://github.com/Rengerams/wilderfolk/pull/245), [#252](https://github.com/Rengerams/wilderfolk/pull/252), [#300](https://github.com/Rengerams/wilderfolk/pull/300)).
- [x] Hotel lodging uses staffed, limited reservations. A minor can hold a reservation only with an adult parent or canonical custodian physically inside the same hotel with a valid reservation; invalid child reservations release their beds ([#301](https://github.com/Rengerams/wilderfolk/pull/301)).
- [x] Repair observed transient custody and unnecessary relocation defects: youngest-first atomic split, actual remarriage and release custody, no single-vacancy couple churn, bounded atomic supporting moves in a full colony, and protected ordinary/education/apprenticeship commutes ([#310](https://github.com/Rengerams/wilderfolk/pull/310)). Residual infeasible/fragmented placements remain possible; further pressure is not declared solved under every possible settlement condition.

### 22.2 Civic life, social relationships and stories
- [x] Election merit incorporates genuinely earned service, professional skills, social/family standing and battle/campaign history rather than a flat Town Hall assignment reward. Regular elections recur every two years, with day-before buildup and saved candidate names and results ([#201](https://github.com/Rengerams/wilderfolk/pull/201), [#230](https://github.com/Rengerams/wilderfolk/pull/230), `villageLeadership.ts`).
- [x] Reciprocal romance and stable approach intentions require actual contact; off-duty affair checks progress by contact and witnessed discovery can terminate the actual marriages. Friendships, close ties and feuds have a shared summary and Chronicle milestones ([#257](https://github.com/Rengerams/wilderfolk/pull/257), [#277](https://github.com/Rengerams/wilderfolk/pull/277), [#278](https://github.com/Rengerams/wilderfolk/pull/278), [#290](https://github.com/Rengerams/wilderfolk/pull/290)).
- [x] Invention Fair sponsorship produces a persisted 24-game-hour demonstration, seeded four-tier outcomes, spectators, choices and consequences, with legacy save compatibility ([#142](https://github.com/Rengerams/wilderfolk/pull/142), `inventionFair.ts`).
- [x] World-map rivals and actual trade caravans remain; local rival camps, wandering raiders, idle visitor NPCs and retired visitor-event routes do not spawn. Legacy saves migrate obsolete entities/structures without deleting valid historical records ([#159](https://github.com/Rengerams/wilderfolk/pull/159), [#162](https://github.com/Rengerams/wilderfolk/pull/162), [#165](https://github.com/Rengerams/wilderfolk/pull/165)). Battles use a single paced report and authoritative Chronicle events ([#223](https://github.com/Rengerams/wilderfolk/pull/223), [#224](https://github.com/Rengerams/wilderfolk/pull/224)).
- [x] Market-centered trade rewards come from eligible assigned merchant numbers/skill and research rather than unrelated civic staffing. The route projection uses its actual hub and carrier, with material-purchase bootstrap exceptions; Town Hall retains civic functions ([#170](https://github.com/Rengerams/wilderfolk/pull/170), [#266](https://github.com/Rengerams/wilderfolk/pull/266), `tradeCaravans.ts`).

### 22.3 World and presentation
- [x] Ordinary buildings may stand on valid dry land, including mountain/snow/riverbanks; water, collisions and reinforcement retain explicit eligibility rules ([#161](https://github.com/Rengerams/wilderfolk/pull/161)).
- [x] Living ecology, fishing/hunting, supported wildlife routes and tamed animal feeding use their canonical owners; humans do not traverse shallow water on foot unless supported by infrastructure ([#190](https://github.com/Rengerams/wilderfolk/pull/190), [#192](https://github.com/Rengerams/wilderfolk/pull/192), [#205](https://github.com/Rengerams/wilderfolk/pull/205), [#229](https://github.com/Rengerams/wilderfolk/pull/229), [#240](https://github.com/Rengerams/wilderfolk/pull/240), [#296](https://github.com/Rengerams/wilderfolk/pull/296)).
- [x] Settler name labels adapt to population presentation; focused settler home/work locations and family links are visually navigable; weather and minimap views avoid repeated rendering work ([#203](https://github.com/Rengerams/wilderfolk/pull/203), [#214](https://github.com/Rengerams/wilderfolk/pull/214), [#217](https://github.com/Rengerams/wilderfolk/pull/217), [#276](https://github.com/Rengerams/wilderfolk/pull/276), [#287](https://github.com/Rengerams/wilderfolk/pull/287)).

### 22.4 Limits of the current implementation

- **Emergencies (§15).** Local storms, road damage, preventable fires and medical advisories are active. Global disasters remain disabled.
- **Navigation (§17).** Standard map presets use the shared route planner. Portal routing remains disabled on these maps because it increased route work in [benchmarks](docs/plans/recruit-and-portal-scaling-2026-12-26.md).
- **Player tools (§18).** Previews use current routes, buildings and stock. They do not forecast future population or production. A confirmed bulk removal covers up to 50 buildings.
- **Warfare (§§10, 12).** Tactical combat, real-time firing, local rival camps and enemy captivity are outside the design.

The implementation register is feature-oriented rather than a list of every merged defect correction. The [changelog](CHANGELOG.md), [bug report index](docs/BUG_REPORTS/SUMMARY.md) and [ownership register](OWNERSHIP_OVERVIEW.md) retain detailed changes, unresolved defects and canonical system responsibilities.
