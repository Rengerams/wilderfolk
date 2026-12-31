Warning: truncated output (original token count: 103490)
Total output lines: 2708

# Bug report summary — one line per report

**2026-12-31 — [Zoomed-out terrain shows black gaps](../bug_report/2026-12-31-zoomed-out-terrain-gaps.md):** fixed locally; coarse previews and bounded recent ground retention reduce empty patches while panning.

**2026-12-29 — [Reserved manor beds mask housing pressure](../bug_report/2026-12-29-reserved-manor-masks-housing-pressure.md):** resolved locally; ordinary housing priority uses effective capacity; targeted regressions pass, annual verification pending.

**2026-12-27 — [Automatic repairs consume heating fuel](../bug_report/2026-12-27-winter-repair-consumes-heating-fuel.md):** resolved locally; preserve paid heating through the next production workday.

**2026-12-27 — [Material shortages ignore staffed upgrades](../bug_report/2026-12-27-autoplay-stalled-material-upgrades.md):** resolved locally; use a normal paid upgrade when a new producer is unavailable.

**2026-12-27 — [Spare-bed expansion dead end](../bug_report/2026-12-27-autoplay-spare-bed-upgrade-dead-end.md):** resolved locally; expand eligible homes before homelessness when food and materials permit.

**2026-12-27 — [Auto-play demolishes functioning storage and unusable plots](../bug_report/2026-12-27-autoplay-destructive-housing-clearance.md):** resolved locally; protect storage and needed producers and verify a legal home plot before clearance.

**2026-12-27 — [Auto-play mistakes partial vacancies for enough housing](../bug_report/2026-12-27-autoplay-homeless-vacancy-shortage.md):** resolved locally; the bot checks actual homeless demand and canonical family shortages, sharing the verdict with the waiting message.

**2026-12-27 — [Hotel beds reserved for unpriced and invalid journeys](../bug_report/2026-12-27-hotel-unpriced-reservations.md):** resolved locally; confirmed frontage routes gate lodging, invalid non-arrived beds release and nightly summaries distinguish reserved from arrived.

**2026-12-27 — [Recruits begin far from assigned homes](../bug_report/2026-12-27-recruit-distant-home-spawn.md):** resolved locally; newcomers arrive at a validated home frontage instead of an unrelated first house.

**2026-12-27 — [Children pursue distant and indoor caregivers as outdoor targets](../bug_report/2026-12-27-child-caregiver-remote-pursuit.md):** resolved locally; local caregiver eligibility is shared with off-screen cancellation, and children enter their shared home through the normal entrance.

**2026-12-27 — [Hotel sleepers incorrectly shown walking home](../bug_report/2026-12-27-hotel-recovery-activity-projection.md):** resolved locally; witnessed hotel recovery and actual home route evidence determine the inspector, not distance from the permanent residence.

**2026-12-27 — [Actual meal missing from duty observation](../bug_report/2026-12-27-duty-meal-observation-order.md):** resolved locally; sample finalized after the same-tick meal, never retrospective.

**2026-12-27 — [Observation and district type import cycle](../bug_report/2026-12-27-observation-type-only-import-cycle.md):** resolved locally; leaf persisted contracts remove the cycle without weakening CI.

**2026-12-27 — [Repeated commands overlap fresh construction](../bug_report/2026-12-27-stale-placement-occupancy-index.md):** resolved locally; worker and stroke additions refresh occupancy validation and refuse further overlapping charges.

**2026-12-27 — [Debug research bypass permits illegal footprints](../bug_report/2026-12-27-debug-placement-research-bypass.md):** resolved locally; free debug construction ignores research only, preserving every physical placement check.

**2026-12-26 — [Unwitnessed medical and civic practice](../bug_report/2026-12-26-unwitnessed-service-practice.md):** resolved locally; only verified attending assigned professionals gain service skill and activate specialization, without invented career days.
**2026-12-26 — [Scattered family beds prevent an otherwise feasible reunion](../bug_report/2026-12-26-custody-scattered-vacancy-exchange.md):** resolved locally for one supporting household or two supporting singles within a bounded atomic exchange; exact 52-resident seed 53 and commute refusal regressions pass.

**2026-12-26 — [Already housed couples chase a single vacancy](../bug_report/2026-12-26-split-couple-vacancy-churn.md):** resolved locally; missing-bed fallback no longer relocates already housed partners. Verified 360 assignment days and 100 generated pressure colonies.

**2026-12-26 — [Prison release leaves a divorced child with the wrong parent](../bug_report/2026-12-26-release-canonical-custody.md):** resolved locally; the release uses the canonical custodian and repairs complete affected households.

**2026-12-26 — [Remarriage sends a new family back to a former spouse](../bug_report/2026-12-26-remarriage-custody-placement.md):** resolved locally; marriage chooses its actual dependent household via the canonical custody index.
**2026-12-26 — [Windfalls hide recurring meal deficits](../bug_report/2026-12-26-food-windfalls-mask-recurring-deficits.md):** resolved locally; the meal-sustainability projection excludes one-off windfalls and returned exports, while retaining actual imports and all ledger accounting.

**2026-12-26 — [Existing long commutes and shrinking departure ETA](../bug_report/2026-12-26-existing-work-commute-sleep-and-departure.md):** resolved locally; the homeward and departure schedules use the existing planned commute, not new-hire limits or the shrinking remaining ETA alone.

**2026-12-26 — [Auto-play prioritises a Silo over food recovery](../bug_report/2026-12-26-autoplay-silo-before-food-recovery.md):** resolved locally; declining production takes priority over optional food storage and proposals derive actual caps from completed buildings.

**2026-12-26 — [Scheduled absence charges phantom labor](../bug_report/2026-12-26-scheduled-absence-phantom-labor-drain.md):** resolved locally; physiological work cost uses witnessed attendance, including builders, and preserves interrupted night-duty recovery. Focused regressions passed.

**2026-12-26 — [Short homeward sleep lead](../bug_report/2026-12-26-pre-shift-homeward-commute-too-short.md):** resolved locally; pre-shift plan reserves the planned commute in both directions, without claiming sleep before arrival. Focused regressions passed.

**2026-12-26 — [Critical alerts truncated before HUD rendering](../bug_report/2026-12-26-critical-alert-truncation.md):** complete severity list reaches the HUD; critical items survive every filter and collapsed strip. Local regression passed.

**2026-12-26 — [Custodian split fails to repair reversed sibling placement](../bug_report/2026-12-26-custodian-split-order-repair.md):** resolved locally; the same youngest-first verdict drives placement and audit, and the canonical atomic exchange repairs full homes without eviction.

**2026-12-26 — [Auto-play stock-blind industry growth](../bug_report/2026-12-26-autoplay-stock-blind-industry-growth.md):** resolved locally; one stock-aware demand projection defers optional producers and keeps actual shortage recovery available during other material construction. Focused verification passed; long-run CI pending.

**2026-12-26 — [Spouse grave visits forget historical partners](../bug_report/2026-12-26-widowed-settler-grave-memory.md):** resolved locally; actual family history allows remembered grave visits after the living relationship is cleared.

**2026-12-26 — [Fishing Spots without shore access trap assigned fishers](../bug_report/2026-12-26-fishing-spot-shore-access.md):** resolved locally; new placements require a walkable shore approach, existing blocked posts release active fishers, and the staffing panel explains why. Full CI pending.

**2026-12-25 — [Auto-play places uncommutable producers](../bug_report/2026-12-25-autoplay-uncommutable-producer-placement.md):** investigating; choose confirmed reachable food/material plots and allow depleted-material recovery, with long-run verification in progress.

**2026-12-23 — [Auto-play labels adult counts as all settlers](../bug_report/2026-12-23-autoplay-population-label.md):** distinguish industry adult counts from total food demand in action and waiting messages.
**2026-12-23 — [Optional housing moves reverse viable commutes](../bug_report/2026-12-23-kin-reunion-commute-regression.md):** locally verified shared guard also covers private-home, singles and adult-child choices; commute moves and swaps preserve bonded apprentices; mandatory repairs remain eligible.

**2026-12-23 — [School seats remain assigned beyond the commute limit](../bug_report/2026-12-23-school-route-starvation.md):** release impossible seats, refresh bounded route requests, and match reachable vacancies including enrollment-increasing transfers.

**2026-12-23 — [Minors can reserve hotel beds independently](../bug_report/2026-12-23-unaccompanied-child-hotel-lodging.md):** require a parent or custodian physically lodged in the same hotel; release unaccompanied beds and retain homeward fallback.

**2026-12-23 — [Nearby job applicants wait behind distant route requests](../bug_report/2026-12-23-workforce-nearby-route-starvation.md):** confirmed with a bounded-route regression; sort safe lower bounds and prune worse bands before pricing.

**2026-12-22 — [Automatic staffing panel lists every settler as unavailable](../bug_report/2026-12-22-staffing-panel-blanket-refusals.md):** replaced blanket refusals with aggregate eligibility and a possible commute count; no change to staffing rules.

**2026-12-23 — [Preschool children use the late teenage bedtime](../bug_report/2026-12-23-preschool-bedtime-too-late.md):** age-specific homeward and sleep window; no fabricated arrival.

**2026-12-22 — [Browser portrait regression entry removed](../bug_report/2026-12-22-missing-portrait-browser-regression.md):** restored both deleted fixtures without changing the audit or weakening the test.

**2026-12-22 — [Settled housing leaves villas underused](../bug_report/2026-12-22-housing-size-allocation-stalls.md):** resolved locally; suitable homes are packed by size in bounded daily sweeps while preserving families and commute constraints. CI pending.

**2026-12-22 — [Paid rations leave tamed animals hungry](../bug_report/2026-12-22-tamed-rations-missing-energy.md)** — open. Fix in PR #296 awaits integration verification.

**2026-12-22 — [Floating TypeScript version breaks source guards](../bug_report/2026-12-22-typescript-unstable-ast-export-regression.md):** investigating; migrate the scanner to the TypeScript 7.1 public AST export after concurrent dependency upgrade; full CI pending.

**2026-12-20 — [Families cannot use beds spread across shared homes](../bug_report/2026-12-20-fragmented-family-housing.md)** — resolved. Placement now checks direct moves and intact household exchanges before asking for more capacity.

**2026-12-16 — [Worker-owned commands deep-copied the whole colony](../bug_report/2026-12-16-worker-commands-cloned-colony.md):** resolved; 23 more command handlers now mutate the authoritative worker world in place, while isolated fallback, preview and test calls keep copies.
**2026-12-16 — [Housing kin scans make the assignment tick exceed the worker watchdog](../bug_report/2026-12-16-housing-kin-scan-stalls-assignment-tick.md):** resolved locally; follow-up kin-key indexing and one-pass ranking reduced eight D305 housing pulses by 68%; new live trace pending.
**2026-12-26 — [Portal macro final-slice work is missing from the navigation ledger](../bug_report/2026-12-26-portal-final-slice-undercount.md):** resolved; all completed macro slices are charged and unrestricted fallback waits for a new slice.

**2026-12-16 — [Slow worker command dropped before its reply deadline](../bug_report/2026-12-16-recruit-command-dropped-before-reply-deadline.md):** resolved; the frame watchdog respects the reply deadline; 26 Dec D330 replay revealed an evening full-colony sweep still ran on recruitment. Newcomer-only seating reduced local command time from 5.16 s to 49.5 ms while preserving the scheduled assignment pipeline.
**2026-12-16 — [Spotlight cannot start at a built-up Village Square](../bug_report/2026-12-16-spotlight-square-stage-cannot-start.md):** resolved; exact stage marks ignore neighbours that only share their grid tile, and crowded rings seat the largest 6–10 chorus that fits.
**2026-12-16 — [Relationship measurement missed seeded residents and full days](../bug_report/2026-12-16-relationship-measurement.md)** — resolved.

**2026-12-16 — [First romantic approaches interrupted between searches](../bug_report/2026-12-16-romantic-approach.md)** — resolved for courtship and affair travel.

**2026-12-12 — [Caught affairs stopped ending marriages when the spouse was not at the scene](../bug_report/2026-12-12-caught-affair-divorce-requires-spouse-at-scene.md):** resolved; caught discovery no longer requires the spouse at the tryst, and every reciprocal marriage of the caught offenders ends.
**2026-12-12 — [Movement card called every detour "Rerouting" without naming the obstacle](../bug_report/2026-12-12-movement-card-rerouting-without-obstacle.md):** resolved; the card now reports water/impassable ground or a building/wall as a neutral detour reason.

