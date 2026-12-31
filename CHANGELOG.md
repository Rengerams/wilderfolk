Warning: truncated output (original token count: 166605)
Total output lines: 3519

# Changelog

## 0.6.5.3 [Unreleased]

- **Fixed (31 Dec 2026):** Zoomed-out maps show a coarse ground preview sooner and retain recently viewed terrain while panning.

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

- **Changed (3 November 2026):** Each Spotlight line now plays in a fixed caption bubble centred u…116605 tokens truncated…ntLogPanel.filters.test.ts`; verified reports:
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
