# Changelog

## 0.6.5.3 [Unreleased]

- **Performance and housing (2 Jan 2027)** — Reuse generated path heights and send smaller worker updates for settings and districts. Colony checks now count actual time without a home, record child housing gaps and cold winter days, and exclude reserved vacancies from stall decisions.

- **Docs (1 Jan 2027):** Reconcile the 0.6.5.2 roadmap with merged features and clarify the remaining work on large colonies, family housing, food and winter heating.

- **Performance (1 Jan 2027):** Zoomed-out terrain previews and final ground tiles share a limit of eight height projections per frame to avoid bursts of drawing while panning.

- **Fixed (31 Dec 2026):** Zoomed-out maps show a coarse ground preview sooner, retain recently viewed terrain while panning, and keep complete previews during zoom changes.

- **Fixed (31 Dec 2026):** When a near-full wood shelf cannot hold the winter heating reserve plus the minimum stock, auto-play prioritizes affordable storage instead of adding or upgrading a producer.

- **Fixed (30 Dec 2026):** Auto-play can upgrade a staffed producer during an urgent shortage while another is under construction. Wood pressure excludes the reserved winter fuel, and upgrades retain their actual costs and repair/heating reserves.

- **Fixed (30 Dec 2026):** Auto-play preserves winter heating fuel when starting ordinary research; emergency medical research remains available.

- **Performance (30 Dec 2026):** Housing diagnostics index residents once per snapshot, reducing repeated scans in large settlements.

- **Fixed (29 Dec 2026):** Housing pressure excludes unoccupied reserved Leader’s House beds, so auto-play builds needed ordinary housing before settlers run out of assignable beds.

- **Performance (29 Dec 2026):** Reuse exact directed diagonal clearance on stable navigation grids. One-off previews and caller-owned grids retain uncached checks.

- **Fixed (27 Dec 2026):** Automatic repairs keep the wood needed for heating until the next workday, including weekends. Ordinary auto-play spending that already respects repair reserves also protects this fuel.

- **Fixed (27 Dec 2026):** When an industrial shortage cannot be solved with a new workplace, auto-play can upgrade a staffed existing producer using the normal paid command.

- **Fixed (27 Dec 2026):** A settlement with no legal House plot can expand existing homes before homelessness begins, provided food and material reserves permit it.

- **Fixed (27 Dec 2026):** Auto-play cannot bulldoze storage, infrastructure or needed producers to make room for housing. A redundant producer may be cleared only if its removal opens a legal House plot; otherwise expand an existing residence.

- **Fixed (27 Dec 2026):** Auto-play no longer abandons homeless settlers because one bed is free. It compares actual demand and lawful family placements, builds when housing is genuinely insufficient, and waits for feasible assignments instead of duplicating homes.

- **Fixed (27 Dec 2026):** Hotel beds require a confirmed walkable route of at most two hours. Invalid journeys release unused reservations and reports separate reserved beds from actual arrivals.

- **Fixed (27 Dec 2026):** Newly housed recruits appear at an actual walkable entrance to their assigned residence, avoiding an unnecessary journey from the first house across town. Existing residents and housing priority are unchanged.

- **Fixed (27 Dec 2026):** Children no longer chase caregivers across the whole settlement. Nearby caregivers remain eligible, and a child joining a caregiver inside their shared home uses the proper entrance.

- **Fixed (27 Dec 2026):** The settler inspector shows actual hotel recovery, confirmed homeward movement, and known route waits. A stationary settler away from home is no longer labelled as walking home.

- **Fixed (27 Dec 2026):** Recruitment acknowledgements reuse the uploaded or last acknowledged replica baseline, avoid duplicate unchanged relationships and buildings, and do not republish the colony before a real reply.

- **Fixed (27 Dec 2026):** Witnessed duty history records the same-tick meal after it is actually eaten. District and work evidence type contracts are independent of their runtime owners.

- **Fixed (27 Dec 2026):** Repeated building commands cannot overlap fresh construction or charge materials twice for one plot. Debug construction skips research only, retaining the same placement rules.

- **Docs (27 Dec 2026):** Establish the Living Town roadmap and reconcile its baseline with the merged carry-over: retain completed features and distinguish broader follow-up scope. No gameplay or version change.

- **Fixed (26 Dec 2026):** Recruiting a settler no longer runs the whole town's housing and workforce optimisation. A newcomer gets a lawful bed when available; the regular assignment pulse handles the rest.

- **Performance (26 Dec 2026):** Reuse the prepared navigation grid while repairing blocked human positions, and charge the portal ledger for its last partial slice.
- **Added (26 Dec 2026):** District inspectors show local amenities, school capacity, guard rosters, predator presence and building mix. Check assigned work and school routes against real paths, and preview boundary changes before saving.
- **Added (26 Dec 2026):** Rare local medical advisories combine ecological illness risk and existing care demand. For up to seven days, healthcare vacancies and Hospital construction or research receive practical priority without overriding food safety or inventing disease.

- **Added (26 Dec 2026):** Drought can trigger a local fire warning at a deteriorated building. Timely paid maintenance prevents the strike; neglected warnings cause bounded damage. Storms can damage a road; emergency priority shares one cooldown.
- **Fixed (26 Dec 2026):** The most fragmented full-colony custody reunion can now combine two lone vacancies by moving two singles from one full home, preserving their commutes and kin obligations in a single bounded exchange.

- **Fixed (26 Dec 2026):** A separated family can reunite across three full homes when a single additional intact household move consolidates its old beds. The entire exchange is atomic and added moves cannot worsen work or school travel.

- **Fixed (26 Dec 2026):** Housed partners stop chasing the same lone vacant bed when no home fits them together. They keep their existing beds until a feasible reunion becomes available.

- **Fixed (26 Dec 2026):** A released prisoner regains their canonical child custody immediately even when no temporary adoption was needed; the release repair includes intact affected households, not isolated parents.

- **Fixed (26 Dec 2026):** Remarried parents move with their actual dependent children, not children whose custody belongs to a former spouse. The marriage move no longer creates unnecessary reunions with former partners.
- **Fixed (26 Dec 2026):** Returned caravan food, raids and one-off rewards no longer disguise a recurring meal shortage in growth decisions. Actual trade deliveries still count; every accepted unit remains in the food ledger.

- **Fixed (26 Dec 2026):** Long-standing jobs reserve the actual planned home commute before sleep, and workers no longer cancel morning departures as the remaining travel time shrinks. Hiring limits, duty rosters and witnessed attendance are unchanged.

- **Fixed (26 Dec 2026):** The district editor closes on colony transitions, preventing a pending boundary or selection from leaking into another save.

- **Added (26 Dec 2026):** Optional district expansion preferences guide auto-play placement of compatible buildings. Legal road frontage and commute checks remain binding, with a normal fallback when the preferred area cannot serve the need.

- **Added (26 Dec 2026):** Draw, name, edit and inspect districts with real resident and job counts, cross-district commutes, walkable entrances, defense structures and residential beauty. Boundaries persist in saves and never override staffing or housing.

- **Added (26 Dec 2026):** Aptitudes shape real off-duty leisure, eligible caregiver choices, family companionship and adult romantic temptation. Settlers remember historical family graves; no second genetics owner or extra save fields.

- **Performance (26 Dec 2026):** Children on blocked terrain skip impossible companion and play-site searches while retaining their existing group, retry, and movement decisions.

- Automatic hires now remember actual route and vocational ranking evidence, including bounded checked alternatives; older jobs and later transfers never receive invented hiring explanations.

- **Fixed (26 Dec 2026):** Auto-play recovers declining food production before adding optional Silos. Storage proposals read real capacity, not yesterday’s shelf size; a truly full food shelf can still receive a Silo.

- **Fixed (26 Dec 2026):** Work stamina and nutrition costs use witnessed labor, including construction, not missed shifts. Overnight recovery survives interrupted duty, and homeward sleep planning reserves the existing commute lead in both directions.

- **Fixed (26 Dec 2026):** Non-entitled manor stepchildren join their actual custodian through the normal housing writer, directly if a bed exists or by moving the intact custodian household to a fitting home. No intermediate eviction separates them.

- **Performance (26 Dec 2026):** Large colonies use stable counting ranges instead of sorting the render overflow roster, retaining exactly the same priority, ties and slot references.

- **Added (26 Dec 2026):** Rare local storms warn before damaging one completed building. Durable receipts prevent repeat strikes; clickable alerts and auto-play prioritise normal paid repairs after essential housing and food. The older global disaster system remains off.

- The council now explains current decisions and witnessed work history, offers bounded vacancy and route-removal previews, filters large rosters, and previews ordered mass repairs. Critical alerts remain visible under all local alert filters.

- **Fixed (26 Dec 2026):** The manor only protects minor children whose canonical custodian is the leader or the leader's partner. A stepchild assigned to a divorced parent outside the manor can now take a lawful family bed.

- **Fixed (26 Dec 2026):** Repair necessary custodian splits in youngest-first order using one atomic move, even when both homes are full. Preserve the custodian's existing home when feasible and never treat a guardian apart from all children as settled.

- **Fixed (26 Dec 2026):** Voluntary private-home, singles separation and adult-child moves preserve existing school and work commutes. Daily commute moves and swaps leave bonded apprentices near their training site.

- **Added (26 Dec 2026):** Explicit witnessed construction work now earns Builder career days. Productive trade specialization activates at 240 credited days and maintained skill 75, adding a bounded 10% crew output factor without changing hiring or skills.

- **Fixed (26 Dec 2026):** Auto-play postpones speculative material producers when their shelves are full or stocked for planned growth. Real shortages take priority during other material construction; waiting messages use the same demand.

- **Added (26 Dec 2026):** Seasonal preparedness in Nature tracks food reserve days, recent stock flow, future winter heating costs and storage gaps, vacant assignable beds, homelessness and material reserves.

## 0.6.5.2 — 26 Dec 2026

- **Careers (26 Dec 2026):** Experienced doctors, officials and teachers unlock bounded bonuses to actual hospital recovery, civic comfort and witnessed classroom learning. No extra career days, attendance or resources are invented.
- Plan multi-building removals with actual refund, storage and route-impact previews; confirm once to execute the real batch. Compare trade policies against current resource and import-storage limits.

- Daily council records actual witnessed and missed duty, with bounded observed causes, and compares retained attendance, food and Chronicle history without inventing legacy reasons.

- **Release (26 Dec 2026):** Synchronize browser, game and desktop versions for 0.6.5.2; refresh the introduction and release notes while retaining supported save formats.

- **Fixed (26 Dec 2026):** Fishing Spots need a walkable shore approach in preview and construction. Existing inaccessible docks retain their structures but release active fishers for reachable vacancies; the staffing panel explains the blocked access.

- **Docs (26 Dec 2026):** Reconcile the 0.6.5.2 roadmap with merged gameplay, career and scheduling, ecology, navigation, housing, worker and interface changes; distinguish live features, disabled systems and remaining scope.

- Auto-play checks real residential routes before placing food and material producers, including the finished footprint. A depleted material supply can recover from unreachable empty workplaces without relaxing the commute limit.

- Auto-play industry messages identify the adult population; food bootstrap messages report all settlers and actual crop sites. Production and staffing rules remain unchanged.
- Housing sweeps rank destinations once, index kin during stable placement, and prevent voluntary family reunions from undoing commute improvements. Staffing reuses one housing search per pass.

- School enrollment drops provably over-limit seats immediately and retries pending routes. Reachable vacancy exchanges let more children attend without overcrowding or losing an existing pupil.

- Children may reserve a hotel bed only where an adult parent or custodian is already lodged. They go home if supervision ends; existing bed limits and actual arrival requirements remain.

- Taming restores full energy. Pets below 20% can take their daily ration early, with no second charge at 18:00.

- Preschool children head home at 18:00 and sleep from 20:00 to 06:00 once they arrive. School-age children retain their existing schedule.

- Settlers keep walking toward a potential date or affair partner between searches. Travel stops when the meeting becomes invalid. Only real contact can build interest.

- Phase C: settle verified work at the final daily tick before resetting attendance; retain site/job provenance and use native nutrition, rest and stamina instead of a separate schedule penalty. Save and worker state carry the closing markers and current attendance ledger.

- **Fixed (23 Dec 2026):** Automatic hiring prices nearby applicants before distant pending routes consume the shared allowance. Confirmed commute limits, quarter-hour skill ranking, and established jobs are preserved.

- **Fixed (22 Dec 2026):** The staff panel shows eligible idle adults and potentially reachable candidates instead of listing every settler as unavailable. Automatic employment and assigned rosters are unchanged.

- **Fixed (22 Dec 2026):** Restored the accidentally removed browser portrait regression and its HTML entry so the real UI smoke check and dead-code audit can run again.

- **Fixed (22 Dec 2026):** Singles consolidate in larger residences and small families favour smaller suitable homes. Bounded daily moves preserve family privacy, school reach and existing commutes; bonded apprentices stay near their training sites.

- **Fixed (22 Dec 2026):** Historical producer parity loads vocational diagnostics only when requested, stops on a failed simulation, and checks both seven-day checkpoints before starting the long comparison. Gameplay is unchanged.
- **Fixed (22 Dec 2026):** Use the public TypeScript 7.1 AST export and recognize contextual identifiers in the source guard; permit only the approved producer workflow repair to replay all cumulative phase proofs; no phase checks are disabled.
- **Fixed (22 Dec 2026):** Remove an unused standalone AST dependency and stale Knip resolution exception; both dependency audits pass without ignoring the package.

- **Fixed (20 Dec 2026):** Families can reunite by moving other households together into shared homes. A pending move no longer triggers a building warning. Small families prefer smaller homes and can trade a large private home for a smaller one full of single adults.
- **Performance (16 Dec 2026):** Worker-owned build, repair, staffing, forge, diplomacy, raid, story, festival and trade commands now mutate the authoritative world in place; isolated fallback, preview and test calls keep whole-world copies.
- **Performance (16 Dec 2026):** Large-colony housing sweeps index households once and reuse one occupant kin pass per candidate home, cutting the heaviest assignment tick by about a third on the supplied save.
- **Fixed (16 Dec 2026):** Slow worker commands keep their full reply deadline before the watchdog drops them; recruiting a settler no longer copies the whole colony or forces an unscheduled housing sweep.
- **Fixed (16 Dec 2026):** Spotlight keeps its exact Village Square stage when a neighbour shares only the grid tile, and seats the largest 6–10 chorus that fits instead of refusing every crowded ring.
- **Fixed (12 Dec 2026):** A caught affair is public discovery: the cheated spouse no longer has to stand at the scene, and every affected reciprocal marriage ends deterministically.
- **Fixed (12 Dec 2026):** The movement card names the detour obstacle class instead of showing a generic "Rerouting" warning.

- **Docs (12 Dec 2026):** Reconciled the bug-report index: added four missing links, verified 14 stale fixes against the merged gates, and documented the 118 reports still under investigation.

- **Fixed (5 Dec 2026):** The simulation worker no longer repeats an unconfirmed command after its watchdog times out. Recovery restores confirmed state and preserves later queued commands.

- **Fixed (5 Dec 2026):** Doctors and prison guards share the eight-hour rest rule across posts and jobs. Started watches remain committed, and the prison keeps its weekly rotation and overlapping handovers.
- **Performance (9 Dec 2026):** New-partner courtship scans run on the shared social stagger and established pairs reuse their partner, cutting the 300-settler courtship scan from 54% of tick time to below the profiler threshold.
- **Performance (9 Dec 2026):** Residence occupancy and orphaned-marriage repair run only after a roster, assignment or daily change instead of rebuilding whole-world indexes every tick.
- **Added (9 Dec 2026):** The settler inspector lists close friends, ordinary friends and feuds from one read-only relationship summary; the first close-friend crossing is announced in the Chronicle.
- **Removed (9 Dec 2026):** Retired hardcoded tavern-window helpers and the unused legacy builder-assignment export; the venue schedule and typed command boundary own those behaviours.
- **Fixed (8 Dec 2026):** Worker export and load honour the Big News/event dismissal ledgers, so a closed card cannot reappear after reload.
- **Fixed (8 Dec 2026):** Frontier, campaign, trade badge, battle-soldier and Big News views no longer freeze on the reused world object; alerts show their detail and speed buttons expose pressed state.
- **Fixed (8 Dec 2026):** Farm and workshop output price collective crew-hours, so adding a shorter helper cannot lower the day.
- **Fixed (8 Dec 2026):** Grazer metabolism has one owner shared by the wildlife tick and ecology pressure, ending inflated grazing stress.
- **Fixed (8 Dec 2026):** A failed outgoing raid can trigger its promised counter-raid; the resolving raid no longer blocks its own retaliation roll.
- **Fixed (8 Dec 2026):** Housing and trade alerts read the residence and route owners; Villa/Leader housing no longer raises a critical shelter alert.
- **Fixed (8 Dec 2026):** Years use the display conversion, settler schedules use the schedule owner, and bonded apprentices are refused as builders.
- **Fixed (8 Dec 2026):** The inspector asks the upgrade owner's structural gate; armament steps carry their forge order from the owner.
- **Fixed (8 Dec 2026):** Recovery lists every recorded repair with a true health percentage; dismissed campaign cards are not memoised stale.
- **Removed (8 Dec 2026):** Stale save/load copy, orphaned navigation baselines and an obsolete duplication baseline.
- **Fixed (5 Dec 2026):** The minimap skips unchanged images, reuses its terrain background, and counts only actual canvas paints in its performance row.
- **Fixed (5 Dec 2026):** Keep live routes under load, give deferred walkers first access to free slots, and resume offscreen walks when ready. Work commutes retain their quoted pace. The navigation budget is unchanged.

- **Fixed (5 Dec 2026):** Doctors and prison guards share the eight-hour rest rule across posts and jobs. Started watches remain committed, and the prison keeps its weekly rotation and overlapping handovers.
- **Changed (5 Dec 2026):** Name the Hunting Spot prey options separately from hunting behavior. The phase gate verifies exact module renames and replays its regression tests when shared import paths change. Gameplay is unchanged.
- **Fixed (5 Dec 2026):** Remove a worker command lint warning while keeping compile-time validation that every command is registered. Runtime command handling is unchanged.

- **Fixed (5 Dec 2026):** Shared integration changes on a base containing all approved phase cutovers now rerun the full phase regression proof instead of failing for an unknown branch. Protected owners, proof files and the workflow remain gated.

- **Performance (5 Dec 2026):** Raise the per-tick navigation allowance to 24,000 nodes from a measured New Frontier run: 2.5× more routes priced per tick for about 12 ms more tick time.
- **Performance (5 Dec 2026):** Cut grass and tree grids over to write-through membership: the shared retirement owner removes dead scenery from its grid, so the realtime layer no longer rescans both static collections every tick.
- **Fixed (5 Dec 2026):** Let a long road-scaled route search finish to the grid's cell ceiling instead of a fixed node cap, so a wide equal-cost plateau prices across ticks rather than stalling a walker forever.
- **Performance (5 Dec 2026):** Share one bounded reverse destination field among walkers heading to the same goal after 8 live starts; it settles exact costs and legal successors once and falls back per-start beyond its window.
- **Fixed (5 Dec 2026):** Charge every route-search expansion to the tick allowance, including a search that finishes inside its first slice, so the ledger's stated bound is real.
- **Performance (5 Dec 2026):** Add a long-detour burst acceptance test: 200 concurrent route requests stay inside one per-tick allowance and price exactly; keep the portal hierarchy gated off because measured macro work is 6–9× the fine search and never certifies.
- **Performance (5 Dec 2026):** Add a gated chunk-portal hierarchy that proposes a macro corridor and admissible lower bound for long routes; the one A* kernel refines and certifies it, so prices and reachability never change.
- **Performance (5 Dec 2026):** Replace per-search pathfinding bursts with one resumable route ledger per simulation tick: identical demand shares a job, each tick spends a bounded node allowance, and an unfinished route stays pending instead of restarting.
- **Performance (5 Dec 2026):** Index spatial-grid membership by bucket slot so removals and same-cell updates skip bucket scans; entities with invalid coordinates now leave the index instead of lingering in query results.

- **Fixed (5 Dec 2026):** A prison duty query reads only the selected guard’s crew position instead of rebuilding the post’s full roster or creating a local converter. Prior-night watches, rest weeks and legacy crew order are unchanged.

- **Fixed (5 Dec 2026):** Prison duty reads the relevant weekly crew position directly. Tests pin prior-night coverage and verify that a failed workday close rolls back even after career credit and attendance reset.

- **Fixed (5 Dec 2026):** The simulation worker rejects raw saves and invalid attendance or hospital receipts before replacing the running colony.

- **Fixed (5 Dec 2026):** Recover unfinished workday settlement on load, rescale valid saved attendance, reject impossible counters, and credit hunters only for witnessed work. Retrying a failed close restores the original saved state.

- **Fixed (5 Dec 2026):** Loading an already-paid legacy workday preserves its attendance history without awarding another career day or applying idle skill decay.

- **Fixed (5 Dec 2026):** The duty owner no longer forecasts ordinary shifts for visitors. Prison and venue travel use the shared departure time without changing routes or committed watches.

- **Fixed (5 Dec 2026):** The hospital inspector counts only distinct, eligible doctors as off duty. Duplicate, missing and ineligible roster entries no longer look like resting doctors.

- **Fixed (5 Dec 2026):** The Trade panel no longer shows a caravan in transit when a stale carrier ID names a different settler.

- **Fixed (5 Dec 2026):** Forge orders and the Blacksmith production bonus now use the same actually worked hours as other jobs. Assigned but absent smiths no longer contribute.

- **Fixed (5 Dec 2026):** The dashboard reports credited work rather than scheduled hours. A venue roster slot with no eligible clock hour no longer triggers a phantom upcoming shift.

- **Fixed (5 Dec 2026):** Tavern and hotel opening hours no longer create an individual shift for a worker missing from the venue roster.

- **Fixed (5 Dec 2026):** Priest duty lookahead now includes the real full-moon night shift when it starts before the next ordinary shift.

- **Fixed (5 Dec 2026):** Hospital rollback now preserves a doctor’s existing receipt after death regardless of whether the entity index still contains that doctor.

- **Fixed (5 Dec 2026):** Loading no longer pays more than a day of work spread across multiple sites in invalid attendance data. Valid multi-site work is retained.

- **Fixed (5 Dec 2026):** A hospital transfer on the first tick of a shift updates both rosters before work is sampled. A shift that already began still cannot be reassigned.

- **Fixed (5 Dec 2026):** Only the assigned caravan can advance or deliver a trade route. A stale carrier ID can no longer despawn a settler or credit a delivery through the wrong caravan.

- **Fixed (5 Dec 2026):** A hospital without a rota no longer assigns a shift that already began. Loading a missing rota recovers active and scheduled shifts only when the doctor’s existing commitment matches.

- **Fixed (5 Dec 2026):** Loading a hospital rota now drops slots without a matching doctor commitment and protects rest when a recently started shift cannot be verified.

- **Fixed (5 Dec 2026):** Prison shifts use their own post to rank legacy guard crews and no longer scan all colony buildings to rediscover it.

- **Fixed (5 Dec 2026):** Phase checks reject a wrong or stale base, missing prior implementations and files outside the selected phase. The approved combined PR is checked as an explicit exception. The check uses the pinned GitHub merge base even if the event snapshot lags.

- **Fixed (5 Dec 2026):** The phase gate verifies that each mapped test case actually ran and passed; a green suite no longer substitutes for a missing named proof.

- **Fixed (5 Dec 2026):** The settler inspector shows the real clock range for hospital, prison and individual venue shifts.

- **Fixed (5 Dec 2026):** The phase check now accepts unregistered PRs only when their verified diff is outside phase scope.

- **Fixed (4 Dec 2026):** The township hint describes the Town Hall’s civic roles after caravan rewards moved to the Market.

- **Fixed (4 Dec 2026):** Construction crews and active prison watches skip unused future-duty searches while retaining their current shift and witnessed attendance.

- **Fixed (4 Dec 2026):** Legacy saves clear already-accounted work at midnight and restore hospital rosters safely. Work witnessed before custody or deployment still counts, and doctor departure uses one shared decision.

- **Fixed (4 Dec 2026):** Work already witnessed before a Moon Howler transformation still contributes production, construction, ecology, skill and career credit at day close; the saved human needs price the earned shift.

- **Fixed (4 Dec 2026):** The population benchmark observes career credits immediately at final-tick settlement, before the next midnight can remove credited residents; strict history-to-event accounting remains intact.

- **Changed (4 Dec 2026):** Market merchants and research determine caravan rewards; the Market opens the shared trade panel, route lines follow the actual hub door, and Town Hall staffing no longer multiplies unrelated production or trade.

- **Fixed (4 Dec 2026):** Phase compliance runs all prerequisite acceptance tests once on downstream branches, and rejects manifests missing earlier phases.

- **Fixed (2 Dec 2026):** Hospital doctors rotate one shift per day instead of freezing the same three-doctor rota; committed shifts keep their doctor, enforce eight hours of rest and stay uncovered rather than being backfilled unsafely.

- **Fixed (2 Dec 2026):** Hospital and prison workers show their real shift window in the inspector; one canonical duty projection supplies absolute current and opt-in upcoming shifts to movement, sleep and status.

- **Fixed (4 Dec 2026):** Affair pursuit continues until actual close contact, even near the same home; a spouse can discover established overnight trysts without either lover being awake or eligible to pursue.

- **Fixed (2 Dec 2026):** Isolate active dialogue sessions between independently seeded headless colony runs so replay and observational parity checks do not inherit another colony's conversations.
- **Fixed (2 Dec 2026):** Give secret interests hourly off-duty contact opportunities, prefer existing reciprocal candidates, observe caught affairs before spouse avoidance, and apply scandal feuds and divorce to the actual marriages.
- **Fixed (2 Dec 2026):** Evaluate actual off-duty affair contact hourly instead of once daily; keep one establishment owner, day-keyed gossip and witnessed divorce rules.

- **Fixed (2 Dec 2026):** Randomize eligible married adoptive households using the simulation seed; remove dependent-count and low-ID preference while preserving custody, bed capacity and placement retries.

- **Performance (2 Dec 2026):** Select weather once per colony day, preserve average reroll frequency, cache static weather and daylight tints, and cap weather particle updates at 30 Hz while drawing each frame.
- **Fixed (2 Dec 2026):** Housing audits report the actual placement trigger from the canonical decision instead of labeling already housed settlers homeless. Residence policy and timing are unchanged.

- **Fixed (2 Dec 2026):** Apprentices now use ordinary workplace entry and disappear from the map on arrival under the same rules as workers.
- **Fixed (2 Dec 2026):** Remove vocational test instrumentation from the game engine; keep read-only career/genetics checkpoint diagnostics in the test directory and offline harness.
- **Changed (2 Dec 2026):** Explain vocational balance metrics, hiring trade-offs and follow-up checks in the default report; retain optional machine-readable JSONL.

- **Fixed (1 Dec 2026):** Bound session-import idle waits even without animation frames; prevent superseded uploads from clearing the current import barrier.
- **Performance (1 Dec 2026):** Filter ineligible workforce donors before ranking, rank only after successful transfers, and reuse workplace rosters and building lookups across rebalance phases without changing staffing policy or commute checks.
- **Fixed (28 Nov 2026):** Keep worker stall detection active during save/session swaps and pause; reject departing-session presentation so recovery preserves the entering colony.

- **Fixed (1 Dec 2026):** Remove the fictitious Settler profession and default occupation; migrate old saves to absent jobs, retain genuine trade experience, reject unemployment skill and career credit.

- **Fixed (1 Dec 2026):** Protect active construction donor coverage excluding jailed reserved posts; make vocational skill-gap comparisons explicit and add seeded tracing parity coverage.

- **Fixed (1 Dec 2026):** Reuse the workforce pass building index and job order, index worker and pupil counts, and select construction donors without repeated sorting or population scans.

- **Added (1 Dec 2026):** Opt-in full-year vocational diagnostics and monthly genetic/career census (engine-side event instrumentation removed on 2 Dec).

- **Changed (1 Dec 2026):** Amplify vocational DNA differences threefold, capped at ±25%, without changing non-vocational activity factors or the skill ceiling.

- **Fixed (1 Dec 2026):** Select builders in one linear scan, share the pure skill reader, and add an offline seeded vocational balance diagnostic.

- **Fixed (1 Dec 2026):** Show current-year human births in lifetime statistics immediately; recover only human delivery/family evidence in old saves and retain construction records outside the yearly history window.

- **Fixed (28 Nov 2026):** Dashboard uses authoritative stamina and work status, shares concerns, removes visitor advice and relocates statistics UI. Births and construction use event counters; iron joins resource records.

- **Fixed (28 Nov 2026):** Distribute orphan adoption by actual minor custody using one indexed household ranking; retry refused placement plans, preserve existing custody and independent adult descendants, and reject unsupported guardian fallbacks.

- **Removed (28 Nov 2026):** Retire manual residency command routes and their redundant dispatch wrapper. Worker assignment/removal commands apply only to unfinished construction; housing and completed job staffing remain automatic.

- **Fixed (28 Nov 2026):** Keep romantic candidate cleanup reciprocal, migrate legacy focus once, and prevent stale focus from completing marriage.

- **Fixed (28 Nov 2026):** Preserve the symmetric courtship stamina gate when sharing pending romantic interest; exhausted settlers neither pursue nor advance dates, and their existing progress remains intact.

- Relationships: pending courtship and secret-affair interests share reciprocal pair progress, DNA and decay; settlers can develop interest in multiple people, with labels derived from marital status. Awake nearby contact may progress outside designated leisure without taking over mandatory movement. Existing saves reuse the same candidate map.

- **Fixed (28 Nov 2026):** Credit only Builder skill and aptitude for all construction work; operational work alone teaches the site's profession. Stabilize vocational commute buckets and preserve scholar age/ID priority.

- **Added (28 Nov 2026):** Derive trade aptitude from the existing genome and central activity weights; use it for reachable hiring, apprenticeship selection, earned skill growth and crew output without adding saved attributes.

- **Fixed (28 Nov 2026):** Use one fixed nine-hour fatigue baseline for all jobs, independent of ordinary work hours; shorter shifts recover faster, and routine recovery no longer generates Chronicle messages.

- **Fixed (28 Nov 2026):** Restore one-time legacy player stamina and Moon Howler human-snapshot migration on load; native needs take precedence and active wolf metabolism remains independent.

- **Fixed (28 Nov 2026):** Repair the worker transport workflow YAML and its self-path filter so Knip and worker validation can load the configuration.
- **Fixed (28 Nov 2026):** Preserve the saved valley ecology stage, dwell day and stress/recovery counters on reload; only daily settlement advances existing stages.

- **Fixed (28 Nov 2026):** Allow independent pending affair progress per candidate, decay unused bonds and keep established affairs exclusive; show all developing pairs in the inspector.
- **Fixed (28 Nov 2026, PR #254):** Centralize school duty and inspector status in education. Classroom rosters and credits require actual persisted seats and witnessed teacher/pupil presence, not speculative enrollment. School hours never count as workplace attendance.

- **Fixed (28 Nov 2026):** Barracks soldiers patrol directly during their shift; shared presence and duty rules credit patrol attendance and show Patrolling rather than requiring a barracks visit.

- **Fixed (28 Nov 2026):** Migrate human relationship, medical, hunting, civic and election decisions to stamina; use native stamina effects and thresholds, and retire the temporary energy mirror, isolate old-save conversion, and separate Moon Howler predator metabolism from saved human needs.

- **Fixed (28 Nov 2026):** Hunts restore no stamina. Predator weapons require valid duty or active raid roster; native reserve defaults and skill affect chances. Children cannot wield weapons. Moon Howlers use 1,800 energy and 2× combat resistance.

- **Fixed (28 Nov 2026):** Successful human hunts no longer restore stamina or legacy energy; colony food yield is unchanged.

- **Fixed (28 Nov 2026):** Remove the meaningless Settler skill from skill awards, old saves, election merit and the inspector. Preserve real trade skills and unemployment status.

- **Fixed (28 Nov 2026):** Show unemployment as an employment status, recognize apprenticeship and construction workplaces in the settler inspector, and keep trade skills in Career rather than displaying a fictitious Settler skill.

- **Fixed (28 Nov 2026):** Settlers eat below 90% nutrition instead of 70%, allowing near-full reserves with unchanged food cost, nutritional decay and meal cooldown.

- **Fixed (28 Nov 2026):** Children change safe play stops hourly, wander independently without a free companion or reachable shared stop, do not follow working apprentices or builders, and distinguish nearby playmates from companions still on their way.

- **Fixed (28 Nov 2026):** Show valid apprenticeships as work in the settler inspector, route explanation and individual dashboard rows, with one indexed workplace resolver for simulation, UI and employment totals, without adding regular roster seats or changing training and production rules.

- **Fixed (28 Nov 2026):** Exclude expired hotel beds from counts and sleep; share checkout, commute and lodging logic. Require confirmed prison/hotel entry for sleep. Retire on-map visitor state, UI, commands and transport; preserve old saves, settler checkout, theatre and rival events.

- **Fixed (28 Nov 2026):** Children no longer keep following a caregiver during evening/night rosters or continue stale follow/play movement through school or bedtime, including homeless off-screen children; genuinely free-time following remains allowed.

- **Improved (28 Nov 2026):** Centralize simulation, terrain and omen RNG stream construction and terrain percentile sampling without changing historical seeded sequences; list semantic duplicate groups in CI.

- **Improved (28 Nov 2026):** Route npm and CI verification through one test gate, avoiding repeated source, architecture, duplicate and type checks before the production bundle.

- **Improved (28 Nov 2026):** Remove vendor-specific preview configuration and retain a standalone local container development workflow.

- **Fixed (28 Nov 2026):** Keep the settled ecology type contract dependency-free so the strict import-cycle architecture gate remains intact.

- **Tests (28 Nov 2026):** Consolidate all 50 audit-batch suites under their canonical owners, preserve runtime and asset regressions, and centralize source-only checks including the syntax-aware DNA scanner.

- **Fixed (28 Nov 2026):** Resolve rare daily probabilities inside the existing RNG buckets instead of rounding them up; sudden illness follows its intended risk without a second random generator.
- **Improved (28 Nov 2026):** Show current adult education totals by qualification level in the Village Schooling overview.

- **Fixed (28 Nov 2026, PR #243):** Let the housing owner move an unemployed household into spare beds near a reachable job, preserving custodians and school commutes. The existing staffing pass then assigns work; only one such move is attempted per pulse.

- **Fixed (28 Nov 2026, PR #243):** Tie secret-affair progress to one reciprocal partner and clear anonymous 100%. Prevent dates from freezing until both are available. Fill completed jobs, including barracks, before construction claims the idle workforce; leaders follow normal staffing.

- **Fixed/Improved (28 Nov 2026):** Scale ecology by occupied land and worked industry, cap preserve benefits, shelter wildlife and restore it in protected groves, reduce sudden illness through staffed hospital coverage, and settle emissions after the full shift with a matching Nature breakdown.

- **Fixed (28 Nov 2026):** Use canonical stamina and medical rules for social motives, require reciprocal nearby spouse care, share reachable leisure routes, select nearby completed venues, and finish market errands once and civic petitions only after actual audience processing.

- **Fixed (28 Nov 2026):** Protect active pregnancies from restarts and paternity changes, validate new pregnancy inputs, and centralize progress and delivery resets in the pregnancy owner.

- **Fixed (28 Nov 2026):** Require explicit paternity for arriving pregnancies, prevent stale father IDs on non-pregnant spawns, and align human body size with calendar age. New spawns cannot use pregnancy as civil status or invent an unknown maiden name.

- **Fixed (28 Nov 2026):** Share workplace duty between simulation and inspector; protect duty, commutes and gatherings from affair steering; sample overnight trysts before movement and require real classroom presence for schoolyard interactions.

- **Fixed (28 Nov 2026):** Require biological paternity at pregnancy start, prevent confusing a mother's father with her baby's father, and register both available parents immediately at birth.

- **Fixed (27 Nov 2026):** Prevent auto-player staffing commands, policy overrides and private workforce predictions; use visible occupancy for construction and reject legacy individual dismissal from completed workplaces.
- **Fixed (28 Nov 2026):** Keep Spotlight Lore centred on the Village Square; skip blocked or displaced stage marks rather than relocating the performance, including debug preview.

- **Fixed (27 Nov 2026):** Regular election notices and buildup gossip begin one day before voting, not one year; the two-year election calendar and succession rules remain unchanged. The notice enters the Chronicle; ballot-time candidate names persist even after renaming or death.

- **Fixed (27 Nov 2026):** Preserve the biological father's identity from conception through remarriage, divorce, death and save reload; childbirth no longer assigns paternity to a new spouse.
- **Fixed (27 Nov 2026):** Protect bedtime and venue recovery; distinguish exhaustion from illness; use daily affair progress, witnessed divorce and cooldowns; persist actual wedding counts; keep pregnancy separate from marriage.

- **Fixed (27 Nov 2026):** Children no longer follow caregivers during work or commute hours, or while they remain at their workplace; stale following routes are cleared.


- **Fixed (27 Nov 2026):** Population performance fixtures now seed 1,800 residents on actual dry Meadows terrain (continental remains the 250/750 stress map) and include departed settlers' earned career days in the independent workday audit without weakening checks.

- **Fixed (27 Nov 2026):** Raid launch previews now identify a jailed elected commander and remaining sentence instead of displaying a generic unavailable-leader warning; lack of weapons is reported separately. A prisoner remains ineligible until released.

- **Fixed (27 Nov 2026):** Water (including shallow water) now blocks pedestrian navigation unless crossed on a completed bridge. Walking and road eligibility reuse the canonical water terrain trait; water-dependent construction and reinforcement keep their separate rules.

- **Tests (27 Nov 2026):** Consolidate five leadership, story and simulation regression suites and move the seed ownership check to the source guards.

- **Tests (27 Nov 2026):** Move beauty, theatre, chronicle, persistence, challenge, frame catch-up, production and herd regressions into their owner suites.

- **Tests (27 Nov 2026):** Consolidate dialogue bank, load contract and off-screen throttle suites; centralize the save-load index ordering guard.

- **Tests (27 Nov 2026):** Consolidate renderer frame-cache and fallback regressions, and move two frame ownership source checks into the central registry.

- **Tests (27 Nov 2026):** Repair stale semantic overlap and duplicate review evidence paths after test consolidation; retain the reviewed fingerprints and guard thresholds.

- **Tests (27 Nov 2026):** Consolidate housing pulse, automatic staffing, repair command validation and reduced motion regressions into their owner suites, preserving all 15 cases.

- **Tests (27 Nov 2026):** Consolidate five audit files into election, strip placement, overhead labels and save-boundary owner suites; preserve all cases and reuse payload fixtures.

- **Tests (27 Nov 2026):** Strengthen the remaining six audit-listed behavioral suites: quarry, hospital attendance, camp terrain, yearly events, friendship and economy.

- **Tests (27 Nov 2026):** Move the remaining faction-union source contract into the registry and repair the missing test helper compile error.

- **Tests (27 Nov 2026):** Consolidate five groups of UI, raid, Chronicle, logistics, dashboard and predicate source guards; preserve behavioral coverage.

- **Tests (27 Nov 2026):** Consolidate prison escape and workplace-restoration regressions under the prison roster and duty suite, preserving all three cases.

- **Tests (27 Nov 2026):** Centralize reputation, storage and deterministic-position source scans, preserving coverage floors and behavioral tests.

- **Tests (27 Nov 2026):** Move ten UI ownership, production-cap, trade and Chronicle source-only cases into the static registry without removing behavioral tests.

- **Tests (27 Nov 2026):** Consolidate storage capacity, spoilage and upgrade regressions under their existing storage-cap test owner, preserving all ten cases.

- **Tests (27 Nov 2026):** Strengthen birthdate round trips, dialogue-session preservation, commute fixture coverage, population records and accepted-catch notification assertions.

- **Maintenance (27 Nov 2026):** Move nine more source-only cases into the static guard registry, retain behavior tests, and remove the retired corner rotation helper.

- **Maintenance (27 Nov 2026):** Move 138 source-only tests into 117 static guards, prove declarative clauses individually, restore the People behavior test, and remove unused rendering exports.

- **Fixed (27 Nov 2026):** Married settlers no longer abandon nighttime home travel to chase distant partners at leisure speed, preventing widespread sleep loss and critical exhaustion.

- **Fixed (27 Nov 2026):** Deployed war-band soldiers regain rest/stamina through normal field sleep, pay ordinary march fatigue instead of phantom barracks attendance, and cannot conceive at their frozen village coordinates.

- **Fixed (27 Nov 2026):** Children no longer choose shallow water as a play site; shared cached sites are revalidated for dry terrain and safe arrival clearance; ordinary shallow-water crossing is now blocked by the central navigation rule.

- **Fixed (27 Nov 2026):** Battle reports use one raid-specific chronological timeline, suppress duplicate loss summaries and resume without replay. Cinematic phases, actual force strength and confirmed losses make the battle clearer; victory has one announcement.

- **Fixed (27 Nov 2026):** Ground Reinforcement survives compact save/load: preserve the reinforced soil flag and rebuild affected walking/build rasters after terrain overrides are restored.

- **Fixed (27 Nov 2026):** Save-format mismatch diagnostics serialize invalid JSON markers instead of printing `[object Object]`; regression-covered without changing the save compatibility gate.

- **Performance (26 Nov 2026):** Build the population family graph index once per group projection instead of once per disconnected household; verify deterministic groups and indexed alive lookups.

- **Maintenance (26 Nov 2026):** Restore the local container development runbook, fold the duplicate family-graph lookup into the shared alive-entity owner, and re-pin the reviewed semantic-overlap approvals.

- **Maintenance (26 Nov 2026):** Remove unused renderer, audio and game helpers, drop blanket Knip export exclusions, and audit full-project and production-only reachability independently.

- **Improved (26 Nov 2026):** Selecting a settler highlights their assigned home and workplace on the map with separate colours and labels, including construction sites.

- **Fixed (26 Nov 2026):** HUD notifications wait in arrival order for a visible slot, receive their full display lifetime, free acknowledged worker slots, and summarize extreme overflow instead of silently evicting visible cards.

- **Fixed (26 Nov 2026):** Workplace vacancy swaps now use the same home-based candidate ranking as ordinary hiring, reserve apprentices even during food emergencies, skip insufficient or empty donors, and rank transfers in one scan using consistent commute units.

- **Improved (26 Nov 2026):** Family trees draw parent-child branches, group siblings by parent, filter direct ancestors and descendants, and support centering and returning to the original person. Hiding deceased relatives preserves living branches.

- **Fixed (26 Nov 2026):** Moon Howlers pursue exposed settlers even when fed or off-screen, stay on roads and bridges, route around obstacles and shallow water without attacking through walls, clear stale indoor state, preserve genealogy/leader death cleanup, and award Moonslayer.

- **Performance (26 Nov 2026):** Reuse the active path grid for leisure goals and avoid redundant standability checks; preserve deterministic routing and invalidate cached goals when the grid changes.

- **Improved (26 Nov 2026; PR pending):** Drag long straight bridge chains across rivers in either axis; preview segment costs and reject incomplete material/placement commits.

- **Fixed (26 Nov 2026; PR pending):** Compact 30×10 walls and 30×20 gates use a shared corner lattice and exact duplicate matching; vertical artwork follows the actual placement axis.

- **Fixed (26 Nov 2026; PR pending):** Reconciled apprenticeship diploma bonuses (+5/+8/+20, honours under a grandmaster), valid adult pairing, career receipts and reachable training workplaces.

- **Improved (26 Nov 2026; PR pending):** Names are now decluttered dynamically: dense villages hide ordinary plates until zoomed in, with the elected leader and selected villagers kept visible and overlapping ordinary labels suppressed.

- **Fixed (26 Nov 2026; PR pending):** Wildlife cannot walk across shallow/deep water or rivers, or spawn in water; shared segment traversal preserves bank sliding and completed bridges.

- **Improved (26 Nov 2026; PR pending):** Virtual Player construction now prefers available building plots beside existing roads, preserving street layouts. If no lawful road frontage is available, the previous deterministic camp-ring search remains the fallback.
- **Fixed (26 Nov 2026; PR #198):** Apprenticeships now release previous jobs and builder crews via the shared workforce transition. Auto-staffing reserves trainees, and legacy conflicting assignments are reconciled so apprentices attend their actual masters.

- **Fixed (26 Nov 2026; PR #198):** Immigrant children start with zero school days. Graduation no longer grants all trade skills. Apprentices visibly commute, require shared attendance with a master, and earn a trade-specific +5 (+10 grandmaster) bonus on completion.

- **Balanced (26 Nov 2026; PR pending):** Election merit now rewards witnessed career service, trained specialties, and community trust instead of summing all trades. Surname, honorary title, battle and promise contributions are capped more tightly; voters still cast separate ballots.
- **Balanced (26 Nov 2026):** Immigrant children earn real school attendance; graduation grants qualifications, not blanket job skills. Apprenticeship bonuses apply only to the completed trade. Existing skills are preserved.
- **Fixed (26 Nov 2026; PR pending):** The elected leader must command outgoing campaigns and defensive battles, can be wounded or killed in combat, and cannot command two raids at once. Battle merit requires actual deployment, not merely holding office.

- **Fixed (26 Nov 2026):** Returning armies show homeward travel rather than obsolete battle orders; the Chronicle and deployment lifecycle remain intact.

- **Fixed (26 Nov 2026):** Free-roaming hunters route around impassable terrain and cannot kill close prey through blocked terrain. Shallow-water walking remains unchanged.

- **Balanced (23 Nov 2026; PR #195, pending merge):** Seasonal 2d, random 2–4d, hosted 3d, performer 1d. Random checks and shared cooldown 90d from start; seasonal endings never renew it. Gatherings 17–21h; work first, legacy festivals capped, elections unchanged.

- Hunting Spot shots and wolf counterattacks require current close range. Fox pursuits and catch reports use the selected species. Evening shifts settle at 23:00 without applying ecology warnings to earlier work.

- **Fixed (23 Nov 2026; PR #188):** Children form friendship-weighted groups of 2–4 and visit safe play areas. Groups keep travelling when separated, repair after a death, and cache failed site searches for the current leisure phase.
- **Fixed (23 Nov 2026; PR #187, pending merge):** Game version updates no longer reject saves with unchanged formats. Older 0.6.5.0–0.6.5.2 saves remain loadable; new saves use an independent format version.

- **Fixed (23 Nov 2026; PR #186, pending merge):** Couples at 100% courtship can marry regardless of processing order; partner conversations no longer disappear when the higher-ID settler initiates them.

- **Fixed (23 Nov 2026; PR #183):** When even the distance-based path-search budget runs out, walkers retry with capped increasing A* budgets and backoff; the closest-reachable blocked-destination search also retries instead of silently stopping.

- **Fixed (22 Nov 2026):** Stand points around a blocked destination are tried nearest the settler first, so a settler stops at the closest reachable tile instead of walking around an obstacle to a far ring.
- **Fixed (22 Nov 2026):** A route search's node budget now follows the trip length, so long cross-map walks are routed instead of reported pending forever; trade caravans no longer freeze at their own market door.
- **Fixed (22 Nov 2026; PR #181):** Large rocks block walking again; a blocked destination is approached from the settler's own side, at the closest reachable stand point, so a settler never freezes beside a goal it could reach; a packed house keeps a usable door.
- **Fixed (22 Nov 2026; PR #181):** Removed two stale references left by the visitor-camp retirement — an obsolete `hitTestCamp` export and a deleted visitor-spawn test — restoring the typecheck and unit gates. No gameplay change.
- **Fixed (22 Nov 2026; pending merge):** Children keep one playmate per colony day instead of rerolling hourly. Their inspector now shows playing or following, not a false home journey.
- **Fixed (22 Nov 2026, PR #178):** Affair chat: hourly 11.4% roll and 48-hour cooldown after success; affair progress unchanged. Renffr: hourly night roll at 0.42%, with a three-day gossip cooldown.
- **Refactored (22 Nov 2026; pending merge):** Farm and greenhouse weather-yield calculations now live with weather rules instead of grass ecology; gameplay unchanged.

- **Removed (22 Nov 2026; pending merge):** The two unreachable festival-performer reads left behind by the visitor-camp retirement are gone. Festival crowds still gather at the Square, and the courtship festival bonus is unchanged.
- **Fixed (22 Nov 2026, PR #172):** A route whose only tile is blocked reports unreachable instead of a one-step price; blocked same-tile pricing, small road-speed gains, fast-road waypoint overshoot, the pace cap and exact uncapped velocity calculations are repaired.
- **Fixed (22 Nov 2026, PR #172; consolidates #173):** Unified wildlife population policy. Rabbits recover to 150 and are protected below 35; wolf/fox caps are 6/8 and depend on available prey. Initial packs, breeding, replenishment and migration share the same limits.
- **Refactored (22 Nov 2026; pending merge):** 293 internal-only exports are module-private, three unreachable helpers are gone, story cards, env flags and file names have one owner each, so the audit and overlap gates pass. Call-graph artifacts regenerated. No gameplay, save or API change.
- **Fixed (22 Nov 2026, PR #172):** Corrected assignment and construction cadence documentation; standalone overlap checks refresh call graphs after source removals.
- **Fixed (22 Nov 2026, PR #171):** Unified path/walk rules, recovered blocked origins, reached exact destinations, guarded bridges and map edges, and distinguished search budgets from unreachable routes. Reused valid caches, removed duplicate A* work and corrected steering/metrics.

- **Fixed (22 Nov 2026, PR #170):** Caravans now wait for storage on arrival, retain undelivered exports on the saved route until space frees, and allow gold-for-iron purchases without a Market.

- **Fixed (22 Nov 2026; PR #169):** Schedule previews count assigned workers and construction crews, exclude ineligible settlers, and detect shifts with unchanged duration. Added regression tests.
- **Fixed (22 Nov 2026; PR #166):** Construction now settles at 23:00 after all legal shifts, without early production from newly finished sites. The expert-crew regression avoids the completion cap. New storage capacity and Silo spoilage apply at 23:00; skills and idle decay use witnessed work.

- **Refactored (22 Nov 2026; pending merge):** Broke two type-import cycles: placement reads world-map types rather than renderer types; grid and gameplay readers use narrow entity contracts; statistics and social record types live in leaf schemas. No gameplay or save-format change.
- **Removed (22 Nov 2026, PR #165):** Rival raiders no longer wander, poach wildlife or create battle effects on the village map. Warfare and diplomacy remain on the strategic world map, and legacy saves still load.

- **Removed (22 Nov 2026; pending merge):** No visitor camps or idle visitor NPCs spawn on the village map (first-week, mid-year and yearly event routes removed). Old saves discard visitors and their camps on load; strategic rivals, raids, resident immigration and trade routes remain.

- **Removed (22 Nov 2026, PR #159):** Retired active rival-building ownership, field and dead tests. Rival camps remain strategic-only; old saves still remove physical rival structures on load without restoring the field.
- **Wildkin lineage (pending merge):** Register human mothers and deer fathers, retain Wildkin ancestry in family trees and chronicle records, preserve Wildkin-to-Wildkin births, and let juveniles stay near their mother without forced departure.

**Merged PR coverage (PRs #130–#152; checked 22 Nov 2026).** This index links the merged work to its PR; the dated release notes below retain the detailed change descriptions. Only merged PRs are treated as part of `main`.

- **[PR #130](https://github.com/Rengerams/wilderfolk/pull/130) — Calendar CI:** Require the real-`gameTick` calendar-boundary regression job on PRs and main, without a continuous 720-day test.
- **[PR #131](https://github.com/Rengerams/wilderfolk/pull/131) — Lifecycle and load safety:** Stop leaked animation frames, protect imported/quick saves, add separate crash recovery, and guard war dialogs and strip demolition.
- **[PR #132](https://github.com/Rengerams/wilderfolk/pull/132) — Calendar/save regressions:** Remove duplicate festival restoration, consolidate election scheduling, align 288-tick fixtures, and protect Year-0 election loads.
- **[PR #133](https://github.com/Rengerams/wilderfolk/pull/133) — Pregnancy and immigration:** Apply the individual 85%-of-term medical threshold and admit groups only when recurring food demand and vacant beds allow.
- **[PR #134](https://github.com/Rengerams/wilderfolk/pull/134) — Master audit:** Fix movement arrival and blocked steering, worker death audio and clearing-mask updates, alongside simulation/rendering/performance audit work.
- **[PR #135](https://github.com/Rengerams/wilderfolk/pull/135) — Semantic duplicates:** Consolidate dialogue cleanup, settler lookups and shared input guards; record intentionally distinct implementations without weakening the gate.
- **[PR #136](https://github.com/Rengerams/wilderfolk/pull/136) — Obstacle routing:** Route purposeful settler/leisure walks around solid buildings and detect long-distance line-of-sight obstacles and corners.
- **[PR #137](https://github.com/Rengerams/wilderfolk/pull/137) — Building lookup:** Replace the Town Hall-only helper with one completed-player-building lookup shared by civic callers.
- **[PR #138](https://github.com/Rengerams/wilderfolk/pull/138) — Virtual Player build policy:** Avoid decorative construction and defer optional expansion when homeless settlers have no assignable beds.
- **[PR #140](https://github.com/Rengerams/wilderfolk/pull/140) — Stamina and courtship:** Calibrate daily stamina, require awake/nearby partners with valid on-shift contact, and repair semantic/dependency checks.
- **[PR #141](https://github.com/Rengerams/wilderfolk/pull/141) — CI and parity:** Check main pushes, preserve semantic baselines, fix the full-build and producer-comparison gates, and use real seeded/two-day parity coverage.
- **[PR #142](https://github.com/Rengerams/wilderfolk/pull/142) — Invention Fair:** Add its seeded 24-hour demonstration, outcome tiers, choices, and save/worker/legacy compatibility.
- **[PR #143](https://github.com/Rengerams/wilderfolk/pull/143) — Engineering standards:** Require canonical owners, one execution pipeline, accurate function/decision registration and focused tests.
- **[PR #145](https://github.com/Rengerams/wilderfolk/pull/145) — Regression alignment:** Update jail-staffing and dialogue tests to match active-worker coverage and daily social-scene limits; no gameplay rule change.
- **[PR #146](https://github.com/Rengerams/wilderfolk/pull/146) — Early-colony fixes:** Address staffing, housing/Virtual Player reporting, hunting and social feedback, and give legacy genetics backfill an owned seeded RNG stream.
- **[PR #147](https://github.com/Rengerams/wilderfolk/pull/147) — Saves and rollback:** Preserve acknowledged worker exit saves and visitor activity across reloads, reduce genealogy rollback cost, and strengthen boundary auditing.
- **[PR #149](https://github.com/Rengerams/wilderfolk/pull/149) — Audit gate repairs:** Correct semantic-overlap indexing, unify seeded random-point spawning, restore dependency/import-cycle checks and resolve worker-boundary false divergences.

**Not merged at this audit date (excluded from released changes):** [#139](https://github.com/Rengerams/wilderfolk/pull/139), [#144](https://github.com/Rengerams/wilderfolk/pull/144), [#148](https://github.com/Rengerams/wilderfolk/pull/148) and [#150](https://github.com/Rengerams/wilderfolk/pull/150) were closed unmerged. [#151](https://github.com/Rengerams/wilderfolk/pull/151) (workplace access/indoor duty) and [#152](https://github.com/Rengerams/wilderfolk/pull/152) (raid lifecycle/reporting) remain open; their proposed changes are **not yet part of main**.

---

- **Changed (22 Nov 2026):** Ordinary buildings may stand on all dry terrain, including mountains, snow and riverbanks; no unexpected inland terrain-only building bans. Roads remain walkable, docks/bridges retain river rules, and ground reinforcement keeps its own eligibility.
- **Fixed (22 Nov 2026):** Generated path grids now permit shallow-water wading as the walking rule already specifies; building grids still treat it as water, including after terrain edits.
- **Fixed (22 Nov 2026):** Save restoration and its inspector now recognize shallow water independently of walkability when validating Fishing Spots and compact terrain seeds; ground-reinforcement tests use actually unbuildable shallow water.
- **Fixed (22 Nov 2026):** Spotlight gatherings retry nearby ring positions instead of accepting distant walkability snaps, preserving the ring radius and participant spacing.
- **Changed (22 Nov 2026):** Removed the obsolete terrain-buildability forwarding predicate and now read the water rule directly throughout placement, generation, and grid checks; removed the empty no-build terrain overlay, retaining real placement verdict markers.
- **Fixed (22 Nov 2026):** Restore valid `jscpd` runner arguments after accidental malformed flags broke the main-branch duplicate-code baseline gate.
- **Fixed (22 Nov 2026):** Village identity now reflects player conservation, trade, buildings, diplomacy and recorded raids rather than starting wildlife or passive peace; the live portrait reads the current state only while its window is open, without scanning the Chronicle.
- **Fixed (22 Nov 2026):** The Goals portrait reads the latest mutable simulation state whenever Your path is open, including completed buildings and activated routes in the same hour. Closed windows do no portrait work; the stale hourly memo and lint suppression are removed.
- **Tested (22 Nov 2026; pending merge):** Replaced Goals portrait source-text assertions with a real Chromium UI regression through Overview → Progress → Your path. It checks same-tick building/trade changes, closed-window non-computation, and reopening.
- **Fixed (20 Nov 2026):** Workers reach accessible facades, count only movement-owner-confirmed detours as commutes, and hide while on duty except during emergency prey pursuit; route quotes use one sample per connected frontage stretch, and the worker delta preserves commute labels in the UI.
- **Fixed (22 Nov 2026):** Unified construction-crew indexing and assigned/idle worker counts in a single read-only owner. HUD, People screen, dashboard, simulation and diagnostics now share age, prison and rival-crew eligibility.
- **Fixed (22 Nov 2026, PR #160):** Vacancy swaps now reuse the canonical construction-crew index; staffing regressions cover reserved builders and stale workplace references.
- **Removed (20 Nov 2026):** Retired warfare leftovers: rival-camp entity rosters and settler UI, the POW release/execution reaction choices, unused militia strength wrappers and combat-log text classification. Legacy camp structures still migrate on load.
- **Fixed (20 Nov 2026):** Closing a colony saves its acknowledged state, visiting factions resume their activity after loading, and tick rollback shares unchanged family history.
- **Fixed (20 Nov 2026):** The call-graph index treated a multi-line signature as the whole function body, so the overlap gate compared signatures and reported eight phantom duplicates; it now finds the real body.
- **Fixed (20 Nov 2026):** Yearly props and wildlife spawn through one seeded random-point draw with a domain predicate, replacing two identical retry loops.
- **Fixed (20 Nov 2026):** The dependency audit is clean again (declared CSS dependency, no dead script or unused export), and the import-cycle gate now runs before it can be masked.
- **Fixed (20 Nov 2026):** The worker-boundary probe treats an explicit undefined property as absent, as every wire format does, so the six unexplained save and tick divergences are gone.
- **Changed (20 Nov 2026):** The dev server no longer forces a browser window, and a stale duplicate of the 120-day workflow is gone.

- **Removed (12 Nov 2026):** The unreachable enemy war-captive subsystem (capture, POW decisions, custody history and their save fields) was deleted; player imprisonment and raid mercy/tribute/raze reactions remain.
- **Fixed (12 Nov 2026):** Trade skill and the crew skill bonus are paid only for witnessed work; an assigned but absent settler no longer raises output or earns XP, including town-hall, hospital and hotel service.
- **Fixed (12 Nov 2026):** A free-time activity is drawn from the run seed for its whole leisure slot, so changing the seed changes free time and the activity no longer shifts at midnight.
- **Fixed (12 Nov 2026):** Predator scent survives a save and load instead of restarting cold, so prey do not stand beside a wolf after reloading.
- **Fixed (12 Nov 2026):** Patrol, crowd, birth and camp-wander positions use arithmetic sine and cosine, so browser and headless runs keep identical coordinates.
- **Fixed (12 Nov 2026):** Save feedback is the UI toast; the save no longer injects a floating text that the next worker tick erased.
- **Changed (12 Nov 2026):** The 06:00 social pass has its own decision-registry entry, and the write-permission query is documented as contract-test support.
- **Fixed (12 Nov 2026):** Neighbour and greeting rolls hash both settlers, so a low id can no longer share a salt with another social decision; greeting and workplace banter also share one per-person daily gate, and the rival-building inspector no longer carries a duplicate raid card.
- **Fixed (12 Nov 2026):** A full food site can seed an empty second food site, while the last essential worker and a donor's own coverage stay protected.
- **Fixed (12 Nov 2026):** Opening night waits for the support decision, so a lapsed support card no longer closes a show that never opened.
- **Fixed (12 Nov 2026):** Arrow retention is measured in simulation ticks instead of the wall clock.
- **Fixed (12 Nov 2026):** Stories, elections, omens and migration read one run seed, and combat and leisure rolls come from named seeded streams.
- **Fixed (12 Nov 2026):** Rival focus opens the strategic map instead of panning the colony camera; camp highlight keys are visitor-only and the legacy rival-building label is gone.

- **Fixed (11 Nov 2026):** Placement validity markers and the strip hint follow the ghost every frame, and the static entity and terrain layers stop rebuilding while nothing they draw has changed.
- **Fixed (11 Nov 2026):** Grass on the worker path renders its real energy, and render code no longer writes simulation fields.
- **Fixed (11 Nov 2026):** Loading a colony clears the previous colony's build mode and windows; startup no longer generates a Huge world before the player chooses one.
- **Fixed (11 Nov 2026):** A hung worker command or a failing recovery no longer freezes the colony for 30–74 seconds; the main thread keeps ticking inside a bounded budget.
- **Fixed (11 Nov 2026):** The intro theme resumes instead of rewinding on a click, and HTML and Web Audio playback share one gain.
- **Fixed (11 Nov 2026):** A custodian household is never split by the over-capacity repair, the weekly housing audit reports a housed custodian with a homeless minor, and the growth report counts only assignable beds.
- **Fixed (11 Nov 2026):** A welcomed refugee has a permanent genome and born marks from the moment of citizenship.
- **Fixed (11 Nov 2026):** An unstaffed Hotel lodges nobody; a blocked trade caravan resolves and refunds instead of stalling; rival-owned buildings cannot be repaired, upgraded or demolished.
- **Fixed (11 Nov 2026):** Challenge progress, the strategic map and the village sections update while open in worker mode.
- **Fixed (11 Nov 2026):** Social scenes play at most once per person per colony day, lifetime totals no longer shrink, the election tally credits only eligible ballots, and a wedding outcome cannot retarget another rival.
- **Fixed (11 Nov 2026):** A spouse id naming a pruned settler is cleared whatever the relationship status says, so a removed partner cannot leave an orphan bond.
- **Fixed (11 Nov 2026):** Yearly wildlife events spawn on passable ground, poaching goes through the wildlife-death owner, a hotel-bound guest reaches the door off camera, and visitor camps avoid rival camps.
- **Fixed (11 Nov 2026):** Terrain overrides survive a failed delta post, marks reach the replica on the next tick, and a rollback no longer keeps a dialogue cooldown.
- **Fixed (11 Nov 2026):** Gates that could not fail now can: the year harness asserts living settlers, the vacuous perf and scratch gates are gone, docs and comment checks fail loudly, and the ownership index has coverage floors.
- **Fixed (11 Nov 2026):** Off-screen settlers now keep their commanded walk and cover the same distance per game time as focused settlers; the 1-in-24 decision throttle remains.
- **Fixed (11 Nov 2026):** Production now pays only witnessed attendance: a crew that never reaches its post earns no output, while a settled all-zero or legacy day still uses its recorded hours.
- **Fixed (11 Nov 2026):** Buildings no crew can occupy (Wall, Gate, Watchtower, Barn, Silo, Storehouse, Mill, Square, Bridge, Preserve, decor) finish on their advertised days instead of 4.55×.
- **Fixed (11 Nov 2026):** The Defense preset now raises Barracks and Prison guards before the trades.
- **Fixed (11 Nov 2026):** An oversized custodian group is seated across homes when beds exist (custodian and youngest together), instead of staying homeless beside free beds.
- **Fixed (11 Nov 2026):** Expired story cards now resolve their chain with an explicit fate; a lapsed ranger gives a traveller's howler tale instead of falsely returning, and the guided campaign can still reach 5/5.
- **Fixed (11 Nov 2026):** A long terrain clear no longer drops patches; the village anchor, Town Hall service and visitor camp sites use the footprint centre and validated ground.
- **Changed (11 Nov 2026):** Pregnancy start, term jitter and due-date validation now have one owner; arriving and conceived pregnancies produce the same state.

- **Fixed (11 Nov 2026):** Village forge orders now advance on the same midnight production-day anchor as every other interval producer, so a queued order completes instead of consuming its inputs forever.
- **Fixed (11 Nov 2026):** The Wildkin is a real apex predator: it hunts deer and rabbit, pays full carnivore metabolism, deposits scent grazers flee, and spawns with its configured energy instead of becoming NaN on grass.
- **Fixed (11 Nov 2026):** Leaving a colony now saves it: the session stop saves before the loop is cleared, a pagehide write covers tab close, and starting a new settlement waits for that save before deleting the slot.
- **Fixed (11 Nov 2026):** Imported saves are hardened: malformed transient entries are dropped, non-finite entity energy and oversized building/map dimensions are refused, preventing a permanent freeze or loader hang.
- **Fixed (11 Nov 2026):** Loading or leaving a colony clears its pending demolition, family-tree and battle-report windows and stops its audio, so stale UI and silence no longer cross a session.

- **Changed (11 Nov 2026):** Engineering rules now prioritize coherent solutions over tiny patches, require single owners and complete function registration, encourage proactive design advice, and avoid unnecessary test proliferation.

- **Fixed (11 Nov 2026, PR #142):** Invention Fair outcome tiers now accumulate integer percentage weights, preventing floating-point error at the standard project's exact 60% boundary. Added tests for both sides of the outcome cutoffs.

- **Added (11 Nov 2026):** Invention Fair sponsorship now leads to a 24-game-hour demonstration, with four seeded result tiers, spectators, settlement consequences and recovery choices.
- **Changed (11 Nov 2026):** New fairs persist across save, worker and rollback boundaries; existing fairs in old saves retain their former choices and costs.

- **Fixed (11 Nov 2026):** The Invention Fair now rejects unsupported and stale-stage story choices instead of treating them as rejection or awarding free dismantle wood. An accompanying design audit separates current mechanics from proposed features.

- **Fixed (11 Nov 2026, PR #141 / review #135):** Registered the shared `inputGuards` boundary in the simulation decision registry with on-demand, read-only ownership, real save/view/worker callers and enforced registry test coverage.

- **Fixed (11 Nov 2026):** The invariant harness now uses the requested seed, and worker/main parity covers two full game days. See the supplementary simulation audit.

- **Fixed (11 Nov 2026):** The blueberry world-generation regression now uses a deterministic seed and accepts terrain-limited spawn counts up to the documented per-map cap instead of assuming every map can place the maximum.

- **Fixed (11 Nov 2026):** CI now runs standard checks and the production build on both PRs and `main` pushes; PRs retain affected-test selection, while `main` runs the full standard suite. Standard tests no longer rewrite the semantic-duplicate baseline.
- **Fixed (11 Nov 2026):** `npm test -- full` reaches its real `build` step, and the optional manual historical producer-parity workflow has a valid 7/30/360-day comparison loop and failure-safe Bash pipelines.

- **Changed (11 Nov 2026, PR #140):** Rebalanced stamina to ~30% at bedtime after 9h work and 8h leisure. Work costs 6/h, awake idle 2/h, walking 5/h; only actual breaks recover 5/h. Seven hours of sleep still restore 100%. Existing schedule-fatigue penalties stay separate.

- **Fixed (11 Nov 2026, PR #140):** Courtship now needs two awake settlers within 10 px; on-shift courtship is possible only when both actually work together at the same post. Each pair advances at most once per tick, and the selected-settler panel names the mutual courtship partner and percentage.

- **Fixed (11 Nov 2026):** Removed unused `liveSessionSave` export and registration; `GameErrorBoundary` remains the sole crash snapshot owner. Knip now includes CSS imports in its project scope.

- **Fixed (11 Nov 2026):** `npm run test:standard` rebuilds the call graph before updating the semantic-duplicates baseline, preventing deleted modules from causing ENOENT.

- **Fixed (11 Nov 2026, PR #127):** Added a 700px paved-commute regression: road-weighted time must preserve the two-hour job eligibility discount, without an unweighted Euclidean floor.

- **Fixed (11 Nov 2026, PR #127):** Individual shift workers now head home for seven hours of sleep before travel to early, night, prison, hospital and venue duties; commute/departure wins over sleep.

- **Fixed (11 Nov 2026, PR #127):** Patrol destinations reuse cached paths per tile; mixed-sign line-of-sight routes stop at exact raster corners. Added a north-only reachable house regression without replacing shared multi-facade pricing.
- **Changed (11 Nov 2026, PR #127):** Registered the realtime tickHumanLeisure entrypoint and its owner, caller and permitted movement writes in the simulation decision registry.

- **Fixed (11 Nov 2026, PR #127):** Routed facade fallback, disconnection-aware housing moves, safe building-frontage commute bounds, sticky prison-guard departures and independent cache regressions.

- **Changed (11 Nov 2026, PR #127):** Jobs, schools, housing, bot previews and settler steering now share walkable route evidence. Pending routes cannot authorize a new job or optional move; waypoint progress remains per walker. CI and large-colony verification are pending.

- **Fixed (11 Nov 2026, PR #127):** Walkability ignores non-solid scenery reservations and decorative building footprints, while completed solid structures still block and their removal rebuilds the grid.

- **Changed (11 Nov 2026, PR #127):** Integrated the existing shared-navigation checkpoint-A foundation with current main; directed immutable route quotes and three-way commute pricing are available for the domain cutover.

- **Changed (8 Nov 2026):** Civic systems now use a shared completed-building lookup for Town Hall staffing, elections, notifications and festivals, replacing the Town Hall-only lookup.
- **Fixed (8 Nov 2026):** Pregnancy integration keeps one individual-term hospital threshold while retaining staffed-ward routing, actual admission labels, birth-key genetics and normal duty-hour accounting.
- **Fixed (8 November 2026, PR #133):** Immigration now uses recurring meal demand rather than one-off food spending, avoids counting population growth twice, and admits only affordable groups with real vacant beds.
- **Fixed (8 November 2026, PR #133):** Pregnant settlers work until 85% of their individual term before hospital care; doctors follow the same rule, while the displayed percentage can exceed 100% for late deliveries.

- **Fixed (8 Nov 2026):** Building destinations now satisfy the arrival rule, and blocked zero-distance targets cannot produce invalid walking velocity.
- **Fixed (8 Nov 2026):** Settler death audio consumes transported death tallies, retaining one cue after the worker removes the deceased while departures stay silent.
- **Fixed (8 Nov 2026):** Terrain clearing refreshes the derived clearing mask while retaining unaffected regional ground caches.
- **Changed (8 Nov 2026):** Approach, commute and daily movement observations now run through the existing colony harness with --movement after normal simulation ticks.
- **Fixed (8 Nov 2026):** Audit A7 hot paths: a loaded colony keeps fast object properties, so the per-tick rollback backup costs about half as much and every later read of a loaded settler is cheaper.
- **Changed (8 Nov 2026):** Audit A10 family tree: the window now draws the shared generation model one row per generation with wrapping cards, names each relation and bond, lists missing records, and can include deceased relatives from genealogy history.
- **Fixed (8 Nov 2026):** Audit A10 accessibility: the reputation chip and save toast are announced, focus rings cover every control, graveyard and research copy no longer promise enemy graves or disabled disasters, and the Tauri CLI is a development dependency only.
- **Changed (8 Nov 2026):** Audit A12 duplication: the rivalry ladder has one owner, so the wedding story and diplomacy step relations along the same order.
- **Fixed (8 Nov 2026):** A panel window whose first module fetch loses a race with a reloading dev server fetches once more, so a stale chunk no longer drops the game onto the render-error screen.
- **Changed (8 Nov 2026):** Reaching a building is one rule again: the walk stops at any reachable wall on any side, and only the activity decides whether the settler goes inside, so a commuter no longer clears or sets indoor state.
- **Fixed (8 Nov 2026):** Every building now has one doorway outside its walls: settlers walk to it from any side instead of slipping in through the nearest wall, and the porch, hospital, hotel, prison and trade approaches all use the same point.
- **Fixed (8 Nov 2026):** A settler walking to a building in their free time, or a prisoner walking to the cell, now follows a route around the walls instead of pressing into them, so the walk actually arrives.
- **Fixed (8 Nov 2026):** Automatic staffing now tops a workplace's open posts up to its capacity from a workplace holding a clear surplus, instead of leaving every site with a single worker while other crews stay full.
- **Fixed (8 Nov 2026):** Audit A8 tick cost: the blocked-ground repair now reads only the ring around a stranded settler and compares squared distances, halving its cost in the 1,800-settler profile with an identical result.
- **Fixed (7 Nov 2026):** Audit A8 hourly spike: a child now picks a playmate from the first 32 nearby children and the neighbourhood walk stops there, so a crowded 3,000-settler colony no longer spends seconds on every hour boundary.

- **Fixed (7 Nov 2026):** Audit A8 tick cost: ambient chatter now reads the nearby settlers only after its chance roll, and a child who will not play skips the playmate scan, cutting a 1,800-settler tick from 625 to 106 ms with the same simulation result.
- **Changed (7 Nov 2026):** The manual builder crew button is gone from the building panel and the tutorials no longer ask players to fill or assign workers; crews staff themselves automatically.
- **Fixed (7 Nov 2026):** Audit A4 needs and ecology: an unheated winter day burns 1.5x nutrition, pollution grades with settlement size instead of pinning at the cap, and preserves now lower it.
- **Fixed (7 Nov 2026):** Audit A4 death records: a settler dying in wolf form counts as a human death, and the longest-life record now catches elders who die mid-year.
- **Fixed (7 Nov 2026):** Audit A8 frame cost: the loop reuses the measured canvas size instead of forcing a layout every frame, and a still or teleporting mover no longer allocates a position.
- **Fixed (7 Nov 2026):** A settler death now plays exactly one sound, a visitor or rival death stays silent, and the auto-player no longer treats an unstaffed farm as a food source.
- **Fixed (7 Nov 2026):** Audit A4 DNA contract: visitors and caravan traders are created neutral instead of receiving a genome and born marks, their saved DNA is dropped on load, their selection panel no longer shows aptitudes, and a personal mark must come from a source its definition allows.
- **Fixed (7 Nov 2026):** Audit A6 static layer: the cached trees, grass and buildings now repaint only when the world's static content changes instead of on every simulation tick, while a live construction site keeps animating.
- **Fixed (7 Nov 2026):** Audit A7 hot paths: a settler no longer rescans every building and faction list for camp, war-band, festival and hotel answers, and the population roster is counted once when nothing changed.
- **Fixed (7 Nov 2026):** Audit A7 render hot paths: sleeping settlers share one building index per tick, status badges rebuild only when the world changes, and movers reuse sampled ground-height vertices instead of re-reading the terrain.
- **Fixed (7 Nov 2026):** Audit A6 rendering: a local terrain change re-bakes only its own ground region, trees and buildings share one depth-sorted pass, paused overlays update at once, and terrain caches follow runtime map identity.
- **Fixed (7 Nov 2026):** Interaction audio looks deaths up by id instead of rescanning the whole roster for each one, so a large colony no longer pays a quadratic cost on every tick.
- **Fixed (7 Nov 2026):** Audit A4 lifecycle: stopped loops end their frame chain, a render boundary exports the colony, loads are confirmed without overwriting the quick-save, raid and warfare dialogs trap focus, bulk strip demolition is confirmed, and the unused desktop shell capability is gone.
- **Fixed (7 Nov 2026):** Audit A3 data integrity: legacy saves now scale every persisted tick field, worker faults replay only unapplied commands, election promises travel with the tick and roll back, and birth genomes follow their birth key.
- **Fixed (7 Nov 2026):** Audit A3 corrections: the gazette's first week reads colony days 0–6, rival growth follows stable camp identity, a valid flat genome loads unchanged, and building shade uses one hex parser.
- **Tests (7 Nov 2026, PR #132):** Restored the unmount-save CI contract after merging A5: a stopped loop or active crash recovery must prevent an exit save, without weakening either protection.
- **Changed (7 Nov 2026):** The current calendar has 288 ticks per day (12 per hour), with 00:00, 06:00 and 18:00 daily work phases; the 12:00 phase remains empty. Earlier release notes retain their historical tick rates.
- **Fixed (7 Nov 2026):** A1 follow-up removes duplicate festival restoration on save load, derives calendar test fixtures from the 288-tick day, and adds actual save-load regressions for stale festivals and Year-0 election state.
- **Fixed (7 Nov 2026, PR #131 A5):** Added a React crash screen with a last-available-snapshot JSON export. Crash unmount avoids replacing a healthy quick-save with an unconfirmed display shadow.
- **Fixed (7 Nov 2026, PR #131 A5):** Confirm bulk Alt-drag road/wall demolition with the number of segments before dispatching the command.
- **Fixed (7 Nov 2026, PR #131 A5):** Removed unused Tauri shell plugin and permission. Restored modal focus when the battle commentary controls change.
- **Tests (7 Nov 2026, PR #131 A5):** Expanded recovery, modal, strip demolition and overlapping-save failure/retry coverage; native Tauri and live browser checks pending.

- **Fixed (7 Nov 2026):** Stopped RAF chains from reviving after GameLoop disposal; isolated imported JSON saves from quick-saves with confirmation; added shared keyboard ownership and focus to battle and prisoner dialogs.
- **Added (7 Nov 2026):** Required fast `gameTick` midnight/Year-2 regression gate with targeted calendar coverage thresholds. It jumps directly to boundaries; the 720-day continuous simulation stays outside PR CI.
- **Fixed (7 Nov 2026):** Term elections, idle skill decay and visitor departures now run at 00:00 (SIM-01/02, TEST-16). Added `gameTick` regressions and corrected year-length invariant math; 230-ID audit remains open.
- **Fixed (7 November 2026):** The harness type check is green again: the day-boundary performance gate reads its measured report, the worker stall harness returns render leases, and the full-year audit shares the auto-player's food-producer set.
- **Changed (6 November 2026):** Every settler now carries fourteen inherited aptitudes; one signed activity evaluator gives each person real strengths and real weaknesses, and no genome is universally best.
- **Added (6 November 2026):** Settlers now carry personal marks — lucky, pretty, scarred and sickly — born once or earned by surviving a raid or a rare find. They are never inherited and are priced through the same activity factors as aptitudes, including a small lucky conception nudge.
- **Removed (6 November 2026):** The three-label trait system and the Lucky conception bonus are retired; old saves receive a deterministic fourteen-dimension genome on load.
- **Fixed (6 November 2026):** Every marriage check now uses one shared predicate, so a couple expecting a child keeps their marriage merit, spouse line, marriage marker and wedding sound instead of losing them for the pregnancy.

- **Changed (6 November 2026):** The settler inspector shows all fourteen aptitudes, derived highlights and the same activity effects the simulation uses.

- **Fixed (6 November 2026):** Trade caravans now spawn at a walkable hub door and route around rivers and buildings instead of walking into them, and caravan merchants are adults rather than children.

- **Fixed (6 November 2026):** Settlers meeting friends at a building now gather at its walkable frontage, and a friend across an obstacle is approached around it instead of into the wall.

- **Changed (6 November 2026):** The building inspector now spells out worker capacity and open positions, badges the staff section with the count, and shows a Prison's guard posts separately from its prisoner cells.

- **Changed (6 November 2026):** The Daily council's food chart now labels calendar days, plots consumed food against production, and states the colony's daily settler need and how many days its store covers.

- **Fixed (6 November 2026):** Lovers now route around obstacles to a shared outdoor doorstep for a rendezvous instead of walking into the chosen house's walls.

- **Fixed (6 November 2026):** Settlers now walk around completed farms, houses and other structures instead of cutting through their footprints; roads, bridges, the square and reinforced ground remain walkable.

- **Fixed (6 November 2026, PR #126; CI verification pending):** Seeded colony starts with legal, reachable homes and food producers instead of impassable river sites; the unaltered 90-day food-survival gate remains authoritative.
- **Changed (6 November 2026, PR #126; CI pending):** Food expansion uses safe surplus transfers; normal immigration now checks future food demand before accepting families. Commute A* retries occur once per staffing pulse.

- **Fixed (6 November 2026, PR #126; runtime unverified):** Save-load reconciles vacancies using its restored navigation grid, with path-grid caches also keyed to the actual map identity; incumbent jobs remain unchanged.
- **Fixed (6 November 2026, PR #126; runtime unverified):** Auto-play no longer builds food sites without an available adult after pending food vacancies, while urgent verified food shortages bypass only the transfer cooldown and retain protected donor staffing.
- **Changed (6 November 2026, PR #126; runtime unverified):** Unasserted 90-day diagnostic moved out of the unit suite into an explicit standalone runner; diagnostic globals are restored on exit.
- **Tests (6 November 2026, PR #126; runtime unverified):** Added blocked-save-commute and seven-day no-free-worker regressions; retained checks for safe famine staffing and housing-dead-end action priority.

- **CI (6 November 2026, PR #126):** Restored full PR quality gates; semantic-duplicate checks now compare against a baseline generated from the actual previous main revision instead of failing on a missing baseline file.

- **Fixed (6 November 2026, PR #126):** Auto-play resolves blocked homeless housing by clearing eligible redundant outbuildings or expanding existing residences before optional food construction; the existing housing and demolition tests remain strict.

- **Tests (6 November 2026, PR #126; runtime unverified):** The batch-repair fixture now supplies spare housing and checks the correct stone remainder against its 200-unit baseline; existing forge fixtures already avoid incidental Store-expansion decisions.

- **Fixed (6 November 2026, PR #126):** Loading an older save no longer runs the retired manual-Church migration and removes existing Priest jobs. Legacy manual flags normalize to automatic staffing without clearing valid assignments.

- **Fixed (6 November 2026, PR #126):** Store expansion runs late in auto-play, after research, repairs and recruitment. Capacity uses completed player buildings; regression tests cover stale snapshots, thresholds, rivals and unfinished Stores.

- **Tests (6 November 2026, PR #126):** Replaced retired manual-job command assumptions with construction-command transport and automatic staffing cases; repaired the diagnostic probe's missing log directory.

- **Fixed (6 November 2026, PR #126; runtime unverified):** Node-limited commute checks now retry with bounded increasing A* budgets. One expanded search is allowed per pass; unresolved terminal routes stop retrying.

- **Fixed (6 November 2026, PR #126; runtime unverified):** Workforce cache now rechecks on 60-day transfer cooldown expiry and when unhoused applicants change path cells. Existing job stability remains.

- **Fixed (6 November 2026, PR #126; runtime unverified):** Route-search budget deferrals keep staffing pending, so the next assignment pulse retries instead of caching an incomplete workforce for a week.

- **Fixed (6 November 2026, PR #126; runtime unverified):** Registered legacy staffing-mode writes; minimum-coverage rebalancing finishes before caching and retries alternate reachable donors.

- **Changed (6 November 2026, PR #126; runtime unverified):** Food expansion uses measured yield instead of interchangeable producer counts. New colonies use a crop-only bootstrap estimate; shortages still prompt expansion.

- **Docs (6 November 2026, PR #126):** Housing buckets use current member IDs, not permanent household IDs. The final daily pulse revisits every unit; no migration was needed.

- **Fixed (6 November 2026, PR #126; runtime unverified):** Hiring and transfers require a reachable commute of at most two hours. Unpriced routes defer assignments; existing jobs remain intact.

- **Changed (6 November 2026, PR #126; runtime unverified):** Workforce reconciliation skips unchanged staffing states using a lightweight signature and weekly repair pass.

- **Fixed (6 November 2026, PR #126; runtime unverified):** Virtual Player Store expansion uses actual completed-building wood/stone/iron storage pressure, not the gold-stock or population producer-count condition; pending construction and resource reserve rules remain.

- **Changed (6 November 2026, PR #126; runtime unverified):** Removed manual job controls. Existing jobs persist and legacy manual settings switch to automatic staffing; construction and housing remain separate.

- **Fixed (6 November 2026, PR #126, unverified at runtime):** Moon Howler transformation uses 22:00 on a full-moon day through 06:00 the next morning, not also the preceding 00:00–06:00 interval.

- **Fixed (6 November 2026, PR #126, unverified at runtime):** Moon Howler dashboard and Population indicators distinguish a dormant curse from an actively transformed werewolf; correction of stale 20:00 nightfall text.

- **Docs (6 November 2026):** Added pathfinding audit: new automatic staffing and worker transfers must obey the canonical two-hour reachable-commute rule, while existing jobs persist through transient route failures.

- **Docs (6 November 2026):** Recorded two static-audit findings and proposed persistent automatic workforce assignment, removing individual manual staffing without daily job reshuffling; no gameplay behavior changed.

- **Fixed (6 November 2026):** Raid gold spoils now enter through the shared capped-resource path, so the configured gold storage maximum applies and the gain is recorded like every other resource.

- **Fixed (6 November 2026):** A malformed or incompatible worker reply is now rejected before host bookkeeping and triggers worker recovery instead of leaving the displayed colony stale.

- **Fixed (6 November 2026):** Same-phase daily spawns are folded into the working population list before later daily systems read counts, migrations or ecology.

- **Fixed (6 November 2026):** Free-roaming hunting now records the food that actually reaches storage in the daily food ledger, matching Hunting Spot production.

- **Fixed (6 November 2026):** The population and bed snapshot now notices building level, type, completion and ownership changes instead of relying on callers to invalidate it.

- **Fixed (6 November 2026):** Render-buffer returns now carry an acquisition lease, so a delayed duplicate cannot free a slot the worker has already reused.

- **Fixed (6 November 2026):** A failed Node worker transfer no longer retries a message that may contain detached buffers; it reports a worker fault instead.

- **Fixed (6 November 2026):** Worker initialization now rejects unsupported feature requests, and the host discards render data whose schema version does not match.

- **Fixed (6 November 2026):** Auto-play now plans food capacity at the measured farm yield and raises two food sites during a sustained deficit, so the seeded producer colony no longer starves.

- **Changed (6 November 2026):** Test fixtures build a smaller or terrain-free world and reuse it across cases, roughly halving the unit suite; the two year-long integration gates now run together.

- **Fixed (3 November 2026):** Food production now runs after the workday and uses verified on-post hours where recorded, falling back to scheduled hours for unobserved or legacy attendance.

- **Fixed (3 November 2026):** Work left for a different site is no longer credited to the current building, empty ledger days are kept, and the dead silo food branch is removed.

- **Fixed (3 November 2026):** A blocked commute no longer freezes the settler; it keeps a wall-sliding step so the stuck recovery can reroute.

- **Fixed (3 November 2026):** Commuters use their full fractional travel lead, and divorced cheaters are rehoused away from their ex before release.

- **Fixed (3 November 2026):** Bridges may use the land approach beside the river they span instead of requiring the whole footprint to be river or bank.

- **Changed (3 November 2026):** Households can swap two occupied homes when both commutes improve; a straight-line floor skips impossible route searches.

- **Fixed (3 November 2026):** A stopped performance report stays readable until the next profiling start instead of being wiped immediately.

- **Fixed (3 November 2026):** Settlers and patients now walk to a building's actual footprint-relative entrance instead of a point half a footprint away, so they no longer stall against the wall.

- **Fixed (3 November 2026):** A due work commute now outranks the home preference, so settlers leave before 07:00 instead of only at shift start.

- **Fixed (3 November 2026):** Secret affairs no longer open before the colony shift starts; off-duty time after the shift remains available.

- **Fixed (3 November 2026):** The Spotlight performance now stages the girl in the true middle of the Village Square instead of half a building south-east, where she could stand behind a silo.

- **Changed (3 November 2026):** Each Spotlight line now plays in a fixed caption bubble centred under the title banner, so the girl and her ring stay fully visible instead of sharing the stage with a speech bubble.

- **Changed (3 November 2026):** The Spotlight performance now frames its stage much closer, and the camera returns to the exact view the player had when the scene ends.

- **Fixed (3 November 2026):** Soldiers away with the war-band are no longer drawn standing in the village or as dots on the minimap, and their status reads "Away with the war-band" instead of walking home to sleep.

- **Fixed (3 November 2026):** A doctor past 80% of a pregnancy no longer runs ward rounds; near term she is a patient like anyone else.

- **Fixed (3 November 2026):** Sick or grieving settlers now seek hospital care even when stamina is above half, including during their shift.

- **Fixed (3 November 2026):** Hospital care now reads a settler's stamina reserve instead of the legacy energy mirror, so a rested settler is no longer shown as exhausted in the ward.

- **Fixed (3 November 2026):** A running Spotlight performance now hides settler name plates, status discs and the gold upgrade frames, pennants and level tags on buildings, so the girl and her cast are not buried under interface marks.

- **Fixed (3 November 2026):** At overview zoom, wildlife now shrinks to small species-coloured markers like settlers, instead of staying 18–26 px tall while the village shrinks.

- **Fixed (3 November 2026):** Settlers can enter a large hospital from its door instead of hovering outside the footprint centre until they never rest.

- **Fixed (3 November 2026):** School pupils, well visitors and venue crowds each take their own place instead of stacking on one cell in front of the building.

- **Fixed (3 November 2026):** The rare Spotlight performance now stands the girl in the middle of an evenly spaced ring of performers, instead of a crushed arc that hid her and stacked the men on each other.

- **Fixed (2 November 2026):** Youth conception now follows the retained youth link: while one sweetheart is 18 and the other is still a minor the pair can conceive in either direction, and the route closes once both are adults.

- **Fixed (2 November 2026):** The logistics overlay now refreshes when a paused command changes the world without advancing the tick, instead of drawing the previous projection.

- **Fixed (2 November 2026):** A rival camp that spent its last action gathering now reads “Gathering supplies” instead of “Quiet at camp”.

- **Fixed (2 November 2026):** Two rival camps can no longer share a display name, so their contact history cannot mix.

- **Fixed (2 November 2026):** A rival war-band whose camp is gone is now pruned on load and at the daily pulse instead of lingering on the map.

- **Changed (2 November 2026):** Rival camps no longer carry a building-id list; they never own structures on the player's map.

- **Changed (2 November 2026):** Social-life checks now read the configured work hours, while school keeps its own 09–15 day; the legacy default-window schedule wrappers are gone.

- **Added (2 November 2026):** The development performance panel now lists relocated households — moves, repeats, unhoused moves, phases and reasons — for the churn investigation.

- **Fixed (2 November 2026):** A parent’s home preference and child leisure now follow the configured work hours instead of the legacy 07–16 default.

- **Fixed (2 November 2026):** A leader's death now announces the succession election even though the office is cleared immediately, instead of arming the date silently.

- **Fixed (2 November 2026):** An overfull home now unhouses only the settlers above its bed count, so a one-bed excess no longer empties a whole household and leaves beds unused.

- **Changed (2 November 2026):** Homeless, custody, capacity, surplus, leave-home, commute and couple relocations now share one plan-and-apply decision path; manor seating stays event-driven.

- **Changed (2 November 2026):** The housing entry can resume from an existing run ledger, which pins the end-to-end retry past a refused destination.

- **Changed (2 November 2026):** Housing eligibility is now one predicate used by pickers, diagnostics and population growth, so rival, unfinished and non-residence buildings cannot leak in.

- **Changed (2 November 2026):** The housing benchmark now gates a five-second tick ceiling and reports moves per household-year, homeless-days and churn over 30 and 360 days.

- **Fixed (2 November 2026):** Housing now counts a cursed Moon Howler in the traits exactly as in the beds, counts a withheld household once, and counts a couple as one pair.

- **Changed (2 November 2026):** Divorce follows infidelity: the betrayed spouse keeps the home and children, the cheater leaves alone, and the old one-hop household reshuffle is gone.

- **Fixed (2 November 2026):** A dead leader no longer stays in office while an election is pending; the office is cleared and the family keeps the manor until the successor is chosen.

- **Changed (2 November 2026):** Manor seating is confirmed as event-driven only (colony start or a new election); ordinary housing phases never decide it.

- **Changed (2 November 2026):** The old housing-needs predicate is no longer part of the public surface; the relocation plan owns move-or-stay, and the three suites that called it assert planner outcomes.

- **Changed (2 November 2026):** Marriage housing now goes through the relocation plan, so a couple and their minors are placed by the same decision path as every other household; only manor moves still decide outside it.

- **Fixed (2 November 2026, PR #120 follow-up):** Restored current Virtual Player ownership, schedule and workday registry details after the prior merge accidentally replaced newer main records. The original meal-helper and changelog guard fixes remain.

- **CI (2 November 2026):** Run small- and medium-colony benchmarks for two days and the large-colony benchmark for three on every PR; restore tracked or clean untracked comparison harness files before checkout. Strict real-work credit remains mandatory.

- **Fixed (2 November 2026, PR #118):** Midnight now credits the actual previous workday, including human shifts recorded before Moon Howler transformation. Keeps the strict three-day large-population audit without duplicate credits; CI pending.

- **Fixed (2 November 2026):** Seeded Virtual Player benchmarks now rebuild entity and spatial runtime caches after a worker command replaces the world. Prevents stale entity references from losing real shift credits at 1,800 settlers. Added regression coverage; large-scale CI verification pending.

- **Documentation (2 November 2026):** Aligned the ownership and decision registries with real nighttime chat termination, worker preview gates, food-target planning and refugee-choice policy.

- **Tests (2 November 2026):** Updated ground-bake regression to require visible forest-clearance changes; kept the snowy-clearing colour check meaningful without relying on an overstrict one-pixel threshold. Renderer logic unchanged.

- **Tests (2 November 2026):** Home chatter regressions now use real arrival logic; food-planning fixtures follow the current producer target, and the decision registry verifies actual writers. Normalized the reinforced-soil sprite filename to lowercase.

- **CI (2 November 2026):** Small, medium and large population benchmarks now run for every pull request targeting main. The duplicate producer-colony workflow is manual-only; the automatic simulation gate remains active. Criteria unchanged.

- **Changed (2 November 2026):** Pull requests run unit tests affected by their changes and imported dependencies. Main retains the full suite; project-wide static checks and build remain required.

- **Fixed (1 November 2026):** Virtual Player plans food for six mouths per two-worker Farm, restores understaffed food posts during shortages, and preserves manual staffing. Real food consumption and the strict long-run gate remain unchanged; CI verification pending.

- **Fixed (1 November 2026):** Settler lists and selections now refresh after worker ticks that complete during pending schedule changes, without rebuilding for unchanged lightweight commands.

- **Fixed (29 October 2026):** Work-hours previews now index eligible settlers once and use lightweight pending schedule updates, reducing expensive UI work in large colonies.

- **Fixed (29 October 2026):** Worker-owned building upgrades no longer clone the whole colony before changing one building; isolated callers remain protected. Large-save verification pending.

- **Changed (2 November 2026):** Commute relocations now go through the same relocation plan as housing, so only the manor and couple moves still decide and write outside it.

- **Fixed (2 November 2026):** A minor with a free bed at their custodian's home now moves there even when the family home still fits, and an orphan already living with their guardian completes adoption without a relocation.

- **Fixed (2 November 2026):** A capacity eviction no longer marks the vacated home as visited, so the same run can re-seat the evicted household when a bed is free; run stats now count capacity and repair moves.

- **Fixed (2 November 2026):** An adult child leaving the family home now takes only their minor household, so an independent adult grandchild keeps their own home; a home vacated during the pass is offered to later candidates.

- **Changed (2 November 2026):** Capacity and custody now go through the same relocation plan as homelessness: a capacity household is ranked, retried and moved before anyone is made surplus, and surplus only unhouses when no home fits.

- **Fixed (2 November 2026):** The roads, walls and navigation architecture and ownership records no longer cite the removed building-actions compatibility facade; the surviving game-engine boundary is documented and the decision owners match the current modules.

- **Fixed (2 November 2026):** A colony now settles into the same homes whatever order its settlers are supplied in, so a worker hand-off or save load cannot reshuffle its housing.

- **Changed (2 November 2026):** Spotlight Lore now uses the normal settler-chat speech bubbles, not a separate HTML balloon. The spotlight is wider; a completed Village Square hosts the cast and hides unrelated settlers visually until the scene ends. Otherwise, normal gathering remains.

- **Changed (2 November 2026):** Skill, trait, career and childhood-bond data now cross to the display only when they change (with a periodic refresh); on a 2,200-settler save the steady tick payload fell from 2.76 MB to 2.46 MB, 64% below the original 6.79 MB.

- **Fixed (2 November 2026):** A household evicted by the capacity pass is retried against the next fitting home instead of being left outside until the next housing run; one refused destination no longer ends the placement attempt.

- **Changed (2 November 2026):** Trees and grass now travel once and only when the roster changes instead of every tick; on a 2,200-settler save the steady-state tick payload fell from 3.0 MB to 2.76 MB, 59% below the original 6.79 MB.

- **Changed (2 November 2026):** Standard CI now baselines existing textual and behavior-level duplicate groups and fails new ones, so old duplication can be paid down without new copies slipping in.

- **Changed (2 November 2026):** Housing convergence counts real moves instead of needy households, so an over-subscribed colony stops after a no-progress pass instead of running all 24; a 2,200-settler load fell from ~8.5 s to ~2.5 s in an A/B with identical assignments.

- **Changed (2 November 2026):** The daily social pass copies each settler's friendship, feud and peak maps once per pass instead of once per write, cutting that pass from ~4.5 s to under a second at 2,000 settlers.

- **Fixed (2 November 2026):** Work status, work sounds, town-hall hours and home preference now use the configured work window (07–16 by default, or the player's custom hours) instead of the old hard-coded 07–18 fallback.

- **Changed (2 November 2026):** A tick now ships a settler's friendship, feud and feud-peak maps only when they changed, and the display keeps the rest; on a 2,200-settler save the steady-state tick payload fell from 6.8 MB to 3.0 MB.

- **Fixed (2 November 2026):** Settlers could end up with more than six close friends (legacy saves carried up to 31, and one unilateral bond could sit over the cap). Loading now trims each settler to its six strongest bonds.

- **Changed (2 November 2026):** The housing pass reads a maintained player-resident count instead of rescanning every settler for each housing unit, cutting a 2,000-settler save's load from ~2.2 s to ~1.5 s.

- **Changed (2 November 2026):** The performance profile analyzer now reports GC, native and loader time, the caller chain behind each self-time leader, call edges, per-step breakdowns with a --root drill-down, and line hotspots when the profile has them.

- **Changed (2 November 2026):** The daily worker rebalance now reuses the assignment index count instead of rescanning the colony per workplace, cutting the staffing pass at 2,000 settlers from ~0.93 s to ~0.20 s.

- **Changed (2 November 2026):** Loading a large colony now builds one kin index per housing unit instead of parent arrays for every comparison, cutting a 2,000-settler save's load by about a quarter.

- **Changed (2 November 2026):** Rollback snapshots share the relationship records instead of cloning them every tick, and their writers replace the record first. A 2,200-settler colony's rollback snapshot fell from ~56 ms to ~21 ms per tick.

- **Fixed (2 November 2026):** Settlers now enter their assigned home from any side; entry no longer assumes a south-only porch and no longer targets a point inside tall houses.

- **Changed (2 November 2026):** Automatic staffing keeps one per-building worker count for the whole pass instead of rescanning every settler per vacancy, halving the daily assignment spike at large colonies.

- **Changed (2 November 2026):** Repeated worker faults log once per window instead of every occurrence, and the opt-in profiler splits the rollback snapshot into entity, building, genealogy and grave sections.

- **Fixed (2 November 2026):** Reinforced ground now reaches the display world, so the prepared soil is visible and buildings can be placed on it immediately.

- **Added (2 November 2026):** Raid battles now open a Football-Manager-style text match with a live scoreline, paced commentary, match stats and a full-time fate decision.

- **Changed (2 November 2026):** A peace treaty no longer blocks a raid; attacking breaks it at a reputation cost, and villagers react to the broken pact.

- **Changed (2 November 2026):** Rival camps are spaced across the map and snapped to walkable ground; old rival parties and raid overlays no longer draw on the village map.

- **Changed (2 November 2026):** Exterminating a surrendered rival now directly asks the question, kills every remaining inhabitant and releases no one.

- **Changed (2 November 2026):** Hotel lodging uses one per-tick hotel and settler-bed index and keeps a valid reservation without rescanning every entity, cutting the largest tick cost at large colonies.

- **Changed (2 November 2026):** Election ceremonies use one per-tick seat index, and history sections ship by owner revision instead of a JSON fingerprint every tick.

- **Changed (2 November 2026):** All ambient chats now live in one centralized source; a settler no longer repeats a line they said in the last three days, while another settler may use it, and solo/paired scenes still require one/two real settlers.

- **Changed (2 November 2026):** Town Hall food-aid dialogue now names the bread and grain the petition actually grants.

- **Added (2 November 2026):** The rare Spotlight performance can be staged on demand from the developer menu or the debug Guide, with the cast already on its marks in the loaded colony.

- **Changed (2 November 2026):** Render-tick metadata is rebuilt on the host from the packed buffer instead of being shipped beside it, cutting the render delta by about a third; the transient delta protocol advances.

- **Fixed (2 November 2026):** The rare village spotlight now casts any off-duty man and skips whoever is actually on shift, instead of ruling out whole professions.

- **Fixed (2 November 2026):** The spotlight still focuses the camera and starts its score when a throttled tab skipped the intro, and never starts the score during the applause.

- **Fixed (2 November 2026, PR #120):** Removed the unused meal-hour export and synchronized the ownership and decision registries. The changelog slash-prose guard fix is included in this PR.

- **Fixed (2 November 2026):** Worker requests now wait for the shared census-name gate, and failed local recovery ticks preserve pending simulation time.

- **Fixed (2 November 2026):** Transferable render buffers now reject nonexact sizes; the worker stress harness returns render leases and checks real save acknowledgements.

- **Changed (2 November 2026):** Worker rendering reuses the alive roster and slot lookup; tick transfers omit redundant catalogue entities and repeated cache invalidation. Delta protocol advanced.

- **CI (2 November 2026):** Extend only the 1,800-resident real-colony benchmark to three days so its later-settling career credits enter the measured audit. Keep real work credit mandatory; use tracked-file restore (or untracked cleanup) before switching baseline to candidate.

- **Fixed (2 November 2026):** Affairs can take place outdoors; indoor rendezvous only use a completed residence assigned to one of the lovers, never an unrelated house. Either partner selects the same eligible venue and spouse-occupied marital homes remain off limits.
- **Fixed (2 November 2026):** The changelog CI check no longer mistakes prose containing a slash for a nonexistent filename.

- **Fixed (2 November 2026):** CI sleep-chat fixtures now require actual indoor arrival; the dialogue ownership test accepts persisted scene history. The obsolete ground-bake assertion now checks forest clearing affects pixels, and the clearing contrast check tolerates pixel rounding.
- **Fixed (2 November 2026):** Normalize the committed soil sprite to `ground_soil.png`, matching the intended local spelling. Preload, renderer, catalogue and asset register use the same case-sensitive path.

- **CI (2 November 2026):** Run 250-, 750- and 1,800-person performance benchmarks on every pull request targeting `main`, including documentation-only changes. Remove the PR #99-only job conditions and file path filters; manual stress runs remain available.

- **Fixed (1 November 2026):** The 23:00–06:00 night now restores empty rest and stamina to 100% in seven actual sleep hours. One shared rate in `advanceHumanNeeds` handles all eligible sleep sites; six hours remain insufficient.
- **Fixed (1 November 2026):** Lovers now choose the same tryst house regardless of caller order. One `observeHumanSleep` checks actual indoor sleep before recovery; exhausted settlers can still finish scheduled walks home.

- **Implemented (29 October 2026, PR #91):** Rare Spotlight Lore gathers actors for a cinematic reveal, captions, music, applause and a skippable farewell. Browser acceptance remains unverified.

- **Fixed (29 October 2026):** Route-search counters now reach the session bucket once per tick, so the pathfinder report stops reading zero; measurement turns them on and off with the profiler. Development instrumentation only, no route or gameplay change.
- **Added (29 October 2026):** The CPU profiler reports the A* shape behind the pathfinding stages too: route searches per tick, nodes per search, node-cap and early-reject shares, waypoint cache hit rate and line checks, counted only while a measurement runs.

- **Changed (29 October 2026):** The route search allocates nothing per node: its open set and step directions are flat typed arrays. Routes are identical, and a measured search fell from 1.05 to 0.58 ms on a blocked 256-tile grid.


- **Fixed (29 October 2026):** The development server no longer blocks the game from loading with a missing cookie parse error from the router's cookie helpers; that CommonJS dependency is now prebundled with the router.

- **Fixed (29 October 2026):** Loading a save no longer reopens the colony zoomed further out than the map covers, and enlarging the window lifts the zoom to match, so the empty backdrop no longer frames the map.

- **Fixed (29 October 2026):** Zooming out now stops once the map covers the viewport, and the camera stays on the map at that limit, so a large colony can be framed without a black band on every side. Panning stays free while zoomed in; preset zoom levels respect the same limit.

- **Changed (29 October 2026):** Simulation randomness snapshots list streams in a fixed order, so the same positions serialise identically whichever owner drew first. Prerequisite for spreading one tick across several shards.

- **Fixed (29 October 2026):** Election-ceremony attendance and gathering slots no longer rescan the whole village for every settler. On a 2000-settler save the per-tick cost dropped about thirtyfold, with identical attendees and positions.

- **Added (29 October 2026):** The selected settler shows a personality and career inspector: saved traits with their advantage and disadvantage, an advisory job fit, and only genuinely credited work days, tiers and apprenticeship dates. Missing records read as no recorded work.

- **Fixed (29 October 2026):** The decision registry's own contract test was red on main: it omitted three registered read-only owners and demanded writes from two of them. The pinned key list and read-only rule now follow the existing registry rows.
- **Fixed (29 October 2026):** Timed-out worker commands are not replayed after recovery; later commands retain order and timeout logs identify the operation. Large-colony slowdown needs separate profiling.

- **Dialogue variety (29 October 2026):** Cycle eligible speech per resident, retain recent choices and cool down repeated one-line chatter. Route pregnancy, family and famine speech by real participants and restore nine archived variants.
- **Fixed (29 October 2026):** Demolishing unused roads, walls or buildings no longer triggers colony-wide housing and staffing reassignment. Only displaced households run the bounded housing sweep; workforce reconciliation runs when staff or crews are displaced.
- **Fixed (29 October 2026):** Saves temporarily halt new worker ticks and settle earlier commands before exporting. Recovery or a worker swap cannot silently write an unconfirmed display copy. Four regressions added; large-colony browser verification pending.

- **Fixed (29 October 2026):** Chronicle relationship, school, famine, prisoner and death prose now uses citizen names without numeric prefixes. Stable numbered identities remain for search and grave records, with regression coverage.
- **Fixed (29 October 2026):** Auto-fill no longer copies the worker-owned simulation world before staffing. Isolated commands still copy; regression checks equivalent assignments. Large-colony verification pending.

- **Spotlight integration (PR #91):** The central dialogue owner now supplies frozen group captions from JSON, while the stage owns timing and visuals. Wired the two uploaded MP3 tracks into the existing music and effects buses and added regression coverage.

- **CI (PR #91, 29 October 2026):** Consolidated duplicate Spotlight caption-boundary lookup into one resolver; fingerprint-reviewed the distinct discard-versus-consume presentation state contracts against existing tests. Strict semantic overlap gate retained.

- **Fixed (PR #91, 29 October 2026):** Corrected the Spotlight's outdated `humanSchedule.personDayRoll` import to its canonical `simRng` owner, addressing the 120-day CI ESM import failure without changing the RNG sequence or event probability.

- **Fixed (PR #91 CI):** Spotlight and its tests import daily rolls directly from the canonical simulation RNG owner; fixed the stale module import. CI verification pending.

- **Fixed (PR #91, 29 October 2026):** Spotlight now claims the shared overlay keyboard contract while active. Gameplay shortcuts no longer pass through; Escape invokes the same scene Skip callback. Added a keyboard ownership regression; browser and CI validation pending.

- **Fixed (29 October 2026):** Worker entity interpolation now follows acknowledged ticks, not queued requests. Presentation timing resets on pause, restart, session changes and fallback. Regression covers shared worker worlds and same-tick command replies. No gameplay or save changes.

- **Fixed (PR #99):** Career shifts and credited days share canonical player membership, including legacy explicit player markers. Foreign factions remain excluded; regression tests added.

- **CI (29 October 2026):** Added a changed-function overlap gate against the call graph. Unreviewed matches block PR CI; deliberate differences need fingerprint-pinned, test-backed approvals. Existing gameplay is unchanged.
- **Changed:** Centralized deterministic per-settler daily rolls in the simulation RNG owner, with direct caller imports, consistent ownership and unchanged gameplay outcomes.
- **Fixed (29 October 2026):** Grassland clearing overrides now blend alpine ground art without changing saved terrain. Founding settlers keep full sprites at overview zoom; larger crowds retain brighter markers. Added visual and LOD regression tests.

- **Fixed (PR #99 Moon Howler tests):** Align five lifecycle and replacement-roll assertions with the established 22:00 Moon Howler nightfall. The village's ordinary 23:00 schedule and simulation logic are unchanged.

- **Fixed (PR #99 CI):** Remove the temporary untracked population benchmark harness after running the baseline and before checking out the PR head; preserves the same harness, comparison methodology and manual 180-day mode. Latest-head CI verification pending.

- **Tests (PR #91):** Fixed male-only cast fixture and cast-order assertions without weakening runtime validation. CI pending.

- **Spotlight audit (PR #91):** Fixed lost cinematic zoom on centered targets, prevented stale background music from playing over the score, and restricted the speaking chorus to eligible adult men. Added targeted regressions.

- **Spotlight cinematic opening (PR #91):** Added instant blackout, hidden camera focusing, girl's spotlight, timed soundtrack cue and gradual reveal before dialogue. Instrumental streams through the normal music bus and fades before applause; the uploaded MP3 is now included.


- **Spotlight applause (PR #91):** Added a 6.1-second excerpt of the supplied cheering audio on the game-settings-aware SFX bus, a 6.4-second finale, visible clapping icons and a small bow; skipping scenes or loading saves safely stops playback. CI pending.

- **Fixed (PR #91):** Constrained rare Spotlight gathering slots to playable map bounds and rejected invalid placement before recording a 90-day cooldown; added an edge-placement regression.

- **Spotlight follow-up (PR #91):** Anchored visual poses to the heroine's actual arrival position to prevent a first-frame jump; skipped unchanged caption state updates during intro and applause. No game-state or save changes.

- **Spotlight choreography (PR #91):** Moved the scene to 44 canonical JSON captions. Added the heroine's two replies, two 7-second walks, bounded hearts and kiss marks, and a safe departing finale with a smoothly following camera. Presentation verification pending.

- **Spotlight timing (PR #91):** Moved the weekend rare-event roll from 16:00 to 19:00; eligibility, 7.5% chance, 90-day cooldown and rewards remain unchanged.

- **Fixed (PR #91):** Spotlight singers route around completed walls and water using cached pathfinding, without double movement or changing scene timing. Added real-tick regression tests; Automated and visual verification pending.

- **Tests:** Corrected the real-tick spotlight `ready` fixture to keep every performer on stage while testing home-commute priority. Preserved strict live attendance rules.

- **Fixed:** Ready spotlight scenes abort if a singer or the heroine leaves the stage before pause; invalid saved ready scenes are discarded, with new regression coverage. No gameplay rewards or cooldown changes.

- **Fixed:** Spotlight scenes wait for the heroine, retain staging through pause handoff, abort invalid casts and festival conflicts, reject invalid saved participants, and restart captions when reloading the same scene.
- **Rare village spotlight (PR #91):** Added comic village gathering, camera focus, timed dialogue, pause and skip. Fixed commute interference and saved-session state leakage. In review, not merged.

- **Dialogue merged (#93, 28 October 2026):** Completed canonical speech migration phases A–D; PR-head node CI, dialogue validation and seeded 120-day producer-bot simulation passed. Spotlight overlay remains separate.

- **Fixed:** Dialogue session cleanup skips missing actors and expired keys, preventing a simulation crash when a speaking partner disappears; added a targeted regression.

- **Dialogue contract (28 October 2026):** Restricted speech requests to 94 authored event keys, made one- and two-speaker scene types mandatory and froze both application and worker banks. Added all-event selection and serialization parity regressions; no gameplay or save changes.

- **CI:** Added per-resident workday, workplace and observed-hours JSONL audit to VirtualPlayer population benchmarks; daily profession sums and bot commands are reconciled and regression-tested before performance runs.

- **CI:** Population performance now runs full game-day cycles on staffed producer colonies with the hourly VirtualPlayer; optional half-year stress runs are manual and include real career-credit checks.

- **Changed:** Moon Howler transformation, new curses and the full-moon cure window now begin at 22:00 (previously 23:00), with reversion still at 06:00. Ordinary village night hours are unchanged.

- **Fixed:** Full-moon shifts settle at midnight even while the worker is transformed. Verified farmer work earns career experience after dawn, even if the vacated job was filled; wolf hunting earns none.

- **CI:** Added independent small, medium and large PR 99 population benchmarks with fixed-seed baseline comparisons, raw artifacts, tick timing and memory summaries; measurements are advisory, not flaky timing gates.

- **Added:** Career history credits verified workplace attendance once per profession and settled calendar day, requiring matching workplace and trade provenance. Actual apprenticeship completion and work thresholds record optional milestones; unverified construction attendance remains uncredited.

- **Changed:** Career and DNA fit break only exact commute-and-skill ties for idle candidates. Old saves start with neutral career history, and worker rollback isolates nested records.

- **Changed:** Removed two unreferenced exports (a season-length constant alias and an unused road-proximity query) so the audit's dead-code gate reports clean again; no gameplay behavior changed.

- **Changed:** The legacy DNA audit now follows local alias chains, repeated assignments and renamed destructuring, so indirect trait checks stay reported; no gameplay rules changed.

- **Changed:** Courtship pace, married and youth conception, work banter, spousal grief, prisoner mercy voices and social feuds read their trait rules from one personality catalog at the exact historical values, the legacy DNA scan now reports zero, and play is unchanged.


- **Dialogue acceptance (28 October 2026):** Scripted interruptions now release both actors immediately; group presentations require every gathered actor to speak. Added real care and civic outcome tests, paired reload checks and serialized worker-bank selection parity.

- **Dialogue pipeline (28 October 2026):** Routed ambient, social, workplace, child, visitor, care, civic, marriage, omen and election speech through indexed version-1.3 JSON, retaining existing event decisions and a single speech-session owner.
- **Dialogue ownership:** Removed the legacy direct-phrase writer, added deterministic role and event-variant routing, and registered the catalog, social trigger and chat-state writer separately.
- **Dialogue checks:** Added event-key bank, session, domain, worker and save, election-archive and latency tests; focused dialogue, type and build gates passed. Final PR-head node CI completed successfully; browser Spotlight acceptance remains separate.
- **Dialogue fixes:** Repaired group-parser error strings, resolver-free solo session cleanup and seeded hospital and civic caption selection without changing gameplay event conditions.
- **Dialogue cleanup:** Removed the obsolete category-wide picker and its allocation-heavy category index; preserved ten conflicting historic election captions outside the active bank.
- **Fixed:** Migrated scripted speech now keeps its original effective tick duration using the current simulation clock; added regression coverage for 12 care, lodging, hunting, civic and omen captions.
- **Refactor:** Moved the canonical DNA trait type and shared hotel-bed limit to their owning modules, with all production and test imports updated and no runtime rules changed.

- **Fixed:** Population history now records iron alongside other resources on every sample; older snapshots without an iron field remain readable.
- **Changed:** PR C must preserve existing social DNA gameplay when moving contextual multipliers to the central catalog; a source audit rejects new legacy DNA consumers and requires zero at cutover.

- **CI:** Replaced the removed simulation PR workflow with a bounded seeded 120-day producer-bot gate for game-rule changes; presentation-only edits are excluded.

- **Changed:** Protected historical stories, dated reports and archival documents from automatic edits by coding agents; current game rules are documented in active plans and architecture instead.

- **Tests:** Moved the 90-day colony regression to a separate integration tier, reused cloned terrain and save fixtures, and reduced duplicate CI checks without removing assertions or long-run release coverage.

- **Changed:** Standardized pull-request descriptions to show exact counts and links for newly created and updated bug reports, including explicit zeroes.

- **Added:** Final raid reports show the last recorded leader, survivors and retained village history; raze confirmation explains permanent removal, displacement and diplomatic witnesses. No new save fields.

- **Settler DNA at work (28 October 2026):** Genes now shape real production crews, construction, school learning, research, apprenticeship training, militia defence, hunting range and flight from predators. Settlers saved without DNA gain stable traits on load.

- **Fixed:** Hardy now slows a settler's own work drain, so endurance reaches the people the inspector shows, and Greenthumb, Nurturing and Fierce describe effects the game performs instead of the captive-only and maturation promises they never kept.

- **Changed:** One bounded catalog factor now prices every migrated trait effect; the old Resourceful crew bonus, Chivalrous militia share, Insightful research bonus and captive Hardy, Fierce and Greenthumb energy terms are retired.

- **Fixed:** Brave's hunt reach and closing speed and Timid's flight now come from one bounded factor, so both still change real hunts and pursuits after their standalone multipliers were retired.

- **Fixed:** A crew slot naming a settler who is gone no longer halves a building's trait bonus, and a settler saved in Moon Howler form now receives its DNA on load.

- **Fixed:** Endurance DNA now prices a worked shift only, so Hardy and Graceful leave ordinary walking on its documented drain.

- **Fixed:** A builder raising a house, wall, well or silo now earns the construction trait bonus; a crew slot naming a departed settler no longer prices a dead body's DNA, and saved DNA can no longer hold two mutually exclusive traits.

- **Fixed:** A work-shift skill credit now reads the caller's worker index only, so a stale crew slot costs no population-wide search.

- **Changed:** Long simulation scenarios remain manually available; the PR simulation gate now checks 120 days with checkpoint invariants.

- **Frontier map window (28 October 2026):** Sized the interactive map like the existing battle report (48rem maximum width, 92vh outer height budget), above the dimmed city; other subject windows are unchanged.

- **Illustrated New Frontier map (28 October 2026):** Uses supplied parchment artwork with interactive live rival pins and raid routes. Stable read-only projection prevents pins shifting when new camps spawn. Gameplay, save format and raid rules remain unchanged.
- **Fixed:** Version-4 rivers now inherit flow-aligned highlights and localized waterfall rapids from v3, without changing saved maps, water collisions or chunk caching.

- **Changed:** Consolidated the terrain architecture into one reference covering generation v1–v4, hydrology, 2.5D rendering, saved-world contracts and verification; retired superseded terrain design notes.

- **Removed:** Legacy Goals and their completion counter; historical Chronicle chapters remain in the open-ended simulator.
- **Registered:** Ordinary Chronicle raid events and combat decision owners, with a save-and-reload regression test.


- **Raid documentation (28 October 2026):** Removed optional advanced siege from the roadmap; kept the expanded terminal report and neutral raze confirmation as pending raid UI work, with implementation and regression plans documented separately.


- **Resource-worker recovery (#72):** When stone or wood reaches zero, assign one idle worker to an unmanned Quarry or Lumber Mill before filling new construction crews. Keep manual staffing and existing jobs intact.

- **CI workforce and terrain (PR #72):** Align food and Quarry staffing tests with real Farm capacity; use industrial surplus for Quarry recovery and preserve snow colours on mountain crests.

- **Terrain browser review (28 October 2026):** Hide the map grid by default; reduce excessive bright rock art without altering path obstacles; require clear five-preset browser screenshots before visual approval.

- **CC0 soil and leaf litter (28 October 2026):** Added four verified Cethiel dirt textures. Version 4 blends fine soil, coarse dirt and leaf litter; the rut texture is reserved for authored paths. Legacy maps retain their existing materials.

- **CC0 natural ground detail (28 October 2026):** Curated 14 CC0 rubberduck textures at 512px; version 4 uses seven natural ground materials with elevation and moisture transitions and seam-safe sampling. Building textures and normal maps stay unloaded.

- **CC0 grass ground textures (28 October 2026):** Imported four byte-verified Cethiel grass images. Version 4 blends climate-specific terrain detail using world coordinates for seamless 2.5D ground; older saves keep their visual recipes.

- **Nature decor cleanup (28 October 2026):** Version-4 worlds omit decorative mushrooms, bones, lilies, flowers, ferns, reeds, cattails, scrub and tiny berry bushes. Existing scenery density, harvestable blueberries and older maps remain unchanged.

- **Biome ecotones (28 October 2026):** Smooth grass, sand, dirt, stone and snow transitions; fade tree density by local climate; replace generated scenery shapes with licensed artist sprites in new worlds. Existing saves retain their terrain recipes.


- **2.5D terrain (28 October 2026):** Cache textured ground chunks as triangular height meshes, align game objects and decorations, and correct mouse and keyboard positioning on slopes. Legacy save maps and game physics are unchanged.
- **CI follow-up (#81):** Align staffing tests with the two-worker Farm capacity, recover Quarry staffing from industrial surplus, verify stone production and preserve snow on cold crests.

- **Silo storage automation (PR #81):** Expand food capacity when at least 90% full, even with existing Silos; prevent parallel Silo builds and avoid treating a food-production deficit as storage pressure. Preserve current food-first staffing and the normal Quarry donor rules.

- **Terrain river materials (#75, 28 October 2026):** Added flow-aligned glints, waterfall rapids and patchy silt banks. Fixed shore-phase compression by normalizing against assigned flow cells; added regression coverage and registered render-function owners. Generation and saves unchanged.

- **Documentation (28 October 2026):** Aligned the roadmap with merged features and pending implementations, corrected obsolete historical links, and preserved existing bugfix registration.
- **Terrain (merged #73):** Seed-compatible landscape revision 3 curves river water footprints, adds riparian moisture and wet banks, and replaces grid-like tree scatter with biome-weighted groves and varied tree silhouettes. Existing saved maps retain their original generation recipes.
- **Workforce CI (27 October 2026):** Preserve three staff at Quarry, Barracks and Prison under automatic rebalancing; guard staffing and stone production recover without general job shuffling.

- **Workforce stability (27 October 2026):** Construction borrows at most one worker per empty site, after idle and existing crews. Job rebalance opens empty posts only; staffing never shuffles workers to top up partially staffed posts.
- **Performance (27 October 2026):** Reused construction-crew and building indexes across staffing passes, removed redundant prisoner scans, and bucketed Virtual Player surplus workers once.

- **CI:** Bound pull-request colony calibration to short and medium scenarios; full-year runs now stop at the first exhausted-food checkpoint instead of continuing after failure.

- **Changed:** Captive and surrender choices now affect reputation and election standing according to resident traits and wartime context, without fixed moral rewards or penalties. Prisoner and settlement-fate controls show neutral options without outcome warnings.

- **Documentation (27 October 2026):** Reconciled the v0.6.5.2 roadmap and architecture notes with merged PRs, separating accepted changes from broader release-hardening work.

- **Changed:** Migrated building-action imports to their owning modules and removed obsolete building-action and renderer-loader TypeScript facades; added a guarded migration script.

- **Fixed:** Removed redundant audio, calendar, combat and food-ration aliases; corrected module owner matching and decision-write scopes.
- **Changed:** Map presets now keep recognizable coastlines, islands, highlands, Nordic fjords and a central oasis; founding clearings preserve neighboring forests. Generation revisions preserve old compact saves.
- **Fixed:** Production buildings retain the biome bonus from their original site after construction removes the underlying forest.
- **Changed:** Terrain now uses a shared biome-edge rule for gameplay tiles and scenery, places vegetation by habitat, and renders connected river masks without duplicate water strokes.
- **Changed:** Ground rendering adds cached horizon shading for stronger 2.5D relief and paints uniquely owned decor after the terrain chunks to avoid seam overlaps.
- **Fixed:** Removed redundant renderer aliases and unused world-generation forwarding exports while preserving compatibility for existing entity creation scripts.
- **Fixed:** Roads snapped to building entrances now align the whole straight drag to the safe road row, including drags starting at the entrance.

- **Fixed (#62, pending CI verification):** Food-producer planning counts all settlers including children; the Virtual Player prioritizes eligible staffed Farm upgrades under measured deficits, protects after-cost reserves, and avoids auto-taming when food flow or valley ecology is unhealthy.
- **Fixed (#62, pending 360-day verification):** Workforce assignment repairs a worker's job assignment when the workplace roster already contains them but the pointer was unset. Added targeted regression tests and seven-day food and verified farm staffing diagnostics.
- **Fixed (#72, 28 October 2026):** Food-deficit autopilot holds spare housing, upgrades Farms and uses researched or available producers. Silos require nearly full food storage. Fishing jobs gain priority; the colony check covers 150 days.
- **Fixed (#72 and #81):** Extra Silos trigger at 90% food storage, not a shortage. Only one Silo may be under construction; food-first staffing stays intact.
- **Fixed (#72):** Measured food shortages retain the rolling month-long deficit across a brief surplus week, avoiding premature recruitment and paused food expansion; regression coverage pins the decision.


- **Fixed (#62):** Berry foraging, fed-pet bonuses and grief comfort now change authoritative stamina instead of transient human energy; berry eligibility uses nutrition.
- **Fixed (#62):** Restoring human form after a Moon Howler night rebases the needs clock. Time spent transformed no longer counts as missed human meals, rest or stamina.

- **Fixed (#62):** The Virtual Player now attempts real workforce staffing of completed idle food producers before proposing additional Farms in a measured food shortage. It refuses to multiply unstaffed Farms when nobody can transfer; targeted regressions cover the action and refusal.

- **Fixed (#62):** Preserved elected-leader office during surviving Moon Howler priest rites; added equivalent meal accounting for focused and background settlers, canonical rolling food-flow diagnostics, and a full-year gate that rejects any intermediate producer-colony food-exhaustion checkpoint.

- **Changed (#62):** Auto-play uses three to seven consecutive days of recorded food supply and demand to decide farm expansion. Persistent deficits pause optional recruitment; sparse or stale data is not treated as evidence.

- **Changed (#62):** Removed redundant physiology wrappers and meal aliases, registered sole function owners, and documented the human-needs pipeline and acceptance gates.

- **Fixed:** Physiological stamina now retains leisure, sick-day, graduation, birth recovery, hunting and disaster effects instead of losing legacy energy writes on the next human tick; hospital medicine spends through the one food ledger.

- **Fixed:** Releasing or escaping prisoners who also guard their Prison retains the staff roster and job link. Long-run colony tests now share the live Virtual Player action path so health checks use sustained food production.

- **Changed:** Overnight workers schedule daytime sleep after their shift; saved recovery intent lasts until genuine residential sleep restores rest. Status reads no longer mutate break state.

- **Changed:** Off-duty settlers now take actual stamina recovery breaks, retain break intent across saves and resume activity after recovery.

- **Changed:** Small building settings copy only the changed building; optimistic assignments reuse their isolated display world. Worker ticks compare saved fingerprints and omit unchanged histories, and save export avoids an extra world copy.
- **Added:** Rollback snapshot timing in the performance profiler, preserving the full recovery contract.
- **Fixed:** Looping construction previews now account for earlier placed footprints and real material costs; roads snapped to building entrances no longer overlap foundations.

- **Changed:** Consolidated strip rotation helpers and documented construction, navigation, and function ownership without introducing another implementation path.

- **Fixed:** Repeated wall-to-gate construction previews no longer alter lifetime resource-gathering statistics before placement.

- **Fixed:** Virtual player postpones road construction during food shortages and budgets multi-leg road projects across the full stroke instead of reusing the starting funds for each leg.

- **Added:** Completed wall gates can be opened or closed from their building panel; the saved state controls wall collision and invalidates route grids. Legacy gates remain open.

- **Fixed:** Construction previews now show affordable pieces, net material costs, current stores and shortages. Blocked wall recoveries cannot teleport through obstacles.

- **Fixed:** Commute eligibility no longer grants a whole-route speed bonus from a short road crossing; road drags can snap to the front approach of suitable buildings.

- **Fixed:** Minor pointer drift no longer creates perpendicular road, wall or gate segments or extra construction costs; genuine freehand bends remain connected.

- **Fixed:** Walkers consider faster road routes on short trips and for savings below five percent; bounded searches and route caching remain in use.

- **Fixed:** The annual integration check counts only newly added chronicle entries instead of rescanning the entire history on every tick; simulation coverage and timeout remain unchanged.

- **Fixed:** Save inspection and simulation tooling compile again after restoring a missing building type import and removing an unused assertion helper.

- **Fixed:** Junctions use actual infrastructure footprints, preserving legacy positions and excluding disconnected nearby or distant strips.

- **Fixed:** Roads accept passable rocky ground while rejecting water and reserved obstacles. Only bridges open blocked terrain; navigation refreshes when infrastructure dimensions or road or bridge type changes. Sprite provenance is registered.

- **Changed:** Roads and walls can now be painted freehand with a single drag across multiple bends; a continuous preview tracks the stroke, and the release sends one bounded placement command.

- **Fixed:** CC0 pavement aligns across joints using a stable texture phase and scale. Masonry repeats upright along either wall axis, gates stay upright, and merged demolition uses the authoritative batch cleanup owner.

- **Planned:** Added the independent nutrition, rest and stamina overhaul with measured food-economy, save and simulation acceptance gates; linked the existing roads, walls and navigation work to its tracking issue.

- **Fixed:** Failed worker ticks now roll back nested human and Moon-form needs exactly. Foreign captives retain their legacy exhaustion death while player settlers require prolonged starvation; attendance reasons use nutrition instead of combat energy.

- **Fixed:** Worker render sidecars and reconstructed human views retain detached nutrition, rest and stamina values instead of silently omitting new physiology from worker-facing inspectors.

- **Tested:** Deterministic short- and medium-term physiological budgets cover regular and night shifts, idle food demand, delayed starvation and snapshot equivalence. Full-colony balance remains a separate merge gate.

- **Changed:** Work output and workshop estimates apply a bounded physiological impairment alongside roster fatigue without stacking two full fatigue penalties. Attendance hours remain authoritative.

- **Changed:** Recovery sleep can be pursued at home off-shift when critically sleep-deprived; a bounded persisted sleep plan prevents tick-to-tick priority jitter. Prisoners can rest at night in their actual cell.

- **Changed:** Settlers advance physiology once per tick before camera throttling, eat against nutrition thresholds with ledger-backed food debit, and face delayed starvation rather than zero-energy death.

- **Changed:** Player-human nutrition, rest and stamina now persist separately, including Moon-form recovery; the settler inspector displays all three (#61).

- **Fixed:** Raid surrender decisions and final announcements retain midpoint casualties after population cleanup and reload. Recovery retains cumulative repair and food goals and its full seven-day protection window.
- **Fixed:** Captive deaths close custody history without creating village graves; confirmed executions retain their distinct outcome.
- **Changed:** Mass raid destruction reconciles housing, staffing and storage once per batch with bounded effects. Warfare panels cache troop, captive and repair lookups between world updates.

- **Tested:** Added a browser check for cancelling and confirming settlement razing, then verifying permanent removal and cleared decisions in the exported save.

- **Fixed:** Raid reports retain a fallen starting leader after population cleanup, and removing a prison resolves enemy captives as living escapees instead of leaving inaccessible custody.

- **Changed:** Incoming defenses and outgoing battles advance hourly over six game hours; saved milestones prevent repeated casualties, and truce or razing cleanup releases deployed soldiers.
- **Added:** Defeated villages enter repair and food recovery. Explicit razing intent, failed last resistance and devastated shelter can end a settlement; final reports remain exportable and cannot resume simulation.
- **Added:** Real adult enemy fighters can be held in existing prison cells, released, voluntarily recruited or executed after confirmation. Abstract world-map populations never become fabricated captives.
- **Fixed:** Warfare outcomes, graves, custody, diplomatic memory and leadership awards survive saves and worker rollback; repeated trivial victories no longer duplicate election merit or mercy rewards.

- **Fixed:** World-map settlements now appear from day 10 at 30-day intervals, up to six friends and rivals combined. No rival buildings or settlers enter the village map; existing saved settlements and diplomacy are preserved.

- **Fixed:** Indoor workers can leave for secret meetings without being pinned at work; the browser smoke now requires an observed living patient inside a completed hospital.

- **Fixed:** Settlers disappear while inside completed workplaces, homes, schools, hospitals, prisons and indoor venues, including selected occupants and hotel guests; travel, construction and outdoor work remain visible.

- **Fixed:** Long road routes preserve corners while coalescing straight waypoints; fast commuters clamp their steps before applying the road multiplier to prevent waypoint oscillation.

- **Changed:** Road runs and intersections now use Drummyfish's CC0 cobblestone tile; walls and gates use matching original top-down PNG art, vendored locally for offline rendering with attribution and fallback assets.

- **Fixed:** Empty road and demolition previews no longer crash render frames; rejected road detours reuse negative cache results. Snapshot build-grid validation now shares perpendicular strip crossing rules with authoritative placement.

- **Fixed:** Manor entitlement includes the leader, partner and dependent minors; unhoused adult descendants remain independent across housing reconciliation, worker transport and saved games.
- **Changed:** Divorce custody now selects one parent consistently for shared minor children, and relocating ex-partners prefer the farthest suitable home while preserving existing remarriage restrictions.

- **Changed:** Roads use time-aware routes and on-tile speed bonuses; unreachable journeys stop at barriers. L-shaped drags deduplicate sections and join perpendicular junctions, with aligned wall-to-gate replacement, wall art, and Alt-drag batch demolition.

- **Fixed:** Oversized blended households split by each minor's actual custodian, and bounded movement pathfinding stays directed even when a distant road discounts commute costs.
- **Refactored:** Rival diplomacy and strategic settlement handling now use dedicated owners; the obsolete frontier autospawn is removed.

- **Changed:** Random world events and the frontier milestone no longer create rival settlements on the player's map; existing off-map rival diplomacy remains unchanged.

- **Fixed:** The targeted 90-day housing gate uses the game's residence selectors and distinguishes independent homeless adults from custodians of dependent minors, while checking entire households and capacity.

- **Fixed:** Imprisoned blacksmiths keep reserved jobs but no longer contribute to operational production bonuses; regression coverage added.

- **Fixed:** The 90-day colony gate now checks every home's occupancy against its bed limit and forbids homelessness while beds remain free, rather than requiring zero homelessness after population outgrows fixed starter housing.

- **Fixed:** Release of a surviving parent restores temporary child custody even when the other biological parent died during imprisonment.

- **Changed:** Replaced the duplicate 100-day endurance simulation with an independent restocked scenario (seed 67890); the producers comparison retains seed 12345.

- **Fixed:** Adoption now reports success only after household relocation succeeds; failed placements leave custody and surnames unchanged.

- **Fixed:** Adoption capacity now counts jailed residents' reserved beds without making them eligible to move; regression coverage prevents overcrowding.

- **Fixed:** Manual staffing now counts imprisoned workers' reserved posts, preventing overstaffing after release; added a regression test.

- **Docs:** Housing architecture now diagrams move validation, refusal and rollback and provides eight worked relocation examples.

- **Changed:** PR40 housing endurance comparison now runs 100 days instead of 600 to reduce CI duration; the baseline and optimized scenarios retain the same seed and checks.

- **Changed:** Leader's House has 20 fixed beds (was 12), no upgrades, and one linked annex unlocked above 20 occupants (40 beds combined). The leader stays in the original; an orphan annex cannot replace it.

- **Changed:** Load, immigration and player residence actions now supply the mandatory leader-house phase to the shared housing ledger, while immediate leadership events still reconcile through the same housing move rules.

- **Fixed:** Capacity rebalancing counts imprisoned settlers' reserved beds before selecting movable resident groups, preventing overcrowded houses from retaining too many free residents.

- **Added:** Regression coverage for the manor annex and orphan linkage, prisoner-bed rebalance, and fixed 20-slot upgrade refusal; the housing architecture document now describes these policies.

- **Fixed:** A new leader's household takes the manor as one unit, so the outgoing household leaves together and a minor child is never left behind while their parents are moved out.

- **Fixed:** A child whose parents are both serving a sentence is now placed with a guardian instead of being left unplaced, and custody returns to the parent once the sentence ends.

- **Fixed:** The simulation check no longer reports a jailed settler's reserved job post as a missing worker while the workplace roster omits them.

- **Fixed:** A jail sentence no longer costs a member of the leader's household their manor bed: the house they are away from is theirs until release, exactly as for any other home.

- **Fixed:** An adult child no longer trades the family home for a house whose beds a jailed settler still reserves, so the custody move cannot fill a home past the beds a prison sentence already holds.

- **Fixed:** Relieving an overcrowded home no longer rehouses a jailed settler, so a prisoner keeps the bed reserved for their return while the family they share the home with carries the move.

- **Fixed:** The Leader's House again seats the leader's own dependent children when they share a house with a grown child's family, while that grown child's partner and children keep their own home.


- **Changed:** The Leader's House hold now runs as the pipeline's first phase: household move-ins and manor evictions pass the same whole-household check and ledger as every other housing decision, while the manor retains its mandatory household assignment regardless of its fixed capacity.

- **Added:** A housing architecture note explains the single ordered decision pipeline: which phase owns which question, how a run's ledger protects a household a mandatory phase settled, and how to add a rule without a second scheduler.

- **Changed:** Housing decisions now run as one ordered process — repairs, guardianship, seating and capacity before the optional adult-child and commute moves — so a household a mandatory step settled is no longer moved again by a later pass, and the whole household moves or none of it does.

- **Changed:** Every household relocation now passes one whole-household check before anyone moves: overcrowding rehousing, sibling guardianship and couple formation no longer move residents one at a time, so a refused destination leaves the family where it was.

- **Fixed:** An overcrowded home only rehouses a settler into a home the household can actually occupy, and unhouses the surplus instead of staying over its beds when the only free homes are a manor or unfinished site.

- **Fixed:** A jailed settler leaves the construction crew they were on, so a building site no longer counts a prisoner as a builder, while their home and job post stay reserved.

- **Fixed:** A jailed settler is no longer moved to another workplace or credited with worked hours and output while serving their sentence, so a reserved post stays theirs and pays nothing.

- **Fixed:** A married adult child of the leader who already holds a home keeps their partner and dependent children with them, instead of the manor taking the children from their parents.

- **Changed:** A prison sentence holds the settler's home and job: they stay off shift while jailed and keep their post, so the colony no longer refills it, and their bed stays reserved.

- **Fixed:** A household is no longer moved to a nearer home when the household total improves but one member's own daily trip lengthens, and a colony makes at most eight moves a day.

- **Fixed:** A save carrying an identity at the very top of the range is refused, and an accepted save always floors its identity counters to values the next save still accepts, so one spawn can no longer make a colony unsavable.

- **Fixed:** A settler born on January 1 keeps that birthday when a save is opened, instead of having the date rebuilt from a whole-year age because the day and month are both zero.

- **Fixed:** The Leader's House keeps its fixed beds in a save written while it still carried an upgrade level, rather than reporting two extra beds for every stored level.

- **Fixed:** The auto-play ladder staffs an empty Quarry by moving a hand from an over-crewed producer instead of only naming the shortage, so a colony short of stone recovers on its own.

- **Fixed:** Housing capacity now counts every resident, including settlers the pass may not move, and the Leader's House protects its household only while a manor stands, so a house can no longer be filled past its beds.

- **Changed:** A couple no longer shares a house with another, unrelated couple: with no home of its own free it moves in with its own family, and single settlers keep to singles' houses.

- **Fixed:** Two settlers who pair up are no longer left without a bed when no home has room for both of them, and a child with no bed left stays with the parent who still has one.

- **Fixed:** Housing changes now use one residence writer, keeping assignment counts, household traits and resident rosters consistent across marriage, divorce, births, deaths, demolition, leadership and Moon Howler transitions.

- **Fixed:** Growing families first reclaim space from unrelated residents, then seek a larger home together. During shortages children stay with their guardian, a family warning remains visible, and the household reunites when space opens.

- **Fixed:** Orphans consider grandparents on both sides, including grandfathers, and siblings receive a shared guardian and home whenever possible. Historical family records retain custody links after parents leave the living population.

- **Fixed:** The Leader's House admits the leader's married children and their spouses, but an adult child settled in a home of their own is no longer moved out of it into the manor. Grandchild eligibility and succession protection are unchanged.

- **Fixed:** An orphan's guardian is never taken from the Leader's House, so placing a child can no longer move the leader's family out of the manor.

- **Changed:** Saves missing identity counters are explicitly refused because retired identities cannot safely be inferred from surviving records. Intact saves retain their counters and existing identities.

- **Changed:** Daily commute relocation skips work without vacant homes and indexes candidate homes, destinations and roads. Benchmarked work-and-school outcomes remain identical while large-colony sweep time falls substantially.

- **Fixed:** Opening a save keeps each settler's own birth date instead of restamping it from a whole-year age, so a citizen's birthday no longer moves every time the colony is loaded.

- **Fixed:** A search for the cheapest walk now scales its estimate by the cheaper road step, so a paved detour that is longer on the map but quicker to walk is priced as the better route instead of the plainer ground line.

- **Fixed:** A settler who graduates releases the school seat they held as a pupil, so neither the school roster nor a housing move treats an adult as a daily walker to their old school.

- **Fixed:** A household no longer trades its home for one that shortens the parents' commute while leaving a child more than two hours from school; a move now checks every pupil's school reach first.

- **Changed:** A household's trip to work and school is now measured along the route settlers really walk — around rivers, mountains and detours — instead of the straight line through them; each route is priced once and a daily sweep stops searching once its budget is spent.

- **Fixed:** The auto-play status line names an unmanned producer before any other shortage, so an empty Quarry reads as a building waiting for a hand instead of its neighbour's low shelf.

- **Added:** The daily council lists every village building in one table with its building type number and its unique building ID, sorted by type and number, so two buildings of the same kind are told apart at a glance.

- **Changed:** A school day is now earned in the classroom: a pupil credits school days only while a teacher stands at the school, and each teacher seats ten pupils, so a fully staffed school holds twenty.

- **Fixed:** The Leader's House can no longer be upgraded: its beds stay at 12, as the original design has it, and the building inspector no longer offers the button. A level an older save already carries still counts.

- **Added:** A household may trade its home for a vacant one that meaningfully shortens the family's commute and school trip, checked once a day with a margin that stops near-equal homes swapping them. The Leader's House stays exempt.

- **Fixed:** Settlers no longer walk on open water at the spawn: the founding camp is placed on buildable ground instead of the map centre, a camp clearing no longer fills sea with walkable land, and the opening view starts at the camp.

- **Fixed:** A colony loaded from a save with no identity counters no longer re-issues the number of a settler the family tree still remembers, or of a camp structure a rival settlement still names. An id so high that no next number exists is refused rather than loaded.

- **Fixed:** The identity numbers a save may carry now leave two numbers of headroom below the ceiling, so the allocator a saved id floors to can always hand out one more usable number; an allocator saved that high is refused.

- **Added:** The building inspector now labels every structure with its building type number and its unique building ID, so two buildings of the same kind are told apart.

- **Changed:** Workplace assignments use workerBuildingId throughout simulation, UI, diagnostics and worker transfers. Older saves translate the previous field once on load, including saved Moon Howler forms, without changing building IDs.

- **Fixed:** Legacy rival camp buildings left over from an older save — a house, farm or well that no rival settlement still listed — are removed when that save loads, and the daily rival pulse now retires any of them it finds. They no longer linger on the map as a camp you cannot interact with.

- **Fixed:** A cursed Moon Howler in the leader's household no longer unseats the family from the Leader's House every full moon; the nightly relocation and move-in chronicle pair is gone.

- **Added:** Local container development environment — a Linux compose setup that serves the game's development server from the mounted clone on port 3000, with a lockfile-synced dependency install and a service healthcheck.

- **Fixed:** Raid victory decisions now reach the simulation worker, restoring mercy, tribute and raze choices after a defeated settlement surrenders.
- **Fixed:** Residents reserve a free hotel bed before walking there. Reservations count toward capacity, survive saving, and release when the stay ends, preventing overbooking by residents still en route.

- **Added:** A short runbook beside the repository facts now describes the sandbox preview: one Vite dev service runs from the mounted clone on port 3000, so edits stay live without rebuilding an image.

- **Changed:** The strategic map is drawn as an antique survey sheet — parchment, engraved relief, compass rose and scale rule — and the raid, war and recall controls now sit once, in the rival roster beneath it.
- **Fixed:** Auto-play no longer repeatedly issues the persistent Auto-fill command for an empty producer; normal workforce assignment retains ownership.

- **Fixed:** Short dialogue bubbles remain readable for at least four simulation ticks after the new clock pacing.

- **Changed:** Game hours now contain 12 simulation ticks, settlers walk faster, and commute reach uses building centres. Existing 72-tick-day saves retain their calendar dates on load.

- **Changed:**  Immigrant children arrive with 20 credited school days per completed school-age year; 
- **Changed:** Tier 3 graduates gain +20 to skills andeligible for grandmaster (80+) apprenticeships training place opens.
= **Changed** Schools hold 20 pupils.
- **Fixed:** Education now awards all three tiers at 120, 135 and 150 credited school days; Tier 1 was previously unreachable.
- **Fixed:** School runs 09:00–15:00 on weekdays, with a three-hour classroom attendance threshold independent of work shifts. Enrollment stays with each child and transfers to a substantially 
- **Fixed**  closer school on a daily review; school commutes start at the real home standing point. Changed the count days needed for graduation
- **Fixed:** Children leave for weekday school up to two hours before class, based on distance from home. Pupils walk into the classroom at commute pace; travel overrides home and leisure routines, and attendance counts only during class.
- **Fixed:** Removed an unused staffing import left behind by the virtual-player auto-fill repair, restoring compilation.
- **Fixed:** Rival founding and growth no longer create enemy houses, farms or resident settlers inside the village. Legacy camp objects retire on the next rival update; strategic population, diplomacy and raids remain. Village camp markers and hit tests now cover visitors only.
- **Fixed:** Camp structures left on the map by older saves are swept on the next rival update, even when no rival record still lists them; no enemy building stands in the village and whoever lived or worked there is released.
- **Added:** Full-year diagnostics report the first invariant failure, watched settlers' moves, confirmed deaths and unconfirmed removals, actual versus assigned residents, and recent combat events. Checkpoint details print before assertions; debug output can be disabled.
- **Fixed:** Company-following movement regression clones one isolated terrain-free world across all eight comparisons, avoiding repeated world generation and load-sensitive timeouts without changing its assertions.
- **Fixed:** Ground Reinforcement catalogue artwork and its asset registration now match the shipped filename casing, restoring the preview on case-sensitive hosts.
- **Fixed:** Regression fixtures now create adults with consistent calendar ages, provide decoration-free terrain for pathfinding, and assert that a wronged parent keeps the family home with their child after a caught-affair divorce.
- **Fixed:** camera zoom-out now reaches the overview and LOD presets (minimum 0.2); rabbits and deer replenish in bounded 16-animal batches instead of large single-tick bursts; a reverting sitting Moon Howler leader regains their Leader House entitlement immediately even at generic capacity.
- **Fixed:** Departing migration deer clear hunter targets and active tick indexes. Moon Howler curses exclude all foreign factions, including trade caravans. Priests return to the church's southern entrance.
- **Fixed:** Ground chunks refresh after terrain edits. Construction cells inspect every subcell; starting clearings rebake terrain grids, and untouched boulder collisions survive rebakes.
- **Fixed:** continuous terrain relief no longer jumps at 50% elevation; river incision depth scales with channel width rather than saturating, and river-distance classification samples the dedicated water-resolution lattice.
- **Fixed:** wildlife viewport culling respects foot-anchored sprite bounds; build-zone blocker and snap markers follow 2.5D terrain rise; spousal connection markers remain visible while married couples are expecting.
- **Improved:** Name-width caching avoids redundant zoom keys. Highlighted visitor and rival camps pulse every frame while static markers remain cached.
- **Fixed:** step validation and straight-line obstruction now seed elevation from the origin tile, preventing first-boundary cliff traversal; A* waypoint smoothing checks diagonal side cells so wall corners cannot be cut. Added regression tests for steep first steps and corner obstructions.
- **Fixed:** Strip-built wall corners retain all four orientations. Demolition refreshes storage and housing capacities, and construction effects use the building centre.
- **Fixed:** manually unassigning a workplace employee switches the workplace to manual staffing, preventing instant auto-refill. Bulk Fill Workers now emits one consolidated notification and floating label rather than a notification for each worker.
- **Fixed:** newborns now receive their actual colony-day birth date at creation and are immediately registered in their residence's occupants list; rival houses no longer inflate player open beds, villas appear in housing counts, and trade caravan humans count as transient visitors.
- **Fixed:** affair encounters pass the entity index when recording secret tryst locations; caught-cheating divorces prioritize the wronged spouse for ordinary housing while preserving a sitting leader's manor; home standing slots use the canonical building-centre coordinates.
- **Improved:** entity-type cache now stores rebuilt buckets on a miss, the schooling maturation helper is exported for integration, and regression tests cover building geometry and transient populations.
- **Fixed:** Corrected a case-sensitive entity-factory import for Linux builds. School routing and attendance use building-centre coordinates; added geometry regression tests.
- **Fixed:** Corrected housing constants and adult thresholds. Married adult grandchildren leave the manor; orphan custody searches include living parents excluded from housing, and cursed settlers retain their beds.
- **Fixed:** Entity-layer camera anchoring preserves the full cache margin in every pan direction, avoiding unnecessary rebakes on small movements.
- **Fixed:** adopted adult children qualify for move-out when living with an adoptive parent; separated parents can no longer claim the same child in competing housing units; married adult leader descendants leave the manor household rather than repeatedly moving between homes.
- **Visuals:** Ground Reinforcement uses existing soil artwork in the Build catalogue and persists terrain overrides without placing a blocking building.
- **Changed:** shallow water is now walkable for settlers and visitors; deep water and rivers remain impassable. Existing wall gates retain their normal passable behavior.
- **Added:** Ground Reinforcement under Build → Resources. Spend 30 stone and 8 gold to prepare a 30 × 30 pixel patch of mountain, snow, shallow water or riverbank terrain. Changes persist and refresh terrain grids; active rivers and deep water remain protected.
- **Changed:** outgoing raid marches take at least two in-game days to reach their destination, with visible strategic-map army progress. Food provisions now scale with deployed soldiers and both legs of the journey.
- **Improved:** outgoing battles provide staged, text-only commentary based on simulation events. Named soldier deaths are recorded during combat using the existing death and Graveyard system, retained in final battle reports, and guarded against duplicate resolution.
- **Balanced:** outgoing raid casualties now account for enemy strength and population. Overwhelming superiority can result in no village casualties instead of imposing deaths based on army size alone.
- **Improved:** razing a surrendered rival affects nearby settlements' persistent diplomacy and response readiness; faraway rivals do not automatically react. Confirmed decisions apply only once.
- **Added:** regression coverage for terrain reinforcement, raid marching provisions, live commentary, proportional casualties and razing reactions.

- **Changed:** launching an outgoing raid mobilizes every available adult Soldier into a persistent roster of soldier IDs, with a saved deployment ID that excludes them from home militia strength and barracks defense; deployed soldiers suspend normal work and are shown as away with the war-band.
- **Added:** persistent outgoing-raid marching, engagement and returning phases. Battle or tribute decisions only unlock after the simulated march reaches the target. The original soldier roster, not newly assigned soldiers, supplies combat experience, fatalities and survivors.
- **Added:** Recall Army reverses a deployed force from its current travel position. Survivors return over the remaining distance and cannot defend home until arrival; provisions are not refunded.
- **Fixed:** launching a counter-raid no longer prematurely cancels an enemy incoming attack; the danger remains until the battle outcome is resolved. Active peace treaties prevent new war declarations.
- **Improved:** clickable rival markers, current troop counts and army recall controls on the strategic world map. Returning markers use the saved recall position rather than jumping to the rival camp.
- **Added:** targeted regression tests for whole-army mobilization, premature-engagement blocking, recall transit, battle arrival, returning forces and peace-treaty restrictions. Full build and gameplay verification remain pending.

- **Added:** a strategic Valley World Map inside Frontier showing the player village and rival settlements at their actual world coordinates, with a legend, relationship status, population, and clickable settlement focus. The map remains available before rivals appear.
- **Added:** persistent Declare War actions on the strategic map, using the existing hostility command and reputation penalty. War status is stored on the rival settlement; repeated declarations are blocked and Mercy ends the war with the existing 30-day truce.
- **Added:** Strategic map markers show outgoing war-bands and incoming raiders advancing along routes, labelled by side and raid progress. These are travel indicators, not simulated tactical combat.
- **Added:** strategic-map Raid actions showing current march provisions and respecting existing armament, population, truce and pending-raid eligibility rules. Regression test covers persistent declaration and peace resolution.

- **Warfare roadmap, partial implementation:** The latest 40 resolved raids retain unique battle reports with sides, outcomes, named casualties, other enemy losses, damaged buildings, supplies lost, commander, and merit. Reports survive reloads.
- **Warfare UI:** Frontier shows five recent battle reports with distinctly labelled village and enemy casualties, supplies lost, structural damage, and recovery guidance. Reports persist through worker updates and saves.
- **Leadership warfare merit:** each recorded battle adjusts only its original leader's capped election merit. Serious successful defenses award up to +60, costly defenses +20, and offensive victories +15 to +30 based on risk. Major defeats can reduce merit; trivial attacks give no victory bonus.
- **Rival diplomacy:** only other settlements within 750 map pixels of an explicit mercy or raze decision update their relationship by one step; distant rivals remain unchanged. Pending-victory consumption prevents reopening the choice to duplicate these effects.
- **Regression coverage:** tests for one-time combat reports, battle merit, and nearby settlements reacting to mercy or razing.
- **Not yet implemented from the full warfare roadmap:** Live phased battles and casualties, prisoners, breaches, devastation, razing, settlement outcomes, refugee handling, and complete end-to-end verification remain release blockers.

- **Refined:** Elections nominate twelve highest-merit eligible villagers, including an eligible incumbent. The top three by support become finalists. Adults cast seeded, energy-dependent ballots instead of mandatory votes.
- **Refined:** promise selection compares proportional gaps to its targets rather than mixing raw food, construction and reputation units; public-health and trust pledges can now compete meaningfully with food and defense. Completed promise windows no longer reappear through legacy flags.
- **Added:** regression coverage for election-specific ballot identity, stability of recorded ballots after candidate skills change, and independently judged promises for two elections in the same year.

- **Changed (P0):** Elections now span 24 game hours: eight gathering, ten discussion, six tension. Each has a persistent ID and seeded vote tally. If a finalist is disqualified, another recorded finalist replaces them. Results survive reloads.
- **Changed (P0):** Campaign promises retain their original leader and 180-day deadline across later elections. Fulfilled pledges award +12 merit each; broken ones cost 16, with total bonus capped from -60 to +60. Legacy promises retain fallback evaluation.
- **Changed (P1):** accumulated professional trade skills now contribute a maximum of 60 election merit instead of 100; age experience is worth 0.5 merit per year after adulthood, up to 50 points. Battle achievements, family prestige and promise fulfillment remain independent scores.
- **Changed (P1):** Voter support now accounts for shared jobs, food security, and defensive achievements alongside friendship, feuds, and seeded candidate variation. Candidate attributes are indexed once per election for performance.
- **Added (P1):** the Village Leadership window shows recorded candidate ballot totals, their vote shares, voter turnout and a graphical results breakdown for the active election and latest completed election.
- **Added (P2):** campaign promises can also demand stronger public reputation and a completed Hospital, alongside food, fortifications and forge work. Promise success or failure now leaves a persistent positive or negative mark on the individual leader's election record.
- **Added:** election regression checks for the rebalanced merit skill cap and saved promise merit influence.

- **Changed:** working at the Town Hall no longer grants 60 election merit simply for holding an assignment; existing profession experience remains part of the normal skill score.
- **Changed:** only living, non-imprisoned adult settlers currently assigned the Soldier job can be mustered for militia strength, defenses, barricades, outgoing raids, combat animations, experience and raid casualties. Ordinary civilian villagers are excluded from the fighting pool.
- **Added:** Successful defenders earn +15 permanent leadership merit and successful outgoing raiders +25. The combined bonus is capped at 100 per settler and saved. Stalemates, defeats, and partial raids earn none.
- **Added:** Established surnames contribute up to +25 election merit based on living relatives and generations. Single-member surnames receive no bonus. The dynasty summary is calculated once per candidate-ranking pass.
- **Added:** election and militia regression tests for Town Hall neutrality, soldier-only combat, earned battle merit, and family-name prestige.

- **Added:** About 1% of newborns gain a strong starting professional skill (40–75), including roughly 0.1% with exceptional talent (80–95). Rolls are seeded and saved; schooling, aging, and existing settlers remain unchanged.
- **Added:** regression coverage for natural-talent frequency, single-trade awards and skill bounds.

- **Changed:** childhood age now follows calendar days only; school attendance and nurturing villagers no longer accelerate physical aging, preventing abrupt age changes when staffing or school attendance changes.
- **Changed:** the Village → Schooling entry shows enrolled children versus school-age children without places, and the Schooling window distinguishes classroom attendance during school hours from enrollment and children too young for school.

- **Fixed:** Leader's House residents are recorded when leadership becomes vacant and retain their beds through the succession period, including housing sweeps and saving and loading. The chosen successor takes over the manor only after the election, at which point the prior household is relocated.
- **Fixed:** hotel lodging notices and Chronicle entries report occupied beds across all completed player hotels instead of one hotel's eight-bed capacity. Occupancy announcements no longer disappear when no visitors are waiting to check in.
- **Fixed:** the citizen inspector no longer infers hunting or work from proximity to a building. Juveniles show no work shift or military gear; the simulation clears stale juvenile hunting targets and excludes children from hunting-post movement.
- **Added:** regression cases for child activity near hunting posts, citywide hotel reporting with no waiting visitors, and Leader's House retention through succession and elected handover.

- **Fixed:** the colony-wide Auto-fill command switches every player workplace from Manual to Auto-fill before staffing, remains available from Manual workplaces, and reports when no additional idle adults were assigned.

- **Fixed:** generic family convergence leaves manor residents to the leader-house owner; leader move-ins immediately clear old residence occupant lists, preventing duplicate households after reload.

- **Fixed:** a leader household already living in the manor is protected before ordinary family-capacity checks, preventing repeated moves into normal housing and back, including a manor with identifier zero.

- **Fixed:** unconfirmed commands survive simulation-worker restart and replay against the last confirmed state; obsolete command chains cannot submit duplicate actions after recovery.

- **Fixed:** queued commands stop new tick submissions so the worker queue can drain; worker recovery holds simulation ticks and defers commands instead of running expensive recovery work on the UI thread.

- **Fixed:** colony-wide staffing, demolition, construction and other expensive commands wait for the worker result instead of replaying the same simulation on the UI thread; bounded single-worker and venue-hour previews remain immediate.

- **Changed:** A* searches reuse generation-stamped buffers; a bounded LRU retains routes for large commuter populations and retries failed routes after an origin or destination change.
- **Changed:** automatic staffing reuses assignment and transfer-eligibility counts; commute eligibility skips road scans when walking-distance bounds already decide the result.
- **Added:** opt-in CPU stage reports include rolling p50, p95 and p99 timings and lifetime counts above the one-second tick budget; population benchmarks support repeatable seeds and save and reload checks.
- **Changed:** developer profiler and simulation diagnostics panels load conditionally in development and are excluded from production bundles.


## 0.6.5.1[19 october 2026]

- **Fixed:** synchronized the asset register with the shipped Village Square artwork (`square.jpg`) and updated the Square's sprite path; Graveyard and Villa are also marked as used by the building renderer.
- **Added:** automated Villa housing regression tests covering Better Housing unlocks, build-catalog registration, 14/16/18 resident capacities, the level-3 upgrade ceiling, and unchanged House/Mansion capacity rules.
- **Added:** Villa residence using `/sprites/villa.png` with shelter for 14 villagers; listed under Housing and included in residential occupancy and population housing capacity. Building a Villa requires the new **Better Housing** research in the Architecture tree (after Fine Construction), including on older saves. Villa upgrades follow the standard housing rules: level 1 shelters 14 people, level 2 shelters 16 and level 3 shelters 18.
- **Added:** a unique Village Square using `/sprites/square.jpg`, serving as the gathering place for festivals and elections, with the previous gathering locations retained when no completed square exists.
- **Changed:** the three leading election candidates stand at the center of the ceremony, election phases last longer (24 hours gathering, 20 hours discussion, 8 hours final tension), and each phase is recorded in the Chronicle.
- **Added:** buildable Graveyard using `/sprites/graveyard.png`, one Gravekeeper job per graveyard, and up to 50 memorial records per graveyard; names of villagers appear in green and enemy casualties in red. Adult relatives can occasionally visit recorded family graves outside working hours.
- **Added:** a single persistent **Weather visuals** switch under Graphics, controlling all weather overlays, particles, fog, clouds, storms and seasonal particles without changing simulated weather.
- **Added:** a paced full-screen text chronicle for outgoing raid battles, presenting successive phases and recorded battle outcomes and named casualties.
- **Changed:** victorious outgoing raids cause permanent rival population losses, with overwhelmingly successful attacks able to eliminate rival settlements and clear associated events and structures. Rival deaths are recorded individually where characters exist, alongside counts for off-map casualties.
- **Changed:** raid outcomes report spoils, own and enemy casualties, village victory announcements or mourning, and leadership rewards in the game Chronicle.
- **Fixed:** the simulation worker is only enabled in supported runtimes, so main-thread fallback and diagnostics work without a browser Worker.
- **Fixed:** prison guard patrols retain the assigned crew and do not leave their posts for social walks while commuting to a shift.
- **Fixed:** the Leader's House can be upgraded, with each level increasing the number of available beds.
- **Fixed:** valley ecology transitions continue to enter the Chronicle when warnings are muted, without bypassing the cooldown for visible alerts.
- **Changed:** continuous integration now typechecks and runs the full unit test suite, in addition to source checks and the production build.
- **Fixed:** raid chronicles distinguish threats, marches, combat outcomes, casualties and cancellations; raid totals and village traits no longer count the same raid multiple times.
- **Changed:** combat CSV exports include raid stage and kind, and the combat panel labels each stage.
- **Fixed:** removed the Gazette hook dependency warning while keeping live Chronicle updates visible; newspaper summaries are only calculated when the Gazette is open.
- **Fixed:** restored the CPU profiler integration removed by a later update, repairing the build and restoring start, stop, live samples and the final worker report.
- **Fixed:** the CPU profiler docks above the map's lower-right controls instead of covering the build menu; expanding its report no longer moves the toggle.
- **Fixed:** prison watch assignments keep the same weekly crew, including guards from overstaffed saves. Guards commute on weekends and off-screen; hourly post checks run after movement so arrivals count.
- **Fixed: pregnancies conceived through youth love keep their origin through breakups, birthdays and Moon Howler transformations; babies take the mother's surname without a bastard label. Existing custody and housing rules remain unchanged.**
- **Added:** an opt-in in-game CPU profiler records call counts and CPU timing for simulation and rendering; export its report as JSON.
- **Fixed:** Stop now waits for the worker's final CPU sample before Copy, and the profiler control no longer covers the mini-map.
- **Added: a read-only weekly village newspaper in the Log window, with real stories, social news and weekly event counts from the existing Chronicle.**
- **Fixed: when the Chronicle reaches its retention limit, the oldest Gazette week is marked as potentially incomplete and its counts are shown as minimums.**
- **Added: a saved toggle to hide ordinary pop-up notifications without disabling the simulation, Chronicle or decision cards.**
- **Changed: human updates reuse workplace groups, social venue pools and entity lookups per tick, avoiding repeated scans and temporary coworker arrays.**
- **Changed: each election gets a seeded swing of up to ±20% in candidates' merit support, so a close race can go either way while a large lead still matters.**
- **Changed: one capped trade now adds 50 merit, total skill merit caps at 100, and incumbent record penalties are softened and bounded.**
- **Changed: children decide once per in-game hour whether to play with a nearby child, then keep steering toward that playmate between checks.**
- **Changed: settlers walk commutes without teleporting or distance-based speed spikes; urgent walks use a fixed speed cap, and stuck settlers recover onto nearby walkable ground.**
- **Changed: the valley's ecology ladder is live again** — Stable, Strained, Damaged and Collapse now follow the deer, the wolves, the meadows and the town's footprint, thinning hunts and farms and costing reputation, with every warning arriving before its effect.
- **Fixed: the Wildlife Preserve can be built again** — it was left out of the build menu's categories, so its ecosystem bonus and the Keeper of the Wild chapter were unreachable in normal play.
- **Fixed: the shortcut sheet and the Guide now name every window the way the header does** — the doors read People and More instead of Village and Menu, and both say that V and O open the same People window.
- **Changed: wolf fight-backs at the Hunting Spot now bite in one hunt in ten rather than one in three** — and a hunter's own trade skill cuts the fatal band from 5% to 1% at mastery.
- **Fixed: the Wildkin is now the apex creature it was meant to be** — it ate grass and its bites were billed against the pasture, so the top of the ladder read as a deer; it now eats meat, is no longer a grazer, and its birth, first sighting and death are chronicled with the place each happened.
- **Fixed: every trade now advances when its workers turn up, not when the store accepts the goods** — a full store paid the crew no skill at all, so only farming produced masters while smiths, miners and teachers stayed at their entry skill; each staffed post now pays a shift of skill a day.
- **Changed: election merit weighs a whole career, not only trade skill** — experience, Town Hall service, friendships, titles and the incumbent's record all contribute to the result.
- **Fixed: a build spree no longer floods the chronicle** — a day that finishes several buildings of one kind now writes one line with a count ("Wall completed ×30") instead of one line each.
- **Fixed: a festival name that already ended in "Festival" said it twice** — the chronicle read "Harvest Festival festival began in the village"; both festival writers now name the festival once.
- **Fixed: the shift-fatigue line dropped a word** — "Short shifts spared 1 settler that output cost" now reads "spared 1 settler from that output cost".
- **Fixed: the worked-hours figure in the shift-fatigue line reads as the average it is** — "each worked 22.7h on average", not a shift length.
- **Fixed: childhood now ends at the adult floor** — a settler became an adult and took a job at 12, so children filled the postings while adult settlers sat idle and their children could not be apprenticed.
- **Fixed: a settler widowed mid-pregnancy never married again** — conception marks both spouses as expecting and only the birth clears the father, so a wife's death stranded her husband in a status the courtship rule refuses; existing saves repair on the next tick.
- **Fixed: a saved valley now regenerates as the valley it was saved from** — a compact save records the terrain noise seed it was generated with, and an older save with none falls back to the pre-change seed when its own completed fishing docks show the current one reclaimed their water.
- **Fixed: two lifetime records that never recorded anything** — a colony's gathered resources and its most productive year stayed at zero for a whole game; gathering is now counted where storage accepts it, the best year is settled at each year boundary, and both show under Lifetime Records.
- **Fixed: an on-duty prison guard no longer abandons his post to visit his wife** — a free-time walk to a distant spouse overwrote the work commute in the same tick, so the rota was full, nobody stood on the post, and every such hour rolled a prisoner escape.
- **Fixed: animals and settlers no longer flick back to where they stood a moment ago** — the render snapshot and the simulation were both writing entity positions, and the snapshot is a past tick, so it dragged every mover back one buffer behind itself.
- **Fixed: the drawn position no longer goes stale while a command is in flight** — the render cache was keyed on the tick alone, and a command's refresh arrives at an unchanged tick, so it served the previous frame's entities.
- **Fixed: a settler-only pregnancy counter no longer rides on every blade of grass and tree** — it was initialised on every entity, so each save carried a number only a mother can use; it now appears only once a settler is expecting, which shrinks every save.
- **Changed: grass and trees no longer carry a combat roll seed** — only the species that take part in a predator or prey roll are seeded, which trims a number a blade or a trunk can never use and shrinks every save.
- **Changed: grass and trees no longer carry an animation frame or a settler generation** — only species whose animation clock runs, and only settlers in a family tree, read them, so both numbers leave every blade and trunk and the save shrinks.
- **Fixed: a reloaded colony no longer re-adds an animation frame and a generation to every blade of grass and tree** — the load path defaulted both on every element, so one reload put them back and the next save paid for them again.
- **Fixed: a long pause no longer reads as a stalled simulation worker** — the silence clock kept ageing while the game was paused, so the first tick after a pause condemned a healthy worker and the game fell back to main-thread ticks.
- **Fixed: settlers no longer walk over water or through walls** — the grid that blocks them was read only on long walks, so a short leg, or one with no way around, crossed the obstacle. Every step now asks it and slides along what it refuses.
- **Fixed: a bridge is now a crossing** — a completed bridge was marked as walkable but left the water under its deck blocked, so the router still refused it and the settler waded the river beside it.
- **Fixed: walkers no longer cut a corner diagonally** — the route advanced to the next waypoint from half a tile away, which cut one-tile gaps and left the walker pressed against the bank.
- **Added: the save inspector audits the ground the colony stands on** — a sent-in save now names anyone standing in water, inside a wall or on reserved decor, and can run the colony forward to show whether anyone walks onto it.
- **Fixed: a festival no longer pays innkeepers for the whole day** — the all-day tavern opening was credited as work, so every innkeeper worked a 24-hour day and sat at maximum fatigue, which cost the tavern a third of its output.
- **Fixed: loading a save no longer blacks out the game** — the toast list was dropped on load while the shell still expected one, so the first render after any load threw.
- **Fixed: the opening cinematic and the valley choice behind it are back on every load** — the cinematic was always skippable in place, so suppressing it on a return visit only removed the map screen.
- **Fixed: a tamed animal that returns to the wild when its owner dies now leaves a Chronicle entry, so the change no longer happens silently.**
- **Changed: the mountain ground fill is now the re-exported PNG** — the bake and its boot preload name the file the art actually ships as, so the rock texture loads again.
- **Fixed: removed the 30-second auto-save — a manual save now always exports a JSON file, and the toggle now means save-on-exit.**
- **Changed: the stale one-off scripts under the archive folder are gone** — nothing referenced them and their imports pointed at modules that no longer exist, so the folder and the two exclusion clauses it needed were removed.
- **Changed: auto-assign is now the default for every workplace** — a building staffs itself automatically unless the player sets it to manual, and the manual toggle still keeps a hand-picked crew out of the auto pass.
- **Changed: toasts are no longer written into a save** — a notification's life is measured on the real-world clock, so a restored one arrived already expired; the save keeps the dismissal ledger but not the toasts.
- **Fixed: a speech bubble's tail now reaches the speaker** — it was stopped three pixels short of its target even with nothing in its way, so it pointed at the head without touching it.
- **Added: the hotel and hospital inspectors name everyone staying there** — the hotel lists visitor guests and settler lodgers with whether they are asleep, and the hospital lists each patient in the ward with the reason they need care.
- **Changed: a hospital now takes five doctors instead of two** — the ward's crew cap rises so a full ward round and doctor-on-duty care can both be staffed at once.
- **Fixed: the player's inspector no longer shows the dev-only simulation diagnostics, and stale copy names the current windows** — the drawer is gated on the debug flag, and the guide and tutorial no longer point at the retired tab rail.
- **Fixed: a visitor walking to a hotel no longer re-plans the whole route every step** — the route cache key held the visitor's moving position, so it missed every tick, re-ran the pathfinder and churned the shared cache; it is keyed on the visitor now.
- **Fixed: an unaffordable building tile no longer accepts a click** — the catalogue re-derived the cost rule locally and used it only for dimming, so an unpayable building could be selected and then refused at the map; it now reads the cost owner and names what is short.
- **Fixed: the long-run gate's checkpoint verdict no longer counts a rival's buildings as the colony's own** — a checkpoint read healthy because a neighbour camp had raised buildings, while the end-of-run verdict correctly saw the player had built nothing.
- **Fixed: a settler cursed into Moon Howler form mid-romance no longer comes back to a one-sided sweetheart link** — the pair is held still while one is transformed, so the bond stays mutual.
- **Fixed: the village head's next-vote year no longer prints a fraction** — the office badge read "next vote Y2.2472222222222222" where the election date is a fractional year; it now shows the whole year.
- **Made a weather turn leave a record** — the weather changed silently, so the Chronicle never showed when conditions shifted; each change now logs a line.
- **Fixed: the lifetime "Largest population" record no longer under-reports the peak** — it sampled only the year-end headcount, so a colony that peaked mid-year read a lower figure; it now tracks the peak every tick.
- **Made settlers follow a cached route to its end instead of re-planning every few steps** — a long blocked walk re-ran the pathfinder every 32 px of progress although the route had not changed; it now re-plans only when the walker leaves the route.
- **Made the pathfinder drop one stale route instead of clearing the whole cache** — past 200 settlers pathing at once, the cache emptied and everyone re-planned from scratch; it now evicts only the oldest.
- **Fixed: the fatigue line no longer reports an average of worked hours as a shift** — a fractional day like 22.3h read as an impossible shift length; it now says the settlers worked that many hours on average.
- **Added a lint and typecheck pass for the harness scripts** — the simulation probes and drivers sat outside every check, so their unused code and type errors went unseen; they are now reported by their own config.
- **Fixed the city benchmark so each tier holds its own population** — the per-tier target landed in the maintainer's minimum-headcount slot and was ignored, so the larger tiers ran down instead of staying steady.
- **Made auto-play fortify only a neighbour it has already paid** — the bot sends the food gift first and only raises a watchtower, barracks or wall when a hostile rival took that gift and stayed hostile.
- **Stopped auto-play raising a Bridge** — bridges are left to the player to place, so the bot no longer proposes one.
- **Spread the colony's residence assignment across the day** — the day boundary rehoused every settler at once and could freeze the game for a minute; each pulse now sweeps a quarter of the colony instead of the whole at once, so no single tick carries the day's housing work.
- **Refused a corrupt election-buildup year at the save boundary** — the year the buildup notice was raised was the last leadership value accepted without a rule, so a save carrying an unusable one loaded and then misread the notice; it is refused by name now, like its siblings.
- **Made a raid grow with the colony it is aimed at** — the war-band and the loot it is after now scale with the settlers you can muster, so a large village faces a fight worth answering instead of a walkover.
- **Opened the frontier in time to matter** — a neighbour camp now appears once your colony is real instead of waiting years on a rare event, so raids, the raid banner and the raid action can exist in a normal run.
- **Made rival camps roll for a raid every day** — the roll only ran on the camp's own action day, once every two to three months, so raiding could go a whole game without happening; the camp's own cooldown and odds now set the pace.
- **Made the long-run gate judge the colony, not only its invariants** — a settlement that raises nothing while its beds are full and settlers stand outside them now fails the run as stalled, and a stalled default scenario is reported rather than the rule softened to pass it.
- **Made auto-play say what it is waiting for instead of calling an idle hour healthy** — the status line now names the larder, the beds, the study or the price behind the wait, in the game's own wording, and says the colony looks healthy only when nothing is short.
- **Stopped auto-play ignoring a producer nobody works, and let it build ahead of a growing village** — a quarry with no settler on it made no stone while the bot treated stone as handled; it now mans it or adds another, and housing, food, wood, stone and iron keep pace with the population.
- **Bounded that extra spending so it cannot starve the colony** — building ahead now leaves the price of a repair and two days of food in store, while a real shortage still spends the last of them.
- **Let the colony reach its storage buildings** — a silo waited for a full gold store although it holds food, and the barn, silo and wood storehouse sat behind a food reserve a full shelf never needed.
- **Smoothed movement and fixed hover tinting** — settlers, animals and particles blend between ticks instead of jumping once a second (a teleport is drawn straight), building hover tints update every frame and while paused, and all motion runs on one clock.
- **Made the ground re-bake at the zoom you are looking at** — a chunk now re-bakes in place when the zoom crosses a step, at most one chunk per frame, so a zoomed-out overview resolves at half resolution instead of sharpening every chunk at full detail; the enlarged maps stay smooth.
- **Let settlers sleep at a hotel when home is too far** — a settler whose walk home would outlast the hours before their sleep hour now lodges at the nearest completed hotel instead of crossing the map; the eight beds are shared with paying guests and the cap is never exceeded.
- **Raised a hotel's sleeping capacity from four to eight** — the staffed hotel's beds are one pool, shared by paying visitor guests and by settlers lodging overnight.
- **Kept the night prison guard on his post, and let settlers work through a festival** — a pre-dawn trip home teleported the rostered night guard off his post, so those hours counted unguarded; and a festival suspended everyone's work, where it now gathers only settlers who are off shift.
- **Made a feud's end announced** — a feud could be announced as brewing and then fade with no word, because the start line and the end line used different bars; both use the same one now, and a feud ended by a death is left to the death line.
- **Made a reload continue the same colony** — a save taken while the simulation ran in its worker recorded the main thread's random streams instead of the colony's, so a reload did not carry on the same deterministic sequence; the snapshot now travels with the saved world.
- **Made rivers reach the sea on the big maps** — a river could let out into a lake whose own channel climbs back over land, so the channel ended in a basin; an outlet now has to drain to a below-sea border cell, which holds at every map size and land type.
- **Enlarged the three map sizes to the renderer's full spec** — Medium 2560×1920, Large 4096×3072, Huge 6144×4608; settlers walk twice as fast so a commute still takes the hours it did, the smaller-map assumptions were re-derived, and a big-map colony saves to a file instead of the in-game slot.
- **Made a building's hover highlight appear at once, and while paused** — the highlight left the entity layer's cache key when that layer was memoised, so the ring only redrew on the next tick; it is painted per frame now, beside the placement ghost.
- **Put the home and workplace rings on the building they mark** — both were built from the sprite's base anchor as if it were a centre, so a settler's house ring sat half a footprint above the house.
- **Gave a refused raid the reason the rules already return** — marching on a rival re-implemented six eligibility gates and returned silently, so a blocked raid button did nothing and explained nothing; it now shows the same reason the eligibility owner gives.
- **Let a vacant leader's house pass to the next household** — the manor stayed with the departed head's family until a new head was elected, and a save preserved the squat; a house is vacated whenever no living settler holds the office.
- **Made the voting-day gossip reachable** — it was gated to a tick remainder the ceremony can never land on, so the four "they are about to announce" lines could never fire; the roll now happens when the phase turns to tension.
- **Let a research gift that fills the bar finish the project** — a visitor's gift clamped progress at the cap instead of completing, so the unlock arrived only on the next systems pulse; both gift paths now share the owner's completion rule.
- **Made the default test gate check types, lint and import cycles** — the default run ran neither a typecheck nor the cycle scan, which is how a committed type error and a runtime import cycle went unnoticed; it now runs both, and the long gate runs the year-long integration test.
- **Stopped the dashboard and the combat log freezing at the values they opened with** — both memoised a projection on the world object, which the simulation mutates in place, so neither could see a change while the simulation ran on the main thread.
- **Made the Guide and the shortcut sheet name the same six header doors** — each listed its own set, so the in-game help sent a stuck player to a door the header does not have; both now render one door list.
- **Kept the map-setup gallery from clipping its own cards** — the second row of "Choose your land" was cut by the footer and pushed the size and difficulty choices off-screen at 900×600; the gallery scrolls inside a bounded height now, with the cue in its heading.
- **Stopped a School and a Town Hall claiming their workers are assigned automatically** — the panel restated the manual-staffing rule by hand and omitted both, so a player waited for a teacher who could never arrive; it now reads the workforce owner's own verdict.
- **Stopped a prison counting its prisoners as guards against the guard cap** — the workers line measured everyone in the building against the post count, so a fully guarded prison with cells to spare said "No idle settlers"; both numbers now come from the staffing owner.
- **Stopped a malformed save's lists breaking the next day's food ledger** — the food history and the two dismissal lists had no rule at the load boundary, so a string in one of them was accepted and then threw inside a tick; each is now refused by name.
- **Made the placement ghost and the placed building stand on the same ground** — the ghost sampled the bottom centre of a footprint while a placed building sampled a corner half a footprint away, so a building jumped vertically on a slope.
- **Stopped the work-hours panel and the taming list freezing at the values they opened with** — a projection memoised on the world object cannot see a tick when the simulation runs on the main thread; both now derive every render.
- **Made the venue editor quote the rule the tavern actually opens by** — the festival note was its own third copy of the override and could promise behaviour the simulation no longer had; it now renders the schedule owner's answer.
- **Stopped panning the map throwing away what you had selected** — the click that follows a drag arrives after the drag ends, so every pan cleared the selection and collapsed the inspector; a drag is now left to the camera.
- **Made the work-hours editor and the family tree hold the keyboard** — the map's hotkeys stayed live behind those two windows and Escape acted on the game instead of closing them.
- **Showed a catalogue tile with no sprite art as the building's own emoji** — a decor type with no image asked the server for the page itself.
- **Repointed a settler-trait note at the modules that read it** — the comment named a simulation file that was split into domain modules long ago.
- **Stopped a house holding more settlers than it has beds** — a marriage that could not seat the whole family, a divorce and a birth each wrote a residence without asking for a free bed, so a six-bed house could hold ten; every such move now takes the residence owner's room rule.
- **Made the long-run gate check housing at every checkpoint** — an over-capacity settlement was only tested at year end, so a failure named the house but not the day it first appeared.
- **Stopped a home with room for one bed being asked to take two movers** — the least-crowded rule discounted a mover who already lived there twice, so a settler marrying someone already housed walked the couple into a full house.
- **Gave the Prison four guard posts beside four cells** — the owner's cap: three nine-hour shifts still need three guards for round-the-clock cover, and the fourth takes rest days in turn.
- **Stopped the prison's own guards being jailed for scandal** — a caught affair jailed both offenders with no role check, so the sentence dissolved the very post the prison needs, and an unguarded prison leaks its prisoners.
- **Checked every lifetime statistic a save carries** — only two of the fourteen fields were backfilled, so a damaged payload could leave the colony's counters undefined.
- **Made the Big News cards survive a save** — the cards were dropped while their dismissed-id list was kept, so a loaded colony's news panel came back empty.
- **Made a loaded colony's id bookkeeping consistent** — duplicate chronicle ids were kept beside live ones, and the allocator and entity-index repairs ran after the passes that resolve entities by id.
- **Stopped a load writing the player's auto-save preference** — a save's own setting is now adopted by the loaded colony only, never by the browser default the next settlement starts from.
- **Said which field a bad save file failed on** — the load-from-file path reported only "cannot be restored", and valid JSON that is not a save was blamed on a syntax error instead.
- **Made the save-slot check read the slot instead of parsing the save** — a returning player paid a full synchronous parse before the first frame.
- **Vetted the weather on load** — an unknown weather or a non-numeric timer loaded into a valley whose weather could never change again.
- **Removed the dead founding-card state** — a deleted title card left a state slot and an unreachable branch; the live chapter card now has the name it actually renders.
- **Showed the biodiversity index against its own ceiling** — a bare number is now a score with an evenness bar a player can read.
- **Kept the diagnostics drawer when nothing is selected** — clearing a selection silently removed the panel the player had deliberately opened.
- **Put the build hotkey on the collapsed build rail** — the only hint was a hover tooltip, which a touch player never sees.
- **Let the Guide open the shortcut sheet** — the sheet it pointed at could not be reached from the Guide, which has no hotkey of its own.
- **Listed every taming candidate instead of four** — the picker silently truncated its list, and now says how many are available and why a button is dead.
- **Showed a settler's name instead of their internal id** — the citizen panel labelled people with the save's allocator id.
- **Reached the chronicle and the combat log pre-filtered from a concern** — the dashboard's concerns now open the log on their own filter.
- **Deleted the retired sidebar's styles** — the tab rail is gone, and its CSS was still shipped.
- **Stopped the parked ecology ladder rewriting persisted state every day** — the disabled valley stage is now idempotent and normalises a legacy save once.
- **Removed a third Big News id allocator** — a private counter produced ids that the rollback contract and the dismissed-id list could not see.
- **Counted the colony where the daily tail uses it** — the tail reasoned about the population the day started with.
- **Rolled one prison escape chance per unguarded hour** — the daily pass stopped after the first escape, so a prison left open all day freed at most one prisoner.
- **Read the ecosystem score through its owner** — the village-health line read the raw field, so a legacy save scored an undefined ecosystem.
- **Made one despawn rule for finished caravans and departing visitors** — the carrier splice was the last manual removal beside the tick's own membership rebuild.
- **Repointed the architecture notes at the files that exist** — they still named a simulation file that was split into domain modules.
- **Stopped rebuilding per-frame work the frame did not change** — the ground-chunk plan, the overlay vignette's gradient and the entity-layer cache key are reused until an input actually moves.
- **Kept the blacksmith scan out of camera-only frames** — a panning camera re-scanned every building for a colony-wide fact only a tick can change.
- **Gave a building without a sprite its own footprint pad** — an unloaded sprite drew one white box instead of the building's own category colour.
- **Dropped four sprite paths that pointed at files which never existed** — those decor types draw procedurally, so the catalogue advertised images that could only 404.
- **Added a gender glyph to settler name plates** — gender was carried by label colour alone.
- **Honoured the system's reduced-motion setting on the canvas** — pulses, sway, shimmer, sparkle and screen shake now hold still, while movement and floating text keep their timing.
- **Loaded exactly the fill sprites the ground stamps** — the preload list named files nothing read and missed the ones the bake draws.
- **Made the volume preset reach the fallback music player, and bounded the master bus** — soft, normal and loud did nothing when the HTML audio fallback was playing, and the loud preset could clip.
- **Refused a save whose container arrays cannot be read** — a malformed list among the world's arrays reached the interface and showed the player raw engine text instead of naming the field that was wrong.
- **Bounded the clock fields a loaded save may claim** — a negative, fractional or astronomically large tick was accepted, and the header, seasons and daily gate all derive a date from it, so a crafted file could freeze the calendar or name a year before the settlement.
- **Made a malformed venue window load as its documented default** — the tavern and hotel schedules were copied from the save unchecked, so unusable hours silently became the default and the bad value was written back by the next save.
- **Stopped offering a settler a post they could not walk to** — assignment took the nearest idle settler whatever the distance, so a family housed across the valley could be handed a school they could never reach; a post over two hours' walk from home is now refused, and a road on the route helps.
- **Made the commute estimate agree with the walk it describes** — the lead-schedule estimate omitted the travel multiplier the work commute actually uses, so every reported commute read 3.5× longer than the one walked, and settlers set off for work hours earlier than they needed to.
- **Counted a settler's shift even when the camera was elsewhere** — the off-screen throttle skipped the attendance counter on 23 of every 24 ticks, so a workplace's output depended on where the player was looking; attendance is now recorded for the shift, not for the frame.
- **Moved a docked caravan's wait onto the clock it is measured in** — the countdown ran inside the same per-settler throttle, so a caravan the player watched reached its partner up to 24 times sooner than one they did not.
- **Stopped the yearly death tally counting departures as deaths** — finished caravan carriers and departing visitor groups are despawned by marking them not alive, so every completed trade run added a phantom settler death to the year review.
- **Let a disaster end when hostile weather is switched off** — the feature's early return sat above the loop that ages disasters, so a save carrying one kept it forever and permanently penalised the village's election score.
- **Made the grid markers and zone hints ride the terrain relief** — they were drawn at the flat-map height while the buildings that land on them were lifted, so the two disagreed by up to a relief cap on a slope.
- **Kept every critical alert on the strip and marked it without colour alone** — a flat two-chip limit hid the third of three simultaneous criticals behind "+N more".
- **Gave blocked trade and raid buttons a visible reason** — the refusal lived only in a hover tooltip, which is unreachable on touch and on a disabled, unfocusable button.
- **Showed the village why a workplace cannot be staffed** — switching a building to manual with no idle settler printed a bare "No idle settlers"; it now lists the settlers the staffing owner refuses and its own wording for each.
- **Made the day rollover's entity rebuild linear** — the end-of-tick merge tested every new spawn against the whole living list, so the tick with the most arrivals did the most work; one membership set replaces the scan, keeping the same survivors in the same order.
- **Stopped a loaded valley growing its forest back over the houses** — a compact save regenerates the ground from its seed, and the record of terrain the player cleared was never written, so every building's footprint returned to forest on load; the sparse overrides now round-trip.
- **Cleared the relationships a loaded colony cannot resolve** — a spouse or courtship id naming nobody left a settler stuck as married to nobody, who could then never widow and was shut out of courtship permanently; a load now sweeps those ids, reusing the same owner the death path uses.
- **Stopped a save choosing its own map size and calendar** — an untrusted tile dimension pair could ask for a 4000x3000 valley, and a forged ticks-per-day rescaled the whole timeline to the year 66666; both are now bounded to what this build actually writes.
- **Made a refused load leave the running colony alone** — the restore replaced the RNG seed part-way through, so a save that was then refused kept the failed load's randomness for the rest of the session; the session's seed and auto-save setting are now put back.
- **Stopped a corrupted save poisoning every later spawn** — a payload missing an id allocator gave every new settler and building an id of `NaN`, and a rewound one collided with live ids; each is now raised past the highest id the world holds.
- **Refused save files with duplicate, fractional or negative ids** — two entities sharing an id made one of them vanish from every id lookup, unable to be selected or targeted, and the next save wrote the collision back.
- **Stopped a corrupted festival lasting forever** — the daily tick ends a festival when its remaining days reach zero, so a stored non-number made that test permanently false and the 1.5× festival boost never ended.
- **Told the truth when a save reaches a file but not the browser slot** — a full storage quota was swallowed, so the game reported success and then offered Load against a slot it had never written, which could restore an older colony instead.
- **Made a wolf able to kill** — a fight-back could only ever cost the hunter energy, so a long colony's chronicle held thousands of bites and no deaths; one roll now chooses between killed, mauled and an ordinary bite at the owner's odds.
- **Stopped divorced couples remarrying the next day** — nothing recorded that two settlers had already been married, so a pair who still shared a house courted and remarried immediately after every divorce; a marriage now keeps them apart for a year.
- **Stopped selling upgrades that do nothing** — the Church, School, Tavern, Prison, Barracks, Hospital and Town Hall all offered an upgrade because they are staffed, but nothing reads their level; the rule now lists the types whose level really changes output or beds.
- **Let the affair system actually run** — its daily check compared a tick of the day against an hour, so it could only match the small hours when the settler was asleep at home and its own rules refused it; most married settlers never reached it at all.
- **Counted a Town Hall official as working** — officials served their shift while the chronicle called every official day a rest day.
- **Skipped the opening cinematic on a browser that has seen it** — it is a 23.6-second reveal that gated every load, so a returning player waited that long to reach Load; it plays once and stays reachable from the menu.
- **Made resuming a pause only a resume** — it also auto-staffed every idle settler, so pressing Space undid a deliberate choice to leave a building unstaffed.
- **Made settlers clickable** — the hit box was measured in world units and shrank as the player zoomed in to pick someone out of a crowd; it now has a floor measured on screen.
- **Fixed the mini-map's viewport box** — it was sized from the world instead of the canvas, so it was the wrong size at every zoom and ignored a window resize.
- **Stopped a notification self-destructing when you act on it** — clicking the card both jumped to the subject and dismissed it; the card now jumps and its own × dismisses.
- **Gave the arrow keys one owner** — they panned the camera and stepped the map cursor at the same time, which made the keyboard route onto the map unusable.
- **Taught auto-play to finish the village and raise its buildings** — the bot now builds the well, tavern, workshop, school, church, storage, mill, hotel and taming post once the settlement needs one, and upgrades completed buildings from surplus, only after food, housing and defence.
- **Cut the day-rollover freeze from 58 s to 18 s, and it is still going** — residency assignment asked whether a house held a couple, a minor or only singles by re-scanning the whole colony per question, per house, per family; one walk now answers all three.
- **Gave prison guards days off and split the jail's posts from its cells** — the Prison seats five guards beside four cells, three on watch and two resting each day, a resting guard no longer walks to a post he is not rostered for, and prisoners are no longer listed as the jail's workers.
- **Made the high-speed report admit when it cannot see** — it averaged the simulation's clamped frame time, so a three-second frame printed as 100 ms; it now reports the raw frame maximum, ticks in flight, a pending command, banked lag, worker silence and page visibility.
- **Fixed the population benchmark measuring one colony at every tier** — the per-tick maintainer re-pinned the fixture to 300 settlers, so all six tiers ran the same population; each tier is now that fixture at its own size.
- **Stopped a silent worker command freezing the village** — a command whose reply never arrived held the tick pipeline shut, and with no tick left in flight the stall watchdog could not fire, so the world stopped advancing while the map kept drawing at full rate. A command now has a deadline.
- **Stopped a save reading the sim worker's host after a fault replaced it** — the export checked the host once, then awaited; a stall landing in that gap left the next line reading nothing, which threw while saving. The host is captured and re-checked by identity, as the load path already did.
- **Added Deno alongside npm** — the Deno 2.9 runtime is installed beside the existing setup, with `deno:build` and `deno:test` entries that drive the same single gate runner, so npm keeps the lockfile and nothing is replaced.
- **Made the Deno build produce a real desktop window** — it pointed at a browser-only React entry and died on a CSS import; it now packages the built game into a self-contained window that opens like the Tauri shell, with the unused dependency payload left out of the binary.
- **Stopped one unappliable worker message from wedging the sim** — a tick or command result that arrived with no world attached was dropped without clearing its in-flight flag, so the game fell back to main-thread ticks and every save timed out waiting for the worker to settle.
- **Told the player how a prison sentence ends** — an escape and a release both only reached the map and the generic Events bucket of the chronicle; both now raise a notification and file under the prison filter, beside the jailing that started them.
- **Counted any guard on the post, not only the one the roster named** — a fully-staffed prison still freed prisoners, because an hour with other guards standing there read as unguarded and carried an escape roll.
- **Gave the prison four prisoner beds beside its three guard shifts** — its occupancy was the guard posts plus one cell, so a fourth guard left the jail nowhere to hold anyone, and two places counted the cells differently.
- **Stopped a leaderless village repeating the postponement every day** — a vacancy that found nobody eligible retried, and logged, once a day; it now re-arms on the same delay the term election uses.
- **Let a founding-year election's promises count** — year 0 is a real election year, but promises recorded in it read as "none recorded", so they were never shown and never judged.
- **Drew the family tree instead of listing names** — the window drew one decorative stem per generation, so no name was joined to any other; each parent now branches to their own children, and a settler's card opens the tree from one icon.
- **Called a parent's spouse a step-parent** — every married-in relative was named an in-law, which is why a toddler with a remarried father appeared to have two mothers.
- **Deleted bullshit about buildingid names that is not correct**, residencyOccupancy.hasWorkAssignment` = `homeBuildingId != null`) is bullshit and made up in relationship file. removed the comments.
- **Named the jobless state honestly and gave the teardown one owner** — the shared job label called an unemployed settler a "Settler" as if it were a trade; it now reads Unemployed, and one helper clears the workplace pointer, job and occupation together.
- **Fixed the daily friendship pass starving large groups and bonding the jobless** — a group larger than the pair budget handed every bond to the same members, and the unemployed counted as sharing a trade; the window rotates daily and only a real job groups.
- **Made settlers actually walk the roads you build** — the route finder was blind to the road network, so a paved path only helped if someone already stood on it; a road tile now costs less to walk, so routes follow the network instead of cutting across open ground.
- **Fixed rison escapes reading the roster instead of the post** — a guard asleep at home still covered his shift, so a full crew never leaked; every clock hour nobody stands on the post is now one escape chance, and a guard works his own shift's hours.
- **The Prison window shows the roster** — who holds the night, morning and afternoon watch this week, who is on post right now, and how many shifts are unstaffed.
- **The Prison runs on shifts** — three nine-hour watches (night, morning, afternoon and evening) with a one-hour handover cover the day, the crew rotates weekly on its own, and a prisoner can only slip out in an hour no watch covers.
- **The Prison now seats the guard crew its own shifts require** — coverage divides the day into three 8-hour shifts, but the building allowed only two workers, so outside hours were certain and every prisoner escaped; it holds four, and the prisoner cap follows the crew.
- **Recorded the owners the call graph showed missing** — the terrain subsystem, the Hunting Spot's pursuit and kill, the window shells and three single-purpose leaves had no ownership row, so 110 functions had no owner; the graph now resolves all 2767.
- **Fixed children holding adult jobs, and school with it** — the juvenile flag is set at birth and only cleared by graduation, so a child with a wrong flag stayed a grown-up: posted, armed, and refused as a pupil. Loading a save now returns them to childhood.
- **Stopped lending the energy glyph to fatigue** — the panel gave fatigue as a percentage where higher meant a worse penalty, beside a settler's energy percentage where lower means trouble, so it read as energy left; it now names the fatigue band and gives the penalty as a multiplier.
- **The chronicle can now show its whole history on request** — the list drew the newest 500 rows with no way past them, which read as a 500-entry log; one button now loads the rest, and the rows are memoised so a full list stays cheap while the world ticks.
- **A scandal now says so when it goes unpunished** — a caught affair with no guard on duty at the prison was refused in silence, so the whole jailing chain looked broken; it now writes one line explaining why, the first time it happens.
- **A jailing now raises a notice that waits for you** — an imprisonment was announced only as one of the four transient toasts, so a rare jailing could pass unseen; it now posts a card like a raid or a festival does.
- **Archived the retired probes and the broken cycle tools out of the scripts folder** — they are parked with a note saying why, so the next reader extends the harness instead of writing another one-off probe.
- **Announced the election revelry, which ran silent** — the party boosts production, courtship and immigration but only wrote a Chronicle line, so its effects arrived with no word about them; it now raises a notice like the ceremony start does.
- **Fixed the chronicle export dropping its blob before the browser read it** — the download revoked its object URL in the same task as the click, so a large log could vanish with no error and no file; the revoke now waits.
- **Fixed a downloaded save's name disagreeing with the header clock** — a save taken in the colony's second year was named for the first, because the name printed the stored year while every other surface prints the year the player reads.
- **Fixed the family tree so it is about the person you opened it on** — the walk crossed every marriage into the whole colony and stopped at 200 names in visit order, so a settler's own child could go missing while a distant in-law stayed. Two generations either side now.
- **Kept 6 000 chronicle entries instead of 2 000** — a mature village filled the old window with ~200 days of history, so a first-year leader death had already rolled out of the log before anyone could look for it.
- **Capped close friendships at three per settler** — feuds always had a ceiling and friendships never did, so one measured settler ended up close to 54 people and the village read as "everyone became friends"; bonds an old save already holds are left untouched.
- **Removed the empty right-hand sidebar** — the column under the inspector held one div and a comment and no controls at all, so it took width from the map for nothing; the inspector now has that height.
- **Gave the village overview a keyboard route** — it had exactly one door, an unlabelled header icon with no fallback, so `C` toggles it beside `O` for the citizen overview.
- **Disabled the village portrait panel, which duplicated itself** — its window printed its own title twice, reprinted trait blurbs another window already shows with scores, and closed with commentary about the game's win conditions rather than the settlement.
- **Put the family tree behind a small tree icon and widened its window** — the full-width row made the right column tall, so the label and the relative summary moved into the tooltip, and the window opens 44rem wide instead of the chat-sized 26rem.
- **Fixed hot reload being disabled for the citizen card** — it exported a helper beside its components, which React Fast Refresh refuses, so every edit to it forced a full page reload.
- **Added lineage grouping to the family owner** — settlers now group by who descends from whom through the parent links, so two unrelated settlers who share a surname no longer read as one family, and a line stays rooted in a founder who has died.
- **Gave feuds a real source** — two settlers whose traits clash and who share a home, workplace or job can now drift into one, as can a wrong: a famine foot-bite, losing an election, or a rumour that reaches a cheated spouse. A 500-settler colony settles near a dozen live feuds.
- **Fixed the year the player reads, so the colony's first year is Year 1 and not Year 0** — every notice, log line, header and panel now reads the year through one formatter that adds one; the stored year, its comparisons and the save format are untouched.
- **Fixed the family tree so it draws the whole family from any member** — one row per generation with parents, grandparents, siblings, spouses and descendants; the clicked settler is highlighted, the same family appears whoever was clicked, and cycles and remarriages no longer cut it short.
- **Restored tabs in the work & venue hours window** — where three editors were stacked and scrolled, there is now an index you switch between, and every editor stays mounted so changing tab cannot discard a half-set hour window.
- **Put the child marker of the settler table back on the chip row** — a juvenile name no longer carries a bare emoji; a labelled child chip with a tooltip sits beside the no job and no home chips.
- **Added one test entry point with args, replacing seventeen npm scripts** — the gates are now one runner with a step menu, and the old names stay as aliases. Green: 245 files, 1495 tests, types and lint.
- **Fixed the lint gate, which named 70 files it never read** — the linter honours the ignore file, so listing the tooling directory linted nothing for a month; reading it surfaced 134 pre-existing findings, mostly missing node types.
- **Put the test suite, the tooling tree and 59 bug reports under version control for the first time** — 316 files that existed only on this machine, taking the tracked count from 733 to 1112.
- **Added a clean command that empties the scratch directory wholesale** — 391 MB of scratch, 44 MB of build output and 162 MB of leaked browser profiles, with no keep-list, because an exception list turns scratch into storage.
- **Fixed the front page, which pointed at three files that do not exist** — and it described a tool removed months earlier. The developer commands left it; that page is for players.
- **Added a docs guard to the check step** — a link in a live document must resolve, and the newest changelog section stays short and names no files.
- **Added a ratchet so newly added code comments cannot carry history** — no dates, audit IDs or file references. The 173 existing audit citations stay untouched, so it never fires on old code.
- **Changed the colony's social news to one line a year** — routine friendship wrote a line per bond, which made 60 % of a real 2 000-event chronicle friendship noise and buried the leadership election inside it.
- **Restored the building panel's inline sections** — its four subjects are visible again instead of an index you had to click into. The header icons are unchanged.
- **Fixed stale election cadence wording** — two places still claimed a decade for a two-year term, including the villager line that said "Decennial year!".

- **Fixed (developer workflow): the dev server no longer dies on a locked scratch file, and an HMR parse error is what "fast-forward stopped working" actually was** — two findings from one `vite` crash log. **(1) The crash.** The server had been exiting (`code 1`) six times in a session, each time leaving a page that could not reload: chokidar threw `EBUSY: resource busy or locked, watch 'C:\Wilderfolk\tmp\godot-ai-inspect\v4payload\addons\godot_ai\LICENSE'` and the error took the whole process down. `server.watch.ignored` now skips `tmp/**` alongside `src-tauri/target/**` — scratch is never imported by the app, so it has no business in the reload graph, and a locked file there can no longer kill the server. The **same fault had a second source** that killed it again straight after: the agent harness writes root files (that run: `command.md`) by atomically replacing them through a staging directory at the project root (`.command.md.<pid>.<guid>.tmpdir/command.md.tmp`), and vite watched that locked temp file and died — so editing the harness's own instructions took the dev server down. `**/*.tmpdir/**` and `**/*.tmp` are ignored too: nothing inside them is ever imported by the app, they are mid-write staging. **(2) The "broken" speed control.** The same log shows `[PARSE_ERROR] Identifier 'venueGatherPosition' has already been declared` in `humanLeisureBehavior.ts` at the moment a duplicate import existed during this session's editing — a failed transform breaks the module graph under HMR, so the page keeps its UI while the simulation stops advancing, which is exactly "the time fast forward doesnt work no anymre". It was fixed within the minute and the owner confirmed it cleared (*"nvm its solved"*); the measurement taken meanwhile is worth recording because it rules the speed path itself out: in a fresh build the **10× button crossed a colony day in under 4 s** and the **`5` hotkey advanced 01:00 → 16:00 in 4 s**, i.e. about a day every 5 s from both the pointer and the keyboard — better than the 9–12 s/day baseline the handover recorded for 10×. `tsc -p tsconfig.node.json` exit 0 after the watcher change.

- **Fixed: the idle crowd — settlers go home, to a venue, or somewhere pretty instead of piling into the map centre** — reported from play as *"they again in a circle"*, and identified only because the owner ruled out the two obvious suspects themselves (*"for what there is no election"*, *"i tgink there was no festival"*, *"i got 5 taverns"*). **Three separate rules were stacking settlers on one coordinate, and none of them needed an event.** (1) **The map centre.** Two idle rules — the partner-seeking drift and the idle-leisure wander in `humanTick` — sent every unoccupied settler to `width * 0.5, height * 0.5` inside a 35-slot lattice of offsets, so a village with nothing on piled its whole idle population into one chatting blob in the middle of the map. That is the clump: no election, no festival, five taverns and still one crowd. `idleDestination` (in the leisure owner) now gives each settler a real destination, chosen deterministically per person per day (`personDayRoll`, no RNG): **home** ("spending at home"), the **nearest venue** — tavern, market, town hall or church — or **somewhere pretty** off the beauty grid, which is the owner's own list: *"they should goto a tree or to the tavern etc or spending at home various options"*. (2) **The venue point.** The leisure gathering pointed every visitor at a single coordinate — `b.x + b.width / 2, b.y + b.height * 0.92`, the corner form applied to a value that already is the footprint centre — and each stopped within 20 px of it. `venueGatherPosition` now gives each settler a slot on three arcs in front of the building, cleared of the wall at every angle, and the arrival test measures the point the settler actually walks to, so the check and the walk cannot disagree (the failure mode the handover recorded for the home/work pair). (3) **The festival.** Its crowd used `((id % 7) - 3) * 11` × `((Math.floor(id / 7) % 5) - 2) * 9` — **35 repeating slots** around the hall or the performers' camp — so a village stacked tens deep on each one; `crowdGatherPosition` spreads twelve staggered rings of sixteen places instead. **And the ceremony, which the radius cap had made worse:** capping the ring radius without capping attendance meant a thousand settlers shared sixty slots and stood in a *tighter* disc than the wide rings it replaced — attendance is now `CEREMONY_ATTENDEE_LIMIT` (two rings, 24 settlers, the people the vote is about) and everyone else has a day's work to do. **Measured, not asserted:** 200 settlers now occupy ≥150 distinct places in a festival crowd and 40 settlers ≥20 places at a venue, both deterministic. **Also fixed while measuring:** the venue lookup I first wrote scanned every building for every idle settler on every tick — a hundred thousand comparisons per tick in a thousand-settler village on a loop already fighting for 10× — so the village's venue list is gathered once per tick beside the other per-tick lists. **Reported and cleared in the same breath:** *"the time fast forward doesnt work no anymre"* — measured working from both doors in a fresh build (the 10× button crossed a colony day in under 4 s and the `5` hotkey advanced 01:00 → 16:00 in 4 s), and the owner confirmed it resolved; the tick-cost-at-scale measurement I had started for it was stopped and deleted at their word. **Verified:** `humanMovement.test.ts` 5 tests (2 new — venue dispersion and the festival crowd), `tsc` exit 0 on both projects, oxlint 0 warnings / 0 errors on every touched file, full gate **245 files / 1495 passed / 2 skipped / 0 failed**.

- **Changed: the Hunting Spot's hunter walks to the animal, and only takes it at arm's length — half of this is verified working, the other half is not yet** — from the owner's report *"why is it so difficult that hunter goes to the prey"*, the ruling on reach, *"120 px is way to far, its 1800's they dont have guns"*, the reminder *"dont forget animals fight back"*, and finally *"let the animals just dont run anyway"*. **What was there:** the assigned hunter stood at the spot's work point and the shot resolved only if an animal happened to wander inside **120 px** (~10 m) of it — a turret, not a hunter. The only settlers who walked to prey were *job hunters* free-roaming, and only when below 85 % energy, which is why a staffed spot looked inert. **What changed, in the owner's order:** (1) **a move-to-prey order** — `huntingSpotChaseTarget` (new owner module `src/game/huntingSpot.ts`) is applied in `humanTick`'s *work-commute* branch, so the assigned hunter walks at the animal and holds beside it. That branch, not the shift branch above it, is the one a spot's worker actually runs in: measured, a hunter stood frozen at its post (`v=(0,0)`) all day while its quarry walked from 193 px to 209 px. (2) **Kill reach is bodies touching** — `huntingKillReach` = hunter radius + prey radius (≈21 px against a deer, ≈17 px against a rabbit), the same expression `humanHuntingBehavior` uses and the same rule the wolf mauls on. The 120 px constant is deleted, and with it the note that predicted this change: *"the honest fix is the chase"*. (3) **The fight-back is unchanged and now lands on the hunter** — same 35 % wolf roll, same 85 % accuracy roll beside it; only the victim moved from the Hunting Spot's health (an animal the settler was never near, hit from up to 320 px) to the settler standing next to it, since a settler's health *is* its energy. (4) **The hunted animal no longer flees the settler hunting it** — `isWildlifePredator` counts every adult settler, so a grazer inside its `fleeRange` bolts at `speed × 1.5`: a deer at **4.5 px/tick** against a working hunter's ~3.6, which is why a hunter could never close. The exception uses the index that already exists for exactly this pairing (`ctx.huntTargetByPreyId`, prey id → the hunters after it), so wild predators and every *other* settler still spook it. (5) Supporting: a spot **commits** to one animal (`huntingSpotTargetId`) instead of re-picking the nearest each tick (measured: the pick cycled #357 → #431 → #452 in one day and the hunter closed on none), a commitment survives past the eyes' 350 px, the hunter's pursuit is paced (`HUNTING_PURSUIT_SPEED_MULT = 1.4`) and aims where the animal is going (`huntingPursuitPoint`), and a contact is recorded (`huntingSpotInReachTick`) because the production pass samples a single instant. **Verified:** the hunter leaves the post and closes — 0 px → **306 px** from the post, closest approach **65 px → 10 px** once the hunted animal stops fleeing — and the full gate is green (`245 files / 1493 passed / 2 skipped / 0 failed`), with three fixtures updated to stand the deer beside the hunter because a contact reach is the point of the change (`huntingSpot.cleanup`, `foodLedger.acceptedCatch`, `low-9-simdata`). **NOT verified, and stated plainly: a catch still does not land in the measurement** — 162 of 162 spot production passes over twelve colony days decided "too far to shoot", every one of them in the small hours with the hunter back at its post, and the contact record did not change that count. So the *walking* half of this works and the *taking* half does not yet. The reason is now clear and is a design fork, not a bug hunt: a **job hunter's free-roam path already walks to prey and kills at contact distance** (`humanHuntingBehavior`, gated on energy below 85 %), so the spot's separate per-pass sampler duplicates a hunt that already exists — the two should be one, with the spot's work *being* the hunt. That unification is the next step and is the owner's call.

Warning: truncated output (original token count: 13050)
Total output lines: 60

- **New: the citizen inspector is an identity plus subjects in their own windows — the "one long stack" the owner reported first** — the last panel on the plan's list (`SelectedEntityPanel`, the right-hand column). The owner's two statements set its shape between them: the ruling *"each subject should just have its own window not stacking up"* and their own rule for this column, *"right side only citizin information when you click on them"*. So the **right column keeps the identity and what she is doing right now** — portrait, name, `Citizen #id`, the live activity line, the schedule/target/observed block and the movement explanation, which is the "why is she doing that" information a player selects a settler for — and her **facts became subjects**: **⚡ Life & bonds** (energy, age, hunting/combat, village gear, home, imprisonment, work, clothing, occupation, job skill, pregnancy, and the relationship lines: spouse, secret affair and its build-up, children, sweethearts, courtship) and **🎭 Traits**, whose chips used to sit under the name as if they were a subtitle. Each opens in the shared `SubjectWindow` shell; the family tree was already its own window, and the taming controls stay inline because they are an action, not a fact. **One honest limitation:** the life facts and the relationship lines sit inside the *same* conditional fragment in the original markup, so splitting them into two windows would mean restructuring that fragment rather than re-homing it — they are one subject ("Life & bonds") here rather than two, and that is stated rather than hidden. **Verified in a real browser** (`tmp/probe-citizen-subjects.mjs`, boot → roster → select a settler): the right column shows the identity with the index, and *Life & bonds* (416×215) and *Traits* (416×210) each open their own window inside a 1600×900 viewport, neither full screen, with Escape closing each and **0 console errors**. **With this, every panel of the sweep has a direct browser look** — the Village tab, `ProgressTabPanel`, this citizen inspector, and `SelectedBuildingPanel`, whose own probe places a House through the game's real build path and reads its index (📋 Overview · 🏗️ Construction · 🛠️ Actions · ⚠️ Advanced) and *"House — Actions"* opening at 416×75. `tsc` clean on both projects, oxlint 0/0, and the full gate `npm run test:standard` green at **245 files / 1493 passed / 2 skipped / 0 failed**.

- **Fixed: the election is findable in the Chronicle, and the gathering is a crowd beside the hall instead of a ring across the map** — two follow-ups from the same report. **(1) Its own event type.** The owner: *"an i didnt get a mesage about a election ceremony"*, then *"there is nothing in the logs about it"* and *"2000 lins of logs is quite some time so a electrion should be visibel"* — and they are right that a ceremony line should survive the 2 000-entry window, because the problem was never the window: every leadership line was written as **`'event'`**, the bucket that held **1 531 of those 2 000 entries** in the earlier audit, so an election could not be filtered out of it. There is now a real **`'election'`** type with its own **Elections & leadership** filter, a 🗳️ icon and colour, and all ten leadership lines write it (the founding appointment, a postponement, the ceremony beginning, the revelry, a failed reveal, a no-candidate year, elected, succeeded, and "can no longer lead"). **Deliberately not applied to `electionPromises`' lines:** `legacyGoals.findPromiseVerdict` reads the campaign-promise verdict by `type === 'event'`, so retyping those would have silently ended that achievement. The compiler named all three sites that had to agree — `EventLogPanel`'s icon and colour `Record`s and `tests/eventLogPanel.filters.test.ts`'s exhaustive coverage `Record`, the guard the imprisonments fix added — which is exactly what that guard is for. **(2) The ring no longer grows without bound.** The owner: *"and why not all are in the circle?"*. Because `ringRadius = 22 + ring × 14` had no ceiling: a village of 300 eligible adults was sent to slots up to **358 px** from the hall, and 600 adults to **708 px**. At the ceremony's own walk speed (base `speed` × the 1.15 `humanTick` applies, ≈ 2.3 px/tick) that is ~300 ticks of walking against a **70-tick** ceremony, so most of the village was still strung out along the way when it ended — which is what the owner was looking at. Rings are now capped at `MAX_GATHER_RING = 4` (**78 px**), with the overflow sharing the outermost rim on their own stable angles and non-attendees just outside it; the ring maths for slots inside the cap is byte-identical, so `tests/medium-N5-electionGatherSlot.test.ts` still pins it unchanged (its 15-attendee fixture reaches ring 1 and outer ring 2, both inside the cap). Measured on a 300-adult village (`tmp/ceremony-crowd.mts`): furthest slot **358 → 78 px**, and the share of attendees that can physically reach their slot inside the ceremony **26 % → 76 %** (simulated arrival **82.3 %**, 247/300; the rest are up to 56 px short when it ends). **Stated plainly:** a one-day ceremony cannot assemble a village spread over a kilometre at settler walking speed — the remaining ~20 % is that physics, not a placement bug. `tsc` clean on both projects, oxlint 0/0, full gate green.

- **Fixed: the election ceremony is one day, not two in-game months — and it now tells you it started** — reported from play while the village stood still in a ring around the Town Hall: *"they are in a circle"*, *"they not walking"*, *"but a ceromeny should maybe take one day?"*, *"not months"*, and *"an i didnt get a mesage about a election ceremony"*. **Two separate defects, both found by reading the ceremony's own owner.** **(1) The duration.** `getPhaseTicks('gossip')` was `GOSSIP_MONTHS = 2` **in-game months** (2 × `DAYS_PER_MONTH` × `TICKS_PER_DAY`), and `humanTick.ts:722` holds **every eligible adult** at its ring slot for as long as a ceremony is live — `vx`/`vy` zeroed inside 10 px, `suppressIdle` and `onSchedule` both set — so the whole village stopped walking, working and eating for a fifth of a year. Nothing needed the hold: the gossip *lines* are delivered by `tickElectionGossip` on its own cadence from `tickElectionCeremony`, independent of where anyone stands, and the ceremony's rings are untouched (that maths is pinned by `tests/medium-N5-electionGatherSlot.test.ts`). The phases are now named in **hours** — gathering 12, gossip 10, tension 1 — and the ring's own comment records why: an election is a once-a-decade event, so a day of assembly *is* the ceremony. Measured end to end (`tmp/ceremony-length.mts`): **70 ticks = 23.3 in-game hours = 0.97 of a day**, phase order `gathering → gossip → tension → reveal`, ending with its `🗳️ New village head` announcement and clearing the ceremony. **(2) The silence.** Starting the ceremony wrote a **Chronicle line only** (`logEvent(state, 'event', …)`), so it landed in the generic Events bucket with no card, no feed entry and nothing on screen — while the *buildup* a year earlier did raise a notice, which is exactly why the absence read as a bug. The start now also raises a real notification — *"🗳️ Election ceremony begins — the village gathers at the Town Hall to choose its head (one day of assembly)"* — carrying the `focus` point `addNotification` supports, so the entry is clickable onto the gathering site, the same door the priority alerts use. The gossip status line dropped its stale *"Months of gossip"* wording with it (`villageLeadership.ts`), and the now-unused `GOSSIP_MONTHS`/`DAYS_PER_MONTH`/`TICKS_PER_DAY` constants are deleted rather than left as a second statement of the calendar. `tsc` clean, oxlint 0/0.

- **New: the Progress panel's Goals tab is an index of six subjects, each opening its own window — the last measured stack in the game** — `ProgressTabPanel` still held the six `CollapsibleSection`s the plan counted (four inside `GoalsPortraitPanel`, two in the goals branch), and it now follows the same shape as the Village and building panels: one **index** — How history sees you · Your path (live) · Challenges · Valley statistics · Valley chronicle · Dynasties, each with its glyph and a one-line hint — and one `SubjectWindow` per subject through the shared shell. `PROGRESS_SUBJECTS` is the single owner of that list, so a subject cannot be listed without a window behind it, and `GoalsPortraitPanel` now supplies only the four bodies plus the portrait computation they share, because the index is one list in one place. **Deliberately unchanged:** the Research and Trade sub-tabs keep their existing inline lists (they were never the measured stack) and the sub-nav still selects the three groups; only the Goals tab became an index. **Verified in a real browser** (`tmp/probe-progress-index.mjs`): the Goals sub-tab renders all six index buttons, *Challenges* opens at 416×681 and *Valley chronicle* at 416×681 inside a 1600×900 viewport — neither full screen — with 0 console errors.

- **Fixed: one Escape press closed two windows — the keyboard claim is ordered now, and only the overlay on top answers Escape** — found by the browser probe on this change's first run, and it is the shape the new nested windows created: a subject window opens *from* the panel that lists it, so **two** overlays hold the keyboard at once, both bound Escape on `window`, and one press closed both. The probe reported it as "the second subject cannot be clicked" because the panel behind the first had gone with it. `keyboardOwnership` now records **claim order** (paint order here is interaction order: an overlay opened later is on top) and exports `isTopKeyboardClaim(owner)`; `useOverlayKeyboard` leaves the key for the overlay above instead of acting on it. The overlay underneath keeps its claim — the game's own keys stay suppressed — and the next Escape closes it, which is what a player expects from a window opened over a panel. The probe's own assertion was the old bug's shape (it required *no* dialogs, which passed only because both closed) and is now the ported contract: the subject window is gone, the panel behind it is still open. `tsc` clean, oxlint 0/0.

- **Investigated and deliberately not "fixed": a worker slot can overlap a building footprint, and that is not a reachability defect** — the per-worker row introduced above is wider than a small building (eight workers on a 40 px farm span 112 px), so in a dense layout **17 of 33 slots** landed inside *some* building's footprint (measured with `tmp/are-worker-slots-reachable.mts`). That looks alarming and is not: `pathfinding.buildPathGrid` blocks **only `BuildingType.Wall`** (`isBlockingWall`, `pathfinding.ts:44`), so a slot on a farm's footprint is walkable and the settler arrives. A slot inside a **wall** footprint would be unreachable, and that exposure is not new — the replaced single-point formula had it too, since its `y = building.y + h × 0.92` also lands in the footprint directly below in a dense column. Recorded rather than papered over with a rule nothing has measured. Separately, the owner's *"they not walking"* report was measured against this tree before touching anything: a fresh colony with the whole map in view moved settlers in **85.0 %** of settler-ticks at a mean **0.686 px/tick** (`npx tsx scripts/probe-move-distance.mts 3 focus`), so the movement path is healthy and the destination change alters *where* a crew stands, not whether it walks.

- **Fixed: a building's crew stands in a row in front of it instead of clumping into one spot — the workplace stand point was half a footprint off and spread by a 7-value hash** — owner, looking at a Hunting Spot crew: *"why are they all standing at side of the village?"*, then *"but why all at the same palce not logic"*. Both halves of that were literally true in one expression, `humanMovement.humanBuildingTarget`'s workplace branch: **(1)** the point was built in the **corner form** — `building.x + building.width / 2` — on a value that already *is* the footprint centre (`buildingGeometry.ts`'s own header records this form as the repo-wide trap, 86 sites at the last count), so a crew stood half a footprint to the right of its own workplace; and **(2)** the only dispersion was `((|entityId × 13 + buildingId × 29| % 7) − 3) × 6`: **seven** possible x positions in a ±18 px band, an **identical y for every worker**, and past seven workers the hash collides so two settlers stand on the exact same pixel — which is what "all at the same place" means, and why it read as illogical rather than as crowding. The slot now comes from the list that owns the crew (`building.occupants`, with the `?? []` its other save-boundary readers use) and the row is centred on the footprint, so the geometry is deterministic and cannot collide. **Measured, not asserted** (`tmp/where-do-workers-stand.mts`, an 8-strong crew on a 40×40 spot): before — **7 distinct positions of 8**, a **36 px** band, row centre **20 px right** of the footprint centre, y at `h × 0.92`; after — **8 of 8 distinct**, a **112 px** row (`(crew − 1) × WORKER_STAND_SPACING_PX`), centre **exactly on** the footprint centre (Δ 0), standing `WORKER_STAND_STANDOFF_PX` (10 px) south of the bottom edge, i.e. in front rather than beside. **One pinned test recalibrated, not weakened:** `tests/medium-N4-campAnchor.test.ts` pins the barracks guard's position after a tick, and that guard's post moved (one worker: `x + 15 + offset, y + 27.6` → `x, y + 25`), so its velocity differs in the fifth decimal; the case's *invariant* half — the settler average moves inside the tick and the anchor follows the live average — is untouched, and the new numbers carry a comment saying they move only with the destination owner. **The same class of bug is deliberately left in place elsewhere:** `homeStandPosition`'s porch arc and the leisure/venue stand points (`humanLeisureBehavior`, `humanTick`) still use the corner form, because the night-hiding predicate (`isNearResidence`) shares that point and the handover already records a regression from fixing one side of that pair alone (49.5 % → 39.8 % hidden).

- **New: the Village panel is an index of six subjects, each opening its own window — the last stacked panel in the game** — the owner's ruling (*"each subject should just have its own window not stacking up"*, *"i dont want any thing stacked"*) applied to `VillageTabPanel`, which was still seven `CollapsibleSection`s scrolling in one column. It is now an **index** — Population, Food this day, Village leadership, Household roster, Armament, Reputation, each a button with its glyph and a one-line hint — and each subject opens in its own window. Two placements are deliberate rather than incidental: **`HousingDiagnostics` moved inside the Population window** (housing is that subject's business; it used to sit between two others in the stack, and its own disclosure inside the window is the progressive disclosure the plan allows *inside* a subject), and **the reputation explainer was promoted to its own subject** so that nothing at all is left stacked in the tab. `FocusPanel` stays inline — it is the tab's "what to do next" action strip with its `Go →` buttons, not a data subject — and that is the one thing here still rendered in the panel rather than a window. **New shared `components/SubjectWindow.tsx`**: the wrapper is extracted rather than copied because `SelectedBuildingPanel` had grown an identical one, and a second copy is exactly the mechanical clone this repo's `jscpd` gate fails on; it owns the shell, the keyboard claim (`useOverlayKeyboard`, so `v`/`f`/`Esc` cannot act on the map behind a modal opened from a panel) and the rule that a closed window mounts nothing, while `GameWindow` keeps the focus half. **Verified in a real browser** (`tmp/probe-village-index.mjs`, reusing the repo's CDP harness): the Village window carries all six index buttons and no stacked section headers, and clicking one opens **that subject's own window** — Food this day 416×110, Household roster 416×375, both inside a 1600×900 viewport with real margins, neither full screen — with Escape closing each and **0 console errors**. `tsc` clean on both projects, oxlint 0/0, and the full gate `npm run test:standard` green at **245 files / 1493 passed / 2 skipped / 0 failed**.

- **New: every overview subject is its own window with its own icon in the header — the six-panel full-screen Valley overview is gone** — owner: *"the 6 panel stacked now that opens full screen should be each subject a own icon the header and open a window for that subject not full screen"*, then *"just a icon not a name with it in the ehader"*, then *"the header is now quite large 3rows"*. `CitizenOverviewScreen` was the last full-screen takeover: a `fixed inset-0` dialog with its own header, a six-chip nav strip, six status cards and the panel below them, all covering the map. It now renders into **`GameWindow`** (centred, 928 px wide, body capped at 70 vh) and shows **one subject**, with the nav strip **deleted** — the way to another subject is its own icon in the header, not a chip inside a panel. **The header gained five doors** (🏕️ Frontier, 🌿 Nature, 🔬 Progress, 📜 Log, ❓ More); the sixth, **Village**, is the 👥 population chip that already opened that subject, so all six have a door without the bar carrying two glyphs for one thing. Each is **icon only** per the owner's second report, with the name in the `title` and the accessible name, and each is wired through the existing route owner (`sidebarTabForOverviewNav`) rather than a second list, so a subject cannot be reachable from `v`/`f`/`n`/`p`/`l`/`m` and missing from the header. **One owner for the subject's identity:** new `OVERVIEW_SUBJECTS` in `hooks/useGameShe…4050 tokens truncated… centre — it is the anchor the sprite is drawn from so the art rises off the footprint base, a convention both `buildPreview.ts:23` and `grid.ts:331` record. The map-ring code was the one caller that ignored it, subtracting `w/2, h/2` as if it were a centre. The ring is now built from the base: horizontally centred on `sx`, extending **upward** from `sy`. This was the "selecting a settler rings their home (sky-blue) and workplace (amber)" feature from the previous session's handover, which had never been looked at in a browser.

- **Fixed: "Civilization Builder" / "Species role" is gone from the citizen card — the block is deleted, not renamed again** — reported from play twice (*"why is she a civliazation builder then"*, then *"why stil civliazian builder"*). The first pass relabelled it: `Role` → `Species role`, moved under a `Food chain · humans` heading. That was a wording fix for a surface problem, so the second report was inevitable. The owner gave the decisive reason when confirming the deletion: *"work is already defined lower in the civ viewer and civilationd builder is nothign"* — the line was **redundant and empty at the same time**. Redundant, because this settler's work is already shown further down the same card as `💼 occupation` plus the job and skill lines. Empty, because `ecology.role` is the **species'** trophic role, a constant (`human: { role: 'Civilization Builder' }`), printed on an **individual settler**, so it read as that person's job while saying nothing about them — every citizen, a newborn included, was a Civilization Builder. The whole block (`Species role` / `Eats` / `Hunted`, and the `foodChainInfo` table that existed only to feed it) is now **removed**. `tsc` clean, oxlint 0 warnings, and a repo-wide search confirms the string survives only in the comment recording its removal.

- **Fixed: the family-tree button existed only for settlers who already had relatives, so for most of a young colony it was not there at all** — reported from play as *"it doesnt work when i cick on famliy three"*. The inspector rendered its `Family tree ↗` door behind `tree.parents.length + tree.siblings.length + tree.children.length > 0 || tree.partner != null` (`SelectedEntityPanel.tsx:569`), so a settler with no recorded parent, sibling, child or partner — which is most of a freshly-founded village — showed **no control**, and the feature read as broken rather than empty. Worse, `FamilyTreeWindow` already had an explicit empty state (*"No living relatives recorded"*) that the condition made **unreachable**. The door is now always rendered and labels the case on the right (`no relatives recorded`), so the window says it instead of the button silently vanishing. **Verified in a real browser** through the canonical bot, which now drives the whole chain: roster → `Locate <name> on the map` → inspector → the tree. Result: `opened: "Family tree of Jere" close="Close Family tree of Jere"`, `closed / gone: {"ok":true} / true`, 0 console errors. Two tooling fixes were needed to get there and are worth recording: every earlier selector attempt *guessed* at the DOM and failed, while the working one was read from the source (`PopulationPanel.tsx:57`); and matching the opener by its visible text hit the *collapsible section header* `🌳Family tree▾` instead of the button, so it now matches the button's `title`.

- **Fixed: the "Family tree" was not a family tree — it was an alphabetical surname list, and it was open by default** — reported from play as *"family three is not a family thee"*, and the screenshot confirms it: the Village tab rendered a `defaultOpen` `CollapsibleSection` titled **Family tree** whose contents were families as flat groups — `Musson` with 2 adults, `Mace` with 2 adults, `Wing`, `Andersen`, `Beeler`… one row per surname. It was both **mislabelled** (a list of surnames is not a tree) and the worst instance of the stacking the owner rejected in the same breath (*"i dont want any thing stacked"*), because being open by default it dominated the tab. It is **deleted**, with the reason recorded where it stood so nobody re-adds a list under that name. The real tree (`FamilyTreeWindow`, opened from a selected settler) now **draws** one: parents across the top, the settler with their `⚭` spouse as the anchor row, siblings hanging off the same parents, children below each on its own stem with a connector — so descent is visible rather than inferred from section headings. That is the difference between the earlier "grouped by generation" pass and this one: grouping is still a list of groups, and a tree needs the line.

- **New: `GameWindow`, the one window shell every subject renders into, and the work & venue hours editors move into their own window** — owner ruling: *"each subject should just have its own window not stacking up"*. `components/GameWindow.tsx` is the primitive — title bar, one close control, one scrollable body — and owns **no** subject logic, so adding a window is a small change rather than a new layout. `FamilyTreeWindow` was refactored onto it (it had hand-rolled its own chrome, so the shell did not exist yet), and the three schedule editors that were buried inside `CitizenOverviewScreen` now live in `components/WorkHoursWindow.tsx`, opened from the Village section by an **Edit hours ↗** button. The editors themselves are unchanged owner-owned panels, so the Apply button behaves exactly as before; routing them into the shell is the whole change. **Deliberately not draggable yet**, and stated in the component: the plan lists draggable/resizable as part of the full shell, there is no drag or resize helper anywhere in this repository, and that is new interaction work rather than a refactor — every window is anchored top-right until it lands.

- **Changed: the work and venue schedules have no length restriction — the owner sets how long the colony works and how long the Tavern and Hotel stay open, and a long window is staffed rather than refused** — reported from play as *"i cannot change work times"* and *"i choose how long the tavern should be open"*. The panel was not broken: a 04:00–23:00 (19 h) Tavern was being **refused** by `MAX_VENUE_SERVICE_HOURS = 18`, and the ordinary work window carried a 2–16 h band. Measured on the owner's own screenshot, the status line read *"Blocked: Venue service cannot exceed 18 hours"* with the Apply button correctly disabled — a bound, not a bug. `MAX_VENUE_SERVICE_HOURS` and `MIN_VENUE_SERVICE_HOURS` are deleted, and so are `MIN_STANDARD_WORK_HOURS` (2) and `MAX_STANDARD_WORK_HOURS` (16); the only width limit left is the long-standing **no-wrapping-past-midnight** rule, so 1 hour is the narrowest window and 23 hours (00:00–23:00) the widest. Verified in a real browser, not by reading: the ordinary work panel accepts **00:00–23:00 (23 h)**, enables Apply, commits it, and the current line reads `00:00–23:00 (23h)`; the Tavern accepts **04:00–23:00** and commits it. **The staffing rule is unchanged and is the point of removing the cap** (owner: *"if its goes over 8 hrrs a extra person should go work at the place"*, clarified *"well 9 hrs also fin"*): `getVenueAutoStaffingTarget` keeps `ceil(hours / 9)` bounded by the building's own crew cap, so 1–9 h is one settler, 10–18 h two and 19 h+ three. A venue open all day is covered by more staff, never refused.

- **Fixed: the normal work day is 9 hours, not 8 — a colony working its own standard day was charged an hour of overtime every single day** — `scheduleFatigue.NEUTRAL_WORK_HOURS` was **8** while `workSchedule.STANDARD_PRODUCTION_WORK_HOURS` was **9**, so the game's own two halves disagreed about what a day is: a settler doing a standard 9-hour shift accrued `FATIGUE_PER_EXCESS_HOUR` (10) of fatigue for it and recovered nothing. `getScheduleTargetHours` caps its target at that constant, which is why the whole system shifted at once when it was corrected. The owner's rule is explicit (*"normal work day is 9 hrs"*), and the correction is self-evidencing: with `NEUTRAL_WORK_HOURS = 9` the existing case *"emits one settlement summary for multiple meaningful work-fatigue increases"* — two settlers on a 12-hour shift — now produces **36** (`30 excess − 4 base`), which is exactly the value the test already asserted and which the 8-hour constant was silently defeating. Tests updated with the arithmetic recorded: a neutral nine-hour day recovers `30 − 4 = 26`, one hour of overtime lands on `0 + 10 − 4 = 6`, and a zero-hour day recovers `80 − (4 + 9×3) = 49`.

- **Fixed: production is paid for by settlers who actually turn up — output scaled with the *configured* work window while a settler asleep in bed counted as working** — reported from play as *"is work hours related to production at this moment and i mean the person shoud eb really at the work palce"*, and the report was right on both halves. **(1)** `dailyBuildingEconomy` and `workshopEconomy` both derived their multiplier from `getWorkScheduleHours(getWorkSchedule(state))` — the *configured window*, not work done — so setting a 23-hour day multiplied every building's output by **2.56×** without anyone being at work. **(2)** The only presence test anywhere in the production path was `staffed = workers > 0`, and `workers` came from `buildingWorkerStats`, keyed on `worker.homeBuildingId` — an **assignment**. Nothing read an entity's position, so a farm produced its full `12 + workers × 5` while its worker slept at home. Attendance is now measured and shared: `resolveDailyScheduleFatigue` snapshots the hours each settler actually worked into `scheduleLastWorkedHours` **before** zeroing the tick accumulator (it runs at `tickLayerDaily:42`, ahead of the economy at `:81`, so without the snapshot the only record of attendance was destroyed before production could read it), and one exported rule — `getWorkplacePresenceShare(workedHours, assigned, scheduleHours, hasAttendance)` — is applied by real production **and** by the workshop estimate, so a preview cannot drift from output. A crew that works its whole window scores **1** and keeps exactly the output the window alone used to give; a crew that never turns up produces **0**; an unmeasured world (a fresh load, before the first day boundary) reports 1 rather than 0, because "not yet measured" must not read as "nobody ever works".

- **Changed: a settler leaves early enough to be AT work when the shift starts, instead of starting to walk then** — owner: *"they should be AT work when working tim start not begining with walking"*. The allowance was a fixed `WORK_COMMUTE_LEAD_HOURS = 1` for everyone, which cannot be met by a long leg, and `COMMUTE_SNAP_DISTANCE` only teleports commutes under 200 units — so anyone further out simply arrived late. `simulation/humanMovement.commuteLeadHoursFor(distance, walkSpeed)` now derives each settler's own lead from the movement owner's numbers (base `speed`, `distRush`, `PATH_STEER_SPEED_RATIO`), so it cannot drift from how the walk behaves, and it is clamped to **1–6 hours**: the floor makes a short commute bit-identical to before, and the ceiling stops a settler being scheduled to leave the night before. **It is an estimate with a floor and a ceiling, not an arrival guarantee** — past `MAX_COMMUTE_LEAD_HOURS` a very long leg cannot be walked in the time available, and the existing shift-start snap is what still puts that settler at their post. Both facts are recorded in the function's doc because the first version of this conflated them.

- **Fixed: people get into and out of prison visibly — an imprisonment is its own event type with its own Chronicle filter** — reported from play as *"i cant seee if people get in prison its not happneing or its not logged and not shown"*. `arrestForScandal` logged `'event'`, so imprisonments landed in the generic Events bucket (1 531 of the owner's 2 000 Chronicle entries) with nothing to group them. There is now a real `'prison'` type on `GameEventLog`, a **Imprisonments (jailed for scandal)** filter, a ⛓️ icon and colour, and — the part that made it invisible even when logged — a `Jails` count in the daily report, which previously showed neither scandals-adjacent number. **The tempting one-line fix (`'event'` → `'scandal'`) was deliberately not taken:** `rumourLedger.SOURCE_KINDS` reads `type === 'scandal'`, so it would have pulled imprisonments into the rumour ledger and inflated the scandal count. The compiler found two more sites by itself — `EventLogPanel`'s `Record<GameEventLog['type'], string>` maps for icons and colours errored immediately, naming the missing member. **A stale test was the reason this class of defect could hide:** `tests/eventLogPanel.filters.test.ts` hand-typed its list of event types and had already fallen behind (`conception` and `divorce` were absent), so the test guarding "every event type has a filter" could not have caught a missing one. It is now keyed as a `Record<GameEventLog['type'], true>`, which turns a new event type into a **compile error** there rather than a silent gap.

- **Fixed: the dev server no longer full-reloads the page from Rust build output, so the game can actually be opened and driven in a browser** — `vite.config.ts` watched everything under the project root, including `src-tauri/target/doc/**`, which `cargo doc` fills with **thousands** of generated HTML files; Vite issued a full-page reload per file, so the page never settled. This is why the first browser run of the session could not reach the game at all. `server.watch.ignored` now excludes `**/src-tauri/target/**`. Nothing under `target/` is ever imported by the app.

- **New: a separate testing bot that raises the whole building catalogue — and it proves a settler is physically at the church, not merely assigned to it** — owner: *"give the bot just options to build all things so cheating but fo rtesting"* and *"keep virtual-player.ts apart thats for in game and use own for testing"*. `scripts/test-bot-build-all.mts` drives the real command boundary and **closes a recorded coverage gap** (`BUG_REPORTS/2026-09-29-automated-runs-never-build-a-church.md`): no automated run in this repository had ever reached `churchStrength > 0`. Result: **21 of 34 buildable types raised, the world still simulates, and the church is live at strength 1.** Two traps were found by running it, both recorded in the script: **(1)** `buildDebug` places a *construction site*, and `getChurchStrength` is gated on `b.completed` — so the first run reported "church built: true, churchStrength: 0"; **(2)** `countWorkersAtBuilding` counts `homeBuildingId`, i.e. an **assignment, not an arrival** (the same assignment-vs-attendance distinction as the production fix above), so the bot now ticks until the keeper is **physically at the church** before it claims success — owner: *"no it need people workin there"*. Two opt-in primitives support it and are unreachable from any shipping path: a `buildDebug` worker command and `startBuilding(..., free)`, which skip **research and cost only** — terrain, overlap and one-per-village placement are still enforced by their owner, because two buildings in one footprint would corrupt the spatial indices rather than merely cheat. `scripts/autoplay-browser-probe.mjs` also gains a reusable `CAPABILITIES` registry, so the UI-driving bot gains named handles onto the game's screens instead of each test re-deriving selectors.

- **Investigated and deliberately reverted: the in-game bot does not build a Church, and the reason is its own pinned ordering** — an attempt to extend the shipping auto-play ladder (owner: *"do extend its building options so let it build a church and other things"*) failed **twice**, at the civic step (**36 of 68** cases in `tests/virtualPlayer.test.ts`) and at the end of the ladder (**15 of 68**), and pre-placing a church in the shared fixture made it *worse* (**18**) because the Church is itself a manual-staff workplace. The cause is not a bug: those 68 cases pin the exact decision sequence and treat `null` ("the colony needs nothing") as a reachable healthy state, and any step that fires in a small, well-stocked fixture contradicts 15 terminal expectations. Extending the in-game repertoire is therefore a redesign of the bot's identity — **does a healthy colony keep building?** — and that is an owner decision, not an edit. The ladder is left exactly as it was and `virtualPlayer.test.ts` is green at 68/68; the church coverage gap is closed by the separate testing bot above instead.

**Verification for this entry:** `npm run test:all` green at **245 files / 1493 passed, 2 skipped, 0 failed**, with **0 lint warnings and 0 errors** over 350 files, and `tsc` clean on both the app and test projects. The two schedule panels and the new window were driven in a real browser (the repo has no DOM test tier): ordinary work accepted and committed `00:00–23:00`, the Tavern accepted `04:00–23:00`, the Hotel `06:00–21:00`, the work-hours window opens and closes from its button, and the console was quiet throughout (`0 console errors`). The canonical browser bot still passes on the live game after the UI change (9 acts, farm before research, status line visible). **Not verified, stated plainly:** the walk-speed and `TICKS_PER_HOUR` rebase discussed in this session was **not** implemented — measured, the map is one settlement site (~102 m across at 11.76 px/m), a crossing currently costs **23 ticks / 7.7 in-game hours**, and the owner's chosen target (one day to cross at `TICKS_PER_HOUR = 5`) requires walk speed ≈ **14 px/tick with `distRush` deleted**, which rebases every duration in the game and is left as its own reviewed change. Footpaths, the night-hiding residual (~38 % still drawn), and the browser pass over the family-tree window and settler map rings also remain open.

## <u>[0.6.5]</u> — 2026-09-24

Warning: truncated output (original token count: 17383)
Total output lines: 60

- **Fixed: the People screen reports the year's affairs instead of an instant that averages zero — 93 affairs a year were reading as "0"** — reported from play as *"in game there are zero affairs with 400 citizins"*. The engine gate says otherwise: `npm run test:full-year` (seed 12345, 360 days, ~70 settlers) establishes **93** affairs, catches **62** in the act and jails **9** for it, with **12** gossip exposures. What was wrong is the number the player reads. The Life card's `affairs` slot counted settlers holding `affairPartnerId` **at that instant**, and an affair is deliberately short-lived: measured on the same gate, the instantaneous count averages **0.2 per day** and is non-zero on only **35 of 360** days of a year with 93 establishments — so the card read zero on ~90 % of days, including every day the owner happened to look, and the feature looked absent while working. The card now reads `${married} married · ${N} sweethearts · ${N} affairs this year · ${N} jailed`, where the year count comes from the event log the Chronicle already reads, filtered to the current colony year. The establishment phrase is now **one exported constant on its owner** (`AFFAIR_ESTABLISHED_LOG_PHRASE`, `humanRelationships.ts`) used by both the writer and this reader — a second copy of the string would have made the count silently read 0 forever if the two ever drifted. **A correction to my own earlier report, recorded because it reversed the conclusion:** I first measured this with a hand-built 400-citizen probe that pushed settlers straight into `world.entities`, bypassing the registration the immigration path performs. That fixture reported "0 live affairs, 0 exposures, every pair cleared as NOT MUTUAL" and I reported the drama chain as still dead — none of it was the game. The same measurement on a world built only by `prepareColonyWorld` + `gameTick` shows 38 establishments, 72 exposures, 33 catches in a year, and **zero** non-mutual clears. The engine gate is the authority, not an improvised probe. Verification: `tests/citizenOverview.affairsThisYear.test.ts` (2) pins the two ways the count can lie — another year's affairs, and a scandal line that is not an establishment (a rumour or a catch) — beside the existing youth-love case; `tsc` app+test clean, `npm run lint` 0 warnings / 0 errors, full standard suite green (243 files / 1,479 passed, 2 skipped).

- **Fixed: an affair can be established again — exposure fired at 45 % while establishment needs 100, and a rumour *reset* the progress it interrupted, so in a village with a church no affair ever completed and the entire drama chain downstream of establishment was dead** — reported from play as *"things are not balanced and some are totally missing like affairs"*, and the owner's own save is the proof rather than a model of it: New Frontier (v0.6.5.0, Y0 D198–D279) logged **145 "Whispers spread" and 0 "began a secret affair"**, and with it **0 "was caught with"**, **0 "imprisoned for scandal"** and **0 feuds**. **The cause is an ordering inversion, not a tuning value.** `tryDailyAffairEncounter` establishes a pair only when *both* partners reach `AFFAIR_PROGRESS_MAX` (100) — the bump is 16–27 per tryst at a 0.07/day roll — and `tryDailyAffairGossip` exposed a pair once both passed **45** (church) or **85** (no church). Because `exposeAffair` calls `clearAffairPair`, which sets *both* partners' `affairProgress` back to **0**, a rumour did not merely embarrass a pair mid-climb: it undid the climb. Exposure almost always won, and every gate below it keys off `hasAffairPartner` — which only establishment sets. So `tryExposeCaughtAffairForPair` (both call sites), `arrestForScandal`, the "imprisoned for scandal" line, `tryDivorceOnCaughtCheater(…, caughtInAct = true)` and the **only `startFeud` caller in the game** were all unreachable, and had been since the 2026-09 rebalance that halved the tryst chance (0.14 → 0.07, 0.20 → 0.10). **The fix restores the rule the code already claimed to follow.** `gameConstants.ts` says *"only establishment can produce a scandal"* and `tests/affair.cadence.test.ts` says *"exposure requires an established affair"* — both were false. `tryDailyAffairGossip` now requires `hasAffairPartner` before it rolls at all, and `findAffairLover` resolves only an established mutual lover (its 45-progress scan is deleted with the floors it served). The church branch keeps its own roll and salt (`602`, 0.12/0.22; no-church `601`, 0.06), so seeding a run does not move which days already gossiped; the church still suppresses affairs through `AFFAIR_CHURCH_FLOOR_FACTOR`, which scales the daily tryst chance — what it no longer does is make the drama impossible. **Measured by A/B on the real engine** — the same seeded colony, the same 360 days of shipped `gameTick`, with a completed staffed church added as the only difference between the two columns, and the whole run repeated against the pre-fix source:

| | before, no church | before, **church** | after, no church | after, **church** |
|---|---|---|---|---|
| population | 103 | 144 | 130 | 104 |
| `affairsEstablished` | 50 | **17** | 130 | **81** |
| `"Whispers spread"` | 291 | **414** | 10 | **21** |
| `"was caught with"` | 38 | 8 | 105 | 49 |
| `"imprisoned for scandal"` | 29 | 6 | 65 | 35 |
| `"A feud is brewing"` | 36 | 8 | 97 | 44 |
| forced-divorce lines | 71 | 16 | 190 | 82 |
| **rumours per establishment** | 5.82 | **24.35** | 0.08 | **0.26** |

**Why this run is housed and the first one was not.** The first A/B used the shipped `prepareColonyWorld`, which puts 8 houses under 21–70 people, so most settlers were homeless — and a homeless settler passes the encounter's gates *for the wrong reason*, because `isAtMaritalHome` is false when you have no home. **Housing is the variable that decides this bug**, so the numbers above place **60 completed houses** first: the same seed, the same 360 days, measured on `gameTick` with the whole drama chain counted. The church column is the owner's configuration and the difference is 24.35 → **0.26** rumours per establishment, with establishments **17 → 81**, caught **8 → 49**, imprisoned **6 → 35** and feuds **8 → 44**.

**Three measurement errors in my own probes on the way here, all recorded because each produced a false reading:** (1) the first harvested only `type === 'scandal'`, while `"X was imprisoned for scandal"` is logged as `'event'` (`arrestForScandal`); (2) its "staff the church" step took the first adult founder, who is exactly the starter **Prison Guard** `prepareColonyWorld` assigns, so the church arm had no guard and `arrestForScandal` could never fire; (3) it was under-housed, which is the whole regime. And the conclusion the owner's own question forced out: **the church never blocked imprisonment — nothing was ever caught, because nothing ever established.**

**The second half, and the one that actually reaches a housed village — the encounter was evaluated at midnight for the whole settlement at once.** With the gossip gate fixed the owner would still have seen nothing, and asking *"why not just run it more often"* is what surfaced it. `tryDailyAffairEncounter` is the **only** writer of `affairPartnerId` (`tests/affair.cadence.test.ts`: *"the daily owner is the sole establisher"*), and it ran on the global `isNewCalendarDayTick` gate — `getTickOfDay(tick) === 0`, i.e. **00:00 for everyone**. At midnight it cannot pass its own gates: `canPursueSecretAffair` returns false on `isSpouseNearby` (22 px, `humanRelationships.ts`), which is true for a housed couple asleep in the same room, and `isAtMaritalHome` is true besides. So in a well-housed village the one daily sample was taken at the one hour it was guaranteed to fail — which is exactly the owner's objection, *"all affairs at 00:00 is not logical"* / *"people sleep between 23:00 and 06:00"*. **The fix: stagger it.** Each settler's encounter is now evaluated at their own hour across the **waking day** (`affairEncounterHourOfDay(entityId)`, 06:00–19:00 derived from the owner's existing `NIGHT_END`/`NIGHT_START`), once per settler per day. **It costs nothing in probability, which is why staggering is the whole fix:** `personDayRoll` (`humanSchedule.ts`) hashes `(entity, colony day, salt)` and **not** the tick-of-day, so a settler evaluated once a day at their own hour gets *exactly the same single roll at exactly the same chance* — only the hour the conditions are sampled at changes. No latch, no new save field, and `decisionRegistry` already declares this cadence as **"staggered/daily"**: the implementation was the part that was not staggered. (The alternative the owner offered — have cheaters skip sleep and sneak out at night — would work too, but it means changing the sleep/idle schedule, a far larger surface than a call site.)

The church column is the owner's situation, and it is the inversion in one line: before, a housed church village produced **24.35 rumours for every affair that managed to complete**; after, **0.26**. **Verification:** the A/B above is the substantive evidence — it is the shipped `gameTick`, and the "before" arm is produced by restoring `humanRelationships.ts` from HEAD, so the difference is the change and nothing else. `tsc` app+test projects clean; `npm run lint` **0 warnings / 0 errors**; **full standard suite 243 files / 1479 passed, 2 skipped, 0 failed**; `tests/fullYear.integration.test.ts` green (360 days / 25,920 ticks, no invariant violations). **Not verified, and deliberately not faked:** there is no automated regression test for this. Two attempts were made and both were deleted rather than shipped — a `tryDailyAffairGossip` fixture test (it hand-set `affairProgress = 95`, i.e. exactly the manufactured precondition this entry criticises) and a bot-played integration test (it hand-placed the world and took **214 s** for one assertion, far past the standard tier, and it failed because the bot never builds a church). **Also removed, at the owner's instruction:** `tests/affairCaught.reachability.test.ts`, whose header claimed it was *"the reachability regression guard"* for this exact chain while its fixtures **hand-set `affairPartnerId` and `affairProgress = 60`** — it assumed the establishment that was unreachable, so it stayed green for as long as no affair could establish. It was **untracked** (`tests/**` is gitignored), so a verbatim copy is preserved at `tmp/deleted-tests/affairCaught.reachability.test.ts` for recovery. **A Church was briefly added to the virtual player's civic build ladder and reverted:** because step 6 runs before roads, militia, diplomacy and refugee screening, a church the colony can afford (45 wood / 35 stone / 20 gold) shadowed every later decision and broke **36 of the 68** cases in `tests/virtualPlayer.test.ts`. The coverage gap it was meant to close is real and stays recorded instead — see below. **The blindness that let this ship is recorded separately** (`BUG_REPORTS/2026-09-29-automated-runs-never-build-a-church.md`): the only year-long gate, `scripts/run-full-year.mts`, never builds anything — **18 buildings at day 30 and still 18 at day 360**, because `prepareColonyWorld` places a fixed completed skeleton (8 Houses + Tavern + Prison + 8 storage) and the harness never issues a construction command. It therefore runs at `churchStrength` **0** forever, and the in-repo bot never builds one either (`virtualPlayer.ts`: *"(Church, Prison, Barracks, School, Town Hall) — those stay the player's call"*; `CIVIC_BUILD_ORDER` is TownHall + Blacksmith). A church is precisely what selects the branch that killed establishment, so no automated run in this repository could have seen it.

- **Fixed: the Watchtower never draws rotated, and is no longer offered a rotation — a 90° turn laid the tower on its side** — reported from play as *"the watchtower cannot be rotated"*, and the accurate version is that it *was* rotated, wrongly. `BuildingRotation` is `0 | 90` and a 90° turn is applied by **rotating the sprite** (`spriteDrawing.drawSpriteFrame` → `ctx.rotate(Math.PI / 2)`), which is the correct meaning for a flat strip — the run axis, horizontal versus vertical — and the wrong one for a building drawn with height: a Watchtower at 90 was drawn tipped into the ground. One type was doing two unrelated jobs. Three changes, one rule. **(1)** `Watchtower` leaves `ROTATABLE`, so the rotate key does nothing for it. **(2)** A new owner function, `buildingRotation.effectiveBuildingRotation(type, rotation)`, returns the stored rotation only for types the player may rotate and **0 otherwise** — which is why this is not just a menu change: selecting a build type resets `buildRotation` to 0 (`App.tsx`), so the only remaining source of a rotated tower is an **older save**, and that save must not render one into the ground either. **(3)** Both draw sites (the completed pass and the construction pass) now read that one function, so they cannot disagree, and the `flipX` argument that used to mirror the already-sideways tower is **deleted** with the rotation it compensated for. `Bridge` is still in the rotatable set and is not a strip type either, so it has the same defect; left untouched because it was not part of this request. **A pre-existing test asserted the opposite** — `tests/watchtowerDetection.test.ts` had *"Watchtower is rotatable with the R key"* expecting `true` — so that case was **rewritten, not deleted**, to pin the reversed ruling with the reason, rather than leaving two definitions of the same rule. Verification: `tests/watchtowerDetection.test.ts` (4) passes, and the rotation-adjacent files `visualsAudit.renderWiring` / `buildingFootprint.convention` / `footprintBounds.owner` pass (35 across the four). `tsc` app+test projects clean, `npm run lint` 0 warnings / 0 errors, full standard suite green (243 files / 1,486 passed, 2 skipped).

- **Fixed: a wall run is a straight wall again — the diagonal isometric face was being tiled along an axis it cannot fill** — reported from play as *"you dont build walls like this"*, with a wall rendering as a sawtooth of offset slabs. The cause is projection, and it is provable rather than a matter of taste: the world→screen transform is a plain scale+translate with **no isometric skew** (`viewState.worldToScreen`: `screenX = (x − cam.x) × zoom + cw/2`, same for y), so a horizontal run is a horizontal screen line; `wall_isometric.png` is a **45° face**; and `drawProceduralWall` drew that one asset **once per piece** at rotation 0 for every piece in the run (`drawIsometricDefenseAsset`, which also forced `imageSmoothingEnabled = false` and a square `max(w,h) × 1.18` box with no footprint anchor). Every piece therefore drew the same diagonal band at the same rotation, offset by exactly the strip pitch — a periodic sawtooth by construction, not by tuning. Walls now draw through the palisade path that was already written as the asset's fallback, and which was always axis-correct: `beginRotatedStripFrame` rotates the **frame**, not the art, and its width is `max(w,h)` = 60 = the strip pitch, so consecutive pieces abut exactly and the posts rise off the footprint (height preserved — a flat top-down wall would be indistinguishable from `road.png`). **No corner pieces are involved:** a corner is an H run and a V run overlapping, and the wall tool never had a corner type — `drawProceduralWallCorner` / `drawProceduralWallJunction` are exported but have **no caller** (left untouched as pre-existing dead code and reported here). The two isometric PNGs stay as the build-menu icons in `BUILDING_CONFIGS`; only the map drawing changed. Verification: `tsc` app+test projects clean, `npm run lint` 0 warnings / 0 errors, full standard suite green (243 files / 1,485 passed, 2 skipped). **Not verified by me:** the rendered pixels — the test runner has no canvas, so this is a geometry proof plus a green suite, and the visual result needs a human look.

- **New: sweethearts are finally visible — youth love gets a panel line and a People-screen counter, and an affair is no longer invisible while it is still building** — reported from play as *"i played now one year there are zero affairs and zero youth love — is youth love registered?"*. It is registered, and that was the problem: `advanceYouthLove` (`simulation/humanRelationships.ts`, daily from `tickLayerDaily`) writes `youthLovePartnerId` / `youthLoveProgress`, carries them through the save, `simDelta`'s catalog keys and the invariant collector, and logs *"X and Y became sweethearts"* — but **no `.tsx` file in the tree referenced `youthLove` at all**. No panel line, no counter, no map badge: the only in-game trace was one generic 🌝 log entry, while affairs get a notification banner. So the People screen's `0 sweethearts` was not a reading, it was the absence of one. **Now:** `computeCitizenOverview` gains a `youthLove` count (one half only, the `id < partnerId` convention `affairs` and `activeYouthLovePairs` use), the Life card reads `N married · N sweethearts · N affairs · N jailed`, and clicking a youth shows `💗 Sweethearts with <name> (N%)`. **And the same invisibility had a second case, reported as *"what about affair"*:** `affairProgress` accumulates over several trysts (16–27 each) *before* `affairPartnerId` is set at 100, and the panel only read the established id — so a settler at 90 % of an affair displayed nothing. It now reads `💋 Secret affair brewing (N%)` until the pair is established, then the existing named line takes over. **Why the counts read zero is a separate question this does not answer:** the People screen counts only affairs that are established *at this instant*, and exposure is the mechanic's whole point (divorce, arrest, a 21-day scandal cooldown), so `0 affairs` is a normal snapshot on a save where affairs have happened — the permanent record is the Log/Chro…8383 tokens truncated…d rather than left false:** `AGENTS.md` §4 and `OWNERSHIP_OVERVIEW.md` no longer name a `USE_PIXI_GROUND` that does not exist and drop the `Pixi terrain paint` owner row — the same "documented decision with no code behind it" defect the audit raised twice — and the roadmap's Theme 1 rule 3 is closed as enforced by the tree. Historical records were **deliberately not rewritten**: `CHANGELOG.md`'s own older entries, the three `BUG_REPORTS/2026-09-17-pixi-*` files and the dated audits under `docs/private/` keep their text, because a release note that gets edited whenever the code moves stops being a record of what shipped. Gates after the removal: `npm run test:all` **240 files / 1475 passed, 2 skipped, 0 failed** (three fewer cases than the 1478 before it, all of them guards on the deleted module), `tsc` clean on both projects, `npm run lint` 0 warnings / 0 errors, `npm run build` exit 0.

- **New: the ground detail is band-limited to the frequencies the eye actually reads roughness in — stone has bedding, snow has drifts, and the sub-pixel grain that carried neither is trimmed** — the material detail in the ground bake was a stack of `valueNoise` octaves chosen by eye, and **every one of stone's and dirt's octaves sat below the band the visual system reads surface roughness in**. Padilla, *Mathematical models for perceived roughness of three-dimensional surface textures* (PhD thesis, Heriot-Watt 2008; *Perceived roughness of 1/f^β noise surfaces*, Vision Research 48), fits a band-pass over the psychophysics of 1/f^β noise surfaces and finds perceived roughness is carried by a **narrow band**: the optimised box filter lands on **1.53–4.58 cycles per degree** (§7.3.1), and detail outside it barely moves perceived roughness. On the display calibrated for those experiments (0.255 mm pixel pitch at 87.7 cm, i.e. 60 px per degree) the band is **≈13–39 px per cycle**. Measured against the old mix, that made a concrete, visible defect: stone's fracture octaves sat at **0.6–4.5 px** periods and dirt's at **0.8–2.9 px**, so a 1:1 crop of a rocky hillside was a **uniform grey speckle with no bedding in it at all** and a snowfield was flat white — the only two materials with anything inside the band were grass (a 21 px clump) and sand (a 33 px dune). The bake now names the band (`ROUGHNESS_BAND_PX`) and the octave each material carries inside it (`ROUGHNESS_OCTAVE_PX`) — stone a bedding ledge plus rubble, dirt a patch, snow a wind-worked drift, grass a tussock, sand a wind ripple — and authors those octaves through `bandDetail(wx, wy, seed, periodPx, pxStep)`, whose period is fixed in **canvas** px so a coarse chunk bake re-samples the same structure instead of pushing it out of the band (a world-fixed octave halves its period when the world step doubles; this one does not). The sub-pixel octaves are **trimmed rather than deleted**, because they still carry material identity at close zoom: dirt's grain 26 → 18 and its 0.8 px term 10 → 5, stone's grain 20 → 8, grass's 10 → 5, sand's ripple 7 → 5, snow's sparkle 16 → 12. **Measured** (1600×1200, seed 12345, spring, whole-map 1:1, luma band-passed to 13–39 px per cycle — the bake's own perceived roughness): **rock 5.45 → 6.01** and hills 4.34 → 4.61 on highland, **rock 4.93 → 5.50** on continental, while grass barely moved (4.06 → 4.09 and 3.25 → 3.29) — the rough materials gained inside the band and the smooth ones did not. Whole-map bake cost **1.28 → 1.44 s** / **1.35 → 1.49 s** for one extra noise octave per land pixel, so a 256 px chunk on the shipping chunked path goes ~27 ms → ~30 ms. One case in `tests/groundLook.bands.test.ts` pins both halves of the rule: every material owns at least one octave inside the band, and `bandDetail` returns the same value when the world step doubles.

- **New: the rain shadow — a mountain range finally has a wet side and a dry side** — moisture was a noise field plus a **symmetric** altitude penalty, so both flanks of a range dried by the same amount: a range had no windward side, no leeward side, and dry ground could only come from the noise itself (which is also why a map's arid ground tended to sit on its coast rather than behind its hills). `terrain/rainShadow.ts` adds the **directional** half of the climate: for every cell it marches **upwind** — a west-south-westerly heading, deliberately not axis-aligned, so a shadow does not read as vertical banding — and records the tallest ground standing between it and the wind, capped so a mountain counts as a wall rather than as an infinite one, and decaying over 48 cells so a leeward plain recovers as it runs on. The result is a 0–1 dryness the moisture pass subtracts before the biome cuts are taken, which is the right order for a reason worth stating: those cuts are **quantiles of the finished field**, so a map keeps its wet/dry *proportions* while their *placement* becomes topographic — the same valley is wooded on the windward side and open on the lee. **Measured** (2560×1920, seed 12345): at matched mid-altitude, shaded ground reads **0.12–0.18** moisture against **0.32–0.36** in the open (arabia 0.320 → 0.122, continental 0.357 → 0.180, black_forest 0.698 → 0.448), with a correlation of **−0.49…−0.65** between the barrier and the moisture on every preset; eight cells downwind of the tallest ridges the ground is drier than the windward cell (coastal 0.303 → 0.224, islands 0.418 → 0.296, scandinavia 0.375 → 0.315). The field is pure — elevation in, dryness out, no RNG and no dependence on iteration order — and each preset's climate stays itself (arabia 68 % dry / 17 % wet, oasis 84 / 2, black_forest 1 / 61, meadows 12 / 63). Two cases in `tests/terragen.latitude.test.ts` guard it: the rule on a synthetic wall (lee shaded, windward clear, decay with distance, level ground unshaded, byte-identical on re-run) and the effect through the generator's own moisture field at matched elevation, where the gap a rain shadow exists to make is **0.213** against a bar of 0.08.

- **New: biome placement follows latitude — a map's north and south edges are cold and its middle row is the equator, from the parameterization in Choroś & Topolski's extended-Voronoi terrain paper** — the generator chose every biome from a per-map climate constant, so `arabia` was hot *everywhere* and `scandinavia` was cold *everywhere*: the same climate in every direction, which is why a generated valley read as a scatter of biome patches rather than as terrain with a north and a south. Choroś & Topolski (*Parameterized and Dynamic Generation of an Infinite Virtual Terrain with Various Biomes using Extended Voronoi Diagram*, J.UCS 22:6, 2016) parameterize a biome by **position** — a latitude axis — rather than by a constant, and that single idea is what ported. **The map's y axis is now its latitude:** `latitudeCooling` in `terrain/terragen.ts` is a **triangular wave** over the cell row — 0 on the middle row (the equator), maximal at both edges (the poles) — so the cool zones are symmetric about the middle instead of biased to one end. **It is additive, and that is why the presets had to be re-based:** latitude only removes heat, and it is subtracted *before* the long-standing `× 1.1` amplifier, so the equator row reads exactly that preset's authored `temperature` and every other row is colder. That makes `temperature` **the equator's air temperature** — and a preset only has zonation at all if it clears `COLD_TEMPERATURE` (0.3) *after* the elevation penalty (0.7 per unit above sea level), because otherwise `classifyTile` calls the whole map cold. Measured, `scandinavia` at its old 0.18 cleared that on **no row at all**: 0 % grass, 0 % forest, 29–41 % dark forest, and latitude changed nothing. The cool presets are therefore re-based so their equator is genuinely temperate — `scandinavia` **0.18 → 0.56**, `highland` **0.40 → 0.62**, and smaller lifts on the rest (`arabia` 0.75 → 0.82, `black_forest` 0.52 → 0.66, `coastal` 0.62 → 0.70, `islands` 0.78 → 0.80, `meadows` 0.60 → 0.68, `oasis` 0.90 → 0.92, `rivers` 0.55 → 0.64, `continental` 0.65 → 0.70), with the rule recorded beside the table in `PRESET_SETTINGS`. **That re-basing is where the zonation comes from, and it is measured:** `scandinavia` equator band **0.08 → 0.46** against 0.23 top / 0.38 bottom, warm land **0 % → 34 %** with cold land 63 % → **29 %**; `highland` 0.22 → 0.45 and warm land **7 % → 33 %**; `arabia` 0.49 → 0.57 at 54 % warm; `continental` 0.53 → 0.59 at 43 % warm. `scandinavia` stays the coldest preset by a clear margin — it is boreal through its **latitude bands and its moisture**, not by being frozen on every row. **The band edge is drifted by coherent noise** (`hash2`, not a value-noise lattice, so the offset brings no lattice of its own) because a raw triangular wave draws perfectly straight horizontal climate lines — the artefact the paper adds detail to avoid; the noise is seeded, so two seeds do not share one set of climate lines and one seed still reproduces its own exactly. **One source of truth with two readers:** the parameter is applied *inside* the `temperature` field rather than at the classifier, so `terrainGrid.classifyTile` (the tile a settler walks on) and the per-pixel ground bake both get the zonation and cannot disagree about it — `WorldMap.temperature` documents the axis. `LATITUDE_SPAN` is **0.3**, deliberately modest: at 0.55 the polar rows land on the `clamp` floor, where the gradient is lost and a whole edge reads as one flat band (measured, `continental` warm-biome share 6 % at 0.55 against 11 % at 0.3, with 9 % of cells pinned). **No limit is left papered over:** the re-base is what opens the zonation, and it is a deliberate change to what these presets mean — `scandinavia` is now boreal through its latitude bands and its moisture rather than by being frozen on every row, which is the intended read but is a tuning decision the owner should know was taken. Measured across two seeds the re-based presets hold their character: `scandinavia` 34 % warm / 29 % cold land at seed 12345 and 56 % / 20 % at seed 777, `highland` 33 % / 17 % and 67 % / 11 %, against `oasis` and `arabia` staying hot (53–75 % warm, 15–17 % cold). The paper's infinite-terrain machinery — its wrapping `mod(2S)` zone cycle, quad LOD layers and spiral draw order — is deliberately **not** ported: Wilderfolk's map is a finite `width`×`height` rectangle, so there is no "last zone" to wrap from. Four cases in `tests/terragen.latitude.test.ts` pin the gradient, its symmetry, its non-saturation, its seed dependence and determinism. Gates: `npm run test:all` **240 files / 1475 passed, 2 skipped, 0 failed**, `tsc` clean on both projects, `npm run lint` 0 warnings / 0 errors, `npm run build` exit 0.

- **Developer: the browser smoke tier is rewritten from scratch on Playwright, and it gates green again** — the old `scripts/browser-smoke.mjs` was a *partial reconstruction* (its own header recorded 1,562 of 2,696 lines re-mined after the 2026-09-20 tree revert, with `VIEWPORT_MATRIX`, `runViewportMatrix`, `runPanelPass` and `runSettlerWalkThrough` present but **uncalled** and the acceptance checklist unrecoverable), and it had been failing on its own flow rather than on the game: it clicked the intro at ~1.2 s, when the intro is a **timed cinematic whose call-to-action is not yet enabled**, and it treated "found a button" as "clicked a button" — so *HUD never appeared*, *no `#camera-zoom-preset` control* and *the simulation is not ticking* were all cascades of that one step (the identical three failures are in `tmp/shots/report.json` dated 21-9, three days before this session). The rewrite drives the build through the real player path — boot → the intro's first **enabled** CTA → settlement screen → `Settle the valley` (including the armed-confirmation branch a save triggers) → gameplay HUD → tutorial card → live valley — and proves each step from the page: the ground actually painted (distinct colours, mean luma, void ratio sampled from the map canvas), the sim actually ticking (the HUD clock, with a 25 s window because a soft-rasterising browser is slow), the zoom control exercised through `#camera-zoom-preset` with its live readout checked, and the console/page/request gates. Two measurements shaped it. **(1) The pause is not the pace.** The guided first-spring overlay freezes the world on purpose, and the HUD button's `aria-label` flips to "running" while the simulation worker still reports `Paused` — a Space press (the shipped shortcut) is what actually resumes it. **(2) The default viewport is 900×600, not 1600×900.** A GPU-less headless browser soft-rasterises every canvas path, and a CPU profile of one valley frame put **92 % of main-thread self time in native `fill`/`stroke`/`restore`** with individual frames of 5–6 s; at that size the tick counter did not advance inside 21 s even with the world resumed, while at 900×600 the same build ticks normally (tick 24 → 27, clock 08:00 → 09:00 in 21 s). Per-frame performance stays another tier's job. **Verified: three consecutive runs, `exit=0`, `verdict=pass`**, and `tmp/shots/report.json` now records the check table. Dependency: **`playwright-core`** (a devDependency) drives the Chrome already on the machine — no bundled browser download. What the rewrite deliberately drops, because it was uncalled or unrecoverable, is listed in the script header and in `docs/plans/browser-testing-evaluation.md`.

- **New: rivers are generated from hydrology — the SIGGRAPH 2013 model — so a river follows a real drainage network and widens with the land that feeds it** — the generator used to pick river sources by an elevation score and then walk a *gradient* with a meander bend, which meant a "river" was a path and not a network: nothing knew how much land drained through a point, two paths could cross, the walk needed a stagnation bail-out for when the gradient flattened on a depression, the channel's width was a function of how far along the path it had travelled (`step / 200`), and every river cell was clamped to `seaLevel - 0.01` with a `seaLevel + 0.04` ring around it — **a mountain stream was cut down to sea level, a canyon through a hillside, and that plate plus its ring is what made every river edge a terrace on the 16 px lattice**. The port is Génevaux et al., *Terrain Generation Using Procedural Models Based on Hydrology*, and it keeps the paper's own chain: **route the water, then read the river off the area that drains through it.** A new owner module, `terrain/hydrology.ts`, does three passes — **fill sinks** by priority flood (a binary heap, ties broken by cell index, so the result is bit-identical run to run), **D8 steepest descent plus flat resolution**, and **accumulation** in one sorted sweep. Sources are now high ground where *little land drains through* (the paper's springs, not its river mouths), paths follow the network downhill so two rivers meet where their catchments meet instead of crossing, and the channel's width comes from the paper's mean-flow law `φ = 0.42·A^0.69` (§5.1, after Dunne & Leopold) through the standard hydraulic-geometry width law `w ∝ φ^0.5`, so `w ∝ A^0.345` — a headwater is 0.3 of a preset's channel width and the map's trunk river 2.4 of it, with the map's own largest catchment as the normaliser so every preset keeps the width it asks for. The carve itself is the paper's river primitive, `h(p) = u_z(p) + δ(d(p))`: the channel is cut below **its own** surface (depth scales with the channel's width, not with sea level) and the profile meets the banks through the replace operator's compact-support weight instead of stopping at a ring. **Two defects were found by measuring while building it, and both are now pinned by tests.** The first: with the fill alone, **14–27 % of cells had no lower neighbour and the longest path from any cell was ~30 cells** — the network was in fragments and every river drawn on it was a stub, because filling a pit turns it into a *flat* and no flat cell has a strictly-lower neighbour; the fix is the flat-resolution sweep, and the "inverted uphill guard" that came with it closed a cycle that made **every walk traverse the whole grid** (measured: 19 200 steps) until the guard was corrected. The second: using the paper's crest term `q_z = max(a_z, b_z, c_z) + λ·d` as an *upper bound* on ground that already exists cuts a bench as wide as the bank run into any slope a river crosses — it swallowed ridgelines, and it starved the tiles one farm fixture depends on; the banks now give up a **bounded** share of the channel depth and fade out, so the hill's own relief is the valley wall. **Measured after:** interior dead ends **14–27 % → 0**, longest drainage walk **~30 → 132–205 cells**, catchment p50 3 with a trunk of **6 190–12 517 cells** against a mean of ~4 (that tail is what makes width-from-area meaningful), rivers per preset unchanged (1–5, and `oasis` still zero by design), generation **+12–158 ms** for the two passes on a 2560×1920 map, and the same seed still produces the identical world (`workerMainThread.parity` and the determinism case in `terragen.riverGeneration.test.ts` both pass). Six cases now guard it — network connectivity and acyclicity, accumulation downstream, and the width law's monotonicity and clamp — and the ground bake keeps its 3×3-smoothed height field, which was added for the old plates and is still worth having for a steep channel. One threshold moved on evidence: the alpine-lawn seam in `groundLook.bands.test.ts` reads **0.08 % → 0.28 %** on highland, because a carved valley really does step at its walls; the ceiling is 0.5 % and the systematic mean gate is untouched, so the defect that test exists for (~100 % lawn) still cannot pass it.
Warning: truncated output (original token count: 22034)
Total output lines: 60


- **New: Teraforge's weather is integrated — the effect registry, camera-parallax cloud and fog layers, and the daylight tint** — the visuals had been reimplemented Wilderfolk-style in `renderer/weather.ts` (Teraforge's ripples, fog bands and snow cover, inside a hard-coded `if`-chain keyed on `state.weather`), so what shipped was Teraforge's *look* without Teraforge's *architecture*, and three of its effects had no equivalent at all. `renderer/weather.ts` is now the ported system: **`registerWeather({ id, label, icon, create })`** with a `weatherRegistry`, and each effect owning **`tint(frame)` / `update(dt, frame)` / `draw(g, frame)`** against a camera-aware `WeatherFrame`. Three consequences worth naming. **(1) Motion is frame-rate independent** — every effect advanced by fixed per-frame increments (`b.x += b.sp * 0.01`, `r.t += 0.03`) before, so weather ran at double speed on a 120 Hz display; `update(dt, …)` fixes that, with `dt` clamped to 100 ms so a backgrounded tab cannot teleport every particle. **(2) The clouds layer is new, and cloud and fog drift with the camera.** Teraforge's soft `multiply` cloud puffs are ported and *composed* into rain, storm, fog and drought rather than registered as a plugin — Wilderfolk has no `Clouds` weather state, and a plugin nothing can select is dead code. Both layers now take a parallax factor against `camX`/`camY` (`CLOUD_PARALLAX`/`FOG_PARALLAX`), which is why `drawWeather` takes the snapshot instead of just `state.weather`. **(3) `daylightTint` is ported** — Teraforge's hour-based daylight table, of which this module applies only the *temperature cast* (drought → summer heat haze, snow → winter cold) between 08:00 and 16:00; the dusk and night terms stay unwired, because Wilderfolk's day/night lighting overlay is disabled on purpose (`renderer/overlay.ts`) and a weather port is not the place to re-enable it. **Three deliberate deviations, each because Wilderfolk's rules outrank Teraforge's code:** randomness comes from `getPresentationRng('weatherFx')`, never `Math.random` (Teraforge's `rnd()` is seeded here — `src/` may not call `Math.random`, and `tests/simRng.test.ts` enforces it), so weather stays deterministic per seed and out of the simulation's streams; **`WEATHER_CONFIGS` stays the one owner of the numbers** (colour, overlay alpha, particle count per state) instead of Teraforge's hard-coded tints; and **`drought`, which Teraforge does not have, is authored in its idiom** (warm dust haze plus the table's brown veil). Two smaller corrections fall out: **fog's declared veil now actually draws** (the table has always said `overlayAlpha: 0.28`, but the old band path returned before it was laid down), and snow's tint brightens with Teraforge's `screen` blend while the veil states keep `source-over`, which is what Wilderfolk's alphas were tuned for. The simulation is untouched — `updateWeather`, the farm multiplier and the dormant hostile-weather switch all behave exactly as before. Gates: `npm run test:types` exit 0, `npm run lint` 0 warnings / 0 errors, `tests/weatherConsequences.test.ts` 13 passed (3 new: one plugin per weather state, every effect updates and draws a frame against a stub 2D context, and the ported daylight terms), `tests/hostileWeather.disabled.test.ts` 3 passed, `npm run test:standard` 239 files / 1465 passed / 2 skipped.

- **Fixed: the ground no longer freezes the frame — a chunk is baked for what the camera can see, at the resolution the screen can show, and a routine build stops re-baking the world** — the per-pixel Whittaker ground had been baked **whole-map, synchronously, on the main thread**: **3.2–3.4 s** on a Medium map and **7.7–8.0 s** on Large, and because the cache key carried `getTerrainRevision()` — which `buildingPlacementActions` bumps when it clears a footprint — **clearing forest to place a building re-baked the entire world**. It is now **chunked by what the camera can see** (`renderer/terrain.ts`: one canvas per visible viewport chunk, margin one chunk, the two map-wide fields built once per map and shared), and two measurements decided the shape of it. **(1) The chunk size is the size of the hitch you feel.** A chunk is baked synchronously the frame it is first needed, so 1024² chunks cost ~0.43 s each *and* bake many times the visible ground — the grid is chunk-aligned and keeps a chunk of margin, so the first frame on Huge measured **16.8 Mpx (11.0 s) for a 0.7 Mpx view**, sixteen times more ground than the camera could show. At **256²** a chunk is ~27 ms and the same frame is 3.1 Mpx (2.0 s). **(2) The bake resolution has to follow the zoom.** Screen px per world px *is* the camera zoom, so `groundWorldStepForZoom` bakes 1 world px per canvas px from 1× up and 2 from the 0.5× overview — at the overview the old path still baked 1:1 and measured **28.3 Mpx / 17.0 s** for one frame on Huge. First frame after both, same window (1600×900) and camera position: **Medium 3.34 → 1.87 s · Large 8.24 → 1.97 s · Huge 10.97 → 2.01 s**, and at the 0.5× overview **Medium 3.24 → 0.90 s · Large 7.87 → 1.91 s · Huge 17.00 → 2.80 s**. Every size is now sharper *and* faster than the whole-map bake it replaced (`Huge` was 4.1 s at half resolution before any of this). **The stale-chunk key is gone:** the bake reads the generated fields and never the sparse `overrides` layer, so the revision counter is out of the key — that is what made a build freeze the frame — and the world dims went in, because the same seed and preset at a different map size is a different map. A latent mis-draw went with it: chunks were drawn at their **canvas** size, which is only equal to the world rect while the bake is 1:1 — wrong the moment it sub-samples, so the cache entry now carries the world rect it covers. Five cases in `tests/groundLook.bands.test.ts` pin the whole arrangement, including that four 256 px chunks at a world step of 2 reproduce the matching crop of a whole-map bake **pixel for pixel**, and that a cleared footprint changes the tile projection without moving a single ground pixel.

- **Fixed: the runtime import cycle, the dead de-speckle branch and a stray 48 MB render** — three recorded findings closed. `placementUtils → terrainGrid` was a **real runtime cycle of two** (`terrainGrid.isTileBuildable` calls `placementUtils.isUnbuildableTerrainType`, while `placementUtils` needs `terrainGrid.tileAt`), and the comment above it claimed the edge was type-only; the "what a terrain type is" pair (`isUnbuildableTerrainType` / `isWaterTerrainType` and their sets) now lives in the leaf module **`terrain/terrainTraits.ts`** — the pattern `OWNERSHIP_OVERVIEW.md` already endorses for `movementSteering` — and the six importers (terrainGrid, terragen, terrainGen, renderer/grid, renderer/weather, placementUtils) read it from there. `npm run audit:deps` now reports **no runtime import cycles** (was *"cycle of 2"*). In `terragen.ts`, the de-speckle pass carried `if (self === B.river) continue;` although `B.river` is never assigned by that function — rivers are the `riverDist` field, not a biome label — so the guard could not fire and is gone; and `buildWaterField`'s output is named `coverage` rather than `dist`, because a 1-to-0 channel coverage is what the tile projection, the biome pass and the bake actually read and nothing takes a distance of it. The 48 MB `map-green-fields-201.png` (a 6144×4608 generator render) moved out of the repository root into `tmp/`, where scratch belongs and where that same artefact already lives.

- **New: the ground finally paints the landscape the classifier describes — mountains are stone, cold crests are snow, water reads as water, and the 16 px lattice no longer shows through** — an audit of the new terrain stack found the generator healthy (every preset reaches rock/snow/hills, deterministic, 0.1–0.2 s) and the **per-pixel ground bake** the thing that looked wrong. **The defect with teeth: the bake coloured land on *absolute* elevation above sea (`e − seaLevel`) while `classifyTile` classifies on the *normalised* land range (`(e − seaLevel) / (1 − seaLevel)`).** On any preset with `seaLevel ≥ 0.12` that puts the whole alpine half of the ramp out of reach — measured on a 2560×1920 scandinavia map the field tops out at **1.077** while the old ramp only turned white at **1.176**, so **0.0 % of the land could ever paint snow** while 1.0 % of its tiles were `Snow`; continental needed `e ≥ 1.143` against a maximum of 1.159, and its 6.3 % `Rocky` + 2.4 % `Mountains` tiles were painted lawn green. The bands are now the classifier's own, exported from `terrainGrid` (`LAND_BANDS` 0.5 / 0.62 / 0.72 / 0.84, `COLD_TEMPERATURE`, `BEACH_BAND_OF_LAND_RANGE`, `MOISTURE_DRY_BELOW_FOREST`) and read by both — one source of truth for where the mountains start, for the walkable tile and for the eye. **Then the four things that make a landscape read, each measured rather than guessed.** *Light:* the old hillshade only darkened, which reads as grime rather than as light — lit faces now warm and shaded faces cool — and the shading reads a **precomputed cell-resolution slope field** (`slopeX`/`slopeY`, one pass per map) rather than differencing raw cells, because a raw difference is constant across a single cell and draws the ground as a mosaic of 16 px squares (caught on a 1:1 crop of the bake); the cast shadow is softer and cooler and the slope rim weaker. *Water:* the shelf and deep arms **did not meet at the shelf edge** (`[12,45,90]` against `[34,83,134]`), which drew a hard dark ring inside every shelf plus a bright cyan rim; there is now one continuous depth ramp, a pale foam line at the waterline, bathymetric contour bands where un-warped cloud noise used to read as dirt, and a river whose core is deeper than its shoulder. *Edges:* the generator's river carve writes whole-cell plates (channel at `seaLevel − 0.01`, banks at `seaLevel + 0.04`), so the waterline landed hard on the 16 px lattice and every carved pool was a staircase — the ground art now reads a **3×3-smoothed height** (classification keeps the raw field, so walkability does not move) and a pixel-scale jitter displaces the coastline and the river-bank threshold on smooth contours. *Material and season:* ground detail moved off the nearest cell's **biome label** — which put every biome boundary on the lattice, and which the old per-pixel static had been hiding — onto the smooth fields, at 3–25 px octaves instead of the old 1.25 px and 0.4 px shimmer, and the season shift is now weighted by vegetation: stone no longer turns brown in summer or grey in winter, and winter settles snow **with height** instead of washing the map flat. Net effect measured on the bake: mean green-minus-red over alpine tiles **0.58 / 1.03 / 0.79** (scandinavia / highland / continental) where the old ramp made them woodland green by ~45. **Cost:** 2.22–2.34 s for the whole-map 2048×1536 bake against a 2.00–2.10 s baseline (**+7…+12 %**, inside the 15 % budget the plan set) — the extra passes are paid for by replacing four bilinear elevation samples with two samples of the precomputed slope field. **Map sizes, measured** (whole-map bake, seed 12345, continental, the shape the shipping renderer still uses): Medium 2560×1920 **3.2–3.4 s** / 18.8 MB at 1:1 · Large 4096×3072 **7.7–8.0 s** / 48 MB at 1:1 · Huge 6144×4608 **4.1 s** / 27 MB at 1:2. **`FULL_BAKE_PIXEL_BUDGET` was 12 M and Large is 12.58 M, so it missed by 4.6 %** — the *larger* map baked at half resolution and rendered visibly softer than Medium at *half* its bake cost, with its coastlines aliasing back into the 16 px steps the jitter exists to remove (the jitter was ~3 px wavelength, sampled under Nyquist at `PX = 2`). Both are addressed: the budget is now 13 M so Large bakes 1:1, and the coast/bank jitter moved to an **~8 px wavelength**, which reads as a meander at 1:1 instead of a torn edge and survives half-resolution sampling for Huge. Huge still bakes 1:2, because 1:1 there is a 113 MB surface. **Known limit, unchanged and recorded:** the renderer still bakes the whole map in one synchronous call (`buildTerrainCache` never passes the `viewRect` the baker supports), so that 7.7–8.0 s is a **frozen main thread** — and the cache key includes `getTerrainRevision()`, so clearing forest for a building re-bakes the world (3.2 s on Medium, 8 s on Large). That is roadmap Theme 1's open item 1, and it is the fix that makes this budget question disappear: a viewport bake is 1:1 by construction, because `PX` is decided by the area actually baked. Gates: `npm run test:types` exit 0, `npm run lint` 0 warnings / 0 errors, `tests/groundLook.bands.test.ts` 3/3 (alpine is stone, a cold crest is snow, the bake is deterministic **and a viewport bake matches the same crop of the whole map** — the invariant a chunked bake will be built on).

- **Fixed: the Teraforge overhaul actually runs — the four-layer tile model was half-migrated, so `generateWorldMap` threw on every call and the valley never generated at all** — the terrain pass had removed `WorldMap.tiles`, the single 10 px `TerrainTile[][]` the whole game read, and left **25 files and 83 type errors** behind it: `terrainGen.generateWorldMap` called its own camp-clearing helpers with a grid that no longer existed (`forEachTileInRadius` dereferenced `undefined`), so **every** `initGame`, every new settlement and every save reload threw `TypeError: Cannot read properties of undefined`. `npm run build`, `npm run test:types` and 29 test cases were red. **The representation is now finished rather than reverted**, as the roadmap specified: a new owner, `terrain/terrainGrid.ts`, is the one reader of the four-layer grid — `tileAt`/`tileTypeAt` project the 10 px tile from the L2 continuous fields (memoised per map, `undefined` off-map exactly like the old `tiles[ty]?.[tx]`), `setTileOverride`/`patchTile` write the sparse override layer the camp and forest clearing use, `isTileWalkable`/`isTileBuildable` answer from the L0 path grid and the placement owner's own unbuildable set, `rebakeTerrainGrids` re-derives both grids after an edit, and `terrainReader`/`tileGridSnapshot` serve the bulk and test cases. Every consumer was migrated to it — `pathfinding`, `placementUtils`, `terrainSystems`, `worldGen`, `tickLayerSystems`, `buildingPlacementActions`, `audio.workDetect`, `saveLoad`, `terrainAtlas`, `terrainLayer`, the grid/weather/Pixi overlays, `MiniMap` and `MapSetupScreen` — and the 11 test files that hand-built `{ tiles, width, height, seed, preset }` maps now build real ones through a shared `src/test/worldMapFixtures.ts`. **Three real defects fell out of the migration:** the camp clearing wrote to a grid that no longer existed, so the pioneers' clearing was silently dead (it now writes overrides and rebakes the grids, so the cleared ground is walkable *and* buildable); the L0 grid was sized `floor(height / 10)` against tiles of `ceil(height / 10)`, so a 4096×3072 map reserved decor beyond the end of the grid — the reservation was dropped silently by the typed array and a big rock sat on a cell the pathfinder still called open; and `saveLoad.restoreWorldMapFromSave` tested `parsed.worldMap.tiles`, which a `JSON.parse` payload can never have, so the branch was dead and a full save was always regenerated from seed. Gates: `npm run test:types` exit 0, `npm run lint` 0 warnings / 0 errors, `npm run build` exit 0, `npm run test:standard` **266 files / 1459 passed, 2 skipped, 0 failed**, and the 360-day oracle `npm run test:full-year` healthy — **0 invariant violations, 0 stalled ticks, 0 worker fallbacks, 0 serialization spikes** over 25 920 ticks.

- **New: the Teraforge generator is tuned for the landscape it was supposed to make — real mountain ranges, real wet/dry regions, and biomes that follow the climate chart** — the overhaul's engine ran, but the valley it produced was flat, uniformly green and mostly canopy, which is what the owner saw and reported ("the old gen was ugly", then a screenshot with two regions circled for refinement). **Four measured causes, each fixed at its source.** (1) **The height field used only a third of its own range.** Min/max normalisation stretched two outliers across 0–1 and left the bulk of the land in `h ∈ [0.07, 0.32]`, so the biome bands — `rock` at 75 % of the land range, `snow` at 88 % — were **unreachable**: a generated continental map measured **0.1 % rock and 0 % snow**, with no ridgelines to read at all. `spreadHeights` now maps the `[p0.5, p99.5]` quantiles across 0–1 and derives the new sea level from the quantile the old one sat at, so the relief is opened **without moving the coastline or changing the water fraction by a single cell**. (2) **The moisture field was one climate, not a landscape**, and the preset's own climate bias never reached it. A measured map put **67 % of its land above the grass→forest cut and 0 % below the dry cut**, so an arid preset could not produce desert and every preset looked like the same damp field. The bias is now applied, the fBm's narrow spread is amplified against its *measured* range (0.42 → 0.65 at the quartiles, not 0–1, which is what saturated the wet presets on the first attempt), and altitude dries high ground out. (3) **Grassland was a catch-all instead of a biome.** `classifyTile` treated it as the fallback for every unmatched cell, which is why one threshold flipped a map between 40 % grass / 1 % forest and 1 % grass / 47 % forest. It now follows the biome chart the overhaul is modelled on — grassland is the dry-temperate biome, forest above it, taiga where the air is cold, and elevation as the outer gate so the alpine bands are actually reachable — with the two moisture cuts **derived per map from that map's own precipitation distribution**, which is what lets an arid and a wet preset share a c…13034 tokens truncated…P2)** — the roadmap's "path calls" had no counter behind it: `scripts/perf-seeded-year.mts` published the `spatialQueryMetrics` counts under the name `pathCalls` and carried a `source` string telling a reader not to quote the number as pathfinding. **One counter owner, not two:** `src/game/pathfindingMetrics.ts` records `findPath` invocations, nodes expanded, found/failed/node-cap outcomes, the cheap `lineCrossesBlocked` gate, passability-grid rebuilds and waypoint-cache hit/miss — following the established `spatialQueryMetrics` contract (opt-in by env flag, per-tick and session buckets, **zero overhead when disabled**) — and `gameTick` resets and flushes it beside the spatial bucket. `src/game/pathfinding.ts` is its only writer. The harness now publishes a sibling `pathfinder` block while `pathCalls` keeps its historical name with an honest `source`. **Measured over a full 360-day Huge run (seed 12345, `--scenario=producers`, 25 920 ticks):** **11 656 A\* calls (0.53/tick), 854 247 nodes expanded (73.3/call), found 11 656 · failed 0 · node-cap 0**, 108 546 line checks (4.9/tick), **1 grid rebuild** (one passability grid per map, as designed), **71.2 % waypoint-cache hit rate**; tick p50 3.21 / p95 16.76 / max 285.09 ms, 0 stalled ticks, 0 invariant violations over 360 checks, worker 72/72 with 0 fallbacks. The result is worth more than the counter: A\* runs **0.53 times per tick** against **104.5 spatial queries per tick**, so pathfinding is two orders of magnitude rarer than the spatial scans, and the standing assumption that pathfinding is a hot path is not supported by measurement. `tests/pathfindingMetrics.test.ts` (5) pins the contract, including that a disabled harness counts nothing and that a pre-A\* reject is not laundered into a search failure. **And the browser tier's one exception is gone:** `scripts/browser-smoke.mjs`'s `KNOWN_CONSOLE_ERRORS` excused `Failed to load sprite: /sprites/mountains/…` for a defect `BUG_REPORTS/2026-09-10-mountain-sprites-missing.md` had already **resolved on 2026-09-13** — the four paths left `preloadAllSprites` and the ridge-peak stamp resolves through the cache-only `stampPropSprite`, so nothing requests the art and the pattern matched nothing (that record's own verification reported `knownConsoleErrors: 0`). The entry contradicted the block's own rule that every exception must name a live bug record, so it is removed and the console gate fails on any error again. Shipping the four directional PNGs remains an **art task, not a defect** — `mountainSpritesReady()` already gates the decor rebuild. No simulation rule, save field, cadence or protocol version changed.

- **New: the logistics overlay shows blocked paths, and the projection can no longer disturb the simulation's path cache (roadmap F4 residual)** — the overlay's row text promised "supply routes, commute pressure, **blocked paths**, and poorly connected buildings", and blocked paths were the one piece never built. **The rule:** a settler's home↔work leg is now `severity: 'blocked'` when its direct line crosses water or mountains, with precedence `blocked → extreme → over_budget`. It is reported **even when the leg is inside the walk budget**, which is the point — such a leg cannot be walked at all, so the settler must detour (`pathfinding.steerWithPath`), and a short-but-blocked commute was previously invisible here because it never exceeded the budget. `totals.blockedCommuteCount` joins the other counters, the renderer gained `BLOCKED_COMMUTE_STYLE` (violet, deliberately outside the red/amber family) and a legend entry, and the severity→colour mapping now lives in one `commuteStrokeStyle` helper instead of a nested ternary. **The hazard this exposed, fixed rather than dodged:** the obvious implementation calls `pathfinding.getPathGrid`, but that grid is a **single module-level cache shared with the simulation**, and `setCurrentPathMap` treats a change of its identity as a new map and calls `pathCache.clear()`. The overlay is recomputed on **every render snapshot** (`renderSnapshot.ts`) and passes its own `buildings` array, so a projection using it would flip that identity back and forth and clear the simulation's A\* cache from the render path — a simulation side-effect produced by a read-only projection, which the architecture forbids ("the renderer decides nothing"). `pathfinding.ts` therefore now has **one builder and two caches**: `buildPathGrid` is the single blocked-terrain/wall rule, `getPathGrid` owns the simulation's grid, and the new `getReadOnlyPathGrid` owns a second cache that touches neither the sim grid nor the waypoint cache and skips `recordGridRebuild`, so the pathfinder metric keeps counting *simulation* builds only. The classification uses the cheap `lineCrossesBlocked` (4–128 samples, scaling with span), **not** A\*, because it runs per snapshot. `tests/logisticsOverlay.projection.test.ts` is now **16** cases: the new ones are a controlled pair (identical buildings, entity and 40 wu distance — only the river column differs, so only terrain can explain the severity change) and a guard that the projection's grid is a different object **and** that asking for it does not swap the simulation's grid identity. No save or simulation impact; the overlay remains opt-in and off by default.

- **New: the long-run harness now measures the colony it gates, and the browser tier measures the build it ships (roadmap P1, P2, P6)** — three roadmap rows closed by measurement rather than assertion, each with the numbers recorded. **P1 (seeded colony health):** `scripts/run-full-year.mts` gained a named scenario switch and both long runs now share one health projection (`scripts/colonyHealth.ts`), so the historical gate and the new one cannot drift. `--scenario=producers --days=100` closes the coverage gap the audit measured — producers are staffed from day 1 and **nothing is restocked after day 0** — while `--scenario=restocked` (the default, `npm run test:full-year`) keeps the old behaviour, and every run header and checkpoint states which is which. Verified over two consecutive seed-12345 runs: checkpoints at days 30/60/90/100, food carried by production instead of being pinned to the cap (650 → 1796 → 1973 → **1437** → 1490, including a **−42 net day**), housing pressure moving comfortable → tight → **critical**, workforce 13 working / 35 idle, lifecycle reported as **8 conceptions ≠ 2 active pregnancies ≠ 9 births ≠ 0 deaths**, 19 marriages with 25 transitions, and **0 invariant violations**. Stalled ticks, serialization spikes and invariant violations are counted separately. Honest limit: every state-derived field is identical across the two runs, but three `deltas` fields (`jsonHash`, `v8Bytes`, `serializeMs`) are not — the health report reproduces, the serialized delta does not, and the 728-byte size difference is recorded rather than explained away. **P2 (one-year performance):** `scripts/perf-seeded-year.mts` runs the Huge map for 360 days in two phases because the repository can only observe them separately. In-process (25 920 ticks): tick **p50 2.57 / p95 8.75 / p99 26.51 / max 255.6 ms**, 0 stalled ticks; delta size per day (JSON p50 1.35 MB, V8 p50 2.57 MB); serialization p99 35.9 ms with **3 spikes** past 50 ms; memory trend heap 64.4 → 201.2 MB (peak RSS 475.9 MB); **console volume 0 calls**; 0 invariant violations over 360 checks. Worker transport: 72/72 ticks, **0 fallbacks**, 0 errors, pipeline depth 4, result gap p95 28.0 ms. "Path calls" has no per-call pathfinder counter in this repo, so the record publishes the `spatialQueryMetrics` counts (2 709 793 queries, 104.5/tick) labelled with their source rather than inventing one. **P6 (normal-zoom presentation):** the browser tier gained a five-configuration viewport/DPI matrix (`Emulation.setDeviceMetricsOverride` + `Page.captureScreenshot` per configuration, console-error gate re-applied per configuration) and a **41-item acceptance checklist** across the row's five areas plus the settler walk-through and the UI-audit rows, with human-judgement items marked `needs-human-review` and never auto-passed. Verified here: `npm run test:accept` **exit 0**, `verdict: pass`, `failures: []`, checklist 22 pass / **0 fail** / 12 human / 7 not-observed, void ratios 0.005–0.014 against a 0.25 limit, 0 console errors / 0 page exceptions / 0 4xx, and the four audit rows NOT REPRODUCED. The DPR check now compares the effective scale factor against the DPR with a 0.02 tolerance; the previous `cssSize × dpr` comparison produced a 1-px false failure at 150 % scaling. Residuals recorded rather than hidden: the building/road/wall/watchtower and child-sprite items and the walk-through's commute/work beat need a built-out settlement (the harness follows intro → settle → play and does not build for the player), and `scripts/perf-seeded-year.mts` is invoked by its documented path rather than an npm script. Gate on this tree: `test:all` exit 0, `test:accept` exit 0, lint 0 warnings / 0 errors.

- **Developer: the decision registry can no longer point at a test file that does not exist** — `src/game/simulation/decisionRegistry.ts` is the machine-checkable ownership contract, and its `testFile` column told a reader where each decision's coverage lives. One row pointed at `tests/phase678.regression.test.ts`, **which has never existed in this tree**, and four more still promised a test "to be added in Objective N" long after those objectives shipped (`construction`, `socialFeedback`, `conception`, `commands`); a reader following a 404 learns nothing about coverage, and a stale promise reads as missing work. The five rows now name the files that actually cover them (`humanLifecycle`/`conceptionEvent.labelling`, `demolish.roundtrip`, `humanChat.ambientPairing`, `youthConception.ageFloor`, `workerCommand.roundtrip`), and `tests/simulation.decisionRegistry.test.ts` gained a case that makes the column self-checking: every `tests/*.test.ts` path the registry names must exist on disk, the count must stay above a floor so a broken regex cannot pass it vacuously, and the registry may not carry "to be added" text again. Both assertions were proved non-vacuous by restoring each defect in turn (**`registry points at a missing file: tests/phase678.regression.test.ts: expected false to be true`** and **`a stale "to be added" note is back`**), then restoring the file byte-identically. Docs and test only — no runtime, save or protocol change.

- **Fixed: the four browser-measured UI-audit rows, and a pause that froze the sim without telling the player (roadmap 01 closed; P6 browser pass)** — the P6 browser tier supplied the evidence first, and it changed two of the four decisions. **R13, the one that mattered:** at 900×700 the header's content measured **1009 px in a 900 px bar**, `.game-shell` clips both axes with no scrollbar, and the ☰ Menu control sat at x 942–1009 — its centre (975, 27) outside the viewport with `elementFromPoint` unable to resolve it. The save/settings/new-game control was simply unreachable at a narrow window. The header now wraps its control groups (`flex-wrap` + `gap-y-1`) instead of clipping them; post-fix the bar measures 900/900 with 0 px overflow and the Menu hit-test lands on the control. Same fix closes the second browser finding: the bar also overflowed at 1024×640. **R40:** collapsing the inspector hid the panel body while the column kept its 18.5rem, so the map canvas measured **1304 px expanded and 1304 px collapsed** — the player who collapsed it to see more map gained exactly nothing. The collapsed state is now a compact control strip (expand + clear) in a 48 px column, and the canvas measures **1552 px**, a real **+248 px**. The diagnostics drawer is not rendered while collapsed, because a 3rem column cannot lay it out — expanding brings it straight back from its own remembered state. **R20:** the zoom select showed the snapped preset ("145%") directly above the live zoom ("160%") with no visible label, so after one `+` the player saw two bare numbers; they now read **Set** and **Live**, and the select's title no longer conflates the two. **R38:** the work window — the rule that decides whether production happens at all — was tooltip-only; the clock chip now carries a `🛠 06:00–16:00` badge whenever the window is non-default (measured: absent before, `06:00–16:00` after), hidden on weekends. All four now report **NOT REPRODUCED** in a re-run of the real build. **And a defect the browser pass found that no reading of the source would have:** with the simulation frozen, the pause control still read "Pause simulation" and the "⏸ Paused — Space to resume" banner never appeared. Root cause: `GameLoop.mutateWorld` ended in `notify(true)`, and `notify` **dedupes on the tick** (`tickChanged && tick === lastNotifiedTick → return`) — a pause never advances the tick, so the one notification that could repaint the header was swallowed and React kept rendering the pre-pause world; the world object is mutated in place, so nothing else would ever have repainted it. `mutateWorld` now forces its notification, the same shape the loop already uses for its other out-of-tick state changes, and `tests/gameLoop.speedControl.test.ts` gained the regression — red-before `pausing must notify subscribers: expected 0 to be greater than 0`, source restored byte-identically (sha256 compared) before the green run. Gate: `test:all` exit 0 — 239 files / 1 270 passed / 3 skipped, lint 0 warnings / 0 errors. **One item stays open and is not mine to close:** the browser harness itself still exits 1 on its own 1.5× matrix precondition (`expectedBackingStore 1476×1019` vs observed `1476×1018` — a 1-px DPR rounding mismatch), which is present in the harness's own earlier run too; it is reported to the P6 workstream rather than papered over.

- **Fixed: the C2 duplication register — one name, one idle rule, one reputation band, one headroom function (roadmap 01, audit §C2)** — the UI audit's semantic-duplicate list ("the same rule computed in a view instead of read from its owner") is now closed. **The settler-name fallback had three values on one screen:** `SelectedEntityPanel` read `entity.name || 'Unnamed'` for its title and `… || 'Settler'` twice for the spouse and pet lines while its own family list already used the `citizenId` owner — and the same `'Settler'` copy sat in six places in `SelectedBuildingPanel`, with `'Unnamed'` in the dashboard table and `'Unknown'` in `PopulationPanel`. All eleven sites now call `citizenGivenName`, so a nameless settler reads "A settler" everywhere. **The "many adults are idle" threshold** was typed in the overview screen as well as in `citizenOverview.ts`, so retuning it would have left the Work card green while the header mood said "Under pressure" on the same screen; the owner now exports `hasManyAdultsIdle` and both read it. **The reputation bands** that price visitor trade were hand-written in three places; `VISITOR_TRADE_FRIENDLY_REP` / `VISITOR_TRADE_HARSH_REP` and `getVisitorTradeReputationBand` now own them, `getVisitorTradePriceMult` is derived from the band, and the visitor banner and the Village tooltip name the bands instead of restating the numbers. **Storage headroom** in the visitor panel was a local `max(0, cap - current)` that dropped the owner's non-finite-cap branch; it now calls `getAvailableStorageHeadroom`. Verified already fixed in the same register, with the owner in place: building output hints (the drifting "+8 / max +72", "+15", "+25 % per worker", "+600", "+800" prose is gone, built from `getWallSegmentCap`/`SMITH_BONUS_PER_WORKER`/… at render time), skill→output %, resource fill %, the research gate, the ecosystem-health read, the dynasty rule, the food-low threshold, the refugee/rival/recruit gates, the focusable-element selector and the tab mapping. `tests/uiSingleOwner.test.ts` grew from 23 to 27 cases and its name-fallback guard was strengthened: the old one checked two named expressions, which is precisely how three sites in one file kept drifting — the new one asserts that no view file re-types a nameless-settler fallback at all. Red-before proven against a full mirrored pre-fix `src/` tree (**4 failed, 23 passed** — the four new guards, nothing else), with the mirror deleted afterwards. **One regression I introduced and fixed in the same pass, disclosed:** my first version had the visitor panel call `getVisitorTradePriceMult`, which the F18 guard in `tests/visitorTradePanel.eligibility.test.ts` correctly forbids — the panel must render, not price (`expected … not to match /getVisitorTradePriceMult|getVisitorTradeRewardMult/`). The owner now exposes the *band*, the panel asks for that, and both guard files pass together. This time the gate caught it: `test:all` failed 1/1272 before the correction and is green after.

- **Developer: ownership coverage is 100 % again, and the two claims that had drifted are corrected** — a regenerated `npm run graph:calls` showed **2 504 of 2 536 functions** owned (98.7 %), not the 100 % roadmap row **N31** still advertised: eight modules had grown since the 2026-09-16 sweep without an ownership row (`logisticsOverlayData` and `renderer/logistics` from F4, `legacyGoals` from F5, `simulation/movementSteering` from A14, `keyboardOwnership`, `buildingPlacementLabels`, `components/WorkforcePolicyPanel` from F3, and `src/test/factories` from G4), and the two helpers added in this session's O2/T4 work were unowned too. All ten now have rows in `OWNERSHIP_OVERVIEW.md` with their cadence and key entry functions, the graph was regenerated, and coverage measures **2 542 of 2 542 (100 %) with 196 decisions and 0 ambiguous calls**; N31's line records both the original and the re-measured figure instead of leaving the stale one standing. This is documentation only — no runtime, save or protocol change.
Warning: truncated output (original token count: 21859)
Total output lines: 60


- **Fixed: four more UI-audit rows — the menu now takes focus, the intro stops eating Tab, the mood stops repeating itself, and a refused load on the new-settlement screen finally says why (roadmap 01, rows R11/R36/R37/R39)** — a second sweep of `docs/private/audits/2026-09-16/UI_REFINEMENT_AND_DUPLICATION_2026-09-17.md` re-verified the rows the campaign had not yet reached, and **four more turned out to be already fixed** (R8, whose challenge-progress default branch now covers the year/building goals; R10, the population chart gained a legend from its own `SERIES` plus an accessible name; R18, the pause chip moves to the bottom when a decision card occupies the top centre; R28, the cinematic title card is a focusable `role="button"` with Enter/Space/Escape) — twenty-seven of the forty rows are now closed by earlier work. The four fixed here: **R11** the game menu declared `role="dialog"` and ran a Tab trap, but nothing ever moved focus into the panel, so both wrap branches were unreachable and Tab walked every control of the game behind the click-catching backdrop (a screen reader heard no dialog); focus now enters on open, in the layout effect that already positioned the panel. **R36** the intro screen treated **any** key but Escape as "continue", so Tab could not reach the 🔊/🔇 control beside the CTA and modifier-only chords advanced the intro; Tab and Ctrl/Cmd/Alt are now ignored. **R37** the Valley overview printed the village mood twice on one screen — as a sentence in the header and as the "Village mood" stat card — competing for the same attention; the card keeps the label and the header keeps the explanation. **R39** is the one with teeth: "Load saved game" lives on the new-settlement screen, and that screen never rendered the save banner, so a refused load set a message that was never drawn and expired before the player reached the game — the F19 fix had made the *reason* exist, but this screen could not show it. The banner is now one shared component rendered by both session states, raised above the setup screen's `fixed inset-0 z-50` overlay. `tests/uiRefinement.residuals.test.ts` grew to 9 cases, all four new guards proven non-vacuous against a mirrored pre-fix tree (**8 failed pre-fix**). The four rows still open (R13 header overflow at narrow widths, R20 the preset-vs-live zoom pair, R38 the tooltip-only work window, R40 the collapsed inspector freeing no width) are all visual or measurement questions and are handed to the browser tier for evidence before any fix — none was changed speculatively. Gate: `test:all` exit 0 — 239 files / 1 265 passed / 3 skipped, lint 0 warnings / 0 errors.

- **New: blocked story choices explain themselves, normal play stops narrating, the save rule is stated before it bites, and the first load is 29 kB lighter (roadmap U2, U5, T4, T2 + objective O2)** — four open roadmap rows closed in one pass, each with a red-before proof and no save-format, protocol or cadence change. **U2/O2 (explainable, recoverable blocked actions):** the signature story card rendered every choice as an enabled button and never asked the story owner, so an unaffordable answer (the travelling theatre's hospitality food or venue wood, the deer parliament's preserve wood or treaty food, the wedding's gifts, feast and delegation, the invention fair's funding) looked clickable and — because `respondToStoryEvent` re-queues a refused answer — stayed on screen refusing in silence. The card now asks `getStoryChoiceEligibility` per answer, disables what the owner refuses, and prints the owner's own words inline; the raid and diplomacy cards were already doing this, and the story card was the one that never did. The same pass introduces one typed shape for "can the player do this right now?", `src/game/actionOutcome.ts` (`kind` · `reasonCode` · `explanation`), whose contract is that the explanation is the owner's text **verbatim** and a gate that refuses without a reason gets `null` rather than an invented one; reason codes are derived from identifiers the event already carries (`story.wedding_diplomacy.envoy`) and never from the message, so re-wording a refusal cannot change the code. `tests/actionOutcome.test.ts` (16) — one case per refusing answer (10, each with a live free alternative beside it as the negative control), the adapter contract, and source guards proven against a mirrored pre-fix `App.tsx` (4 failed pre-fix). Honest note: my first draft asserted that the wedding `envoy` answer is refused in a fresh colony; the negative control failed and showed `findWeddingEnvoy` picks any living adult, so it is now its own case with a colony of no living settlers — the assertion was wrong, not the code. **U5 (calm diagnostics):** the relationship-diagnostics snapshot was printed to the console once per in-game day in **every** session, because the owner defaults its console switch on and nothing in the app ever turned it off (the test tier silenced it by hand in two files). `App` now sets it from the existing `?debug=1` flag, so normal play is quiet while collection stays on for the drawer and the cumulative history; the stray `🗺️ [WorldGen Test]` dump that ran on every world generation is deleted. `tests/diagnosticsQuietness.test.ts` (3), the wiring guard red-before proven against a mirrored pre-fix `App.tsx`. **T4 (clear save-version experience):** the About box said "Saves may break between updates", which is neither the rule nor an explanation. The save owner now owns the sentence — `describeSaveCompatibility()` names the running build and says a save from another build is refused with its reason instead of half-loading — and the menu renders it, so the pre-emptive text and the refusal message (`describeSaveReadFailure`) cannot drift apart. `tests/saveVersionExperience.test.ts` (3). **T2 (smaller initial game bundle), measured:** `SelectedBuildingPanel` is the largest UI module (~51 kB of source) and renders only once a building is selected, so it moved behind `React.lazy` + `Suspense`: the entry chunk `index-*.js` went **197.90 → 169.10 kB** (gzip 54.81 → 47.16) and the panel became a **28.44 kB** (gzip 8.32) async chunk. `GameMenu`'s static `RoadmapPanel` import was aligned with `MoreTabPanel`'s pre-existing lazy load and measured **neutral** — that module was already in an async chunk, so it is recorded as a consistency fix, not a win. Current sizes for the record: `game-ui` 693.83 kB / gzip 222.33, `game-render` 260.43, `gameWorker` 575.79 (the roadmap's 2026-09-17 figures are stale in both directions). **Roadmap-01 residuals:** four UI-audit rows re-verified live and closed — R30 the chronicle header printed the raw stored filter id mid-sentence ("Showing 500 of 823 death") instead of the label the dropdown shows, R31 the header resource chip announced a bare number to screen readers with its unit and "full, production is lost" warning locked in a `title`, R32 the progress sub-nav conveyed selection by colour alone, R33 the collapsed build rail's grid toggle did too. `tests/uiRefinement.residuals.test.ts` (5, red-before 4/5). The same sweep re-checked R1–R29 and found twenty-three of them **already fixed** by the 2026-09-17 campaign (their row comments and guards are in the code); twelve remain open and are now enumerated in the roadmap's 01 row. **Also fixed:** the repository's single lint warning — `react-hooks/exhaustive-deps` on `useGamePersistence.ts`'s unmount cleanup. The rule's remedy (capture `.current` at effect setup) would have **removed** the R1 data-loss guard, because that effect runs on mount when no loop exists yet, so a captured value would be `null` on every real teardown; the cleanup keeps reading the live ref and carries a scoped suppression with that reason. Gate: `test:all` exit 0 — 239 files / 1 261 passed / 3 skipped, **lint 0 warnings / 0 errors**.

- **Developer: the durable-state contract matrix (roadmap O3) now exists, and a seeded worker-vs-main-thread parity gate backs it** — O3's question is *"does a locally correct owner still hold its state when it crosses the worker boundary, the tick delta, the rollback payload and a save/load round trip?"*, because a field can be written perfectly by its owner and still be lost at any of those four seams. `docs/SAVE_DELTA_CONTRACT_MATRIX.md` answers it for **20 durable field families** — calendar/identity, world aggregates, economy, stories/cards/campaign, elections, animal care and migration, residence, workforce and schedule, relationships/family, pregnancy and Moon Howler, defense, venue schedules, requests/visitors/quests, ecology and valley stage, research, village forge, trade routes and build totals, festivals, world events/weather/challenges, and chronicle/stats/notify markers — each with its mutation owner and cadence, delta extract→apply, prep rollback, save key, load normalization, UI reader, invalid-input behaviour, and the test that pins it; plus the deliberately non-durable state and why (host-authored UI fields, runtime caches, presentation events, the compact map descriptor, the RNG snapshot) and a six-step checklist for adding a durable field. Building it surfaced **six residuals, recorded rather than repaired** because each is owner-decided or outside the slice: `disasters` rides the prep payload and the delta but is absent from the save allow-list (dormant while `HOSTILE_WEATHER_ENABLED = false`, and it must join the allow-list first if weather is ever re-enabled); `villageCanHeat` is likewise delta+prep-only and its readers default a missing value to `true`, so a mid-day load reads as able-to-heat until the next daily tick; `ENTITY_PERSISTED_FIELDS` is a **re-apply** list rather than the persistence boundary (saved entities are restored whole), which was undocumented; terrain is regenerated from a compact descriptor, so footprint clears do not persist (the decided boundary); `decisionRegistry.ts`'s `pregnancyBirth` row names `tests/phase678.regression.test.ts`, which does not exist; and family-reference cleanup is measured in the test tier rather than asserted by `collectSimulationInvariants`. The missing seeded parity check is now `tests/workerMainThread.parity.test.ts`: one 240-tick scenario run twice — on the main thread and through the real `gameWorker` module in a **second module registry** (`vi.resetModules()`), hand-off shaped exactly like `GameWorkerHost` (`world.simRng = snapshotSimRng()`) — asserting that both realms hold identical RNG stream positions **and** produce identical save payloads. Red-before: removing `restoreSimRng(nextWorld.simRng)` from `gameWorker.resetWorkerSession` fails it at the stream-position assertion, the worker's snapshot missing the `worldGen`/`entityFactory`/`nameLoader`/`settlerTraits` streams it rewound past; the source was restored byte-identically (sha256 compared). No behaviour, save-format, protocol or UI change. Gate: `test:all` exit 0 — 235 files / 1 234 passed / 3 skipped, lint 0 errors.

- **Developer: dependency-cruiser is gone — the import-cycle gate is now an in-repo scanner that cannot pass while verifying nothing** — the 2026-09-16 audit found `npm run audit:deps*` reporting `✔ no dependency violations found (0 modules, 0 dependencies cruised)` **and exiting 0**: dependency-cruiser 18 refuses the pinned `typescript@7`, so it never parsed a single `.ts` file while printing a green tick. The replacement is `scripts/check-import-cycles.mjs`, and it is deliberately paranoid about exactly that failure: it **asserts its own coverage** (at least 50 modules and one resolved edge, or it fails), treats **runtime** cycles and imports that reach into `tests/` as fatal, and reports the type-only cycle it finds as a non-fatal warning under `--strict`, because `WorldState` holds class-typed grid fields that take `WorldState` back — so `--strict` means one concrete thing: the runtime graph is acyclic. Every `audit:deps*` script now runs it (`audit:deps:cycles:strict` = `--strict`, `audit:deps:graph` = `--json`), the dead `dependency-cruiser` devDependency and its `.dependency-cruiser.cjs` config are now deleted (lockfile refreshed — zero remaining references), the unused `ts-call-graph` devDependency went with them, and `tw-animate-css` is declared in `knip.ts` `ignoreDependencies` with its reason, so `npm run audit:knip` no longer reports it as unused. Measured on this tree: **335 modules / 1 619 runtime dependencies, 0 runtime cycles**, one type-only cycle reported. The guard is proved non-vacuous by pointing it at an empty tree: it prints `Import graph: 0 modules, 0 runtime dependencies` and fails with `Import-cycle gate FAILED: cruised 0 modules / 0 dependencies (minimum 50 modules and 1 dependency). A gate that verifies nothing must not pass.` (exit 1). Also fixed in the same pass: `knip` reported `tailwindcss` and `tw-animate-css` as unused dependencies — a **false positive** (Tailwind v4 is consumed from `src/index.css` via `@import "tailwindcss"`, which knip's JS/TS follower cannot see; it says so in its own configuration hint) that made `npm run audit` red for a reason nobody should act on, and removing either package breaks the build. They are now declared in `knip.ts` `ignoreDependencies` with the reason, so `npm run audit`'s remaining signal is real: 88 unused exports + 12 unused exported types, which is the tracked duplication row C4/C6, not a false positive. The unused `ts-call-graph` devDependency was removed with them.

- **New: Workforce Policy Presets (F3), an Infrastructure & Logistics overlay (F4), Settlement Legacy Goals (F5), and two inspector explanations (P3, P5)** — the first features built from the roadmap's own feature table, each verified before it was called done. **Workforce Policy Presets (F3):** Survival / Growth / Defense / Comfort now steer which job building receives the next idle worker. One owner, `src/game/workforcePolicy.ts`, holds a single data-driven `PRESET_BUILDING_ORDER` table (no per-preset branches), and `survival` is the historical order verbatim, so `DEFAULT_WORKFORCE_POLICY` changes nothing until the player picks. The new durable field `WorldState.workforcePolicy` carries the full contract — save allow-list, `simDelta` extract/apply, `simPrep` key/extract/apply, and a documented default for pre-F3 saves (no version bump) — and changes travel as a typed `setWorkforcePolicy` worker command. **Manual assignment stays authoritative**: the auto pass only adds idle workers, rebalancing donates only from buildings holding two or more, and a building set to manual staffing is never touched, all pinned by `tests/workforcePolicy.presets.test.ts` (10; red-before 2/10 — `preset "growth" must staff its first-choice workplace: expected 'farm' to be 'lumberMill'`). The panel sits beside the work-schedule panel, because the policy is colony-wide rather than per building. **Logistics overlay (F4):** hotkey **X** (also a map toggle with a legend, a shortcuts-sheet entry and a Guide entry) draws a read-only overlay of road connectivity, buildings with poor or no road access, and commute pressure — computed by the pure projection `src/game/logisticsOverlayData.ts` with named thresholds (`GOOD_ROAD_ACCESS_DISTANCE` 40, `MAX_ROAD_ACCESS_DISTANCE` 120, `ROAD_CONNECT_GAP` 26, and the commute budget reused from `WORK_COMMUTE_LEAD_HOURS`/`COMMUTE_SNAP_DISTANCE` rather than restated), drawn per-frame so it is never baked into the tick-keyed entity layer. Presentation only: no simulation writes, no save impact, and the overlay is asserted to touch no canvas property while off. `tests/logisticsOverlay.projection.test.ts` (13; red-before 6/12). **Legacy goals (F5):** the Valley Chronicle now shows four achievements — ❄️ Winter Survivor, 🗳️ A Promise Kept, ⛪ Curse Breaker, 🍞 Out of the Lean Days — and every one is **derived** from data the simulation already records (a closed calendar year, the promise owner's own verdict line, the cure line the Moon Howler writes, a year that closed on an empty larder with food back above the recovery threshold). Deliberately no new save field: every source is already durable, so the projection round-trips for free, and the decision plus the 2 000-entry event-log bound is documented in `src/game/legacyGoals.ts`. `tests/legacyGoals.test.ts` (12), each goal with an adjacent-but-wrong negative control (mid-winter, a 0-of-2 term, a failed rite, a lean-but-not-empty year). **Inspector explanations (P3, P5):** the building inspector explains its staffing — auto or manual, capacity, current workers, and the owner's verbatim reason when a settler is refused — and the settler inspector traces the current route as named stops (home → workplace → venue → home) with the current leg and an explicit blocked/rerouting state. Both are read-only projections over the existing owners (`getWorkerAssignmentRefusal`, `getRouteObstruction`, `isAtActivityTarget`), so the gates and the route test exist once instead of in the view; no state or schema field was added. `tests/inspectorExplanations.test.ts` (7; red-before 7/7). Gate after all five: `npm run test:all` **exit 0**, `npx tsc` clean on both projects, and the campaign tracker `docs/private/audits/2026-09-16/LIVE-FINDINGS-STATUS.md` carries each feature's red-before proof.

- **Fixed: two UI collisions found by the read-only UI audit (2026-09-17)** — **the logistics toggle painted over the minimap:** both are anchored `bottom-4 left-4` in the same positioned parent, and the logistics panel (added by F4 an hour earlier) carried `z-20` and `pointer-events-auto` while the minimap frame has no z-index and renders first, so the panel covered the map thumbnail — and its "click to go" hit area, because it swallowed the pointer events. It now stacks above the minimap. **The Valley overview never claimed the keyboard:** it traps focus (`useModalFocus`) but never called `claimKeyboard`, which the dashboard and gam…12859 tokens truncated…d save data, and a correct value costs nothing) rather than deleted as the audit's alternative suggested. **The Moon Howler's cure-window sweep re-implemented "inside a completed building" (L16):** a bare axis-aligned bounds test, while the owner pads the footprint by 10 px as every other consumer does, so a howler inside that margin counted as outdoors and was never forced away. The sweep now calls the owner helper. A fourth, the `NOTIFY_COOLDOWN_DAYS` comment (L15), was corrected to describe the rule that actually runs — same-stage re-notification is unreachable and a worsening always announces, so the cooldown only ever silences a recovery step; changing *that* would have broken a **tested** contract: `tests/low-5-combat-ecology.test.ts` already asserts that a recovery notice inside the cooldown is suppressed, in both the notification list and the event log, so the behaviour is unchanged and that test — not the audit's reading — is the authority. The same check confirmed the owner's recollection that this whole ladder is parked (`ValleyEcology.ENABLED = false`, 2026-09-08): although the park already guaranteed no notification could fire, nothing pinned that silence, so `tests/low-5-combat-ecology.test.ts` gained a case that feeds the same stress fixture which *does* notify when the ladder runs and asserts the shipped off-state emits zero notifications, zero big news, zero log lines and stays stable. `tests/copyAndDayIndex.owners.test.ts` (2) and `tests/moonHowler.indoorsPad.test.ts` (1) fail with the old code restored (`+8` back in the copy, the literal back in `rivalEvents.ts`, and `expected true to be false` for the howler left indoors), and all five restored sources are sha256-identical.
- **Fixed: two more audit defects where a writer restated a rule instead of calling its owner (L1, L5)** — the same shape as M1 and M5: the rule already had one definition, and the defect was a caller that re-implemented it. **The Invention Fair's "dismantle" refund (L1):** the recover-timber branch was a raw `state.resources.wood += 4`, the last write of its kind, so at a full store it pushed wood past `storageMax` (cap 1000 → 1004) and made the cap non-authoritative for the defects that assume stock is inside it — the `Math.min` sites behind M2 and `canStoreImports`'s over-cap refusal. It now goes through `addCappedResource` like the sibling gains. **Reputation could pass 100 (L5):** the owner `addReputation` clamps `0..100` as its documented contract, but three callers restated it with only the floor — `storyHelpers.bumpVillageReputation` (13 call sites across `deerParliament`, `inventionFair`, `rumourLedger`, `travelingTheatre`, `weddingDiplomacy`), `storyEvents`' private `bumpRep`, and the election-promise judgement in `tickElectionPromises`. All three now call the owner: the wide helper keeps its public name but delegates, `bumpRep` was deleted with its ten call sites repointed (it had no callers outside its own file), and the judgement writes through the owner. Reputation now stops at 100 whether a story reward or a promise evaluation moves it (`98 + 6` was 104; 99 + 2 was 101).
- **Fixed: the workshop's gold estimate now matches what the workshop actually produces (L6)** — the building panel prints `→ ~N gold / 2 days`, and that number was assembled differently from the output itself. Production computes `(1 + workers×0.5) × totalMult × goldMult × globalEff` (`dailyBuildingEconomy.ts`), where `totalMult` carries level · terrain · adjacency · festival · skill · **schedule fatigue** · **work-window scale** and `globalEff` carries global efficiency · **Town-Hall governance efficiency**. The estimate omitted the last three entirely and counted a workshop's workers by `occupants.length`, where production keys its worker stats on the settler's live `homeBuildingId` — so it could advertise output for a shop the game treats as unstaffed, and it ignored a tired crew and a short work day. It now uses the same owner helpers production uses for all of them. `tests/workshopEconomy.estimate.test.ts` (2) drives a tired crew (fatigue 100 → the owner's 0.65 floor) and a 5-hour work day against the standard 9, then an occupied-but-unassigned shop (production says "Needs worker", so the estimate must price it at 0 while still previewing with `{ previewUnstaffed: true }`); both failed with the changes reverted (`expected 15 to be less than 15`, `expected 15 to be +0`). The audit's preferred shape — one exported multiplier assembly shared by production and the estimate — was not taken, because `workshopEconomy` is imported by the UI that renders the estimate and the production module is 846 lines; the two assemblies are now identical in content and the code names the authority.
- **Fixed: spoilage now explains itself, and a Moon Howler save reproduces its own scatter (L8, L13)** — two live defects from the same audit, landed and tested as one group. **The food ledger could not account for spoilage (L8):** `applyFoodSpoilage` removed up to 2 %/day (×1.3 summer, ×0.6 winter) and floated `-N food spoiled`, but the ledger's `consumed` side only ever heard about `meals` and `medicine` — so the "why is my food low?" panel could never reconcile produced − consumed against the real delta. It now records the exact loss as a `spoilage` row (`ECONOMY_SOURCE_LABELS` gained `spoilage: 'Spoilage'`, without which the panel would print the raw key), on days that actually lost food. **The Moon Howler drew from the wrong stream (L13):** `forceMoonHowlerOutside` scattered a transforming settler with `getSimRng('moonHowler')()` and ignored the RNG the tick had been handed, as did the four flavour-line picks; both now use the injected stream (production passes exactly that stream, so live play is unchanged — the point is that the load path can be seeded). The half that actually bit was ordering: `saveLoad` ran the load-time form sync *before* `adoptSimSeedFromWorld`/`restoreSimRng`, so a save written at a full-moon `NIGHT_START` with a cursed settler scattered off the pre-load stream (seed 1) and could not reproduce the positions its own save implied. The snapshot restore now happens before anything on the load path draws. `tests/foodLedger.spoilage.test.ts` (1) and `tests/moonHowler.rngThreading.test.ts` (3) fail 4/4 with the three source changes reverted — including a real `buildSaveData` → `loadGameFromParsed` round-trip loaded from two different realms, which must agree.
- **Changed: "Auto-assign all workers" moved out of the building panel into the Village tab** — owner preference: *"it better i think to auto-assign at a building for that building and main button somewhere to auto assign all"*. The village-wide action was rendered inside `SelectedBuildingPanel`, so it was only reachable while a building happened to be selected — and it sat next to that building's own staffing controls, which is where the per-building actions belong. It now lives in **Village → Population**, under the working/idle/jailed/children row, with the per-building actions (`Fill workers`/`Fill builders`, and the `Auto-fill`/`Manual` mode toggle) left exactly where they were. The prop is threaded `App.tsx` → `CitizenOverviewScreen` → `VillageTabPanel`, and `SelectedBuildingPanel` no longer takes it at all, so there is one button rather than two that could drift. Its label carries **no count** — the staffing owner decides who is assignable, and a locally recomputed idle total contradicted it once already (F7, `BUG_REPORTS/2026-09-17-fill-workers-count-disagrees-with-the-owner.md`).
- **Changed: a pregnant settler can be given work (L4)** — owner ruling, *"pregnancy can work"*. The game previously disagreed with itself about this: the automatic pass assigned a pregnant settler and the manual paths refused her, so the same settler was refused by hand on a building ("Auto-staff" on that building) and assigned by "Auto-staff all" in the same breath. The bar lived in **three** places in `buildingStaffingActions.ts` — the idle-pool predicate the roster and preview use, the construction-builder picker, and the assign-button gate for an unfinished site — while all the automatic filters already allowed pregnancy: there is one automatic owner, `workforce.assignMissingWorkers` (12 trigger sites), applying two filters (completed job buildings, and construction crews via `staffConstructionCrews` → `assignBuilderInPlace`). All three manual sites lost the bar. Note that the crew owner `addToConstructionCrew` never checked pregnancy either, so the picker was the only side saying no — which is why the M3 invariant test in `tests/medium-B1-staffing.test.ts` was **updated rather than removed**: it now asserts the picker accepts a pregnant settler *and* that the owner agrees, and re-pins "nobody is announced as a builder when the owner refuses" on a jailed settler. `tests/virtualPlayer.test.ts`'s regression fixture for a non-empty-but-not-empty-enough world used a pregnant settler as its "idle but unassignable" case and now uses a jailed one, preserving the shape. New coverage: `tests/staffing.pregnancy.test.ts` (4) drives every changed site through a public action and failed 4/4 before the change.
- **Fixed: two election-scheduling defects (L3, L11) — a mid-term handover announced as a term election, and a term election that could stall for two years** — both live in `villageLeadership`'s two ceremony starters. **Wrong label (L11):** `tryStartVacancyElectionCeremony` derived the ceremony's reason from the calendar year (`year % ELECTION_INTERVAL_YEARS === 0 ? 'term' : 'succession'`), although it only ever runs because a death or a deposition armed `pendingElectionYear` — so a handover that resolved in Year 2, 4 or 6 was announced and logged as "elected/re-elected village head", and because the reveal stamps `lastElectionYear` only for `'term'`/`'founding'`, it took that year's term slot as well. It now passes `'succession'`. **The stall (L3):** when a *term* election found no eligible candidate, `startElectionCeremony` logged "postponed … no eligible candidates" and returned `false` with nothing scheduled — and its gate only opens on `dayInYear === 0 && year % ELECTION_INTERVAL_YEARS === 0`, so the colony went headless until the next term year, two years later. It now arms the same `VACANCY_ELECTION_DELAY_YEARS` (0.25) schedule the death path uses, so the retry runs a quarter-year on; that is safe because the function has exactly two returns, so `false` can only mean the zero-candidate case. Reachability, stated plainly: L3 needs a term-year day 0 with no eligible leader at all (a colony of children, or every adult jailed), so it is a corner rather than an everyday path; L11 is the reachable one, and it is text plus a consumed term slot. `tests/villageLeadership.electionGaps.test.ts` (3) fails 2/3 with both fixes reverted (`expected 'term' to be 'succession'`, `expected null to be close to 2.25`) while its third case pins that an ordinary term election still reads `'term'` and arms no retry. Source restored byte-identically.
- **Fixed: a settler who no longer held office came back labelled "leader" (M8)** — a leader cursed into Moon Howler form hunts through the night as a werewolf, and `revertToHumanForm` restores the occupation saved at transformation. The office can meanwhile end — a transformed leader is not an eligible candidate (`isEligibleForLeadership` requires a Human-typed entity) while `isActingVillageHead` accepts a cursed werewolf — and the revert then handed the `village_leader` label back to someone with no office, which nothing repaired (`applyLeaderOccupation` only steps down the *current* `villageLeaderId`, and the invariant check covers only the opposite direction). The guard already handled "a different settler holds it now"; it treated `null` — exactly how the office is spelled when **vacant** (`villageLeaderId` is `number | null`, initialised `null`) — the same as an *omitted* option meaning "the caller cannot say". The two are now distinguished, so an explicitly vacant office returns the settler as a settler while an absent option keeps the previous behaviour. The audit flagged this as an owner call because `tests/moonHowler.staleLeaderOccupation.test.ts` documents the opposite; that test pins three cases and none of them is `null` (its "cannot say" case is `undefined`), so the tested contract is untouched and only its prose comment was corrected. A fourth case covers the vacant office and fails 1/4 with the guard reverted while the other three still pass.
- **Fixed: the council report called prisoners homeless and a 3.3-hour gap "yesterday"** — the last two open owner-ruled UI items. **Prisoners:** imprisonment deliberately clears `homeBuildingId` and `residenceBuildingId`, and `deriveConcerns` read that absence as a player-actionable gap, so the dashboard advised building homes or assigning workers for settlers it had itself jailed — while the same screen's settler table and `uiSimSummary` both reported zero. A jailed settler now counts only as imprisoned and is skipped by the homeless/idle tallies. **"vs yesterday":** the Settlers line compared the last two `populationHistory` samples, taken every 10 ticks (~3.3 in-game hours), so the same +1 could appear and vanish several times a day; "Food stored" and "Wildlife" shared that baseline. `deriveCouncil` now picks the most recent sample from an earlier `day` (falling back to `tick <= cur.tick - TICKS_PER_DAY`), so all three lines compare a real day. Presentation only — no simulation, save or cadence change. A third surface needed the same guard: `explainSettler` told a prisoner's detail panel "Build and finish a House so they have somewhere to sleep", so the residence suggestion now carries the guard its workplace suggestion already had. `tests/dashboardData.prisonAndCouncil.test.ts` (4) pins the ruling on all three surfaces and the day-based baseline; all four guards were reverted together to confirm the tests fail without them, and the source was restored byte-identically afterwards. Recorded in `BUG_REPORTS/2026-09-17-prisoners-count-as-idle-and-homeless.md` and `…-vs-yesterday-is-a-ten-tick-sample.md`; both reports move from open to resolved and the register is back to **nothing open**.
- **Changed: a church no longer speeds up courtship; work-shift courting is far slower; a courtship carries a cooldown** — owner rulings. The per-tick advance was `(4 + churchStrength * 2) × … × PER_TICK_RATE_SCALE`, so a full church raised the base 4 → 6 per in-game hour (96 → 144 per day against the 100 needed to marry): a pious village courted *faster*, the opposite sign to every other church effect in the same subsystem (tryst chance 0.07 with vs 0.1 without, floor factor 0.72, caught chance 0.14 vs 0.08). The base is now the flat `COURTSHIP_BASE_RATE_PER_HOUR = 4` via `courtshipRatePerHour(socialTime)`, which takes no church argument. `COURTSHIP_WORK_RATE_FACTOR = 0.15` cuts it to 0.6/hour on shift, and a working settler never leaves the shift to close the distance. `COURTSHIP_COOLDOWN_DAYS = 1` is applied by the courtship system when a courtship dissolves or a marriage ends, counted down daily; `isEligibleToCourt` gained one gate with no tick parameter and no caller changes (a death's `griefUntilTick` is deliberately not reused — it drives the hospital path). New optional field `courtshipCooldownDays`, carried in `simDelta`. Measured on the 360-day gate, seed 12345 (marriages/divorces/caught scandals): cooldown 0 → 65/50/25, 1 day → 69/58/29, 3 days → 54/39/19 — one seed cannot attribute those (behaviour shifts every later draw; the 1-day row out-churning 0 is that drift), so 1 day was chosen **on structure**: the shortest cooldown that forces a clear day between divorce and remarriage, with the least bite out of the dating pool. `tests/courtship.churchRestraint.test.ts` (4); `BUG_REPORTS/2026-09-17-church-accelerates-courtship.md`.
- **Fixed: contextual tutorial tips never appeared — and a load could fire the wrong ones** — reported through the 2026-09-16 UI-logic audit (F1). The hook held the live `WorldState` as "the previous world", but the game loop mutates **one** world in place (`gameTick(this.world, focus)` on the main thread; the worker host hands back its single `worldRef`), which `useVirtualPlayer.ts` already documents as "`world` keeps the same identity across ticks". `detectContextualTutorials(prev, curr)` therefore compared an object with itself and every transition check was false by construction — no "Building finished", "first worker assigned", "visitors arrived", "first winter", "research started/complete", "trade route ready/opened", "Moon Howler curse", "food is low", "ecosystem low", "valley strained" or "first child" tip could ever appear; only the day-one `shelter_night` tip survived, and because a load replaced the world object the inverse also happened (loading a winter save mid-summer produced "first winter"). Detection is now a function of the **current state alone**, reading the same "has this happened" derivation the load path already used (`seedTutorialSeenForExistingState`, which now also covers `valley_strained`) — so one definition serves both live play and save loading, and the ~110 duplicated per-tip transition comparisons are gone. A new world and a new game session seed that derivation too, because a fresh colony already has `mining_1` researched and possibly married founders, so the player is never told about history as if it just happened. `tests/contextualTutorial.detection.test.ts` (3) mutates a world in place — exactly as the loop does — and requires the tip; it also pins that after seeding, live detection returns nothing but the day-one nudge, which fails if a tip is ever added without a matching condition in the shared derivation. Recorded in `BUG_REPORTS/2026-09-17-contextual-tips-never-fire.md`.
Warning: truncated output (original token count: 15209)
Total output lines: 60


- **Fixed: the keyboard ignored open overlays, hijacked typing in the search boxes, and could leave the map drifting** — three related defects from the same audit (F3/F4/F5), all in `useKeyboardControls`. **Overlays did not own the keyboard:** the handler listens on `window` in the **capture** phase, so it ran before `GameMenu`'s document handler and `GameDashboard`'s — one Escape closed the menu *and* fell through to the catch-all that clears the map selection — while `showShortcutsRef` gated only the sidebar-tab block, so zoom, `1`–`9`, `b`, `g`, `r`, `h` and Space still acted on the game behind the shortcuts sheet. Overlays now take a shared claim (`src/game/keyboardOwnership.ts`: `claimKeyboard`/`releaseKeyboard`/`isKeyboardClaimed`), released in effect cleanup, and the game handler returns immediately while any claim is held; Escape and `?` stay above a second gate that stops the gameplay keys while the sheet is open. **Tab hotkeys stole typed characters:** the `v/f/n/p/l/m` block sat *above* the `if (inFormControl) return;` guard and even blurred the field it stole from, so the Guide's documented example `forge` stopped at `f` (Frontier), `village` broke at `v`, `militia` at `m`; the guard now comes first and the unreachable `blur()` is deleted, with Ctrl/Cmd+S left above it so saving works from a field. **A held movement key survived focus loss:** `handleKeyUp` skipped its delete whenever the event target was a text field (`isEditableTarget` falls back to `document.activeElement`), alt-tab delivers no keyup at all, and nothing reset the set — so the momentum loop re-added velocity every frame and the map slid by itself; the same gap left the camera drag refs set after an alt-tab mid-drag, because `GameMapStage` binds its mouse handlers on the canvas only. Keyup now deletes unconditionally (deleting an absent key is free), `window.blur` and `document.visibilitychange` clear the held keys and zero the momentum, and `useCanvasInteractions` runs its own exit reset on blur, `pointercancel` and `visibilitychange`. `tests/keyboardGuards.contract.test.ts` (6) guards the ordering and the claim wiring at the source, because this tier has no DOM to dispatch a key event into — that limitation is stated in the test file. Recorded in `BUG_REPORTS/2026-09-17-keyboard-ignores-open-overlays.md`, `…-sidebar-tab-hotkeys-hijack-typing.md` and `…-held-key-survives-focus-loss.md`.

- **Fixed: five more UI defects the same audit confirmed** — none of them changed the simulation; all five are presentation. **An armed "Confirm demolish" survived a building switch (F8, the only one of the audit's findings that could destroy something):** the panel keeps its arm id in component state and compares it against the *current* building, so the arm was invisible — not cleared — while another building was selected, and `App.tsx` rendered the panel with no `key`, so React reused the instance and returning to the armed building showed the destructive confirm with no intervening click; one click destroyed it. The panel is now keyed per building, which also fixes `CollapsibleSection`'s per-building open state (its `storageKey` is read only at mount, so it had behaved as shared state). **"Fill workers (N)" promised settlers the assignment refuses (F7):** the number came from a local restatement of the eligibility rule, while the assignment uses `buildingStaffingActions.isEligibleIdleWorker` — which also excludes pregnant, imprisoned and construction-crew settlers — and the button renders only in the branch where the owner lists *no* assignable worker, so the count was always a promise the owner contradicted; the count is removed rather than re-derived, taking `idleWorkers`, its `App` memo and an import with it, leaving one definition of who may be assigned. **The minimap's viewport rectangle ignored the canvas (F6):** `world.width / zoom * scaleX * 0.5` collapses to `W / (2 * zoom)`, but the renderer's contract is that the visible span is the canvas divided by the zoom (`worldToScreen` centres on `cw / 2`), so the box was the wrong width and never followed a resize; `MiniMap` now measures the map canvas, which `GameMapStage` already held. **The leadership hint printed a raw fractional year (F11):** it interpolated `getYearsUntilElection`, which is `pendingElectionYear - (year + dayInYear / DAYS_PER_YEAR)` while a vacancy is pending, rendering "merit election in 0.08333333333333333 years"; the owner's `formatElectionDelay` is exported (it already rendered the leadership panel's "3 months") and the hint uses it. **Three strings promised elections every 5 years while the term is 2 (F12):** the Guide entry and the leadership tip, plus a third copy in the in-game roadmap that the audit missed and that contradicted a correct line 74 lines above it in the same panel; all three now interpolate `ELECTION_INTERVAL_YEARS`, so the copy cannot drift again. Two further audit findings were verified but **left open**, because each needs a product ruling rather than a code change: whether a prisoner should still count as homeless in the dashboard council (currently counted as both idle and homeless, since imprisonment clears both residence links) and whether "vs yesterday" should be recomputed to a real day or relabelled (it currently compares `populationHistory` samples 10 ticks — about 3.3 in-game hours — apart). Recorded in `BUG_REPORTS/2026-09-17-armed-demolish-survives-building-switch.md`, `…-fill-workers-count-disagrees-with-the-owner.md`, `…-minimap-viewport-ignores-canvas.md`, `…-election-countdown-prints-a-fraction.md`, `…-election-cadence-copy-says-five-years.md`, `…-prisoners-count-as-idle-and-homeless.md` and `…-vs-yesterday-is-a-ten-tick-sample.md`.

- **Changed: the Progress → Goals panel is scannable, and "Buildings" has one source again** — owner feedback: *"the ui should be easy to read not long lists scrolling"* and *"there can only be one truth one owner"*. **The scroll:** `Progress → Goals` stacked `ValleyChroniclePanel` + `DynastyPanel` + `GoalsPortraitPanel` (which itself held the portrait, "Your path (live)", Challenges and Statistics) into one five-block scroll behind a **non-default** sub-tab — which is why the "👶 Humans Born" tile had never been seen in play. Each block is now a `CollapsibleSection` — the component `VillageTabPanel` (9 sections) and `SelectedBuildingPanel` (4) already use, so this is reuse, not a new pattern. Chronicle, Dynasties, Your path, Challenges and Valley statistics all open **collapsed** with a one-line `subtitle` that stays visible when closed (the component's own design), and "How history sees you" opens expanded; "Your path" carries the strongest trait as a badge/subtitle (`Strongest: Nature`). Verified visually in the browser tier, not just by compile: the panel now renders five one-line rows. **The duplicate truth:** the UI showed **three** different numbers under the label "🏗️ Buildings" — `StatisticsPanel.tsx:24` used the raw `state.buildings.length` (counting rival settlements and half-built sites), `StatisticsPanel.tsx:45` showed `lifetimeStats.totalBuildings` under "Lifetime Records", and `VillageTabPanel.tsx:241` re-applied a hand-written filter. The owner already existed: `WorldState.totalBuildingsCompleted` is incremented on completion (`dailyBuildingEconomy.ts:180`), decremented on demolition (`buildingMaintenanceActions.ts:215`) and recomputed from `(b) => b.completed && b.faction !== 'rival'` on load (`saveLoad.ts:488-490`) — so all three sites now read that one field. The "Lifetime Records" tile is **removed** rather than relabelled: the field decrements on demolition, so it is a current count and was simply in the wrong section (a truthful lifetime "built all time" figure does not exist and would need its own counter). No new helper, no new constant, no save change. Gates: `test:types` 0 · `lint` 0/0 · `build` ok · `npm test` 167 files / 905 tests · `audit:deps:cycles:strict` ok · `test:browser` verdict pass.

- **Fixed: the entire ground layer was invisible — the map rendered as bare void** — reported from play as "rivers are constantly dry" with "on the minimap it looks great", and carried into the 2026-09-16 handover as a missing-atlas-art problem. That diagnosis was **wrong**: `public/sprites/tileset_grass.png` ships (192×336 RGBA, 210 of 252 tile slots non-empty) and all ten water-family tiles `ATLAS_TILES` uses are blue-dominant (all-water id 61 = `rgb(73,85,126)` against grass id 3 = `rgb(127,158,69)`), while the fill sprites Pixi samples are shipped and blue too (`water_deep_fill.png` = `rgb(63,127,166)`, loaded at runtime as 128×128). Instrumenting the three `drawGround` outcomes and reading back tile-centre pixels settled it: the canvas2D boot frame painted correct terrain (grassland `rgb(125,158,79)`, river `rgb(57,120,164)`, beach `rgb(193,191,147)`) while **every Pixi frame painted nothing at all** — grassland, forest, river, shallow water and beach all read exactly `rgb(22,40,61)`, the `VOID_WATER` surround `renderer.ts` lays down before the ground pass. The cause was one missing scene-graph edge: `createPixiState()` built the terrain container and added all six graphics children to it but never called `app.stage.addChild(root)`, and `Application.render()` renders the stage — so Pixi, the **first-choice** ground renderer, composited a fully transparent canvas every frame and the void fill underneath became the only visible ground. Water simply made the fault most obvious; every terrain type was affected, and the minimap stayed correct because it needs no art. The canvas2D fallback, which the 2026-09-16 `USE_PAINTED_ATLAS = false` change had been tuning, only ever ran for the single boot frame while Pixi was the live renderer — which is why that change altered nothing the player could see at the time. (That is no longer true of the tree: the ground now ships through the canvas2D path, so `USE_PAINTED_ATLAS` is load-bearing again — see the renderer entry below.) The browser tier **passed with this fault present** (the frame was neither blank nor dark enough to trip `imageLooksBlank`), so `scripts/browser-smoke.mjs` now measures the share of the void-surround colour family inside the map viewport and fails above 25 % — matched as a family, not by equality, because the closing screen vignette darkens the surround (`rgb(17,37,60)` dominates a real void frame while exact `#16283d` is 0.01 % of it); the first equality-based attempt silently missed the fault. Fail-before evidence: **60.7 % / verdict `fail` / exit 1** with only the stage attachment removed, against **0.96 % / verdict `pass`** with it restored. The same pass latched Pixi's failed-init path: a rejected `app.init()` previously nulled both `terrainState` and `initPromise`, so the not-ready guard never held and each frame built a fresh `Application` and re-attempted WebGL init forever with a parameterless `catch` logging nothing; a `pixiUnavailable` latch now attempts once per session, reports once via `console.warn`, and is cleared only by an explicit `resetPixiTerrain()`. Recorded in `BUG_REPORTS/2026-09-17-pixi-terrain-container-never-attached-to-the-stage.md` and `…-pixi-webgl-init-retried-every-frame.md`; the superseded 2026-09-16 report is marked as such with its two false claims corrected.
- **Changed: the ground paints through the canvas2D layer, not Pixi/WebGL** — owner decision, after the stage fix above finally made the Pixi ground visible for review. It had **never rendered in a shipped build** (its container was never attached to `app.stage`), so its look had never been checked by anyone; once fixed it drew a bright vector river ribbon (`drawRiver(0x174a6d…0x47b7dc…0xb6eff4…)`) over pale, washed-out tile water with a visible square-tile checkerboard — two inconsistent water renderings on the same river, which the owner marked as wrong. `drawGround` now takes the canvas2D path (`buildTerrainCache` + `drawProceduralGround`, which bakes terrain into per-viewport chunks from the fill sprites) behind a documented `USE_PIXI_GROUND = false` constant, mirroring the existing `USE_PAINTED_ATLAS` switch so the decision is one reversible line with its reason attached; `pixiTerrain.ts` stays referenced through `resetPixiTerrain` and can be re-enabled once its water matches the tile water. Three measured effects: water and shoreline are now consistent with the minimap the owner treats as the source of truth; the 50 %-zoom surround changes colour rather than disappearing — measured `rgb(17,37,60)` (void blue) under Pixi against `rgb(7,16,11)` (near-black green) under canvas2D, so the `valley-far-zoom` void reading fell 0.5918 → 0.0034 because that colour left the guard's family test, not because the band went away; and the `game-render` chunk dropped from **633.99 kB to 272.56 kB** (gzip 188.28 → 83.47 kB) because the dead branch constant-folds away — `wilderfolk-terrain` no longer appears in `dist`. The browser tier's "this browser exposes no WebGL at all" precondition is **kept as a gate**: the canvas2D ground does not need WebGL, but `pixiTerrain.ts` remains in the tree behind a one-constant switch, so a WebGL-less browser is still not a representative environment for that tier. (An intermediate version of this change downgraded it to a recorded-but-ungated field; that weakened a check to suit the change and was reverted.) Measured in the built output: the render chunk fell 633.99 → 272.56 kB (gzip 188.28 → 83.47 kB) and **my** Pixi source was tree-shaken — `backgroundAlpha`, `wilderfolk-terrain`, `PixiError`, `biome-bases` and `soft-biome-transitions` each appear 0 times in `dist`, because eliminating `createPixiState` leaves `terrainState` provably null, so `resetPixiTerrain` folds to a no-op. **Correction:** `pixi.js` is *not* fully eliminated — library code still ships unused in `game-render` (`pixi.js/`, `ObservablePoint`, `Application`, `TextureSource` all match). An earlier version of this entry claimed Pixi was "gone from the bundle entirely"; that was wrong, and came from grepping only for my own source strings. Runtime confirms the path never executes: a temporary probe inside `ensurePixiReady` was never entered across a full harness run. What is genuinely dead is the `pixi.js` declaration in `package.json`; removing `pixiTerrain.ts` and its reset call would clear that, but would also remove the option to switch back.
- **Fixed: the camera could not be panned to the map's left and right edges** — reported from play as "if it doesnt fit on screen i just should go to left or right". `clampCameraTarget` derives the allowed camera range from a viewport in pixels and falls back to `window.innerWidth`/`innerHeight`, but the map viewport is the **canvas**, not the window: measured live as **1304×813** inside a **1600×900** window, the difference being the left rail and the right inspector (`w-[18.5rem]` = 296 px, fixed). The keyboard/WASD/arrow and momentum pan loop and the click-to-focus nudge both passed **no** viewport, so on the default Medium map (1200×900 world px) at the default 1.45× zoom the allowed camera x range was `[551.7, 648.3]` — 96.6 world px — instead of `[449.7, 750.3]`, 300.6 px: about a third of the map's width, short by exactly the panel chrome. Drag-to-pan already passed the canvas rect, which is why dragging worked while the keyboard did not. Both paths now pass the canvas rect, and `useKeyboardControls` requires a `canvasRef` in its options interface so the omission cannot recur silently. Recorded in `BUG_REPORTS/2026-09-17-camera-clamp-uses-window-instead-of-canvas.md`.
- **Changed: day/night visual differences are gone** — requested by the owner ("i want day/night visuals gone they are really distracting each 48 second a night is annoying"). The atmosphere overlays were already no-ops (`drawNightAtmosphere`, `drawDayAtmosphere` and `drawNightBuildingGlow`), but two real differences remained and both are removed: the placement-grid major line switched from a dark green to a light slate colour at night (`grid.ts`), and lamps lit up after dark with a warm radial glow and amber head (`decorRender.ts`, reached through `buildings.ts`). No night-driven rendering remains wired — `getNightGlowIntensity` has no callers and `drawScreenVignette` is only ever called with `night = false`. The lamp now draws one constant appearance and its building description no longer promises a night glow. Settlers still go indoors and asleep at night: that is simulation behaviour, not a screen tint. Audio's night mode (`setNightMode`) is deliberately untouched, and is the remaining day/night difference if the owner wants that flattened too.

- **New: families and young settlers can now arrive** — daily immigration used to be adults only (18–55 singles, or a couple). An arriving party is now one of three shapes, rolled in this order: a **lone youth** (10 %, aged 12–17 — works, can be courted, cannot marry), a **married couple** (12 %, with a 40 % chance the wife is already expecting), or a **single adult**; a couple may bring **1–2 children** (60 % chance, each child needing a free slot), who take the family surname, are registered with both parents (`fatherId` / `motherId` / `childrenIds`) and enrol at a staffed school like any native child. A child never arrives alone — the simulation's own orphan path adopts or houses a minor without parents. All tuning lives in one new `Immigration` group in `gameConstants.ts` (adult / youth / child age bands, lone-youth chance, couple chance, pregnancy chance, family-child chance, max children) with the age ladder spelled out beside it, and the arrival notice now reads “A young settler arrived” / “A settler family arrived (N)” instead of always “+N Settlers arrived”. `tests/immigration.composition.test.ts` (7) sweeps 150 seeds per slot budget: all three shapes occur, a child a…6209 tokens truncated…ion.gridSync.test.ts` (2) pin all four; the 360-day run on seed 12345 finishes with totals identical to the pre-fix run, so none of the four is a balance change. Recorded in `BUG_REPORTS/2026-09-16-school-day-credited-from-a-tick-counter.md`, `…-shared-home-friendship-keyed-on-the-workplace.md`, `…-feud-against-a-removed-settler-never-pruned.md` and `…-daily-immigrant-bypasses-the-spatial-grid.md`.

- **Balance — an in-game day is 48 real seconds at 1× again** — `BASE_TICKS_PER_SECOND` had been reverted to `3` by the damaged-revision event, so the shipped "slower baseline pacing" was silently absent: at 1× a day ran in 24 real seconds, and every rationale written against 48 s — the two-year election-term decision, the building-progress ramp, the build-bar comment, `villageLeadership.ts`, and `scripts/probe-day-budget.mts`'s printed real-time table — was off by a factor of two. It is back to `1.5` (0.5× ≈ 96 s, 2× ≈ 24 s, 10× ≈ 4.8 s), the constant is exported, and the missing guard is now `tests/gameLoop.pacingContract.test.ts` (3): a silent revert fails a test instead of passing a fully green gate, which is exactly how this regression survived. Scheduler-only — 72 ticks/day, saved `tick` values, the worker protocol and every simulation cadence are unchanged, and no save migrates. Recorded in `BUG_REPORTS/2026-09-16-baseline-pacing-reverted-to-24s-day.md`.

- **Simulation rolls stopped falling back to raw `Math.random`** — ten default parameters (`rng: () => number = Math.random`) still let a rule run on the host's global RNG: four in `simulation/humanRelationships.ts` (schoolyard gossip, schoolyard bonds, youth love, and the **amicable divorce**), four in `moonHowler.ts` (rite outcome, new-moon curse, church cures, the cycle), `rivalProfiles.selectRivalDailyAction`, and `frontierCombat.rollRivalOutgoingRaidResponse`. Every production caller omitted the argument, so a rival's daily decision, a rival's answer to a raid, and a settler's no-scandal divorce drew from the **global** `Math.random` instead of an owner stream — `worldGen` does install a seeded `__global__` stream for a new world, but that override deliberately backs off when something already replaced `Math.random` (a test spy, a host patch), and either way the draws stayed outside the per-domain streams: not owner-scoped, not restored per domain, and native and irreproducible whenever the override was missing. Each default is now its owner stream (`getSimRng('humanRelationships' | 'moonHowler' | 'rivalProfiles' | 'frontierCombat')`, the pattern the Moon Howler production path and `nameLoader` already used), and the injectable parameter is unchanged, so tests still force an outcome by passing `() => 0`. `tests/simRng.seededDefaults.test.ts` (5) pins two of the defaults to their owner stream, shows a replaced global `Math.random` cannot steer them, and keeps `Math.random(` out of every file under `src/` except `simRng.ts`, which owns the seeded global override — `worldGen`'s `nativeRandom()` map-seed draw stays deliberately native. Recorded in `BUG_REPORTS/2026-09-16-simulation-rolls-fall-back-to-raw-math-random.md`; roadmap **T3** no longer has a raw fallback to migrate.

- **Fixed: the caught-in-the-act affair path was unreachable, so no scandal could become a feud** — the only certain exposure route (a spouse walking in on the pair) can only happen at the cheater's own home, and both `isValidAffairTrystSite` and the two `humanTick` encounter guards treated that home as off limits, so the tryst site and the walk-in site were the same place and each rule excluded it. The same predicate counted a spouse who merely *should* be home as a walk-in, while the exposure roll sets `chance = 1` for that flag — so had the site ever been selectable, every home tryst would have been an automatic divorce rather than a witnessed catch. An **empty** marital home is now a valid tryst site (refused only when the spouse is within the same 22 px `AFFAIR_SPOUSE_BLOCK_RADIUS` the other affair gates use), the walk-in requires the spouse to be physically there inside the 55 px arrival window, `isMaritalHomeOccupiedBySpouse` replaces `isAtMaritalHome` in both guards, and `wouldWalkInOnMaritalAffair` drops the "due home" test along with the `hourOfDay` argument of `tryExposeCaughtAffair` / `tryExposeCaughtAffairForPair`. A catch is a catch again: scandal, divorce, and — through `startFeud`, whose only production caller is the caught-cheater divorce — a feud on both sides. `tests/affairCaught.reachability.test.ts` (8) drives the real rule and the real tick, including the control that nothing is caught when the spouse is nowhere near. Same-seed A/B (seed 12345, fix off → on): caught scandals 21 → 21, divorces 38 → 39, affairs 54 → 39, exposures 89 → 91, settlers 73 → 74 — the rule is coherent but the drama is unchanged, because the rendezvous still sends a pair to the **paramour's** residence and so rarely visits the cheater's home; that gap is recorded as an open roadmap item. Recorded in `BUG_REPORTS/2026-09-16-caught-in-the-act-affair-route-unreachable.md`.

- **Fixed: loading a save rebuilt the valley at 1/100 scale, so the colony looked lost** — reported from play as “the savegame failed loading”, with the save attached. The world data was intact (`_version 0.6.4`, 1 202 entities, 290 humans, 102 buildings, tick 13 542); the bug was the map. A save stores the valley compactly and regenerates the terrain on load, and `WorldMap.width/height` are the **tile** grid while `generateWorldMap(width, height, …)` takes **pixels** — the tile counts were passed straight through, so a 1600×1200 px colony came back as a 160×120 px strip (16×12 tiles, `tileSize` reading 100 px instead of 10) with **1197 of its 1202 entities outside the map**. Nothing threw, which is why it presented as a failed load. `restoreWorldMapFromSave` now converts tiles → pixels (`× TERRAIN_TILE_SIZE`), and the attached Large-map save restores at full size with 0 entities off-map and the terrain identical tile for tile. Recorded in `BUG_REPORTS/2026-09-16-compact-save-restores-valley-at-wrong-scale.md`; `tests/saveWorldMap.compact.test.ts` (3) pins preset, default and custom-sized maps, and `tests/workerBoundary.closure.test.ts` now asserts `worldMap` explicitly — the key loop could not see it, because a compact map is not one of `WORLD_STATE_SAVE_KEYS`.
- **Fixed: a refused save now says why** — every load failure used to collapse into a guessed message (“file may be corrupted” on one path, “Save from a different build” on the other) with the real cause only in the console, which is exactly why the report above had to be diagnosed outside the browser. `parseSaveJson` now returns a `reason` (`empty` / `unreadable` / `malformed` / `version-mismatch`) with a `detail` carrying both versions, `describeSaveReadFailure` turns it into one precise sentence, and both Load paths (browser slot and file) show that instead of a guess. `tests/saveRead.failureReason.test.ts` (4) covers the four causes. `scripts/inspect-save.mts` was added alongside it to run a sent-in save through the real load path and report why it fails.

- **New: a school shows which children are in it** — the player could staff a School (capacity 10) but never see who was enrolled, because attendance is deliberately not stored: every tick each player child walks to the nearest **staffed** school with a free seat and seats are handed out in world order through a per-tick reservation map (`humanTick`’s `schoolReserved`). The building inspector now shows **Pupils n/10** with each child’s name, whether they are **in class** right now (physically inside during class hours) or merely enrolled, their education tier, a ⚠️ when the classroom is full, and a specific empty hint that distinguishes “no teacher assigned” from “no pupils yet”. The list comes from `buildSchoolRosters` / `getSchoolRoster` in `education.ts`, which replays the tick’s own rule through the same `findNearestStaffedSchool` + `SCHOOL_MAX_CHILDREN` accounting — so the panel cannot disagree with where the children actually walk — and `describeSchoolRoster` owns the player-facing strings, following the `describeHotelStatus` / `describeTownHallPerks` convention. `tests/school.roster.test.ts` (6) pins capacity and overflow to a second school, the unstaffed case, that only living player children enrol, the “in class” window, and the exact inspector text. No save field, schema or simulation change: attendance stays derived.

- **Settlers become markers when you zoom out — the village-wide view stops being a crowd** — above `HUMAN_MIN_SCREEN_PX` (30 px) the sprite path stopped shrinking, so at village zoom every settler claimed 30 px of screen plus a contact shadow, a walk frame, a status badge, a speech bubble and often a name plate; at 200+ citizens that is the “crazy mess”. Below the new `HUMAN_SPRITE_MIN_ZOOM` (1.15) each settler is now one small dot drawn in their own class colour — visitors cyan, rivals orange, the leader gold, larger and crowned — and the dot path skips the sprite lookup, walk frame, shadow, bob, badge, bubble and label, so the frame cost falls with the noise. The threshold sits between the zoom presets on purpose: 0.5 / 0.75 / 1.0 show dots, 1.25× and closer show people. A **selected** settler always keeps the full sprite (and their ring), so the inspector keeps pointing at somebody, and the entity-layer cache already invalidates on any zoom change, so crossing the threshold rebuilds the layer. Awake night-goers are unaffected, and this composes with the sleep rule above: after dark the map holds only the people who are actually out. `tests/humanSprites.zoomMarker.test.ts` (4) pins the switch at every preset, the selection exemption, the marker size bounds and the per-class colours, and the browser acceptance harness gained a **far-zoom pass** (`scripts/browser-smoke.mjs` sets the 50% preset, captures `valley-far-zoom.png`, then restores `CAMERA_ZOOM_DEFAULT`) so the marker path is exercised in the real bundle — it reported the frame painted (3 960 distinct colours, not blank) with 0 console errors. Frame-rate gain is structural (fewer canvas operations per citizen), not yet measured on a 200-citizen colony.

- **Fixed: settlers talked — and floated a speech bubble — while asleep at home** — there is no `sleeping` flag in the simulation; “asleep” is just the night routine leaving a settler near their house, and the ambient-chatter roll in `humanTick` never checked it while the dialogue picker actively pushed `'home'`/`'sleep'` lines at night (`humanChat.ts`), so a sleeper kept a bubble for the whole 2.5 h+ line. One new predicate in the schedule owner — `isAsleepAtHome(human, buildings, hour)` = the night window (`isNightHour`, 20:00–06:00) plus the residency owner’s 55 px proximity rule (`isNearResidence`) — now gates the ambient roll and ends any running ambient chat (`endAmbientHumanChat`; a scripted dialogue session is exempt, so a story beat is never cut mid-line). Because a sleeper is indoors, the renderer also stops drawing them — body, shadow and bubble — for the night, unless the player has them selected: at 200+ citizens the nightly crowd leaves the map instead of milling about, which is the first slice of the large-village readability work. Awake night-goers (tavern, night shift, visitors, anyone still walking home) are untouched. `tests/humanChat.sleepAtHome.test.ts` (6) pins it, including the control that the same settler does speak away from home on the same tick. Recorded in `BUG_REPORTS/2026-09-16-settlers-talk-and-bubble-while-asleep-at-home.md`.

- **Male settler class ladder — ten characters from the delivered V2 spritesheet** — `public/sprites/new_male_set/V2/Spritesheet_V2_10_males.png` (1536×1024, two rows of five, poorest to richest) is cut into ten tightly cropped RGBA sprites in `public/sprites/new_male_set/`, named for the ladder: **Poor Labourer · Farmhand · Craftsman · Pioneer · Shopkeeper · Clerk · Merchant · Prosperous Farmer · Wealthy Gentry · Aristocrat**. Transparency was verified rather than assumed: the sheet is 56.1% fully transparent with **zero** fully-opaque pixels and transparent borders, and the ten cuts measure exactly like the shipped female art (max alpha 254, mean body alpha ≈246, all four corners alpha 0), so no background removal was needed — `scripts/cut-sprite-sheet.mjs` reproduces the cut, reports per-sprite alpha, and applies the same 6 px padding the female cuts use. The wiring now mirrors the female ladder one-for-one: `PREVIEW_WALK_SHEET_PATHS.male`, `HUMAN_VARIANT_LABELS.male`, the new `HUMAN_MALE_CLASS_COUNT = 10`, and the loader's human-sprite set; male variants are a **weighted social draw** like the female ones, over the single shared `Social.CLASS_LADDER_WEIGHTS` (renamed from `FEMALE_CLASS_WEIGHTS` — one definition serves both ladders), so ~47% of villagers are the bottom two classes and ~1.5% the top two and a gentleman's coat reads as an event the way a grand dress does. The five superseded male files are kept under `new_male_set/legacy/` for rollback (no asset deleted) and the sheet stays as the regeneration source. `tests/humanSprites.maleLadder.test.ts` (3) pins ladder length, on-disk asset existence, the weighted shape for both genders, and out-of-range variant wrapping.

- **Verified: the worker boundary is closed, and now pinned** — an end-to-end audit measured both directions of the host ↔ worker transport by reproducing the real path (`GameWorkerHost.queueFullWorldUpload` / `gameWorker.ts` handlers) including the `postMessage` serialization step: a 87-key world census against the save allow-list, the prep snapshot and the tick delta; a mature-world hand-off that confirms the class-typed runtime caches (`mobileGrid`, `grassGrid`, `treeGrid`, `scentGrid`, `humanSocialGrid`, `adjacency`) are stripped and `entityById` is rebuilt; simRng positions resuming in place from a wire snapshot; 2 880 ticks and three commands pushed through deltas and diffed field by field; a failed-tick rollback compared against the exact pre-tick world; and a worker-authored colony saved, reloaded and compared key by key. **No information loss was found** — the 13 measured differences are all inert: `undefined`-valued key presence at three materialization points, the display world's extra `simRng` snapshot (strictly richer), and four documented load-time normalizations (`paused: true` on load, `ensureFullTradeRoutes`, `seedTutorialSeenForExistingState`, `migrateHumanAges` birth-date backfill, with `age` and every `ENTITY_PERSISTED_FIELDS` value intact). `tests/workerBoundary.closure.test.ts` (5) now pins the closure — delta completeness over 240 ticks, mature-world hand-off, command-delta completeness, exact prep rollback, and save/load field survival with the documented normalizations asserted rather than skipped — and `scripts/worker-boundary-audit.mts` reproduces the measurement and fails only on an unclassified difference. Test- and tooling-only: no `src` file changed.

- **Fixed: the working tree’s gates were red — `npm run build` did not compile** — five errors blocked the production build: `frontierCombat.ts` had lost the closing brace of `launchRaidOnRival` (TS1005), `gameLoop.ts` imported `./simWorker/gameWorkerHost` while the file on disk is `GameWorkerHost.ts` (TS1261), `simRng.ts` carried an unused `WorldState` type import (TS6196), and `moonHowler.ts` plus `worldGen.ts` referenced a `pregnancyDueProgress` member that neither `Entity['moonHowlerSaved']` (`gameTypes.ts`) nor `CreateEntityOptions` (`entityFactory.ts`) declares (TS2561/TS2551). The declaring files carry the older revision, so the repair is on the referencing side: the Moon Howler snapshot keeps the omission the simulation audit already records as an unresolved design question (a cursed pregnant settler returns with the `humanLifecycle` fallback due date), and `worldGen.createImmigrantSettler` keeps relying on `entityFactory`’s constructor guarantee instead of passing a value no option declares. Two `as any` casts on `generateWorldMap` in `saveLoad.ts` were removed as well — both calls match the function’s declared overloads — so Oxlint is back to **0 warnings / 0 errors**. `npm run build`, `npm run test:types`, `npm run lint` (321 files) and `npm test` (143 files / 796 tests) all pass, and the 360-day headless gate (`npm run test:full-year`, seed 12345) completes with its invariants satisfied. Recorded in `BUG_REPORTS/2026-09-16-production-build-red-five-compile-errors.md`.
- **Fixed: the diplomacy militia answer named the wrong requirement** — the `border_dispute` → `militia` gate in `getDiplomacyChoiceEligibility` refused with “Need weapons”, while the L33 contract (and the float `respondToDiplomacyEvent` shows the player) pins “Need spears”; `tests/low-2-events-defense.test.ts` was the only failing case. The sibling “show strength” rule keeps its own wording — it is a different answer and no test or documented contract pins it. Recorded in `BUG_REPORTS/2026-09-16-diplomacy-militia-answer-reports-wrong-block-reason.md`.
- **Fixed: an unharmed autumn herd grew the remembered size** — a herd that left the valley with no losses still wrote `migrationNextHerdSize` (`base + 2`, capped) and announced “they will return fatter next autumn”, so “let them pass” no longer brought back the documented baseline herd (`README.md`, `CHANGELOG.md` “fat as ever”). `tickMigration`’s departure block is back to the single `if (lost > 0)` shrink, which `tests/migration.herds.test.ts` pins; whether an unharmed herd should ever recover a previously shrunk memory stays the design decision the simulation audit left open. Recorded in `BUG_REPORTS/2026-09-16-unharmed-autumn-herd-grows-the-remembered-size.md`.
Warning: truncated output (original token count: 11334)
Total output lines: 60

- **Fixed: boot preloaded a transition overlay the build does not ship** — `preloadAllSprites()` requested `/sprites/terrain/sand_water_overlay.png`, so every boot logged `Asset preload failed — continuing with fallbacks … Failed to load sprite` and `npm run test:browser` failed on that new console error. The sheet is optional by design: `terrainAtlas` gates the bake on `getSprite(SAND_WATER_OVERLAY_PATH) != null`, and `terrainLayerNeedsRebuild` requests exactly one replacement bake when it becomes ready (pinned by `tests/terrainLayer.overlayCache.test.ts`). The art is not in `public/sprites/terrain/` — `ASSET_REGISTER.md` lists only the water fills and `docs/private/terrain-transition-overlay-and-large-cache-2026-08-21.md` authorizes no asset work — so the path is omitted from the preload list with the reason recorded beside it, exactly as the mountain paths already are; restoring it is a one-line change when the sheet ships. Recorded in `BUG_REPORTS/2026-09-16-sand-water-overlay-sprite-missing.md`.
- **Large-file decommissioning — completed slices** — reduced the simulation’s largest god-file responsibilities by extracting building commands from `buildingActions.ts`, daily orchestration from `App.tsx`, daily-system ownership from `tickLayerDaily.ts`, and residency ownership from `residency.ts` into focused modules with compatibility facades where needed.
- **Residency ownership** — completed selection and scoring (`residencySelection.ts`) plus occupant, partner-transition, event/death/recruitment, and import/load reconciliation (`residencyReconciliation.ts`). The `residency.ts` compatibility facade was then **retired**: all nine callers now import the four focused owners directly (`residencyOccupancy.ts`, `householdComposition.ts`, `residencySelection.ts`, `residencyReconciliation.ts`) and `dayCycle.ts` keeps the compatibility re-exports, so no import path or save field changed.
- **Truth and regression coverage** — updated ownership governance and the decommissioning plan, preserved worker-command and save/load boundaries, and validated the completed residency slices with TypeScript, Oxlint, targeted simulation tests, deterministic long-run coverage, and production build checks.
- **Constants — one declared home per number** — `gameConstants.ts` is now the single source of truth, organised into named sections (`Time`, `Human`, `Animal`, `Prison`, `Social`, `Famine`, `ValleyEcology`) and imported by the modules that own the behaviour instead of being restated locally. Every entry states *why* it holds that value, including values that come from playtesting rather than a formula. `docs/CONSTANTS_GUIDELINE.md` records the standard and `docs/plans/constant-centralization-plan.md` tracks the migration; the remaining categories (ecology, settlement, production, world-gen, moon, story) are follow-up slices.
- **Colony larder — one meal rule, one owner** — the meal rule (1 food for 65 energy, hungry settler, meal-check hour) existed twice in `humanTick.ts` with different guards, and only one copy verified that the eater was a player settler. It is now `tryEatColonyMeal()` in `simulation/humanNeeds.ts`, so the player-settler gate belongs to the rule rather than to each call path, and the restore amount is `Human.MEAL_ENERGY_RESTORE`. The same pass extracted the exhaustion-death sequence (`killFromExhaustion()`), the map-edge clamp (`mapBounds.ts`, shared with `tickLayerSystems.ts`), and collapsed a duplicated leisure steer, removing all four `humanTick.ts` self-clones (duplicate scan 62 → 57 clones at default sensitivity, 0 at the project's configured thresholds). Death causes, food arithmetic, cadence, and map-boundary behaviour are unchanged.
- **Elections — the term token now tells the truth** — the scheduled election was named and stored as `decennial` ("every 10 years") long after terms had been shortened to 5 and then to `ELECTION_INTERVAL_YEARS` (2). The token is now `'term'` across the reason type, `ElectionCeremonyState`, and `tryStartTermElectionCeremony()`; the leadership panel's copy and the leadership type comments match the real cadence. Saves written under the old name are migrated on load (`validateVillageLeaderOnLoad` rewrites `decennial` → `term`), so **no save-version bump is required** and existing colonies keep their head of village.
- **Famine desperation — the foot-bite joke** — with the larder genuinely empty, a settler at or below 30% energy may lunge at a neighbour's foot (15% daily attempt, 40% to land). Deliberately **non-lethal**: nobody dies and nobody loses energy, but the victim is not amused, so the pair loses 8 friendship on a miss and 16 when it lands. The event is logged as a scandal, and the Traveling Theatre can stage *The Famine Foot* from it.
- **Prison guard duty — 24-hour coverage with a real consequence** — one staffed guard covers an 8-hour shift, so a completed Prison needs 3 `prison_guard`s for full coverage. While the Prison holds prisoners with coverage short, each unguarded hour carries a 5% escape chance; an escape frees one prisoner early rather than removing them from the colony. New daily owner `prisonGuardDuty.ts` on its own deterministic RNG stream.
- **Leader residency survives marriage changes** — a remarriage or divorce could leave the leader's household stranded outside the manor. `leaderHouse.ts` now runs an idempotent daily `syncLeaderHouseResidency()`: it evicts non-household occupants, moves the leader's household in, re-homes anyone evicted, and writes the change to the chronicle **once** (no repeat events on later days).
- **Leader's House sits on its ground** — the manor's sprite anchor moved `0.97 → 0.836` to match the painted art's base (~91.6% of frame) above its 86 px transparent bottom band, so the building no longer reads as offset from its footprint.
- **Valley ecology parked, not deleted** — the Stable → Strained → Damaged → Collapse ladder is dormant behind `ValleyEcology.ENABLED = false`, because its strain messages gave the player no agency and had no real consequence. While parked, the effective stage always reads `stable`: no transitions, notifications, focus hints, or hidden hunt/farm/illness effects, while wildlife counts and Nature information stay visible. The ladder is kept in code and re-enabling it is a one-flag change. The lumber-mill "nearby tree" yield multiplier was deleted outright (`treeProximity.ts` removed).
- **Female settler class ladder — ten characters** — the ten cut female portraits (Mudlark → Factory Hand → Scullery Maid → Pioneer → Shop Assistant → Governess → Merchant's Wife → Wealthy Gentry → High Society → Aristocrat) are wired as a weighted social ladder: about 47% of village women are the bottom two classes and about 1.5% the top two, so a grand court dress in the wilderness reads as a real event. Male settlers keep their existing eight variants until matching art exists.
- **Dead code and misleading aliases removed** — deleted the dead exports `ASSIGN_PULSES_PER_DAY`, `getTraitDef`, `hasTraits`, and the unused private `spatialGrid.cellIndex()`, dropped the orphaned `Entity`/`TICKS_PER_DAY` imports and the `YearlyStats.population.trees` field, and removed the re-export aliases that made unused names look used. Oxlint reports 0 warnings / 0 errors.
- **Fixed: speed and pause controls reverted on the next command** — choosing 5×, 10×, or 0.5× (or pausing) was undone by the next ordinary action, because every command rebuilt the display world from a deep clone of the worker's last received snapshot, and `speed`/`paused` are fields of that world. The snapshot predates the click (its `setSpeed`/`setPaused` message is still in flight), so the chosen value was silently replaced by the old one and never resent — `mutateWorld` only forwards a control when it changed. The two player-authored controls are now carried across the display rebuild (`carryPresentationControls`), so the choice outranks a stale snapshot while every authoritative simulation field still comes from the worker. Pause had the mirror-image failure (display read "playing" while the worker still ignored ticks). Regression test `tests/gameLoop.speedControl.test.ts` fails with `expected 1 to be 5` when the carry-over is removed.
- **Elections — term rationale recorded** — the reason `ELECTION_INTERVAL_YEARS` is 2 rather than 10 is now documented beside the constant: it is a session-length decision from playtesting, not a lore figure (a day is 48 real seconds at 1×, so a 10-year term spans many sittings at any speed a player sustains, and higher multipliers are nominal because at most `MAX_PIPELINE_DEPTH` = 4 worker ticks can be in flight).
- **Fixed: a jailed leader lost the office** — a scandal arrest stamped the offender's occupation to `settler` with no office guard, and `releasePrisoners()` emptied the prison fields without restoring anything, so a leader could leave prison as a plain settler while still holding `villageLeaderId` (caught by the full-year invariant gate at day 60, root-caused with a temporary per-tick probe to the exact arrest tick). The office now survives both transitions, ordinary work is re-assigned afterwards by the normal assignment layer, and the Moon Howler revert path — which had the same shape, defaulting the occupation to `settler` unless a job slot happened to be free — is hardened the same way. This is a regression fix for the 2026-08-28 leader-occupation report, whose earlier fix only stamped the office at handover and load.
- **Auto-play phase 2 — civic infrastructure** — new step 8 (`decideCivic`) builds the **Town Hall** and then a **Blacksmith**, first copy only and one at a time. The Town Hall is what made the old step 7 (festival) unreachable in practice, and carries taxes, trade, elections, and the scandal buffer; the Blacksmith is what gives the researched forge something to do and what gates the Mine in step 9. Both are research-gated and the gate is not restated — `canPlaceBuilding` refuses a locked building, so the step simply waits until the owner research lands (the placement owner requires the research *node* to be `researched`, not just listed in `unlockedTechs`). Two regression tests cover the build once `forestry_1` is researched and the wait before it.
- **Auto-play now builds the economy instead of idling** — the bot's ladder only ever built Houses and food producers, so it spent its opening wood and gold, `canAfford` then failed for every step, and it sat idle for the rest of the run; nothing in the ladder produced wood, stone, iron, or gold. New step 8 (`decideIndustry`) builds the first **Lumber Mill** when wood drops under 120, a **Quarry** under 60 stone, a **Mine** under 20 iron (only once a Blacksmith stands — there is nothing to forge otherwise) and a **Store** under 80 gold, one at a time, and only when `canAfford` and `canPlaceBuilding` agree, so a research-gated building simply waits its turn. Two regression tests cover the shortage build and the Mine's smith gate.
- **Fixed: notifications never left the screen on their own** — ordinary toasts had no timer, so they only disappeared when the player clicked the ✕ and otherwise piled up on screen; Big News already had a wall-clock auto-dismiss. `useTransientGameFeedback` now schedules one timer per visible notification (`NOTIFICATION_DISPLAY_MS = 12 s`) and dismisses it through the same durable `dismissedNotificationIds` path, without the click feedback a manual dismiss plays. Stale timers are cleared when a notification disappears and on unmount.
- **Fixed: settlers could be named from the 10-name boot fallback** — every naming site (`entityFactory`, `worldGen`, births, immigration) draws from whatever pool is installed *at that moment*, and the loader's eager load-on-import had been removed (so one test could observe the pre-load state), leaving those sites on the embedded fallback until something else called `loadNames()`. The load starts on import again; the explicit `await loadNames()` calls at app boot and in the worker are unchanged, and the loader's own test now imports a fresh module instance and asserts the contract that matters — census pool in, boot/legacy markers upgraded — instead of a transient pre-load state.
- **Fixed: the hunting arrow came out of the building** — a staffed Hunting Spot resolves its kill in the daily economy layer, and that used to emit the hunt visual from `building.x` / `building.y` with `hunterId: building.id`, so the shot read as an automatic tower firing (the defect half that survived the arrow-shape fix in `de98bd6`). The shot now leaves the **live assigned hunter's position**, and an unstaffed Hunting Spot emits nothing at all — kill resolution, damage, reward, and wildlife removal are untouched. Regression test `tests/huntVisuals.origin.test.ts` drives the real `initGame` + `gameTick` path and fails against the old building-anchored emission.
- **Fixed: three child sprites shipped with an opaque pale rectangle** — `child_boy_bakersboy.png`, `child_boy_merchantson.png`, and `child_girl_poorservant.png` were 100 % opaque with a pale matte baked into the pixels, so those children rendered as a pasted rectangle over the terrain. The matte was removed offline (border flood-fill matched to the art's own near-white tone, art-side as the report prescribes — no runtime keying was added): each file now measures 40–59 % transparent with under 0.25 % near-white opaque coverage, and enclosed light details survive. The requested asset-contract test is still missing (the Node test tier has no PNG decoder); how the sprites read over grass/forest/water/snow at play zoom is still a human check.
- **Developer: `npm run build` no longer writes `*.tsbuildinfo` — and no longer hunts for emitted `.js`** — the build ran `tsc -b`, whose up-to-date check looks for each project's *emitted* output, so a `noEmit` project was permanently "out of date because output file 'src/App.js' does not exist" (a full re-check on every run) while the incremental file was dropped beside the tsconfigs — `tsconfig.app.tsbuildinfo` and `tsconfig.node.tsbuildinfo` in the repository root. `build` now runs the two projects the same way `test:types` already runs the test project — `tsc -p tsconfig.app.json --noEmit && tsc -p tsconfig.node.json --noEmit` — with identical coverage and no build-info file at all. The two stray root files were deleted, both configs still point `tsBuildInfoFile` at `node_modules/.cache/` so a manual `tsc -b` cannot litter the root again, and `*.tsbuildinfo` stays in `.gitignore` as a safety net.
- **Mine retune — ores only, and available from day one** — a Mine now extracts **iron or gold**, chosen per mine, and stone is the Quarry's job (the Quarry already produced stone only; the Mine's old `stone` default is gone). The Mine no longer requires the **Deep Mining** research, so a new colony can mine immediately, and it costs **30 wood · 15 stone · 15 gold** (was 40 · 20 · 25). `MINE_ORES` is the single list behind the picker, the worker command union, and the command validator; `mineOreForMode` returns gold only when the player chose it, so a save written while the Mine still had a `stone` mode extracts iron instead of minting gold. The two research labels that would otherwise lie were corrected: **Deep Mining** now reads "Quarry yield +20%" (it never unlocked the Mine again) and **Refining** reads "Mine output +30% · unlocks Iron Pickaxes forge order".
- **Fixed: the build was red — `assignResident` did not match its owner** — the working tree added a worker command `{ op: 'assignResident'; buildingId; humanId }` routed to `assignResidentToBuilding(...)`, but that residency owner takes only a building id (it re-runs *automatic* assignment; settlers pick homes themselves) and the main-thread route calls it two-argument. With no sender anywhere setting `humanId`, the command now matches its owner: the project typecheck exits 0 again. A future per-resident "assign this settler" action belongs in the residency owner first.
- **Fixed: the camera clamp showed an empty ring around the world again** — `viewState.clampCameraTarget` gained a `viewportW !== worldW` guard and a 5% margin, so a viewport exactly the size of the world skipped the viewport-aware branch (cap `worldW`, ring visible) and the overscroll allowance was 2.5× the documented value. The branch is now taken whenever a viewport is supplied, and the margin is back to the documented 2%; the three `tests/cameraClamp.viewport.test.ts` regression cases are green.
- **Fixed: the name loader started a file read as an import side effect** — `nameLoader.ts` ended with a module-level `loadNames()`, so importing it for any reason began an async disk/fetch load and raced the boot-fallback contract (a timing-dependent red in `tests/nameLoader.poolUpgrade.test.ts`). Removed: `App.tsx` (`Promise.all([preloadAllSprites(), loadNames(), …])` and the pre-`initGame` await) and `gameWorker.ts` already load names explicitly.
- **Tests: two contracts re-pinned to the implementations they cover** — `pathfinding.test.ts` now asserts the deliberate endpoint snapping (a blocked start or goal resolves to the walkable tile beside it, and a genuinely unreachable goal still returns `null`) instead of the old fail-outright contract, and `humanMovement.ts` again includes both endpoint tiles in the *no-entity* `commutePathCacheKey` fallback, so different commutes cannot collide while the per-entity key keeps its tile-stable behaviour for the sole caller.
- **Auto-play builds the Leader's House first** — the bot's first colony act is now the **free** Leader's House (`BUILDING_CONFIGS.LeaderHouse.cost` is all zeroes and the building is unique), which world generation never places, so a fresh colony gets its official residence before staffing, housing, or food. Cards are still answered…2334 tokens truncated…rtship is a one-day process** — the base courtship rate is 4 per in-game **hour** (`PER_TICK_RATE_SCALE = 1/TICKS_PER_HOUR`), i.e. 96 per 72-tick day against the 100 needed to marry, and there was no cooldown after a divorce, so a settler could divorce and remarry within two days. (The "~96–144/day" figure this entry used to quote was unreliable in both directions: 96 is only reached while a pair stays within 10 units on every tick — otherwise they chase and gain nothing — while the festival/performers/cohabitation/trait multipliers the range ignored can push the rate past 13 per tick, so the fast case is ~2 in-game hours, not a day.) Resolved 2026-09-17: the church is out of the formula, work-shift courting is cut to 15 %, and a 1-day courtship cooldown now applies — see the entry above and `BUG_REPORTS/2026-09-17-church-accelerates-courtship.md`.
- **Private bug records preserved** — reproducible defects found in this working tree (leader remarriage residency, Leader's House anchor, duplicated larder rule, stale election token, speed/pause revert, broken full-year gate, conception logged as a birth, jailed leader losing office, and the four missing mountain sprite paths) each have a local record under `BUG_REPORTS/` with root cause, fix, regression test, and save/migration impact. Three remain open and are documented as such: the three child sprites without an alpha channel, the Hunting Spot arrow still emitted from the building, and the unshipped `/sprites/mountains/*.png` art (found by the new browser tier).
- **Browser acceptance harness — a test tier the project did not have** — every existing check runs in Node (`vitest`, `tsc`, `oxlint`), so nothing could see the Pixi/WebGL terrain, the real DOM, real fonts, the viewport, or the module worker — and two of the three open defect records are pure presentation defects. `scripts/browser-smoke.mjs` now boots the **production build** in a real Chrome (the one already installed; **zero new dependencies** — Node's `fetch`, `WebSocket` and `zlib` plus the Chrome DevTools Protocol), walks the real player path (intro → "Settle the valley"), dismisses the Quick-start overlay, proves the freeze lifts, captures labelled screenshots plus a JSON report, surfaces the browser's own console errors, page exceptions, failed requests and 4xx/5xx responses, and decodes the PNGs itself to say whether the valley actually painted. It fails the run on anything new, and exits non-zero, so it gates like `npm test`. Measured on the real build: WebGL2 present (`ANGLE … D3D11`), 3 300–3 500 distinct sampled colours, HUD clock advancing `09:00 → 11:00` unprompted.
- **New defect found by the browser tier** — the first five runs reported one console error on every boot: `Failed to load sprite: /sprites/mountains/45.png`. `public/sprites/mountains/` does not exist, yet `spriteLoader.ts` preloads four directional mountain paths and `terrainLayer.ts` stamps them, so the game asks for art it does not ship and falls back silently. Recorded as `BUG_REPORTS/2026-09-10-mountain-sprites-missing.md` (open — the fix depends on whether the art is coming or abandoned), and listed in the harness's `KNOWN_CONSOLE_ERRORS` so the gate is green while the defect stays visible as `knownConsoleErrors`.
- **Determinism limit measured, not assumed** — a screenshot baseline is the obvious first idea and it does not work here: the shipping UI generates a random map every run (`worldGen.initGame`: `seed ?? Math.floor(Math.random() * 1_000_000)`, and `MapSetupScreen` never offers a seed). The harness therefore installs a deterministic PRNG before app scripts run to pin the **map layout**, and measures what is left: two same-seed runs drift **30.3 %** of sampled pixels over the full frame (water shimmer, foliage, camera easing) but only **0.5 %** over the HUD strip — so the baseline gate is region-scoped to the HUD and the full-frame number is reported as information. Pinning the map is also not pinning the colony: `nameLoader.ts:99` still draws settler names from the global `Math.random` stream, so two same-seed runs produced different village-head names (Jude Shah vs Paul Roach) — direct evidence for roadmap **T3**, whose job is exactly to move the remaining modules onto `simRng` owner streams.
- **Evaluation recorded** — `docs/plans/browser-testing-evaluation.md` answers the "is modern-web.dev something for us?" question with measurements: the *browser tier* is worth adopting, the *runner* (`@web/test-runner`) is not, because Vitest already is the Vite-native runner and a second one would duplicate config, module pipelines, coverage and mocking for no gain. The doc lists five slices (B1 smoke/console truth, B2 screenshot evidence, B3 viewport/DPI matrix, B4 worker-in-browser, B5 per-scene fixtures), the measured findings, the costs, and the honest limits of what the harness does not yet drive.
- **Auto-play phase 3 — the rest of the player action surface** — the bot's ladder grew from nine steps to seventeen so Auto-play can carry a normal game end to end, and every new step retires itself (already repaired, already queued, already set, nobody eligible) so nothing can monopolise its hourly act. After the existing colony work it now: **repairs** the worst-damaged completed player building below 80 % health (`decideRepairs`, priced by the maintenance owner's new `getRepairBuildingEligibility`); **queues forge orders** — iron spears → shields → pickaxes — for a staffed Blacksmith, gated on the forge owner's existing `getForgeBlockReason`, so research, the forge chain, a busy smith, an already-forged order and the iron cost stay the owner's call; **tunes buildings** (`decideBuildingTuning` — the Mine digs gold only while the treasury is under 80 and iron otherwise, the Hunting Spot keeps `auto` unless food is short and then takes deer, and the Workshop runs the richest recipe `canAffordWorkshopRecipe` allows); **recruits a settler** (`decideRecruitment` — one morning window a day at in-game hour 9, and only with two spare assignable beds, nobody homeless, a five-day larder and the new `getRecruitSettlerEligibility`); **works its visitors** (`decideVisitorRelations` — one audience per visit, the smith's deliver quest once the goods are in store, then a trade priced by the new `getVisitorTradeEligibility`); **fills manual workplaces** (`decideManualStaffing` — one explicit `assignWorker` for a Church/Prison/Barracks/School/Town Hall with an open slot and an idle adult, never a blanket `autoStaffWorkers`); **keeps the colony up** (`decideUpkeep` — expanding a standing home when settlers are homeless with no plot left to build on, and taming a creature a Taming Post can reach from a five-day larder); and **manages its neighbours** (`decideRivalRelations` — a food gift to a tense rival, then a truce, then an open trade route, and a raid only against a tense rival holding three times the march provisions, so the bot is not a warmonger). No game rule is restated in the bot: four owner modules gained the eligibility helper it needed (`getRepairBuildingEligibility` + `getBuildingUpgradeEligibility`, `getRecruitSettlerEligibility` + `getTameEntityEligibility`, `getVisitorTradeEligibility` + `getRivalGiftEligibility` + `getPeaceTreatyEligibility`, `canEstablishTradeRoute`), each mirroring `getRaidChoiceEligibility`, and each owner's own resolver now applies it, so a command the bot proposes is a command the owner accepts. **Behaviour change:** a manual workplace with a free slot is now staffed by the bot — "manual workplaces stay the player's call" still keeps *generic auto-staffing* out of them, and the bot is the player making that call explicitly. Deliberately not done: **road chains** (`placeStripChain` — no owner exposes a rule for where a corridor should run, and the only road owner validates a player-dragged corridor) and **move-out** (see the open defect below). Tuning lives in `gameConstants.VirtualPlayer`; 21 regression tests were added to `tests/virtualPlayer.test.ts` (48 total), and the repair, forge-order and manual-staffing tests were each proved load-bearing by disabling that step and watching the test fail.
- **Known behaviour: `moveOutOfFamilyHome` does nothing** — the player-facing move-out command accepts a valid grown child and moves the household into an empty house, and then the *same call's* residency reconciliation moves them straight back: `buildHousingUnits`/`collectOwnHousehold` keep an adult child inside their parent's `childrenIds` housing unit, so the split family fails `isFamilyHousingValid` and the convergence loop re-homes the unit together. Measured: `tryMoveOutOfFamilyHome(child, humans, residences)` returns `true` with the child in house 3, and the following `assignMissingResidences(humans, buildings, entities)` puts them back in the mother's house 1. Because the effect cannot stick, Auto-play does **not** propose a move-out (it would burn an in-game hour every hour until something else changed); recorded as `BUG_REPORTS/2026-09-13-move-out-reverted-by-residency-reconciliation.md` (resolved in this working tree — the manual button and command were deleted; see the move-out removal entry below).
- **Manual move-out removed — the residency owner already owns that behaviour** — the Settler Inspector's **Move to own home (18+)** button, its `onMoveOut` prop, the `moveOutOfFamilyHome` worker command (union member, `WORKER_COMMAND_OPS` entry, validator case, and route case) and the `buildingResidencyActions.moveOutOfFamilyHome` owner — plus its `buildingActions.ts` and `gameEngine.ts` compatibility re-exports — are deleted. Housing is fully automatic: the residency owner's `assignMissingResidences` runs every day from `tickLayerAssign.ts` and `dailyPopulation.ts` and already rebalances adult children out of the family home whenever an empty house is free (`rebalanceAdultChildrenFromFamilyHomeWhenEmptyAvailable`) plus a 24-pass convergence loop, so the manual command was a second, conflicting path that the same call's reconciliation undid inside the command and could never stick. The shared rules the automatic path needs stay exactly where they are: `residencySelection.canMoveOutOfFamilyHome` and `tryMoveOutOfFamilyHome` are unchanged, `dayCycle.ts` keeps its `tryMoveOutOfFamilyHome` compatibility re-export, no save field was written, and Auto-play still proposes nothing here — its `decideUpkeep` doc now records that housing is automatic instead of citing a deleted command. `BUG_REPORTS/2026-09-13-move-out-reverted-by-residency-reconciliation.md` is resolved by removing the manual surface, with the original diagnosis kept as history.
- **Auto-play parity — the bot can now do everything a player can** — the ladder grew from 17 steps to 23, closing the remaining command gap so Auto-play can be watched playing a normal game end to end. New visible acts: it **sets its own staffing mode** (a manual workplace whose crew the player placed is marked `manual` so a blanket auto-staff can never rearrange it; an empty workplace still holding a stale `manual` flag is released back to `auto`; a working workplace the player deliberately runs manually is left alone), **restores the colony work day** to the owner's standard 07:00–16:00 whenever it differs (no season rule invented — the owner models none), **keeps venue hours** on the owners' defaults (tavern 17:00–23:00, hotel 06:00–22:00) once that venue actually stands, **releases the least skilled hand** from a workplace holding more settlers than its posts (a surplus auto-staffing never creates, one release per act so the crew ends exactly at its cap), **lays a short road chain** (up to 12 tiles) from the village centre to a production building that stands at least a real walk away and has no road, routing along the game's own A* corridor (`getPathGrid`/`findPath`, which already treats buildings as blocked) and emitting only tiles the placement owner validated, with 200 wood kept back so paving never outranks real needs, and **clears room by demolishing** one empty duplicate outbuilding when the village is genuinely boxed in (homeless settlers, no free bed, no legal plot left) — never a home, never a unique building. Rival and visitor agency is complete: it **welcomes** a refugee camp from a deep larder with beds free, **screens** one it can merely feed, and never turns families away on its own initiative; it **parades the militia** past a tense neighbour when there is no food to gift but spears to show, and **signs a trade pact** for lasting friendship when a treaty is out of reach. Every step is gated on the owner's own rule — `getShowStrengthEligibility`, `getRivalTradePactEligibility` and `getRefugeeChoiceEligibility` were added to `groupEvents.ts` (mirroring `getRaidChoiceEligibility`) and their resolvers now apply them — so the bot can never spend an in-game hour on an action an owner would refuse; 34 of the 40 player commands are implemented and the remaining 6 are deliberately excluded (debug spawn, locked-building feedback, the scripted tutorial, and the inert automatic-housing pair). Tuning stayed in `gameConstants.VirtualPlayer`; 11 regression tests were added to `tests/virtualPlayer.test.ts` (59 total), and the staffing-mode, surplus-crew and road steps were each proved load-bearing by disabling them and watching their tests fail.
- **Buildings no longer cost their own product — the bootstrap rule** — four producers charged the very material they exist to supply: the Lumber Mill 35 wood, the Quarry 10 stone, and both the **Mine** (15 gold) and the **Store** (15 gold, whose own description is “Generates gold.”). A colony at 0 of a material could therefore not build its way back, and a measured 30-day auto-play run sat at 0 gold for eleven consecutive days — unable to raise either the Store that earns gold or the Mine. All four now charge only materials another producer makes: Lumber Mill `30 stone`, Quarry `30 wood`, Mine `35 wood + 25 stone`, Store `35 wood + 20 stone`. The timber and stone pair is deliberate — the Lumber Mill is paid in stone and the Quarry in wood, so either material alone can start the other. `tests/buildingCosts.bootstrap.test.ts` pins the invariant for every bootstrap producer.
- **Feeding and housing no longer depend on gold** — the Farm, Greenhouse, Fishing Spot, Hunting Spot and the House dropped their gold cost (5–15), because gold is the one material a colony can be *completely* out of and nothing else makes it early. The 5-gold House was the direct cause of the worst stretch in that measured run: three settlers homeless for ten days while research and recruiters had spent the treasury. Housing and food are survival, so they are paid in the materials a colony can always produce.
- **Trade routes can buy materials with coin** — every route exported materials *for* gold (Riverdale’s wood and food, Granite Reach’s stone), so coin could never become timber, and a colony with money and no materials had no way back. Three purchase routes were added: **Timberland Traders** (25 gold → 60 wood, **no reputation required**, so it is available on day one), **Stonefall Traders** (30 gold → 45 stone) and **Greenfields Traders** (35 gold → 60 food). `canEstablishTradeRoute` also lets a *purchase* route skip the Market requirement, since a Market costs 50 wood and 20 stone — exactly what the colony that needs this route does not have; export routes still require their Market. `ensureFullTradeRoutes` merges the new routes into existing saves, and `tests/tradeRoutes.bootstrap.test.ts` covers the lot.
- **New colonies start with 30 iron** — iron is the only material nothing a colony builds costs (its single sink is the Blacksmith’s forge orders, 10–40 each) and only the Mine produces it, so a new colony is handed one of the cheaper orders’ worth in `worldGen.initGame`. Saves written before iron existed keep the 0 they were backfilled with, so no existing colony is gifted it.
- **Auto-play (dev builds only) — five rule repairs and the wiring fix** — the in-app bot now: builds a food producer when the colony owns none, so it can no longer research “Advanced Farming” (`farm_yield ×1.2`, unlocks the Greenhouse) before owning a farm; **researches the gate behind the building it wants** instead of the first node in the game’s node list, which opens with the Agriculture chain — so it used to grind `agriculture_1 → _2 → …` and never reach `forestry_1`, the Blacksmith’s gate, while the civic step kept asking for a Blacksmith it could not place (the 30-day probe now researches Carpentry and raises the Blacksmith); proposes the Mine without waiting for a Blacksmith, a precondition the game itself does not have; digs **iron** while iron is short rather than gold, because the old rule keyed only on the treasury and a colony with 0 iron dug gold indefinitely; and asks the staffing question the command it issues actually answers — idle settlers, not the manual path’s donor transfer — which ended a loop in which 192 of 205 hourly acts were one no-op command with every later step queued behind it. The driving hook is keyed on `world.tick` instead of the world object (the loop mutates one `WorldState` in place, so the effect never re-ran and the button genuinely did nothing), and the status line next to the toggle is no longer hidden below a 640 px window.
- **Verification (auto-play and bootstrap balance pass)** — `tsc -b` exits 0; Oxlint reports 0 warnings / 0 errors across 320 files; the full local suite passes at 102 files / 583 tests; and the 30-day auto-play probe over one seed improved from eleven consecutive days at 0 gold with ten days of homeless settlers to a run where gold never idled for a day, homelessness cleared within a day, the Store stood from day 10 earning gold, and a second Farm was raised as the larder tightened.
Warning: truncated output (original token count: 15730)
Total output lines: 60

- **Seedless randomness removed from the whole source tree** — every `Math.random()` call site in `src/` (286 of them, across 32 files: relationship and conception rolls, births, immigration, festivals, disasters, hunting, raids, rivals, wild grass, moon howlers, hospital and town-hall chatter, wildlife spawns, particles, weather, the intro, audio cues and screen shake) now draws from a named `simRng` owner stream, so the same seed and tick produce the same run. Decision gates that key an entity's fate are **stateless** — `personDayRoll(id, tick, salt)` where the file already used it, `seededRandomForRun('<domain>:<id>:<tick>')` otherwise — so a settler's conception, death, divorce, or a shot's outcome can no longer change because an unrelated system drew first; sequences inside one operation use `getSimRng('<module>')`, resolved per call because `setSimSeed` clears the cached streams. Presentation and audio draw from their own owners (`weatherFx`, `introScreen`, `juiceEffects`, `ambientAudio`, `sfx`, `rendererShake`), so they can never perturb a simulation stream. Two exceptions are deliberate and documented in code: `simRng`'s own `NATIVE_MATH_RANDOM` capture, and `nativeRandom()` — the host's real `Math.random` — which `worldGen.initGame` uses to pick a **new game's** seed, because drawing that through `Math.random` after a seed was installed took it from the previous game's stream, so a second new game in one session was not fresh. Tests that forced randomised branches by stubbing `Math.random` (`humanLifecycle`, `conceptionEvent.labelling`, `relationshipDiagnostics`, `affair.cadence`) now choose the **tick or day** whose real seeded roll takes that branch, so they exercise the production roll instead of a mock.
- **Fixed: the simulation worker and loaded saves now use the colony seed** — `setSimSeed` / `enableSeededGlobalRandom` were called only by `initGame`, so a realm that *received* a world never adopted its seed: the simulation worker is a separate realm whose `simRng` state began at the module default of seed 1, and the load path re-seeded nothing at all, so a loaded colony kept whatever seed the game created earlier in that page had used. Every `getSimRng(owner)` / `seededRandomForRun()` draw in those realms therefore came from the wrong stream (the worker ignored the map seed entirely, and two different seeds shared one set of streams). New `simRng.adoptSimSeedFromWorld()` is called by `gameWorker.resetWorkerSession` (init, import and world sync) and by `saveLoad.loadGameFromParsed`; `tests/simSeed.adoption.test.ts` proves it, including a real save round-trip that returns to the file's seed rather than the previous game's (which is exactly how the bug was measured: seed 4 instead of 31337), and `tests/gameWorker.seed.test.ts` drives the real worker module through a real `init` and `importSave` message to prove the realm adopted the seed and re-seeded on a swapped world.
- **Verification** — TypeScript (`tsc -b`), Oxlint (0 warnings / 0 errors), production build, and the full local suite (95 files / 507 tests) all pass; `npm run test:full-year` completes 360 days with the leader invariant satisfied and now reconciles births exactly (seed 12345: 30 deliveries, 30 `'birth'` events, 24 `'conception'` events — the 54 birth-typed events of the same-seed run before the fix were 30 deliveries plus exactly those 24 expectations); `npm run test:browser` passes against the production build; the duplicate-code scan reports 0 clones at the project's configured thresholds.
- **Scope note** — `humanTick.ts` remains an active follow-up decommissioning track; its remaining adult leisure, realtime social-runtime, work-boundary review, and coordinator-reduction slices are not included in this 6.4.1 entry.
- **Docs corrected — youth love begins at 12, as the code already did** — the youth-love minimum age was moved to 12 in `humanRelationships.ts` (`YOUTH_LOVE_MIN_AGE`; the upper bound is unchanged at `HUMAN_MOVE_OUT_MIN_AGE` = 18), but the governing documents still described the older age-14 gate, so an audit reported the constant as an invariant violation. The **documents** were the stale artifact and are now corrected to match the intended behaviour: `SIMULATION_AUTHORITY.md` §3 (the ownership row) and §5 (the youth-love invariant), `YOUTH_LOVE_FEATURE.md` (the age timeline, the start-eligibility age row, the daily age-protection step, and the automated-coverage row) and the README feature table. Fertility and the youth-conception gate are untouched and still begin at **14**, so the age-14 conception wording in the authority document remains correct. No code, save, or migration change — [the audit's H11 finding is withdrawn as intended behaviour](docs/BUG_REPORTS/2026-09-13-youth-love-min-age-12-lets-12-13-year-olds-enter-youth-lov.md).
- **Fixed: a failed worker tick did not roll back the year-rollover and stats fields** — the worker takes a `SimPrepKeys` backup before every tick and undoes it when a layer throws (`gameWorker.ts`), then the host gives up on the worker and re-runs that same tick on the main thread (`fallbackFromWorker`). `yearlyStats`, `lifetimeStats` and `populationHistory` were missing from that payload, so a failed year-boundary tick left them advanced and the retried tick advanced them **again**: the closing year appeared twice in `yearlyStats` (permanently — `recordYearlyStats` appends without a per-year guard, the duplicate then becomes the next year's baseline, and both are persisted) and `lifetimeStats.totalMarriages` / `totalBuildingsUpgraded` double-counted, since `updateLifetimeStats` uses `+=` for those two while the born/died counters are recomputed from the array and therefore self-healed. All three fields are now in the payload and deep-cloned with `structuredClone`, because the tick mutates nested objects (`lifetimeStats.totalResourcesGathered`, yearly `population`/`births`/`resources`) and a shallow copy would leave the backup aliasing live state. New `tests/simPrep.rollbackClosure.test.ts` (3) drives a real `gameTick` at the production year boundary and asserts the rollback restores all three, plus a closure test that poisons every payload key in turn so a payload that claims a field its applier ignores cannot pass; recorded in `BUG_REPORTS/2026-09-13-worker-tick-rollback-leaves-stats.md`. No save-format or migration change — a pre-existing duplicate is left as history.
- **Age rules now describe one relationship route per age band (youth conception from 12, affairs 18+)** — youth love already began at 12 while the conception gate still started at 14 and an affair could take a 16–17-year-old paramour, so three age rules disagreed. They now form one ladder. **Youth conception** admits 12 and 13: `HUMAN_FERTILITY_START` is 12 (it is the same threshold that opens youth love) and `YOUTH_CONCEPTION_MULTIPLIERS` gained `12: 0.25` and `13: 0.25` — the base value 14 already used — while 14–17 keep their rebalanced multipliers (0.25 / 0.35 / 0.50 / 0.70), so a 12-year-old conceives at the same reduced rate as a 14-year-old and the nearby adult base chance is still multiplied, never replaced. **Fertility below 18 is reachable only through the youth gate** by construction: marriage requires `HUMAN_MOVE_OUT_MIN_AGE` = 18 and an affair now requires `Relationship.AFFAIR_MIN_AGE` = **18 on both sides** (`isValidAffairTarget` checks the paramour *and* the cheater, and `tryDailyAffairEncounter` uses the same constant instead of the 16-year courtship age), which also closes the audit's affair-conception finding — an adult could previously conceive with a 16–17-year-old paramour entirely outside the youth gate. Courtship eligibility, marriage, and every other use of `HUMAN_ADULT_MIN_AGE` = 16 are unchanged. Documents aligned: `SIMULATION_AUTHORITY.md` §5 now states fertility begins where youth love begins and adds an **Affair invariants** section (adult-only, establishment-only scandals), the age-14 conception rows in §3/§5 and the README feature table say 12, `YOUTH_LOVE_FEATURE.md` no longer claims youth love cannot lead to pregnancy (it states the reduced gate and the 18+ adult-only systems) and `FERTILITY_AGE14_F1.md` carries a "later amendments" note pointing at the current values while its original table stays as the slice's record. New `tests/youthConception.ageFloor.test.ts` (4: the 12 boundary, 11 still rejected, conception at 12 and 13 with lineage, and rejection for one-sided or absent links) and `tests/affairAge.adultOnly.test.ts` (4: 16/17 paramours and a 17-year-old cheater rejected, 18 accepted, lifespan ceiling intact). No save field, format, or migration change — the earlier row's sentence that fertility and the youth-conception gate are "untouched and still begin at 14" is superseded by this entry.
- **Fixed: tiered combat research no longer stacks into a guaranteed kill** — `researchedEffect(..., 'add')` summed every matching researched node, so Iron Spears (+0.45) plus Iron Swords (+0.55) gave `getCounterAttackChance` exactly **1.0**; `rollCounterAttack` rolls in [0, 0.999] and returns `roll < chance`, so every wolf, fox and Moon Howler that reached a settler died instead of killing them — the 45 %/55 % tiers and the `hasIronSwords ? 0.55 : 0.45` fallback were unreachable. Additive effects are **tiers**: the strongest researched value now applies (`Math.max`), which is the law `frontierCombat.ts` already states ("Weapon/armor tiers replace lower ones — do not stack"). `predator_block` had the same shape (0.35 + 0.6 + 0.72 = 1.67) and was only hidden by its 0.85 cap, which also made its forged-tier branches dead; it now applies the 0.72 scale-mail tier. `tests/combatTierEffects.test.ts` (3) pins both effects and that a counter-attack is still a roll.
- **Fixed: nobody ever graduated from childhood, so the whole education payoff was dead** — the daily age sync wrote `isJuvenile` itself and `humanTick` runs that sync *before* `tryGraduateHumanChild`, whose guard is `isJuvenile && age >= HUMAN_CHILDHOOD_DAYS`; the sync therefore cleared the flag on exactly the tick the age crossed 12, making graduation unsatisfiable. `entity.size`/`speed` stayed at child values and `applyEducationGraduation` — the only writer of `entity.educated` — never ran, so school days never became skill or max-energy bonuses and no settler was ever counted as educated. The sync now updates the calendar age only and the graduation transition owns the flag, firing once per settler. `tests/humanGraduation.education.test.ts` (3) drives the real call order (sync, then graduation with the education callback) and pins that a second tick is a no-op and that a child below the threshold is untouched.
- **Fixed: storage buildings did nothing — `updateStorageCaps` had no caller** — the function, the decision registry and `tests/economyAudit.storageCaps.test.ts` all described the storage formula, but nothing in `src/` called it, so `storageMax` stayed at the world-gen literals (`wood 1000 / stone 500 / food 1000 / gold 2000 / iron 500`) and `foodSpoilageRate` stayed 0.03 for the whole game: Barns (+300 wood, +400 food), Silos (+600 food and the spoilage cut), Wood Storehouses (+800 wood), Stores and Markets (+200 wood/stone, +100 iron) conferred nothing, and the audited gold cap of 20 000 was unreachable. It is now called once per colony day at the head of `tickStaticDaily`, before spoilage, in the same daily pass as `tickBuildingProgress` — so a Barn or Silo finished that day counts that day. `tests/storageCaps.dailyWiring.test.ts` (2) proves it through a real `gameTick` day boundary and against the pure formula. Caps change on purpose: base wood/food 800 and gold 20 000; resources above a new cap are not confiscated, they stop growing.
- **Fixed: trade-caravan carriers were deleted in the tick they spawned** — `spawnCaravan` pushed the carrier into `state.entities` only, but `gameTick` ends every tick by replacing `state.entities` with the `allAlive` snapshot it built from the pre-tick list plus `ctx.newEntities`. A carrier created in the systems layer was therefore dropped immediately, `hasActiveCarrier` saw nothing on the next pulse and restarted the route, and the export goods — deducted at departure — were simply lost. Caravans could never travel. The carrier now leaves through the canonical mid-tick spawn path `pushNewEntity(state, ctx, carrier)` (retained by the rebuild, indexed by id, added to the mobile spatial grid), and `tickTradeCaravans`/`tickLayerSystems` thread `ctx`. `tests/tradeCaravan.carrierRetention.test.ts` (2) covers both the layer call and a full `gameTick`, where the carrier is alive with `caravanLeg === 'outbound'`.
- **Fixed: affair gossip could jail and forcibly divorce an unwitnessed pair** — the daily gossip path chose its exposure reason with `pickAffairExposureReason`, which discarded its arguments and returned `'caught'` on a flat 22 % roll gated only by the existence of a staffed prison. `exposeAffair` treats `'caught'` as reputation −8 **plus arrest of both partners plus `tryDivorceOnCaughtCheater(..., caughtInAct = true)`**, which skips the `isSpouseNearby` gate and forces the divorce — so a pair that was merely gossiped about was jailed and divorced while the Chronicle claimed they were caught. The caught-in-the-act verdict is a spatial decision and already belongs to `tryExposeCaughtAffair`, which requires the spouse (or a walk-in at the marital home) to be present before it can expose anything; the daily gossip path now passes `'rumor'` and `pickAffairExposureReason`/`hasStaffedPrison` are deleted. `tests/affairExposure.rumour.test.ts` (1) sets up an established affair, a staffed prison and distant spouses, and asserts the "Whispers spread about …" rumour, no imprisonment, the marriage intact, reputation still lost and the affair cleared. Expected shift: more rumours, fewer imprisonments and divorces for the same gossip.
- **Fixed: civic petitions paid out every tick instead of once a day** — `resolveCivicPetition` is gated by a **day-stable** roll (`personDayRoll(id, tick, 821 + day)`), but two realtime paths called it every tick a settler or official stood at the hall: the free-time petition helper and `officialHandlePetitioners`. A roll that passed passed for all 72 ticks, so a loitering settler re-ran the whole outcome at tick rate — +0.06 Official skill for every hall occupant per tick, +1 reputation on the "heard" branch until reputation saturated, and food/gold aid spent per tick. Resolution is now the daily owner's alone (`tickTownHallAudiences`): the free-time helper is removed (the walking motive that sends settlers to the hall is untouched) and the on-duty official only greets. `tests/civicPetition.cadence.test.ts` (2) calls the official path twelve times at a hall with no state change, and still sees one daily pulse grant the petition effect.
- **Fixed: every travelling-theatre opening night cancelled the show** — `resolveTravelingTheatre` dispatched on `FLAG_STATUS` alone, but the Opening Night card is pushed without advancing that flag (`tickTravelingTheatre` only stamps `FLAG_STAGE3`), so `correct_story` / `let_legend_grow` / `interrupt` arrived while it still read `preparing` and were routed into `resolveStage2`. That switch has no case for them, so they fell through to `case 'cancel_show': default:` — the show was cancelled, "the troupe leaves offended" was posted, and `resolveStage3` (the +2/+3 "living legend", +1 "honest history" and −1 interruption) was unreachable. The resolver now dispatches on the answered card first, which is unambiguous because the three stages offer disjoint choice ids. `tests/travelingTheatre.stageRouting.test.ts` (3) drives the real offer → script → support → opening-night sequence and pins all three stage-3 outcomes plus an explicit stage-2 cancel.
- **Developer: the full-year gate's starter colony now provisions storage the way the game does** — `scripts/run-full-year.mts` relied on a 100 000-food larder with `foodSpoilageRate = 0`, both of which `updateStorageCaps` now owns, so the gate's colony starved (29 settlers, food 0 for the last third) once the caps went live. The harness builds eight Barn/Silo buildings, fills the larder to the cap the owner computes, and maintains food and wood at each 30-day checkpoint, because the gate tests the social/lifecycle/leadership systems rather than the economy. The 360-day run is healthy again (68 settlers, 30 births, 23 pregnancies, 16 caught scandals, invariants clean).
- **Fixed: the in-game Chronicle froze after a reload in worker mode** — `nextEventLogId` is module state, and a realm that *receives* a world (the simulation worker, or the main thread's optimistic display copy built from a worker snapshot) started it at 1 while the imported log already held ids 1..N. `applySimTickDelta` skips incoming tail entries whose id already exists, so every event that realm logged was silently discarded — the Chronicle stopped updating for hundreds-to-thousands of events while the simulation kept logging, and the display copy could mint ids the worker had already used (duplicate React keys). `logEvent` now derives the next id from the log it is writing to (the log is newest-first, so its head carries the highest id), which makes the allocator correct in any realm with no sync call at all; `tests/eventLog.idMonotonic.test.ts` (3) proves a log imported with ids up to 5000 continues at 5001, that successive writes stay unique and increasing, and that the 2000-entry bound still applies.
- **Fixed: an adult child's move-out was silently undone, and one settler could be claimed by two households** — two defects in `buildHousingUnits`. (1) The fallback unit came from `collectOwnHousehold`, which walks `childrenIds` with **no age filter**: for a parent whose children had all grown up it spanned the parents' house and the adult child's house, which can nev…6730 tokens truncated… must be at work, but `goWorkTime` was only true *inside* the shift, so the walk ate the start of it. `workSchedule` gained `WORK_COMMUTE_LEAD_HOURS = 1` / `isOnWorkCommuteHours`, and the work-commute branch leaves on `goWorkTime || onWorkCommuteHours`; the shift itself (work ticks, social gating, official/petition rules) is unchanged. Measured: workers reach their workplace on the first tick of the shift (07:00) instead of walking into it. `tests/workCommute.leadHour.test.ts` (2) pins the departure hour and that the middle of the night is not the commute window. **Reality check for tuning:** at 3 ticks per hour an in-game hour is 3 ticks, so one hour of walking covers ~30 px at the measured commute rate — a home→work walk of 200 px still needs hours. `scripts/probe-day-budget.mts`, `scripts/probe-approach.mts` and `scripts/probe-commute.mts` report exactly that (activity split per settler, distance per day, first-arrival tick, and the real-time length of a day at every speed), so the "is 72 ticks per day right?" question can be answered with numbers instead of feel.
- **Fixed: a settler could claim a residence that did not list them (found by the 360-day gate)** — the full-year invariant gate went red at day 240 with `residenceBuildingId 3 missing from that residence's occupants` on a **newborn** (age 0, not listed in any building). Two owners rebuilt the residence mirror from lists that cannot contain a settler created earlier in the same tick: the realtime Moon-Howler repair rebuilt *every* residence from `aliveEntities` (a newborn is only in `ctx.newEntities` until `gameTick` rebuilds `state.entities`), and the orphan-adoption cleanup filtered its list with a local rule that dropped a cursed settler in werewolf form. Both now use the complete list and the mirror owner's own `isResidenceOccupantEntity` predicate, and `gameTick` reconciles `residenceBuildingId ↔ occupants` once at the tick boundary from the fully rebuilt `allAlive` — the one place where a same-tick newborn is guaranteed to be present. The *decision* of who lives where stays with the assignment layer; this only makes the mirror agree with it (SIMULATION_AUTHORITY §5). The 360-day gate is green again.
- **Building progress bars now move between the daily steps** — completeness is decided once per colony day (`tickBuildingProgress`, daily cadence), so a bar drawn straight from it stood still for a whole game day (48 real seconds at 1x) and then jumped ~45% in one frame — "the % is not going up for completeness". `buildingProgressDisplay.ts` ramps the *displayed* number across the day from the previous authoritative value, landing exactly on each new value as it arrives; the canvas bar/number and the inspector's "Progress" line read it, and nothing in the simulation changed (no cadence, no save field). `tests/buildingProgressDisplay.test.ts` (3) pins the ramp, its monotonicity inside a day, and that a finished build shows 100 immediately.
- **Verification (movement, commute and building-feedback pass)** — `npm run test:all`: **142 test files / 794 tests**, `tsc` clean, Oxlint **0 warnings / 0 errors on 320 files**; `npm run test:full-year`: **exit 0** (360 days, every invariant satisfied); `npm run build` exit 0; `npm run test:browser` boots that build with the HUD clock advancing on its own and 0 console errors, 0 page exceptions, 0 failed requests.
- **Fixed: ten UI defects the 2026-09-16 audit confirmed — and one of its findings closed as unreachable** — presentation only; no simulation, cadence or save change. **A Dutch label in an English UI (F26):** the staffing toggle in every job-building inspector read `'Handmatig'`; it says `'Manual'`. **An unstaffed Workshop advertised "~0 gold / 2 days" (F27):** `estimateWorkshopGold` returns 0 for a shop with no occupants unless the caller asks for the one-worker preview the owner provides for exactly this case, so a freshly finished Workshop looked broken; the inspector now passes `{ previewUnstaffed: workers === 0 }`, adds "(preview with 1 worker — output is 0 until staffed)", and labels the recipe row "… → {baseGold}g base" so the raw base is no longer mistaken for the multiplied estimate. **"Unchanged — no command will be sent." was unreachable (F28):** `validateWorkSchedule` reports `'unchanged'` only when handed the current window and the panel never passed it, while its own copy of the comparison disabled the button — so an untouched window read "Accepted by bounds — ready to apply" next to a dead button; `validateVenueSchedule` had no current-window parameter at all. Both owners now take the current window, both panels pass it, and the message and the button both read from the same `status`. **The collapsed diagnostics panel polled 4×/s (F29):** `getDiagnostics()` returns a fresh object, so every 250 ms a closed section committed a render; the poll is now gated on `open`. **A dismissal ledger that only grew (F30):** `dismissedNotificationIds` gained one id per dismissed toast forever — inside the save, copied into every UI patch and diffed per tick; it is capped at the newest 50. **Two resource-emoji maps and two `ResourceKey` unions (F31):** `App.tsx` carried its own `resEmoji` map beside the owner `RESOURCE_METAS`, and the components layer declared the key union while the game layer imported it from there; the quest card reads `RESOURCE_METAS[key].emoji`, `resourceLabels.ts` re-exports the owner's type instead of re-declaring it, and `game/resourceCost.ts` imports from `game/resourceTypes.ts`. **`hasSave()` in the render body (F32):** a `localStorage` read plus a full `JSON.parse` of the save ran at two render sites *and* in `useState(hasSave())` on every render; the slot is now state — read once on mount, refreshed by `storage`/`focus` events and cleared with the delete in `beginNewGameSession` — and both sites read `canLoadSavedGame`. **The overviews were dialogs that did not behave like dialogs (F33):** neither moved nor trapped focus, and the dashboard announced nothing; a new shared `useModalFocus` hook focuses the close button on mount and contains Tab, the dashboard gained `role="dialog" aria-modal="true"`, and both close buttons are marked `data-autofocus`. **A save key nothing writes (F34):** `createViewFromSave` parsed `buildGhost`, which `mergeForSave` has never persisted; the parser and its call are deleted and the field starts `null` as live cursor state. **The intro's particle field doubled on the aurora beat (F35):** the effect is keyed on `auroraVisible` and pushed 60 more particles into a ref that outlives the run; a once-only seeding guard leaves the ambient density constant. **A loaded colony inherited the previous session (F37):** `applyLoadedSession` swapped world and view but kept the outgoing session's placement mode and — with tutorials enabled and no done flag — the quick-start overlay, whose pause effect then froze the loaded colony; it now clears the selection, the tutorial overlay/step and the campaign banner flag. **Closed as not-a-defect (F36):** the audit suspected a refused load leaves process-global RNG/seed/faction-wander state swapped, since those mutations sit inside the `try` before a later throw point and the `catch` returns `null` without restoring them; the mutations are real but unreachable — `createViewFromSave` and `restoreSimRng` fall back on every malformed value, `clearAllFactionWanderStates()` is a `Map.clear()`, and `world.entities` is already iterated earlier in the function, so nothing after them can throw. Two new guards: `tests/workshopEconomy.previewUnstaffed.test.ts` and the `'unchanged'` contract in `tests/venueSchedule.test.ts`. Recorded in `BUG_REPORTS/2026-09-17-ui-logic-slice-f26-f37.md`; gates: `test:types` 0 · `lint` 0 warnings / 0 errors · `build` ok · `npm test` **208 files / 1047 tests** · `audit:deps:cycles:strict` ok. A second adversarial pass re-checked each fix and corrected one of its own claims: `dismissedNotificationIds` is not an inert ledger — `simDelta.preserveNotificationDismissals` filters every incoming worker notification list by it — so the new 50-entry cap is safe only because the simulation's own `notifications` list is capped at 20 (`simEffects.addNotification`); the constant records that bound, since a cap below 20 would let old toasts return. The browser tier was **not** run, so F33 and F37 remain code-verified rather than play-verified.
- **Verification (simulation-audit remediation, final)** — `npm run test:all` passes at **140 test files / 788 tests**, `tsc -p tsconfig.vitest.json` clean, and Oxlint reports **0 warnings / 0 errors on 320 files**; `npm run test:full-year` completes the 360-day / 25 920-tick gate on seed 12345 with every invariant satisfied (71 settlers, 24 pregnancies started, 29 births, 23 affairs established, 10 caught scandals, 16 divorces, 8 imprisonments); `npm run build` exits 0; and `npm run test:browser` boots that production build in real Chrome with WebGL2 present, the valley painting (3 375 distinct colours), the HUD clock advancing on its own (10:00 → 12:00), and 0 console errors, 0 page exceptions, 0 failed requests and 0 bad responses. Two mistakes inside the fixes themselves were caught and corrected rather than shipped: the L2 "living owner" filter broke five `tests/animalCare.test.ts` cases and would have left a pet neither fed nor huntable (L2 now lives at the removal owner, with a new release test), and a test still imported the deleted `villageLeadership.DAYS_PER_YEAR`, which Vitest's transpile-only path silently turned into `NaN` — the full suite, not the typecheck, is what caught that one.

- **Fixed: the ground and sprites were rendering at half resolution on HiDPI displays, and four more defects from the 2026-09-16 visuals audit (D1, D4, D9, D10, D12)** — the audit's `visuals-looks.md` D1–D14 were re-verified against the tree first, because several of its rows had gone stale; the per-finding record is `docs/private/audits/2026-09-16/LIVE-FINDINGS-STATUS.md`. **Half-resolution sprites (D1):** `GameLoop.draw` sizes the canvas `layoutW * devicePixelRatio` and scales the context by it, but the entity layer allocated its offscreen surface at **logical** size and blitted it 1:1 — so with `imageSmoothingEnabled = false` every settler, building, shadow, particle and floating text was nearest-neighbour **upscaled by the DPR** (hard 2×2 blocks at 200 %) while HUD text drawn straight into the context stayed crisp. The layer now rasterises at `dpr × logical`, paints through a context carrying the same scale, and names the logical destination size on the blit, which through the scaled target is the 1:1 device copy; `canvasLayer.getRenderDpr()` is the single owner of the value and the game loop reads it too, so the two cannot disagree. At dpr 1 the blit is byte-identical to before. The chunked **ground** deliberately keeps its LOD scaling — raising it multiplies terrain-cache memory, which this project already refused once (36.6 → 65.9 MiB). **Cleared forest kept its old texture (D4):** every terrain cache key was derived from the map's immutable-looking fields (seed, preset, size, season, LOD), but placing a building clears forest tiles under its footprint, so those tiles kept the forest fill, its canopy overlay and the decor pass's forest treatment for as long as their chunk stayed cached. A `terrainRevision` counter is now owned by `terrainLayer`, bumped by the placement clear only when a tile actually changed, and carried by the chunk key, the decor cache and the (dormant) Pixi key. **A double-exposed "seam wrap" on every ground tile (D9):** `drawTerrainFill` stamped the texture a second time using the *remainder* of the image (`sx, sy → iw, ih`) stretched over the whole tile at 35 % alpha for per-tile variety — which is not a wrap: with a small offset that crop is nearly the full texture, so every tile got the texture twice at two different scales. The second stamp is gone; repeat variety comes from the existing per-tile tint and neighbour blends. **Walking settlers had no walk (D10):** every shipped human sheet is portrait (taller than wide), so `sliceWalkFrame` returns it unchanged for all four walk frames and `HUMAN_WALK_FRAMES` produced no visible motion — settlers translated with a bob and nothing else. `getHumanWalkMotion` now drives a four-frame step squash/extend from the draw transform and `renderer/humans.ts` forwards the whole motion object instead of a fresh `{ bobY }`. This is motion, not new poses: a true four-pose walk still needs art. **Three terrain palettes became one (D12):** the canvas bake, `MiniMap` and the dormant Pixi path each had their own colour table, so the minimap could never match the map it navigates; `terrainAtlas.TERRAIN_PALETTE` + `terrainPaletteHex` are now the single owner and all three read it — which does change the minimap's dots to the map's (darker) tones, and that convergence is the point. `PRESET_TERRAIN_COLORS` still shifts the bake per map preset, so a preset map's minimap stays an approximation. Also fixed in the same pass without player-visible change: the shoreline overlay was gated on the atlas family that Beach does not have, so the one material it was authored for could never receive it (D8, latent — the overlay sheet still is not shipped), and the road junction index was re-collected per road, making the entity layer O(roads × buildings) with an allocation per road on every repaint (D14). **Not fixed, deliberately:** the painted atlas stays off (D3) — it does ship, but it is a *grass* sheet (193 of its 208 non-empty tiles green-dominant; the ten tiles `ATLAS_TILES` uses as water average `rgb(70, 83, 117)` against `ocean.png`'s b−g > 50), so it has no water or shore material and wiring it up would paint rivers from pond art; the stale comment claiming the art was absent is corrected and re-enabling is an owner call. The hunt arrow's **clock** is likewise unchanged (D5): the arrow no longer strobes, because it now draws in the per-frame overlay instead of the tick-keyed entity layer, but its progress and retention stay on `HUNT_ANIM_MS` because `tests/huntVisuals.lifecycle.test.ts` pins millisecond retention and the tick-clock alternative would have broken it. `tests/renderer.entityLayerDpr.test.ts`, `tests/terrainCache.tileMutation.test.ts`, `tests/humanSprites.walkMotion.test.ts` and `tests/visualsAudit.renderWiring.test.ts` (19 cases) fail with the respective fixes reverted — five of them proved that way, one per finding, then the sources were restored — and the wiring guards carry a "guards are not vacuous" block that feeds each pattern the exact pre-fix expression, so a pattern that cannot fail is itself a failure. Full suite green (199 files, 999 passed, 3 skipped) and the `game-render` chunk fell 272.56 → 257.10 kB on the deleted dead branches alone. Measured corrections to the audit recorded rather than repeated: `dirt.png` is 128×128 (not 25×25) and `BASE_TICKS_PER_SECOND` is 1.5 (not the 3 the audit quotes — that is the pre-repair rate it was written at, repaired and pinned by test the same day).

---


## <u>[0.6.4]</u> — 2026-08-27

- **Windows desktop distribution** — published the first standalone Wilderfolk Windows desktop build using Tauri v2. The release includes NSIS `.exe` and MSI installers, a bundled Wilderfolk icon, and maximized startup.
- **Developer desktop workflow** — added `npm run tauri:dev` for a separate Tauri development window with hot reload, plus `npm run tauri:dev:log` for a single timestamped development log under `logs/`.
- **Browser path preserved** — the existing Vite browser launch remains available for quick playtesting and web development.
- **Release verification** — the source-integrity guard, Oxlint, TypeScript checks, production browser build, and Windows x64 Tauri bundle build passed before publication.
- **Release assets** — Windows installers are available from the [GitHub Release for v0.6.4](https://github.com/Rengerams/wilderfolk/releases/tag/v0.6.4).
- **Scope note** — this release is limited to desktop distribution. The terrain overhaul, Settler Inspector, Oracle advice system, connected formations, and weather-layer work remain separate development tracks.

---

## <u>[0.6.3.1]</u> — 2026-08-28

- 0	O1	Player-visible Simulation Diagnostics	Makes the worker/main-thread mode, current tick, selected settler activity, workplace, home, and blocked reason understandable during play.	Presentation-only projection from existing diagnostics; no new simulation owner.	A compact optional drawer explains what the simulation is doing and why a selected settler is where they are.	Implemented
- 0	O2	Explainable Story Choices	Keeps an unaffordable story card visible and explains the missing resource or condition.	Existing story owners and typed player commands.	Every blocked story choice gives a clear reason and remains available until the player can act.	Implemented
- 0	O3	Save and Worker Truth Contract	Keeps important story, campaign, election, animal-care, residence, and staffing state consistent across worker updates and saves.	Existing SimTickDelta, save/load, and migration owners.	A single contract matrix covers extract/apply and save/load round trips for durable state.	Implemented
- 0	O4	Selected Settler Inspector Completion	Turns the human status display into a dependable follow view for home, commute, work, leisure, and interruptions.	Authoritative world projection; existing human-status owner.	Selecting one settler shows live activity, home, workplace, schedule, target, and the latest transition.	Implemented
- 0	O5	Calm, Useful Diagnostics	Keeps important warnings visible without flooding normal play or long-run logs.	relationshipDiagnostics.ts and future presentation diagnostics; flush cadence unchanged.	Normal play stays quiet; optional debug mode provides detailed daily and cumulative reports.	Implemented
- 1	P1	Seeded Colony Health Scenario	Gives the whole simulation a repeatable long-run health check.	Existing game tick and invariant owners.	A seeded 100-day scenario checks food, housing, workforce, relationships, stories, elections, animals, and deltas together.	Implemented
- 1	P2	Seeded One-Year Performance Run	Makes long-run worker and Huge-map performance measurable.	Existing worker and simulation instrumentation.	Reports p50/p95 tick time, path calls, delta size, memory trend, fallback count, and console volume.	Implemented
- 1	P3	Assignment Explanations	Helps the player understand why a building cannot accept a worker or why an assignment changed.	Existing workforce and building-action owners.	Auto/manual mode, capacity, current workers, and rejection reasons appear together in the inspector.	Implemented
- 1	P4	Resource Flow Panel	Makes the economy a visible planning problem instead of a set of unexplained totals.	Existing economy ledger and daily economy owner.	The player can see recent production, consumption, storage pressure, and daily net change.	Implemented
- 1	P5	Movement Reason Trace	Makes commuting and blocked movement legible.	Existing movement/pathfinding owner; presentation-only history.	A selected settler can show a short route reason such as home → workplace → tavern → home, including blocked or rerouting states.	Implemented
- 1	P6	Normal-Zoom Presentation Pass	Confirms that characters, children, buildings, roads, walls, watchtowers, and selected panels read correctly at normal play scale.	Existing renderer and presentation assets only.	A browser acceptance checklist covers visual assets, panel hierarchy, status, map density, and defense feedback.	Implemented
- 1	P7	Family Reference Coverage	Protects surviving family histories as settlers leave the world.	Existing killHuman() cleanup and family-reference owner.	Dedicated coverage verifies parent, child, partner, affair, and pregnancy references after permanent removal.	Implemented
- 2	T1	Supported Dependency and Type Checks	Makes project-health reports trustworthy and easy to reproduce.	Package scripts and repository tooling.	Add an explicit type-check command and replace or update dependency-cycle analysis for the installed TypeScript toolchain.	Implemented
- 2	T2	Smaller Initial Game Bundle	Improves first load and reduces pressure on low-end machines.	Vite/Rolldown boundaries and lazy-loaded UI modules.	Move non-startup panels and data-heavy features behind dynamic imports; measure the main game chunk again.	Implemented
- 2	T3	Unified Deterministic RNG Helpers	Keeps seeded behavior consistent as more systems are added.	simRng.ts and existing per-owner streams.	One documented helper pattern for world generation, social rolls, stories, elections, and future systems.	Implemented
- 2	T4	Clear Save-Version Experience	Makes save compatibility understandable to players.	Existing save/version owner and user-facing messaging.	The game explains when a new settlement is needed and what a save version means.	Implemented
- 3	F1	Colony Operations Center	Gives the player one calm place to see what is failing, what is about to fail, and what can be done now.	Presentation projection over existing food, housing, workforce, threat, story, and warning state.	A compact dashboard links each concern to the relevant person, building, card, or action.	Implemented
- 3	F2	Daily Council Report	Turns the daily simulation boundary into a readable planning rhythm.	Existing daily cadence; presentation consumes its results.	Each day reports net food, housing, assignments, births/deaths, relationships, stories, raids, and unresolved warnings.	Implemented
- 3	F3	Workforce Policy Presets	Gives players a simple strategic way to steer auto-staffing.	Existing workforce commands and assignment owner.	Survival, Growth, Defense, and Comfort presets configure priorities while manual overrides remain authoritative.	Implemented
- 3	F4	Infrastructure and Logistics Overlay	Connects roads, buildings, commutes, and map scale into a meaningful spatial strategy.	Existing pathfinding, road, building, and movement owners.	A read-only overlay shows supply routes, commute pressure, blocked paths, and poorly connected buildings.	Implemented
- 3	F5	Settlement Memory and Legacy Goals	Gives a long-running colony a recognizable identity.	Existing chronicle, story flags, event log, and milestone presentation.	The game records achievements such as surviving winter, keeping a promise, curing a Moon Howler, or recovering from shortage.	Implemented
- 3	F6	Preparation-Window Crises	Adds strategic tension without hidden punishment.	Existing daily event ownership and deterministic seeded outcomes.	A clearly telegraphed winter, embargo, disease risk, harvest failure, or fire risk offers preparation time and multiple responses.	Implemented
- 3	F7	Replay and “What Changed?” Mode	Makes the deterministic simulation useful to both players and developers.	Existing seeded state, event history, save state, and diagnostics.	A short history compares daily changes in food, housing, assignments, relationships, stories, and threats.	Implemented
- 3	F8	Shared “Why?” Interaction Layer	Turns complex simulation state into understandable choices.	Presentation-only readers over existing authoritative owners.	Selecting a settler, building, resource, or warning explains the current reason, consequence, and available recovery action.	Implemented


---



## <u>[0.6.3]</u> — 2026-08-25

- **D1 — deterministic simulation seed** — added `simRng.ts` with per-owner mulberry32 streams and a seeded global fallback. `initGame({ seed })` reproduces the same world; world-gen/entity/terrain/migration use own streams. **Root-cause of the D1 deviation:** the random picks for ambient chats and social interactions consumed the same global seeded stream as the wildlife pass, so a small ordering shift in which citizen chatted first changed the stream and gave e.g. rabbit 417 a different movement roll at tick 20. Fixed by making chat/social rolls context-seeded via `seededRandomForRun()` (salts like `chat-roll:<entityId>:<tick>`, `chat-context`, `chat-partner`, `chat-bubble`), so they no longer shift the shared stream. Same-seed 100-tick replay is in the suite; a manual 300-tick replay was verified deterministic.
- **Gameworker transport — self-Proxy fix** — `tests/gameWorker.transport.test.ts` failed on the baseline with `l.Int8Array is not a constructor`. Root cause: the `self` polyfill in `gameWorker.node.ts` was an empty object, but the tsx loader uses `self` internally as its global object and needs typed arrays (`Int8Array`, `Uint8Array`) to parse worker bundles. Fixed by replacing the polyfill with a **Proxy over `globalThis`** that only overrides `postMessage`, `onmessage`, `addEventListener` and `removeEventListener`, letting every other property (including typed arrays) fall through to the real globals.
- **Code-quality — jscpd duplicate reduction (8→1)** — ran the jscpd duplicate-code detector and reduced duplicate blocks to a single remaining import-boilerplate clone. Centralized shared raid types (`RaidChoice`, `RaidEvent`, `RaidLootBundle`, `OutgoingRaidEvent`) into `gameTypes.ts` and created `storyHelpers.ts` with reusable `storyFlag()`, `setStoryFlags()` and `bumpVillageReputation()` shared across all five authored stories.
- **S1–S5 — full authored stories** — implemented The Deer Parliament, The Traveling Theatre Company, The Wedding That Nearly Started a War, The Apprentice’s Terrible Invention Fair, and The Rumour Ledger as full multi-stage chains per `docs/archive/story/STORY_*.md`, wired through `pendingStoryEvents` + daily ticks. C1 guided campaign now completes from the five real resolved flags (read-only projection verified). E1 election promises (deterministic selection of 2 promises per election; higher thresholds: food ≥400, walls ≥5, forge ≥3 orders; +3/−2 reputation) added.
- **A1 — post-taming animal care** — tamed animals consume **0.2 food/day each** (10% of human 2 food/day) from ordinary `resources.food`; global fed → warning → shortage → fed. Count-based per dev decision; no per-animal fields, no fish resource.
- **Balance — youth fertility + relationship chaos** — youth conception multipliers 14–17 raised to 0.25/0.35/0.50/0.70; normal pregnancy (home 0.18 / near 0.0045) and affair pregnancy (0.14) raised; affair rate, scandal exposure, and divorce-on-caught chances bumped. Added **amicable divorce** without cheating: real 7.5‰ marriages/year scaled ×10 for game pace (7.5%/year per couple, ~1 per 13 game years), one daily roll per couple, no scandal/prison/pregnancy drama.
- **U1 — UX/UI density and hierarchy** — UX-01..UX-07 implemented: sidebar aria labels, dominant Next Step CTA, demolish confirmation in Advanced actions, inspector hierarchy, Village Details disclosure, and disclosure-state memory (`CollapsibleSection storageKey`).
- **B2 — manual staffing truth** — auto mode hides the manual pick list; manual mode shows only unemployed adults and now has **per-worker Remove buttons** so a worker can be removed and reassigned elsewhere.
- **Human activity status** — clicking a human shows a read-only status derived from the nearest building label: Working at X / Commuting to X / Relaxing at Tavern / At home / Walking home / Hunting / At X / Idle.
- **Walls, gates and pathfinding** — removed the redundant `WallCorner` building type (walls are straight vertical/horizontal; corners emerge naturally). Completed player **walls now block pathfinding**; **WallGate is a passable opening**; water/mountains block at every distance (removed the 90 px direct-move shortcut and improved line sampling).
- **Build/toolchain repair** — fixed ~40 strict TypeScript build errors in the authored-story modules, restored the missing WallCorner catalog completeness, migrated Tailwind 4 to `@tailwindcss/postcss`, re-added the source-integrity shadow guard, moved `tsconfig.node.tsbuildinfo` into `node_modules/.tmp` and gitignored `*.tsbuildinfo`. The production circular-chunk warning is resolved; the `game` chunk is still 667 kB (>500 kB) and tracked as T1 open.
- **Children Shelter quest rework** — accepting no longer requires ten free beds upfront. The ten children must be sheltered (≥10 free beds) and fed 20 food/day (2 per child, same as ordinary city humans) for the full five days; if beds or food run out, the children die, the quest fails (−4 reputation) and the rival turns hostile. The success path still grants friendship + 180-day peace.
- **Human meals when hungry** — meals no longer use fixed 08–10/18–20 windows. A player human eats 1 food at the start of each 4-hour check (00/04/08/12/16/20) when energy drops below 80% max; visitors/rivals never drain the colony larder. This removes the illogical 08:00 meal that conflicted with the work shift.
- **Mountain terrain clusters + visible peaks** — mountains now form edge-connected regions like water (isolated single-tile peaks are downgraded to Rocky/Hills, high-elevation gaps between ridges are filled). Mountain tiles render the CC-BY-SA 3.0 Unknown Horizons `as_mountain5x5` peak sprites (4 rotations, see `public/sprites/mountains/CREDITS.txt`); the old unused `public/sprites/mountain.png` was removed.
- **Map sizes** — removed `Small` (800×600 was never played) and added `Huge` 2560×1920 (~49k tiles, comparable to AoE2 Large 220×220). New defaults: Medium 1200×900, Large 1600×1200, Huge 2560×1920; `initGame` defaults to Medium.
- **Starting area + building tree clearing** — the camp centre now clears Forest/DarkForest within a radius scaled to map size, so you don't start behind a dense wall of trees. Building footprints now convert forest terrain to grassland (tree entities were already removed).
- **More blueberries, winter pause** — blueberry bushes increased to Medium 4 / Large 6 / Huge 10; regrowth still pauses in winter (existing berries can be picked, but the yield does not regrow until spring).
- **Audit fixes (AUDIT_2026-08-25)** — story/campaign state (`storyFlags`, `pendingStoryEvents`, `guidedCampaign`) now travels through `SimTickDelta` and survives save/load; unaffordable story choices re-add the card instead of consuming it (Deer Parliament, Wedding Diplomacy, Traveling Theatre, Rumour Ledger); A1 animal-care now escalates warning → shortage and re-warns after recovery; A* pathfinding uses sparse maps instead of full-grid arrays (~59 MB saved per call on Huge maps); `vite.config.ts` uses `import.meta.dirname`.
- **Performance — worker building diff** — the worker now ships only changed/added/removed buildings in each `SimTickDelta` (fingerprint diff against the previous tick snapshot) instead of the full buildings array every tick. This reduces postMessage payload size significantly on larger maps; command/headless paths keep the full snapshot mode. Regression test covers diff round-trip.
- **Simulation — distance-aware worker assignment** — `assignWorkerInPlace` now prefers the closest available settler for each workplace (skill as tiebreaker), and `pickWorkerToTransfer` breaks ties by distance. On Medium/Large/Huge maps this prevents workers from commuting across the whole map when a closer settler is available. Regression test: a close low-skill settler is chosen over a distant expert.
- **Performance — terrain chunked rendering** — the terrain ground layer is now baked as lazy **1024px viewport chunks** instead of one full-map offscreen canvas. Only chunks intersecting the camera (plus one-chunk margin) are baked/drawn and cached; chunks outside the viewport are disposed. This cuts startup bake cost and memory on Large/Huge maps without changing terrain generation.
- **Story conditions audit** — authored stories already follow their doc conditions (minimum colony day, resource/flag gates, deer/ecology/rival prerequisites) and the shared `authored_story_cd_until` cooldown enforces a **minimum gap in days** between story offers (14–21 days depending on story).
- **Tamed-animal owner benefit** — a fed tamed animal now gives its owner +8 energy per day (per animal), so taming is more than a food sink. When the ration is missed the bonus stops.
- **terrainGen clone cleanup** — extracted a shared `forEachTileInRadius` helper used by `ensureCampClearing` and `clearStartAreaForest`; the reported duplicate block is gone.
- **Human speed audit** — base walk speed raised 2.55 → 3.0 px/tick (commute rush already scales up to 12× for long distances). Mid-village commutes fit a work morning; Huge-map travel stays bounded because worker assignment is now distance-aware.
- **Raid/frontier depth — static defenses matter** — walls and watchtowers now blunt a raid that is not answered in time: structure strength reduces loot taken, building damage, and casualties (`defenseFactor = 1 − structureBonus/240`, floor 0.3).
- **Food usage raised** — humans now eat at a higher hunger threshold (energy < 90% instead of < 80%), so meals happen more often; the human daily baseline used for animals/children rose from 2 → 3 food, and tamed animals now consume 15% of that (0.45 food/day per animal instead of 0.2). Children Shelter therefore costs 30 food/day (3 per child).
- **Natural landscape prop readiness** — corrected the terrain decoration readiness check so `bush.png`, `stump.png`, `grass.png`, and `grass2.png` are recognized by the existing terrain-baking path. Natural props remain cosmetic and simulation-independent.
- **Settler visual asset preview** — staged five cleaned adult male settlers, five cleaned adult female settlers from the v2 set, and four cleaned child settlers (two boys and two girls) as separate transparent PNGs. The temporary human sprite preview now uses the new adult portraits and the rerendered child files from `public/sprites/new_child_set/new/` while retaining legacy variants and the original child set as fallback. New portraits are rendered as static single-frame art until dedicated walk cycles exist; simulation, age logic, save data, movement, and Simulation Authority are unchanged. Final replacement remains subject to visual acceptance on the real map.
- **Unique Church and Moon Howler cure ceiling** — made the player Church unique, preserving its four-priest capacity, and aligned the authoritative cure calculation to the intended progression of 35% → 47% → 59% → 71%. Additional priest counts are now capped at 71%, preventing multiple Churches or excess priest assignments from producing an unreachable 78% outcome. Added focused regression coverage for the unique building rule and cure progression.
- **Split security roles** — separated the shared `Guard` job into `Soldier` for Barracks defense and `Prison Guard` for Prison staffing. Barracks defense, patrol behavior, Moon Howler soldier protection, raid skill gain, Prison staffing, combat status indicators, and workforce labels now use the correct role. Added deterministic migration for legacy `Guard` assignments based on workplace and focused role regression tests.
- **Hand-made footpath visual prototype** — staged the user's current straight, corner, T-junction, and cross-junction path pieces in `public/sprites/roads/`. Road rendering now uses the authored pieces where available, selects orientation from the detected straight/elbow/tee/cross topology, and falls back to the procedural pavement when an asset is unavailable. A tile with one connected neighbor is a valid road endpoint; a dedicated `road_end.png` asset is optional and is not required for endpoint behavior. The feature is cosmetic-only and does not alter simulation authority or movement rules. Road-connection test coverage remains pending. See `docs/CHILD_AND_RESIDENT_SPRITE_WIRING.md` for the wiring audit.
- **Per-building staffing control** — added reversible Auto/Manual staffing modes to staffed buildings. Auto-fill continues to provide convenience, while a manually controlled building is protected from automatic reassignment and can later be returned to Auto. Existing special-building defaults remain compatible.
- **Clearer workday and venue coverage** — ordinary work uses the agreed 9-hour default of 07:00–16:00, while the Tavern remains on its independent 17:00–23:00 service window and the Hotel retains its own long service window. Venue workers follow the service schedule rather than inheriting an unsuitable ordinary-work window.
- **Rerendered child sprite wiring** — updated `src/game/humanSprites.ts` and `src/game/spriteLoader.ts` to load the rerendered child assets from `public/sprites/new_child_set/new/`. The original child assets remain available for rollback. Adult male and female preview paths remain wired to the new sets with legacy variants retained. TypeScript validation passed; real-map visual acceptance remains pending. See `docs/CHILD_AND_RESIDENT_SPRITE_WIRING.md`.
- **More consistent long-running simulation** — the authoritative permanent-removal transition now clears stale child, partner, affair, and pregnancy-parent references from surviving settlers, while adoption and housing retain their existing owners. The cleanup is covered by the deterministic one-year invariant run (**seed 12345; 0 violations**) and the full suite (**88 files / 474 tests**).

---

## <u>[0.6.2.2]</u> — 2026-08-21

- **Defense art pass — wall, gate and watchtower assets** — audited the user-provided `wall_isometric.png`, `Gate .png`, and `watchtower.png` files. Preserved the original sources, generated compact transparent `gate_isometric.png` and `watchtower_isometric.png` variants, and applied a shared Wilderfolk defensive palette across the normalized wall, gate and tower outputs. Straight wall segments and gates now use the new isometric visuals while corner pieces remain procedural/logical and unchanged. The Watchtower remains its existing passive defense structure: +15 barricade strength per completed tower, with the existing forged ballista upgrade path; no new range, targeting or warning simulation was added. TypeScript, production build and diff checks passed; the known circular chunk and large game chunk remain open.
- **Guided Campaign foundation — The Valley Remembers** — added a separate persistent `GuidedCampaignState`, five ordered authored chapters, worker-authoritative start and choice commands, daily-boundary progression, chapter unlocks, memory tags, and a More → Campaign presentation panel. Sandbox random stories remain independent and continue to use the existing `pendingStoryEvents` path. Focused campaign coverage passed with 3 tests and the production build passed; the existing renderer/game circular-chunk warning and large `game` chunk remain open.
- **W1/T4 — player-set ordinary weekday work hours** — added an authoritative global ordinary-work window, defaulting to 07:00–18:00, with bounded typed `setWorkSchedule` validation, worker preparation/delta transport, backward-compatible save/load normalization, construction throughput scaling, ordinary workplace movement/social gating, and a new Hours sidebar panel. School, church, Town Hall, tavern, hotel, weekend, cadence, and save-version behavior remain unchanged; tavern/hotel scheduling is deferred to W2. Focused coverage is `tests/workSchedule.test.ts`; final validation passed with **70 test files / 404 tests**, TypeScript, production build, and Wilderfolk-only ESLint. The existing renderer circular-chunk warning remains.
- **T2 — five additional dependency-cycle reductions** — removed five measured import-boundary edges without changing simulation ownership or cadence: direct canonical trade exports from `tradeCaravans.ts`, a leaf `ecologyTypes.ts` for `ValleyStage`, direct challenge-catalog imports from `challenges.ts`, a pure `dayCycleClock.ts` leaf for tick/hour/weekday helpers, and direct clock-rate imports for `humanChat.ts`. The complete graph moved from two SCCs to one 21-module SCC. Focused coverage passed with **3 files / 20 tests**; the full suite passed with **70 test files / 404 tests**, together with TypeScript/build, Wilderfolk-only ESLint, and diff checks. The existing renderer circular-chunk warning and the known zero-module focused dependency-command discrepancy remain.
- **Dead-code cleanup — duplicate export harmonization** — removed the unused deprecated aliases `buildWorkTicks` in `dayCycle.ts` and `MOON_HOWLER_CHURCH_CURE_CHANCE` in `moonHowler.ts`. Canonical exports `buildWorkHours` and `MOON_HOWLER_OUTCOME_CURE` remain unchanged. Focused day-cycle and Moon Howler validation passed with **2 files / 17 tests**; production build and Wilderfolk-only lint passed. Knip now reports **3 remaining duplicate-export groups**.
- **Dead-code cleanup — spatial and sprite aliases** — removed the unused deprecated aliases `forEachEntityInRadius` and `generateHumanSprites`. Canonical runtime gateways remain `forEachInEntityGrid` and `loadHumanWalkSheets`. Focused day-cycle, Moon Howler, and renderer validation passed with **3 files / 24 tests**; the full suite passed with **70 files / 404 tests**, together with production build, Wilderfolk-only lint, and diff checks. Knip now reports only the remaining lifespan alias group in `dayCycle.ts`.
- **Dead-code cleanup — lifespan constant harmonization** — migrated all active `HUMAN_ADULT_MAX_AGE` callers to `HUMAN_MAX_LIFESPAN_YEARS` and removed both deprecated lifespan aliases, including the unused `HUMAN_MAX_LIFESPAN_DAYS`. Age values, reproduction gates, lifecycle behavior, and death thresholds are unchanged. Focused lifecycle and relationship validation passed with **4 files / 22 tests**; build and lint passed, and Knip now reports no duplicate-export groups.
- **Diagnostics and presentation tooling** — enhanced relationship diagnostics with active marriage, courtship, youth-love, affair, and pregnancy counts plus a bounded 30-snapshot history; added read-only housing diagnostics for capacity, pressure, unassigned residents, orphan references, occupant mismatches, and over-capacity homes; added a persisted Settings → Show FPS toggle with a requestAnimationFrame-based corner overlay. Diagnostics remain read-only and FPS remains presentation-only. Focused relationship and housing tests, TypeScript, production build, ESLint, and diff checks passed.
- **E1 — ten children at the gate shelter story** — added a one-time story event from colony day 10 onward when a rival exists. Ten children request five days of shelter; the player can help or refuse without being told the rival consequence. Helping requires ten free beds in completed player Houses/Mansions, excluding the Leader House and rival residences, and records a bounded temporary shelter reservation. After five days, helping makes the first rival friendly with a 180-day peace treaty; refusing makes it tense and clears its treaty so the existing frontier system can escalate. The focused story suite passes with **32 tests**, together with TypeScript, production build, ESLint, and diff checks. Full transient visitor-entity spawning remains deliberately deferred to preserve population, residence, workforce, and lifecycle invariants.
- **W2 — independent Tavern and Hotel service hours** — added separate bounded Tavern and Hotel service windows with defaults of 17:00–23:00 and 06:00–22:00. Settings controls use the typed `setVenueSchedule` worker command, with backward-compatible save/prep fields and the existing Tavern festival override preserved. Innkeepers and Hoteliers follow their venue schedule without changing School, Church, Town Hall, ordinary work, guest, staffing, or cadence behavior. W2 validation passed with **72 test files / 416 tests**, TypeScript, production build, ESLint, and diff checks.
- **W3 — bounded fatigue, recovery, and productivity consequences** — added optional per-human `scheduleWorkedTicksToday` and `scheduleFatigue` state. Realtime work ticks are resolved once per calendar day against an eight-hour neutral target; excess hours add bounded fatigue, shorter shifts recover it, and staffed production receives a capped 1.00–0.65 reliability multiplier. The Work hours panel shows colony fatigue status. No new tick layer or pregnancy, mortality, relationship, random-event, or automatic-staffing behavior was introduced. W3 validation passed with **73 test files / 420 tests**, TypeScript, production build, ESLint, and diff checks.
- **W4 — schedule feedback and workforce safeguards** — added read-only previews for expected hours, affected workplaces/venues, assigned staff, workload delta, and plain-language fatigue risk across ordinary, Tavern, and Hotel schedules. The panels distinguish **Blocked**, **Unchanged**, and **Accepted by bounds** before dispatch; Tavern festival override state is visible. Meaningful daily fatigue changes now create concise entries in the existing event-log/Chronicle stream. W4 validation passed with **74 test files / 423 tests**, TypeScript, production build, ESLint, and diff checks. UI remains presentation-only and School, Church, Town Hall, guest, staffing, and cadence behavior remain unchanged.
- **R1 — rival-camp profiles and persistent ledgers** — added deterministic bounded profiles for each rival camp: temperament, priority, food, wood, gold, morale, recovery, and contact count. New camps receive canonical defaults; legacy or malformed saves are normalized safely. The Frontier panel now shows the rival profile and ledger read-only, while the existing daily rival owner hydrates missing profiles. R2 daily actions, ledger spending/recovery, R3 diplomacy commands, and R4 history remain deferred. Focused R1 coverage passed with **2 files / 6 tests**, the isolated worker transport test passed, and TypeScript, production build, ESLint, and diff checks passed.
- **R2 — rival daily simulation** — added at most one bounded state-driven action per eligible rival at the existing daily cooldown: recover, gather, trade, fortify, scout, cool down, or no action when unaffordable. Rival-owned ledgers now spend or recover bounded food, wood, gold, morale, and recovery values; the latest successful action and concise reason are written to the event log and shown read-only in the Frontier panel. R2 does not spend player resources, guarantee raids, mutate diplomacy/relationships, or add a new tick layer. Validation passed with **75 test files / 429 tests** in the completed full-suite run, plus TypeScript, production build, ESLint, and diff checks.
- **R3 — rival diplomacy, demands, and consequence loop** — strengthened the existing typed diplomacy contact path with persisted `expiresAtTick` values and a 14-day legacy fallback, authoritative expiry removal, stale/idempotent event handling, bounded rival `contactCount` memory, and visible `Expires in N days` feedback in the rival inspector. Existing resource preflight and relationship/treaty/reputation consequences remain authoritative in `groupEvents.ts`; no parallel diplomacy owner or new tick layer was added. Focused R3 coverage passed with **4 files / 26 tests**, TypeScript, production build, ESLint, and diff checks.
- **R4 — rival-camp presence, Chronicle, and map readability** — added read-only `rivalPresence.ts` selectors for stance, current activity, latest contact and bounded recent history. FrontierPanel rival cards now explain whether a camp is trading, recovering, preparing, scouting, under treaty or quiet; rival map markers show population, relationship and current activity at readable zoom. No new simulation cadence, state field, worker command or mutation path was introduced. Focused R4/profile/diplomacy/render coverage passed with **3 files / 16 tests**, TypeScript, production build, ESLint, and diff checks.
- **T1 build-output cleanup — empty CommonJS helper chunk** — replaced the `vite-plugin-chunk-split` strategy with a direct Rollup `manualChunks` function covering React, router, game UI/data, renderer, and game logic. This removes the generated empty `__commonjsHelpers__` asset and its warning without post-build deletion or runtime changes. The honest 500 kB warning threshold is restored. The remaining renderer/game circular chunk and approximately 580.49 kB `game` chunk remain open because candidate boundary experiments either did not remove the warning or introduced additional cycles; those experiments were rolled back.
- **Q1 static-audit cleanup** — classified the current Knip baseline of 34 unused files, 105 unused exports, and 25 unused exported types. Audit/profiling scripts and compatibility types were retained rather than mass-deleted. Removed obsolete `vite-plugin-auto-chunk` and `vite-plugin-chunk-split` devDependencies after the direct Rollup migration. No simulation or save behavior changed.
- **Q2 worker/schedule/rival regression slice** — passed 10 focused files with 46 tests covering worker startup/tick/command/export round trips, invalid-command rejection and fallback, schedules, venue hours, fatigue, rival ledgers/actions, and diplomacy expiry. The final full validation then passed with **76 test files / 432 tests**, TypeScript, ESLint, and `git diff --check`. A real browser session against the attached desktop could not be reached from the sandbox browser, so live browser acceptance remains explicitly partial rather than being claimed as verified.

### Simulation Change Record

- **W1/T4 owner:** `src/game/workSchedule.ts` with `src/game/simWorker/commands.ts` as the typed command authority.
- **Decision changed:** Player-selected ordinary weekday start/end hours for adult workplaces and construction.
- **Cadence:** Existing human realtime ticks and daily construction batch; no new scheduler or tick layer.
- **State and persistence:** Optional `WorldState.workSchedule`, saved through `WORLD_STATE_SAVE_KEYS`, normalized to 07:00–16:00 for legacy or malformed saves, and carried through worker prep and sim deltas.
- **Protected schedules:** School, church, Town Hall, Tavern, and Hotel schedules remain independent of the ordinary 07:00–16:00 work window.
- **Rollback plan:** Remove the Hours panel, `setWorkSchedule` command, schedule field/transport, and ordinary-work query consumers; existing fixed venue predicates remain intact.

### T2 Dependency-Cycle Change Record

- **Owner boundary changed:** Compatibility exports and pure shared helpers were moved toward canonical leaf modules; no simulation owner, worker authority, save field, or tick layer was changed.
- **Decision changed:** None. These are structural import-boundary reductions only.
- **Cadence:** Unchanged. No new realtime or daily scheduler was introduced.
- **Measured result:** Complete dependency graph reduced from two SCCs—a 24-module primary SCC plus a 3-module economy/trade SCC—to one 21-module SCC.
- **Reductions:** Removed the `economy.ts` trade re-export edge; introduced `ecologyTypes.ts`; removed the `INITIAL_CHALLENGES` gameTypes re-export; introduced `dayCycleClock.ts`; and routed human-chat rate constants through the clock leaf.
- **Validation:** **70 test files / 404 tests** passed; focused schedule/worker/layer coverage passed with **3 files / 20 tests**; build and Wilderfolk-only lint passed. The focused cycle command still resolves zero modules, so the complete graph remains the authoritative measurement.
- **Rollback plan:** Restore the compatibility exports and direct day-cycle imports, then remove `ecologyTypes.ts` and `dayCycleClock.ts`; no save migration or gameplay rollback is required.

---


## <u>[0.6.2.1]</u> — 2026-08-21

**A village that listens, remembers, and gives one clear frontier decision.** Save compatibility: **0.6.2.1 exact-version policy** — begin a new settlement when updating from any other build.

- **Village Requests S1a — Caravan Provisions Offer** — `groupEvents.ts` now owns one bounded daily player decision. A live trader caravan can offer 30 food for 15 gold and +2 reputation; the player may accept, decline for -1 reputation, or let the offer expire when the caravan leaves. The card is read-only UI: it sends only the typed `resolveVillageRequest` command, whose worker/main-thread path delegates to the same owner.
- **One source of truth across saves and workers** — request state is persisted in `WorldState`, initialization, save allow-list, worker preparation/rollback, and sim delta reconciliation. One active request maximum, source validity, expiry, stale-command safety, and no-partial-payment behavior are documented in `SIMULATION_AUTHORITY.md`, `decisionRegistry.ts`, and `docs/VILLAGE_REQUESTS_S1A.md`.
- **Lifecycle golden contracts** — added `tests/humanLifecycle.test.ts` covering ordinary births, stillbirths, rare Wildkin outcomes, biological lineage/bastard outcomes, and pregnant-immigrant constructor invariants. These deterministic tests protect the lifecycle owner rather than inferring births from conception diagnostics.
- **Actual worker-runtime proof** — added `tests/gameWorker.transport.test.ts`, which launches the shared worker runtime through the Node `worker_threads` adapter and proves the ready handshake, headless tick, valid command, invalid-command rejection, and export transport end to end. Browser-host live verification remains a release checklist item rather than being misrepresented by fake-host unit tests.
- **Focused coverage** — added `tests/villageRequests.test.ts` for generation, cooldown, accepted/declined/expired outcomes, insufficient-resource/storage rejection, idempotence, command validation, worker prep, and delta reconciliation. Extended the decision-registry contract with the single Village Request owner.
- **Graphics Objective G1 — grounded 2.5D depth** — introduced `drawContactShadow()` in `renderer/spriteDrawing.ts` and applied it after existing viewport culling in the human, animal, tree, and completed-building passes. The shared helper adds a compact contact shadow and a restrained south-east cast tail; reduced cosmetic effects retain the compact anchor while suppressing the tail and lower stronger tree/building AO. No simulation fields, collision, pathing, click targets, worker state, or terrain/entity cache invalidation changed. `tests/renderer.presentationLayout.test.ts` now verifies the helper and all four subject renderers.
- **Blueberry Foraging F1 — scarce free-time food** — new maps now spawn exactly one, two, or three rare blueberry trees for small, medium, or large maps. They remain ordinary static tree entities in the existing tree grid, begin with six portions, regrow one portion every four non-winter days, and offer hungry off-duty non-hunters 4 stored food plus 45 energy per nearby pick. `blueberryForaging.ts` is the only harvest/regrowth owner; rendering uses the supplied `public/sprites/blueberry_tree.png` only while a tree is ripe. `tests/blueberryForaging.test.ts` pins scarcity, gates, yield, food/energy, winter pause, cap, and sprite wiring.
- **Age-14 Fertility F1 — low-probability youth conception** — the existing `tryDailyConception()` owner now permits a non-explicit pregnancy outcome from age 14 only when a living female settler has a mutual nearby youth-love partner aged at least 14, both satisfy energy gates, and the existing daily roll succeeds at a reduced age-based multiplier (14: 0.12; 15: 0.18; 16: 0.24; 17: 0.30 of the nearby adult rate). It preserves `pregnantById` lineage but does not create marriage, housing, work, or a second birth lifecycle. Adult married and affair rates remain unchanged. `tests/youthFertility.lifecycle.test.ts` pins the boundary, multiplier, valid mutual pair, rejection paths, and adult regression.
- **Tavern evening-hour regression repair** — restored `TAVERN_SHIFT_START` from 19:00 to the documented 17:00 boundary, retaining the exclusive 23:00 close and all-day festival override. This restores innkeeper availability at 18:00 through the one existing clock predicate; no state, save, worker, or cadence was added. `tests/dayCycle.tavern.test.ts` and the resolved report at `BUG REPORTS/2026-08-21-tavern-evening-service-opens-too-late.md` record the contract and evidence.
### Simulation Change Record

- **Owner module:** `src/game/groupEvents.ts`
- **Decision changed:** Generate, expire, and resolve the single `caravan_provisions` Village Request.
- **Cadence:** New-calendar-day after visitor advancement; player-command resolution through `commands.ts`.
- **State fields written:** `activeVillageRequest`, `villageRequestCooldownUntilDay`, `villageRequestHistory`, declared food/gold/reputation result, source caravan trade counter, ordinary Chronicle/feedback state.
- **Why the change is needed:** Visitor caravans and trade existed, but did not create a focused, named, timed decision that shows its result in the village story.
- **Player-visible behavior before:** Caravans could be selected and traded with, but offered no bounded village-level decision card.
- **Player-visible behavior after:** A trader can make one transparent provisions offer that can be accepted, declined, or allowed to expire with visible results.
- **Performance impact:** One daily scan over the bounded visitor-group list; no realtime population scan or new tick layer.
- **New or updated tests:** `tests/villageRequests.test.ts`, `tests/humanLifecycle.test.ts`, `tests/gameWorker.transport.test.ts`, and `tests/simulation.decisionRegistry.test.ts`.
- **Invariants checked:** One request maximum; live source; typed/stale/repeated command safety; storage/payment preflight; request state in worker rollback, delta, and saves.
- **Save/migration impact:** Added persisted request fields; exact-version beta policy requires a fresh settlement across builds.
- **Rollback plan:** Remove the daily request-owner hook, command, and card; existing visitor trade/caravan behavior remains intact.

### Blueberry Foraging Change Record

- **Owner module:** `src/game/blueberryForaging.ts`.
- **Decision changed:** Spawn rare blueberry trees, select a nearby ripe tree only while a non-hunter is free and hungry, resolve one pick, and replenish one portion on the daily cadence outside winter.
- **Cadence:** Staggered existing human realtime behavior for target/movement/pick; new-calendar-day regrowth from `tickLayerDaily.ts`.
- **State fields written:** Tree `forageKind`, `blueberryYield`, and `blueberryNextRegrowthDay`; transient human `blueberryForageTargetId`; existing capped food, energy, and floating feedback.
- **Performance impact:** Existing `treeGrid` lookup, staggered at 18 ticks, plus at most three blueberry trees per world; no map-wide tree scan per human per tick and no new tick layer.
- **Save/migration impact:** Tree identity/yield/regrowth are in the entity save allow-list and worker render-meta sidecar. Exact-version policy still requires a fresh settlement.
- **Rollback plan:** Remove the daily hook, human owner call, and marked rare trees; ordinary trees, hunting, farms, and food storage remain intact.

### Age-14 Fertility Change Record

- **Owner module:** `src/game/simulation/humanRelationships.ts`; birth remains exclusively in `src/game/simulation/humanLifecycle.ts`.
- **Decision changed:** Youth-love pairs may pass one lower-probability daily conception gate beginning at age 14.
- **Cadence:** Existing once-per-calendar-day conception call; no realtime relationship roll or new lifecycle path.
- **State fields written:** Existing pregnancy fields and `pregnantById` only; no marriage, residence, workforce, or youth-love field is created by conception.
- **Guardrails:** Mutual living player pair, female aged 14–17, male partner aged 14+, proximity under 22, energy gates, existing cooldown, and reduced age multiplier. Adult married and affair behavior is unchanged.
- **Rollback plan:** Remove the youth branch and fertility multiplier helper; adult conception and the lifecycle owner remain intact.

### Graphics Change Record

- **Render owners:** `renderer/spriteDrawing.ts`, `renderer/humans.ts`, `renderer/animals.ts`, `renderer/trees.ts`, and `renderer/buildings.ts`.
- **Change:** Shared contact/cast shadows and restrained AO intensity for visible subjects.
- **Cadence:** Presentation-only, after existing per-subject viewport culling in the cached entity passes.
- **Simulation impact:** None. No `WorldState` writes, worker messages, navigation, collision, click targets, or pathing changes.
- **Accessibility/performance:** Existing reduced cosmetic-effects preference removes the cast tail and reduces AO strength; no terrain or entity cache is invalidated solely for the effect.
- **Regression coverage:** `tests/renderer.presentationLayout.test.ts`.
- **Rollback plan:** Restore the former per-renderer ellipse calls; no save or migration work is required.

---


## <u>[0.6.2]</u> — 2026-08-21

**A village that works, celebrates, talks, and grows up.** This release promotes the player-facing work completed after v0.6.1.1: reliable worker commands, living festivals, readable social life, Chronicle parity, pathing and hunt repairs, clearer building presentation, expanded dialogue, and youth love. Save compatibility: **0.6.2 exact-version policy** — start a new settlement when updating from another build.

- **Post-v0.6.1.1 release highlights** — worker commands no longer wait behind a permanently busy worker pipeline; leaders can work and receive early housing; festivals visibly interrupt ordinary routines; Chronicle events arrive newest-first with a Milestones filter; building anchors, dialogue bubbles, hunting visuals, and commute paths are repaired; live right-side charts are removed; and the split dialogue bank now carries 115 trees across seven categories.
- **Youth love begins at 14** — eligible single settlers aged 14–17 can become mutual sweethearts. Shared school attendance and childhood friendships increase the chance; a relationship never creates a marriage, household, pregnancy, workforce assignment, or scandal.
- **First loves can end naturally** — youth pairs receive a daily, school-sensitive breakup check, allowing them to grow apart without affecting adult relationship state.
- **Growing up together is possible** — if both sweethearts reach 18, their mutual youth link converts once into the existing adult courtship path with carried progress. That path alone can create a marriage, so settlers now never marry before 18.
- **Authoritative daily ownership and save safety** — `humanRelationships.ts` owns youth state; `tickLayerDaily.ts` runs the bounded daily decision using the existing human social grid; optional entity fields preserve old saves structurally, while full-moon transformation also preserves active youth-love state. `simulationInvariants.ts` now reports one-sided or adult-overlapping youth links without mutating them.
- **Regression coverage** — added `tests/youthLove.lifecycle.test.ts` for the age gate, school influence, non-marital breakup, invariant reporting, and adult handoff. Extended the authority’s owner table, cadence contract, age ladder, and invariants. Validation: focused **3 files / 40 tests**, TypeScript, scoped ESLint, full suite **63 files / 371 tests**, and production build passed. The existing circular-chunk and large-bundle build warnings remain.

### Simulation Change Record

- **Owner module:** `src/game/simulation/humanRelationships.ts`
- **Decision changed:** Youth relationship formation, persistence, natural breakup, and transfer to adult courtship.
- **Cadence:** New-calendar-day through `tickLayerDaily.ts`.
- **State fields written:** `youthLovePartnerId`, `youthLoveProgress`, `youthLoveStartedDay`; existing `courtshipPartnerId` and `courtshipProgress` only at the age-18 handoff.
- **Why the change is needed:** Settlers previously skipped directly from childhood school bonds to adult courtship, with no visible first-love phase or school effect.
- **Player-visible behavior before:** School friendships only made a later adult candidate feel closer; marriage could occur from age 16.
- **Player-visible behavior after:** Teen sweethearts may form after age 14, may drift apart, and can become adult courtship at 18; marriage is not possible earlier.
- **Performance impact:** One daily pass over existing player-human arrays with local social-grid queries; no realtime full-population scan or new tick layer.
- **New or updated tests:** `tests/youthLove.lifecycle.test.ts`; existing school-bond and simulation-invariant coverage.
- **Invariants checked:** Mutual youth links, no adult partner overlap, no direct youth marriage/pregnancy/housing/workforce state, adult handoff only at 18.
- **Save/migration impact:** New fields are optional, but the beta build retains the project’s exact-version save policy and therefore requires a new settlement when moving between builds, including v0.6.1.1 and v0.6.1.2.
- **Rollback plan:** Remove the daily `advanceYouthLove` call and optional youth fields; existing adult courtship remains intact.

---


## <u>[0.6.1.1]</u> — 2026-08-20

**Simulation governance, workforce authority, worker reliability, relationship
truth, and Moon Howler rarity (Objectives 1–10 of the regression-proofing
plan), plus the leader-workforce and spawned-pregnancy fixes.** Save
compatibility: **0.6.1.1 exact-version policy** — only this build's saves load
(0.6.1 and earlier are rejected). Suite: **50 test files / 331 tests, 0
lint/type errors**, 12 bug reports filed — all verified or closed (won't-fix).

Post-program fixes (2026-08-20 session):
- **Ambient dialogue-bank humor expanded (2026-08-21)** — added one original three-line frontier exchange to every canonical category: work, needs, social, environment, existential, chaos, and festival. The new banter covers a wandering fence, courage stew, a well-dressed crow, council-outsmarting frogs, debt-collecting clouds, a grain-shed goat, and a prize turnip. All content stays in the canonical split JSON bank with no simulation or worker behavior change. Updated `tests/dialogueTrees.splitBank.test.ts` to pin **115** unique trees and **6** festival trees. Validation: focused regression, TypeScript, scoped ESLint, full suite **62 files / 366 tests**, and production build passed. Existing circular-chunk and large-bundle warnings remain.
- **Leader works like any other settler** — the office no longer strips a valid
  workplace: `applyLeaderOccupation` preserves it (stale-only repair),
  save-load keeps a manual/auto assignment, and auto-staff may assign an idle
  leader (removed the `allowLeader` option and every `occupation !==
  LEADER_OCCUPATION` candidate exclusion). Idle/working counts are truthful
  (office alone is not a job). Bug report:
  `2026-08-20-leader-cannot-hold-workplace.md`. Tests: `leaderHouse.workforce.test.ts`,
  `workforce.transitions.test.ts`.
- **Spawned-pregnancy invariant fix** — `entityFactory.createEntity({pregnant:true})`
  now sets `pregnancyDueProgress` (same 85%–115% term formula as the conception
  owner), closing a §5 invariant hole where immigrant expecting couples
  (world-gen/immigration spawn path) were created pregnant without due progress,
  silently masked to `PREGNANCY_TICKS` by the lifecycle fallback. Bug report:
  `2026-08-20-immigrant-pregnancy-missing-due-progress.md`. Regression tests:
  `tests/simulation.invariants.test.ts` (constructor + immigrant-couple paths).
- **Dead worker-test config removed** — `vitest.browser-worker.config.ts`
  referenced `src/test/game/simWorker/*` suites that never existed post-hoist
  and is not runnable in the node vitest env (no `globalThis.Worker`); worker
  command behavior stays proven by parity-by-construction through the shared
  `applyWorkerCommand` (`workerCommand.roundtrip.test.ts`,
  `gameLoop.commandDispatch.test.ts`). knip entry removed; CHANGELOG note
  updated.
- **Worker-stall optimistic-command rollback repaired** — when the watchdog
  falls back to the main thread, `gameLoop.ts` now restores the worker's
  authoritative world before disposing the worker host, so rejected optimistic
  assignments, demolitions, and other commands cannot remain visible. Added a
  regression test in `tests/gameLoop.commandDispatch.test.ts`; bug report:
  `BUG REPORTS/2026-08-20-worker-stall-optimistic-revert.md` (verified).
- **Movement ownership consolidated** — `src/game/humanMovement.ts` is now an
  explicit compatibility re-export of the authoritative
  `src/game/simulation/humanMovement.ts`, preventing the two movement copies
  from drifting. Added a legacy-import regression assertion in
  `tests/humanMovement.test.ts`; bug report:
  `BUG REPORTS/2026-08-20-duplicate-movement-owner.md` (verified).
- **Full-codebase audit recorded** — added `docs/FULL_CODEBASE_AUDIT_2026-08-20.md`,
  `docs/OBJECTIVE_PLAN_FULL_AUDIT_2026-08-20.md`, and
  `docs/WORKER_LOGIC_AUDIT_2026-08-20.md`. Remaining objectives cover lifecycle
  golden tests, real browser-worker integration coverage, dependency-cycle
  classification, and static-audit debt triage.
- **Session validation** — full suite: **51 test files / 336 tests passed**;
  TypeScript and ESLint passed.
- **Single developer playbook added** — created
  `docs/WILDERFOLK_ONE_DOC_TO_FOLLOW.md` as the canonical operational workflow
  for audits, bug fixes, and new features. It consolidates ownership, cadence,
  worker authority, objective generation, bug reports, feature design, tests,
  change records, and end-of-session documentation requirements. The docs index
  now points to it as the starting document.
- **Feature-development process documented** — the playbook now requires a
  feature proposal, one owner and cadence, a smallest vertical slice, failure
  behavior, diagnostics, worker/main-thread parity, focused and full validation,
  save-impact review, changelog, and README updates.
- **Player/developer documentation separated** — the root `README.md` remains
  player-facing; developer workflow stays under `docs/`; `CHANGELOG.md` remains
  the versioned engineering record.
- **Documentation cleanup** — removed six disposable root-level audit output
  files (`audit-baseline.*`, `audit-knip-after-movement.*`, and
  `dependency-audit-baseline.*`) and removed the byte-identical duplicate
  `docs/THIRD_PARTY_NOTICES.md`; the canonical root `THIRD_PARTY_NOTICES.md`
  was preserved. No README changes were made.
- **Leadership invariant aligned with acting-head behavior** — the invariant
  collector now delegates leader identity validation to
  `isActingVillageHead()`, so a living elected leader remains valid during a
  temporary Moon Howler transformation while dead or invalid leaders remain
  rejected. Added the regression in `tests/simulation.invariants.test.ts` and
  governed report `BUG REPORTS/2026-08-20-leader-moonhowler-invariant-mismatch.md`.
  Focused leadership tests passed: **4 files / 42 tests**; full suite passed:
  **51 test files**.
- **Leader’s House pacing and temporary housing repaired** — changed the
  Leader’s House baseline from six to **two in-game work-days**, matching the
  normal House. Placing an unfinished Leader’s House now re-runs normal housing
  assignment so the leader’s household remains in an available completed home;
  the official manor move still occurs only after construction completes.
  Added `tests/leaderHouse.construction.test.ts` and verified
  `BUG REPORTS/2026-08-20-leader-house-build-duration.md`. Focused tests passed:
  **4 files / 39 tests**; full suite passed: **52 test files**.
- **Worker tick-error fallback repaired** — `GameWorkerHost` now reports tick-level
  faults through a typed callback, and `GameLoop` reuses the existing
  authoritative-shadow restore, worker disposal, and main-thread resume path used
  for stalls. Added regression coverage in
  `tests/gameLoop.commandDispatch.test.ts` and verified
  `BUG REPORTS/2026-08-21-worker-tick-error-does-not-fallback.md`. Focused worker
  tests passed: **2 files / 17 tests**; full suite passed: **51 files / 338 tests**.
  Scoped ESLint passed. TypeScript/build checks remain blocked by the existing
  `baseUrl` deprecation error in `tsconfig.app.json`.
- **Festivals now visibly interrupt ordinary routines** — from **15:00 through
  21:59** on an active festival day, non-innkeeper settlers leave normal work,
  school, guard patrols, commute snapping, home-stay, and free hunting to gather
  at performer camps, staffed Town Halls, or the village center. They drift and
  socialize on arrival; Moon Howler danger/priest duty and election ceremonies
  remain higher priority, while innkeepers continue running the festival tavern.
  The daily festival owner, assignments, jobs, occupants, production rules, and
  save schema are unchanged, so normal work resumes automatically at 22:00 or
  when the festival expires. Added `tests/festival.behavior.test.ts`, extended
  `tests/dayCycle.tavern.test.ts`, and verified
  `BUG REPORTS/2026-08-21-festival-participants-keep-working.md`. Validation:
  **52 test files / 341 tests**, TypeScript, and scoped ESLint passed.
- **Hunting cleanup authority and Hunt Visual lifecycle repaired** — a successful
  staffed Hunting Spot now delegates wildlife removal, reverse hunter-target
  cleanup, and spatial-index synchronization to the shared simulation helpers,
  instead of maintaining a partial daily-only death path. Hunt Visuals now prune
  against their 1.4-second wall-clock visibility window rather than 45 simulation
  ticks, preventing finished arrows from lingering in worker/render snapshots for
  speed-dependent durations. Added `tests/huntingSpot.cleanup.test.ts` and
  `tests/huntVisuals.lifecycle.test.ts`; verified reports:
  `BUG REPORTS/2026-08-21-hunting-spot-bypasses-wildlife-cleanup.md` and
  `BUG REPORTS/2026-08-21-hunt-visuals-expire-on-simulation-ticks.md`.
  Validation: **54 test files / 344 tests**, TypeScript, scoped ESLint, and the
  production build passed. Existing circular-chunk and large-bundle warnings
  remain.
- **Commute path-cache identity completed** — tile-local cache reuse now keys on
  both A* endpoint tiles, not only building/mode and the start tile. The earlier
  pixel-origin repair stopped almost-every-update cache misses; this follow-up
  prevents settlers with distinct deterministic stand tiles at the same building
  from sharing an incompatible cached route. Updated
  `tests/humanMovement.test.ts` and added the verified report
  `BUG REPORTS/2026-08-21-commute-path-cache-missing-target-tile.md`.
  Validation: focused movement/pathfinding **2 files / 9 tests**, TypeScript,
  scoped ESLint, full suite **54 files / 344 tests**, and production build passed.
- **Bug-report audit completed** — reviewed every active report under
  `BUG REPORTS/` against current owners, code, and tests. Restored the missing
  `tests/socialLife.dialogueBusy.test.ts` regression for the dialogue-busy
  predicate, then normalized the archive to a single **Resolved** status for
  solved bugs. Reports with an outstanding player-facing confirmation now say
  **Resolved — live verification pending**, while the caravan false positive
  remains **won't-fix**. Added `docs/BUG_STATUS_OVERVIEW.md`, a single full
  report table with the five remaining player test scenarios and closure steps.
  Audit suite: **55 test files / 347 tests**, TypeScript, and scoped ESLint
  passed.
- **Protected write-site ownership guard added** —
  `tests/simulation.writeOwnership.test.ts` now scans direct writes to
  pregnancy state, workplace/residence assignment, Moon Howler curse state,
  hunt targets, and village leadership. It freezes approved domain owners and
  documented delegates, requires the canonical owner for each non-transient
  decision, and confirms the legacy movement path remains a pure re-export.
- **Grid A-star upgraded without an engine migration** —
  `pathfinding.ts` keeps the sole realtime/worker-safe grid owner and now uses a
  deterministic binary min-heap instead of a linear open-set scan. This preserves
  8-way movement, blocked water/mountain cells, no diagonal corner-cutting, the
  node budget, path cache, and direct-movement fallback. EasyStar.js was not
  added because its asynchronous calculation queue would introduce a second
  scheduling contract; Phaser was not added because it is a renderer/engine
  migration rather than a pathfinding dependency. Added corner and budget
  regressions in `tests/pathfinding.test.ts`.
- **2.5D graphics roadmap added** — `docs/GRAPHICS_UPGRADE_ROADMAP.md`
  documents a cache-safe visual direction for the existing Canvas renderer. The
  first proposed bounded objective is contact shadows and occlusion depth;
  Phaser/WebGL migration and simulation-affecting visual roads are explicitly
  deferred pending measured need and separate ownership decisions.
- **Simulation depth roadmap added** — `docs/SIMULATION_DEPTH_ROADMAP.md`
  prioritizes player-readable village requests, festival outcomes, seasonal
  preparation, ecology signals, apprenticeship, and abstract expeditions. It
  defines the first bounded objective around existing `groupEvents.ts` ownership
  and explicitly keeps new content inside the worker-authoritative, fixed-cadence
  simulation contract.
- **Right-side live charts removed** — the Progress Charts view and live history
  graphs for population, ecosystem health, and pollution no longer appear in the
  player menu. Current village/resources values and lifetime records remain;
  underlying yearly statistics remain intact for save compatibility and internal
  diagnostics.
- **Chronicle worker propagation and filter parity repaired** — the event-log
  audit verified that 28 simulation modules use the canonical logger and cover
  all 13 supported Chronicle event categories. It also found and resolved two
  player-facing defects: worker deltas previously sent the oldest 128 entries
  and appended them in a newest-first log, so fresh authoritative worker events
  could be absent from the UI; deltas now send the newest prefix, merge it at the
  front without duplicate ids, and retain the shared 2,000-event bound. The UI
  now provides a direct **Milestones** filter, completing one filter per event
  category. Added `tests/simDelta.eventLog.test.ts` and
  `tests/eventLogPanel.filters.test.ts`; verified reports:
  `BUG REPORTS/2026-08-21-worker-event-log-tail-sends-oldest-events.md` and
  `BUG REPORTS/2026-08-21-chronicle-milestones-cannot-be-filtered.md`.
  Validation: **58 test files / 354 tests**, TypeScript, scoped ESLint, and the
  production build passed. Existing circular-chunk and large-bundle warnings
  remain.
- **Building footprint and dialogue readability repaired** — the Canvas audit
  found that one generic sprite anchor/scale made unusually framed building art
  look compressed or poorly grounded, and independent overhead labels could
  obscure conversations. `BuildingConfig` now supports render-only sprite scale
  and bottom-anchor metadata; the Leader’s House uses a tuned 1.32 scale and
  0.97 anchor consistently in preview, construction, and completed rendering.
  Dialogue remains directly above its speaker’s head, has priority over the
  temporary name plate, clears a leader crown, stacks nearby conversations, and
  renders above floating simulation notices. Added
  `tests/renderer.presentationLayout.test.ts`; verified reports:
  `BUG REPORTS/2026-08-21-building-sprites-use-generic-footprint-layout.md` and
  `BUG REPORTS/2026-08-21-overhead-dialogue-overlaps-labels-and-notices.md`.
  A live local playtest placed a standard House and confirmed that the running
  leader’s “Wood pile low.” dialogue bubble remained readable directly above the
  speaker. Validation: **59 test files / 359 tests**, TypeScript, scoped ESLint,
  and production build passed. Existing circular-chunk and large-bundle warnings
  remain.
- **Dialogue bubble lifetime normalized** — a short spoken phrase could remain
  above one citizen for most of an in-game day because `humanChat.ts` retained
  raw 24-tick-day display timers after the simulation moved to 72 ticks/day.
  Dialogue-tree lines now use an explicit 2.5-hour base plus 0.08 hours per
  character, while direct phrase callers convert their retained legacy duration
  at the single chat lifecycle boundary. This preserves social selection and
  simulation authority while making bubbles clear shortly after the line ends.
  Added `tests/humanChat.duration.test.ts`; report:
  `BUG REPORTS/2026-08-21-dialogue-bubbles-use-unscaled-legacy-ticks.md`.
  Validation: **60 test files / 361 tests**, TypeScript, scoped ESLint, and
  production build passed. A player live check is still pending.
- **Ambient dialogue now pairs nearby settlers** — ordinary social speech no
  longer randomly discards an available neighbor into a leader-only monologue.
  The existing dialogue bank already provides alternating two-speaker trees; the
  ambient entry point now always selects an eligible nearby participant when one
  exists, reserving solo lines for isolated settlers. Added
  `tests/humanChat.ambientPairing.test.ts`; report:
  `BUG REPORTS/2026-08-21-ambient-dialogue-often-becomes-leader-monologue.md`.
  Validation: **61 test files / 363 tests**, TypeScript, scoped ESLint, and
  production build passed. A player live check is still pending.
- **Dialogue content split into canonical categories** — the user-created
  `chaos`, `environment`, `existential`, `festival`, `needs`, `social`, and
  `work` files now form the only dialogue bank. The loader deterministically
  validates and merges all seven files for both the main thread and simulation
  worker; `festival` is now a first-class selection category. Five festival
  tree IDs/categories were normalized to prevent silent duplicate shadowing,
  and the retired `sim_dialogue_trees.json` monolith was deleted. Added
  `tests/dialogueTrees.splitBank.test.ts`; report:
  `BUG REPORTS/2026-08-21-split-dialogue-bank-has-duplicate-and-mismatched-categories.md`.
  Validation: **62 test files / 365 tests**, TypeScript, scoped ESLint, and
  production build passed.

Summary for this release:
- **Governance** — role-aware simulation invariants checker, static
  one-owner-per-decision registry, locked tick-layer order (realtime → systems
  every 4 → assign every 18 → daily every 72; 72 ticks/day).
- **Workforce** — named owner transitions (`assignWorkerTransition` /
  `removeWorkerTransition` / `addToConstructionCrew`), the leader participates
  in normal workforce assignment (may hold a workplace and be auto-staffed),
  Church manual-staffing save migration, demolition cleanup through
  the owner.
- **Worker commands** — dispatched immediately (no idle-wait dead clicks);
  FIFO ordering guarantees command results are never overwritten by stale tick
  deltas.
- **Truth fixes** — prisoners no longer wiped from prison occupants; truthful
  relationship diagnostics (interval vs active vs births); affair
  establishment/scandal moved out of the realtime path into the daily owner;
  Moon Howler replacement now a rare 15% roll (was guaranteed every full moon);
  spawned immigrant pregnancies carry a valid due progress.
- **UX commands apply instantly** — optimistic main-thread application with
  authoritative reconcile (see Fixed below).

### Technical
- **Simulation invariants (`src/game/simulation/simulationInvariants.ts`)** — new
  read-only `collectSimulationInvariantErrors(state)` + `assertSimulationInvariants()`
  enforcing SIMULATION_AUTHORITY.md §5: duplicate workplace assignment, worker/
  building mismatch (`homeBuildingId` ↔ occupants, role-aware for workplace /
  residence / prison / crew), stale demolished-building references, pregnancy
  without `pregnancyDueProgress`, non-pregnant humans retaining pregnancy state,
  at most one living Moon Howler, and leader residency. Reports errors; never
  repairs. Note: the collector is role-aware because a settler legitimately
  appears in one residence AND one workplace occupants list (the §10 sample
  would false-positive on every employed homeowner — documented in the file).
  Tests: `tests/simulation.invariants.test.ts` (27 tests).
- **Decision registry (`src/game/simulation/decisionRegistry.ts`)** — static
  one-owner-per-decision table (workforce, **housing**, construction, production,
  socialFeedback, courtship, affairs, conception, pregnancyBirth, moonHowler,
  leadership, commands) with cadence, written fields, scheduling point, and
  test files. No manager, no event bus, nothing imports it at runtime. Tests:
  `tests/simulation.decisionRegistry.test.ts` (4 tests).
- **Tick-layer schedule locked (`tests/gameTick.layerOrder.test.ts`)** — spies
  on the four layers drive the real `gameTick` and pin the order
  (realtime → systems every 4 → assign every 18 → daily every 72) and the
  per-interval counts; `TICKS_PER_DAY === 72` asserted explicitly. Comment
  added at the gameTick layer-call site.

### Changed
- **The leader can work (workforce authority).** Manual assignment now accepts
  the elected leader: they keep `occupation = "leader"` and manor residency
  while holding a normal workplace; auto-staff still never assigns the leader.
  `prepareWorkforce` no longer wipes a valid leader workplace (only stale ones).
- **Workforce writes consolidated into named transitions** in `workforce.ts` —
  `assignWorkerTransition`, `removeWorkerTransition`, `addToConstructionCrew`,
  plus the existing `transferWorkerBetweenBuildings`. `buildingActions.ts` now
  delegates manual assign/remove/builder-crew writes to these transitions
  instead of writing `occupants`/`homeBuildingId` directly; ~100 lines of
  duplicated helpers (`pickWorkerToTransfer`, `findOverstaffedDonorBuilding`,
  `completedJobBuildings`, `transferWorkerBetweenBuildings`,
  `AUTO_JOB_BUILDING_PRIORITY`, …) deleted. Duplicate-assignment prevention is
  now enforced at the transition, not just the candidate filter.
- **Manual-staff donor semantics unified** — the manual reassign path now uses
  the workforce donor list, which treats School and Town Hall as manual-staff
  buildings too (previously only Church/Prison/Barracks), so auto-rebalance
  never strips School/Town Hall workers. Perf (full sim, new transitions in the
  hot assign path): 200 pop avg 1.27 ms / p95 2.25 ms, 400 pop avg 1.64 ms /
  p95 2.82 ms — ACCEPTABLE (no regression).

### Fixed
- **Church removal verified** — removing a priest via the `removeWorker` command
  clears the Church and the daily auto-staff pass does not refill it (manual
  building rule). Covered by `tests/workforce.transitions.test.ts` (13 tests).
- **Church legacy saves reconciled (Objective 5)** — new one-time
  `church-manual-staffing` save migration (`clearAutoFilledChurches` in
  `saveLoad.ts`, tracked in `appliedSaveMigrations`): a legacy 0.6.1-line save
  whose Church was auto-filled before manual priest selection existed now loads
  with an empty Church (seats cleared through the workforce owner's
  `removeWorkerTransition`, so `homeBuildingId`/`occupation`/`job` stay
  consistent). The Church never auto-fills on the daily pass or via rebalance.
  Covered by `tests/church.manualStaffing.test.ts` (7 tests) and
  `BUG REPORTS/2026-08-20-church-auto-staffing.md` (verified).
- **Worker commands no longer wait for a busy pipeline (Objective 6)** —
  `GameLoop.applyCommand` previously dispatched only after `whenIdle()`; with
  4 ticks pipelined and refilled every frame, the worker could stay permanently
  busy and every click dead-waited (assignment / priest / demolition / repair /
  upgrade / modes). Commands now dispatch immediately — the worker processes
  messages FIFO, so the command applies to the post-tick authoritative state
  and its result arrives after older tick deltas (no stale overwrite).
  Full-world import/export still waits for idle (sanctioned). Covered by
  `tests/gameLoop.commandDispatch.test.ts` (3 tests) + `tests/workerCommand.roundtrip.test.ts`
  (9 tests: assignment, priest selection, reassignment, demolition, repair,
  upgrade, mine mode, workshop recipe) and
  `BUG REPORTS/2026-08-20-command-waits-for-worker-idle.md` (verified).
- **UX commands apply instantly (developer note resolved)** — `applyCommand`
  now applies every player command OPTIMISTICALLY to the display world through
  the same `applyWorkerCommand` domain implementation, so a click (e.g. manually
  choosing a worker for a building) shows its effect immediately instead of
  after the worker's FIFO queue drain. The authoritative `commandResult` (a
  full-snapshot delta) replaces the optimistic display on success and reverts
  to the authoritative world on failure; tick results arriving while a command
  is pending never overwrite the display; worker errors/disposal revert too.
  `SIMULATION_AUTHORITY.md` §2/§5 updated first (§13). Covered by
  `tests/gameLoop.commandDispatch.test.ts` (+3 tests: instant optimistic apply,
  tick-result non-overwrite + authoritative replace, revert on rejection).
- **Demolition repaired completely (Objective 7)** — `demolishBuilding` now
  cleans worker assignments through the workforce owner's
  `removeWorkerTransition` (single-writer law) instead of direct field writes,
  and decrements `totalBuildingsCompleted` for a completed player building so
  the in-session stat matches the load-time recompute. The building is removed
  once, stays removed across subsequent sim ticks (verified with 3 real days of
  `gameTick`), and the inspector is cleared. Covered by
  `tests/demolish.roundtrip.test.ts` (5 tests) and
  `BUG REPORTS/2026-08-20-demolish-command-failure.md` (verified).
- **Prisoners stay in prison occupants (discovered during demolition work)** —
  `syncJobBuildingOccupants` rebuilt every job building's occupants from
  `homeBuildingId` only, wiping prisoners (`prisonBuildingId`) from
  `prison.occupants` on every assign pass. Prisons are now special-cased:
  occupants = guards + prisoners. Covered by
  `tests/workforce.transitions.test.ts` (+2 tests) and
  `BUG REPORTS/2026-08-20-prisoner-occupants-wiped.md` (verified).
- **Relationship diagnostics are truthful (Objective 8)** — interval counters
  are now explicitly named (`conceptionCandidates`,
  `conceptionEligibilityRejected`, `conceptionProximityBlocked`,
  `conceptionEnergyBlocked`, `conceptionRollFailed`,
  `pregnanciesStartedThisInterval`, `birthsCompletedThisInterval`) and
  `activePregnancies` is computed from the authoritative state at flush (a
  seeded/earlier pregnancy is visible there, never inferred from the interval
  counters). `tryDailyConception` records the first gate that blocks each
  candidate (behavior preserved — probabilities untouched). Covered by
  `tests/relationshipDiagnostics.test.ts` (8 tests, incl. start→advance→birth
  lifecycle) and `BUG REPORTS/2026-08-20-diagnostics-ambiguous-counters.md`
  (verified).
- **Affair cadence resolved — no more realtime establishment (Objective 9)** —
  `SIMULATION_AUTHORITY.md` §3/§4 resolved (affair tryst progress = staggered;
  establishment/gossip/scandal decisions = new-calendar-day; realtime caught-in-
  the-act exposure only for established pairs). The realtime flirt path now
  advances tryst progress only (progress may begin before establishment) and
  never writes `affairPartnerId`; unestablished flirtation never rolls a
  scandal; `tryDailyAffairEncounter` (daily gate) is the sole establisher.
  Covered by `tests/affair.cadence.test.ts` (2 tests: golden no-establishment
  run + deterministic daily establishment) and
  `BUG REPORTS/2026-08-20-affair-establishment-dual-cadence.md` (verified).
  Measurement (`scripts/measure-relationship-feel.ts`, 60 seeded days):
  affairChecks/day 20.3, 27 establishments via the daily gate, 8 scandals,
  conception candidates/day 20.3, 1 pregnancy started, 3 births (2 from
  immigrant pregnancies — visible via activePregnancies), tick p50 0.4ms /
  p95 1.8ms; perf-all @100 pop: avg 1.24ms / p95 2.86ms ACCEPTABLE.
- **Moon Howler replacement is now rare, not guaranteed (Objective 10)** —
  `shouldApplyNewMoonHowlerCurse` required a rare replacement roll
  (`MOON_HOWLER_REPLACEMENT_CHANCE = 0.15`) on top of its base gates; RNG is
  injectable through `tickMoonHowlerCycle` so quiet moons, survivor returns,
  and rare replacements are deterministic in tests. A surviving Howler still
  returns on later full moons (never a second curse); after a kill/cure, full
  moons may be quiet. Covered by `tests/moonHowler.rare.test.ts` (7 tests) and
  `BUG REPORTS/2026-08-20-moon-howler-replacement-not-rare.md` (verified).

### Bug reports
- `BUG REPORTS/2026-08-20-moon-howler-replacement-not-rare.md` — **verified**.
- `BUG REPORTS/2026-08-20-diagnostics-ambiguous-counters.md` — **verified**.
- `BUG REPORTS/2026-08-20-demolish-command-failure.md` — **verified**.
- `BUG REPORTS/2026-08-20-prisoner-occupants-wiped.md` — **verified**.
- `BUG REPORTS/2026-08-20-command-waits-for-worker-idle.md` — **verified**
  (fixed: applyCommand dispatches immediately, no idle wait).
- `BUG REPORTS/2026-08-20-church-auto-staffing.md` — **verified** (fixed by the
  `church-manual-staffing` save migration).
- `BUG REPORTS/2026-08-20-caravan-clears-workforce-fields.md` — closed
  **won't-fix**: full-code audit proved caravan carriers are always spawned
  `trade_caravan`-faction entities (excluded from village job systems), so the
  flagged writes are entity creation/cleanup, not workforce mutations.
- `BUG REPORTS/2026-08-20-affair-establishment-dual-cadence.md` — **verified**
  (fixed: realtime path advances progress only; daily owner establishes).
- `BUG REPORTS/2026-08-20-housing-owner-not-declared.md` — **verified** (housing
  owner row added to SIMULATION_AUTHORITY.md §3 + decision registry `housing` key).

## <u>[0.6.1]</u> — 2026-08-17

**The valley thinks faster — 1,200 settlers at ~70 ms/tick.**

* `GAME_VERSION` **0.6.1**
* ⚠️ **Beta Save Policy:** this build loads only 0.6.1 saves.
* **New Start Required:** 0.6 and older saves are rejected — please start a new settlement.

### Performance
- **Human-only social grid** — social / greeting / courtship / affair queries no longer scan the wildlife-heavy mobile grid; a dedicated living-humans index (64-unit cells) makes the candidate set predictable
- **Adaptive spatial queries** — each radius query estimates grid-vs-array work and picks the cheaper strategy, so broad settlement-scale scans fall back to a plain array instead of bucket traversal
- **Staggered ambient social scans** — banter / greeting / impulse-pool / friend searches run 1-in-6 ticks per settler (deterministic buckets); courtship, affairs and gossip stay live
- **Behavior-specific radii** — greeting 48 · banter 72 · friendship 96 · courtship 90 · affair 120, instead of one population-scaled radius for everything
- **Result (benchmark, Large map, full sim):** 1,200 humans **~192 ms → ~70 ms avg** (p95 362 → 95 ms); every tier 200–1,200 passes the perf gate

### Technical
- `lifeSimulation.ts` split into domain modules — `simulation/simulationTypes` (TickContext), `simulation/simulationEntities` (entity bookkeeping), `simulation/humanRelationships` (affairs / courtship / scandal), `humanTick` (tickHumans); grass lives in `tickLayerDaily`, wildlife in `tickLayerSystems`; the monolith is gone
- `findClosestInRadius` delegates to `forEachInRadius` (single cell-walk implementation); `npm run dup` (jscpd) is clean
- `renderer.ts` split into focused renderer modules under `src/game/renderer/` — `grid`, `markers`, `particles`, `nightEffects`, `buildPreview`, `weather`, `scent`, `entityComposite`, and `overlay`; `renderer.ts` is now a thin render orchestrator
- Vite chunking updated so all renderer modules live in the `game-render` chunk

### Fixed
- **ES-1** — Night atmosphere and building glow were drawn twice per frame (once in `renderGame`, again inside `drawGameOverlay`), over-darkening nights and double-applying glow. The duplicate block was removed from `renderGame`; `drawGameOverlay` owns the full overlay pass.
- **ES-2** — Ecosystem connection lines (`drawEcoConnections`) only culled against the horizontal screen bounds, so off-screen vertical pairs could still be drawn. Vertical culling added.

### Saves
- Loads **0.6.1** saves only (exact-version policy); older saves are rejected — start a new settlement.

## <u>[0.6]</u> — 2026-08-17

**Build, flow, and grow: watch the valley transform.**

* `GAME_VERSION` **0.6**
* ⚠️ **Beta Save Policy:** This build loads only 0.6 saves.
* **Compatibility Dropped:** Historical-save compatibility is no longer supported.
* **New Start Required:** Saves from other builds are rejected, so please start a new settlement.

### Added
- **🎣 Fishing Spot (Phase 6: rivers feed)** — a new Food building that must straddle water (a dock): staffed fishers haul `8 + 4×workers` food per day, thin in winter (55%), rich in fall (115%). Safer than hunting — no wolves fight back. Generated sprite `fishingspot.png`
- **🌳 Wildlife Preserve (Phase 6: ecology tools)** — a new Community building: fenced wild grove that **restores ecosystem health +4** and shows the valley you're giving back. No workers
- **📜 Valley Chronicle (Phase 7: people become history)** — the victory-path replacement: **9 chapter milestones** (The Foundation → The First Harvest → The Great Hunt → The River's Gift → The Iron Age → The Market Opens → Keeper of the Wild → The Alliance → A Century). Each unlocks once, logs to the chronicle, grants a small reward, and appears as a **center-screen title card**. Progress lives in Progress → Goals. No win/lose — the valley just keeps living
- **🌄 Cinematic moments (Phase 8: feel)** — a title card marks your **founding** and every **chronicle chapter** unlock; **construction now builds up** visually — scaffolds grow from 45% to full size as progress rises
- **🤝 Relationships (Phase 7: relationship webs)** — settlers build **friendships** from shared work, shared homes and childhood school bonds (become friends at 60); **feuds** start when a spouse catches a cheater with a paramour, drain energy daily, and slowly heal. Friends lift each other's energy; the chronicle log tells both stories
- **🎓 Apprenticeships (Phase 7: skills pass on)** — a master (skill ≥ 40) at a staffed production building takes on the nearest juvenile; the apprentice learns fast under a good master and **graduates at skill 50** into the trade. Building panels show who is teaching whom
- **👑 Dynasties (Phase 7: family legacy)** — the Goals tab lists **living dynasties** (surnames across generations), and a true **three-generation dynasty unlocks a Valley Chronicle chapter** ("A Dynasty", +200 gold)
- **🗳️ Elections are real ballots (Phase 7: vote-support)** — every adult settler votes; **merit stays the strongest force** (a candidate ahead by >15 points wins every ballot), while **friendships boost and feuds can cancel a vote** — bonds only tip close races. Results log as "X of Y ballots", and the announcement reads "Elected by ballot"
- **🔩 Iron — a real resource at last** — the economy audit found "iron" gear was secretly paid in wood+stone+gold; now **iron is a true fifth resource**: the **Mine gains an Extract mode (🪨 Stone / 🔩 Iron)**, and all **Blacksmith forge orders cost iron** (Spears → Ballistae, ~15–40 each). Iron shows in the header (lg+), forge cost chips, challenge rewards, and the Ironport trade route pays iron. Mine iron mode yields ~21/day; the forge is now an iron sink, not a gold sink. (Audit → `docs/private/ECONOMY_AUDIT_2026-08-17.md`)
- **🎓 First-spring guide** — a living, step-by-step tutorial walks new players through their first year (build a house → plant a farm → assign workers → secure wood/meat → earn gold → prepare for winter → year two). It's a **non-modal banner** that auto-advances as you actually do each thing, and can be **skipped at any time**. New-settlement screen has a **First-spring guide On/Off choice** (remembered) — turn it off to start completely free, no tutorial at all
- **🏚️ Wood Storehouse** — a new Resources building (`storehouse_wood.png`) that shelters **+800 wood storage** for winter fuel; the base wood cap is 500 → **800**, so a 50-pop village can finally bank a winter (~900 needed)
- **🍞 Food keeps longer** — spoilage drops **3% → 2%/day** and the base food cap rises to 800 (silos still cut further); banking food for winter is now viable
- **💰 Gold has a cap** — 20,000 (was uncapped); the late-game snowball stops and the header shows the cap
- **🌾 Farms reward workers** — farm output now scales `12 + 5×workers` (was a flat 22), so a fully-staffed farm out-produces an empty one

### Changed
- **Great City challenge reward nerfed** — 1,000×4 + 500 iron → **400×4 + 200 iron** (the mid-game economy eraser is gone)
- **Placement is unambiguous (external review P0)** — placing a building now floats **`🔨 House · −40w −10s −5g · 2d`** at the site: cost charged now, build time shown, so the click's commit is obvious; header resource badges now **pop on decrease too** (rose ring) so spending is visible
- **One primary prompt (external review P0)** — while the first-spring guide's "build a house" step is live, the duplicate "Build shelter" focus hint is suppressed; the guide is the single call to action
- **Version/save docs corrected (external review P1)** — README, in-game roadmap and `ARCHITECTURE.md` now all state the current `0.5.4.2` + exact-version save policy (no more stale `0.5.4.1`/`0.4…0.5.1` claims)
- **Hygiene (external review P1/P2)** — "5 valleys" copy fixed to 6; stray `Wilderfolk - Snelkoppeling.lnk` removed from `src/game/`
- **Charts subtab (Progress tab)** — a rolling ~40-day view that makes the valley legible: the **food chain** (humans/wolves/rabbits/deer/foxes on one chart), **ecosystem health & pollution**, and **gold/food/wood/stone trends** — the loop you could only feel before, you can now read
- **Victory paths removed** (redesign) — the four hard win conditions (Eco-Utopia, Great City, Trade Empire, Harmony) are gone: they were not well thought out as end conditions and locked the sandbox into arbitrary targets. The game is now a **pure frontier sandbox** — no forced win, no victory banners; optional Challenges keep rewarding milestones, and the **village portrait** ("how history sees you") remains the live story readout. The system is slated for a proper redesign later.

### Performance
- **Quality**   pathfinding, painted valley, economy ledger, quests, trade, elections, multi-select, decor, SFX, weather, App split updated

---

## [0.5.4.2] — 2026-08-15

**The valley rises — painted relief, rivers that run, and upgrades you can see.**

- `GAME_VERSION` **0.5.4.2** · 

### Added
- **🦌 The Passing Herds** — every autumn a herd of deer crosses the valley: they graze, they are huntable, and they leave after a week. **The herds remember** — every deer you take this year makes next year's herd smaller (feast now, thinner autumns later); let them pass unharmed and they come back fat as ever
- **🎉 Seasonal festivals** — the village now holds a 5-day festival at the start of every season (Spring Revel · Midsummer Feast · Harvest Festival · Frostfall Feast): **20 guaranteed festival days per year**, with the old random festivals on top
- **🍺 Taverns never close during festivals** — the innkeeper works all day and night while the party is on, so the pub stays open around the clock
- **🌷 Decor & village beauty** — new **Decor** build tab (garden, statue, lamp, wooden fence, all procedural art). Decor stamps neighborhood beauty: settlers drift toward pretty spots in free time (and a 💐 mood lift), and the Population panel shows a **Village mood** readout fed by how much beauty surrounds your settlers
- **⛈️ Weather with real consequences** (game-feel Phase 3.4) — weather is no longer just a tint. Storm days slowly damage your buildings (recoverable with the 🔧 Repair button, halved by Fortification research, never destroying a building); **Drought cuts farm & greenhouse harvests to half**, Rain gives them a small boost
- **See the storm bite** — when a storm batters your buildings, the damage is now visible on the map: debris particles fly and a ⛈️ warning floats up from each battered roof (not just a toast)
- **🏔️ 2.5D painted relief** — the valley now reads as a landscape, not colored blocks. Coastlines and rivers get **hand-painted shores** from a painted grass-biome tileset (blob-autotiled grass↔water transitions, mirror-flipped to fill every corner), and **hills and peaks physically rise** out of the plain: raised surfaces with sun-lit edges and shaded cliff faces dropping to the lowland and water below. Buildings, settlers and props **ride the terrain** — nothing floats on slopes. Flat ground, water shimmer, season wash and zoom LOD all unchanged
- **🪵 Painted dirt hills** — Hills, Rocky and Mountain relief surfaces stamp a hand-painted seamless soil texture (matching the painted coasts)
- **🔨 Upgrades you can see** — an upgraded building now reads at a glance: **Lv2** grows a warm new roof and a chimney, **Lv3** a stronger roof, a soft gold rim, and a gentle glow at night (on top of the existing gold trim + pennant)

### Fixed
- **The herds survive a save/load** — a save made mid-migration used to drop the active herd and its year-to-year memory (the deer then lingered forever as permanent strays); the migration state now rides in the save schema, pinned by a regression test
- **No double election gossip during ceremonies** — the daily gossip roll ran *and* the ceremony's own tick gates rolled again on day-boundary ticks (72 % 18 = 0, 72 % 24 = 0), so a ceremony's gossip/tension phases fired twice on boundary days; the daily layer now stands down while a ceremony is running
- **The valley is lit at founding** — the colony now starts at 08:00 instead of midnight, so the founding scene no longer opens in pitch darkness (settlers arrive to a lit valley with visible water)
- **Rivers look like rivers** (new maps) — a river now carves a **whole-tile water band 3–5 tiles across** (wider at confluences) instead of a 1-tile thread, and the old thin blue "stream" stroke is gone — the painted water and painted shores carry the look. **Riverlands and Coastal maps finally get rivers**: river sources now form at ~70% of each preset's reachable elevation, so low-lying valleys no longer come up dry
- **Build menu switching works** — with a building tool selected you can now jump to any other build category and pick a different building directly; previously the category tab was pinned to the selected tool, so you had to cancel before switching (EM-8)

### Performance
- **One entity index build per tick instead of three** (cadence audit) — the entity-by-type index was rebuilt twice inside `gameTick` plus once for the render catalog; ticks without births/deaths/type-changes now reuse identity-stable buckets and the catalog skips its rebuild. Small measured win (~3% at 1,200 settlers), groundwork for the v0.6 capacity work

### Technical
- **App.tsx split (Phase 4)** — `VisitorCampPanel`, `SelectedEntityPanel`, `BigNewsBanner`, `ActiveEventBanner` and `ShortcutsOverlay` extracted into `src/components/`; App.tsx 2917 → 2270 lines
- **Beta save policy** — dropped the historical-save gate (`COMPATIBLE_SAVE_VERSIONS`); `parseSaveJson` now accepts only the exact current `_version`. A save from any other build is rejected with a clear message; `saveVersion.gate.test.ts` pins the new gate

---

## [0.5.4] — 2026-08-11 

**Six valleys to settle — painted lands, walking pioneers, and a frontier that breathes.**

`GAME_VERSION` **0.5.4** · continue colonies from **0.4.x – 0.5.3**.  
Feature table → `ROADMAP.md`

### Added
- **Choose your land** — the new-settlement screen is a painted gallery: each of the **six valleys** (Verdant, Mountainous, Coastal, Arid, Harsh, and the new **Riverlands** marshland) is a tiny landscape card, and map size is a slim segmented control
- **Settlers walk properly** — human sprites can now be **4-frame walk sheets** (landscape PNGs) and the renderer animates real leg-swing frames; single-frame art still works as before. Unset outfit variants now spread across the village instead of everyone wearing outfit 0
- **Human sprite pack** — **8 outfits per gender** (was 4) and dedicated **toddler art** for kids (no more shrunk adults); a settler's standing pose now matches their outfit
- **Pavement roads** — roads and their junctions tile the seamless `tile_pavement` texture (with a flat-fill fallback while it loads)
- **The valley got painted** — procedural decor pass: snow mounds, beach ripples, clustered rocks, and tiny meadow flowers (no new art needed)
- **Titles sway elections** — settlers who earned a title (**Moonslayer**, **Howlerbane**) carry **+8 merit** into leadership votes; the title shows in the race standings and announcements
- **Schools are your call now** — teachers are **manually assigned** (no auto-fill, so you pick the personality shaping the kids), and each school caps attendance at **10 children** — a full classroom means building a second school
- **Kids are gossip couriers** — a child at school whose parent carries an established affair may let it slip, exposing the scandal as a rumor (🤫 whispered…). One slip per child per day — the schoolyard does the church's gossip work
- **Schoolyard bonds** — kids at school befriend classmates (👫 every ~5 school days, up to 3 friends); those childhood bonds follow them into adulthood and nudge who they court — a friend counts as half the distance
- **Multi-select workers** — shift-click settlers to select several at once (every selected settler shows a ring); select a building and one button assigns them all
- **Sound of the work** — the village has ambience now: soft work sounds (chopping, mining, hammering, farming, gathering) whenever staffed production is active, and quiet footsteps pitched by the surface underfoot (grass, stone, snow, forest, water). Throttled and unobtrusive — the dramatic sounds (hunts, deaths, the Moon Howler) were already wired

### Fixed
- **Saves from the current build now load** — v0.5.3 tagged its saves with a version the loader rejected, so a save made in the current build could never be read back (colony lost on refresh). The version gate accepts the current version, and a test now pins it for every future bump
- **Worker-command validation tests are running again** — three regression tests (pinning the forge/trade command validator to the real catalogs) sat outside the test suite and silently never ran; they're back in the gate
- **The hotel renders as a building** — its sprite was a JPEG wearing a `.png` name (no transparency), so it drew as a rectangle box; converted to a real transparent RGBA sprite
- **Rivers are rivers** (new maps) — the channel used to carve exactly one tile wide (a trickle); now it widens into a 2–4 tile channel in the lowlands and narrows to a stream on slopes. Existing saves keep their old terrain
- **Animals respect the water** — wildlife wades shallow water but slides along riverbanks instead of walking straight through rivers and deep water
- **The valley stops crying wolf** — three false "nature is hurt" alarms fixed: a **full meadow** no longer reads as overgrazed (it has regrow potential), a map that simply **spawned no wolves** is a caution instead of an instant crisis, and the stage now needs a **3-day warning window** before it escalates instead of dropping after one day

---

## [0.5.3] — 2026-08-07

**The night hunts back — Moon Howler exorcism overhaul, personality traits, and the deepest playtest pass yet.**

- `GAME_VERSION` **0.5.3** · continue colonies from **0.4.x – 0.5.2**.  
- Feature table → `ROADMAP.md` · Moon Howler release notes → `docs/marketing/moon-howler-overhaul.md`

### Fixed
- **Rivers actually flow** — world-gen rivers now follow a smoothed elevation gradient from mountain peaks (with a basin-bypass fallback) and carve their channel into real water tiles; before, greedy descents died on spiky noise and rivers rendered as land on every preset
- **Clicking a citizen selects them again** — grass tiles (spawned first, 10.8px hit radius) won the click hit-test race over settlers standing on them; scenery is no longer click-selectable
- **Eco metrics no longer over-tick** — pollution / ecosystem health / biodiversity refresh once per day instead of 18×/day (pure waste removed)
- **Build hints respect tutorials-off** — the floating “Placing X” banner and the Build panel strip keep their functional bits (Done/Cancel, Rotate) but drop the how-to sentences once tutorials are disabled
- **Placement hint shows once ever** — the “Click map repeatedly to place more” text appears for the first-ever build session (tutorials on), is remembered in localStorage, and never nags per building again
- **No empty ring when zoomed out** — the camera clamp now accounts for the visible viewport: zooming out on a small map pins the view to the world center instead of exposing empty space around it (3 regression tests)
- **Moon Howler exorcism window documented correctly** — the sim breaks the curse on the **full-moon night** (20:00 → before 06:00) while the settler is still in 🌝 form, not at 7am work start; the tutorial said "dawn" and no test locked the window in. Tutorial copy now says the night window, and `moonHowler.cureWindow.test.ts` locks the window + the 7am skip (also fixed the stale "revert at 7am" note — it's 6am)

### Added
- **Placement banner removed** — building placement is now shown by the ghost on the map only; a thin "Placing X — Esc / right-click stops" line in the build panel keeps the exit discoverable (the old green banner is gone)
- **Slower baseline pacing** — a full in-game day now takes ~48 real seconds at 1× speed (was 24s); 72 ticks/day is unchanged, all speeds scale (0.5× ≈ 96s, 2× ≈ 24s)
- **Hospital is worth building** — pregnant and low-energy settlers now take clinic visits *during work hours* (walk to the ward + get treated on arrival), not just in free time or by chance proximity
- **Arrow flight FX for free-roam hunts** — hungry settlers chasing deer/rabbits now show the same dashed-arrow animation as Hunting Spots
- **New-settler notification** — immigrants arriving at the village now raise a header toast (with camera focus), not just floating text
- **Visitor intent made visible** — arrival toasts say what the group offers and clicking one selects the camp, opening the inspector with its talk / trade / refugee actions
- **No visitors in week 1** — the first visitor group now arrives day 7–14 instead of day 3–7, so the founding burst is undisturbed
- **Settler personality traits** — every villager carries **three** traits from a pool of **14** (💪 Hardy, 🛡️ Brave, 🗣️ Gregarious, 🐇 Timid, 🌿 Greenthumb, 🍀 Lucky, 💗 Nurturing, 🔮 Insightful, 🦁 Chivalrous, 🔨 Resourceful, 🏔️ Stoic, ✨ Graceful, 🦉 Intuitive, 🔥 Fierce) that subtly shape how they live: energy burn, hunting range, courtship pace, winter cold, conception luck, research speed, child maturation, militia strength, construction speed, grief recovery, and workplace banter. Children inherit each parent trait by a 50% chance (DNA-style) — a child can take after mom, dad, both, or neither. Assignment is softly gender-weighted: community & wisdom traits (nurturing, insightful, gregarious, graceful, intuitive, fierce) skew toward women; frontier traits (hardy, brave, chivalrous, resourceful, stoic) toward men — everyone can still draw any trait. Traits show in the inspector with tooltips
- **Clickable mini-map** — the map widget now jumps the camera to wherever you click, so scouting and panning are one click away (also listed in the ? shortcuts overlay)
- **New games default to Small** — new-game setup preselects Small (800×600), the size the landscape renders best at; Medium stays selectable
- **Auto-staff confirms itself** — the Auto-staff button toasts ⚒️ how many settlers it assigned, or an info note when everything is already staffed / nobody is available (2 regression tests)
- **Right-drag pan documented** — the ? shortcuts overlay now lists right-click drag as a panning shortcut
- **Moon Howler exorcism overhaul** — churches hold **up to 4 priests** (cure chance 35% → 71%); on full-moon nights priests leave home to **hunt the howler** — the rite fires when they close in (range-gated, no teleport), and a howler that stays away survives the night. A failed rite can kill the priest, but **Barracks guards nearby roll to save them** (extra roll, not guaranteed); a fallen priest scares the survivors into retreating. Active Moon Howlers show as a **pulsing red dot** on the minimap + a red ring on the map, and any howler that slips indoors is dragged back out to hunt. Settlers who **slay a Moon Howler earn the title *Moonslayer***; priests who break a curse earn ***Howlerbane*** (shown after their name)

### Performance
- **Two redundant O(n) scans removed per sim tick** — the moon-Howler cycle reuses the entity-by-type index `gameTick` already builds (rebuilding only when moon forms actually transform/revert), and the realtime layer reuses the tick-start alive-entity list instead of re-filtering `state.entities`. Behavior unchanged, verified by regression tests (40 tests)

---

## [0.5.2] — 2026-08-06

**A game-feel and depth pass — flowing water, living light, real trade, and elections that matter.**

`GAME_VERSION` **0.5.2** · continue colonies from **0.4.x – 0.5.1**.  
Feature table → `ROADMAP.md`

### Added
- **Water & terrain** — own seamless shallow/deep water sprites, flowing wave bands, shore reflection, zoom-5 terrain LOD, per-tile terrain-atlas variation (softer bevels, painted coasts), own seamless wooden bridge sprite
- **Light & season** — warm light pools on the plaza at night, season-transition lerp, ambient particles (footstep dust, sawdust), ambient-occlusion pools under trees and buildings, water shimmer + fall leaves / winter snow-dust
- **Elections every 2 years** — 3 months of gossip buildup before the vote; the elected head makes a promise — keeping it pays
- **Real visitor trade** — visitor groups carry gold purses (no minted gold); reputation now shifts prices and raid odds, with tooltips on the ⭐ badge
- **Traveling smith quest** — a visitor asks for 20 wood, pays gold and reputation
- **Economy ledger** — "Food this day": production vs consumption in the Village tab
- **Grid pathfinding** — settlers and visitors route around water and mountains
- **Click-to-focus notifications** — toasts jump the camera to the subject
- **Favorite citizen follow** + closer zoom (max 5)
- **Level-based building visuals** — gold trim (Lv2+) and pennant (Lv3+)
- **Hunting Spot prey selection** (auto / deer / rabbit / wolf) + arrow-flight visuals
- **Village portrait** — richer Progress → Goals panel
- **Founding & tutorial polish** — no instant visitors at founding; "Show tutorial tips" toggle; dismissed tips persist; tips auto-acknowledge after 20s (never nag)

### Changed
- **Renderer** — a PixiJS v8 GPU renderer was tried, then removed: the game is **Canvas 2D only**, with baked terrain layers and a camera-decoupled entity layer; the sim worker is opt-in (`VITE_USE_GAME_WORKER=1`), main-thread ticks by default
- **Weather** — re-rolls every ~2.8 colony days (was ~60 — rain was almost never seen)
- **Hotels** — lodging is free (no gold minted from nothing); the "Hotel full" toast fires whenever at capacity
- **Build** — trees are cleared under new footprints (no more forests inside walls); collapsible building panel

### Fixed
- **Command validation drift** — Iron Swords / Scale Mail / Tower Ballistae forge orders and the "Sell wood" visitor trade now work (the validator silently dropped them); the worker advertises the real `GAME_VERSION`
- Buildings drew 2×margin px right/down (entity-layer blit sign error)
- Rival camp buildings no longer count as the player's
- Recruits spawn on valid land (never water or mountains)
- Wildlife tick skipped an entity after every in-tick death (splice during iteration)
- Quick-start tutorial no longer re-shows after skipping

### Tech
- Housing assignment builds family units once (was 24×/pass); remaining O(H²) scans removed in tickHumans
- Smoother render loop — cached layout, snapshot dirty-flag, camera-decoupled entity layer; nature tab scans only when open
- Command validation derives allowed values from source catalogs; 13 non-null assertions hardened; 26 redundant casts removed; `gameTypes` imports hoisted

### Saves
- Continues from **0.4.x – 0.5.1**

---

## [0.5.1] — 2026-07-30

**The valley feels truer and clearer.**

`GAME_VERSION` **0.5.1** · continue colonies from **0.4.x / 0.5.0**.  
Feature table → `ROADMAP.md`

### Changed
- **Raid gold** — outgoing spoils stay grounded (no unbounded free gold)
- **Outgoing raid marches** — clearer lines on the map
- **Strained valley** — hunters and Nature signal when game runs thin

### Saves
- Continues from **0.4.x** and **0.5.0**

---

## [0.5.0] — 2026-07-30

**The valley scales — kin, beasts, and forge-steel.**

`GAME_VERSION` **0.5.0** · continue colonies from **0.4**.  
Marketing kit → `docs/archive/MARKETING_v0.5.0.md` · Feature table → `ROADMAP.md` · Archive → `docs/archive/ROADMAP_0.5.0.md`

### Added
- **Forge tier 5** — Iron Swords, Scale Mail, Bastion Towers
- Intro **v0.5 milestone ribbon** + version tagline
- README **v0.5.0** hero — scale, trust, steel, life
- Spatial grids, Web Worker sim, OffscreenCanvas layers, leaner tick paths

### Fixed — sim trust
- **Moon Howlers** — job/home/prison restore; load form resync; howl cadence; cure housing
- **Raids** — counter-raid pairing; lost-raid deaths; immigration respects pop cap
- **Housing** — faster assign; household minors; orphans on death; father-first custody
- **Life / hunt** — honest meals, prison days, prey cleanup, day-scaled patrol & leisure

### Changed
- Forge progression, multi-smith pace, layout toasts, full Armament checklist
- Smoother large-valley foundation for towns that grow

### Also in this era — living valley & clearer days (July 30, 2026)

A big playability and presentation pass: the map reads as a place, the day has room to breathe, and the village’s people and ecology show up more clearly on screen.

#### Map & landscape
- **Painted ground** — seamless grass, dirt, sand, and water fills replace flat color blocks
- **Soft biome edges** — neighboring terrain blends (meadows into hills, shores into water) with a light shore lip
- **Living clutter** — bushes, stumps, grass tufts, and rock flecks scatter by terrain; forests and meadows feel fuller
- **Richer woods** — denser tree clusters, extra trees on forest tiles, more undergrowth near trunks
- **Seasons on the land** — spring/summer/fall/winter wash the whole ground layer (not a permanent “spring” bake)
- **Quieter grid & light** — play-mode grid and sun wash step back so the painted map leads

#### Day, work & lodging
- **Richer day clock** — 72 sim steps per day (3 per clock hour) so people can walk, work, and socialize without the day vanishing
- **Hotel** — build a staffed inn (2 Hoteliers); up to **4 visitors** pay gold for a bed and leave after morning
- **Tavern evenings** — Innkeepers work the evening shift; the pub stays a night-life hub
- **Remarriage** — after divorce (or when single again), settlers can court and marry cleanly

#### Ecology you can read
- **Valley stages** on the Nature tab: **Stable → Strained → Damaged → Collapse**
- Clear **drivers** (grazing, predators/prey, hunting pressure, town footprint) and short “what helps” tips
- **Focus & alerts** when the valley needs care — light pressure first, serious outcomes only if you keep ignoring the wild
- Hunt and farm yields respond gently at higher strain so the food chain stays part of the story

#### Leadership & civic life
- **Village head on the map** — crown, gold ring, name plate; header chip to find them; minimap marker
- **Five-year terms** — founding lead until Year 5, then merit elections every 5 years (ceremony, gossip, revelry)
- **Town Hall & Hospital** keep richer people-facing roles (petitions, care) alongside production

#### Build & quality-of-life
- **Build hotkeys 1–9** pick real building types for faster placement
- **Market-gated trade** — long routes need a completed Market (commerce as a real milestone)
- **Player-facing docs** — root `README.md` covers hotel, valley stages, elections, day length, and leadership

#### For developers (tooling)
- **knip** + **dependency-cruiser** — `npm run audit:knip` / `audit:deps` / `audit`
- Focused regression tests for day cadence, hotel checkout, leadership, and build hotkeys
- **Flat repo layout** — game package lives at the repository root (`src/`, `public/`, `package.json`); no nested `app/` folder

---

### Fixed — social interaction system (July 20, 2026)

**Bug tracker:** `docs/private/BUGS_TRACKER.md` — chat/dialogue cleanup + groupEvents perf pass

- **`humanChat.ts`** — `cleanupEntityDialogueState()` removes a dead settler's dialogue session and clears `chatDialogueSessionKey` / `chatPartnerId` / `chatPhrase` / `chatTicks`
- **`dayCycle.ts`** — death cleanup now calls `cleanupEntityDialogueState()` via `finalizeHumanDeath()`, fixing stale session leaks when chat partners die
- **`dialogueTrees.ts`** — `treesById` Map replaces O(n) `.find()` in `getDialogueTreeById()` for the 95 dialogue trees
- **`humanChat.ts` bubble wrap** — `wrapChatLines()` now appends `…` to the last visible line when text overflows 3 lines instead of silently dropping words
- **`lifeSimulation.ts`** — marriage "Yes!" bubbles go through `sayHumanChatPhrase()`; duplicated divorce residence reassignment consolidated into `reassignDivorcedResidences()`
- **`groupEvents.ts`** — visitor/rival tick loops use alive-entity Map + deer cursor instead of repeated `allAlive.find()` scans; `rollYearlyWorldEvent()` guards against empty event pool; refugee admission computes `playerHumanCount()` once

### Added — spatial perf & query metrics (July 8, 2026)

**Priority 1–4 implemented; #5 (skip mobile rebuild) and #6 (type-partitioned buckets) deferred until profiling shows need.**

- **Hunt reverse index** — `buildHuntTargetByPreyIndex(byType)` built once per tick → `ctx.huntTargetByPreyId`; `clearHuntersTargetingPrey` uses `Map<preyId, Set<hunterId>>` instead of full `entityById` scans
- **`AdjacencyIndex` event-driven** (`adjacencyIndex.ts`) — sparse 80px cell map for barn/road/market placement bonuses; lives on `WorldState.adjacency`; `syncAdjacency` on completion, `unindexAdjacency` on demolish; production loop reuses index (no per-tick full rebuild); lookups only for production consumer types
- **Tree/grass grids event-driven** — `syncTreeSimGrid` / `syncGrassRenderGrid` skip rebuild when grid instance is reused; mid-tick updates via `syncSpatialGridEntity`
- **Mobile grid unchanged** — `syncMobileSimGrid` still full `rebuild()` every tick (runs first at tick start)
- **Influence layer removed** — deprecated `EntitySpatialGrid.influence` API
- **`entityById` event-driven index** (`entityIndex.ts`) — `WorldState.entityById` Map reused across ticks (not saved); `indexEntity` on birth, `unindexEntity` / `killHuman` delete on death; `ensureEntityByIdMap` only rebuilds once after load/init; no per-tick O(n) reconcile; `worldEvents`, `defenseStructures`, `frontierCombat` use persisted map

**Spatial query metrics — gateway (`tickQueries.ts`):**

- Sim hot-path queries via `findClosestInEntityGrid`, `forEachInEntityGrid`, `queryIsNearRoad`, `queryRoadAvoidance`
- **`lifeSimulation.ts`** — no direct `withSpatialQuery` / `recordSpatialCandidate` branches

### Removed — farm proximity energy bonus (July 8, 2026)

- **Farm field grazing** — removed passive +120 energy / 15% tick when near farm/greenhouse (bypassed `state.resources.food`, no design doc); meals + farm production + hunting remain
- **`BuildingProximityIndex`** — deleted (`buildingProximityIndex.ts`); only consumer was the removed bonus; `building_near` metrics category removed

### Fixed — engine & loop bugs (July 8, 2026)

**Bug tracker:** `docs/private/BUGS_TRACKER.md` Batch EA #1–#7

- **EA-1** — `computeRoadLayoutStamp(roads)` replaces count-only `roadAvoidanceStamp`; road demolish clears avoidance index
- **EA-2** — building repair requires **alive** occupants (`entityById`), not `occupants.length`
- **EA-3** — workshop `Needs worker` path verified reachable (workshop omits `staffed` guard)
- **EA-4** — grass reproduction allows `x/y ∈ [0, width/height]` (no border dead zones)
- **EA-5** — `setSession` / `setWorld` notify UI after worker `importSave` completes
- **EA-6** — redundant building proximity ensure resolved by removing farm proximity index
- **EA-7** — `spawnGrassPatch` bounds aligned with sim reproduction check

### Fixed — spatial perf audit follow-ups (July 8, 2026)

- **`tickHumans` social pool** — `allHumans` includes same-tick `newEntities` humans (deduped by id)
- **`tickWildlife` tamed hunt** — removed redundant pre-query `syncSpatialGridEntity`
- **`buildWildlifePopulationSnapshot`** — `newByType` zero-initialized per wildlife type

### Fixed — audit mass-fix session (July 8, 2026)

**Bug tracker:** `docs/private/BUGS_TRACKER.md` — **429** registry IDs (**391 fixed**, **24 info**, **0 open/partial**); Batches Q, S, U, V, W, T (87), AP (8)

- **simWorker (W):** command/render desync — delta always applied on command success; headless commands; per-op validation; `sendCommand()` rejects on failure; `applySimTickDelta` before render parse
- **simBuffers (V):** `safeF32` NaN guard; screen-shake cleared in draw loop; `RESIDENCE_BUILDING_NONE` sentinel; bucket cache keyed on tick + meta
- **UI (S + AP):** stale `worldRef` canvas clicks; panel crash guards; stable `GameHeader` callbacks; single big-news dismiss; `getBuildingConfig()` fallback
- **Simulation (Q + T):** werewolf occupant/residence sync; rival building placement block; combined challenge progress; affair/hunt/divorce fixes; skills + `moonHowlerSaved` persisted on save
- **Engine (U):** education graduation guard; wildlife counts exclude humans; `byType` rebuild after church cure
- **Renderer (T):** entity cache rebuilds on camera pan; building glow from sim occupants; `finalizeMoonHowlerDeath` on kill
- **Affairs (T-M14/T-M41):** scandal sentence extends when already imprisoned for scandal; `tryExposeCaughtAffairForPair` routes caught rolls through lower entity id
- **Tests:** **390/390** vitest (71 files) — affair/prison/social integration hardened; test debt cleared (`stats.test.ts` founding `birthYear: -1`; `lifeSimulation.prison.test.ts` `withRepeatingRandom` soak)
- **Founding wildlife:** init spawns keep `birthYear: -1`; runtime replenish sets `recordBirthYear: true`
- **Hygiene:** shared `nodeRuntime.ts` disk loader; `overlapsPlayerBuilding` delegates to `overlapsAnyBuilding`; ESLint clean (`IntroScreen` purity, App hook deps, perf scripts)

### Changed — town perf script (`perf-97.ts`, July 8, 2026)

- **Reproducible spawns:** mulberry32 seed 42 (was `Math.random()`)
- **Diagnostics:** per-tick alive min/final; map/`nextEntityId` guards; optional dialogue preload (`SIM_PRELOAD_DIALOGUE=1`)
- **Focus:** `SIM_FULL_SIM=1` disables viewport culling; `process.exitCode` on failure

### Fixed — city benchmark gate (`benchmark-city.ts`, July 8, 2026)

- **Gate metric:** PASS/FAIL uses **steady-state p95** (all post-warmup ticks), not sparse `PERF_SAMPLE_EVERY` samples
- **Loop hygiene:** single `maintainCityBenchmarkState` after tick; `getSimFocus` per tick; alive sampled before maintenance
- **Metrics:** spatial query instrumentation starts at first steady tick (after warmup)
- **CI:** `process.exitCode` instead of `process.exit()`; `BENCHMARK_GATE` enabled when unset or `'1'`
- **Percentile:** nearest-rank p95 documented (differs from Excel/Numpy interpolation)

### Added — frontier raid response & balance (July 8, 2026)

- **Outgoing raid phase** — `launchRaidOnRival()` dispatches a war-band; rival may **offer tribute** or **choose to fight**; player always gets **Accept tribute** / **Decline — attack anyway** or **Press the attack** (`pendingOutgoingRaidEvents`, `respondToOutgoingRaidEvent`)
- **Raid vs counter-raid labels** — proactive strike = “Raid their camp”; retaliation after an incoming war-band = “Counter-raid their camp” (`isCounterRaidOnRival`, `getOutgoingRaidActionLabel`)
- **Population-scaled raid casualties** — victories and barricade holds always cost lives; tiers scale with village size (`getRaidCasualtyBounds`)
- **Raid loot bundles** — incoming defense can lose food/wood/stone/gold; outgoing wins grant multi-resource spoils (`RaidLootBundle`, `formatRaidLootSummary` on banners)
- **Peace + outgoing marches** — treaties recall in-flight player war-bands (`cancelPendingOutgoingRaidsForRival`)
- **Raid participant rewards** — everyone who fights earns **Guard** skill XP (`rewardRaidParticipants`, `getRaidParticipants`); tier scales with outcome (decisive win 1.1 → defeat 0.4 / outgoing success 1.0 → fail 0.45 / tribute march 0.3)
- **Leader raid glory** — sitting village head who was in the fight gets **+0.45** extra Guard XP; on a win they also gain **village reputation** (+1 meager / +2 narrow / +3 outgoing success / +4 decisive)
- **Raid XP → merit elections** (`villageLeadership.ts`, `skills.ts`):
  - **Personal merit (all candidates)** — each fighter's Guard XP stacks like any job skill; at election `getLeadershipScoreBreakdown()` adds `skillPoints = round(sum(all job skills) × 2)` — challengers and incumbent alike
  - **Incumbent record only** — raid rep bonuses feed `getIncumbentRecordAssessment()` economy/village-health thresholds; **recordPoints** capped at **+8** positive; challengers have no record score
  - **No XP without fighting** — incoming pay-off grants no Guard XP; barricade/defend/outgoing fights do
- **Vitest** — **358** tests, **67** files (`frontierCombat.test.ts` — outgoing tribute + raid XP/rep; `moonHowler.cycle.test.ts`; `entityLayer.test.ts` — outgoing raid cache key)
- **`RenderSnapshot`** — `pendingOutgoingRaidEvents` mirrored from `WorldState` (fixes `entityLayer.test.ts` / `tsc` typecheck)

### Changed — victory goals & trade empire (July 8, 2026)

- **Population victory targets raised** — Eco-Utopia **250** humans; Great City **400** humans + **60** buildings; challenge `great_city` **250** + **35** buildings; `thriving_town` **50** (`VICTORY_TARGETS` in `victory.ts`)
- **Harmony path fixed** — counts **untamed** wolves only (`tamedBy == null`); **8** wild wolves + **15** wildkin — coexistence, not taming
- **Walking trade caravans** — `tradeCaravans.ts`: merchants walk from Market/Store/Town Hall to partner edge and back; goods exchange at partner (export) and village (import); map **🚚** lines in `renderer.ts`; Progress tab status in `App.tsx`
- **Trade Empire victory harder** — all **7** routes (added Spice Coast, Granite Reach), **40** round-trips, **50,000** gold from caravan trade (`lifetimeStats.goldFromTradeRoutes`)
- **Instant abstract trade removed** — `updateTradeRoutes()` replaced by `tickTradeCaravans()` in `gameEngine.ts`
- **Tests** — `victory.test.ts`, `tradeCaravans.test.ts`

### Fixed — Moon Howler 14-day cycle & Church cure (July 8, 2026)

**Bug tracker:** `docs/private/BUGS_TRACKER.md` Batch N #1–#7

- **Recurring hunts** — uncured settlers now transform at **8pm** on full-moon colony days (0, 14, 28…) and revert at **6am** the next morning; no longer reverts on arbitrary daytime ticks (`isMoonHowlerTransformTick` / `isMoonHowlerRevertTick` in `moonHowler.ts`)
- **Calendar** — moon logic uses `getAbsoluteCalendarDay(state.tick)` so the 14-day cadence stays aligned with the sim clock
- **New curse** — when no active Moon Howler curse exists and population > 5, one settler is cursed on the next full moon (replaces 8% RNG); transforms the same night
- **Church cure** — staffed Church rolls **~18%** on the **full-moon night** (20:00 → before 06:00) while the settler is still in werewolf form; village-wide, no proximity check (`tryMoonHowlerChurchCures`)
- **Alerts & debug** — “Full Moon!” fires when Moon Howlers are abroad at 8pm even if the transform tick was missed; debug spawn transforms on the current full-moon night
- **Tests** — `moonHowler.cycle.test.ts` (hunt days 0/14/28/42); `moonHowler.test.ts` (dawn cure RNG, new-curse gate)
- **UI** — Church panel, help tab, and building hints describe the full-moon-night (20:00–06:00) exorcism in 🌝 form (~18%, village-wide), not a "dawn (7am)" cure

### Fixed — caught-affair divorce after imprisonment (July 8, 2026)

**Bug tracker:** `docs/private/BUGS_TRACKER.md` Batch P #1–#3

- **Divorce after imprison** — caught affairs imprisoned the cheater first (teleport to prison), then required the spouse within 40px for divorce — so marriages almost never ended despite scandal + prison logs. Caught-in-act path skips the proximity check and always divorces
- **Either spouse** — men and women can cheat; husbands and wives can both initiate divorce (`dissolveMarriage` in `nameLoader.ts`)
- **Notifications** — `formatCaughtCheaterDivorceDetail()` — maiden-name line only when the cheating partner is a woman with a stored maiden surname
- **Tests** — `lifeSimulation.affair.test.ts` (**18** tests): prison-far teleport divorce; husband divorces imprisoned wife

### Fixed — orphaned marriages, vitest dialogue preload, prison flake (July 8, 2026)

**Bug tracker:** `docs/private/BUGS_TRACKER.md` Batch O #1–#3

- **Orphaned marriages** — end-of-tick `allAlive` prunes dead entities; survivors could keep `partnerId` pointing at a removed id (`human 285 married partner 831 missing or dead` on seed-42 day 29). `reconcileOrphanedMarriages()` in `dayCycle.ts` runs before `state.entities = allAlive` (accepts human **or** cursed 🌝 form as valid partner)
- **Vitest dialogue bank** — top-level `await preloadDialogueBank()` in `src/test/setup.ts` (disk load via dynamic `import()` like `nameLoader.ts`); fixes parallel-worker race with async `beforeAll`
- **Prison integration flake** — `lifeSimulation.prison.test.ts` uses `withRepeatingRandom(0.1)`, calendar-day pin, mortality mock, and two-pass fixture wiring; surfaces caught or rumor scandal over 120 days
- **Tests** — `lifeSimulation.mortality.test.ts` (`reconcileOrphanedMarriages` ×3); social integration seed-42 (30/60 day) green

### Fixed — scandal imprisonment (July 8, 2026)

- Only **married** affair offenders are imprisoned; single paramours are not jailed (`isMarriedScandalOffender`); arrest runs before divorce clears marital status

### Added — settler dialogue trees (July 8, 2026)

- **Dialogue-tree chat** — `sim_dialogue_trees.json` (95 trees, 3-line paired banter); `dialogueTrees.ts` + dialogue-first `humanChat.ts` with session advance and multiline bubbles
- **Legacy line migration** — old `humanChat` one-liners converted to `wf_*` trees (`migrate-legacy-dialogue.py`); Sims-style `dt_*` trees retained
- **Chat wiring** — `lifeSimulation.ts` partner-aware `settlerChat` / `settlerPairChat`; `foodLow` / juvenile `child` context; `resetDialogueSessions()` on render cache reset
- **Chat tests** — `humanChat.test.ts` (17), election gossip/winner in `villageLeadership.test.ts`, marriage `Yes!` in `lifeSimulation.courtship.test.ts`

### Added — scale, worker, quality (July 8, 2026)

- **Dual-layer spatial grid** (`spatialGrid.ts`) — **grass 56px** (graze only) + **mobile 80px** (flee/hunt/social); `RoadAvoidanceIndex` 128px; each hot path uses the correct layer — `TECHNICAL.md`; `USE_SPATIAL_GRID` on by default (`VITE_USE_SPATIAL_GRID=0` for A/B)
- **Spatial query metrics** (`spatialQueryMetrics.ts`) — per-tick candidate/query counters; reported in `npm run bench` / city sims; A/B via `benchmark-spatial-ab.ts` (July 2026 city: graze **~99%**, flee **~88%** reduction vs naive)
- **Web Worker simulation** (`simWorker/`) — optional `gameTick` off main thread (`VITE_USE_GAME_WORKER=1`); `GameWorkerHost`, render SoA ping-pong (`simBuffers/`), `WORKER_PROTO` negotiation, headless tick path
- **Entity catalog** (`entityCatalog.ts`) — O(1) citizen lookup; main-thread `catalog` state synced from `GameLoop.subscribe`
- **Save schema allow-list** (`saveSchema.ts`, `viewState.ts`) — `pickWorldFieldsForSave()` trims save bloat; camera pan preserved on load
- **Vitest suite** — **358** tests across 67 files (`npm test` / `npm run test:all`); helpers in `src/test/` (housing, social, worker parity, ecosystemPressure, packRenderSoA, protocol, dialogue chat, Moon Howler cycle)
- **Build catalog sidebar** — `BuildCatalogPanel.tsx` + `buildCatalog.ts` category rail (replaces deleted `BuildHotbar.tsx`)
- **Resource badges** — `ResourceIcons.tsx`, `ResourceBadge.tsx`, `resourceLabels.ts`
- **Citizen IDs** — `#id` search, death log age suffix (`citizenId.ts`)

### Fixed — comprehensive bug pass (July 7–8, 2026)

**226 tracker items closed** (130 master + 96 batches A–J, July 8 bug pass). Highlights:

- **Sim/UI:** ecosystemPressure shared thresholds (#3–7), viewState camera + save merge (#3/#5), packRenderSoA overflow top-k (#17), protocol feature handshake (#13)
- **Life/save:** `lastProcessedCalendarDay` on load, affair conception site (no hour gate), population snapshot single-pass, weather particles on canvas resize
- **Worker:** `GameWorkerHost` `commandChain`, headless `tickResult`, proto guards on all responses
- **Renderer:** SoA shim safety, night-glow cull, walk threshold, terrain dispose, rain batch, grid viewport
- **Tooling:** production `tsc -b` clean; **ESLint 0 errors** (was 70 — App.tsx ref/`useLayoutEffect` sync, test unused imports, React hooks rules)

### Fixed — marriage integrity + Moon Howler spouses (July 8, 2026)

**Bug tracker:** `docs/private/BUGS_TRACKER.md` Batch I #1–#3

- **`killHuman` / `finalizeHumanDeath` (`dayCycle.ts`)** — single death cleanup entry for player settlers (`isKillableSettlerEntity`: human **or** cursed full-moon werewolf): sets `alive = false`, strips building occupants (`homeBuildingId`, `residenceBuildingId`, prison fields), and **widows the survivor** — clears `partner.partnerId`, sets `relationshipStatus` to `single` (or `expecting` if pregnant)
- **Death paths unified** — all production human kills now call `killHuman(..., entityById)` instead of bare `alive = false`:
  - `tryDailyHumanMortality` — old age + sudden illness (`lifeSimulation.ts`)
  - exhaustion — active and off-screen throttled paths (`lifeSimulation.ts`)
  - childbirth energy depletion (`lifeSimulation.ts`)
  - predator kill — Moon Howler / wolf hunt on human prey (`lifeSimulation.ts`)
  - raid defense casualties (`frontierCombat.ts`)
  - disaster / plague (`worldEvents.ts`)
- **Moon Howler marriage false-negative (root cause of seed-42 social sim failure)** — on full moon, `transformToWerewolfForm` sets `type = EntityType.Werewolf` while marriage fields remain in `moonHowlerSaved`; `livingHumanAt` and `assertSimInvariants` only accepted `EntityType.Human`, so EOD day 29 reported `human 20 married partner 120 missing or dead` although id 120 was alive as a cursed werewolf with `partnerId: 20`
- **`isSettlerRelationshipEntity` (`moonHowler.ts`)** — returns true for alive humans **or** alive `EntityType.Werewolf` with `moonHowlerCursed`; wired into `livingHumanAt`, `resolveChatPartner`, and `assertSimInvariants`
- **Test fixture id collision** — `lifeSimulation.social.integration.test.ts` no longer hardcodes ids `20`/`120`/`121` (collided with `initGame` auto-spawn, e.g. tree id 120); lovers/spouses allocated via `state.nextEntityId++`
- **Werewolf-form deaths** — `tickWildlife` old-age and starvation paths call `markWildlifeDead` → `killHuman` for cursed settlers (not bare `alive = false`)
- **Tests** — `lifeSimulation.mortality.test.ts` (widow on human + werewolf-form death), `moonHowler.test.ts` (werewolf-form spouse valid), `lifeSimulation.social.integration.test.ts` (30-day seed 42 green)
- **Vitest typecheck** — 17 pre-existing `tsconfig.vitest.json` errors fixed in test helpers (`canvasPolyfill`, `gameLoopTestUtils`, `placementUtils`, `entityLayer`, `frontierCombat`, `contextualTutorial`, `lifeSimulation.wildlife`); now part of `npm test`

### Fixed — pairwise sim hotspots (July 8, 2026)

**Bug tracker:** `docs/private/BUGS_TRACKER.md` Batch I #4–#9 · details in `docs/private/OPEN_PROBLEMS.md`

- **`tickQueries.ts` (new)** — per-tick shared helpers: `getLivingEntity`, `buildResidenceOccupantIndex`, `getHousemates`, `findClosestEntityInRadius`, `forEachEntityInRadius`, `buildWildlifePopulationSnapshot`, `recordWildlifeBirth`, `buildGrassPopulationSnapshot`, `recordGrassBirth` / `recordGrassDeath`
- **Social scans → indexed queries** (`lifeSimulation.ts`):
  - housemate chat — `buildResidenceOccupantIndex` + `getHousemates` (was `playerHumans.filter` per settler)
  - courtship — `findCourtshipPartner` + spatial closest-single query
  - affair paramour — `findClosestEntityInRadius`; site checks use `entityById` / `buildingById` maps
  - idle socialize — `findClosestEntityInRadius` over map-span radius
- **Wildlife scans → built-once indexes** (`spatialGrid.ts`, `lifeSimulation.ts`):
  - `RoadAvoidanceIndex` — `isNearRoad` + `applyAvoidance` replaces per-entity `roadBuildings.some`; shared on `TickContext` for human road-speed mult
  - mate search — `findClosestEntityInRadius` on `mobileGrid`
  - population cap — `buildWildlifePopulationSnapshot` + `recordWildlifeBirth` (was per-animal `byType.filter`)
  - tamed hunt assist — grid sync + `findClosestEntityInRadius`
- **Edge scans** — idle tree wander (`buildTreeGrid` once per `tickHumans`); grass repro cap (`buildGrassPopulationSnapshot`)
- **`gameEngine.ts`** — `syncMobileSimGrid` reuses `state.mobileGrid` instead of allocating each tick
- **Affair / reproduction tests** — `lifeSimulation.affair.test.ts`, `lifeSimulation.reproduction.test.ts` updated for `entityById` maps and `tryDailyConception` signature
- **A/B flag** — `VITE_USE_SPATIAL_GRID=0` restores legacy full-list prey/predator scans for perf comparison only

### Changed — npm scripts & test gate (July 8, 2026)

**Bug tracker:** `docs/private/BUGS_TRACKER.md` Batch J

- **`npm test`** — `vitest run` (**358** tests, **67** files, **0 skipped**)
- **`npm run test:all`** — vitest + `tsc -p tsconfig.vitest.json --noEmit`; **`npm run test:types`** — typecheck only
- **Vitest default config** — browser Web Worker suites (`gameLoop.worker.test.ts`, `gameWorkerHost.test.ts`) excluded from default run (Node has no `globalThis.Worker`); worker command behavior is proven by parity-by-construction through the shared `applyWorkerCommand` domain implementation (`workerCommand.roundtrip.test.ts`, `gameLoop.commandDispatch.test.ts`)
- **`npm run` shortened (app)** — 24 scripts → **8**: `dev`, `build`, `test`, `test:watch`, `lint`, `preview`, `sim`, `bench`
- **`sim` CLI** (`scripts/sim-cli.mjs`) — `npm run sim` lists profiles; `npm run sim -- <profile>` replaces `simulate`, `simulate:30min`, `simulate:20year`, `simulate:social`, `simulate:housing`, `simulate:housing:ticks`, `simulate:family`, `simulate:10year`, `simulate:10year:worker`, `simulate:20year:worker`, `balance:militia`, `benchmark:city`, `simulate:30min:city`, `sim:kill` (aliases: `simulate` → `5min`, `balance` → `militia`)
- **`bench`** — `npm run bench` replaces `npm run benchmark:gate` (CI benchmark gate)
- **Repo root** — forwards `test`, `sim`, `bench` into `app/`; dropped five `simulate:*` forwards

### Changed (July 8, 2026)

- **`App.tsx`** — `catalog` + `hasPlacedHouse` + `villageStats` state from loop subscribe; callback refs synced in `useLayoutEffect` (eslint `react-hooks/refs` compliant)
- **`useContextualTutorial`** — queue head = active tip; dismiss advances queue
- **`BuildCatalogPanel`** — category follows selected building without `useEffect` setState

### Added
- **Housing & population UI** — header + Village tab show **🛏️ beds** and open slots separately from **immigration cap** (`populationGrowth.ts`, `GameHeader.tsx`, `App.tsx`)
- **Housing assignment overhaul** (`dayCycle.ts`) — `buildHousingUnits`, custodian chain, shortage sharing, orphan adoption
  - **Cap vs beds** — recruitment/immigration uses `maxHumanPopulation` (houses + rep + base 5); physical slots = sum of completed House/Mansion capacity (upgrades included)
  - **Singles** — may share a house; stay until **marriage**, then `syncPartnerResidence` moves the couple to their own home (empty preferred)
  - **Children** — follow **mother** → **father**; **bastards** with no mother → **maternal grandma** → **paternal grandma**; then **father**
  - **Orphans** — no kin left → random **married couple** adopts; if none, placed in **any house with room**
  - **18+** — inspector button **Move to own home** when an empty house exists (`moveOutOfFamilyHome` in `buildingActions.ts`)
  - **Housing shortage** — when no empty homes (or all beds full), **families stay together** in shared houses instead of splitting
- **Election day ceremony** (`villageLeadership.ts`) — founding **first male** leads until Year 10; merit elections every 10 years; leader death → election **2 years later** (no instant succession); ceremony phases gather → gossip → tension → reveal + 3-day *Election Revelry* festival
- **Election buildup** — year-before notification (`tickElectionBuildup`); ongoing settler gossip during buildup, election year, and ceremony (`tickElectionGossip`)
- **Incumbent always runs** — `getElectionRaceCandidates()` keeps sitting head in race lineup, gossip, and Leadership standings even when merit rank drops below top 4
- **Incumbent record score** — modest election bonus/penalty for sitting head only: economy (+4/−5), clean record (+3) vs scandals (−5 each), village health (+3/−6); **+8 positive cap** so high-merit challengers can still win; penalties uncapped
- **Leadership UI** — `VillageLeadershipPanel` shows record breakdown; standings show record modifier; tutorial + focus hints updated

### Planned (remaining for v0.5.0 tag)
- **P0** — renderer cache reuse, settler count denorm, benchmark gate exit codes; incremental `entityById`, `buildingActions` scan cleanup, grass render buckets, App tab split, pooling; OffscreenCanvas terrain/entity layers; logical invariant checks; **`npm run sim -- 20year` full 172800-tick PASS**; `GAME_VERSION` **0.5.0** + save migration
- **Done in code (pre-tag):** spatial grid ✅, dead-entity compaction ✅, Web Worker `gameTick` ✅ (opt-in), big bug checkup ✅ (252 tracker items, Batch O), `npm run test:all` ✅ (358 + types)
- **P1** — election playtest at Year 10/20; counter-raid militia march visuals; large-map playtests; reputation arc UI; footstep SFX; one visitor quest chain; `npm run bench`

## [0.4.2] - 2026-07-05

**Early Alpha v0.4.2** — 6-tab UI, Blacksmith forge, walls/towers/barracks, frontier raid prep UX, 10-year balance pass, 10-user beta playtest. `GAME_VERSION` and save format bumped; `0.4.1` saves migrate on load.

### Added

#### Beta playtest follow-up (July 5, 2026)
- **Raid prep copy** — raids test preparation, not a battle screen (`RAID_PREPARATION_HINT`, Frontier readiness card, README)
- **Eco breakdown** — Nature tab “Why this score” (`ecoBreakdown.ts`)
- **Population growth report** — Village tab cap/food/rep messaging (`populationGrowth.ts`)
- **Rival labels** — “Distant camp” when on-map pop is 0 (`rivalDisplay.ts`)
- **Juice toggle** — Game menu ✨ Juice on/off (confetti, camera nudge, night glow)
- **Chronicle / combat log** — death filter hints; larger combat log text

### UI / UX overhaul (settlement-sim patterns)

Inspired by **RimWorld** (priority alerts, contextual inspector), **Banished** (bottom build hotbar), and **Frostpunk** (resource urgency). Goal: lower cognitive load, faster routing to urgent issues, map stays visible while building.

- **`AlertBar`** — clickable priority strip under header (raids, diplomacy, low food, shelter warning, trade ready, active challenge); capped at 4 alerts (`priorityAlerts.ts`, `AlertBar.tsx`).
- **`BuildHotbar`** — Banished-style bottom map strip: House, Farm, Lumber Mill, Quarry, Well, Road with hotkey badges (`BuildHotbar.tsx`).
- **`GameMenu`** — ☰ header menu for save, load, auto-save, audio, reset (`GameMenu.tsx`).
- **`FrontierPanel`** — visitors, rivals, raids moved out of overcrowded Village tab (`FrontierPanel.tsx`).
- **`ChallengesPanel`** — daily challenges under Progress → Goals (`ChallengesPanel.tsx`).
- **`CollapsibleSection`** — reusable accordion for dense sidebar panels (`CollapsibleSection.tsx`).
- **Tab hotkeys** — `V` Village · `F` Frontier · `N` Nature · `P` Progress · `L` Log · `M` More.
- **Focus hint actions** — `Go →` buttons on key hints (open Goals, Frontier, Trade, Research, build house/farm) (`focusHints.ts`, `FocusPanel.tsx`).
- **Progress subnav badges** — amber dot when research active; cyan count when trade routes are ready to establish.
- **Frontier tab badge** — count of pending raids + diplomacy events on sidebar tab.

#### Changed
- **Sidebar tabs** — 8 → **6**: Village, Frontier, Nature, Progress (Research / Trade / Goals sub-tabs), Log, More (Guide / Roadmap sub-tabs).
- **Inspector** — collapsible; auto-expands when you click the map; slimmer when collapsed.
- **Header** — save/audio/reset moved into ☰ menu; food badge **pulses** when critically low.
- **Village tab** — decluttered: focus hints, population, leadership, armament only (frontier/diplomacy → Frontier; challenges → Progress → Goals).
- **Collapsed build rail** — duplicate quick-build buttons removed; bottom hotbar handles common placement; collapsed left rail = grid toggle, cancel (when placing), expand full catalog (`B`).
- **Right sidebar** — widened to `22rem` for readability.
- **In-game Guide** — Interface Overview and Controls updated for new layout, alert strip, hotbar, and tab hotkeys.

#### Blacksmith forge / visible crafting queue
- **`villageForge` state** — iron spears & shields require Defense research **and** a staffed Blacksmith forge run (`forge.ts`).
- **Forge orders** — Iron Spears (35🪵 25🪨 40💰) · Iron Shields (40🪵 30🪨 45💰); ~6 in-game days with staffed smith; progress bar + map float text.
- **`BlacksmithForgePanel`** — queue orders in Blacksmith inspector; armament checklist shows forge %.
- **Save migration** — existing saves with iron tech + Blacksmith keep forged status; new games must forge.
- **Combat** — `hasIronSpears` / `hasIronShields` now require `villageForge.spearsReady` / `shieldsReady`.
- **Forge UX polish** — `AlertBar` + focus hints jump to Blacksmith (`focus_building`); “Forge paused” when unstaffed; research complete notification says **queue forge** (not “armament upgraded”); Armament checklist **Open Blacksmith →** buttons; Defense/Iron copy updated.

#### UX polish (first-priority follow-up)
- **Quick Start tutorial** — 5 steps: bottom hotbar, alerts, tab hotkeys, `?` shortcuts overlay
- **Header ⭐ reputation badge** — clickable tooltip; opens Progress → Trade
- **Focus hints** — **Go →** on challenges, victory paths, visitors, rivals, elections, armament, research
- **Progress tab badge** — trade-ready count or research dot on main sidebar tab
- **Frontier raid button** — `🏹 Raid` on each rival card in Frontier tab (`canLaunchRaidOnRival`)
- **Pay-off vs counter-raid hint** — combat preview when tribute &lt; march provisions
- **Roads + armament copy** — Infra category hint in build catalog; armament explainer in Village tab
- **`?` keyboard overlay** — full shortcut reference (ESC to close)

#### Performance (simulation + UI)
- **Duplicate work removed** — `byType` built once per tick; entity array compacted in one pass (no triple `.filter()`).
- **Off-screen throttling** — humans every 8 ticks; wildlife AI every 8 ticks; grass growth/repro every 4 ticks off-screen. Viewport entities still run full sim every tick (`OFFSCREEN_HUMAN_THROTTLE`, `OFFSCREEN_WILDLIFE_THROTTLE`, `OFFSCREEN_GRASS_THROTTLE`).
- **O(1) lookups** — per-tick `entityById` and `buildingById` maps for hunt targets, prison, tamed-owner resolution.
- **Wildlife simulation** — `tickWildlife` iterates `byType` buckets instead of all `state.entities`; predator list hoisted once per tick for flee logic.
- **Denormalized counts** — `world.wildlifeCounts` updated each tick; Nature tab reads counts without scanning entities (`entityCounts.ts`).
- **React UI** — single-pass `villageStats`; narrowed `priorityAlerts` memo deps; `React.memo` on `WildlifeBar`, `StatBadge`, `FrontierPanel`, `ChallengesPanel`.
- **Headless benchmark** — `simulate:30min` logs avg/p50/p95/max ms per tick + entity samples (`SIM_MINUTES`, `PERF_SAMPLE_EVERY` env vars).
- **Module fix** — `combatTech.ts` extracts `COMBAT_TECH` to break forge ↔ combat circular import (headless sim runner).
- **Event log unchanged** — full chronicle kept in saves (no cap).

#### Technical (new / touched files)
- `app/src/game/priorityAlerts.ts` — alert derivation + click routing actions
- `app/src/components/AlertBar.tsx`, `BuildHotbar.tsx`, `GameMenu.tsx`, `FrontierPanel.tsx`, `ChallengesPanel.tsx`, `CollapsibleSection.tsx`
- `app/src/App.tsx`, `app/src/App.css` — shell wiring, sidebar tab grid, progress subnav styles
- `app/src/game/focusHints.ts`, `app/src/game/FocusPanel.tsx` — actionable hints
- `app/src/game/frontierCombat.ts` — `canLaunchRaidOnRival()`
- `app/src/game/entityCounts.ts`, `app/src/game/combatTech.ts` — wildlife counts helper; combat tech constants
- `app/src/game/gameEngine.ts`, `app/src/game/lifeSimulation.ts` — tick perf (maps, throttles, wildlife loop)
- `app/scripts/simulate-30min.ts` — perf metrics output
- `app/README.md`, `TECHNICAL.md`, `roadmapContent.ts` — player + dev docs

#### Frontier raid polish
- **Distance-scaled raid deadline** — incoming raids get **2–6 days** to respond based on camp distance (`expiresAtTick`, `marchDistanceTiles` on `RaidEvent`).
- **War-band march speed** — rival settlers march slower from farther camps (`lifeSimulation.ts`).
- **UI** — banner, alerts, Frontier/Village tabs show `formatRaidDeadline`; save migration backfills old raids.

#### Fixed / hygiene (July 2026)
- **Lint** — July 4: unused imports + inspector handlers; July 8: **70 ESLint errors → 0** (`App.tsx` ref sync, `BuildCatalogPanel`, `GameMenu`, tests, scripts); `argsIgnorePattern: '^_'` for intentional unused params.
- **Sanity check** — `npm run build` pass; `npm test` **317 passed** (3 skipped); `/check-work` PASS (July 8, 2026). July 4 headless baseline: avg **1.81 ms/tick**, p95 **4.83 ms/tick** @ ~557 entities.
- **Docs sync** — all project `*.md` files aligned with v0.4.2 + July 8 bug-pass status.

#### P1 defense & combat log (July 2026)
- **Defense buildings** — Wall, Wall Corner, Wall Gate (+8 barricade/segment, cap +72), Watchtower (+15), Barracks (manual Guards, +12 militia each); unlocked via Fortification / Stone Spears research.
- **Guard patrols** — staffed Barracks guards orbit the village core during work hours; 🪖 icon on map.
- **Combat log panel** — Log tab **Combat** sub-tab with raid stats and .txt/.json/.csv export.
- **Raid map overlay** — dashed red march lines from rival camp to village when raids are pending.
- **Sprites** — `barracks`, `watchtower`, `wall_straight`, `wall_corner`, `wall_gate` processed to RGBA.
- **Spear tiers** — combat preview breakdown aligned with militia math: iron replaces stone (not stacked).

#### Juice pass (July 2026)
- **Night glow** — warm windows + chimney ember/smoke on houses/mansions when residents are home; staffed Church/Blacksmith/Hospital get door glow.
- **Build complete** — confetti burst (stars/sparkles), `✨ Built!` float text, sprite scale pop, screen shake.
- **Camera nudge** — clicking settlers/buildings gently pans the camera toward them (28% lerp).

#### Road rotation (July 2026)
- **R key** while placing rotates Road, Wall, and Wall Gate horizontal ↔ vertical.

#### Intro screen refine (July 2026)
- **`IntroScreen.tsx`** — ~20s unhurried timeline (aurora → logo → title → subtitle → hook → food chain → ready).
- **Skip** — click or press any key after the logo appears to jump to village setup.
- **Progress bar** — subtle fill along the bottom during the opening beat.
- **No hidden pops** — sections fade in on schedule instead of toggling `hidden` mid-animation.
- **`App.css`** — slower intro keyframes (`intro-*` classes) for logo float, chain reveal, aurora drift.

#### Spear / militia balance (July 2026)
- **`militiaBalance.ts`** — single source for militia & barricade strength; tuned constants (`MILITIA_BALANCE`).
- **Iron replaces stone** spears (×1.52, not stacked on ×1.3).
- **Iron replaces wooden** shields (+9/adult, not +9+4).
- **Barracks guards** — +14 per staffed guard (was +12).
- **Barricade fix** — `respondToRaidEvent` barricade now uses `getBarricadeStrength` (walls/towers were missing in resolve).
- **Combat preview** — armament label, tier hint, breakdown matches resolve math.
- **`npm run balance:militia`** — scenario table for playtest review.

#### Bug fixes — comprehensive pass (July 4, 2026)

Four code-review rounds (~40 fixes). Verified: `npm run build`, `npm run lint` (0 errors), `npm run simulate`, `npm run simulate:30min`, `/check-work` PASS.

##### P0 — Critical
| Fix | Files | What was wrong |
|-----|-------|----------------|
| Map setup / GameLoop desync | `App.tsx` | New game from map setup never called `setSession`; sim ran throwaway world while setup open |
| Faction human ages | `groupEvents.ts` | Visitors/rivals spawned at ~7k–14k “days”; died instantly vs 400-day lifespan cap |
| Welcomed refugees killed on departure | `groupEvents.ts` | Admitted settlers stayed in `group.entityIds`; camp leave set `alive = false` for all IDs |
| Eco Master 24× per year | `gameEngine.ts` | `ecoHealthYearsAbove80` incremented every tick of calendar day 0 (~24×/year) |

##### P1 — High
| Fix | Files | What was wrong |
|-----|-------|----------------|
| Off-screen double aging | `lifeSimulation.ts` | Inactive humans aged twice per calendar day |
| Winter heating | `gameEngine.ts` | Wood cost counted visitors/rivals, not player settlers only |
| Prison demolish | `buildingActions.ts` | Demolishing prison left `prisonBuildingId` / prisoners stuck |
| Challenge timing | `gameEngine.ts`, `challengeProgress.ts` | `eco_master` / year challenges evaluated before year rollover + eco streak update |
| `growing_village` UI | `challengeProgress.ts` | Progress showed year only, not building requirement |
| `great_city` challenge | `gameTypes.ts`, `saveLoad.ts` | Missing `targetBuildings: 20` — completed at 100 pop alone |
| Diplomacy event loss | `groupEvents.ts` | Failed choices (insufficient resources) still removed pending event |
| Peace vs active raids | `groupEvents.ts`, `frontierCombat.ts` | Peace treaty did not cancel in-flight `pendingRaidEvents` |
| Rival raid strength | `groupEvents.ts` | `rival.population` never decremented on deaths; strength stayed inflated |
| Workshop at gold cap | `gameEngine.ts` | Consumed inputs when gold storage full |
| Trade at storage cap | `economy.ts` | Deducted exports when receives added 0 |
| Raid deadline lag | `gameEngine.ts` | `tickPendingRaidEvents` only on calendar-day ticks (up to ~24 tick delay) |
| Save year desync | `saveLoad.ts` | `year` from save could disagree with `tick`-derived calendar |
| Save migrations | `saveLoad.ts` | Missing defaults for `challenges`, `yearlyStats`, `lifetimeStats` on old saves |
| Refugee food at cap | `groupEvents.ts`, `App.tsx` | Welcome charged 40🍖 even when nobody could join |

##### P2 — Medium (UI, stats, edge cases)
| Fix | Files | What was wrong |
|-----|-------|----------------|
| Placement footprint | `buildingActions.ts`, `placementUtils.ts` | Center could be on-map while footprint extended off-map |
| Build ghost stale | `App.tsx` | Placement preview used stale React `world` instead of loop world |
| Raid defend no-op | `App.tsx`, `frontierCombat.ts` | Defend/payoff/barricade failed silently; buttons now disabled + float text |
| Guard bonus constant | `defenseStructures.ts` | Hardcoded ×12 vs `militiaBalance` ×14 |
| Rival diplomacy silent | `groupEvents.ts` | Gift/pact/militia/peace returned unchanged state with no feedback |
| Diplomacy banner UX | `groupEvents.ts`, `App.tsx` | `getDiplomacyChoiceEligibility()` — disable + tooltips in banner and rival inspector |
| Visitor trade silent | `groupEvents.ts` | Insufficient gold/food returned with no float text |
| Victory Great City buildings | `victory.ts` | Counted rival camp structures toward 50-building leg |
| Eco health penalty | `gameEngine.ts` | Rival/incomplete buildings lowered player eco score |
| Prison ghost workers | `lifeSimulation.ts`, `gameEngine.ts` | Imprisoned settlers kept job assignments; still counted as staffed |
| Forge queue silent | `forge.ts` | Blocked queue returned state with no notification |
| Forge production tick | `forge.ts` | Local midnight tick vs shared `isProductionTick` (7am) |
| Moon howler hunt leak | `moonHowler.ts`, `gameTypes.ts` | `huntTargetId` / `combatTicks` not cleared on revert |
| Age display | `worldGen.ts` | `getAgeInYears` used wrong birth-year math; pioneers now age 30/28 |
| Leadership experience | `villageLeadership.ts` | Day-based age treated as years; all adults maxed by day 60 |
| Yearly stats humans | `stats.ts` | Population history counted visitors/rivals |
| Yearly births stat | `stats.ts` | Broken ternary; now `birthYear === state.year` |
| `disastersSurvived` stat | `stats.ts`, `worldEvents.ts` | Was set to `state.year`, not disaster count |
| FrontierPanel | `FrontierPanel.tsx` | Fragile non-null assertion on pending raid lookup |
| IntroScreen lint | `IntroScreen.tsx` | `useRef(Date.now())` → init in `useEffect` |

##### Intentional (not changed)
- **School juvenile `age++`** at staffed school — accelerates childhood; not the off-screen duplicate bug.

### Ship checklist (closed)
- [x] 10-year balance pass — town PASS 2026-07-04 (`npm run simulate:10year`, 9/9 gates)
- [x] Spear / militia balance review (`militiaBalance.ts`, `balance:militia`)
- [x] External playtests — 10 sessions (`TECHNICAL.md`)
- [x] `GAME_VERSION` **0.4.2** + `COMPATIBLE_SAVE_VERSIONS` migration
- [x] Docs + in-game Roadmap sync

## [0.4.1] - 2026-07-04

**Early Alpha v0.4.1** — tribes, raids, diplomacy, four victory paths, village leadership. `GAME_VERSION` and save format bumped; `0.4` saves migrate on load.

### Added
- Tribe diplomacy v2, frontier raids + combat preview, peace treaties, visitor leader talk
- Trade Empire + Harmony victories active; Silkmarket trade route
- Village head merit elections (founding election at start, decennial, succession on death) — *superseded in [Unreleased] by founding male + Year 10 ceremony + 2-year vacancy*
- In-game Roadmap tab, Nature grazing warning, Prison + Guard, chronicle export

## [0.4.1] - Village leadership & merit elections (2026-07-04)

*Historical — leadership rules superseded in **[Unreleased]** (founding male until Year 10, ceremony, 2-year vacancy, record score).*

### Added
- **Village head elections** (`villageLeadership.ts`) — merit score from job skills (×2), experience, Town Hall service (+15), married (+5); ties break on age, then entity id.
- **Founding election** at game start; **decennial elections** every 10 years (years 10, 20, …); **succession** on leader death or imprisonment.
- **State fields** — `villageLeaderId`, `leaderSinceYear`, `lastElectionYear` on `WorldState`; save migration in `saveLoad.ts`.
- **Village Leadership panel** — Village tab shows 👑 leader, years until next election, ranked candidates (`VillageLeadershipPanel.tsx`).
- **Map & UI** — 👑 on leader in header, map icon, Population panel, and entity inspector; focus hints mention leadership.

### Technical
- `tickDecennialElection` in `gameEngine.ts`; `validateVillageLeaderOnLoad` on load. *(Ceremony / vacancy flow → `villageLeadership.ts` in [Unreleased].)*

## [0.4.1] - Peace treaties, visitor leader talk & four victory paths (2026-07-04)

### Added
- **Peace treaties** — `signPeaceTreaty()` halts raids for 60 days (30💰 + 20🍖); `peaceTreatyDays` on rivals; `peace_treaty` diplomacy event choices; 🕊️ button in rival inspector; raids blocked while at peace (`isRivalAtPeace`, `frontierCombat.ts`).
- **Visitor leader talk** — `talkToVisitorLeader()` per caravan kind (traders, pilgrims, scholars, hunters, nomads, performers, refugees); `leaderTalked` on `VisitorGroup`; UI in visitor camp panel (`getVisitorLeaderTalkMeta`).
- **Trade Empire + Harmony victories** — moved to `ACTIVE_VICTORY_PATHS` (4 active paths in Goals tab); 5th trade route **Silkmarket** in `economy.ts`; `ensureFullTradeRoutes()` on load.

### Changed
- **Goals tab** — Eco-Utopia, Great City, Trade Empire, and Harmony all trackable; `COMING_SOON_VICTORY_PATHS` empty.

## [0.4.1] - Frontier raid balance & combat preview (2026-07-04)

### Added
- **Combat preview panel** (`CombatPreviewPanel.tsx`, `getCombatPreview()`) — militia breakdown, rival strength, defend/barricade/pay-off forecasts, and outgoing raid forecast in raid banner, Village tab, and rival inspector.
- **Distance to rival camps** — tiles from village anchor (Town Hall → House → settlers); shown in preview, Village tab rival list, incoming raid banner, and rival inspector.
- **Distance-scaled raid provisions** — `getOutgoingRaidFoodCost()` (22–50🍖 by march distance); raid button and preview show exact cost per rival.
- **Home-turf defense** — `getRivalDefenseStrength()` (+25% when you raid their camp); outgoing thresholds **≥135%** full spoils, **≥100%** meager, below = repelled (+15🍖 extra on fail).
- **Split ratio hints** — `DEFENSE_RATIO_HINT` vs `COUNTER_RAID_RATIO_HINT` in preview (no longer one misleading footer).

### Changed
- **Incoming vs outgoing clarity** — UI labels: “If they raid your village” vs “If you raid their camp”; pay-off tribute amount shown in preview; incoming banner does not show counter-raid section.
- **Counter-raid forecast gated** — preview shows outcome only when spears, 8+ pop, enough food, and non-friendly relations; otherwise a specific blocker message.
- **Stable village anchor** — `getPlayerCampCenter()` prefers Town Hall / House over wandering settler centroid (shared with `groupEvents.ts` spawn distance).
- **Focus hint** — counter-raid note mentions distance-scaled food (not flat 30🍖).

## [0.4.1] - Frontier raids & militia combat (2026-07-04)

### Added
- **Incoming raids** from tense/competitive rivals (`maybeQueueRaid` in `frontierCombat.ts`) — red banner + rival inspector with 3-day deadline.
- **Defend choices**: militia fight (stone/iron spears), barricade (20 wood + 10 stone), or pay food tribute.
- **Combat resolution** — militia vs raid strength (population, spears, shields); outcomes from decisive victory to defeat with loot, building damage, casualties.
- **Counter-raid** — `launchRaidOnRival()` from rival inspector (provisions + spears + 8+ pop); seize supplies or risk repelled raid + counter-attack.
- **Visible war-bands** — rival settlers march toward your village while a raid is pending; combat flashes on map.
- **Combat chronicle** — new `combat` event-log type + Log tab filter.

### Technical
- `pendingRaidEvents` on `WorldState`; `raidCooldownDays` on `RivalSettlement`.
- `frontierCombat.ts` — strength helpers, raid tick/expiry, response handlers.

## [0.4.1] - Docs: TODO + roadmap sync (2026-07-04)

### Added
- **`ROADMAP_0.5.0.md`** — open work checklist (frontier raid polish, perf, architecture).
- **In-game roadmap** — `ROADMAP_OPEN_FIXES` section in Roadmap tab (“Still to fix / implement”).

### Changed
- **`CHANGELOG.md`**, **`ROADMAP.md`**, **`roadmapContent.ts`**, **`TECHNICAL.md`** — frontier raids MVP + combat preview marked shipped; remaining combat/craft/polish items listed.

## [0.4.1] - In-game roadmap tab (2026-07-04)

### Added
- **Roadmap tab** — eighth sidebar tab with read-only v0.4.1 slice: shipped features, open/partial P0–P2 items, next dev priorities (`RoadmapPanel.tsx`, `roadmapContent.ts`).
- **Guide → Roadmap** shortcut button at top of Guide tab.

### Technical
- `roadmapContent.ts` mirrors `ROADMAP.md` priorities; update when shipping v0.4.1 items.

## [0.4.1] - Tribe interaction v2 + Nature grazing warning (2026-07-04)

v0.4.1 partial — deeper frontier diplomacy and ecosystem coaching.

### Added
- **Rival diplomacy event cards**: `DiplomacyEvent` queue on `WorldState.pendingDiplomacyEvents` — tribute demands, border disputes, and alliance offers spawned from `tickRivalSettlements()`. Players respond via top-of-map banner (2–3 choices) or rival inspector panel (`respondToDiplomacyEvent()` in `groupEvents.ts`).
- **Rival map diplomacy panel**: Click a rival **camp marker** or **rival building** on the map to open the inspector with gifts, trade pact, militia, pending events, and **Ping camp on map** (camera focus + pulsing ring).
- **Visitor camp diplomacy**: Click visitor **camp markers** for trade UI (`tradeWithVisitors()` — buy food/wood, sell food) on traders, nomads, and hunters.
- **Refugee negotiate screen**: Refugee caravans no longer auto-join; player chooses welcome (40🍖), screen (20🍖), or turn away (`negotiateRefugees()`). Visitor entity inspector links to camp panel.
- **Camp hit-testing**: `hitTestCamp()` in `groupEvents.ts`; canvas click handler in `App.tsx` focuses camera and sets `highlightedCampKey` / `selectedCampKey` on `ViewState`.
- **Nature tab grazing pressure warning**: `ecosystemPressure.ts` computes deer grazing demand vs grass recovery (season/weather aware). Amber/rose alert card when pressure is **caution** or **critical**, with actionable advice (wolves, overgrazing, drought/winter).

### Changed
- **VisitorGroup** fields: `tradesCompleted`, `refugeeResolved` (save/load migrated in `saveLoad.ts`).
- **Frontier neighbors** (Village tab): Focus camp buttons; diplomacy hints when events are pending.
- **Guide tab**: Documents map-click diplomacy and visitor trade/refugee negotiate (no longer Village-tab-only).
- **Active event banner**: Yields to pending diplomacy cards when rivals need a response.

### Technical
- New types in `gameTypes.ts`: `DiplomacyEvent`, `DiplomacyChoice`, `DiplomacyEventKind`; `pendingDiplomacyEvents` on `WorldState`.
- `viewState.ts`: `highlightedCampKey`, `selectedCampKey` for camp selection and map ping.
- `renderSnapshot.ts` / `renderer.ts`: Pulsing highlight ring on focused rival/visitor camps.
- `gameEngine.ts` re-exports: `respondToDiplomacyEvent`, `tradeWithVisitors`, `negotiateRefugees`, `hitTestCamp`, `getGrazingPressureReport`.
- `worldGen.ts` initializes `pendingDiplomacyEvents: []`.
- Pending diplomacy events expire after 14 in-game days if unanswered (`tickPendingDiplomacyEvents`).

## [0.4] - Early alpha (June 2026) ✅

Verified in codebase — all shipped before **v0.4.1** (2026-07-04). Verbose dev-log entries removed; only the top `## [Unreleased]` section tracks in-flight **v0.5.0** work.

- [x] **Event log** — uncapped saves, 500-entry UI cap, `.txt`/`.json`/`.csv` export (`eventLog.ts`, `eventLogExport.ts`, `EventLogPanel.tsx`)
- [x] **Prison + Guard** — arrest on caught affairs, prisoner state, `isImprisoned()` (`BuildingType.Prison`, `lifeSimulation.ts`, `dayCycle.ts`)
- [x] **Terrain** — real terrain render, tile-sized cache, preset variety, coastal camp clearing (`renderer.ts`, `terrainGen.ts`)
- [x] **Audio credits** — `TECHNICAL.md`
- [x] **Shared event log module** — `logEvent()`, `syncEventLogIdFromState()` (`eventLog.ts`)
- [x] **Building foundation pads** — category colors, pad shapes, season tint, hover/selection (`renderer.ts`, `BUILDING_CONFIGS`)
- [x] **Simulation upgrade** — storage caps, food spoilage, terrain/adjacency efficiency, wolf pack bonuses (`economy.ts`, `gameEngine.ts`, `lifeSimulation.ts`)
- [x] **Werewolf + Wildkin + Big News** — moon howler, wildkin births, dismissible banner (`moonHowler.ts`, `lifeSimulation.ts`, `gameEngine.ts`)
- [x] **Taming, visitors, festivals** — Taming Post, caravans, `festival` state, economic rebalance (`buildingActions.ts`, `groupEvents.ts`, `worldGen.ts`)
- **Fixed (12 Nov 2026):** Non-survival workforce presets seed every empty job building before hiring builders, guard posts fill from surplus while food crews keep their floor, and playback speed has one shared ladder.
- **Fixed (12 Nov 2026):** Releasing a jailed settler no longer overfills a post a substitute already holds, and a jailed priest no longer counts as church staff.