**2026-12-05 — [Personal inspector repeats village armament](../bug_report/2026-12-05-inspector-village-armament.md):** resolved; the personal row appears only for active soldiers with forged swords, while the village Armament tab still reports village availability.
**2026-12-02 — [Vocational test instrumentation in game engine](../bug_report/2026-12-02-vocational-test-instrumentation-in-engine.md):** resolved; test-only vocational diagnostics no longer live in the production simulation, and the external census remains in tests. Current standard/full gates pass.
**2026-11-02 — [Leisure home preference ignored the configured work schedule](../bug_report/2026-11-02-leisure-ignores-configured-work-schedule.md):** resolved; child leisure and free-day checks use the player-configured schedule.
**2026-10-29 — [Leader's House spouse cannot complete home arrival](../bug_report/2026-10-29-leader-house-porch-arrival-blocked.md):** investigating; a minimal movement patch is committed, with live arrival validation still pending.

**2026-12-05 — [Worker watchdog replays its timed-out command](../bug_report/2026-12-05-worker-watchdog-replays-command.md):** resolved by using the existing command-fault rollback for frame watchdog expirations.
**2026-12-05 — [Minimap profiler counts skipped frames](../bug_report/2026-12-05-minimap-profiler-counts-skipped-frames.md):** measure actual paints, skip unchanged frames and cache the terrain background.

**2026-12-05 — [Route backlog stalls walking](../bug_report/2026-12-05-route-backlog-stalls-walking.md):** bound live route admission, retain frontiers and prioritize actual travel; individual waits can remain.

**2026-12-05 — [Guard transfers can bypass inter-shift rest](../bug_report/2026-12-05-guard-transfers-bypass-rest.md):** resolved using the shared minimum rest rule and a persisted watch receipt.

**2026-12-05 — [Phase gate rejects exact import repoints](../bug_report/2026-12-05-phase-gate-module-rename.md):** resolved by verifying byte-identical moves and replaying phase proof without exempting behavior changes.

**2026-12-05 — [Phase gate mistakes shared integration for a phase branch](../bug_report/2026-12-05-phase-gate-shared-integration.md):** resolved by replaying the complete shipped proof after verifying the main base and every phase cutover.

**2026-12-05 — [Stale carrier identity can mutate the wrong actor](../bug_report/2026-12-05-stale-carrier-identity.md):** resolved by validating the live carrier identity before movement, delivery or timeout.

**2026-12-05 — [Prison guard lookup can choose another post](../bug_report/2026-12-05-prison-guard-lookup-chooses-another-post.md):** resolved by using the assigned prison directly.

**2026-12-05 — [Known phase ignores base and change scope](../bug_report/2026-12-05-known-phase-ignores-base-and-change-scope.md):** resolved by explicit scope, cutover ancestry and combined-PR checks.

**2026-12-05 — [Phase gate accepts an absent named proof](../bug_report/2026-12-05-phase-gate-accepts-absent-named-proof.md):** resolved by required acceptance IDs and exact executed-case verification.

**2026-12-05 — [Phase gate rejects unrelated PRs](../bug_report/2026-12-05-phase-gate-rejects-unrelated-prs.md):** resolved by a verified merge-base diff, with fail-closed checks for ambiguous scope.

**2026-12-04 — [Township hint lists a retired Town Hall trade perk](../bug_report/2026-12-04-township-hint-stale-trade-perk.md):** resolved; the focus hint describes current civic roles.

**2026-12-04 — [Unused realtime duty lookahead](../bug_report/2026-12-04-unused-realtime-duty-lookahead.md):** resolved; construction and active prison watches stay current-only.

**2026-12-04 — [Legacy attendance crosses midnight](../bug_report/2026-12-04-legacy-attendance-crosses-midnight.md):** resolved; follow-up fix included in PR #266. Current standard/full gates pass.

**2026-12-04 — [Hospital duty can start before legacy rest is proven](../bug_report/2026-12-04-hospital-legacy-rest-unproven.md):** resolved; follow-up fix included in PR #266. Current standard/full gates pass.

**2026-12-04 — [Malformed hospital plan breaks rollback capture](../bug_report/2026-12-04-hospital-plan-breaks-rollback.md):** resolved; follow-up fix included in PR #266. Current standard/full gates pass.

**2026-12-04 — [Witnessed shift lost after deployment or custody](../bug_report/2026-12-04-interrupted-work-lost-at-close.md):** resolved; follow-up fix included in PR #266. Current standard/full gates pass.

**2026-12-04 — [Duplicate doctor departure decision](../bug_report/2026-12-04-duplicate-doctor-departure-decision.md):** resolved; follow-up fix included in PR #266. Current standard/full gates pass.

**2026-12-04 — [Hospital retries unchanged vacant slots every tick](../bug_report/2026-12-04-hospital-vacancy-retries-unchanged.md):** resolved; follow-up fix included in PR #266. Current standard/full gates pass.

**2026-12-04 — [Duty and hospital test helper ownership omissions](../bug_report/2026-12-04-duty-helper-ownership-omissions.md):** resolved by exact-name registration of duty conversion and test fixtures under their existing owners; fresh ownership gate pending.

**2026-12-04 — [Moon Howler earned work lost at close](../bug_report/2026-12-04-moon-howler-earned-work-lost-at-close.md):** resolved; witnessed farm output, skill, career and reset match human control after transformation; 365 phase tests and all nine workflows pass on fd28a48.

**2026-12-04 — [Career audit misses final-tick credit](../bug_report/2026-12-04-career-audit-misses-final-tick.md):** resolved; strict large-tier audit passes with 4,074 credits on fd28a48.

**2026-12-04 — [Trade overlay hub divergence](../bug_report/2026-12-04-trade-overlay-hub-divergence.md):** resolved in automated geometry regression; cumulative CI passes on fd28a48; browser inspection not run.

**2026-12-04 — [Phase compliance omits prerequisite proof](../bug_report/2026-12-04-phase-compliance-misses-prerequisite-proof.md):** resolved for cumulative proof selection; 28 files / 365 tests and self-test pass on fd28a48; complete criterion audit remains open.

**2026-12-02 — [Hospital rota never rotates with three doctors](../bug_report/2026-12-02-hospital-rota-three-doctor-no-rotation.md):** resolved; committed rotation and previous-rest preservation across cancelled reservations; CI passes on fd28a48.

**2026-12-02 — [Inspector shows ordinary work hours for hospital and prison workers](../bug_report/2026-12-02-duty-inspector-ordinary-hours.md):** resolved; the inspector label now displays canonical shift hours, and simulation still owns rota commitments.

**2026-12-04 — [Affair regression helpers missing ownership registrations](../bug_report/2026-12-04-affair-test-helper-ownership.md):** resolved; exact test function owners are registered and the ownership gate passes.

**2026-12-02 — [Headless colony dialogue session isolation](../bug_report/2026-12-02-headless-colony-dialogue-session-isolation.md):** resolved; the vocational observation parity gate found identical RNG positions but divergent persisted courtship chat history. Fresh headless colonies now adopt the existing dialogue-session world boundary; The full integration gate passes.
**2026-12-02 — [Affair contact starved by daily sampling](../bug_report/2026-12-02-affair-contact-daily-bottleneck.md):** resolved; hourly real-contact progression, candidate continuity and strict pursuit arrival; regressions pass in the current gates.

**2026-12-02 — [Repeated orphan adoption ID bias](../bug_report/2026-12-02-repeated-orphan-adoption-id-bias.md):** resolved; follow-up to PR #261 replaces dependent/ID ranking with seeded random eligible married households; the regression passes in the current gates.

**2026-12-02 — [Affair discovery and spouse routing](../bug_report/2026-12-02-affair-discovery-and-spouse-routing.md):** investigating; observe established awake and overnight contact before spouse avoidance, retry day-stable gossip in free time, correct spouse routing and exposure counts; regressions added, CI pending.

**2026-12-02 — [Redundant weather cadence](../bug_report/2026-12-02-redundant-weather-cadence.md):** resolved; move weather to midnight, cache tints and limit particle updates; regression tests pass in the current gates.
**2026-12-02 — [Housing placement audit gives incorrect reasons](../bug_report/2026-12-02-housing-placement-audit-reason.md):** resolved; report the trigger from the canonical placement predicate instead of the legacy homeless phase label; the regression passes in the current gates.

**2026-12-02 — [Apprentices remain visible at work](../bug_report/2026-12-02-apprentice-workplace-visibility.md):** resolved; remove the apprentice-only exception to shared workplace entry; regression passes in the current gates.

**2026-12-01 — [Construction donor floor counts jailed reserved posts](../bug_report/2026-12-01-construction-donor-counts-reserved-prisoner-posts.md):** investigating; active staffing counts now protect the donor floor across multiple construction loans; regressions added; CI pending.

**2026-12-01 — [Workforce repeats building indexes and staffing scans](../bug_report/2026-12-01-workforce-repeated-index-and-staffing-scans.md):** investigating; PR #259 shares the validated tick/pass index and ordered jobs, indexes worker/pupil counts and removes repeated donor sorting and crew scans; focused regressions added, final CI and large-colony timing pending.

**2026-11-28 — [Repeated workforce donor scans stall the simulation worker](../bug_report/2026-11-28-workforce-donor-scan-worker-stall.md):** investigating; PR #265 reuses indexed donor rosters and rankings; fresh CI and large-save profile pending.

**2026-11-28 — [Departing worker drain can freeze the entering session](../bug_report/2026-11-28-session-import-drain-stall.md):** investigating; PR #265 guards stale replies and bounds pre-upload idle waits independently of frames; fresh CI and live verification pending.

**2026-11-28 — [Children follow working caregivers and stale off-screen routes](../bug_report/2026-11-28-child-follows-working-caregiver-and-stale-route.md):** investigating; PR #245 uses real caregiver duty and commute, cancels cached following before school/bedtime and off-screen movement, and adds focused regression fixtures; current CI and live-save validation pending.

**2026-11-28 — [Settled ecology type import cycle](../bug_report/2026-11-28-ecology-type-import-cycle.md):** investigating; move the shared metrics interface to dependency-free ecologyTypes; strict architecture regression reported red; fresh CI pending.

**2026-11-28 — [Daily RNG rounds up rare mortality](../bug_report/2026-11-28-daily-rng-rare-mortality.md):** investigating; shared day-roll mixer resolves sub-bucket probabilities; deterministic million-roll comparison reproduced inflated mortality; regression CI pending.
**2026-11-28 — [Leader custody exception](../bug_report/2026-11-28-leader-custody-exception.md):** original elected-parent priority retained; 26 December follow-up makes manor protection respect actual custody of the leader's stepchildren and rehomes already-seated non-entitled children directly with their custodian or by lawful family placement. Local regression verified; hosted CI pending.

**2026-11-28 — [Large settlements forced into ecological collapse](../bug_report/2026-11-28-large-city-ecology-scaling.md):** investigating; weighted land use and industrial attendance replace flat penalties; city-scale regression added; CI pending.

**2026-11-28 — [Preserve promises wildlife recovery without habitat](../bug_report/2026-11-28-preserve-no-wildlife-refuge.md):** investigating; protected hunting exclusion and capped habitat recovery implemented; CI pending.

**2026-11-28 — [Social motives bypass needs and leisure routing](../bug_report/2026-11-28-social-motive-owner-alignment.md):** investigating; shared medical/stamina criteria, reciprocal nearby spouse care, reachable routes and market arrival receipts and civic completion only after a successful 18:00 audience; regression CI pending.

**2026-11-28 — [Human activity priority drift](../bug_report/2026-11-28-human-activity-priority-drift.md):** investigating; shared workplace duty, protected movement priorities, tick-start tryst observation and schoolyard presence gate implemented; priest/festival regression added; CI pending.

**2026-11-27 — [Auto-player bypasses workforce owner](../bug_report/2026-11-27-autoplay-bypasses-workforce-owner.md):** investigating; all auto-play staffing decisions and policy overrides removed; completed-job dismissal commands refused; privileged staffing feasibility removed; canonical donor selection remains in workforce; regression CI pending.

**2026-11-28 — [Spotlight stage off square centre (follow-up)](../bug_report/2026-11-03-spotlight-stage-off-square-centre.md):** investigating; reject displaced square origins and off-square debug fallback; regression added, live reproduction pending.

**2026-11-27 — [Election candidate names drift](../bug_report/2026-11-27-election-candidate-names-drift.md):** investigating; PR #230 snapshots ballot-time names and adds rename regression; legacy missing names explicitly identified; CI pending.

**2026-11-27 — [Regular election buildup starts a year early](../bug_report/2026-11-27-election-buildup-one-year-early.md):** investigating; regular notice and gossip now limited to the preceding day; target-year marker preserves old saves; regression CI pending.

**2026-11-28 — [Factory age and identity defaults disagree](../bug_report/2026-11-28-factory-age-identity-defaults.md):** investigating; calendar age now initializes body size, new spawns exclude legacy pregnancy status, and unknown maiden names are not invented; CI pending.

**2026-11-27 — [Biological paternity changes during pregnancy](../bug_report/2026-11-27-paternity-changes-during-pregnancy.md):** investigating; PR #231 records conception-time identity, preserves it after removal, and migrates legacy pregnancy state; regression CI pending.

**2026-11-27 — [Venue worker uses colony shift](../bug_report/2026-11-27-venue-worker-uses-colony-shift.md):** investigating; PR #231 corrects actual venue commute/duty projection and hotel double duty; post-festival regression added; exact live 24-hour symptom not yet reproduced.

**2026-11-27 — [Raid warning hides elected leader's imprisonment](../bug_report/2026-11-27-raid-leader-imprisonment-ambiguous-warning.md):** investigating; Day-311 save shows a living commander jailed for scandal until tick 89920, not deployed; action/preview now identify custody and remaining hours, plus show missing weapons separately; CI and live-save retest pending.

**2026-11-27 — [Nighttime spouse chasing blocks recovery sleep](../bug_report/2026-11-27-nighttime-spouse-chase-prevents-sleep.md):** investigating; an inspected Year-1 Day-304 save found 46 zero-rest adults (43 women, 41 on spouse-chase pace) and 71 critically low stamina; the free-time chase no longer overrides sleep commutes; PR #231 adds protected child bedtime and recovery; regression CI pending.

**2026-11-27 — [War-band soldiers never recover rest while deployed](../bug_report/2026-11-27-warband-camp-rest-exhaustion.md):** investigating; camp night sleep uses the normal physiology owner, with a 23:00–06:00 regression; earlier CI failed because its fixture began at 22:00; corrected test CI pending.

**2026-11-27 — [Deployed war-band workers earn phantom village production and conceptions](../bug_report/2026-11-27-warband-phantom-village-activity.md):** investigating; canonical production attendance now excludes deployed workers even with prior-day hours, and conception checks reject absent partners; regression and CI pending.

**2026-11-27 — [Children select shallow water as a play site](../bug_report/2026-11-27-child-play-sites-in-shallow-water.md):** investigating; PR #222 rejects wet play sites and arrival clearance, revalidates saved group destinations, preserves wading; 932 affected tests and all six PR workflows passed on `f5a158a81`; live-save verification pending.

**2026-11-27 — [Battle reports repeat and mix raid commentary](../bug_report/2026-11-27-battle-report-repeats-commentary.md):** investigating; raid-ID timeline, chronological order, resume, redundant casualty-summary suppression and single victory announcement implemented; PR #224 adds a dedicated real raid lifecycle regression for exactly one victory announcement and persistent fate; follow-up CI and live-save verification pending.

**2026-11-26 — [HUD notifications expire before presentation](../bug_report/2026-11-26-hud-notifications-expire-before-presentation.md):** investigating; PR #216 adds FIFO presentation, visible-time expiry, worker acknowledgement and bounded overflow summaries. CI verified on `31d6957` (3,418 tests, all five workflows); browser/live-save verification pending.

**2026-11-26 — [Staffing capacity search abandons larger eligible donors](../bug_report/2026-11-26-workforce-donor-search-stops-early.md):** investigating; PR #213 source fix and focused CI regressions passed on head `22ac3cb5`; follow-up CI pending.

**2026-11-26 — [Bonded apprentices enter workforce swap and donor eligibility](../bug_report/2026-11-26-workforce-apprentice-donor-backfill.md):** investigating; PR #213 source fix and focused CI regressions passed on head `22ac3cb5`; follow-up CI pending.

**2026-11-26 — [Empty workplaces consume the vacancy-swap donor budget](../bug_report/2026-11-26-workforce-empty-donors-exhaust-swap-budget.md):** investigating; PR #213 source fix and focused CI regressions passed on head `22ac3cb5`; follow-up CI pending.

**2026-11-26 — [Moon Howler hunting is throttled and hunger-gated](../bug_report/2026-11-26-moon-howler-hunt-cadence-and-hunger.md):** investigating; PR #215 source fixes; prior-head CI green, latest follow-up and live-save verification pending.

**2026-11-26 — [Moon Howlers are repeatedly scattered from travel surfaces](../bug_report/2026-11-26-moon-howler-road-ejection.md):** investigating; PR #215 source fixes; prior-head CI green, latest follow-up and live-save verification pending.

**2026-11-26 — [Moon Howler pursuit disagrees with movement passability](../bug_report/2026-11-26-moon-howler-pursuit-obstacles.md):** investigating; PR #215 source fixes; prior-head CI green, latest follow-up and live-save verification pending.

**2026-11-26 — [Moon Howler form transitions retain stale indoor and movement state](../bug_report/2026-11-26-moon-howler-stale-form-state.md):** investigating; PR #215 source fixes; 3,180 tests passed on `ffca52c`; follow-up preserves living human family identity in wolf form; new regression pending CI.

**2026-11-26 — [Moon Howler counter-kill loses title and original type index](../bug_report/2026-11-26-moon-howler-death-type-and-title.md):** investigating; PR #215 source fixes; 3,180 tests passed on `ffca52c`; follow-up routes world state into death cleanup and targets slain predator; new counter-kill regression pending CI.

**2026-11-26 — [Schooling fabricates attendance and universal trade skills](../bug_report/2026-11-26-school-qualification-trade-skills.md):** investigating; new immigration attendance starts at zero, graduation no longer awards every job, and completion bonuses use actual trade training. CI pending.
**2026-11-26 — [Returning army shows stale battle instructions](../bug_report/2026-11-26-raid-return-stale-status.md):** investigating; phase-aware status projection implemented for banner, hints and alerts; CI passed on prior head; browser verification pending.

**2026-11-26 — [Free-roam hunting bypasses route planning](../bug_report/2026-11-26-free-hunt-pursuit-routing.md):** investigating; direct chase replaced by shared human routing and close kills use the existing obstruction check. Original water screenshot not reproduced; tests pending.

**2026-11-23 — [Deferred production applied newly warned ecology penalties too early](../bug_report/2026-11-23-deferred-production-applies-ecology-penalties-early.md):** investigating; PR #192 captures the pre-warning stage for evening-shift output and retains it through saves/worker transport. Focused integration regression added; current-head CI pending.

**2026-11-23 — [Child play groups remain at one fixed spot](../bug_report/2026-11-23-child-play-groups-fixed-location.md):** investigating; previous daily playmate fix did not provide a destination; new friendship-weighted circles of two to four share reachable play areas, changing every three leisure hours; Further regressions cover separated companions, failed searches and surviving groups after a death; CI pending.
**2026-11-23 — [Legacy fishing crews used Hunter behavior and lost proficiency on conversion](../bug_report/2026-11-23-legacy-fishing-crews-used-hunter-job.md):** investigating; PR #190 reconciles their job and preserves the higher old Hunter/new Fisher skill without discarding Hunter proficiency. Production-bonus and non-downgrade regressions committed; latest CI pending.

**2026-11-23 — [Ordinary fatigue filled hospital wards](../bug_report/2026-11-23-ordinary-fatigue-overfills-hospital-ward.md):** investigating; the old 42% medical threshold misclassified normal 30%-stamina bedtime fatigue as exhaustion. Medical eligibility now shares physiology's 15% critical cutoff; late pregnancy and grief remain eligible. CI and live-save verification pending.

**2026-11-23 — [Game release version bumps reject compatible saves](../bug_report/2026-11-23-game-version-bump-rejects-compatible-save.md):** investigating; the gate coupled accepted save versions to the changing game release label. PR #187 introduces independent save-format metadata, retains v0.6.5.0–v0.6.5.2 markerless saves and corrects the legacy fixture after one CI failure. Latest CI and real-save verification pending.

**2026-11-23 — [Courtship marriage and pair dialogue blocked by ID order](../bug_report/2026-11-23-courtship-social-id-order.md):** investigating; 16 mutual adult couples reached 100% courtship in the day-95 save but could not marry because the second-processed partner failed the ID guard. Higher-ID-initiated pair chats were also dropped. Fix and regressions committed in PR #186; CI and live-save verification pending.

**2026-11-22 — [Pending navigation search repeatedly strands moving walkers](../bug_report/2026-11-22-pending-navigation-budget-stalls-walkers.md):** investigating; the original flat 12k budget repeatedly stranded walkers. The subsequently merged distance-based budget still has a finite cap, so PR #183 adds capped walker-only retries, including blocked-goal fallback exhaustion. Live save verification remains pending.

**2026-11-22 — [Generator-reserved big-rock cells were walkable again](../bug_report/2026-11-22-reserved-boulder-cells-walkable.md):** resolved; `buildPathGrid` only blocked water, so `Walkability.Reserved` rock cells were walked through although the build grid refuses to build there, the enum documents them as barring walking and the terrain rebake preserves them. Passability now treats every non-`Open` cell as blocked while decorative buildings stay walkable; regression test rewritten.

**2026-11-22 — [A blocked destination was approached from the far bank](../bug_report/2026-11-22-blocked-destination-far-bank-snap.md):** resolved; the goal snapped to the tile nearest the destination centre, which could sit across a river or wall, so an east-bank settler walked 918 px to a far bridge to reach a target 50 px away. The stand point is now chosen on the walker's side of the obstacle (33 px, correct bank), and the route search itself now picks the cheapest *reachable* stand tile instead of trusting distance.

**2026-11-22 — [A house packed between neighbours had no doorstep](../bug_report/2026-11-22-packed-houses-no-doorstep.md):** resolved; a doorstep required 20 px of open ground beyond its 12 px standoff, so interior houses in a block with 20 px alleys reported zero access points and 24 of 80 commutes never moved. A doorstep now counts when the walker can step off it along the street; packed houses report 12 doors and all commutes arrive.

**2026-11-22 — [Visitor-camp retirement left a dangling export and a deleted test in the gates](../bug_report/2026-11-22-visitor-retirement-left-stale-references.md):** resolved; `gameEngine.ts` still re-exported the removed `hitTestCamp` (typecheck TS2305) and the day-length literal audit still read the deleted visitor-spawn test (ENOENT). Both stale references are gone and the gates pass.

**2026-11-22 — [Retired camp hit-test export breaks TypeScript and calendar CI](../bug_report/2026-11-22-stale-hit-test-camp-export.md):** resolved; the same stale `hitTestCamp` re-export, found independently from the CI logs; removed from the engine facade, so the Node.js typecheck and the calendar scheduler import `gameEngine` again. No gameplay change.

**2026-11-22 — [Child playmates reroll hourly and play looks like walking home](../bug_report/2026-11-22-child-playmate-hourly-reset-and-activity.md):** investigating; selection changed to one daily persisted playmate, activity and movement projections read recorded play/follow/home intent; focused tests added, CI pending.

**2026-11-22 — [Affair conversations reattempted every realtime tick](../bug_report/2026-11-22-affair-chat-repeated-per-tick.md):** investigating; committed once-per-game-hour 11.4% attempts and 48-hour cooldown for both participants after a successful dialogue; focused regression written, CI pending.

**2026-11-22 — [Renffr omen can retrigger during its own three-day gossip](../bug_report/2026-11-22-renffr-omen-retriggers-during-gossip.md):** investigating; committed nighttime hourly rolls at 0.42% and a gossip-window retrigger exclusion; focused seeded regression written, CI pending.

**2026-11-22 — [Daily event odds quantized to 1/10,000 inflate small rates](../bug_report/2026-11-22-daily-odds-quantized-to-ten-thousandths.md):** resolved; `mixDayRoll` now subdivides the historical 10,000 buckets, so a 0.00012 threshold fires at 0.000122 over 7.2 M draws instead of 0.0002, and the `damaged` valley illness bonus is no longer inert.

**2026-11-22 — [Predator breeding and restocking overwhelm prey](../bug_report/2026-11-22-wildlife-prey-collapse-predator-capacity.md):** investigating; wolf capacity and the prey floor now share one wildlife population policy, rabbits recover to 150 and are protected below 35, and wolf/fox caps depend on live prey (PR #172, consolidating #173); focused regressions committed, long-run 90/360-day outcome still to be verified. Supersedes the earlier [predator-ceiling audit report](../bug_report/2026-11-22-wildlife-predator-ceiling-collapses-prey.md).

**2026-11-22 — [Architecture docs still schedule the retired visitor camps](../bug_report/2026-11-22-architecture-doc-still-schedules-retired-visitors.md):** resolved — documents corrected and the two unreachable `state.visitorGroups` reads in `humanTick.ts` removed 2026-11-22; `tickVisitorGroups` and its spawners still have no caller, so the layer table, ownership ledger and TEST-16 report are corrected or marked legacy.

**2026-11-22 — [New storage building stays capped until the next production pass](../bug_report/2026-11-22-storage-caps-stale-after-night-construction.md):** investigating; PR #166 refreshes the existing capacity owner on construction completion at 23:00; Barn/Silo/Storehouse regression and CI pending.

**2026-11-22 — [Inbound caravan cargo clamped at home after storage fills in transit](../bug_report/2026-11-22-caravan-inbound-cargo-clamped-at-home.md):** investigating; PR #170 rechecks full cargo capacity at arrival and retries unloading; updated regression and CI verification pending.

**2026-11-22 — [Abandoned caravan refund loses cargo at storage cap](../bug_report/2026-11-22-caravan-abandon-refund-overflow.md):** investigating; PR #170 retains over-cap exports on the saved route and credits them through the existing systems tick when space frees; CI pending.

**2026-11-22 — [Gold-for-iron-only purchase routes incorrectly require a Market](../bug_report/2026-11-22-iron-only-trade-purchase-market-gate.md):** investigating; future/legacy iron-only routes are now included in the existing Market exemption; targeted owner-regression CI pending.

**2026-11-22 — [Late construction shifts were never applied](../bug_report/2026-11-22-construction-late-shifts-uncredited.md):** investigating; implementation in PR #166; CI verification pending.

**2026-11-22 — [Unwitnessed construction roster earned crew speed and XP](../bug_report/2026-11-22-construction-absent-crew-earned-progress.md):** investigating; implementation in PR #166; CI verification pending.

**2026-11-22 — [Reading skill state could mutate saved entity data](../bug_report/2026-11-22-skill-read-mutated-entity.md):** investigating; implementation in PR #166; CI verification pending.

**2026-11-22 — [Idle skill decay exempted the assigned job without work](../bug_report/2026-11-22-idle-decay-exempted-absent-job.md):** investigating; implementation in PR #166; CI verification pending.

**2026-11-22 — [Shallow water omitted from compact save validation](../bug_report/2026-11-22-shallow-water-save-validation.md):** resolved; save-load and diagnostics distinguish water from walkability. PR #161 Node.js CI passed 3,245/3,245 tests; all seven workflows green on `fc6a795`.

**2026-11-22 — [Dry inland tiles unexpectedly reject ordinary buildings](../bug_report/2026-11-22-dry-land-unbuildable-patches.md):** resolved; buildings now use any dry terrain; water and ground reinforcement remain separate rules. PR #161 CI 3,245/3,245 tests and all seven workflows passed on `fc6a795`.

**2026-11-22 — [Rival construction roster blocks a legal staffing vacancy swap](../bug_report/2026-11-22-rival-construction-roster-blocks-vacancy-swap.md):** investigating; canonical crew-index fix in PR #160; prior-head CI passed, new direct swap regression and latest-head CI pending.

**2026-11-22 — [Village portrait mislabels an untouched valley as nature stewards](../bug_report/2026-11-22-village-portrait-passive-nature-score.md):** resolved; passive nature/war scoring replaced with player-action evidence; six regressions, Node.js CI and calendar gate passed in PR #155.

**2026-11-11 — [Audit remediation: simulation hand-off, invariants and schedule](../bug_report/2026-11-11-audit-remediation-simulation.md):** resolved; election/beauty/paused hand-off, invariant gate that can fail, attendance-only pay, harvest/grass/herd/ledger/shelter/commute rules.

**2026-11-11 — [Audit remediation: renderer and presentation](../bug_report/2026-11-11-audit-remediation-renderer.md):** resolved; live placement markers, real grass energy, no render writes to simulation fields, static-layer and terrain keys, cached static revision.

**2026-11-11 — [Audit remediation: housing, genetics and identity](../bug_report/2026-11-11-audit-remediation-housing.md):** resolved; custodian split repair, observed housing audit, assignable-bed reporting, writer capacity gate, refugee identity at citizenship.

**2026-11-11 — [Audit remediation: audio lifecycle and mix](../bug_report/2026-11-11-audit-remediation-audio.md):** resolved; intro resume without rewind, one music-path gain, storm gate asserted instead of skipped.

**2026-11-11 — [Audit remediation: verification gates](../bug_report/2026-11-11-audit-remediation-gates.md):** resolved; living-settler extinction assertion, deleted vacuous perf/scratch gates, docs and comment gates can fail, ownership coverage floors, Node tsconfig in `types`.

**2026-11-11 — [Audit remediation: save, rollback and migration edges](../bug_report/2026-11-11-audit-remediation-save-rollback.md):** resolved; terrain patches survive a failed post, profile marks reach the replica, rollback deep-copies dialogue history, legacy tick timers scale, doorway arrivals and accepted hunt rewards.

**2026-11-11 — [Audit remediation: shell, persistence and worker host](../bug_report/2026-11-11-audit-remediation-shell.md):** resolved; per-colony shell reset, authoritative export, import size guard, serialized manual saves, adopt-after-ack upload, command/recovery budgets, reload action, keyboard/ARIA fixes.

**2026-11-11 — [Audit remediation: social, story, leadership and stats](../bug_report/2026-11-11-audit-remediation-social-story.md):** resolved; one social scene per person per day, monotonic lifetime totals, credited election ballots, stable wedding rival, removed dead campaign choice, bounded dialogue history.

**2026-11-11 — [Audit remediation: economy, buildings and workforce](../bug_report/2026-11-11-audit-remediation-economy-buildings.md):** resolved; staffed-hotel lodging, bounded caravans with refunds, player-owned maintenance gate, one placement decision, living construction crews, travel-hour staffing.

**2026-11-12 — [Audit remediation: determinism and state residue](../bug_report/2026-11-12-audit-remediation-determinism.md):** resolved; one run seed, named combat/leisure streams, tick-based arrow retention, rollback-safe playmate cache, Moon Howler population count, session relocation reset.

**2026-11-11 — [Audit remediation Phase 0 — 11 fixed defects and open backlog](../bug_report/2026-11-11-audit-remediation-phase0.md):** fixed; forge cadence, leave/save, Wildkin apex behaviour, malformed-save freeze/validation, stale demolition and session UI/audio; targeted suites green, standard gate running.

**2026-11-11 — [Invention Fair probability cutoff misclassifies exactly 60%](../bug_report/2026-11-11-invention-fair-boundary-floating-point.md):** investigating; integer-percent thresholds and boundary regression tests committed in PR #142; CI pending.

**2026-11-11 — [Invention Fair unknown choices reject or refund the story](../bug_report/2026-11-11-invention-fair-unknown-choice-side-effects.md):** investigating; guarded stage-specific answers and regression tests in the Invention Fair audit PR; CI pending.

**2026-11-11 — [Invariant harness did not use SIM_SEED for world generation](../bug_report/2026-11-11-invariant-harness-ignores-sim-seed.md):** resolved; explicit seed verified by calendar-scheduler run 43005607966.

**2026-11-11 — [Worker parity fixture ran 20 hours rather than the documented five days](../bug_report/2026-11-11-worker-parity-covers-only-20-hours.md):** resolved; two-day worker/main parity passed in Node.js CI 43005608136.

**2026-11-11 — [Blueberry generation test assumes exact count on random terrain](../bug_report/2026-11-11-blueberry-worldgen-test-assumes-exact-random-count.md):** investigating; deterministic seed and valid bounded spawn assertions in PR #141; CI pending.

**2026-11-11 — [Main pushes skip standard CI and production build](../bug_report/2026-11-11-main-push-skips-standard-ci.md):** investigating; patch runs standard tests and build for PRs and main pushes; post-merge push verification pending.

**2026-11-11 — [Standard tests overwrite semantic-duplicate baseline](../bug_report/2026-11-11-standard-gate-rebases-semantic-duplicates.md):** investigating; patched test script checks the existing baseline without updating it; CI pending.

**2026-11-11 — [Full test gate references nonexistent Build step](../bug_report/2026-11-11-full-test-gate-unknown-build-step.md):** investigating; corrected case-sensitive runner key; long full-suite execution pending.

**2026-11-11 — [Historical producer parity check is unreachable and invalid](../bug_report/2026-11-11-producer-parity-workflow-unreachable-and-invalid.md):** investigating; trigger and comparison repaired; December 22 baseline import failure and masked exit fixed in seven-day smoke checks; full CI pending.

**2026-11-11 — [Scenery reservations blocked ordinary walking](../bug_report/2026-11-11-scenery-reservations-blocked-walking.md):** resolved for decorative buildings; the reserved-cell claim is corrected — `Walkability.Reserved` marks a generated big rock and keeps blocking, as recorded in the 2026-11-22 boulder report. PR #127's decorative-footprint exemption stands.

**2026-11-08 — [Pregnancy merge introduced competing hospital thresholds](../bug_report/2026-11-08-pregnancy-individual-term-merge.md):** resolved; targeted regressions pass.

**2026-11-08 — [Immigration treats one-off food spending as recurring demand](../bug_report/2026-11-08-immigration-recurring-demand-and-beds.md):** resolved; targeted regressions pass.


**2026-11-08 — [Selected doorstep cannot satisfy arrival](../bug_report/2026-11-08-doorstep-arrival-predicate.md):** resolved. Require isAtBuildingReach for every candidate and guard zero-distance blocked fallback steering.

**2026-11-08 — [Worker roster removal silences settler death audio](../bug_report/2026-11-08-worker-roster-death-audio.md):** resolved. Consume transported player death tally increments, accounting for year rollover and session replacement.

**2026-11-08 — [Regional ground rebakes retain stale clearing fields](../bug_report/2026-11-08-terrain-clearing-fields-stale.md):** resolved. Key fields separately by terrain revision while retaining regional chunk keys.

**2026-11-08 — [Standalone probes bypass normal movement integration](../bug_report/2026-11-08-standalone-movement-probes.md):** resolved. Remove the three scripts; add --movement observation after normal gameTick in the existing full-year harness. Reports use actual positions, canonical reach, configured shift and loop pacing.

**2026-11-08 — [Build duplicate-code gate references an untracked baseline](../bug_report/2026-11-08-build-duplicate-baseline-missing.md):** resolved; the checker's baseline is tracked and `npm run build` completes the duplicate gate, type-check, lint and production bundle.


**2026-11-08 — [Settlers walked straight into a building wall instead of routing around it](../bug_report/2026-11-08-settlers-walk-into-building-walls.md):** free-time walks toward a building frontage (and a prisoner's walk to the cell) set raw velocity with no route, so a destination on the far side of a footprint became endless wall-sliding. Status: resolved — every building-named walk goes through the path owner, and arrival from all four sides, around a building and around a wall is covered by regressions.

**2026-11-08 — [Houses had two different entrances and admitted settlers through any wall](../bug_report/2026-11-08-two-house-entrances-and-any-wall-entry.md):** the home commute picked the nearest wall to the settler, entry accepted any facade within 24 px, and the porch was fixed to the south, so a settler could vanish into a back or side wall while the porch and dashboard described another door. Status: resolved — one access point outside the footprint on the first clear side now serves route, movement, arrival, frontage and the dashboard; four-sided and walled-front regressions pass.

**2026-11-08 — [Automatic staffing left every workplace at a single worker](../bug_report/2026-11-08-automatic-staffing-left-open-posts.md):** the rebalance targeted each building's protected minimum coverage instead of its capacity, so with no idle adults a workshop showing "1 of 2 filled" never received the second hand while another workplace held a surplus. Status: resolved — a capacity pass fills open posts from a workplace holding at least two more workers, coverage still runs first, and 5 new cases plus the staffing suites pass.

**2026-11-08 — [The blocked-ground repair scanned its whole ring square and called `Math.hypot` per candidate](../bug_report/2026-11-08-blocked-settler-scan-hypot-ring.md):** every blocked settler's repair walked the full `(2r+1)²` square, filtered it by Chebyshev distance and measured each candidate with `Math.hypot`, which cost 353 of 6,699 profile samples (5.3 %, 6.5 % of the tick) at 1,800 settlers. Status: resolved — only the ring perimeter is visited, in the same order, and squared distances rank the candidates; the same profile reads 153 samples (2.3 %), a micro-benchmark reads 3.12 → 1.62 µs/call, a 610-sample old-vs-new comparison found 0 differences, and 5 new pathfinding cases plus 19 targeted tests pass.

**2026-11-07 — [The hourly child playmate refresh scanned the whole neighbourhood in one tick](../bug_report/2026-11-07-hourly-child-playmate-scan-quadratic.md):** the refresh keyed on the global hourly bucket, and each child collected every other child within 96 px, so the 3,000-settler tier spent 1.5–2.5 s on every hour boundary (profile: 80.8 % of self time in that scan, 7.7 M candidates). Status: resolved — the shared spatial walk stops on a `false` callback and the candidate list is capped at 32; the same tier now averages 105.9 ms with a 150.1 ms p95 and no hourly spike, and the targeted suites pass.

**2026-11-07 — [Ambient chat scanned the neighbourhood before its chatter roll](../bug_report/2026-11-07-ambient-chat-neighbor-scan-eager.md):** Every eligible settler built and sorted the full nearby-settler list, and every child scanned for playmates, before the seeded roll that rejects ~96% and ~28% of them. Status: resolved — the neighbour read is deferred until the roll fires and a non-playing child skips the scan; the 1,800-settler average tick fell from 624.9 to 106.2 ms with an identical simulation hash, and the targeted suites pass, including a new case for the deferred read.

**2026-11-07 — [A settler dying in wolf form was counted as an animal death](../bug_report/2026-11-07-werewolf-form-death-counted-as-animal.md):** The tick death scan tested the visual type first, so a Moon Howler settler who died transformed raised the animal tally. Status: resolved — ownership decides before the type; 5 death-accounting tests pass.

**2026-11-07 — [The longest-lived settler record missed anyone who died mid-year](../bug_report/2026-11-07-longest-life-missed-midyear-deaths.md):** The lifetime record was refreshed from year-end survivors. Status: resolved — the age is recorded when the death commits; 5 tests pass.

**2026-11-07 — [Winter heating spent wood and changed nothing](../bug_report/2026-11-07-winter-heating-had-no-effect.md):** The heat flag only flashed a settler; the schema claimed a 1.5x cold penalty. Status: resolved — an unheated day multiplies nutrition loss by 1.5; 1 test passes.

**2026-11-07 — [Pollution pinned every mid-size colony at 100](../bug_report/2026-11-07-pollution-pinned-at-cap.md):** `humans / 3` saturated the 0-100 scale at 300 settlers. Status: resolved — 300/1,000/2,500 now read 12/40/100 and preserves damp the score; 2 tests pass.

**2026-11-07 — [A settler death played two cues, and foreign deaths played one](../bug_report/2026-11-07-player-death-sound-doubled.md):** The interaction pass and the population-drop effect both fired, and visitors triggered the settler cue. Status: resolved — one ownership-gated cue; 6 tests pass.

**2026-11-07 — [An unstaffed farm satisfied the auto-player's food step](../bug_report/2026-11-07-unstaffed-farm-satisfied-food-step.md):** The producer predicate counted by building type alone. Status: resolved — a completed producer needs a crew, an unfinished site still counts; 4 tests pass.

**2026-11-07 — [Every unpaused frame forced a layout read and allocated a position per mover](../bug_report/2026-11-07-per-frame-layout-read-and-position-allocation.md):** The loop read `offsetWidth` per frame and the motion pass copied every entity. Status: resolved — cached layout size and entity reuse for unsmeared movers; 10 tests pass.

**2026-11-07 — [Foreign humans received genomes and born marks](../bug_report/2026-11-07-foreign-humans-get-dna-and-born-marks.md):** Visitors and caravan carriers were created as full genetic settlers and showed aptitude chips, against the doc's foreign-neutral contract. Status: resolved — creation and the load backfill gate on the faction predicate; 50 DNA tests pass.

**2026-11-07 — [Personal mark provenance accepted impossible pairs](../bug_report/2026-11-07-mark-provenance-unvalidated.md):** A born-only mark could claim an earned source and vice versa. Status: resolved — one per-mark allowed-source table validates the pair in both writers; 21 mark tests pass.

**2026-11-07 — [The human render pass rescanned buildings and re-sampled ground height every frame](../bug_report/2026-11-07-per-frame-human-rescans.md):** The sleeper cull walked the building list per settler, the status-icon context rebuilt on every repaint, and every mover re-read the elevation field. Status: resolved — 80 sleepers fell from 8,600 to 560 building reads per frame and shared height vertices are sampled once; 6/6 tests pass.

**2026-11-07 — [Every settler re-scanned buildings and faction lists each tick](../bug_report/2026-11-07-per-settler-building-and-camp-scans.md):** Camp, war-band, performer, festival-square and hotel lookups sat inside the per-settler loop. Status: resolved — per-tick indexes cut a 20→80 goer run from 1,638→4,368 building reads to 798→1,008; 3/3 tests pass.

**2026-11-07 — [Population was counted twice per tick](../bug_report/2026-11-07-population-counted-twice-per-tick.md):** The post-daily scan recomputed the roster the pre-daily scan had already counted on three ticks in four. Status: resolved — the pre-daily counts are reused when nothing changed after the snapshot; parity suites pass.

**2026-11-07 — [A single terrain change re-baked every ground chunk](../bug_report/2026-11-07-terrain-change-rebakes-every-chunk.md):** One global revision sat in every chunk key, so a road or a clearing disposed all baked ground and left a dark frame. Status: resolved — per-cell dirty revisions re-bake only the footprint; 4/4 tests pass.

**2026-11-07 — [Trees south of a building disappeared behind it](../bug_report/2026-11-07-trees-lost-behind-southern-buildings.md):** Fixed tree-then-building passes could not honour feet depth. Status: resolved — trees and buildings share one depth-sorted occluder pass; screenshot matrix not run.

**2026-11-07 — [Paused view ignored the logistics overlay and juice toggles](../bug_report/2026-11-07-paused-snapshot-ignores-overlay-toggles.md):** The snapshot key omitted both preferences, so a paused view reused the old snapshot. Status: resolved — the key carries both; 2/2 tests pass.

**2026-11-07 — [Terrain caches survived map identity and override changes](../bug_report/2026-11-07-terrain-cache-keys-omit-runtime-identity.md):** The chunk key omitted terrain seed and generation version; the path grid key omitted runtime overrides, leaving stale walkability. Status: resolved — both keys carry the missing identity; 5/5 tests pass.

**2026-11-07 — [Interaction audio rescanned the whole roster for every death](../bug_report/2026-11-07-audio-death-scan-quadratic.md):** The death pass searched the current roster per previous entity; it now resolves deaths through an id map built once per call. Status: resolved — 2,009,004 roster reads fell below 12,006 in the regression, 4/4 tests pass.

**2026-11-07 — [A1 residual calendar fixture and festival-load double repair](../bug_report/2026-11-07-a1-residual-calendar-fixtures-festival-double-repair.md):** SIM-14 called its festival repair twice, and live fixtures used obsolete 72-tick day math. The historical README release record must retain 72/day. Status: repair/fixtures updated; valid and stale festival outcomes plus current and synthetic legacy Year-0 election saves tested in A1 PR #132; final CI is required before closure.

**2026-11-07 — [A5 CB-02 React crash without recovery export](../bug_report/2026-11-07-react-render-crash-no-recovery-export.md):** Root error boundary and file-only last-known-colony export; no crash-unmount autosave. Status: source fixed, CI/browser verification pending.

**2026-11-07 — [A5 CB-13 unused desktop shell capability](../bug_report/2026-11-07-tauri-unused-shell-capability.md):** Remove unused Tauri shell permission/plugin and direct dependency. Status: source fixed, native build pending.

**2026-11-07 — [A5 UX-13/14 destructive bulk strip gesture](../bug_report/2026-11-07-alt-drag-bulk-demolition-without-confirmation.md):** Alt-drag road/wall demolition now requests confirmation before issuing the existing command. Status: source fixed, browser verification pending.

**2026-11-07 — [A5 CB-01 stopped RAF chain and old renderer caches](../bug_report/2026-11-07-game-loop-raf-retains-stopped-session.md):** RAF reschedules after stop, risking an abandoned world frame chain. Status: resolved — lifecycle tests and CI passed.

**2026-11-07 — [A5 UX-01 loading replaces the active colony and quick-save](../bug_report/2026-11-07-load-replaces-colony-overwrites-browser-save.md):** Browser/file loads lacked confirmation; file import silently overwrote quick-save. Status: source fixed, browser QA pending.

**2026-11-07 — [A5 UX-03/04 war modals leak focus and hotkeys](../bug_report/2026-11-07-war-overlays-leak-keyboard-and-focus.md):** Battle, terminal and prisoner dialogs lacked shared focus/keyboard ownership. Status: source fixed, browser QA pending.

**2026-11-07 — [A2 required calendar scheduler missing from PR CI](../bug_report/2026-11-07-calendar-regressions-not-required-in-pr-ci.md):** Affected-only tests can pass without exercising the midnight scheduler; adding a dedicated fast gameTick boundary CI job. Status: resolved — required scheduler workflow passed 11/11.

**2026-11-07 — [A2 calendar-owner coverage has no enforced floor](../bug_report/2026-11-07-calendar-regression-coverage-ungated.md):** The standard suite does not enforce coverage; adding a narrowly scoped V8 threshold in the required calendar job. Status: resolved — scoped coverage thresholds passed.

**2026-11-07 — [SIM-01: term elections never fire](../bug_report/2026-11-07-term-election-skipped-at-1800.md):** Year-boundary scheduler was gated at 18:00; moved to 00:00. Status: resolved — the `gameTick` regression passed in Node.js CI.

**2026-11-07 — [SIM-02: idle skills never decay](../bug_report/2026-11-07-idle-skill-decay-never-runs.md):** Midnight-only skill decay was called from the 18:00 world-events pass; moved to midnight. Status: resolved — exact decay passed in Node.js CI.

**2026-11-07 — [TEST-16: visitor groups never age or depart](../bug_report/2026-11-07-visitor-groups-never-depart.md):** Visitor lifecycle ran at 00:00 so gift/counter/departure decisions fire. Status: resolved, then deprecated 2026-11-22 — the visitor camps were retired, so that lifecycle call no longer exists; the report is kept as history.

**2026-11-07 — [Full-year test demanded a marriage a one-couple start cannot produce](../bug_report/2026-11-07-full-year-marriage-guard-one-couple-start.md):** The 360-day scenario started with one married couple in a full two-bed house, so no eligible pair or immigrant could exist and the marriage guard failed; the scaffold now seeds four eligible neighbours with homes plus two Silos (spoilage 0). The file and the full suite pass.

**2026-11-07 — [Raid-scaling test became flaky after personal marks entered defence](../bug_report/2026-11-07-raid-scaling-test-flaky-after-marks.md):** The test built each village size from a random map seed, so personal marks (now a defence input) and the juvenile count differed between sizes and the ratio spread passed 0.01 in ~40% of runs. The fixture now seeds the world and normalises marks and juvenile status; 20/20 isolated runs and the full suite pass.

**2026-11-07 — [Day-boundary performance gate read an out-of-scope report](../bug_report/2026-11-07-day-boundary-gate-undefined-report.md):** The ceiling check added to the save benchmark compared a `report` that only exists inside `bench`, so enabling it threw a ReferenceError and the harness type check was red. `bench` now returns its report and the check reads it; types, lint, build and a boundary-enabled smoke run pass.

**2026-11-07 — [Full-year food-site audit broke the harness type check](../bug_report/2026-11-07-full-year-food-site-narrowing.md):** An untyped four-member array literal made `includes(building.type)` reject the wider `BuildingType` union and duplicated the auto-player's food-producer set. The harness now imports the auto-player's typed set; types, lint and build pass.

**2026-11-06 — [Trade caravan merchants can stand stuck at a river and appear as children](../bug_report/2026-11-06-trade-caravan-stuck-and-child.md):** The carrier used direct steering, spawned at a solid hub centre and started at age zero. It now uses the path owner from a walkable hub door, is created adult, and is promoted to adult on load. Source fixed; runtime unverified.

**2026-11-06 — [Settlers meeting friends at a building press into its wall](../bug_report/2026-11-06-settlers-bump-into-building-frontage.md):** A corner-form meeting point could sit inside the now-solid footprint, and route cache keys were shared by every settler at that building. It now uses the walkable venue frontage and per-settler route keys. Source fixed; runtime unverified.

**2026-11-06 — [Settlers walk through completed buildings instead of around them](../bug_report/2026-11-06-settlers-walk-through-buildings.md):** Only walls blocked the path grid, so farms, houses and other completed structures were walkable and settlers cut across their footprints. Completed structures are now solid, with roads, bridges, the square and reinforced ground kept open; targeted pathfinding and movement suites pass.

**2026-11-06 — [Lovers walk into the tryst house wall instead of using its doorstep](../bug_report/2026-11-06-affair-tryst-centre-target.md):** The tryst target was the blocked footprint centre and the approach used a straight-line velocity, so partners could stall on opposite walls. Both now route to one walkable doorstep; targeted affair, indoor and type checks pass.

**2026-11-06 — [Save load can use stale commute path grid](../bug_report/2026-11-06-save-load-uses-stale-commute-grid.md):** Load-time staffing ran before the restored map was installed; map-identity-aware caches and load order now prevent wrong-grid assignments. Source fixed; runtime unverified.

**2026-11-06 — [Long diagnostic probe incorrectly collected by unit suite](../bug_report/2026-11-06-90-day-probe-in-unit-tests.md):** Unasserted 90-day probe moved from tests/ into an explicit standalone script; ordinary unit discovery no longer collects it. Runtime unverified.

**2026-11-06 — [Measured food shortage can spawn unstaffable workplaces](../bug_report/2026-11-06-virtual-player-uncrewed-food-expansion.md):** Food-site growth now requires an available adult after existing and under-construction vacancies; multi-day regression added. Runtime unverified.

**2026-11-06 — [Food emergency blocked by automatic transfer cooldown](../bug_report/2026-11-06-food-emergency-transfer-cooldown.md):** The workforce owner can bypass only the 60-day timer for urgent food posts after a verified deficit; donor protection and commute rules remain. Runtime unverified.

**2026-11-06 — [Homeless dead end outranked by speculative food work](../bug_report/2026-11-06-housing-dead-end-priority.md):** Housing ladder now tries redundant-site demolition and existing residence expansion before food construction at a true housing dead end; existing tests cover both. Runtime unverified.

**2026-11-06 — [Moon Howler can transform before full-moon nightfall](../bug_report/2026-11-06-moon-howler-pre-nightfall-transformation.md):** The full-moon predicate treated 00:00–05:59 on the full-moon date as active, before 22:00. Source corrected in PR #126; runtime verification not run.

**2026-11-06 — [Dormant Moon Howler curse mislabeled active](../bug_report/2026-11-06-moon-howler-dormant-curse-mislabeled-active.md):** Dashboard and Population UI confused curse persistence with active werewolf form and listed 20:00 instead of 22:00. Corrected in PR #126; runtime verification not run.

**2026-11-06 — [Automatic staffing can select unreachable jobs](../bug_report/2026-11-06-automatic-staffing-ignores-commute-reachability.md):** Assignment treats the two-hour pathfinding rule as a preference and transfers lack the reachability check. Open; source confirmed, runtime untested. PR #213 follow-up shares home-based swap ranking; focused CI passed, exact-tie follow-up pending.

**2026-11-06 — [Auto-play staffing policy inconsistency](../bug_report/2026-11-06-autoplay-staffing-policy-inconsistent.md):** Food and non-food proposals differ in manual-staffing handling; runtime effect unverified. Investigating; manual staffing is proposed for removal in favor of persistent automatic jobs.

**2026-11-06 — [Virtual Player Store scaling unreachable](../bug_report/2026-11-06-virtual-player-store-scaling-unreachable.md):** The Store is excluded from the scaling branch despite its documented policy; open, static code evidence. Fix proposal is storage-pressure-based demand.

**2026-11-06 — [Raid gold spoils bypass the configured storage cap](../bug_report/2026-11-06-raid-gold-bypasses-storage-cap.md):** Gold was added directly after the raid soft cap, so it could pass `storageMax.gold` and skipped shared resource accounting. Awarded gold now goes through the capped-resource owner; targeted tests, TypeScript, lint and build pass.

**2026-11-06 — [Malformed worker deltas leave the replica stale](../bug_report/2026-11-06-worker-delta-application-unvalidated.md):** Tick and command replies were applied without a protocol guard or error handling, after counters and request state had already changed. The host now validates first, catches application failures and faults the worker for recovery; types, lint and worker tests pass.

**2026-11-06 — [Daily ecology/event ordering claim does not reproduce](../bug_report/2026-11-06-daily-phase-order-not-reproduced.md):** Closed as not a defect. Source order in the current tree runs building production before the world-event tail that evaluates ecology; the audit appears to have mistaken the earlier 18:00 election/chronicle block for the ecology pass. No production change made.

**2026-11-06 — [Same-phase daily spawns are invisible to later daily systems](../bug_report/2026-11-06-daily-spawns-invisible-to-same-phase.md):** Spawns queued in `ctx.newEntities` were not merged into the daily working list, so population, events, ecology and challenges read a pre-spawn snapshot. A phase-boundary merge now runs before each later reader; regression, types, lint and build pass.

**2026-11-06 — [Free-roaming hunting food is missing from the food-flow ledger](../bug_report/2026-11-06-free-hunt-missing-food-ledger.md):** A successful free hunt called `addResource` without `recordFoodProduced`, so the ledger under-reported hunting. The accepted amount is now recorded against `hunting`; regression, types, lint and build pass.

**2026-11-06 — [Population/beds cache can ignore building-state changes](../bug_report/2026-11-06-population-cache-stale-building-state.md):** The per-tick cache key omitted level, type, completion and ownership, so a same-tick housing upgrade could return stale beds unless every writer invalidated. A building-state signature now guards the hit; regression, types, lint and build pass.

**2026-11-06 — [Render-buffer returns are not lease-safe](../bug_report/2026-11-06-render-buffer-return-no-lease.md):** A delayed duplicate return could free a slot the worker had already reacquired. Each acquisition now carries a lease that the return must match; regression, types, lint and worker tests pass.

**2026-11-06 — [Node worker transfer fallback can reuse detached buffers](../bug_report/2026-11-06-node-worker-detached-buffer-retry.md):** A failed transfer retried the same message by clone, which could ship detached buffers. The retry is gone; failure now reports a worker fault; types, lint and build pass.

**2026-11-06 — [Worker feature and render-schema headers were carried but not checked](../bug_report/2026-11-06-worker-feature-schema-guards.md):** The worker ignored requested feature flags and the host ignored the response schema version. Both are now enforced, with rejected buffers returned to the pool; transport and worker suites pass.

**2026-11-03 — [Spotlight stage lands off the middle of the Village Square](../bug_report/2026-11-03-spotlight-stage-off-square-centre.md):** The stage point added half a footprint to a value that already was the centre, and the bottom-anchored plaza sprite puts its painted middle 34 px above that point, so the girl performed by the silos and then in front of the fountain. Staging now reads the centre from its canonical owner and lifts it to the painted middle; targeted tests, TypeScript, lint and build pass.

**2026-11-03 — [Gameplay markers stay drawn over a running Spotlight performance](../bug_report/2026-11-03-spotlight-gameplay-markers-over-stage.md):** Name plates and purple status discs covered every performer, and gold level frames, pennants and "Lv3" tags stayed on neighbouring buildings during the paused show. The ready phase now hides all of them and the entity-layer key carries it; regression, renderer suites and a browser capture pass.

**2026-11-03 — [Spotlight chorus slots stacked the men on each other](../bug_report/2026-11-03-spotlight-chorus-slots-stacked.md):** resolved; the spaced ring now also rejects walkability snaps outside its 60px bound, with PR #161 full CI (3,245 tests) passed on `fc6a795`.

**2026-11-02 — [Spotlight stage obscures village cast](../bug_report/2026-11-02-spotlight-stage-visibility.md):** Gameplay screenshot shows the oversized lore caption and narrow spotlight obscuring actors. The scene now uses a completed Village Square, with nonparticipating settlers hidden only in the ready render pass; verification pending.

**2026-11-02 — [Close-friend cap exceeded (legacy saves and a unilateral over-cap bond)](../bug_report/2026-11-02-close-friend-cap-exceeded-legacy-saves.md):** A long save carried up to 31 close friends per settler and one unilateral bond could sit over the six-friend cap. Loading now trims to the six strongest, the keep rule is strictly below the cap, and the count is tracked once per settler.


## 2026-11-02 triage sweep (report headers unchanged)

This sweep records the current tree; the individual report headers were deliberately left untouched. Of the 95 reports, 53 are not marked resolved. They break down as follows.

**Verified fixed in the current tree** — targeted regressions pass for captive rations and false exhaustion, seven-hour sleep recovery, career attribution/Moon Howler/player-marker paths, dialogue routing/session/duration/migration, Spotlight cast/chorus/gathering/keyboard/reload/audio, founding-settler overview LOD, lover tryst symmetry, river materials, colony-bot cache hydration, Virtual Player food (100-day producer run completed healthy), save/worker/game-loop/schedule paths, and the stale asset/export/documentation checks. TypeScript, lint, build and the documentation gate pass.

**Verification-only pending** — code fixes are present, but the large or live check has not been run:
- [1,800-resident three-day career benchmark](../bug_report/2026-11-02-large-population-career-window-too-short.md)
- [Large population performance comparison](../bug_report/2026-10-28-population-perf-checkout-blocked-by-temporary-harness.md)
- [Camp snow clearing visual QA](../bug_report/2026-10-29-camp-clearing-retains-snowy-ground-material.md)
- [Auto-fill in a ~2,000-settler save](../bug_report/2026-10-29-auto-fill-worker-clones-authoritative-world.md)
- [Visitor speech in the live worker/save path](../bug_report/2026-10-28-visitor-speech-bypassed-session-owner.md)
- [Spotlight live keyboard/reload/gathering checks](../bug_report/2026-10-29-spotlight-keyboard-leaks-to-gameplay.md)

**Fixed during this sweep** — [the 120-day simulation gate](../bug_report/2026-10-28-simulation-pr-gate-deleted.md) was named for 120 days but ran `--days=100`; it now runs `--days=120`. The workflow change still needs a CI run.

**2026-11-02 — [Settlers could not enter their home from a non-south approach](../bug_report/2026-11-02-settlers-cannot-enter-home.md):** Some residents stayed outside because the entry target was a fixed south porch, sometimes inside the footprint itself. Entry now uses the nearest walkable side and accepts any wall within 24 px; four-side and large-house regressions pass.

**2026-11-02 — [Reinforced ground never reaches the display world](../bug_report/2026-11-02-reinforced-ground-not-transported-to-display.md):** Ground Reinforcement patched only the worker's terrain map, so the client still saw hard ground and refused the next building. Command deltas now carry the patched tiles and rebake the replica; the transport regression fails before the fix and passes after.

**2026-11-02 — [Same settler repeated their own dialogue line](../bug_report/2026-11-02-dialogue-same-settler-line-repeat.md):** Scene rotation ignored individual lines, so a settler could repeat a line shared by another variant; per-settler line history now filters those scenes for three days while other settlers may reuse the line. Regression committed, CI pending.

**2026-11-02 — [Spotlight opening cues lost on a throttled tab](../bug_report/2026-11-02-spotlight-opening-cues-throttled-tab.md):** Camera focus and soundtrack start were gated on the frame still being `intro`, so a resumed background tab skipped both. Cues are now elapsed-time driven, once each, and suppressed in the applause; regressions committed, CI pending.

**2026-11-02 — [Spotlight chorus excluded professions instead of current duty](../bug_report/2026-11-02-spotlight-chorus-profession-blacklist.md):** Whole professions were refused even off duty, and nobody was checked for being on shift. Selection now reads the existing work-reason owner; regressions committed, CI pending.

**2026-11-02 — [Worker census dispatch race](../bug_report/2026-11-02-worker-census-gate-dispatch-race.md):** Early requests could execute before the asynchronous census load settled. Worker admission now awaits the shared name gate; gate regressions, typecheck, lint and build pass.

**2026-11-02 — [Failed fallback tick loses accumulated time](../bug_report/2026-11-02-fallback-tick-consumes-time-on-failure.md):** A failed rollback-safe local tick still consumed tick time. Clock debit now occurs only after success; the rollback regression proves retained debt and no extra retry.

**2026-11-02 — [Render stress harness consumes all worker leases](../bug_report/2026-11-02-worker-stress-harness-exhausts-render-buffers.md):** Tick and command render leases were never returned. Harness now transfers leases back, tracks counts and confirms save exports; 5,000 render ticks returned all 5,007 leases with no exhaustion. The later lease protocol left the harness returning no lease, exhausting the pool again after five ticks; on 2026-11-07 it echoes the lease and a 200-tick run returned 200/200.

**2026-11-02 — [Render pool accepts oversized returns](../bug_report/2026-11-02-render-buffer-pool-accepts-oversize.md):** A larger-than-schema buffer silently entered the fixed-size pool. Exact-length checks and the 200,000-cycle capacity regression now pass.


**2026-11-02 — [Large-tier career audit window too short](../bug_report/2026-11-02-large-population-career-window-too-short.md):** At 1,800 residents the two-day CI run has real accumulated and settled shift hours but no credited career day yet. Large-tier baseline and PR now run a three-day comparison with the strict career-credit check retained; CI pending.

**2026-11-02 — [Nighttime chat test omitted indoor arrival](../bug_report/2026-11-02-sleep-chat-test-missing-indoor-arrival.md):** Chat regression fixture expected sleeping while merely standing near home. The fixture now records actual house entry; production sleep still requires valid indoor occupancy. CI pending.

**2026-11-02 — [Reinforced-soil image path case mismatch](../bug_report/2026-11-02-reinforced-soil-case-sensitive-asset.md):** The tracked sprite was `ground_soil.PNG`, unlike the intended local `.png` spelling. The asset is now tracked as `ground_soil.png` and preload, terrain and catalogue references match; CI pending.

**2026-11-02 — [Dialogue registry read-only test outdated](../bug_report/2026-11-02-dialogue-registry-readonly-fixture-outdated.md):** Dialogue content persists scene-choice history. The test no longer incorrectly demands zero state writes; registry ownership stays explicit. CI pending.

**2026-11-02 — [Terrain-clearing pixel test contracts outdated](../bug_report/2026-11-02-terrain-clearing-tests-outdated.md):** Ground masks intentionally respond to grassland overrides, contradicting a legacy bake equality assertion; a second pixel test had an overly strict green threshold. Tests retain actual-change and chunk-seam coverage. CI pending.

**2026-11-01 — [Eight-hour recovery rate mismatches the seven-hour village night](../bug_report/2026-11-01-seven-hour-night-sleep-recovery.md):** A settler asleep from 23:00 through 06:00 recovered only 87.5 rest/stamina points from zero. The existing physiology owner now uses one nightly recovery rate for both reserves. Focused seven-hour regression committed; CI pending.

**2026-11-01 — [Lovers select different overnight locations](../bug_report/2026-11-01-lovers-divergent-tryst-home.md):** The tryst site was computed from actor-local roles, so reversed partner calls could pick different houses and fail to credit real indoor sleep. One pair-stable site selection and a single sleep observation now govern both actors. Pair-order and indoor regressions committed; CI pending.

A flat register of every report in `BUG_REPORTS/`, oldest first: **date discovered → date solved**, the problem, and what actually fixed it. The individual report stays the source of truth — this file is the index you can scan in one pass. When you add a report, add its line here too.

Compiled 2026-09-16 from the 55 individual reports, plus fourteen 2026-09-16 reports that landed from concurrent audit passes and the follow-up work while this register was being written (69 total). **67 resolved**, **2 resolved with live verification pending** (speed/pause buttons, sand-water overlay art), **nothing open**. One more report landed 2026-09-25 (70 total, **68 resolved**). Two more landed 2026-09-29 (**72 total**, **69 resolved**, **1 open** — the open one is a harness coverage gap, not a gameplay defect). One more on 2026-09-29 (**73 total**, **69 resolved**, **2 open** — the second is `people-walk-through-water`, a gameplay defect reported from play). One more on 2026-09-30 (**74 total**, **70 resolved**, **2 open** — the same two: the coverage gap and `people-walk-through-water`). One more the same day (**75 total**, **70 resolved**, **3 open** — the coverage gap, `people-walk-through-water`, and a founding-year election that is stored as "no election"). One more the same day (**76 total**, **70 resolved**, **4 open** — a Town Hall whose officials no attendance system records). One more on 2026-10-01 (**77 total**, **71 resolved**, **4 open** — the same four; the new report is the save-path dereference below). Three more on 2026-10-02 (**80 total**, **71 resolved**, **7 open** — the same four plus three found by reading the owner's live chronicle export and console log: the high-speed tick-rate shortfall and its fallback freeze, raw citizen ids printed in chronicle prose, and chronicle copy plus construction-completion noise). One more the same day (**81 total**, **71 resolved**, **8 open** — the day rollover itself: one boundary tick burns 53–63 s of CPU in residency assignment on the owner's 982-settler save). One of the 2026-10-02 four — `chronicle-copy-and-completion-noise` — was fixed 2026-10-09 (**81 total**, **72 resolved**, **7 open**). Two more landed 2026-10-09 (**83 total**, **73 resolved**, **8 open** — the new resolved report is an innkeeper festival-fatigue regression of the 2026-08-22 one, and the new open report is a compact save that regenerates different terrain; the same pass closed `people-walk-through-water`, so the open count is unchanged).

Excluded on request: `2026-09-13-simulation-logic-audit.md` — the large audit document whose findings became the 2026-09-13 slice reports listed below.

One more landed 2026-10-09 (**84 total**, **74 resolved**, **8 open** — the same eight; the new resolved report is trade skill frozen by full stores, which is why the owner's colony had masters only in farming).

**2026-10-08 — register-only entries.** The 2026-10-06 audit campaign (141 findings) and the 2026-10-08 session (31 new findings plus 7 tooling/infra items) are recorded at the end of this file as one line each, **with no individual report files**, on the owner's instruction ("just only in the summary"). About 130 of the 172 are closed and verified; **25 defects remain open**, each with what a fix needs, plus ~25 small copy-and-layout findings noted in one line there. The evidence — `path:line`, measurements, before/after proofs — lives in `docs/private/audits/2026-10-06/`, which is gitignored; `BUG-OVERVIEW-2026-10-08.md` §6 is the consolidated view and `STATUS-2026-10-08.md` the full account. This register is therefore the durable index for them.

**2026-10-28 — [Visitor speech bypassed session ownership](../bug_report/2026-10-28-visitor-speech-bypassed-session-owner.md):** visitor arrivals and performers directly overwrote chatPhrase/chatTicks without checking a live session. PR #93 routes the unchanged captions through JSON and the single session writer; targeted CI and worker/browser verification still pending.

**2026-10-28 — [Solo dialogue never releases without resolver](../bug_report/2026-10-28-solo-dialogue-session-never-releases-without-resolver.md):** solo JSON lines could reach zero ticks while retaining their live session key when no resolver was passed; PR #93 now advances/clears solo sessions without synthesizing a partner. CI and worker/save verification pending.

**2026-10-28 — [Dialogue migration inflated caption duration](../bug_report/2026-10-28-dialogue-migration-duration-inflation.md):** nominal legacy speech ticks were mistaken for game hours (hospital: 4 → 64 effective ticks); PR #93 converts through the authoritative clock and adds a 12-scene duration/busy-release regression. CI verification pending.

**2026-10-28 — [Scripted pair interruption delayed partner release](../bug_report/2026-10-28-scripted-pair-interruption-delayed-release.md):** scripted announcements without a resolver could leave the interrupted partner busy until its next tick. PR #93 now releases both actors immediately; regression added, CI pending.

**2026-10-28 — [Spotlight cast included silent adults](../bug_report/2026-10-28-spotlight-cast-silent-actors.md):** a six-role presentation accepted eight gathered actors, leaving two without dialogue. PR #93 now requires every gathered adult to speak; 31-line six-to-ten-cast regression added, CI pending.

**2026-10-28 — [Simulation PR gate deleted](../bug_report/2026-10-28-simulation-pr-gate-deleted.md):** PR #93 removed the simulation workflow without a replacement. A user-approved 120-day seeded producer-bot gate has been added; workflow run pending.

**2026-10-28 — [Dialogue key contract accepted arbitrary strings and mutable scenes](../bug_report/2026-10-28-dialogue-event-key-contract-mutable-bank.md):** PR #93 adds typed keys, validated immutable indexed JSON and every-event worker/main parity tests; final CI pending.

**2026-10-28 — [Missing dialogue participant crashes the simulation](../bug_report/2026-10-28-dialogue-cleanup-undefined-partner-crash.md):** completed pair dialogue cleanup dereferenced an absent actor after the session key was cleared. PR #93 adds key and participant guards plus a deterministic missing-partner regression; final CI pending.

**2026-10-28 — [Spotlight edge slots can be unreachable](../bug_report/2026-10-28-spotlight-gathering-off-map-slots.md):** Corrected in PR #91 source by bounding stage candidates and rejecting any out-of-map fallback before the cooldown. Edge regression added; CI and browser verification pending.

**2026-10-29 — [Camp clearing retains snowy ground material](../bug_report/2026-10-29-camp-clearing-retains-snowy-ground-material.md):** grassland overrides and continuous shader fields disagree on the camp's surface. A derived render-only clearing mask now blends the ground to grassland; focused test and browser visual QA pending.

**2026-10-29 — [Founding settlers vanish at overview zoom](../bug_report/2026-10-29-founding-settlers-vanish-at-overview-zoom.md):** the 1.15× marker cutoff hid the original two people among larger wildlife art. Founders now remain full sprites at overview zoom and larger crowds use high-contrast markers; focused test and browser QA pending.

**2026-10-28 — [Population benchmark checkout blocked by an untracked temporary harness](../bug_report/2026-10-28-population-perf-checkout-blocked-by-temporary-harness.md):** PR #99's 250/750/1,800-resident comparisons completed their baseline but Git rejected the head checkout because the PR-only harness was left untracked under the baseline. Commit `d007fee8` adds path-limited untracked cleanup before checkout; new CI verification pending.

**2026-10-29 — [Auto-fill worker command redundantly clones the authoritative world](../bug_report/2026-10-29-auto-fill-worker-clones-authoritative-world.md):** owner reports the colony-wide button appears unresponsive at ~2,000 residents; source confirms an unnecessary entire-world clone on the worker-owned command path. In-place owned execution and isolated/owned parity regression committed; CI and live large-save latency verification pending.

**2026-10-29 — [Demolition performs unrelated colony-wide housing and staffing sweeps](../bug_report/2026-10-29-demolition-triggers-global-housing-staffing-sweep.md):** owner reports a freeze on every removal; static trace confirms unconditional unbounded housing reconciliation even for unused roads. Conditional, tick-bounded correction and three regression cases committed; CI and live large-colony replay pending.
**2026-10-29 — [Manual save refused during busy or recovering simulation worker](../bug_report/2026-10-29-save-rejected-during-busy-worker.md):** screenshot confirms a save-refusal toast on a large settlement. The save path previously admitted new ticks while waiting for worker idle and did not await queued commands. Quiescence and safe recovery refusal added with focused regressions; CI and large-colony verification pending.

**2026-10-29 — [Worker timeout replays unconfirmed command on recovery](../bug_report/2026-10-29-worker-timeout-replays-unconfirmed-command.md):** confirmed transport recovery defect: a timed-out command is replayed after the worker is restarted and may stall it again. Patch avoids replaying the unconfirmed operation, retains later commands and logs the operation. Browser verification and full CI pending; command runtime bottleneck remains under investigation.

**2026-11-02 — [Changelog guard flags slash-separated prose](../bug_report/2026-11-02-changelog-check-slash-prose-false-positive.md):** The changelog check interpreted `Skip/restore.` as a filename. PR #120 narrows file detection to known source/document extensions; CI verification pending.

**2026-11-02 — [Unused human meal-check export fails Knip](../bug_report/2026-11-02-unused-human-meal-check-export.md):** Removed uncalled `isMealCheckHour`, its unused import, and stale ownership/decision registry references; CI verification pending.


**2026-10-29 — [Worker-owned building upgrade deep-clones large colony](../bug_report/2026-10-29-worker-upgrade-deep-clones-large-colony.md):** owned upgrade path now skips the full-world clone; isolated parity regression added. Cause of all 30-second timeouts and live 2,000+ resident verification still pending.

**2026-10-29 — [Work-hours preview repeatedly searches the full population](../bug_report/2026-10-29-schedule-preview-repeated-roster-search.md):** eligible worker IDs indexed once and work/venue/policy previews avoid full-world cloning; browser INP verification pending.

**2026-11-01 — [Deferred worker tick leaves stale entity catalog](../bug_report/2026-11-01-deferred-worker-tick-leaves-stale-entity-catalog.md):** PR #118 now rebuilds and prunes after a tick arrives during a pending lightweight command, while retaining the no-tick fast path. Focused tests added; execution and CI pending.

**2026-11-01 — [Virtual Player food production lags population](../bug_report/2026-11-01-virtual-player-food-production-lags-population.md):** Both 29 October and 1 November 100-day producer-colony gates starved at day 90 with identical economics. A full trace found the planned yield was the nominal 22-food Farm rather than the attendance-limited ~11, and the serial build gate fell behind population growth. Resolved 6 November: capacity is planned at five mouths per site (four in a deficit), two food sites rise during a measured deficit, and the survival preset is switched before any worker move; the 90-day colony gate and the 100-day producers run both finish healthy.

**2026-11-02 — [Reinforced-soil filename case mismatch](../bug_report/2026-11-02-ground-soil-filename-case-mismatch.md):** Case-sensitive CI found a preloaded sprite URL with the wrong filename suffix. Loader and renderer now reference the normalized lowercase `.png` asset; CI and browser verification pending.

**2026-11-02 — [Colony bot world replacement keeps stale entity caches](../bug_report/2026-11-02-colony-bot-replacement-keeps-stale-entity-caches.md):** 1,800-resident benchmark lost all observed career credits despite 1,441 active attendance records. Headless command adapter reused the same world shell after `structuredClone` while weak caches still referenced superseded humans. Explicit cache hydration added after world adoption; CI pending.

**2026-11-02 — [Career credit delayed until the following noon](../bug_report/2026-11-02-career-credit-lags-midnight-attendance.md):** PR #118's 1,800-resident benchmark exposed a genuine timing defect: midnight settled 1,441 witnessed worker shifts but noon's separate economy pass did not credit them until 12 in-game hours later. Career credit now runs in the existing midnight fatigue settlement with indexed site/job validation; no extension to the two-day benchmark. CI verification pending.

**2026-11-02 — [PR #120 merge restored outdated registries](../bug_report/2026-11-02-pr120-merge-restored-outdated-registries.md):** A stale merge discarded the read-only Virtual Player decision and current workday ownership descriptions, producing four TS7053 build errors. Follow-up restores the exact main records and reapplies only the intended PR changes; fresh CI pending.

## At a glance

**2026-10-28 — [Spotlight camera zoom shortcut](../bug_report/2026-10-28-spotlight-initial-zoom-shortcut.md):** Fixed on PR #91 by checking camera zoom as well as target position; live validation pending.

**2026-10-28 — [Spotlight background music startup race](../bug_report/2026-10-28-spotlight-background-music-start-race.md):** Fixed with audio-session revision checks and decode-time cancellation; focused regression authored, live validation pending.

**2026-10-29 — [Spotlight strict semantic-overlap gate](../bug_report/2026-10-29-spotlight-semantic-overlap-ci-block.md):** PR #91 CI found duplicate caption start/end lookups and a similar-looking but distinct presentation snapshot pair. Consolidated cue boundary logic and recorded test-backed, fingerprint-pinned approval for discard versus consume; CI rerun pending.

**2026-10-29 — [Spotlight stale day-roll import blocks CI](../bug_report/2026-10-29-spotlight-stale-person-day-roll-import.md):** PR #91's former `humanSchedule` import no longer exports `personDayRoll`; 120-day bot CI aborted during module loading. Import now comes directly from `simRng`; fresh CI pending.

**2026-10-29 — [Spotlight keyboard shortcuts leak into gameplay](../bug_report/2026-10-29-spotlight-keyboard-leaks-to-gameplay.md):** PR #91's scene overlay did not claim the keyboard, so hotkeys remained active and Escape skipped the map instead. The existing shared hook now owns keyboard and Escape-to-Skip; source regression added, CI/browser validation pending.

**2026-10-28 — [Spotlight male chorus admitted women](../bug_report/2026-10-28-spotlight-chorus-accepted-female-adults.md):** Fixed by requiring six-to-ten male adults and adding mixed-population regression coverage.

**2026-10-29 — [Spotlight chorus CI fixtures violated male eligibility and cast ordering](../bug_report/2026-10-29-spotlight-chorus-fixture-gender-and-order.md):** Three failing test assertions after the male-only fix were caused by an incorrect ascending-ID expectation and unspecified random genders in real-tick fixtures. Fixed test contracts on PR #91; latest-head CI pending.

**2026-10-28 — [Spotlight presentation jumps from actual actor to saved target](../bug_report/2026-10-28-spotlight-presentation-origin-snap.md):** Fixed on PR #91 branch by using the heroine's actual stage position for visual poses and farewell, avoiding a possible 11-world-unit snap. Browser verification pending.

**2026-10-28 — [Spotlight intro repeats unchanged React caption updates](../bug_report/2026-10-28-spotlight-redundant-caption-update.md):** Fixed on PR #91 branch by normalizing null captions before change comparison. Browser/profiler verification pending.

**2026-10-28 — [Spotlight React captions bypass canonical JSON](../bug_report/2026-10-28-spotlight-caption-source-duplicated.md):** Fixed in PR #91 source by one validated JSON script and heroine-aware scene adapter; targeted tests authored, CI/browser verification pending.

**2026-10-28 — [Spotlight actor blocked by wall or water](../bug_report/2026-10-2…53490 tokens truncated…
| 2026-07-30 | **Close functional queue:** EC-1, EC-3, ED-1..ED-4 → **fixed**; **EC-4** Market gate in `tradeCaravans.establishTradeRoute` + Progress UI + hints/alerts; extract `playerHuman.ts` (`isPlayerHuman`/`playerHumanCount`) so juice/sim helpers stop importing `groupEvents`; `tsc --noEmit` green. EI multi-node cycles remain open. |
| 2026-07-30 | **Dual bug-hunt (sim + UI):** Batch **EJ** — fixed election ceremony realtime, build hotkeys, night UI/tutorials, save trade+pregnancy migrate, courtship scale, ecology wildlifeCounts before daily; README + OPEN_PROBLEMS sync. EJ-9..12 later closed (rate scale, leader UI, multi-day production, hotel overnight). |
| 2026-07-30 | **Tracker scrub:** EK-A..G headers **fixed**; EK-G7 lowercase `huntingspot.png` + rename; EB-6 → fixed (EC-1); EI-1..15 fixed/mitigated via playerHuman, entityFactory, rivalPeace, leaf imports (research/education/stats/buildingActions); open ≈ **0 functional + residual barrel hygiene**. Favorite citizen = separate WIP (not this tracker close-out). |
| 2026-08-16 | **Batch EP (2):** rivers read as rivers — whole-tile 3–5-wide water bands + no thin stream stroke (`6671281`); coastal & riverlands get river sources via preset-aware peak threshold (`2e5a076`). New maps only. Also this session (features, not bugs → CHANGELOG): 2.5D painted relief + painted dirt + visible building upgrades + storm-damage FX + 08:00 founding. |
| 2026-08-17 | **Fold .bug-hunter into tracker:** scan artifacts (hunter-findings.json + referee.json — BUG-1 election-gossip double-fire, BUG-2 3× index build; both REAL BUG) recorded under Batch EO as BUG-1 → EO-1, BUG-2 → EO-2; `.bug-hunter/` directory deleted. |
| 2026-08-17 | **Docs bug-audit (all *.md):** session logs 2026-08-03/06 checked — every fix already in tracker (rivers→EL-1; grass-select→EM-1; build hints→EM-2; eco metrics→EM-3; hospital→EM-4; hunt arrows→EM-5; immigrant notify→EM-6; visitor intent→EM-7; build-menu→EM-8); ROADMAP fix mentions map to tracked items (EM-8, EN-1). No un-tracked bugs found. Finished docs archived: game-feel plan (all phases done) → `docs/archive/`, marketing (v0.5.0) → `docs/archive/marketing/`, session logs → `docs/private/archive/`; links updated. |
| 2026-08-17 | **Feature removal (not a bug):** victory paths deleted for redesign (user: "not good thought") — `victory.ts` removed; WorldState `victories`/`victoryAchieved` dropped from types, save schema, simDelta, simPrep, gameTick scan, focus hints, contextual tutorial; game is now a pure sandbox (Challenges + village portrait remain). Version bumped 0.5.4.1 → 0.5.4.2 (save schema change). |
| 2026-08-17 | **Economy audit (no changes, no bump):** gold/wood/stone/food/"iron" balance reviewed → `docs/private/ECONOMY_AUDIT_2026-08-17.md`. Headlines: no iron resource exists (forge pays wood+stone+gold); gold uncapped + snowballs (+32/d measured at 50 pop); challenge reward +1000×4 erases mid-game tension; wood cap 500 too low for winter (~900 needed at 50 pop); food spoilage 3%/d + stores-full gating prevents banking food; farms don't scale with workers. |
| 2026-08-17 | **X-1 fixed:** `storyEvents → economy → gameEngine` import cycle broke the election-gossip mock (spy never fired). Fixed by importing `addCappedResource` from `resourceUtils` (leaf) instead of `economy`. Added with the signature-stories feature (commits e446d17, e6befbc). |
| 2026-08-17 | **Economy implementation (audit follow-up, no bump):** real iron resource — `iron` added to ResourceKey/Resources/storage caps; Mine gains Extract mode (stone | iron, per-mine toggle in the inspector via new `setMineMode` sim command); all 8 forge orders now cost iron (gold load cut ~455 → 125); Ironport trade route pays iron; iron badge in header + forge chips + challenge rewards. Smoke-verified: iron mode ~21/d, stone mode ~29/d, forge consumes iron. Version stays 0.5.4.2 (save backfill: `resources.iron`/`storageMax.iron` defaulted on load). |
| 2026-08-17 | **External review (Manus AI, 7.7/10):** verified every claim — version docs stale (README 0.5.4.1 vs 0.5.4.2; ARCHITECTURE said 0.4…0.5.1 compat), "5 valleys" copy, stray `.lnk`, 65 circular-dep warnings, 625 kB game chunk. **Fixed now:** placement commit feedback (float shows cost + build days; header badges pop on decrease), tutorial dedup (guide suppresses duplicate build-shelter hint), version/save-policy docs synced to 0.5.4.2 everywhere, valleys copy, .lnk removed. **Deferred (next milestone):** circular-dep ledger (65 warnings), chunk topology/lazy-loading (625 kB), module splits (lifeSimulation 4,002 / renderer 3,427 / dayCycle 1,952 / groupEvents 1,793 / frontierCombat 1,388), browser E2E for first 15 min, build-mode prop-fade readability. |
| 2026-08-18 | **Batch EQ (5) — v0.6.1 stability session (all fixed, reported during live play):** |
| 2026-08-18 | **EQ-1 fixed:** Title card ("New Frontier" / chapter moments) stuck permanently on screen — `onDone={() => setMomentCard(null)}` was a NEW function every render (App re-renders each tick: `world` is a fresh object), so `MomentTitleCard`'s effect cleaned up and re-ran its fade/dismiss timers every tick → never dismissed. Fixed: stable `dismissMomentCard` useCallback + chapter card derived purely in render (`pendingChapterCard` useMemo on `dismissedChapter` state — no per-tick effect, no refs-in-render). |
| 2026-08-18 | **EQ-2 fixed:** "Sunset is approaching" shown at 08:00 in the morning — the 08:00 founding (tick 24) broke `isFirstGameDay = world.tick < TICKS_PER_DAY` (compared against tick 0, so the whole morning of day 1 read as "first day, pre-sunset"). Fixed: first-game-day + warning window anchor at the founding tick (`TICKS_PER_DAY + TICKS_PER_HOUR * 8`), and the message only reads "Sunset is approaching" from 14:00 (`NIGHT_START - 4`) — mornings now show "Your pioneers need shelter" 🌙. |
| 2026-08-18 | **EQ-3 fixed:** `[GameLoop] Worker tick stalled — falling back to main-thread ticks` — flat `WORKER_STALL_TIMEOUT_MS = 2000` watchdog killed a busy-but-alive worker: high-pop ticks take 100–400 ms (and browser hiccups delay message delivery), so 2 s without a result falsely tripped the stall path. Fixed: latency-adaptive leash `max(2 s, 4× measured worker tick latency)` (latency smoothed 0.7/0.3 in the tick-result handler). |
| 2026-08-18 | **EQ-4 fixed:** `grassGrid.matchesLayout is not a function` crash (renderer, `collectGrassInViewport`) — `structuredClone` strips class methods; after the worker fallback the renderer used the cloned method-less `state.grassGrid` (worker path used the snapshot reader). The sim already rebuilds clone-stripped grids (`isReusableSpatialGrid` in `resolveSpatialGrid`); the renderer guard only checked truthiness. Fixed: `typeof grassGrid.matchesLayout === 'function'` guard (spatialGrid.ts). |
| 2026-08-18 | **EQ-5 fixed (reported via code review, EK-F1 follow-up):** pregnancy block ended in `continue` — pregnant settlers skipped work, social life, leisure, hospital and the single movement apply at the loop bottom; the EK-F1 duplicated-movement and the copied hospital block were band-aids around the hard exit. Fixed: pregnancy block is progress + birth only (falls through to the normal tick), a proper `pickHospitalWalkTarget` helper (hospitalCare.ts) + walk gate (free time, or >85% term even on shift), treatment condition accepts `entity.pregnant`; 4 regression tests (`tests/hospitalWalk.regression.test.ts`). |
| 2026-08-18 | **v0.6.1 perf + stability round (features, not bugs → CHANGELOG):** worker sim default-on (`VITE_USE_GAME_WORKER=0` to opt out); ambient-chat grid scan staggered 3× (chance tripled, identical dialogue rate); social-impulse scan radius 1.5→1.1×; relationships pair-bumps capped (`PAIR_BUDGET`); official sweep 1,200h 352→207 ms, 1,500h 715→384 ms; trees/grass stay entities (measured ~3% of tick; they already skip the mobile grid); `scripts/perf-all.ts` (consolidated benchmark), `scripts/prof-single-tier.ts`, `scripts/analyze-cpuprofile.mjs`; benchmark output excludes scenery counts. |
| 2026-08-18 | **Batch ER (12) — bug-hunter scan 2026-08-18 folded (11 fixed, 1 open):** |
| 2026-08-18 | **ER-1 (=BUG-1) fixed (Medium):** immigrants (tickImmigration) joined `allAlive`/`entityById` but not `ctx.newEntities` — with the stable-`byType` cache, new settlers were missing from sim layers/playerHumans/working-idle counts until an unrelated composition change rebuilt. Fixed in `gameTick.ts`: rebuild also when `deathsThisTick < 0` (untracked spawns grew the population). |
| 2026-08-18 | **ER-2 (=BUG-6) fixed (Medium):** same class for world-event spawns (visitors, rival settlers, wolves, deer, trees, grass in `groupEvents.ts`) — covered by the same `untrackedSpawns` cache-rebuild fix. |
| 2026-08-18 | **ER-3 (=BUG-12) fixed (Medium, feature-breaking):** `spawnHerdAtEdge` pushed migration deer into `state.entities` which `gameTick` replaces with `allAlive` after the daily layer — the herd never appeared, yet departure counted them as taken and shrank next year's herd. Fixed: `tickMigration(state, allAlive)` + push into `allAlive`. |
| 2026-08-18 | **ER-4 (=BUG-14) fixed (Medium):** `addReputation` only floored at 0, never capped at 100 (all other rep-gain sites cap) — over-100 rep inflated the population cap (+1 per 10 rep in `populationGrowth`). Fixed: `Math.min(100, ...)`. |
| 2026-08-18 | **ER-5 (=BUG-8) fixed (Medium):** `steerWithPath` cached paths by building/leg only, not entity origin — all settlers/visitors to one building reused the first entity's path (routing others through water/mountains). Fixed: cache keys now include `Math.round(x)_Math.round(y)` origin (humanTick `c_…` + hotelStay `h_…`). |
| 2026-08-18 | **ER-6 (=BUG-11) fixed (Low):** feuds stored on both sides → the daily decay loop drained energy 2×/day. Fixed: each feud processed from the lower-id side only (`if (p.id > otherId) continue`). |
| 2026-08-18 | **ER-7 (=BUG-10) fixed (Low):** `startFeud` applied the wronged party's `before` to both directions → reciprocal feud scores diverged (asymmetric election-vote bonds / energy drain). Fixed: each side grows from its own previous value. |
| 2026-08-18 | **ER-8 (=BUG-2) fixed (Low):** famine-hunt floating text labeled Fox/Wolf kills as "Rabbit" — now labels each prey type. |
| 2026-08-18 | **ER-9 (=BUG-3) fixed (Low):** `getCombatPreview` camp-defense breakdown showed the attacker's strength as the rival's defense base when `attackerStrength` was supplied (incoming-raid preview) — text now uses the rival's own raid strength. |
| 2026-08-18 | **ER-10 (=BUG-7) fixed (Low):** new-leader "food" promise target was a fixed 60 — a leader elected with ≥60 food kept it instantly (+3 rep, no effort). Fixed: `Math.max(60, currentFood + 3)` (improvement, like the buildings promise). |
| 2026-08-18 | **ER-11 (=BUG-4) fixed (Low, manual-review):** `downloadSaveFile` revoked the blob URL synchronously after `anchor.click()` — can cancel the download in Firefox/older Chromium. Fixed: revoke deferred via `setTimeout(0)`. |
| 2026-08-18 | **ER-12 (=BUG-5) fixed (product decision: reserve at departure, NO refund):** caravan export goods are now deducted at departure (the caravan loads them) — no double-spend window, no empty-hand walk, the merchant waits at home if goods are missing. At the partner only imports/storage are checked (exports already paid). If the carrier dies en route the goods are lost by design (route restarts, next departure pays again). |
| 2026-08-18 | **Housekeeping:** `.bug-hunter/` deleted after folding (standing rule). Gates: tsc + lint 0 + vitest + build green before commit. |

## Batch ES — renderer.ts split bugs (2026-08-18) **in progress**

**Files:** `renderer.ts` · `renderer/*`  \r
**Legend:** `fixed` | `open` | `info` · Sev 🔴 High · 🟠 Med · 🟡 Low

| # | Sev | Bug | Status | Fix |
|---|-----|-----|--------|-----|
| ES-1 | 🟡 | Night atmosphere and building glow are drawn twice per frame: `renderGame` called `drawNightAtmosphere`/`drawNightBuildingGlow`/`drawDayAtmosphere`, then called `drawGameOverlay` which called the same functions again. This over-darkened night scenes and double-applied glow. | **fixed** | Removed the duplicate atmosphere block from `renderGame`; `drawGameOverlay` in `src/game/renderer/overlay.ts` now owns the full overlay pass. |
| ES-2 | 🟡 | `drawEcoConnections` only checked horizontal screen bounds when culling marriage/relationship lines, so vertically off-screen pairs were still submitted for drawing. | **fixed** | Added vertical culling using the same bounding-span check (`midY ± halfSpan`) in `src/game/renderer/markers.ts`. |

## Batch ET — 2026-10-06 audit campaign + 2026-10-08 session (register-only, 2026-10-08)

**Files:** none — the owner asked for the register only. **Evidence:** `docs/private/audits/2026-10-06/` (gitignored); consolidated in `BUG-OVERVIEW-2026-10-08.md` §6, full account in `STATUS-2026-10-08.md`.
**Legend:** `fixed` | `open` · Sev 🔴 High · 🟠 Med · 🟡 Low

### Still open (25 listed here, plus the small IX/UX set noted at the end)

| ID | Sev | Bug | Needs |
|---|---|---|---|
| F-RND-21 | 🔴 | Entity, animal and projectile positions are never interpolated between simulation ticks — at 1× everything jumps once per second | Renderer: blend the previous tick's position by the tick fraction the loop already computes |
| F-RND-17 | 🔴 | Season is not legible on the ground on the shipping render path | Owner design call (restore, keep, or a palette tint) |
| F-RND-1 | 🔴 | The per-frame ground-bake budget could overrun a frame | **Code closed** (decor/allocation budget + the zoom-following re-bake); a browser look remains |
| F-RND-5 | 🔴 | Hovering a building rebaked the entire entity layer | **fixed** — the ring and the hover tints both draw per-frame in `drawGameOverlay`, never in the tick-keyed entity layer |
| F-SIM-15 | 🟠 | The 360-day gate asserts invariants only, so a stalled economy passes | Non-vacuity assertions from the counters the harness already gathers |
| F-SIM-10 | 🟠 | The post-daily entity dedupe is `O(new × alive)` via `Array.includes` on the busiest tick | A `Set` instead of the array scan |
| F-RND-8 | 🟠 | A CSS filter runs over the full-screen DPR-scaled canvas every frame | Move the effect into the canvas or gate it |
| F-RND-12 | 🟠 | The ground was baked at 1 canvas px per world px | Addressed by the zoom-following re-bake; needs the same browser look |
| F-RND-18 | 🟠 | Status is 8 px colour emoji inside a 5 px badge (a smear; tofu where no emoji font) | Shape/outline or a sprite |
| F-RND-20 | 🟠 | Speech bubbles avoid other bubbles but not other settlers' name plates | Reserve the plates in the bubble layout |
| F-RND-26 | 🟠 | 40.2 MiB of assets shipped for art drawn at 5–120 px | Compression/downscale pass |
| F-RND-27 | 🟠 | The asset register and licence notice are stale and cite files that do not exist | Provenance pass |
| F-RND-28 | 🟠 | Mountain peak sprites do not exist and the path that used them is gone | Art, or delete the dead path |
| T-2 / A-4 | 🟠 | `tests/fullYear.integration.test.ts` zeroes spoilage and fills food to 100,000, so the year-long gate cannot see a stalled economy | Non-vacuity assertions (the file is at least *run* now, by the tooling change) |
| ET-1 | 🟠 | Of the 15 event kinds that reach the player only as a toast/card/float, **only "building placed" is now logged**; 3 changes leave no trace at all (a weather turn, idle skill decay, a tamed animal going feral when its owner dies) | One `logEvent` line each beside its existing channel — owner call |
| ET-2 | 🟠 | `electionBuildupNotifiedYear` is the last leadership scalar unvetted at the load boundary (its three siblings were closed this session) | The same null-tolerant rule as its siblings |
| F-SIM-18 | 🟡 | Two heavy realtime scans run unconditionally | Partly closed (empty-list early-outs); the scans remain |
| F-SIM-17 | 🟡 | Notification lifetime is wall-clock state written into the save | A decision on what the lifetime means |
| F-RND-7 | 🟡 | Canvas surfaces and DPR have two owners | Consolidate on one owner |
| F-RND-10 | 🟡 | The per-tick SoA bucket rebuild allocates a shim and two map entries per entity | Reuse a preallocated bucket |
| F-RND-14 | 🟡 | The mini-map is not DPR-scaled and runs its own rAF loop | **fixed** — DPR-scaled via the shared ratio and driven by the main render loop (`drawMiniMapFrame`), no private rAF |
| F-RND-24 | 🟡 | Motion timing is inconsistent — per-frame particle steps and two clocks | One clock |
| F-SAV-22 | 🟡 | One browser slot shared by manual save, autosave and the unmount save | Product decision — sharper now that the Chronicle is 20,000 entries; big maps already save to a file by owner ruling |
| ET-3 | 🟡 | The commute snap: the constant says 200 px but a 327.5 px commute was measured snapping | A measurement pass, then a decision |
| ET-4 | 🟡 | `scripts/` is deliberately outside `lint`, so the harness and probes are unchecked | A tsconfig for `scripts/` plus the cleanup it surfaces |

*(The ~25 small `F-IX`/`F-UX` copy-and-layout findings — notification deep-link, unaffordable catalogue tiles, ghost cost/rotation hints, keyboard ghost, four-step job assignment, count-not-list, toast self-dismiss, the "Simulation diagnostics" label, title-screen copy, overlay Escape ownership, role-less intro/setup screens, no responsive rules below 720 px — are open, specified and small; they are listed individually in `BUG-OVERVIEW-2026-10-08.md` §6 and are not expanded here to keep this register scannable.)*

### Closed by the two waves (with the guard that pins each)

| ID | Sev | Bug | Guard / evidence |
|---|---|---|---|
| F-SAV-14 | 🟠 | A worker-mode save recorded the **main thread's** random streams instead of the ticked colony's, so a reload did not continue the same deterministic sequence | `tests/saveLoad.workerRngSnapshot.test.ts` — red before, green after; snapshot now travels with the exported world |
| F-RND-11 | 🟠 | The placed building and its ghost sampled relief at different footprint points; its only verifier grepped for a call shape and stayed green over the defect | `footprintGroundRise` (one owner) + D23 in `tests/visualsAudit.renderWiring.test.ts` |
| HOVER-1 | 🟠 | Hover left the entity-layer key, so the highlight stopped repainting — never while paused | Ring drawn per frame in the overlay pass; suite green, browser look pending |
| RIVER-1 | 🟠 | `reachesSea` returned true at the first at-or-below-sea cell — normally an interior lake — so rivers could end in closed basins (0 of 4 at Huge, 1 of 4 on Highland) | Walk must reach a below-sea **border** cell; drained == drawn in all 30 preset × size configurations |
| Feuds | 🟠 | A feud was announced at peak 30 but its settle line required 60, unreachable for the drift feud — 77 announcements, every one fading silently | `tests/relationships.friendCapAndFeudEnd.test.ts` — 45 starts → 45 settlements (was 45 → 0) |
| Prison 24h | 🟠 | The pre-dawn home snap lacked `!onJobShift`, teleporting the rostered night guard off his post every hour, so those hours counted unguarded and earned escape rolls | `tests/prisonFestivalWorkContinuity.test.ts`; a whole-day run now records `uncoveredPrisonHours === []` |
| Festival work | 🟠 | A festival suspended **everyone's** work and sent them to the hall, including officials, doctors and on-shift guards | Same file + `tests/festival.behavior.test.ts`; gathering now applies only to off-shift settlers, tavern override verified |
| SAV-6 residual | 🟠 | Three persisted arrays (`foodHistory`, `dismissedActiveEventIds`, `dismissedNotificationIds`) had no load rule, so a string in one threw inside a tick | `tests/saveLoad.elementShape.test.ts` + `tests/persistenceBatch.dismissedLists.test.ts` |
| CYCLE-1 | 🟠 | The remediation **introduced** a runtime import cycle (9 modules), and nothing gated it | `npm test -- cycles --strict` (0 runtime cycles); commute rule moved to the leaf `commuteReach.ts` |
| Map sizes / terrain | 🔴 | Sizes raised to the spec (2560×1920 / 4096×3072 / 6144×4608); but every size was a window into **one identical height field** | `tests/terrain.mapVariety.test.ts` (fails with the per-size seed offset zeroed) |
| Research / forge / wildlife pacing | 🟠 | Research ran ~4× slower than its own constant; the forge's constant understated its two-day cadence; wildlife did not pace with the map | `tests/mapScale.pacing.test.ts` |
| Compact-save round trip | 🟠 | The loader re-derived the world size from lossy `ceil(px / PATH_CELL)` tiles, so Large/Huge gained a column on reload | `tests/saveWorldMap.compact.test.ts` 3/3; the payload's own pixel dimensions now win |
| Remarriage bar | 🟠 | (Guard, not a fix) the divorce stamp the one-year bar reads must survive a save and a load | `tests/saveLoad.pastPartnerBar.test.ts` — fails if the round trip ever stops carrying it |
| Hotel lodging | 🟠 | Feature: a settler whose walk home outlasts the hours before sleep lodges at a hotel instead; beds shared with paying guests | `tests/hotelSettlerLodging.night.test.ts` |
| Ground re-bake | 🟠 | Feature/perf: chunks re-bake in place when the zoom crosses a step, at most one per frame | `tests/groundChunk.rebake.test.ts` (the cap was proved by raising it and watching the case fail) |
| Chronicle | 🟡 | Cap raised 6000 → 20,000 (~140 B/entry; ~3.3 MiB against a ~5 MiB slot) and building placement now logged | `tests/buildingPlacement.chronicle.test.ts` |
| Gate composition | 🟡 | The default gate ran neither a typecheck nor the cycle scan — how a committed type error and a runtime cycle both went unnoticed | `standard` = check, cyclesStrict, dup, types, lint, unit; `full` adds the year-long integration test |
| Tooling/infra | 🟡 | Nine exported functions from a remediation batch were never registered; two comments cited a module that exists in no git ref; the mini-map regression had no test | Ownership rows added; comments repointed; `tests/minimap.viewportSizing.test.ts` |

### Batch ET update — measured closures (2026-10-08)

Closed since the list above was written, each by measurement rather than assumption:

- **`F-SIM-10` was already fixed** by an earlier commit: the `Set` form had replaced `Array.includes`. Measured, the `Set` wins 3.2-4.6× only on a mass-spawn day tick and costs ~0.22 ms at the typical N=4 (crossover ~N=150-200), so no hybrid was added.
- **`F-SIM-18` is refuted, not fixed**: the "two heavy per-tick scans" are `releasePrisoners` at **0.155 ms (0.62 % of the tick)** and `reconcileOrphanedMarriages` at **0.229 ms (0.92 %)**, both linear and shrinking in share as the colony grows (whole tick 24.96 ms at 300 settlers, 144.0 ms at 1200). Neither was made event-driven, because no guard is provably identical. **The real cost is `tickHumans` at ~60 % of a normal tick** — a new finding (`ET-5`) that deserves its own pass.
- **`ET-2` fixed**: `electionBuildupNotifiedYear` now has the same null-tolerant load rule as its siblings; `tests/saveBoundary.electionBuildupYear.test.ts` is red-before / green-after (an `Infinity` payload was accepted, now refused by name).
- **`ET-1`'s duplicate half is fixed**: the affair line that appeared three times in one day now appears once — 6/6 in the new guard file, with the two affair guards disabled producing the expected red.
- **Module-load crash repaired**: `renderSoAEntities.ts` had a temporal-dead-zone error (`buckets` initialised by a call that spreads `slotLists`, declared after it) which broke every import of the renderer chain. `slotLists` now precedes the call; an import check passes.

**Owner ruling on the day boundary (`ET-5` / the residency freeze):** daily work is not to pile up at `tick % 72 === 0` — it is to be spread across the day's ticks, with the per-day outcome identical and determinism preserved. The residency pass (52-63 s in one tick at 982 settlers, 68-310 ms normally) is being restructured that way, measured by worst single tick rather than average.

### Batch ET update — dead code and tooling (2026-10-08)

`knip` was run and its findings belong in this register too. ET-6, ET-7, ET-8 and ET-10 are now cleared (measured); ET-9 remains open for an owner decision:

| Item | Sev | Finding | Needs |
|---|---|---|---|
| ET-6 | ✅ | `src/components/FamiliesTreePanel.tsx` was imported by nothing — the shipping tree is `FamilyTreeWindow.tsx` | Deleted 2026-10-08 — file removed, its two test reads dropped, ownership row trimmed, stale probe comment repointed |
| ET-7 | ✅ | `src/game/roadmapContent.ts` is imported by nothing | Deleted 2026-10-08 — file removed, ownership row dropped |
| ET-8 | ✅ | Six dead exports: `relativeDischarge` (hydrology), `biomeAt` / `isTileWalkable` / `terrainReader` / `tileGridSnapshot` (terrainGrid), `blockedRow` (test fixture) | Deleted 2026-10-08 — all six were unread (none test-only), so none kept; `biomeIndexAt` removed with `biomeAt` |
| ET-9 | ✅ | `scripts/archive/**` holds stale one-off scripts whose imports point at modules that no longer exist (24 unresolved imports) | Deleted 2026-10-08 — the directory, its `tsconfig.scripts.json` exclude and the lint ignore-pattern are gone |
| ET-10 | ✅ | `knip` reports `jscpd`, `oxlint`, `oxlint-tsgolint` as unused devDependencies and `tauri` as an unlisted binary | Declared in `knip.ts` (`ignoreDependencies` for the three CLIs, `ignoreBinaries` for `tauri`); `npm run audit` knip step clear |

- **2026-10-17 — resolved — live verification pending:** Prison watch gaps — week-stable nearby crews, commute timing that accounts for the movement cadence, weekend/off-screen duty, and post-movement sampling; the restored save has 0 uncovered hours on days 2–3; see `2026-10-17-prison-watch-commute-gaps.md`.

**End of register section.**

- **2026-10-20 → live verification pending:** `2026-10-20-command-preview-and-worker-recovery-freezes.md` — costly optimistic commands, command starvation and fallback ticks during recovery; bounded previews, draining command queues and deferred recovery work repair the reproduced regressions.
- **2026-10-20 → open:** `2026-10-20-preexisting-performance-validation-blockers.md` — supplied saves duplicate residence memberships after reload; yearly-spawn and worker-boundary fixture failures reproduce on the unchanged base. Recorded separately from the performance improvements.

- **2026-10-20 follow-up:** leader-house capacity protection and full-family convergence no longer move current manor residents into ordinary homes; leader move-ins reconcile old occupant lists. The supplied day-267 save now roundtrips with zero residence invariant errors. The unrelated day-boundary fixed-point assertion also reproduces on the base and remains open.

- **2026-10-22 → resolved:** `2026-10-22-full-year-residence-mirror.md` — obsolete rival camp founding and expansion created village-map enemy houses that received player residents. Founding is now strategic-only, legacy camps retire on the next daily pulse, and the full 360-day integration test passes.


## Version 0.6.5.2 — bugfix traceability (reconciled 2026-10-28)

This is a **release-specific traceability index** of corrections recorded in the `0.6.5.2` changelog; it is **not a second count of unique historical bugs**. Existing original bug reports and earlier entries remain authoritative. The changelog's `Fixed` designation means a fix was recorded, **not** that current-head CI, browser gameplay or long-running colony validation has been rerun for this reconciliation. Do not turn historical failures into claims about current `main` without reproducing them. Pure alias/export cleanup (changelog L25) is excluded because it is maintenance rather than a demonstrated user-facing defect.

Coverage: **116 bug-bearing `Fixed` changelog entries** and **11 additional defect-bearing `Changed`/CI entries**. Some rows combine several closely related symptoms, and some already have reports elsewhere in this summary. Index IDs identify *changelog lines*, not newly allocated bug identifiers. The version-wide acceptance rule "merged = accepted" does not itself prove a passing latest test run.

### Food, human needs and health (13 fixes)

| Changelog reference | Bug / corrected behavior | Registration status |
| --- | --- | --- |
| [CL-652-028](../../CHANGELOG.md#L28) | Food-producer planning counts all settlers including children; the Virtual Player prioritizes eligible staffed Farm upgrades under measured deficits, protects after-cost reserves, and avoids auto-taming when food flow or valley ecology is unhealthy. | Fix recorded; current CI / 360-day gate pending |
| [CL-652-029](../../CHANGELOG.md#L29) | Workforce assignment repairs a worker's job assignment when the workplace roster already contains them but the pointer was unset. Added targeted regression tests and seven-day food and verified farm staffing diagnostics. | Fix recorded; current CI / 360-day gate pending |
| [CL-652-032](../../CHANGELOG.md#L32) | Berry foraging, fed-pet bonuses and grief comfort now change authoritative stamina instead of transient human energy; berry eligibility uses nutrition. | Fix recorded; latest full-colony checks not established |
| [CL-652-033](../../CHANGELOG.md#L33) | Restoring human form after a Moon Howler night rebases the needs clock. Time spent transformed no longer counts as missed human meals, rest or stamina. | Fix recorded; latest full-colony checks not established |
| [CL-652-035](../../CHANGELOG.md#L35) | The Virtual Player now attempts real workforce staffing of completed idle food producers before proposing additional Farms in a measured food shortage. It refuses to multiply unstaffed Farms when nobody can transfer; targeted regressions cover the action and refusal. | Fix recorded; latest full-colony checks not established |
| [CL-652-043](../../CHANGELOG.md#L43) | Physiological stamina now retains leisure, sick-day, graduation, birth recovery, hunting and disaster effects instead of losing legacy energy writes on the next human tick; hospital medicine spends through the one food ledger. | Fix reported in changelog; no new independent test run |
| [CL-652-073](../../CHANGELOG.md#L73) | Save inspection and simulation tooling compile again after restoring a missing building type import and removing an unused assertion helper. | Fix reported in changelog; no new independent test run |
| [CL-652-087](../../CHANGELOG.md#L87) | Worker render sidecars and reconstructed human views retain detached nutrition, rest and stamina values instead of silently omitting new physiology from worker-facing inspectors. | Fix reported in changelog; no new independent test run |
| [CL-652-211](../../CHANGELOG.md#L211) | Housing changes now use one residence writer, keeping assignment counts, household traits and resident rosters consistent across marriage, divorce, births, deaths, demolition, leadership and Moon Howler transitions. | Fix reported in changelog; no new independent test run |
| [CL-652-225](../../CHANGELOG.md#L225) | Opening a save keeps each settler's own birth date instead of restamping it from a whole-year age, so a citizen's birthday no longer moves every time the colony is loaded. | Fix reported in changelog; no new independent test run |
| [CL-652-257](../../CHANGELOG.md#L257) | A cursed Moon Howler in the leader's household no longer unseats the family from the Leader's House every full moon; the nightly relocation and move-in chronicle pair is gone. | Fix reported in changelog; no new independent test run |
| [CL-652-280](../../CHANGELOG.md#L280) | Removed an unused staffing import left behind by the virtual-player auto-fill repair, restoring compilation. | Fix reported in changelog; no new independent test run |
| [CL-652-366](../../CHANGELOG.md#L366) | unconfirmed commands survive simulation-worker restart and replay against the last confirmed state; obsolete command chains cannot submit duplicate actions after recovery. See [2026-10-20 command recovery report](2026-10-20-command-preview-and-worker-recovery-freezes.md). | Fix recorded; see existing historical report |

### Housing, families and education (31 fixes)

| Changelog reference | Bug / corrected behavior | Registration status |
| --- | --- | --- |
| [CL-652-124](../../CHANGELOG.md#L124) | Manor entitlement includes the leader, partner and dependent minors; unhoused adult descendants remain independent across housing reconciliation, worker transport and saved games. | Fix reported in changelog; no new independent test run |
| [CL-652-144](../../CHANGELOG.md#L144) | Adoption now reports success only after household relocation succeeds; failed placements leave custody and surnames unchanged. | Fix reported in changelog; no new independent test run |
| [CL-652-162](../../CHANGELOG.md#L162) | A new leader's household takes the manor as one unit, so the outgoing household leaves together and a minor child is never left behind while their parents are moved out. | Fix reported in changelog; no new independent test run |
| [CL-652-164](../../CHANGELOG.md#L164) | A child whose parents are both serving a sentence is now placed with a guardian instead of being left unplaced, and custody returns to the parent once the sentence ends. | Fix reported in changelog; no new independent test run |
| [CL-652-174](../../CHANGELOG.md#L174) | The Leader's House again seats the leader's own dependent children when they share a house with a grown child's family, while that grown child's partner and children keep their own home. | Fix reported in changelog; no new independent test run |
| [CL-652-185](../../CHANGELOG.md#L185) | An overcrowded home only rehouses a settler into a home the household can actually occupy, and unhouses the surplus instead of staying over its beds when the only free homes are a manor or unfinished site. | Fix reported in changelog; no new independent test run |
| [CL-652-191](../../CHANGELOG.md#L191) | A married adult child of the leader who already holds a home keeps their partner and dependent children with them, instead of the manor taking the children from their parents. | Fix reported in changelog; no new independent test run |
| [CL-652-195](../../CHANGELOG.md#L195) | A household is no longer moved to a nearer home when the household total improves but one member's own daily trip lengthens, and a colony makes at most eight moves a day. | Fix reported in changelog; no new independent test run |
| [CL-652-199](../../CHANGELOG.md#L199) | A settler born on January 1 keeps that birthday when a save is opened, instead of having the date rebuilt from a whole-year age because the day and month are both zero. | Fix reported in changelog; no new independent test run |
| [CL-652-201](../../CHANGELOG.md#L201) | The Leader's House keeps its fixed beds in a save written while it still carried an upgrade level, rather than reporting two extra beds for every stored level. | Fix reported in changelog; no new independent test run |
| [CL-652-205](../../CHANGELOG.md#L205) | Housing capacity now counts every resident, including settlers the pass may not move, and the Leader's House protects its household only while a manor stands, so a house can no longer be filled past its beds. | Fix reported in changelog; no new independent test run |
| [CL-652-209](../../CHANGELOG.md#L209) | Two settlers who pair up are no longer left without a bed when no home has room for both of them, and a child with no bed left stays with the parent who still has one. | Fix reported in changelog; no new independent test run |
| [CL-652-213](../../CHANGELOG.md#L213) | Growing families first reclaim space from unrelated residents, then seek a larger home together. During shortages children stay with their guardian, a family warning remains visible, and the household reunites when space opens. | Fix reported in changelog; no new independent test run |
| [CL-652-215](../../CHANGELOG.md#L215) | Orphans consider grandparents on both sides, including grandfathers, and siblings receive a shared guardian and home whenever possible. Historical family records retain custody links after parents leave the living population. | Fix reported in changelog; no new independent test run |
| [CL-652-217](../../CHANGELOG.md#L217) | The Leader's House admits the leader's married children and their spouses, but an adult child settled in a home of their own is no longer moved out of it into the manor. Grandchild eligibility and succession protection are unchanged. | Fix reported in changelog; no new independent test run |
| [CL-652-219](../../CHANGELOG.md#L219) | An orphan's guardian is never taken from the Leader's House, so placing a child can no longer move the leader's family out of the manor. | Fix reported in changelog; no new independent test run |
| [CL-652-229](../../CHANGELOG.md#L229) | A settler who graduates releases the school seat they held as a pupil, so neither the school roster nor a housing move treats an adult as a daily walker to their old school. | Fix reported in changelog; no new independent test run |
| [CL-652-231](../../CHANGELOG.md#L231) | A household no longer trades its home for one that shortens the parents' commute while leaving a child more than two hours from school; a move now checks every pupil's school reach first. | Fix reported in changelog; no new independent test run |
| [CL-652-241](../../CHANGELOG.md#L241) | The Leader's House can no longer be upgraded: its beds stay at 12, as the original design has it, and the building inspector no longer offers the button. A level an older save already carries still counts. | Fix reported in changelog; no new independent test run |
| [CL-652-276](../../CHANGELOG.md#L276) | Education now awards all three tiers at 120, 135 and 150 credited school days; Tier 1 was previously unreachable. | Fix reported in changelog; no new independent test run |
| [CL-652-277](../../CHANGELOG.md#L277) | School runs 09:00–15:00 on weekdays, with a three-hour classroom attendance threshold independent of work shifts. Enrollment stays with each child and transfers to a substantially | Fix reported in changelog; no new independent test run |
| [CL-652-278](../../CHANGELOG.md#L278) | closer school on a daily review; school commutes start at the real home standing point. Changed the count days needed for graduation | Fix reported in changelog; no new independent test run |
| [CL-652-279](../../CHANGELOG.md#L279) | Children leave for weekday school up to two hours before class, based on distance from home. Pupils walk into the classroom at commute pace; travel overrides home and leisure routines, and attendance counts only during class. | Fix reported in changelog; no new independent test run |
| [CL-652-297](../../CHANGELOG.md#L297) | affair encounters pass the entity index when recording secret tryst locations; caught-cheating divorces prioritize the wronged spouse for ordinary housing while preserving a sitting leader's manor; home standing slots use the canonical building-centre coordinates. | Fix reported in changelog; no new independent test run |
| [CL-652-299](../../CHANGELOG.md#L299) | Corrected a case-sensitive entity-factory import for Linux builds. School routing and attendance use building-centre coordinates; added geometry regression tests. | Fix reported in changelog; no new independent test run |
| [CL-652-300](../../CHANGELOG.md#L300) | Corrected housing constants and adult thresholds. Married adult grandchildren leave the manor; orphan custody searches include living parents excluded from housing, and cursed settlers retain their beds. | Fix reported in changelog; no new independent test run |
| [CL-652-302](../../CHANGELOG.md#L302) | adopted adult children qualify for move-out when living with an adoptive parent; separated parents can no longer claim the same child in competing housing units; married adult leader descendants leave the manor household rather than repeatedly moving between homes. | Fix reported in changelog; no new independent test run |
| [CL-652-355](../../CHANGELOG.md#L355) | Leader's House residents are recorded when leadership becomes vacant and retain their beds through the succession period, including housing sweeps and saving and loading. The chosen successor takes over the manor only after the election, at which point the prior household is relocated. | Fix reported in changelog; no new independent test run |
| [CL-652-357](../../CHANGELOG.md#L357) | the citizen inspector no longer infers hunting or work from proximity to a building. Juveniles show no work shift or military gear; the simulation clears stale juvenile hunting targets and excludes children from hunting-post movement. | Fix reported in changelog; no new independent test run |
| [CL-652-362](../../CHANGELOG.md#L362) | generic family convergence leaves manor residents to the leader-house owner; leader move-ins immediately clear old residence occupant lists, preventing duplicate households after reload. See 2026-10-20 housing follow-up (recorded earlier in this summary). | Fix recorded; see existing historical report |
| [CL-652-364](../../CHANGELOG.md#L364) | a leader household already living in the manor is protected before ordinary family-capacity checks, preventing repeated moves into normal housing and back, including a manor with identifier zero. See 2026-10-20 housing follow-up (recorded earlier in this summary). | Fix recorded; see existing historical report |

### Warfare, rival settlements and imprisonment (29 fixes)

| Changelog reference | Bug / corrected behavior | Registration status |
| --- | --- | --- |
| [CL-652-020](../../CHANGELOG.md#L20) | Removed redundant audio, calendar, combat and food-ration aliases; corrected module owner matching and decision-write scopes. | Fix reported in changelog; no new independent test run |
| [CL-652-037](../../CHANGELOG.md#L37) | Preserved elected-leader office during surviving Moon Howler priest rites; added equivalent meal accounting for focused and background settlers, canonical rolling food-flow diagnostics, and a full-year gate that rejects any intermediate producer-colony food-exhaustion checkpoint. | Fix recorded; latest full-colony checks not established |
| [CL-652-045](../../CHANGELOG.md#L45) | Releasing or escaping prisoners who also guard their Prison retains the staff roster and job link. Long-run colony tests now share the live Virtual Player action path so health checks use sustained food production. | Fix reported in changelog; no new independent test run |
| [CL-652-085](../../CHANGELOG.md#L85) | Failed worker ticks now roll back nested human and Moon-form needs exactly. Foreign captives retain their legacy exhaustion death while player settlers require prolonged starvation; attendance reasons use nutrition instead of combat energy. | Fix reported in changelog; no new independent test run |
| [CL-652-099](../../CHANGELOG.md#L99) | Raid surrender decisions and final announcements retain midpoint casualties after population cleanup and reload. Recovery retains cumulative repair and food goals and its full seven-day protection window. | Fix reported in changelog; no new independent test run |
| [CL-652-100](../../CHANGELOG.md#L100) | Captive deaths close custody history without creating village graves; confirmed executions retain their distinct outcome. | Fix reported in changelog; no new independent test run |
| [CL-652-105](../../CHANGELOG.md#L105) | Raid reports retain a fallen starting leader after population cleanup, and removing a prison resolves enemy captives as living escapees instead of leaving inaccessible custody. | Fix reported in changelog; no new independent test run |
| [CL-652-110](../../CHANGELOG.md#L110) | Warfare outcomes, graves, custody, diplomatic memory and leadership awards survive saves and worker rollback; repeated trivial victories no longer duplicate election merit or mercy rewards. | Fix reported in changelog; no new independent test run |
| [CL-652-112](../../CHANGELOG.md#L112) | World-map settlements now appear from day 10 at 30-day intervals, up to six friends and rivals combined. No rival buildings or settlers enter the village map; existing saved settlements and diplomacy are preserved. See [2026-10-22 rival camp report](2026-10-22-full-year-residence-mirror.md). | Fix recorded; see existing historical report |
| [CL-652-116](../../CHANGELOG.md#L116) | Settlers disappear while inside completed workplaces, homes, schools, hospitals, prisons and indoor venues, including selected occupants and hotel guests; travel, construction and outdoor work remain visible. | Fix reported in changelog; no new independent test run |
| [CL-652-136](../../CHANGELOG.md#L136) | Imprisoned blacksmiths keep reserved jobs but no longer contribute to operational production bonuses; regression coverage added. | Fix reported in changelog; no new independent test run |
| [CL-652-140](../../CHANGELOG.md#L140) | Release of a surviving parent restores temporary child custody even when the other biological parent died during imprisonment. | Fix reported in changelog; no new independent test run |
| [CL-652-146](../../CHANGELOG.md#L146) | Adoption capacity now counts jailed residents' reserved beds without making them eligible to move; regression coverage prevents overcrowding. | Fix reported in changelog; no new independent test run |
| [CL-652-148](../../CHANGELOG.md#L148) | Manual staffing now counts imprisoned workers' reserved posts, preventing overstaffing after release; added a regression test. | Fix reported in changelog; no new independent test run |
| [CL-652-158](../../CHANGELOG.md#L158) | Capacity rebalancing counts imprisoned settlers' reserved beds before selecting movable resident groups, preventing overcrowded houses from retaining too many free residents. | Fix reported in changelog; no new independent test run |
| [CL-652-166](../../CHANGELOG.md#L166) | The simulation check no longer reports a jailed settler's reserved job post as a missing worker while the workplace roster omits them. | Fix reported in changelog; no new independent test run |
| [CL-652-168](../../CHANGELOG.md#L168) | A jail sentence no longer costs a member of the leader's household their manor bed: the house they are away from is theirs until release, exactly as for any other home. | Fix reported in changelog; no new independent test run |
| [CL-652-170](../../CHANGELOG.md#L170) | An adult child no longer trades the family home for a house whose beds a jailed settler still reserves, so the custody move cannot fill a home past the beds a prison sentence already holds. | Fix reported in changelog; no new independent test run |
| [CL-652-172](../../CHANGELOG.md#L172) | Relieving an overcrowded home no longer rehouses a jailed settler, so a prisoner keeps the bed reserved for their return while the family they share the home with carries the move. | Fix reported in changelog; no new independent test run |
| [CL-652-187](../../CHANGELOG.md#L187) | A jailed settler leaves the construction crew they were on, so a building site no longer counts a prisoner as a builder, while their home and job post stay reserved. | Fix reported in changelog; no new independent test run |
| [CL-652-189](../../CHANGELOG.md#L189) | A jailed settler is no longer moved to another workplace or credited with worked hours and output while serving their sentence, so a reserved post stays theirs and pays nothing. | Fix reported in changelog; no new independent test run |
| [CL-652-247](../../CHANGELOG.md#L247) | A colony loaded from a save with no identity counters no longer re-issues the number of a settler the family tree still remembers, or of a camp structure a rival settlement still names. An id so high that no next number exists is refused rather than loaded. | Fix reported in changelog; no new independent test run |
| [CL-652-255](../../CHANGELOG.md#L255) | Legacy rival camp buildings left over from an older save — a house, farm or well that no rival settlement still listed — are removed when that save loads, and the daily rival pulse now retires any of them it finds. They no longer linger on the map as a camp you cannot interact with. See [2026-10-22 rival camp report](2026-10-22-full-year-residence-mirror.md). | Fix recorded; see existing historical report |
| [CL-652-261](../../CHANGELOG.md#L261) | Raid victory decisions now reach the simulation worker, restoring mercy, tribute and raze choices after a defeated settlement surrenders. | Fix reported in changelog; no new independent test run |
| [CL-652-281](../../CHANGELOG.md#L281) | Rival founding and growth no longer create enemy houses, farms or resident settlers inside the village. Legacy camp objects retire on the next rival update; strategic population, diplomacy and raids remain. Village camp markers and hit tests now cover visitors only. See [2026-10-22 rival camp report](2026-10-22-full-year-residence-mirror.md). | Fix recorded; see existing historical report |
| [CL-652-282](../../CHANGELOG.md#L282) | Camp structures left on the map by older saves are swept on the next rival update, even when no rival record still lists them; no enemy building stands in the village and whoever lived or worked there is released. See [2026-10-22 rival camp report](2026-10-22-full-year-residence-mirror.md). | Fix recorded; see existing historical report |
| [CL-652-288](../../CHANGELOG.md#L288) | Departing migration deer clear hunter targets and active tick indexes. Moon Howler curses exclude all foreign factions, including trade caravans. Priests return to the church's southern entrance. | Fix reported in changelog; no new independent test run |
| [CL-652-296](../../CHANGELOG.md#L296) | newborns now receive their actual colony-day birth date at creation and are immediately registered in their residence's occupants list; rival houses no longer inflate player open beds, villas appear in housing counts, and trade caravan humans count as transient visitors. | Fix reported in changelog; no new independent test run |
| [CL-652-315](../../CHANGELOG.md#L315) | launching a counter-raid no longer prematurely cancels an enemy incoming attack; the danger remains until the battle outcome is resolved. Active peace treaties prevent new war declarations. | Fix reported in changelog; no new independent test run |

### Terrain, roads and construction (30 fixes)

| Changelog reference | Bug / corrected behavior | Registration status |
| --- | --- | --- |
| [CL-652-022](../../CHANGELOG.md#L22) | Production buildings retain the biome bonus from their original site after construction removes the underlying forest. | Fix reported in changelog; no new independent test run |
| [CL-652-026](../../CHANGELOG.md#L26) | Roads snapped to building entrances now align the whole straight drag to the safe road row, including drags starting at the entrance. | Fix reported in changelog; no new independent test run |
| [CL-652-053](../../CHANGELOG.md#L53) | Looping construction previews now account for earlier placed footprints and real material costs; roads snapped to building entrances no longer overlap foundations. | Fix reported in changelog; no new independent test run |
| [CL-652-057](../../CHANGELOG.md#L57) | Repeated wall-to-gate construction previews no longer alter lifetime resource-gathering statistics before placement. | Fix reported in changelog; no new independent test run |
| [CL-652-059](../../CHANGELOG.md#L59) | Virtual player postpones road construction during food shortages and budgets multi-leg road projects across the full stroke instead of reusing the starting funds for each leg. | Fix reported in changelog; no new independent test run |
| [CL-652-063](../../CHANGELOG.md#L63) | Construction previews now show affordable pieces, net material costs, current stores and shortages. Blocked wall recoveries cannot teleport through obstacles. | Fix reported in changelog; no new independent test run |
| [CL-652-065](../../CHANGELOG.md#L65) | Commute eligibility no longer grants a whole-route speed bonus from a short road crossing; road drags can snap to the front approach of suitable buildings. | Fix reported in changelog; no new independent test run |
| [CL-652-067](../../CHANGELOG.md#L67) | Minor pointer drift no longer creates perpendicular road, wall or gate segments or extra construction costs; genuine freehand bends remain connected. | Fix reported in changelog; no new independent test run |
| [CL-652-069](../../CHANGELOG.md#L69) | Walkers consider faster road routes on short trips and for savings below five percent; bounded searches and route caching remain in use. | Fix reported in changelog; no new independent test run |
| [CL-652-075](../../CHANGELOG.md#L75) | Junctions use actual infrastructure footprints, preserving legacy positions and excluding disconnected nearby or distant strips. | Fix reported in changelog; no new independent test run |
| [CL-652-077](../../CHANGELOG.md#L77) | Roads accept passable rocky ground while rejecting water and reserved obstacles. Only bridges open blocked terrain; navigation refreshes when infrastructure dimensions or road or bridge type changes. Sprite provenance is registered. | Fix reported in changelog; no new independent test run |
| [CL-652-081](../../CHANGELOG.md#L81) | CC0 pavement aligns across joints using a stable texture phase and scale. Masonry repeats upright along either wall axis, gates stay upright, and merged demolition uses the authoritative batch cleanup owner. | Fix reported in changelog; no new independent test run |
| [CL-652-118](../../CHANGELOG.md#L118) | Long road routes preserve corners while coalescing straight waypoints; fast commuters clamp their steps before applying the road multiplier to prevent waypoint oscillation. | Fix reported in changelog; no new independent test run |
| [CL-652-122](../../CHANGELOG.md#L122) | Empty road and demolition previews no longer crash render frames; rejected road detours reuse negative cache results. Snapshot build-grid validation now shares perpendicular strip crossing rules with authoritative placement. | Fix reported in changelog; no new independent test run |
| [CL-652-129](../../CHANGELOG.md#L129) | Oversized blended households split by each minor's actual custodian, and bounded movement pathfinding stays directed even when a distant road discounts commute costs. | Fix reported in changelog; no new independent test run |
| [CL-652-134](../../CHANGELOG.md#L134) | The targeted 90-day housing gate uses the game's residence selectors and distinguishes independent homeless adults from custodians of dependent minors, while checking entire households and capacity. | Fix reported in changelog; no new independent test run |
| [CL-652-138](../../CHANGELOG.md#L138) | The 90-day colony gate now checks every home's occupancy against its bed limit and forbids homelessness while beds remain free, rather than requiring zero homelessness after population outgrows fixed starter housing. | Fix reported in changelog; no new independent test run |
| [CL-652-227](../../CHANGELOG.md#L227) | A search for the cheapest walk now scales its estimate by the cheaper road step, so a paved detour that is longer on the map but quicker to walk is priced as the better route instead of the plainer ground line. | Fix reported in changelog; no new independent test run |
| [CL-652-245](../../CHANGELOG.md#L245) | Settlers no longer walk on open water at the spawn: the founding camp is placed on buildable ground instead of the map centre, a camp clearing no longer fills sea with walkable land, and the opening view starts at the camp. | Fix reported in changelog; no new independent test run |
| [CL-652-262](../../CHANGELOG.md#L262) | Residents reserve a free hotel bed before walking there. Reservations count toward capacity, survive saving, and release when the stay ends, preventing overbooking by residents still en route. | Fix reported in changelog; no new independent test run |
| [CL-652-284](../../CHANGELOG.md#L284) | Company-following movement regression clones one isolated terrain-free world across all eight comparisons, avoiding repeated world generation and load-sensitive timeouts without changing its assertions. | Fix reported in changelog; no new independent test run |
| [CL-652-285](../../CHANGELOG.md#L285) | Ground Reinforcement catalogue artwork and its asset registration now match the shipped filename casing, restoring the preview on case-sensitive hosts. | Fix reported in changelog; no new independent test run |
| [CL-652-286](../../CHANGELOG.md#L286) | Regression fixtures now create adults with consistent calendar ages, provide decoration-free terrain for pathfinding, and assert that a wronged parent keeps the family home with their child after a caught-affair divorce. | Fix reported in changelog; no new independent test run |
| [CL-652-287](../../CHANGELOG.md#L287) | camera zoom-out now reaches the overview and LOD presets (minimum 0.2); rabbits and deer replenish in bounded 16-animal batches instead of large single-tick bursts; a reverting sitting Moon Howler leader regains their Leader House entitlement immediately even at generic capacity. | Fix reported in changelog; no new independent test run |
| [CL-652-289](../../CHANGELOG.md#L289) | Ground chunks refresh after terrain edits. Construction cells inspect every subcell; starting clearings rebake terrain grids, and untouched boulder collisions survive rebakes. | Fix reported in changelog; no new independent test run |
| [CL-652-290](../../CHANGELOG.md#L290) | continuous terrain relief no longer jumps at 50% elevation; river incision depth scales with channel width rather than saturating, and river-distance classification samples the dedicated water-resolution lattice. | Fix reported in changelog; no new independent test run |
| [CL-652-291](../../CHANGELOG.md#L291) | wildlife viewport culling respects foot-anchored sprite bounds; build-zone blocker and snap markers follow 2.5D terrain rise; spousal connection markers remain visible while married couples are expecting. | Fix reported in changelog; no new independent test run |
| [CL-652-293](../../CHANGELOG.md#L293) | step validation and straight-line obstruction now seed elevation from the origin tile, preventing first-boundary cliff traversal; A* waypoint smoothing checks diagonal side cells so wall corners cannot be cut. Added regression tests for steep first steps and corner obstructions. | Fix reported in changelog; no new independent test run |
| [CL-652-294](../../CHANGELOG.md#L294) | Strip-built wall corners retain all four orientations. Demolition refreshes storage and housing capacities, and construction effects use the building centre. | Fix reported in changelog; no new independent test run |
| [CL-652-370](../../CHANGELOG.md#L370) | colony-wide staffing, demolition, construction and other expensive commands wait for the worker result instead of replaying the same simulation on the UI thread; bounded single-worker and venue-hour previews remain immediate. See [2026-10-20 command recovery report](2026-10-20-command-preview-and-worker-recovery-freezes.md). | Fix recorded; see existing historical report |

### Simulation, workers and tooling (11 fixes)

| Changelog reference | Bug / corrected behavior | Registration status |
| --- | --- | --- |
| [CL-652-071](../../CHANGELOG.md#L71) | The annual integration check counts only newly added chronicle entries instead of rescanning the entire history on every tick; simulation coverage and timeout remain unchanged. | Fix reported in changelog; no new independent test run |
| [CL-652-114](../../CHANGELOG.md#L114) | Indoor workers can leave for secret meetings without being pinned at work; the browser smoke now requires an observed living patient inside a completed hospital. | Fix reported in changelog; no new independent test run |
| [CL-652-197](../../CHANGELOG.md#L197) | A save carrying an identity at the very top of the range is refused, and an accepted save always floors its identity counters to values the next save still accepts, so one spawn can no longer make a colony unsavable. | Fix reported in changelog; no new independent test run |
| [CL-652-249](../../CHANGELOG.md#L249) | The identity numbers a save may carry now leave two numbers of headroom below the ceiling, so the allocator a saved id floors to can always hand out one more usable number; an allocator saved that high is refused. | Fix reported in changelog; no new independent test run |
| [CL-652-267](../../CHANGELOG.md#L267) | Auto-play no longer repeatedly issues the persistent Auto-fill command for an empty producer; normal workforce assignment retains ownership. | Fix reported in changelog; no new independent test run |
| [CL-652-269](../../CHANGELOG.md#L269) | Short dialogue bubbles remain readable for at least four simulation ticks after the new clock pacing. | Fix reported in changelog; no new independent test run |
| [CL-652-295](../../CHANGELOG.md#L295) | manually unassigning a workplace employee switches the workplace to manual staffing, preventing instant auto-refill. Bulk Fill Workers now emits one consolidated notification and floating label rather than a notification for each worker. | Fix reported in changelog; no new independent test run |
| [CL-652-301](../../CHANGELOG.md#L301) | Entity-layer camera anchoring preserves the full cache margin in every pan direction, avoiding unnecessary rebakes on small movements. | Fix reported in changelog; no new independent test run |
| [CL-652-356](../../CHANGELOG.md#L356) | hotel lodging notices and Chronicle entries report occupied beds across all completed player hotels instead of one hotel's eight-bed capacity. Occupancy announcements no longer disappear when no visitors are waiting to check in. | Fix reported in changelog; no new independent test run |
| [CL-652-360](../../CHANGELOG.md#L360) | the colony-wide Auto-fill command switches every player workplace from Manual to Auto-fill before staffing, remains available from Manual workplaces, and reports when no additional idle adults were assigned. | Fix reported in changelog; no new independent test run |
| [CL-652-368](../../CHANGELOG.md#L368) | queued commands stop new tick submissions so the worker queue can drain; worker recovery holds simulation ticks and defers commands instead of running expensive recovery work on the UI thread. See [2026-10-20 command recovery report](2026-10-20-command-preview-and-worker-recovery-freezes.md). | Fix recorded; see existing historical report |

### Other gameplay and UI defects (2 fixes)

| Changelog reference | Bug / corrected behavior | Registration status |
| --- | --- | --- |
| [CL-652-203](../../CHANGELOG.md#L203) | The auto-play ladder staffs an empty Quarry by moving a hand from an over-crewed producer instead of only naming the shortage, so a colony short of stone recovers on its own. | Fix reported in changelog; no new independent test run |
| [CL-652-235](../../CHANGELOG.md#L235) | The auto-play status line names an unmanned producer before any other shortage, so an empty Quarry reads as a building waiting for a hand instead of its neighbour's low shelf. | Fix reported in changelog; no new independent test run |

### Other corrected defect behavior recorded as Changed or CI (11 references)

| Changelog reference | Bug / corrected behavior | Registration status |
| --- | --- | --- |
| [CL-652-012](../../CHANGELOG.md#L12) | Bound pull-request colony calibration to short and medium scenarios; full-year runs now stop at the first exhausted-food checkpoint instead of continuing after failure. | Fix reported in changelog; no new independent test run |
| [CL-652-047](../../CHANGELOG.md#L47) | Overnight workers schedule daytime sleep after their shift; saved recovery intent lasts until genuine residential sleep restores rest. Status reads no longer mutate break state. | Fix reported in changelog; no new independent test run |
| [CL-652-093](../../CHANGELOG.md#L93) | Recovery sleep can be pursued at home off-shift when critically sleep-deprived; a bounded persisted sleep plan prevents tick-to-tick priority jitter. Prisoners can rest at night in their actual cell. | Fix reported in changelog; no new independent test run |
| [CL-652-107](../../CHANGELOG.md#L107) | Incoming defenses and outgoing battles advance hourly over six game hours; saved milestones prevent repeated casualties, and truce or razing cleanup releases deployed soldiers. | Fix reported in changelog; no new independent test run |
| [CL-652-181](../../CHANGELOG.md#L181) | Housing decisions now run as one ordered process — repairs, guardianship, seating and capacity before the optional adult-child and commute moves — so a household a mandatory step settled is no longer moved again by a later pass, and the whole household moves or none of it does. | Fix reported in changelog; no new independent test run |
| [CL-652-183](../../CHANGELOG.md#L183) | Every household relocation now passes one whole-household check before anyone moves: overcrowding rehousing, sibling guardianship and couple formation no longer move residents one at a time, so a refused destination leaves the family where it was. | Fix reported in changelog; no new independent test run |
| [CL-652-207](../../CHANGELOG.md#L207) | A couple no longer shares a house with another, unrelated couple: with no home of its own free it moves in with its own family, and single settlers keep to singles' houses. | Fix reported in changelog; no new independent test run |
| [CL-652-332](../../CHANGELOG.md#L332) | promise selection compares proportional gaps to its targets rather than mixing raw food, construction and reputation units; public-health and trust pledges can now compete meaningfully with food and defense. Completed promise windows no longer reappear through legacy flags. | Fix reported in changelog; no new independent test run |
| [CL-652-336](../../CHANGELOG.md#L336) | Campaign promises retain their original leader and 180-day deadline across later elections. Fulfilled pledges award +12 merit each; broken ones cost 16, with total bonus capped from -60 to +60. Legacy promises retain fallback evaluation. | Fix reported in changelog; no new independent test run |
| [CL-652-343](../../CHANGELOG.md#L343) | working at the Town Hall no longer grants 60 election merit simply for holding an assignment; existing profession experience remains part of the normal skill score. | Fix reported in changelog; no new independent test run |
| [CL-652-352](../../CHANGELOG.md#L352) | childhood age now follows calendar days only; school attendance and nurturing villagers no longer accelerate physical aging, preventing abrupt age changes when staffing or school attendance changes. | Fix reported in changelog; no new independent test run |

### Architecture and existing bug-report cross-references

- **Human needs, food-exhaustion and roster-pointer mismatch (PR #62):** [human-needs architecture](../HUMAN_NEEDS_ARCHITECTURE.md) §9 records a historical 30-day stockout (food produced 1,569 versus 2,757 consumed) and an older 360-day run with an occupant/job-pointer mismatch at day 240. Changelog lines [28](../../CHANGELOG.md#L28) and [29](../../CHANGELOG.md#L29) describe the follow-up fixes. These are **historical failed runs**, not proof that the latest run fails or passes; fresh 7/30/360-day and Node CI results are still required by that document.
- **Roads, walls and gate previews (PR #59 / follow-ups):** [roads/walls/navigation architecture](../ROADS_WALLS_NAVIGATION_ARCHITECTURE.md) covers real surface-based speed, collision, preview accounting, and regression scope. Passing all real-save and large-colony visual/performance scenarios is **not established** by that document. See the release index above for corrected behaviors.
- **Already registered and not counted again as independent reports:** [20 October worker recovery](2026-10-20-command-preview-and-worker-recovery-freezes.md), [22 October rival founding and legacy camp cleanup](2026-10-22-full-year-residence-mirror.md), and the prior 20 October leader-house housing follow-up in this register.

### Worker-host audit findings requiring current-state reconciliation

The [20 October GameLoop / GameWorkerHost audit](2026-10-20-gameloop-worker-host-audit.md) contains these **historical observations** which were not linked in the earlier summary. Their current status is **not reverified** here; some may overlap later worker-recovery fixes. Do not label them newly open or fully fixed without checking code and tests.

- **HOST-AUDIT-1 — Confirmed: degraded export status cleared after failure:** `GameLoop.exportAuthoritativeWorld()` sets `exportDegraded=true` on failed worker export but falls through to `exportDegraded=false` immediately before returning shadow state. **Fix required:** preserve degraded status and test failures/timeouts.
- **HOST-AUDIT-2 — High: full-world upload lacks a tick barrier / acknowledgement:** `GameWorkerHost.queueFullWorldUpload()` waits for idle but doesn't prevent fresh tick submissions while waiting and resolves when `postMessage` succeeds rather than when worker applies the import. **Fix required:** explicit upload fence and acknowledged `syncWorld`/`importSave` transaction; test tick queueing.
- **HOST-AUDIT-3 — High: worker fallback checkpoint semantics:** in-flight simulation ticks may be lost on worker failure. Treat latest *acknowledged* world as checkpoint; log outstanding tick count, never claim pending ticks committed. Examine command ordering after fallback.
- **HOST-AUDIT-4 — High: worker movement visual rubber-band:** request-side tickAccumulator previously drove interpolation with response-side positions. Mitigated by forcing interpolation fraction 1 for worker in commit de0c2d5; proper response-based presentation clock remains needed.
- **HOST-AUDIT-5 — Medium: render buffer invalidity:** invalid render buffer only logs and returns null render; investigate repeated buffer failures and recovery, including reclaiming pooled buffers.
- **HOST-AUDIT-6 — Medium: snapshot dirty key:** some fields tracked by counts; audit explicit invalidations for same-count state mutation and add tests.
- **HOST-AUDIT-7 — Medium: misleading tick latency:** latest request timestamp is matched to whichever result arrives, not its matching request; use per-request send timestamps or sequence ids.

**Reconciliation verification:** documentation only; no source-code validation or CI run performed as part of compiling this index. Existing open/pending bug statuses elsewhere in this file were not overwritten.

## 2026-10-28 — PR #75 river-surface review fixes

Two code-review findings in [PR #75](https://github.com/Rengerams/wilderfolk/pull/75), the render-only follow-up to merged PR #73. **Both fixed on the PR branch and review threads resolved; PR is not yet merged.** These are review findings, not new independent `BUG_REPORTS/` report files, so the historical report counts above are unchanged.

- **P2 — River glints distorted at banks:** Interpolation of `riverPhase` included zero-phase cells outside the assigned flow field, pulling long accumulated river distances toward zero near the shore and compressing highlights. **Fix:** `sampleRiverPhase` divides the smoothstep-interpolated phase by the corresponding interpolated assignment mask, skipping pixels with insufficient flow coverage. Added a synthetic bank-edge regression with a 1,200-pixel phase. [Review finding](https://github.com/Rengerams/wilderfolk/pull/75#discussion_r4397683404) · [render owner](../../src/game/renderer/whittakerTerrain.ts) · [regression](../../tests/terrain.riverMaterials.test.ts).
- **P1 — Missing function ownership:** The newly introduced `buildRiverSurfaceFields` had no entry in the authoritative function register. **Fix:** registered `buildRiverSurfaceFields` and the newly introduced `sampleRiverPhase` under the renderer ground-bake owner in [OWNERSHIP_OVERVIEW.md](../../OWNERSHIP_OVERVIEW.md). [Review finding](https://github.com/Rengerams/wilderfolk/pull/75#discussion_r4397683408).

**Merge / verification:** The PR branch includes current `main` and has no merge conflict (commit `8b8d6381`). At that commit, [seeded colony calibration](https://github.com/Rengerams/wilderfolk/actions/runs/40648292406) passed for 7, 30 and 90 days, and the [housing-performance comparison](https://github.com/Rengerams/wilderfolk/actions/runs/40648292377) passed. The [full Node.js CI run](https://github.com/Rengerams/wilderfolk/actions/runs/40648292294) was still running when this entry was written; real-game screenshots and Huge-map FPS measurements remain unverified. The [terrain acceptance document](../TERRAIN_ARCHITECTURE.md) lists the visual and performance gates. Do not equate review resolution with final acceptance.

## 2026-10-28 — Design incompatibility resolved

- **Legacy Goals in an open-ended simulator:** [report](../bug_report/2026-10-28-legacy-goals-conflict-with-open-ended-simulator.md). Removed the finite achievement projection and UI while preserving Chronicle history and existing saves. **Resolved in source; runtime checks not run.**

## 2026-10-28 — Personality phase A review findings

- **Personality TypeScript gate failure — resolved:** The initial PR #85 evaluator and two intentionally invalid DNA fixtures failed TS7053/TS2352; the type fixes compile clean on `codebot-tasks`. [Report](../bug_report/2026-10-28-personality-phase-a-typescript-compile.md).
- **Unsafe non-string DNA coercion — resolved:** A malformed array item could be coerced during catalog lookup; the string guard and its throwing-`toString` regression pass. [Report](../bug_report/2026-10-28-personality-unsafe-dna-coercion.md).

- **Stale personality trait-context test — resolved:** The phase-A three-trait regression checked an obsolete diplomacy effect; the fixture now checks a reachable social-reconciliation drawback and passes. [Report](../bug_report/2026-10-28-personality-trait-context-test-stale.md).
- **Trait order causes floating-point drift — resolved:** Canonical-order accumulation keeps the six input permutations bit-identical, with the permutation regression passing. [Report](../bug_report/2026-10-28-personality-trait-order-floating-point-drift.md).

## 2026-10-28 — Personality phase B trait integration findings

Nine defects found around the phase-B integration. All are now fixed: the promises were corrected, Hardy's endurance reaches a player settler through the catalog the physiology owner already reads, the danger traits are priced by one bounded factor instead of a leftover legacy multiplier, and six review findings in the crew multiplier, the save fill, the stamina drain and the saved-DNA validator were closed with regression tests.

- **Nurturing maturation boost was dead code — resolved:** The trait's "children mature faster" rule lived in `getSchoolAgeMultiplier`, which no caller reached. The retired helper and its constant are gone, since aging is calendar-only by an earlier shipped decision, the description now names the mercy vote the trait really drives, and the research tip no longer promises faster maturation. [Report](../bug_report/2026-10-28-nurturing-maturation-boost-has-no-caller.md).
- **Energy descriptions described a foreign-captive-only path — resolved:** Hardy's endurance is now applied to a player settler's own work drain through the catalog's physiology/labor factor, and the Hardy, Greenthumb and Fierce copy names the effects the game performs. Captive legacy energy is untouched. [Report](../bug_report/2026-10-28-trait-descriptions-describe-foreign-captive-only-energy.md).
- **Brave and Timid's danger strength changed without a decision — resolved:** the migration replaced ×1.25, ×1.2 and ×1.35 with values inside the new-effect band and every test still passed. Under the approved PR B cutover the three sites are ordinary bounded catalog effects, reach and closing speed stay separate contexts, and the change is recorded as a balance change rather than a restored legacy number. [Report](../bug_report/2026-10-28-danger-trait-magnitudes-shrunk-on-integration.md).
- **A stale occupant id halved a crew's DNA factor — resolved:** the crew average divided by every occupant id while summing only the residents it could resolve, so one missing settler cut production DNA to ×0.5. An unresolved slot now counts as neutral. [Report](../bug_report/2026-10-28-crew-trait-factor-diluted-by-stale-occupant.md).
- **Moon-form settlers were skipped by the DNA fill — resolved:** the load-time fill only accepted `Human`, so a cursed settler saved while transformed gained no DNA and stayed blank after reverting. It now covers the transformed body too. [Report](../bug_report/2026-10-28-moon-form-settlers-skip-dna-backfill.md).
- **Endurance DNA also priced ordinary walking — resolved:** the `labor` factor was applied to every negative stamina rate, so Hardy slowed and Graceful sped up travel tiredness. It now applies to the work shift only. [Report](../bug_report/2026-10-28-labor-drain-factor-leaks-into-walking.md).
- **Builder DNA was bypassed on jobless build sites — resolved:** the crew multiplier returned 1 whenever the site had no production job, so a Resourceful builder raising a house, wall, well or silo earned no construction factor. Construction now resolves its own trade — the site's when it has one, otherwise Builder — and a real construction day in a house-site regression prices the full catalog factor. [Report](../bug_report/2026-10-28-builder-dna-bypassed-on-jobless-build-sites.md).
- **A stale crew slot could reach a dead settler — resolved:** when the supplied index lacked an id the crew multiplier scanned the whole population and could price the settler's dead body; the work-shift skill credit shared the same fallback. Both now treat the supplied index as authoritative, and a non-living occupant counts as neutral. [Report](../bug_report/2026-10-28-stale-crew-slot-reached-dead-settler.md).
- **Saved DNA kept mutually exclusive pairs — resolved:** the load validator accepted Brave with Timid and Gregarious with Timid, which the allocation and inheritance paths never produce. It now reuses the canonical conflict check, keeping the first trait the save wrote. [Report](../bug_report/2026-10-28-legacy-dna-validated-conflicting-pairs.md).

## 2026-10-28 — Illustrated New Frontier strategic map

- **Strategic rival markers move when a new rival spawns:** [report](../bug_report/2026-10-28-strategic-map-rival-markers-shift-on-founding.md). The old renderer rescales all markers from the current rival bounding box. **Resolved in source:** world-size-based projection keeps positions stable, with directional/bounded regression tests. **Verification pending:** CI/build not run in this connector-only environment; this is not counted as a verified runtime fix.

**2026-10-29 — [Moon Howler CI nightfall fixture drift](../bug_report/2026-10-29-moon-howler-ci-nightfall-fixture-drift.md):** PR #99 CI failed five regressions because older fixtures used ordinary 23:00 nightfall instead of the 22:00 Moon Howler event. Fixtures updated; verification pending.

**2026-10-29 — [Career credits reject explicit player markers](../bug_report/2026-10-29-career-work-player-marker-rejected.md):** the work-attendance and career-credit gates rejected some player-owned settlers despite the canonical player-membership rule. Both gates now share the owner predicate; regression added and CI pending.

## 2026-10-28 — Career PR D implementation findings

- **Mixed-profession shifts can earn career credit for the current trade — investigating:** Initial PR-D tracked an attended workplace but not the actual trade; switching jobs while staying at one workplace could credit the wrong career. Job provenance now accompanies the existing fatigue snapshot, and a focused regression rejects the ambiguous day. **CI verification pending.** [Report](../bug_report/2026-10-28-career-credit-misattributed-on-same-site-job-change.md).
- **Career old-save RNG test reports legitimate Moon Howler restore as extra randomness — investigating:** Original PR-D test compared pre-load and post-load RNG owners, mistakenly rejecting a normal Moon Howler stream. Test now compares equivalent loaded saves with/without career fields. **New CI verification pending.** [Report](../bug_report/2026-10-28-career-old-save-rng-test-false-positive.md).
- **Moon Howler transformation drops a real worked day before career credit — investigating:** At 23:00 the person becomes a werewolf and disappears from midnight's Human-only attendance resolver; by noon the original job seat may also have been filled. The existing midnight pass now includes active Moon Howlers with human-form snapshots, while the existing per-worker noon loop credits the verified previous shift, not the current job. **CI pending.** [Report](../bug_report/2026-10-28-moon-howler-full-moon-shift-loses-career-credit.md).

## 2026-10-29 — Captive needs and custody

- **Foreign prisoners died from idle exhaustion — fixed in source, verification pending:** the retired captive energy-loss path no longer runs in prison; regression now asserts survival at zero energy while real deaths still close custody exactly once. [Report](../bug_report/2026-10-29-captive-false-exhaustion.md).
- **Repeated 08:00 ration calls charged the same foreign captive multiple times — fixed in source, verification pending:** the meal owner now writes a per-captive saved calendar-day stamp only after a successful debit. Unit and save/reload regressions cover the single-ration guarantee. [Report](../bug_report/2026-10-29-captive-duplicate-daily-rations.md).


**2026-10-29 — [Decision registry test pins an outdated decision key list](../bug_report/2026-10-29-decision-registry-key-pin-drift.md):** the registry's own contract test was red on `main` — it omitted three registered read-only owners (`workerMotionPresentation`, `chronicleProseNames`, `dailyPersonRoll`) and demanded writes from two of them. The pinned list and the read-only/render rules now follow the existing rows; the file's seven tests pass.

## 2026-10-29 — Election ceremony tick cost

- **The ceremony attendee check swept the whole village per settler — resolved:** on the owner's 2027-human valley the `gathering` phase spent 1217 ms on attendee checks and 1619 ms on gather targets inside every tick, which left the simulation worker unable to answer a save export ("Save not written — simulation worker did not confirm the current world"). Both projections now stop once the answer is settled, with an identical attendee set and identical slot positions; the owner's save failure itself was not reproduced in the sandbox preview. [Report](../bug_report/2026-10-29-election-ceremony-attendee-sweep-stalls-worker.md).
**2026-10-29 — [Dialogue repeats and context routes mismatch](../bug_report/2026-10-29-dialogue-repeated-and-context-misrouted.md):** fixed ambient tree IDs suppressed authored alternatives, an unguarded pregnancy scene sat in ordinary home chatter, and repeat selection ignored recent choices. Status: investigating (branch implementation; CI pending).

**2026-10-29 — [Dev server served the router cookie dependency as raw CommonJS](../bug_report/2026-10-29-dev-server-serves-router-cookie-as-commonjs.md):** the router's development chunk imported `parse`/`serialize` from cookie's CommonJS file, which has no ES named exports, so the page failed to boot with a module syntax error. Cookie is now prebundled with the router; cold-cache load verified. Status: resolved.
**2026-10-29 — [Pathfinder counters never left their tick bucket](../bug_report/2026-10-29-pathfinder-counters-never-flushed.md):** `flushPathfinderTickToSession` had no caller outside tests, so the A* counters read zero however long a colony ran. The tick now resets and flushes them once per tick like the spatial counters, a profiler session switches them on, and the panel prints the A* shape (calls per tick, nodes per search, node-cap and early-reject shares, waypoint hit rate).

## 2026-11-02 — Housing refill proposes a visited home

- **A household evicted by the capacity phase was left homeless while beds existed — resolved:** after the capacity phase unhoused one member, the refill re-picked the same home the run had already recorded as visited; `relocateHousehold` refused it and no alternative was attempted. The placement now retries past a refused destination (next-best, up to three) before splitting, so the family is housed in the same run and the second run is a no-op; the generated case is the regression. [Report](../bug_report/2026-11-02-housing-refill-proposes-visited-home.md).

## 2026-11-02 — Housing settlement depends on input order

- **The same colony settled differently when its settlers were supplied in another order — resolved:** units of equal need and size kept the caller's array order as their processing order, so competing households claimed homes in arrival order. A stable lowest-member-id tie-break now orders the pass; 18–30 differing settlers per seed became 0 on 12 seeds, pinned by a generated invariant. [Report](../bug_report/2026-11-02-housing-settlement-input-order.md).



## 2026-11-02 — Housing review findings (open)

- **An adult-child move drags independent adult descendants back home — resolved:** the adult-child phase builds the departing household with every living child, so an adult grandchild who already lives elsewhere is moved back in with the parent. Fixed in `fd63ad00`. [Report](../bug_report/2026-11-02-adult-child-move-drags-independent-descendants.md).
- **Housing traits and beds disagree about a cursed Moon Howler — resolved:** the trait map and the beds now share `isResidenceOccupantEntity`, so a cursed Moon Howler counts in couple/singles scoring exactly as in the beds. [Report](../bug_report/2026-11-02-housing-traits-ignore-cursed-moon-howlers.md).
- **`coreCannotFit` is named the opposite of what it computes — resolved:** the guard is true when the guardian has a bed (short circuit) and false only when a guardian exists without a bed and a home fits the core, so its name and the stable-shortage rule disagree. Fixed in `4339c94b`. [Report](../bug_report/2026-11-02-housing-core-cannot-fit-name.md).
- **Housing protection predicate counts what it is asked — resolved:** the predicate only reads the ledger and returns a verdict; `protectedUnits` is counted once where the move is withheld. [Report](../bug_report/2026-11-02-housing-protection-predicate-counts.md).
- **The adult-child phase's vacancy list only shrinks — resolved:** the phase builds the set of empty homes once and only removes the chosen one, so a home vacated during the same phase is never offered to later candidates. Fixed in `fd63ad00`. [Report](../bug_report/2026-11-02-housing-adult-child-vacancy-list-stale.md).
- **Housing trait `pairs` counts each couple twice — resolved:** one couple now reads one pair, and removal stays symmetric. [Report](../bug_report/2026-11-02-housing-pairs-double-count.md).
- **Housing pickers trust caller-filtered residence lists — resolved:** both pickers apply the one eligibility rule, so an unfinished site or non-home cannot be returned. [Report](../bug_report/2026-11-02-housing-pickers-trust-caller-lists.md).

## 2026-11-02 — Second housing audit round

- **Custody repair and adoption were gated by the housing-move heuristic — resolved:** routing custody through the homeless planner tied a minor following their custodian, and an orphan completing adoption, to whether the housing unit needed a move. [Report](../bug_report/2026-11-02-housing-custody-move-gate.md).
- **A surplus eviction marked the vacated home visited and blocked rehousing — resolved:** leaving a home through a surplus eviction recorded the old home as visited, so the same run could not seat the evicted household there even after beds freed. [Report](../bug_report/2026-11-02-housing-surplus-visited-blocks-rehousing.md).
- **Capacity surplus evicts a whole household for a one-bed excess — resolved:** an overfull home now sheds only the settlers above its bed count (adults before partners, never a minor or a remaining minor's custodian), so the freed beds stay usable and the homeless phase seats the excess. [Report](../bug_report/2026-11-02-housing-surplus-evicts-whole-unit.md).
- **A dead leader stays in office while an election is pending — resolved:** when the leader dies, the office can keep their id until the pending election resolves, so the simulation invariant "the leader references a living acting head" fails. Fixed in `acea0183`. [Report](../bug_report/2026-11-02-leader-vacancy-dead-leader.md).
- **A cleared office arms the succession silently — resolved:** when the death handler had already cleared the leader id, the daily vacancy tick armed the successor date with no notice; it now logs the election and returns the vacancy news. [Report](../bug_report/2026-11-02-leader-vacancy-silent-succession.md).
- **Youth conception used only the mother's age boundary — resolved:** the gate read the mother's band alone, so an 18-year-old father was accepted while an 18-year-old mother was not; the retained youth link now keeps the route in either direction while one partner is 18 and the other is a minor, and closes once both are adults. [Report](../bug_report/2026-11-02-youth-conception-adult-father.md).

## 2026-11-02 — Schedule review

- **Leisure home preference ignored the configured work schedule — resolved:** a parent’s home preference used the legacy 07–16 window beside a configured shift check. Fixed in `1b3adaac`. [Report](bug_report/2026-11-02-leisure-ignores-configured-work-schedule.md).

## 2026-11-03 — Building entry

- **Building entry was measured from the footprint centre — resolved:** a large hospital could not be entered (patients hovered at the wall), every pupil snapped to one cell in front of the school, and venue/well crowds stacked on a point; entry now accepts the nearest entrance and crowds use spread slots. [Report](../bug_report/2026-11-03-building-approach-from-centre.md).

## 2026-11-03 — Hospital care

- **Hospital care gates let near-term doctors serve and hid grief care — resolved:** a doctor past 80% of a pregnancy is now off ward duty, and `needsMedicalCare` alone decides whether a settler seeks care, so grief at 50–70% stamina is no longer blocked; the treatment roll uses named constants. [Report](../bug_report/2026-11-03-hospital-care-gates.md).

## 2026-11-03 — War-band

- **Deployed soldiers were drawn standing in the village — resolved:** the tick froze them but the village layer kept drawing their last position and the inspector said "Walking home to sleep"; both render paths now skip deployed settlers and the projection reports "Away with the war-band". [Report](../bug_report/2026-11-03-deployed-soldiers-drawn-in-village.md).

## 2026-11-07 — Audit A3 data integrity

- **A 72-tick save left persisted cooldown, remarriage, spotlight, grave and event ticks unscaled — resolved:** one typed tick-field table now scales every persisted group, and the event log shares the festival repair's time base. [Report](../bug_report/2026-11-07-save-tick-migration-leaves-fields-unscaled.md).
- **A worker fault replayed commands the worker had already applied — resolved:** commands carry a monotonic id and the worker echoes the last applied id, so recovery replays only unproven work. [Report](../bug_report/2026-11-07-worker-fault-replays-applied-commands.md).
- **Election promise records were missing from the tick delta and rollback — resolved:** the records now round-trip and roll back like the other election state. [Report](../bug_report/2026-11-07-election-promise-records-missing-from-tick-delta.md).
- **The first gazette issue labelled week 0 as days 1–7 — resolved:** the header now reports the zero-based range 0–6. [Report](../bug_report/2026-11-07-gazette-week-label-off-by-one.md).
- **A birth genome did not derive from its birth key — resolved:** the delivery seeds genome inheritance from the same key as its other rolls. [Report](../bug_report/2026-11-07-birth-genome-not-keyed-on-birth-key.md).
- **Rival growth cadence followed array position — resolved:** the cadence now hashes the stable rival id. [Report](../bug_report/2026-11-07-rival-growth-cadence-tied-to-array-index.md).
- **A valid flat genome was rewritten on load — resolved:** validation keeps a legal genome as written; creation still enforces spread. [Report](../bug_report/2026-11-07-dna-flat-genome-rewritten-on-load.md).
- **Two renderer hex parsers disagreed on short colours — resolved:** the shade path now uses the documented parser and its fallback. [Report](../bug_report/2026-11-07-renderer-two-hex-parsers-disagree.md).

## 2026-11-07 — Audit A4 lifecycle and data loss

- **A stopped GameLoop kept scheduling frames and retained its colony — resolved:** the frame chain now reschedules only while running, and a stop/start regression pins the contract. [Report](../bug_report/2026-11-07-game-loop-raf-chain-never-stops.md).
- **A render throw blanked the game with no save path — resolved:** one top-level boundary offers a live-save export and reload. [Report](../bug_report/2026-11-07-no-react-error-boundary.md).
- **Loading replaced the colony unconfirmed and a file load overwrote the quick-save — resolved:** both loads are armed, and a file load leaves the browser quick-save untouched. [Report](../bug_report/2026-11-07-load-overwrites-colony-and-quicksave.md).
- **Raid report and warfare dialogs left gameplay hotkeys active — resolved:** both use the shared focus trap and keyboard claim, and execution copy states permanence. [Report](../bug_report/2026-11-07-raid-warfare-dialogs-leak-keyboard.md).
- **Alt+drag strip demolition removed segments unconfirmed — resolved:** the eraser now arms a counted confirmation. [Report](../bug_report/2026-11-07-strip-demolition-unconfirmed.md).
- **The desktop shell granted an unused Tauri shell capability — resolved:** the plugin, permission and unused direct dependencies are gone. [Report](../bug_report/2026-11-07-tauri-shell-capability-unused.md).

## 2026-11-07 — Audit A6 render cache

- **The static entity layer repainted every simulation tick — resolved:** the layer key now carries a static-world revision, the tick joins it only while a building is under construction, and the marriage links moved to the per-frame pass that follows the settlers. [Report](../bug_report/2026-11-07-static-entity-layer-repaints-every-tick.md).
- **Terrain chunks rebaked the whole map on any change — resolved:** chunk keys carry the region revision and a change rebakes only its dirty 256-px region. [Report](../bug_report/2026-11-07-terrain-change-rebakes-every-chunk.md).
- **Trees drew behind southern buildings — resolved:** trees and buildings share one depth-sorted static pass. [Report](../bug_report/2026-11-07-trees-lost-behind-southern-buildings.md).
- **A paused view ignored the F4 logistics and juice toggles — resolved:** the snapshot key carries both preferences. [Report](../bug_report/2026-11-07-paused-snapshot-ignores-overlay-toggles.md).
- **Terrain cache keys omitted runtime identity — resolved:** keys carry seed, terrain seed, generation version and map size, and the path grid keys the same revision. [Report](../bug_report/2026-11-07-terrain-cache-keys-omit-runtime-identity.md).

## 2026-11-07 — Audit A7 performance hot paths

- **The human render pass rescanned buildings and re-sampled ground height every frame — resolved:** the sleeper cull uses one id map per tick, the status context is memoised per snapshot, and height-mesh vertices are sampled once per map. [Report](../bug_report/2026-11-07-per-frame-human-rescans.md).

- [2026-11-12-audit-reconciliation-workforce-save.md](../bug_report/2026-11-12-audit-reconciliation-workforce-save.md) — 13 unnumbered §4.3/§4.4/§5 findings (save speed/simVersion/fallback, farm mill bonus, spoilage owner, workshop preview, barracks fill, jailed posts, Taming Post, food seeding, construction pre-seed, swap pass, captive roster); all fixed with tests.

## 2026-12-08 — Audit remediation

- **UI projections froze on the reused world object — resolved:** removed reference-keyed `memo`/`useMemo` from the Frontier window, campaign guide, trade badge, battle-soldier count and Big News queue. [Report](../bug_report/2026-12-08-ui-projections-frozen-on-reused-world.md).
- **Crew presence divided the building base output by headcount — resolved:** production and the workshop estimate now price collective crew-hours, so a shorter helper cannot lower the day. [Report](../bug_report/2026-12-08-crew-presence-divides-building-output.md).
- **Grazer metabolism had two owners — resolved:** the wildlife tick and the grazing-pressure estimate share one eased burn, ending inflated ecology stress. [Report](../bug_report/2026-12-08-grazer-metabolism-mirrored-and-overstated.md).
- **A failed outgoing raid could not trigger its promised retaliation — resolved:** the resolving raid id no longer blocks its own counter-raid roll. [Report](../bug_report/2026-12-08-failed-raid-retaliation-self-blocked.md).
- **Dismissed Big News and event banners reappeared after reload — resolved:** the worker export and the load boundary honour the dismissal ledgers. [Report](../bug_report/2026-12-08-dismissed-big-news-and-event-reappear.md).
- **Housing and trade alerts restated their owners — resolved:** the strip reads the residence set and the trade route aggregate. [Report](../bug_report/2026-12-08-housing-and-trade-alerts-restate-rules.md).
- **Years and schedules bypassed their owners — resolved:** battle/inspector years use `displayYear` and the settler schedule uses the schedule owner. [Report](../bug_report/2026-12-08-player-facing-years-and-schedules-bypass-owners.md).
- **Bonded apprentices looked assignable as builders — resolved:** the picker refusal now matches the construction writer. [Report](../bug_report/2026-12-08-apprentice-builder-picker-mismatch.md).
- **Inspector probed upgrades with fake resources — resolved:** the maintenance owner exposes its structural gate and armament steps carry their forge id. [Report](../bug_report/2026-12-08-upgrade-eligibility-fake-resources.md).
- **Alert detail and later recovery repairs were unreachable — resolved:** alert chips render their detail and recovery lists every repair with a true percentage. [Report](../bug_report/2026-12-08-alert-detail-and-recovery-repairs-unreachable.md).

## 2026-12-09 — Tick cadence and social audit

- **Courtship scanned the whole social grid every tick — resolved:** new-partner search runs on the shared social stagger and established pairs reuse their partner; the 300-settler `findCourtshipPartner` cost dropped from 54% of tick time to below the profiler threshold. [Report](../bug_report/2026-12-09-courtship-scan-every-tick.md).
- **Residency and marriage reconciliation ran every tick — resolved:** both whole-world passes now run only after a death/spawn, assignment sweep or daily housing change. [Report](../bug_report/2026-12-09-redundant-tick-reconciliation.md).
- **Friendships and feuds were invisible to the player — resolved:** the inspector now lists friends and feuds from one read-only relationship summary. [Report](../bug_report/2026-12-09-social-bonds-invisible.md).
