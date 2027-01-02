# Bug report summary — one line per report

**2027-01-02 — [Checkpoint estimates miss temporary housing gaps](../bug_report/2027-01-02-checkpoints-miss-housing-gaps.md)** — Resolved locally. The annual observer now counts person-ticks and tracks child housing gaps.

**2026-12-31 — [Zoomed-out terrain shows black gaps](../bug_report/2026-12-31-zoomed-out-terrain-gaps.md):** fixed locally; coarse previews and bounded recent ground retention reduce empty patches while panning.

**2026-12-30 — [Research spends winter heating fuel](../bug_report/2026-12-30-research-spends-winter-heating-fuel.md):** resolved locally; ordinary auto-play research preserves the heating reserve.

**2026-12-29 — [Reserved manor beds mask housing pressure](../bug_report/2026-12-29-reserved-manor-masks-housing-pressure.md):** resolved locally; ordinary housing priority uses effective capacity. The 2 January follow-up applies assignable vacancies to the stall verdict and passes the zero and one vacancy controls.

**2026-12-27 — [Automatic repairs consume heating fuel](../bug_report/2026-12-27-winter-repair-consumes-heating-fuel.md):** resolved locally; preserve paid heating through the next production workday.

**2026-12-27 — [Material shortages ignore staffed upgrades](../bug_report/2026-12-27-autoplay-stalled-material-upgrades.md):** resolved locally; paid staffed upgrades also recover shortages during pending construction; winter fuel is excluded from spendable wood.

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

**2026-10-28 — [Spotlight actor blocked by wall or water](../bug_report/2026-10-28-spotlight-gathering-obstacle-routing.md):** Fixed in PR #91 code: participants now follow the existing cached A* path steering around completed walls and water, with single-step real-tick regressions. CI/browser verification pending.

**2026-10-28 — [Ready spotlight real-tick fixture starts dispersed](../bug_report/2026-10-28-spotlight-ready-test-fixture-dispersed.md):** Test-only PR #91 failure: the ready-stage home-commute regression placed every singer far from their stage slot, causing the correctly enforced attendance guard to abort. Rebuilt physically valid ready slots while retaining the steering check; CI rerun pending.

**2026-10-28 — [Ready spotlight can lose actors before presentation](../bug_report/2026-10-28-spotlight-ready-cast-dispersed.md):** Fixed in code on PR #91; validate current cast proximity during ready and on save reload, while allowing still-gathering actors to travel. CI/browser pending.

**2026-10-28 — [Spotlight starts before the heroine returns](../bug_report/2026-10-28-spotlight-heroine-not-arrived.md):** Resolved; Require the heroine within the same 11-unit arrival radius.

**2026-10-28 — [Ready spotlight ignores invalid participants](../bug_report/2026-10-28-spotlight-ready-participant-validation.md):** Resolved; Check participant eligibility before the ready return and abort for an active festival.

**2026-10-28 — [Saved spotlight accepts invalid participant references](../bug_report/2026-10-28-spotlight-saved-participant-references.md):** Resolved; Validate references and eligibility in one population scan; reject empty IDs and overlapping roles.

**2026-10-28 — [Ready spotlight loses movement priority before pause](../bug_report/2026-10-28-spotlight-ready-movement-handoff.md):** Resolved; Keep stage targets active through ready; preserve emergency priority and the headless timeout.

**2026-10-28 — [Same-scene reload retains spotlight presentation state](../bug_report/2026-10-28-spotlight-same-scene-reload.md):** Investigating; Increment a presentation revision in replaceSession; include it in the effect dependencies and overlay key.

**2026-10-28 — [Established affair steals spotlight gathering movement](../bug_report/2026-10-28-spotlight-established-affair-overrides-movement.md):** Fixed on PR #91: ongoing mutual affairs cannot overwrite the stage-bound actor's velocity; a real-tick opposite-direction tryst regression was added. CI/browser validation pending.

**2026-10-28 — [Spotlight real-tick test fixture retained stale entity index](../bug_report/2026-10-28-spotlight-test-fixture-stale-entity-index.md):** Test-only defect on PR #91: a replaced settler population had the previous colony's ID/type cache, causing false scene abortion. Fixture now rebuilds indexes; CI confirmation pending.

**2026-10-28 — [Spotlight halo and captions drift while paused camera eases](../bug_report/2026-10-28-spotlight-overlay-camera-projection-stale.md):** Fixed on PR #91 by tracking the live render camera on a scene-scoped animation frame, without extra simulation ticks or React frame commits; browser validation pending.

**2026-10-28 — [Spotlight gathering overridden by home commute](../bug_report/2026-10-28-spotlight-home-commute-overwrites-gathering.md):** Fixed on PR #91: selected performers retain gathering movement over ordinary weekend home, leisure and work commute. Real-tick regression added; CI/browser validation pending.

**2026-10-28 — [Spotlight UI state leaked into a newly loaded colony](../bug_report/2026-10-28-spotlight-restores-old-colony-camera-on-load.md):** Fixed on PR #91: discard the previous camera/pause snapshot before replacing a colony and restore scene controls at most once. Lifecycle regressions added; CI/browser validation pending.

**2026-10-28 — [Spotlight chorus can start before all speakers arrive](../bug_report/2026-10-28-spotlight-chorus-starts-before-all-arrive.md):** new eight-person scene could freeze when only six arrived. Branch now waits for every selected speaker; regression added, CI/browser validation pending.


**2026-10-28 — [Population history omitted iron](../bug_report/2026-10-28-population-history-omitted-iron.md):** confirmed: the sampled resource timeline recorded gold, food, wood and stone, but omitted iron. Iron is now included in future samples; old saved history points remain valid without the optional field. Focused regression added; CI verification pending.

**2026-10-28 — [V4 river-flow highlights missing](../bug_report/2026-10-28-v4-river-flow-material-gated-to-v3.md):** render-only v3 gate excluded v4 current glints and waterfall rapids. Proposed correction and targeted regressions on the PR branch; CI, browser visuals and FPS validation still pending.

| Discovered | Reports | Resolved | Still open / pending |
|---|---|---|---|
| 2026-08-28 | 11 | 11 | — |
| 2026-09-08 | 2 | 2 | — |
| 2026-09-10 | 7 | 6 resolved + 1 pending | speed/pause live check |
| 2026-09-13 | 22 | 22 | — |
| 2026-09-16 | 27 | 26 resolved + 1 pending | 1 pending |
| 2026-09-21 | 1 | 1 resolved | 12 follow-up findings recorded in the report, not fixed |
| 2026-09-24 | 3 | 2 | 1 open — worker/main-thread divergence on a finer terrain lattice |
| 2026-09-25 | 1 | 1 | — |
| 2026-09-30 | 3 | 2 | 1 open — a founding-year election stored as "no election"; `officials-never-recorded-on-shift` (Town Hall officials and the church's ordinary service) was fixed 2026-10-09 |
| 2026-10-01 | 2 | 1 resolved + 1 pending | live check: three guards can be appointed and escapes stop |
| 2026-10-02 | 4 | 1 | 3 open — the day-rollover residency freeze (53–63 s of CPU in one boundary tick at 982 settlers), the high-speed tick-rate shortfall and its fallback freeze, and raw citizen ids printed in chronicle prose; `chronicle-copy-and-completion-noise` was fixed 2026-10-09 |
| 2026-10-09 | 5 | 4 | 1 open — a compact save that regenerates different terrain (diagnosed, no fix applied) |
| 2026-10-06 → 2026-10-08 | 0 files (register-only) | ~130 closed of 172 findings | **25 open** (+ ~25 small IX/UX items) — recorded in the section at the end of this file |

**Open right now**

- [compact-save-regenerates-different-terrain](2026-10-09-compact-save-regenerates-different-terrain.md)
  — the owner's own compact save (`wilderfolk-New-Frontier-Y3-D3`) reports *"water turned into land with
  this save game"* and the measurement agrees: the regenerated valley has **458 water cells of 49 152
  (0.93 %)** and **0 of 13** completed Fishing Spots with water under them, while regenerating under the
  pre-change rule gives **1 526 water cells (3.10 %)** and **13 of 13**. The cause is one commit:
  `7d87077` ("batch 5", 2026-10-08 12:06) introduced `SIZE_TERRAIN_SEED_OFFSET`, so the terrain seed is
  `hashString(String(seed)) + SIZE_TERRAIN_SEED_OFFSET[size]` instead of `hashString(String(seed))` —
  and a compact save stores **no terrain seed**, so the same seed + size generates a different noise
  field and every river, coast and lake moves. The 500 saved `_overrides` are innocent (0 turn water into
  land, 0 turn land into water). **No fix applied** — the plan is to record the resolved terrain seed in
  the compact map record and honour it on load, with an evidence-gated legacy fallback for saves that
  lack it (a Fishing Spot with no water is the witness).

- [day-rollover-residency-assignment-freeze](2026-10-02-day-rollover-residency-assignment-freeze.md)
  — the owner's "it happens when the new day starts" is exactly right, and it is not a slow machine: a
  normal tick on their save is **68–310 ms**, while `tick % 72 === 0` takes **58.5 s wall / 52.6 s CPU**
  (repeated: 63.7 s, 80.1 s). Profiling that one tick in-process gives **96 % of the CPU in three
  modules**: `residencySelection.ts` (50.0 % self), `playerHuman.ts` (32.1 %), `residencyReconciliation.ts`
  (13.7 %). The step: `assignMissingResidences` 48.1 s total → `assignFamilyToResidence` 42.7 s →
  `pickResidenceForFamily` 36.3 s → `residenceHostsOnlySingles` 32.7 s / `residenceHasMinorOccupants`
  21.9 s, all of them re-filtering **the whole colony** (`humans.filter(h => … isPlayerHuman(h) …)`) once
  per call, per candidate residence, per family — so the cheap predicate `isPlayerHuman` is **16.0 s,
  32.1 % of the tick** on its own. Reached twice per boundary (the assign layer and immigration). In the
  game the tick then exceeds the 10 s worker watchdog, the fallback moves the sim onto the render thread,
  and the catch-up burst multiplies it — the freeze, with the CPU still looking idle. **First fix
  applied and measured: 58.5 s → 17.7 s** (the three per-residence predicates now read one
  `ResidenceTraits` walk instead of re-filtering the colony per question); **still open**, because
  17.7 s is above the 10 s watchdog — the remaining cost is that map rebuilt per pick, which belongs in
  the occupancy index the module already keeps.

- [high-speed-tick-rate-shortfall-and-fallback-freeze](2026-10-02-high-speed-tick-rate-shortfall-and-fallback-freeze.md)
  — at 10× the loop demands 10 ticks/s while one tick costs 142–344 ms (`[SpeedDiag]` in the owner's log),
  so the sim delivers 0–5 and `achieved=0` with a healthy 13–21 fps is simply a saturated 4-deep worker
  pipeline. The number that settles the diagnostic's own question (`gameLoop.ts:162-173`, budget vs tick
  cost) is the tick cost: the catch-up budget is 20 steps/frame and is never reached, because `dtMs` is
  clamped to 100 ms and `msPerTick` is 100 ms at 10×, so at most one tick can be banked per frame.
  Two further defects turn that into a freeze: the tick accumulator is never clamped (only reset on pause
  or session reset), so unreplayable time is banked and replayed 20 ticks at a time; and the stall
  response (`fallbackFromWorker`) moves the sim onto the render thread, keeps the debt and drops the
  worker's render buffers — the log's `fps=0 frameMs=100.0` lines are one frame per three seconds,
  reported as 100 ms because `SpeedDiag` accumulates the **clamped** dt. The stall warning prints the
  tick EWMA where a reader expects the measured silence. Four proposals (P1–P4) are in the report; none
  applied.
- [chronicle-prints-raw-citizen-ids](2026-10-02-chronicle-prints-raw-citizen-ids.md)
  — 160 of 3433 events in the owner's export read `#5019 Maragret Hoke and #5758 Allen Galloway became
  sweethearts`: the chronicle's relationship, schooling and death lines interpolate `formatCitizenName`,
  which always prefixes the citizen number because it is the **UI label** form (`citizenId.ts:56`,
  `:60-70`). `citizenFullName` (`citizenId.ts:50`) already returns the prose form, so the repair is to
  point the log-path call sites at it. Breakdown: 58 sweethearts, 38 school friendships, 20 school
  whispers, 19 deaths, 15 finished schooling, 2 graduations, 1 grew apart. **No fix applied.**
- [founding-year-election-counts-as-no-election](2026-09-30-founding-year-election-counts-as-no-election.md)
  — reported from play (*"my leader died after 3 months no elections then after a year they where elections
  for the year 0 ?"*). **Reproduced against the shipped engine.** The 0.33-year vacancy delay is correct
  (measured: death day 91 → election day 213), so three other defects explain what the owner saw: the
  ceremony is refused **every day** while nobody is eligible and re-logs `Leadership election postponed …`
  each attempt; `lastElectionYear = 0` means both "never elected" and "elected in the founding year", so a
  load after a year-0 election silently installs a founder with **no** election armed; and
  `getActiveElectionPromises`/`tickElectionPromises` early-return on `year <= 0`, so a founding-year
  leader's promises are never shown and never judged. **No fix applied to the bug itself** — the
  sentinel repair needs an owner decision on existing saves, see the report. **Two of the owner's
  asks that came out of it did land (2026-09-30):** the cap is now **6 000** entries (~600 days at a
  busy colony's rate instead of ~200), and close friendships are capped at **6 per settler** — the
  mirror of the feud cap — taking a measured colony from **26.1 to 3.6 close bonds per settler**
  (max 54 to 7). Verified: `tsc` clean both projects, `npm test -- standard` **247 files / 1 511
  passed / 2 skipped / 0 failed**.

- [worker-main-thread-divergence-on-finer-terrain-lattice](2026-09-24-worker-main-thread-divergence-on-finer-terrain-lattice.md)
  — the worker and the main thread persist different colonies for the same seed once the terrain
  lattice is made finer (`TERRAIN_CELL` 64 → 48). Latent on the shipping lattice: the parity test
  passes there, so what the coarser map does is avoid the codepath, not fix it. **No fix
  attempted** — the cause is not yet established and the resolution change that exposes it was
  made safe a different way (the water layer was split onto its own lattice first), so there was
  nothing to rush. Recorded so the first agent who reaches for a smaller cell size starts from
  this evidence instead of rediscovering it.
- The prior open report (the runtime import cycle of 9 modules) was fixed on 2026-09-16; the
  repaired gate `audit:deps:cycles:strict` now exits 0 on an acyclic runtime graph
  ([runtime-import-cycles-in-the-game-module-graph](2026-09-16-runtime-import-cycles-in-the-game-module-graph.md))

**Waiting on a live check**

- speed/pause buttons: code fixed, in-game confirmation not recorded — [speed-control-reverts-on-command](2026-09-10-speed-control-reverts-on-command.md)
- sand-water overlay: preload removed, the art itself is still unshipped — [sand-water-overlay-sprite-missing](2026-09-16-sand-water-overlay-sprite-missing.md)

## 2026-08-28

- **2026-08-28 → 2026-09-13** — Child sprites render with an opaque pale rectangle behind the figure. **Fix:** the baked pale matte was removed offline from the three affected child PNGs by border flood-fill to transparency; loader path and raw `drawImage` render path unchanged, no runtime keying added. [child-sprite-transparency](2026-08-28-child-sprite-transparency.md)
- **2026-08-28 → 2026-09-09** — Schedule fatigue floods the chronicle with duplicate zero-hour work events. **Fix:** daily fatigue is aggregated into at most one settlement-level summary per day (rise or short-shift recovery), zero-hour off-shift recovery is silent, individual fatigue still updates per schedule result (`dailyScheduleFatigue.ts`, commit `de98bd6`). [fatigue-log-spam](2026-08-28-fatigue-log-spam.md)
- **2026-08-28 → 2026-09-13** — Hunting Spot attacks read as a yellow paint streak rather than a hunter-fired arrow. **Fix:** the shot is emitted from the live assigned hunter's position with `hunterId: hunter.id`, and nothing is emitted when no living hunter is assigned; arrow art and kill/damage/reward logic untouched. [hunting-projectile-visual](2026-08-28-hunting-projectile-visual.md)
- **2026-08-28 → 2026-09-10** — The Leader's House sprite, shadow and placement footprint did not share an anchor. **Fix:** `house_leader.png` has an ~86 px transparent band under the painted base, so `spriteAnchorY` moved from 0.97 to 0.836 and the painted base now meets the same ground line as edge-to-edge buildings. [leader-house-render-anchor](2026-08-28-leader-house-render-anchor.md)
- **2026-08-28 → 2026-09-10** — A living leader could lose the `leader` occupation during a full-year run. **Fix:** `applyLeaderOccupation` stamps the office at handover and load and workforce transitions preserve it (`keepOffice`); the underlying leak — a scandal arrest stamping `'settler'` and a release never restoring it — was closed on 2026-09-10. [leader-occupation-invariant](2026-08-28-leader-occupation-invariant.md)
- **2026-08-28 → 2026-09-10** — The leader's new spouse was not moved into the Leader's House after remarriage. **Fix:** `tickLayerDaily` calls the idempotent `syncLeaderHouseResidency` every colony day after relationship reconciliation, so the new spouse and children join the manor and former members are re-housed. [leader-remarriage-residency](2026-08-28-leader-remarriage-residency.md)
- **2026-08-28 → 2026-09-09** — Settlers appeared to work rarely despite available work time. **Fix:** assigned settlers commute to reachable completed workplaces inside configured work hours, manual-staff buildings became staffable (`312ccef`), and the inspector shows Working/Commuting with blocking reasons. [low-settler-work-activity](2026-08-28-low-settler-work-activity.md)
- **2026-08-28 → 2026-09-09** — Manual worker selection was unavailable or unclear in building panels. **Fix:** `setBuildingStaffingMode` was declared but missing from the `WORKER_COMMAND_OPS` allow-list and silently rejected — added in `312ccef`; the panel now shows the mode, switches Auto/Manual, lists eligible workers with blocking reasons. [manual-building-staffing](2026-08-28-manual-building-staffing.md)
- **2026-08-28 → 2026-08-28** — Information panels stacked into a cramped gameplay corner. **Fix:** one single-active information view, panels moved into a right overlay drawer and the build catalogue into a left one, so panels cannot stack and the map no longer shrinks. [overlapping-information-panels](2026-08-28-overlapping-information-panels.md)
- **2026-08-28 → 2026-09-13** — The wolf repopulation floor was bypassed whenever prey and grass were healthy. **Fix:** `needsWolves` (`MIN_WOLVES = 5`, `TARGET_WOLVES = 6`) now feeds `needsWildlife`, so `replenishDepletedWildlife`'s early return counts wolves as depleted and a healthy-prey valley still tops them up (runs every 3 in-game days from `dailyWorldEvents.ts`). [wolf-repopulation-floor](2026-08-28-wolf-repopulation-floor.md)
- **2026-08-28 → 2026-09-13** — Worker-backed demolition crashed when the optimistic display's adjacency was a plain object. **Fix:** `ensureAdjacencyIndex` rebuilds unless the field is an `AdjacencyIndex`, `unindexAdjacency` always routes through it, `demolishBuilding` clears adjacency through the shared worker command, and optimistic display worlds are hydrated with adjacency stripped. [worker-demolition-adjacency-hydration](2026-08-28-worker-demolition-adjacency-hydration.md)

## 2026-09-08

- **2026-09-08 → 2026-09-08** — Generated JavaScript files under `src/` shadowed the authoritative TypeScript sources. **Fix:** deleted all 311 generated `src/**/*.js` twins plus the `config/vite.shared.js` and `knip.js` shadows, restored `challenges.ts` imports from HEAD, and expanded the shadow checker so `npm run check:source` passes. [generated-js-shadows-src](2026-09-08-generated-js-shadows-src.md)
- **2026-09-08 → 2026-09-08** — The big refactor commit `07cc936` left the TypeScript build broken with 21 errors across 16 files. **Fix:** re-added `createFallbackSimTickDelta`, corrected the `GameNotification`/`EntityType`/rabbit-yield/readonly/undefined-vs-null drift, made `isPlayerHuman` a plain boolean predicate, and removed stale code so `tsc -b --force` is clean. [post-refactor-typescript-build-breakage](2026-09-08-post-refactor-typescript-build-breakage.md)

## 2026-09-10

- **2026-09-10 → 2026-09-10** — Conception was logged as a `'birth'` event, so births were mislabelled and overcounted. **Fix:** new `'conception'` event type written by `startMarriedPregnancy` / `startYouthPregnancy`, its own Chronicle filter and icon/colour, a separate council `conceptions` bucket, the corrected `first_birth` tutorial, the `'family'` rumour mapping, and a `conceptions` count in the full-year script. [conception-logged-as-birth](2026-09-10-conception-logged-as-birth.md)
- **2026-09-10 → 2026-09-10** — Elections were still named "decennial" after the term became 2 years. **Fix:** token renamed to `'term'`, entry point renamed `tryStartTermElectionCeremony`, the reason union documented in `gameTypes.ts`, and a load-time migration in `validateVillageLeaderOnLoad` rewrites stored `'decennial'` values. [election-term-token-decennial](2026-09-10-election-term-token-decennial.md)
- **2026-09-10 → 2026-09-10** — The full-year gate died on tick 1 because `gameTick` read `import.meta.env` unguarded under the headless `tsx` runner. **Fix:** guarded as `typeof import.meta !== 'undefined' && import.meta.env?.DEV === true`, matching the rest of the codebase. [full-year-gate-import-meta-guard](2026-09-10-full-year-gate-import-meta-guard.md)
- **2026-09-10 → 2026-09-10** — The colony larder meal rule existed twice with different guards. **Fix:** single owner `tryEatColonyMeal(entity, state, hourOfDay)` in `humanNeeds.ts`, the 65-energy restore became `Human.MEAL_ENERGY_RESTORE`, and the same pass de-duplicated `killFromExhaustion`, `clampToMapBounds` and `steerToShop`. [larder-meal-rule-duplicated](2026-09-10-larder-meal-rule-duplicated.md)
- **2026-09-10 → 2026-09-10** — A scandal-imprisoned leader was released without the `leader` occupation. **Fix:** arrest preserves `LEADER_OCCUPATION` while still clearing workplace and job, `releasePrisoners` re-stamps a released settlement leader, and `revertToHumanForm` got the same hardening. [leader-office-lost-on-scandal-arrest](2026-09-10-leader-office-lost-on-scandal-arrest.md)
- **2026-09-10 → 2026-09-13** — Four mountain sprite paths were preloaded but the art does not exist, logging an asset error every session. **Fix:** the "art is abandoned" option — `MOUNTAIN_SPRITE_PATHS` is no longer preloaded and the ridge-peak stamp resolves cache-only, returning early on a miss; shipping directional mountain art remains a presentation follow-up. [mountain-sprites-missing](2026-09-10-mountain-sprites-missing.md)
- **2026-09-10 → 2026-09-10** (*live verification pending*) — Speed and pause controls silently reverted on the next command. **Fix:** `carryPresentationControls()` copies only `speed` and `paused` from the outgoing display world onto the fresh clone before optimistic commands are re-applied; in-game confirmation of the buttons still to be recorded. [speed-control-reverts-on-command](2026-09-10-speed-control-reverts-on-command.md)

## 2026-09-13

All 22 are the simulation-audit slices (the audit document itself is excluded from this register).

- **2026-09-13 → 2026-09-13** — Affair exposure ignored its inputs and always rolled a flat 22 % "caught", which jailed and forced a divorce. **Fix:** the daily gossip path now passes `'rumor'` unconditionally and `pickAffairExposureReason` (+ its prison helper) was deleted; the caught-in-the-act verdict stays a spatial decision owned by `tryExposeCaughtAffair`. [affair-exposure-reason-ignores-its-inputs-and-always-rolls](2026-09-13-affair-exposure-reason-ignores-its-inputs-and-always-rolls.md)
- **2026-09-13 → 2026-09-13** — Auto-play re-proposed card answers the owner refused, stalling the colony ladder on an unanswerable raid or story card. **Fix:** owner-side eligibility helpers (`getRaidChoiceEligibility`, `getStoryChoiceEligibility`, plus eligibility exported by the theatre/parliament/wedding/invention owners) and `pickEligibleRaidChoice` / `pickEligibleStoryChoice` now answer only what the owner accepts. [autoplay-card-answer-stall](2026-09-13-autoplay-card-answer-stall.md)
- **2026-09-13 → 2026-09-13** — Auto-play counted the Leader's House beds as spare settler housing and stopped building houses. **Fix:** new `getOpenPlayerBeds(state)` sums capacity minus residents over completed residences that are *not* the Leader's House, and `decideHousing` uses it. [autoplay-leader-house-bed-count](2026-09-13-autoplay-leader-house-bed-count.md)
- **2026-09-13 → 2026-09-13** — `tsc -b` failed because the new `assignResident` command did not match its owner's arity. **Fix:** the command now matches the owner's two-argument contract (`{ proto: 1; op: 'assignResident'; buildingId }` → `assignResidentToBuilding(world, cmd.buildingId)`) instead of inventing a per-resident rule. [build-broken-assign-resident-arity](2026-09-13-build-broken-assign-resident-arity.md)
- **2026-09-13 → 2026-09-13** — `buildHousingUnits` merged adult children into the parents' unit, undoing the adult-child move-out in the same pass. **Fix:** the fallback unit now uses `collectMinorHousehold` (settler + living partner + dependent children) instead of the age-blind `collectOwnHousehold` walk. [buildhousingunits-merges-adult-children-into-the-parents-h](2026-09-13-buildhousingunits-merges-adult-children-into-the-parents-h.md)
- **2026-09-13 → 2026-09-13** — `buildHousingUnits` never checked whether the custodian was already housed, so one settler could belong to two units in the same pass. **Fix:** `unitByMember` tracks the owning unit and the custodian's children join the household that already holds their parent, so nobody is duplicated or orphaned. [buildhousingunits-never-checks-whether-the-custodian-is-al](2026-09-13-buildhousingunits-never-checks-whether-the-custodian-is-al.md)
- **2026-09-13 → 2026-09-13** — Camera clamp regressed: zoomed out showed an empty ring because `clampCameraTarget` ignored the viewport-aware branch and doubled the overscroll margin. **Fix:** the viewport branch is taken whenever `viewportW/H` are supplied and positive, and the boundary margin is back to the documented 2 %. [camera-clamp-empty-ring-regression](2026-09-13-camera-clamp-empty-ring-regression.md)
- **2026-09-13 → 2026-09-13** — Civic petitions re-awarded every tick because per-day rolls were used as per-tick gates. **Fix:** petitions resolve only in the daily owner `tickTownHallAudiences`; the realtime callers (`tickHumanFreeTimeCivicPetition` and its `humanTick` site) were deleted, and `officialHandlePetitioners` keeps only its greeting. [civic-petitions-re-award-every-tick-per-day-rolls-are-used](2026-09-13-civic-petitions-re-award-every-tick-per-day-rolls-are-used.md)
- **2026-09-13 → 2026-09-13** — The event-log id allocator was per-realm and never re-synced on a worker hand-off, so worker chronicle entries were dropped by the delta dedupe. **Fix:** `logEvent` derives the next id from the log it writes to (`state.eventLog[0].id + 1`) instead of a module counter. [event-log-id-allocator-is-per-realm-and-is-never-re-synced](2026-09-13-event-log-id-allocator-is-per-realm-and-is-never-re-synced.md)
- **2026-09-13 → 2026-09-13** — `getCounterAttackChance` summed tiered bonuses, making every predator counter-attack a guaranteed kill. **Fix:** `researchedEffect(..., 'add')` keeps the strongest matching tier instead of summing, per the replace-lower-tiers law — 0.45 with Iron Spears, 0.55 with Iron Swords, never 1.0; block chance returns the 0.72 scale-mail tier. [getcounterattackchance-sums-tiered-adds-making-every-preda](2026-09-13-getcounterattackchance-sums-tiered-adds-making-every-preda.md)
- **2026-09-13 → 2026-09-13** — The legacy Church migration ran on every load and stripped a hand-assigned priest. **Fix:** the manual-staffing pass is gated on the church-manual-staffing marker, stamped on the first load even when nothing had to be cleared, and the marker round-trips through `appliedSaveMigrations`. [legacy-church-migration-runs-on-every-load-and-strips-the](2026-09-13-legacy-church-migration-runs-on-every-load-and-strips-the.md)
- **2026-09-13 → 2026-09-13** — A manual move-out was reverted by residency reconciliation inside the same command call. **Fix:** the manual move-out path was deleted (inspector button, prop, worker command, `buildingResidencyActions` owner and its re-exports) — housing stays fully automatic and `assignMissingResidences` rebalances the adult child into an empty house. [move-out-reverted-by-residency-reconciliation](2026-09-13-move-out-reverted-by-residency-reconciliation.md)
- **2026-09-13 → 2026-09-13** — The name pool was marked `full` on import because `nameLoader` kicked a load as a module side effect, racing the boot-fallback contract. **Fix:** the import-time `loadNames().catch(() => {})` was removed; both real entry points already load and await names explicitly. [name-pool-import-side-effect](2026-09-13-name-pool-import-side-effect.md)
- **2026-09-13 → 2026-09-13** — Opening-night answers were misrouted into stage 2, making `resolveStage3` unreachable and always applying "cancel the show". **Fix:** `resolveTravelingTheatre` dispatches on the answered card id first (the stages offer disjoint ids) and only then consults flags. [opening-night-answers-are-misrouted-into-stage-2-making-re](2026-09-13-opening-night-answers-are-misrouted-into-stage-2-making-re.md)
- **2026-09-13 → 2026-09-13** — `SimTickDelta` never carried `visitorQuest`, so the smith quest was invisible to the main thread in worker mode. **Fix:** `visitorQuest` is carried by the tick delta (extract + apply) and the prep payload/rollback, and added to `WORLD_STATE_SAVE_KEYS`, so it reaches the display world and survives save/load. [simtickdelta-never-carries-visitorquest-so-the-smith-quest](2026-09-13-simtickdelta-never-carries-visitorquest-so-the-smith-quest.md)
- **2026-09-13 → 2026-09-13** — `tryGraduateHumanChild` was unreachable because the daily age sync cleared `isJuvenile` first, so no child ever graduated. **Fix:** `syncHumanAgeFromCalendar` no longer writes `isJuvenile`; the graduation transition owns the flag, so `applyEducationGraduation` runs and `entity.educated` is set. [trygraduatehumanchild-is-unreachable-the-daily-age-sync-cl](2026-09-13-trygraduatehumanchild-is-unreachable-the-daily-age-sync-cl.md)
- **2026-09-13 → 2026-09-13** — `updateStorageCaps` had no call site, so storage caps and food spoilage never updated in a running game. **Fix:** `updateStorageCaps(state)` is now the first statement of `tickStaticDaily`, before spoilage is applied. [updatestoragecaps-has-no-call-site-storage-caps-and-food-s](2026-09-13-updatestoragecaps-has-no-call-site-storage-caps-and-food-s.md)
- **2026-09-13 → 2026-09-13** — The vacancy-election due check ran only at the New Year, stretching a declared 3-month campaign to ~1.4 years and sometimes swallowing a term election. **Fix:** the daily layer evaluates `tryStartVacancyElectionCeremony` every day; the term election stays a year-rollover decision. [vacancy-election-due-check-runs-only-at-the-new-year-so-th](2026-09-13-vacancy-election-due-check-runs-only-at-the-new-year-so-th.md)
- **2026-09-13 → 2026-09-13** — The wholesale `state.entities = allAlive` assignment discarded entities appended during the tick, including the trade-caravan carrier. **Fix:** `spawnCaravan` registers the carrier through the canonical `pushNewEntity(state, ctx, carrier)` path, so it is in `ctx.newEntities`, indexed by id and in the mobile grid. [wholesale-state-entities-allalive-discards-entities-append](2026-09-13-wholesale-state-entities-allalive-discards-entities-append.md)
- **2026-09-13 → 2026-09-13** — A failed worker tick did not roll back the year-rollover and stats fields, so the retried tick double-counted them. **Fix:** `yearlyStats`, `lifetimeStats` and `populationHistory` were added to `SimPrepKeys` and to both `extractSimPrep` and `applySimPrep` as deep clones, closing the prep payload over the tick's write set. [worker-tick-rollback-leaves-stats](2026-09-13-worker-tick-rollback-leaves-stats.md)
- **2026-09-13 → 2026-09-13** — `YearlyStats.deaths` subtracted a per-year count from a cumulative dead-entity count, so "Humans Died" was wrong. **Fix:** `gameTick` tallies deaths per tick into the new `deathsThisYear` field, `recordYearlyStats` reports it and `updateLifetimeStats` sums the yearly records; the field round-trips through save, prep and delta. [yearlystats-deaths-subtracts-a-per-year-count-from-a-cumul](2026-09-13-yearlystats-deaths-subtracts-a-per-year-count-from-a-cumul.md)
- **2026-09-13 → 2026-09-13** — `YOUTH_LOVE_MIN_AGE = 12` contradicted `SIMULATION_AUTHORITY.md` §5 ("from age 14") plus the age-14 wording in the feature doc and README. **Fix:** withdrawn as a code defect — the owner confirmed 12 was intended, so the documents were corrected to 12 and the age ladder was aligned in code (`HUMAN_FERTILITY_START` 14 → 12 with 12/13 multipliers, new `Relationship.AFFAIR_MIN_AGE = 18`). [youth-love-min-age-12-lets-12-13-year-olds-enter-youth-lov](2026-09-13-youth-love-min-age-12-lets-12-13-year-olds-enter-youth-lov.md)

## 2026-09-16

- **2026-09-16 → 2026-09-16** — The shipped "slower baseline pacing" was not in effect: `BASE_TICKS_PER_SECOND = 3` made an in-game day 24 real seconds at 1× instead of the documented 48. **Fix:** the constant is `1.5` again, so a day is ~48 s at 1× (0.5× ≈ 96 s, 2× ≈ 24 s); it is now exported and pinned by `tests/gameLoop.pacingContract.test.ts`, because no test observed the tick rate before — which is how the revert survived a fully green gate. Scheduler-only: 72 ticks/day, saves and every simulation cadence unchanged. [baseline-pacing-reverted-to-24s-day](2026-09-16-baseline-pacing-reverted-to-24s-day.md)
- **2026-09-16 → 2026-09-16** — The caught-in-the-act affair path was unreachable by construction, so no scandal could become a feud. **Fix:** an empty marital home is a valid tryst site (refused only when the spouse is within the 22 px `AFFAIR_SPOUSE_BLOCK_RADIUS`), the walk-in requires the spouse to be physically present inside the 55 px arrival window, and both `humanTick` guards use the new `isMaritalHomeOccupiedBySpouse`. The tryst rendezvous still sends pairs to the paramour's home, so the drama gain is not measurable yet. [caught-in-the-act-affair-route-unreachable](2026-09-16-caught-in-the-act-affair-route-unreachable.md)
- **2026-09-16 → 2026-09-16** — A compact save reloaded the valley at 1/100 scale, so the colony's settlers stood outside the map. **Fix:** `restoreWorldMapFromSave` multiplies the stored tile counts by `TERRAIN_TILE_SIZE` before `generateWorldMap`, and save refusals now name their real cause through `describeSaveReadFailure` instead of a guessed message. [compact-save-restores-valley-at-wrong-scale](2026-09-16-compact-save-restores-valley-at-wrong-scale.md)
- **2026-09-16 → 2026-09-16** — The adult floor was 16 while every document that states the age ladder says 18, so a 16–17 year old could enter adult courtship, be elected village head, count as a "single adult" for solo housing, act as an adoptive guardian (the EK-E3 fix was incomplete while the constant was 16) and be cursed/illness-rolled as an adult. **Fix:** `HUMAN_ADULT_MIN_AGE = 18` — the value the marriage floor and the affair floor already used; no consumer code changed, and `tests/adultFloor.age18.test.ts` pins the ladder relation plus the courtship, leadership, affair and adoption gates. [adult-floor-was-16-against-the-documented-18](2026-09-16-adult-floor-was-16-against-the-documented-18.md)
- **2026-09-16 → 2026-09-16** — The daily immigration spawn bypassed the spatial grid, so an admitted settler was invisible to social/hunt grid queries for the rest of the tick. **Fix:** the spawn goes through the canonical `pushNewEntity` path (newEntities + entityById + grids, as births already do), keeping the existing `state.entities` / `allAlive` / `indexLivingEntity` writes. [daily-immigrant-bypasses-the-spatial-grid](2026-09-16-daily-immigrant-bypasses-the-spatial-grid.md)
- **2026-09-16 → 2026-09-16** — The dependency-cruiser gate silently cruised zero modules, so import cycles were unchecked. **Fix:** all four `audit:deps*` commands run `scripts/check-import-cycles.mjs`, which parses the sources itself (321 modules / 1 463 runtime dependencies), runs Tarjan SCC, checks the not-to-test rule and **fails loudly if its own coverage is too small**; cycles are reported at the config's `warn` severity and `--strict` makes them fatal. `dependency-cruiser` and `.dependency-cruiser.cjs` are kept for the day it supports TypeScript 7. [dependency-cruiser-gate-cruises-zero-modules](2026-09-16-dependency-cruiser-gate-cruises-zero-modules.md)
- **2026-09-16 → 2026-09-16** — The diplomacy militia answer reported "Need weapons" instead of the owner's "Need spears". **Fix:** the `border_dispute`/`militia` gate in `getDiplomacyChoiceEligibility` returns `'Need spears'` again; the separate show-strength answer keeps its own wording. [diplomacy-militia-answer-reports-wrong-block-reason](2026-09-16-diplomacy-militia-answer-reports-wrong-block-reason.md)
Warning: truncated output (original token count: 9123)
Total output lines: 60

- **2026-09-16 → 2026-09-16** — A feud against a removed settler was never pruned when the survivor had the higher id, so the record lived forever: never decayed, never deleted, no "settled their feud". **Fix:** the missing-counterpart deletion moved above the lead-only guard, so both sides prune while decay and the once-per-pair energy drain stay lead-only — exactly what the neighbouring friendship pass already does. [feud-against-a-removed-settler-never-pruned](2026-09-16-feud-against-a-removed-settler-never-pruned.md)
- **2026-09-16 → 2026-09-16** — `npm run graph` failed because `scripts/graph.mjs` imports `madge`, which is neither declared nor installed. **Fix:** the script is superseded tooling, so both the `graph` npm script and `scripts/graph.mjs` were deleted — dependency-cruiser (`audit:deps*`) and the cycle scripts are the declared import-graph surface, and knip's unlisted-dependency list is empty again. [graph-script-imports-unlisted-madge](2026-09-16-graph-script-imports-unlisted-madge.md)
- **2026-09-16 → 2026-09-16** — Loading a save mid-session set `workerBooting = true` and then queued an import that waited on that same flag while being the only code that cleared it, so the loaded village never posted the import, never ticked again, and deferred every player command forever (the worker kept simulating the old world while the UI showed the loaded one). **Fix:** the import chain waits on `GameWorkerHost.whenReady()` (new) instead of the flag it owns, and lowers the flag for the session that raised it in a `finally` — including a stop mid-import. [loading-a-save-freezes-the-sim-worker](2026-09-16-loading-a-save-freezes-the-sim-worker.md)
- **2026-09-16 → 2026-09-16** — The trade panel gated "Establish Route" on its own `marketOk && repOk` copy and never consulted the trade owner's `isMaterialPurchaseRoute` exemption, so the three coin→materials rescue routes (gold → wood/stone/food) were permanently disabled and labelled "Need Market", and `App.tsx` repeated the copy for `tradeReadyCount`. **Fix:** both call sites use `canEstablishTradeRoute(state, route.id)` and show the owner's own `blockReason`; the owner rule now has a test. [material-purchase-trade-routes-unreachable](2026-09-16-material-purchase-trade-routes-unreachable.md)
- **2026-09-16 → 2026-09-16** — The prep rollback missed `activeEvent` (written by the daily layer inside `gameTick`, shipped by the delta, but absent from `SimPrepKeys`/extract/apply) and `applySimPrep` destroyed the `scentGrid` — a simulation field, not an index — through `invalidateWorldRuntimeCaches`. **Fix:** `activeEvent` joined the payload with `structuredClone`; the live scent grid is carried across the cache rebuild. [prep-rollback-misses-the-active-event-and-the-scent-field](2026-09-16-prep-rollback-misses-the-active-event-and-the-scent-field.md)
- **2026-09-16 → 2026-09-16** — The production build was red with five compile errors plus two masked `any` casts. **Fix:** restored the missing closing brace of `launchRaidOnRival`, corrected the `GameWorkerHost` import casing, deleted the unused `simRng` type import, removed the two `pregnancyDueProgress` references on the referencing side, and deleted the two `as any` casts in `saveLoad.ts` (0-warning lint baseline back). [production-build-red-five-compile-errors](2026-09-16-production-build-red-five-compile-errors.md)
- **2026-09-16 → 2026-09-16** — The repaired import-graph gate reported a **9-module runtime import cycle** (`dayCycle → defenseStructures → forge → householdComposition → humanLifecycleCleanup → moonHowler → residencyReconciliation → residencySelection → workforce → dayCycle`) plus a 7-module type-only component. **Fix:** `householdComposition` takes `HUMAN_MOVE_OUT_MIN_AGE` from `residencyOccupancy` (its definer) instead of through the `dayCycle` facade, and the Moon Howler **form** rules (`revertToHumanForm`, `finalizeMoonHowlerDeath`, `isSettlerRelationshipEntity`, `HUMAN_FORM`) moved to the new `moonHowlerForm.ts` — below both the policy in `moonHowler.ts` and the death primitive in `humanLifecycleCleanup.ts`, which were importing each other. `audit:deps:cycles:strict` exits 0 on 322 modules / 1 470 edges with no runtime cycle; the type-only component stays a reported warning because `WorldState` holds class-typed grid fields that take `WorldState` back. [runtime-import-cycles-in-the-game-module-graph](2026-09-16-runtime-import-cycles-in-the-game-module-graph.md)
- **2026-09-16 → 2026-09-16** (*live verification pending*) — Boot preloaded `/sprites/terrain/sand_water_overlay.png`, which is not shipped, failing the browser tier on a console error. **Fix:** the preload no longer requests `SAND_WATER_OVERLAY_PATH` (reason recorded beside the list); the atlas stays on its no-overlay path until the art ships. [sand-water-overlay-sprite-missing](2026-09-16-sand-water-overlay-sprite-missing.md)
- **2026-09-16 → 2026-09-16** — A school day was credited from the `schoolTicksToday` **tick** counter compared against a threshold in **hours** (5.5), so ~1.7 in-game hours credited a whole day and `schoolDays` accrued ~3.3× too fast (early maturation boost, early graduation). **Fix:** the threshold is converted once into `SCHOOL_DAY_MIN_TICKS` (16 ticks at 3 ticks/hour) and compared in the unit the counter is actually stored in. [school-day-credited-from-a-tick-counter](2026-09-16-school-day-credited-from-a-tick-counter.md)
- **2026-09-16 → 2026-09-16** — Settlers kept talking and floating a speech bubble while asleep at home. **Fix:** `isAsleepAtHome` (night hour + residence proximity) gates the ambient chatter roll and ends a running ambient chat via `endAmbientHumanChat` (scripted dialogue exempt), and the renderer skips drawing an asleep settler unless selected. [settlers-talk-and-bubble-while-asleep-at-home](2026-09-16-settlers-talk-and-bubble-while-asleep-at-home.md)
- **2026-09-16 → 2026-09-16** — The daily "shared home" friendship bump was keyed on `homeBuildingId`, which is the **workplace** in this codebase, so settlers sharing a House (spouses included) never grew closer while coworkers in one building were counted through two paths. **Fix:** the pass now builds three groups from the three fields that mean what the rule says — residence, workplace building and job type — additively, so no friendship growth that already existed was removed. [shared-home-friendship-keyed-on-the-workplace](2026-09-16-shared-home-friendship-keyed-on-the-workplace.md)
- **2026-09-16 → 2026-09-16** — Simulation rolls silently fell back to raw `Math.random`, so a seeded run was not reproducible. **Fix:** every defaulted `rng` parameter now resolves to its domain's owner stream (`getSimRng('humanRelationships' | 'moonHowler' | 'rivalProfiles' | 'frontierCombat')`), signatures and injectability unchanged; a guard test keeps `Math.random(` out of `src/` outside `simRng.ts`. [simulation-rolls-fall-back-to-raw-math-random](2026-09-16-simulation-rolls-fall-back-to-raw-math-random.md)
- **2026-09-16 → 2026-09-16** — Three stale ZIP archives of live source files sat inside `src/` behind `.txt`/`.zip` names (seven members had drifted from the compiled sources). **Fix:** all three deleted — nothing read them and the live TypeScript is the only authority; `src/components/` and `src/hooks/` now contain only `.ts`/`.tsx`. [stale-source-archives-hidden-in-src](2026-09-16-stale-source-archives-hidden-in-src.md)
- **2026-09-16 → 2026-09-16** — Stray duplicated artifacts sat in the working tree: a byte-identical 1 MB PNG pair (`src/image.png`, `tests/log`), three stale `.mjs` script twins of live `.mts` scripts, and a 0-byte junk file. **Fix:** all six deleted; the `.mts` siblings and the real `scripts/perf-all.ts` are untouched. [stray-duplicate-artifacts](2026-09-16-stray-duplicate-artifacts.md)
- **2026-09-16 → 2026-09-16** — A stale `patchUi` overwrote worker-authored `bigNews`, `floatingTexts` and `activeEvent` (the host snapshot can be up to `MAX_PIPELINE_DEPTH` ticks behind), so a banner flashed for one tick and vanished and an event card could be replaced by `null` before it was answered; `nextFloatingTextId` could also rewind and reuse ids. **Fix:** the worker adopts only the player-authored fields (new pure `applyWorkerUiPatch`) and floors the id allocator at its own value. [ui-patch-rewinds-worker-authored-big-news](2026-09-16-ui-patch-rewinds-worker-authored-big-news.md)
- **2026-09-16 → 2026-09-16** — An unharmed autumn herd grew the remembered size, so "let them pass" no longer kept next year's herd intact. **Fix:** `tickMigration`'s departure block is back to the single `if (lost > 0)` shrink, and the now-unused `addNotification` import was removed. [unharmed-autumn-herd-grows-the-remembered-size](2026-09-16-unharmed-autumn-herd-grows-the-remembered-size.md)
- **2026-09-16 → 2026-09-16** — Two worker-boundary robustness holes: `patchUiState`/`setPaused`/`setSpeed` posted without a `try/catch`, so a `DataCloneError` escaped into a React event handler; and a session swap during worker boot disposed the worker without scheduling recovery, leaving the session on the main thread for good. **Fix:** one `postControl` helper for the three fire-and-forget messages (with the last-sent cache cleared when the post fails) and `scheduleWorkerRecovery()` on the abandoned-boot branch. [worker-control-posts-throw-and-boot-swap-drops-the-worker](2026-09-16-worker-control-posts-throw-and-boot-swap-drops-the-worker.md)
- **2026-09-16 → 2026-09-16** — Four worker-boundary drifts (audit F7/F8): two command variants (`assignResident`, `recordGuidedCampaignChoice`) validated and dispatched but sent by nobody, `GameLoop.stop()` wiping its listener set, the `workerBoundary.closure` header claiming the presentation slices are not compared while its key array compares them, and a hand-written `ENTITY_CODE_TO_TYPE` that a new `EntityType` could silently miss. **Fix:** both variants deleted from all four protocol sites; the listener set belongs to the instance; the header matches the array; the reverse wire-code map is derived from `ENTITY_TYPE_CODE`. [worker-protocol-and-guard-drift](2026-09-16-worker-protocol-and-guard-drift.md)
- **2026-09-16 → 2026-09-16** — The tick delta overstepped in two directions (audit F4/F6): applying it called `restoreSimRng` on the **worker's** snapshot, which deleted any stream the snapshot did not list and rewound the rest — including main-thread presentation streams the worker never draws (`rendererShake`, `weatherFx`, `sfx`, `ambientAudio`, `introScreen`), so weather respawn positions, screen shake and sfx variation restarted from the same values ~3×/s; and the delta shipped `diedIds` / `newEntities` computed from a pre-tick alive set and cloned every tick while nothing read them (their only consumer, `EntityCatalog.applyTickDelta`, had zero call sites). **Fix:** presentation randomness moved to its own registry (`getPresentationRng`) that snapshots never read or write, with all five consumers repointed; the two dead fields, the `aliveBefore` parameter that computed them, the now-unused `aliveIdSet` helper and the dead `applyTickDelta` consumer are deleted. [tick-delta-restores-presentation-rng-and-ships-dead-spawn-lists](2026-09-16-tick-delta-restores-presentation-rng-and-ships-dead-spawn-lists.md)
- **2026-09-16 → 2026-09-16** — Two relationship-path defects (audit F3/F5): the youth-love → courtship handoff was unreachable for any real age gap (the reconciliation cleared the link the moment the older partner passed 18, which for a one-year-apart pair is the same day the younger turns 18, so the documented "growing up together" promotion only fired for same-year birthdays and every other pair was dropped silently); and courtship links were neither exclusive nor cleaned up, so a third settler could be offered an already-courting partner, orphaning the previous link and its progress while the new pair inherited it — and death, divorce and removal left `courtshipPartnerId`/`courtshipProgress` behind. **Fix:** the age cap is gone and the handoff happens on the first day both partners are adults, bounded by the documented age-gap rule; a candidate must be free (`courtshipPartnerId == null || === the caller`), `bindCourtship` starts a new pair at zero, a new daily `reconcileCourtships` dissolves pairs that can no longer complete, and death/divorce/removal clear both halves. [youth-love-handoff-unreachable-and-courtship-not-exclusive](2026-09-16-youth-love-handoff-unreachable-and-courtship-not-exclusive.md)

## 2026-09-21

- **2026-09-21 → 2026-09-21** — A deep audit against an **already-green** baseline (264 files / 1420 tests) found twelve latent defects in six areas, i.e. none of them was a failing test. **Worker:** a command's render refresh could exhaust the render-buffer pool and the worker answers exhaustion with a *fatal* fault, so issuing a command at high pipeline depth tore the sim worker down mid-session; `EntitySpatialGrid.insert` dropped every refreshed object whose cell had not changed, so the grass render grid kept the first tick's shims forever. **Simulation:** stone had no visitor-trade route at all (neither buy nor sell, though `tradeRoutes` could import it); the yearly Marriages stat counted `=== 'married'` while conception sets both partners to `'expecting'`, so `floor(delta / 2)` cancelled the marriage exactly and the lifetime total never rose; the leader-honored banner was gated on a reputation delta that the 0–100 clamp makes zero at the cap, retiring it for the rest of the game; a multi-resource trade float announced only the last resource; a nameless settler read "Settler", "Unknown" and "A settler" depending on which log line named them. **Save/load:** `villageCanHeat` was not saved, so a reload mid-winter-day refunded the rest of that day's 1.5× cold penalty; a same-version payload with a non-finite `tick` loaded into a `NaN` calendar that never ran the daily layer again, and an incomplete `resources` object loaded into an economy where every affordability rule is permanently false. **Rollback/caches:** `extractSimPrep` spread `floatingTexts`/`deathParticles` shallowly while the realtime layer decays them in place, so a rollback restored post-tick values; `beautyGrid` was missing from the runtime-cache strip list. **UI:** the village-request card's `acceptBlockedReason` was declared but never passed, leaving Accept enabled on an unaffordable offer, and the raid card re-derived the owner's gate with drifted weapon logic and copy. **Fix:** eleven owner-level repairs plus `villageAnchor.ts`/`civilStatus.ts` as new single owners, `addReputation` now returns the applied delta, `gameLoop`-level buffer accounting closes (`canPipelineTick` counts a command in flight), the new `buy_stone`/`sell_stone` actions are priced against the wood/iron neighbours and wired into the panel and the bot, and the load path refuses an unloadable payload by name. **The audit's top suspicion was disproved rather than fixed:** a field-by-field probe over five tick phases including a year boundary found **zero** rollback gaps, so the existing payload is closed. Gates: `tsc` clean on both projects, `npm run lint` 0/0, `npx vitest run` **265 files / 1447 passed, 2 skipped, 0 failed**, `npm run build` exit 0, `npm run audit:deps` 339 modules / 0 runtime cycles, `npm run check:source` OK; `tests/audit2026-09-21.regression.test.ts` adds 27 cases, one per repair. No test was deleted, skipped or weakened. **Not run:** `test:full-year`, `test:browser`. Twelve further confirmed findings (renderer hot-path allocation, the autosave/display-world split, two overlapping saves, UI/a11y items) are recorded with evidence in the report and deliberately left unfixed. [2026-09-21-deep-audit](2026-09-21-deep-audit.md) Follow-up PR #231 counts wedding events durably and adopts retained historical evidence; verification pending.

## 2026-09-24

- **2026-09-24 -> 2026-09-24** - The per-pixel ground bake coloured land on **absolute** elevation above sea (`e - seaLevel`) while `classifyTile` classifies on the **normalised** land range (`(e - seaLevel) / (1 - seaLevel)`), so the alpine half of its ramp sat above the map's own maximum height: measured, a 2560x1920 scandinavia map tops out at **1.077** while the old ramp only painted snow at **1.176**, so **0.0 % of the land could ever paint snow** while 1.0 % of its tiles were `Snow` - and its 2.9 % `rocky` / 1.2 % `mountains` tiles were painted lawn green. **Fix:** the band edges and the height axis are the classifier's (`LAND_BANDS`, `COLD_TEMPERATURE`, `BEACH_BAND_OF_LAND_RANGE`, `MOISTURE_DRY_BELOW_FOREST` are exported from `terrainGrid` and read by both), one continuous water ramp replaces two arms that did not meet at the shelf edge, the coastline and river bank are displaced on smooth contours instead of the 16 px lattice (the generator's river carve writes whole-cell plates, so the ground art now reads a 3x3-smoothed height while classification keeps the raw field), material detail moved off the nearest cell's biome label onto the smooth fields, shading reads a precomputed cell-resolution slope field, and the season shift is vegetation-weighted. Mean green-minus-red over alpine tiles: **~45 -> 0.58 / 1.03 / 0.79** (scandinavia / highland / continental). Bake cost +7...+12 %. [alpine-ground-painted-green](2026-09-24-alpine-ground-painted-green.md)

- **2026-09-24 -> 2026-09-24** - The per-pixel ground bake ran **whole-map, synchronously, on the main thread** (3.2-3.4 s Medium, 7.7-8.0 s Large), and its cache key carried `getTerrainRevision()`, which `buildingPlacementActions` bumps when it clears a building footprint - so **placing a building re-baked the entire world** to produce a byte-identical image. **Fix:** one 256 canvas-px chunk per visible viewport cell (fields built once per map, key = seed|preset|dims|season|step, no revision; the cache entry now stores the world rect it covers), plus `groundWorldStepForZo…123 tokens truncated…s-the-main-thread](2026-09-24-whole-map-ground-bake-freezes-the-main-thread.md)

## 2026-09-25

- **2026-09-25 -> 2026-09-25** - The ground bake's cast shadow was traced **down-light**, so it darkened the flank the hillshade was lighting: a cell was "shadowed" when the ground *down and to the right* of it stood higher, which is the definition of the lit face. Measured on the shipped bake (1600x1200, seed 12345, spring, one altitude band so biomes do not confound it), the cells the field darkened came out **+42.6 luma brighter** than the rest on highland (scandinavia +47.8) - a cast shadow making the ground brighter, not a weak shadow but an inverted one. A second defect sat in the same loop: the blocker test was a flat minimum rise (`heightDiff > 0`) with a `1/step` falloff, which is not a sun, so once the heading was corrected the same rule put **45 % of highland's land at full shadow** and merely dimmed the map. **Fix:** one source of truth for the light (`LIGHT_TOWARD_X/Y`, read by the hillshade and the trace alike), the trace walks toward the light 14 cells instead of 6, and a blocker must out-climb a **sun inclination** (`SHADOW_SUN_SLOPE` 0.035 per cell, measured against the terrain's own up-light rise of p50 0.007-0.021 / p90 0.048-0.074) with a distance falloff. After: shadow coverage over land **29 / 14 / 18 %** (> 0.05) and **11.6 / 4.7 / 6.1 %** (> 0.5), shadow depth **+31.1 / +36.6 / +31.3 luma**, field build 9-10 ms per map. [cast-shadow-falls-on-the-lit-flank](2026-09-25-cast-shadow-falls-on-the-lit-flank.md)

## 2026-09-29

- **2026-09-29 -> 2026-09-29** - Reported from play as *"some are totally missing like affairs"*, and the owner's own save proved it rather than a model of it: New Frontier (v0.6.5.0, Y0 D198-D279) logged **145 "Whispers spread" and 0 "began a secret affair"** - with it **0 "was caught with"**, **0 "imprisoned for scandal"** and **0 feuds**. The cause is an ordering inversion, not a tuning value: establishment needs both partners at `AFFAIR_PROGRESS_MAX` (100, bumped 16-27 per tryst at a 0.07/day roll) while `tryDailyAffairGossip` exposed a pair at **45** (church) or **85** (no church), and `exposeAffair` -> `clearAffairPair` set *both* progress values back to **0** - so a rumour undid the climb it interrupted and exposure almost always won. Every gate below establishment keys off `hasAffairPartner`, which only establishment sets, so caught-in-the-act, `arrestForScandal`, the imprisonment line, the forced divorce and the game's **only `startFeud` caller** were all unreachable; the 2026-09 rebalance (tryst chance 0.14 -> 0.07 with a church) widened the window. **Fix:** `tryDailyAffairGossip` returns unless `hasAffairPartner` (restoring `gameConstants.ts`'s own written rule, *"only establishment can produce a scandal"*, and `affair.cadence.test.ts`'s *"exposure requires an established affair"*), and `findAffairLover` resolves only an established mutual lover. **A/B on the real engine, HOUSED (60 houses placed first - housing is the variable that decides this bug, because a homeless settler passes `isAtMaritalHome` for the wrong reason), 360 days of shipped `gameTick`, both arms also run against pre-fix HEAD:** the church village went from **24.35 to 0.26 rumours per establishment** - establishments **17 -> 81**, rumours **414 -> 21**, caught **8 -> 49**, imprisoned **6 -> 35**, feuds **8 -> 44**, forced divorces **16 -> 82**. **The second half, without which a housed village still had nothing:** `tryDailyAffairEncounter` is the sole writer of `affairPartnerId` and ran on the global `isNewCalendarDayTick` gate - **00:00 for the whole settlement at once** - where it cannot pass its own gates (`canPursueSecretAffair` fails on `isSpouseNearby` 22 px, true for a couple asleep in the same room; `isAtMaritalHome` is true besides). It is now staggered to a per-settler hour across the waking day (`affairEncounterHourOfDay`, 06:00-19:00 from `NIGHT_END`/`NIGHT_START`), which **costs nothing in probability** because `personDayRoll` hashes `(entity, colony day, salt)` and not the tick-of-day - the same single roll at the same chance, sampled at an hour its gates can pass. `decisionRegistry` already declared this cadence "staggered/daily"; the implementation was the part that was not staggered. **Three measurement errors in my own probes are recorded with the numbers**, each of which produced a false reading: harvesting only `type === 'scandal'` although `"imprisoned for scandal"` is logged as `'event'`; a church-staffing step that stole the starter Prison Guard so the church arm could not arrest anyone; and an under-housed colony (7.56 vs 24.35 rumours per establishment). **No automated regression test ships**: two were written and deleted (a fixture test that hand-set `affairProgress`, and a bot-played test that took 214 s and needed a church the bot never builds), because the owner's ruling is that a test which invents its own precondition is not evidence. [affair-establishment-preempted-by-rumour-exposure](2026-09-29-affair-establishment-preempted-by-rumour-exposure.md)

- **2026-09-29 -> open** - **Why no automated run could have seen it, and the answer to "so many tests, so many flaws".** The only year-long gate (`scripts/run-full-year.mts`) **never builds anything**: it reports `buildings=18` at day 30 and still `buildings=18` at day 360, because `prepareColonyWorld` places a fixed *completed* skeleton (8 Houses + Tavern + Prison + 8 storage) and neither the harness nor any script it calls ever issues a construction command (a grep for `queueConstruction|buildingQueue|startConstruction|proposeBuild|virtualPlayer` **scoped to `colonyHealth.ts` and `run-full-year.mts`** returns nothing). Food and wood are additionally pinned at exactly 4800/2000 by the `restocked` checkpoint refill, so the economy is cancelled too. `getChurchStrength` is therefore **0 in every long automated run**, while a played village has a church - and the affair bug lived entirely in the `churchStrength > 0` branch. **The bots do play the game, and they are not the gate:** `scripts/autoplay-probe.mts` (300 ticks / ~4 days), `autoplay-food-probe.mts` (30 in-game days) and `autoplay-rules-probe.mts` drive the real decision engine against real `gameTick` worlds and the bot does build, but all three are headed *"Temporary probe (local-only, gitignored, safe to delete)"*, so none is a standing gate - and **none builds a church**, because `CIVIC_BUILD_ORDER` is TownHall + Blacksmith. Adding a Church to that ladder was tried and **reverted**: step 6 precedes roads, militia, diplomacy and refugee screening, so a church the colony can afford (45 wood / 35 stone / 20 gold) shadowed every later decision and broke **36 of 68** cases in `tests/virtualPlayer.test.ts`; closing the gap means reordering the ladder, not extending it. Two smaller gate defects recorded with it: `colonyHealth.ts:419` counts `rumorScandals` by `message.includes('rumor')`, which the actual line *"Whispers spread about X and Y"* never contains - so the gate printed `rumorScandals: 0` for a year in which 72-113 rumours fired - and `:422` counts any message containing "divorc" as a divorce. **Not fixed**: widening the gate's world changes what every recorded run means, so the route (add a church to the skeleton / reorder the bot ladder and wire it into the year run / both) is the owner's call. [automated-runs-never-build-a-church](2026-09-29-automated-runs-never-build-a-church.md)

- **2026-09-29 -> 2026-10-09** - Settlers walked straight through water where no route existed. **Fix:** every human walk step now goes through one grid-aware integration (`applyHumanWalkStep`, backed by `isWalkStepAllowed`), the routing owner is asked at every distance, a road/bridge footprint clears the blocked water it spans, and the waypoint-reached radius is half a tile. **Evidence:** 57 settlers stood on grid-blocked ground at load and **0** did after one in-game day on the owner's own save, with `tests/medium-A-movement.test.ts` and `tests/pathfinding.test.ts` the named guards. [people-walk-through-water](2026-09-29-people-walk-through-water.md)

## 2026-09-30

- **2026-09-30 -> 2026-10-09** - Found while measuring why a chronicle line claimed a settler had worked 0.7 h of a 9 h day. `humanTick.ts:666` computes `onOfficialShift` (Official job + completed Town Hall + `goWorkTime`); the recording gate at line 697 is `onDayJobShift || onTavernShift || onHotelShift || onMoonPriestShift` and **omits it**; and line 1291 passes `onDayJobShift || onOfficialShift` downstream, where `humanVenueBehavior.ts:83` uses it to let the official serve. So the official is on shift for serving and off shift for being counted. Measured on two of the owner's saves (`New Frontier` Y1 D44 and Y2 D63): the Town Hall records **0.0 h for all 3 officials, 100 % under 1 h, in both**, against farm 7.8 h (14 %) and market 9.0 h (0 %). Ruled out: energy (93 % of maximum on every adult, none below the 42 % hospital threshold in either save) and distance (under-workers live *closer* to their workplace - median 475 px against 710 px for full-day workers). Consequence: `dailyScheduleFatigue` treats the shortfall as *rest*, so those officials are the population behind the "Short shifts..." line. **Fixed 2026-10-09:** the town-hall half had already been repaired at the recording gate (`onJobShift || onOfficialShift`), and the church half is repaired the same way (`|| onPriestShift`, an ordinary service being the colony day shift at a completed church). Measured live on the owner's Year 3 save (`inspect-save.mts --shifts`, one week from tick 65016): the official reads **27 ticks / 9.00 h** every weekday and the priest **0.00 h before the fix -> 27 ticks / 9.00 h after**, both **0 on the Saturday/Sunday rest days**, while the prison guard (5.63 h mean on a 24 h rota), the innkeeper (6.00 h - its whole 17-23 window - on weekdays *and* the weekend) and the hotelier (9.00 h, the colony workday, weekdays only) keep recording. Pinned by `tests/prisonFestivalWorkContinuity.test.ts` (weekday credit, rest-day zero, moon-howler night still credited; red before the change). Parts 1 and 2 of the repair plan - one shared `isOnShift` predicate, and taking interval-driven posts out of the attendance/fatigue yardstick - are still **not** adopted. [officials-never-recorded-on-shift](2026-09-30-officials-never-recorded-on-shift.md)

- **2026-09-30 -> open** - Reported from play as *"my leader died after 3 months no elections then after a year they where elections for the year 0 ?"*, and reproduced with the shipped engine rather than reasoned about: killing the founder on day 90 of year 0 (`tmp/audit/repro-election-year0.mts`) produced an election at day 213 - so the **0.33-year vacancy delay works** (`VACANCY_ELECTION_DELAY_YEARS = 1/3`, 122 days measured) - and exposed three other defects instead. **(1)** The ceremony is refused while nobody is eligible and the vacancy path keeps the past-due `pendingElectionYear`, so it retries **every day**, writing `Leadership election postponed (Year X) - no eligible candidates` once per attempt: a colony whose remaining adults are dead, jailed (`isEligibleForLeadership` excludes `isImprisoned`) or under 18 sees no election for as long as that holds - a year, if the only heir is a child. **(2)** `lastElectionYear = 0` means both *"never elected"* (`appointFoundingLeader:571`, tested at `validateVillageLeaderOnLoad:1215`) and *"elected in the founding year"* (`runVillageElection:972`), while `worldGen`/`saveLoad` use **-1** for the same concept - three spellings, one collision. Loading with a dead leader after a year-0 election therefore takes the "never elected" branch and silently installs a founder: measured `villageLeaderId = 8912 (Gideon)`, `pendingElectionYear = null`, **no election armed**. **(3)** `getActiveElectionPromises:191` and `tickElectionPromises:235` both early-return on `year <= 0`, so a founding-year leader's campaign promises never appear in the panel and are **never judged** (no reputation swing). **Not fixed:** the sentinel repair needs an owner call on existing saves, where `lastElectionYear = 0` is genuinely ambiguous. Session cost so far: one repro script, no `src/` change. [founding-year-election-counts-as-no-election](2026-09-30-founding-year-election-counts-as-no-election.md)

- **2026-09-30 -> 2026-09-30** - The repository's test-project type gate failed on a duplicated object key, not on anything about the game: `npx tsc -p tsconfig.vitest.json --noEmit` exited **1** with exactly one line, `tests/familyTree.test.ts(87,7): error TS1117: An object literal cannot have multiple properties with the same name`, because the child fixture (id 8) set `isJuvenile: true` twice four lines apart when `age: 8` was introduced above it. The app project was clean in the same run, so only the test tier was affected - but it failed `npm run test:all` before a single test ran, and what it hid is a real pattern: TypeScript rejects the duplicate while JavaScript would have silently kept the last value. **Found while verifying an unrelated UI change (the Village-overview window) and first left unfixed per AGENTS.md §6**; the owner then ruled *"doesnt matter if your fault fix t he error"*. **Fix:** one duplicate line deleted. `tsc` exit=0 on both projects, `npm run test:standard` **245 files / 1493 passed / 2 skipped / 0 failed**. [familytree-fixture-duplicate-key](2026-09-30-familytree-fixture-duplicate-key.md)

## 2026-10-01

- **2026-10-01 -> resolved — live verification pending** - Reported from play as *"ontsnapt iedereen uit de gevangenis"* with the cause in the same breath: *"ik kan maar 2 bewakers aanstellen"*. The Prison held **two** occupants while its own guard rule divides the day into 8-hour shifts, so full coverage needs **three** guards — 24-hour coverage was unreachable in any player's village, and every prison ran with eight unguarded hours a day (≈34 % escape chance daily; ≈56 % with one guard). Capacity is now four — three guard slots plus the prisoner they hold — and the prisoner cap is derived from the crew the shifts need instead of a hardcoded single reserved slot. Verified: `tsc` clean, the prison suite 14/14 with 3 new tests (including the capacity guard that would have caught this), `npm test -- standard` 247 files / 0 failed. [prison-cannot-seat-its-guard-crew](2026-10-01-prison-cannot-seat-its-guard-crew.md)

- **2026-10-01 -> 2026-10-01** - Reported by the owner as *"the error comes when is save"*, and found in the running game's console as `TypeError: Cannot read properties of null (reading 'exportSave')` from `exportAuthoritativeWorld`, next to the sibling `Worker idle wait timed out`. The export checked the worker host **once**, then awaited `whenIdle()`; the stall detector (`WORKER_STALL_TIMEOUT_MS` = 10 s, the *same* figure as the export timeout, so the two race by construction) can call `fallbackFromWorker` inside that await, which removes the host — and it does **not** bump `sessionGen`, which was all the post-await re-check tested. The host is now captured and re-checked by identity, the shape `queueWorkerImport` in the same file already used. No data loss: the save still persisted the display world, which `fallbackFromWorker` syncs first. **Retracted mid-fix:** the first diagnosis named the null dereference as the whole defect; instrumenting it showed that case is swallowed by the `catch`, and the silently-wrong case is a *replacement* host being read. The regression test pins the replacement case for exactly that reason — a `null` seam cannot tell the broken and fixed paths apart. Verified: `tsc -p tsconfig.vitest.json` exit 0, `tests/gameLoop.test.ts` 27/27, and a negative control (guard weakened, fix reverted) failing with `expected 1 to be +0`. [save-crashes-after-worker-stall](2026-10-01-save-crashes-after-worker-stall.md)

## 2026-10-09

- **2026-10-02 -> 2026-10-09** - Chronicle copy and completion noise, re-measured on a later export of the same colony (`wilderfolk-New-Frontier-chronicle (10)`, **8 038 events**, Y1 D313 → Y3 D183). **Two of the four reproduced exactly:** `Harvest Festival festival began in the village` (both festival writers appended "festival" to a name that can already end in it) and **100 ×** `Short shifts spared N settler(s) that output cost` (missing "from"). **Two had moved on since the report, so its quoted evidence no longer matched the tree:** the shift tail was already `(avg N.Nh worked)` rather than `(N.Nh shifts)`, and the log cap was **20 000**, not 6 000 — but the report's reading of the *number* was right (it is `riseHours / rises`, the mean hours each affected settler worked, 11.0h–24.0h over 21 rows), so it was reworded because `worked` dangled and the head of the sentence claimed the figure described settlers. Completions re-measured at **734 of 8 038 rows (9.1 %)**, 30 identical `Wall completed` on Y2 D104, 44 completions on Y3 D14. **Fix:** the noun leaves both festival templates; `spared … from that output cost`; `(each worked N.Nh on average)`; and `tickBuildingProgress` now tallies completions by label and `logCompletedBuildings` writes **one row per label per day** with the count in the message (`Wall completed ×3`) — the count is typed into the text because the tick-delta merge only carries entries whose id is new. Guards: `tests/dailyEvents.chronicleCopy.test.ts` (new, 15 cases) and `tests/dailyScheduleFatigue.test.ts`, each proven to fail before its fix. `npm run test:types`, `check-docs`, `lint` and the touched suites all pass; `check-comments` still fails on two other workers' test files. **Left open by choice and reported in the report:** the same duplicate-run shape at the placement writer — 251 `X placed` rows, **50 × `School placed`** — and a settler named `Andres Andres` (8 lines, a name-pool defect, not copy). [chronicle-copy-and-completion-noise](2026-10-02-chronicle-copy-and-completion-noise.md)

- **2026-10-08 -> 2026-10-09** - An innkeeper worked all 24 hours of a festival day and fatigue stuck at 100: the owner's own save (`wilderfolk-New-Frontier-Y3-D183`, Year 3 day 903 — 10 taverns, 20 innkeepers, a 17:00–23:00 window, manual staffing) stored `scheduleLastWorkedHours = 24.00` and `scheduleFatigue = 100.0` for all 20 innkeepers. **Fix:** the festival override was removed from `onTavernShift` (innkeeper duty is the configured window; festival opening stays a visitor-service fact), so the same save now credits 6.00 h a day and fatigue recovers 87 → 74 → 61; guards in `tests/prisonFestivalWorkContinuity.test.ts` and `tests/dayCycle.tavern.test.ts`. A regression of [2026-08-22-festival-override-extends-innkeeper-work.md](2026-08-22-festival-override-extends-innkeeper-work.md). [innkeeper-festival-fatigue-regression](2026-10-09-innkeeper-festival-fatigue-regression.md)

- **2026-10-09 -> investigating** - A compact save regenerates different terrain: the owner's `wilderfolk-New-Frontier-Y3-D3` (`_compact: true`) stores seed 6422 / oasis / huge and **no terrain seed**, so after commit `7d87077` added `SIZE_TERRAIN_SEED_OFFSET` the load regenerates a different noise field — **458 water cells of 49 152 (0.93 %)** and **0 of 13** Fishing Spots with water, against **1 526 (3.10 %)** and **13 of 13** under the pre-change rule (the 500 saved overrides are innocent). **No fix applied** — plan and tests are in the report. [compact-save-regenerates-different-terrain](2026-10-09-compact-save-regenerates-different-terrain.md)

- **2026-10-09 -> 2026-10-09** - Reported as *"check the remarriages if dont happen"*, and the measurement says the colony remarries normally: 8 in-game days on the owner's own `wilderfolk-New-Frontier-Y3-D183` (Year 3 day 903, 1643 living player settlers) produced **16 new marriages, 8 of them involving a previously widowed or divorced settler** (2 of the 28 reconstructed widows, 6 of the 65 divorced), against 292 gate-eligible adults. **But one widower was locked out for good:** `#1272 Landon` (age 25, mother of his three children `#1356` absent from the save) was still `relationshipStatus: "expecting"` with no partner and no pregnancy of his own — the same state in the older `wilderfolk-New-Frontier-Y3-D3` (day 723), so it was durable. Conception marks **both** spouses `'expecting'`, but only the mother's delivery clears the father, and death cleanup re-derived the survivor's status only `if (… === 'married')`, so the first death stranded him; `isEligibleToCourt` accepts `'single'` only, so he could never court again. **Fix:** one `statusAfterMarriageEnd(entity)` derived from the settler's own `pregnant` flag, applied in `finalizeHumanDeath`, `reconcileFamilyReferencesAfterRemoval` and `reconcileOrphanedMarriages` (which now asks the status-first question, so existing saves heal on the next tick). Verified on the owner's save: before any tick `status=expecting, isEligibleToCourt=false [status=expecting]`; after tick 1 `status=single, isEligibleToCourt=true []`; identical after tick 2; the 93 watched widowed/divorced settlers had 0 status changes. `tests/courtship.exclusivity.test.ts` 4 new cases (2 failed before, 16/16 after), the death-cleanup blast radius 6 files / 41 tests green, `npm run test:types` clean. [widower-locked-out-of-courtship](2026-10-09-widower-locked-out-of-courtship.md) Follow-up PR #231 separates pregnancy from marital status; verification pending.

- **2026-10-09 -> 2026-10-09** - The Wildkin is meant to be the apex of the wildlife ladder (*"well it was ment to be at top of the ladder"*) and half human (*"it shoult be logged where it is because its half human half animal"*), but shipped as a large grazer: `energyGain: { grass: 45 }`, `huntRange: 0`, `fleeRange: 100 * MAP_SCALE`, absent from every predator owner (`isWildlifePredator`, `HUNT_PREY_TYPES`, `huntPreyKind`, the scent and prey sets) while counted three times on the prey side, and billed as grass demand in `getGrazingPressureReport`. **Two corrections to the brief, measured:** its sprite is `/sprites/deer.png`, not the wolf's (`speciesConfig.ts:210`, `ASSET_REGISTER.md:49`) — so it wears the Deer's exact visual identity — and the family tree cannot show it at all (`familyTree.ts:222` filters to living Humans, and the birth writes no `childrenIds`, so `tests/humanLifecycle.test.ts:211` asserts the link is absent). On the owner's own re-saved `wilderfolk-New-Frontier-Y3-D183` (tick 65 016 / year 2 day 183) there are **0 Wildkin of 2 300 entities**, `wildkin: 0` in `wildlifeCounts`, and **one** Wildkin line in all 8 038 chronicle entries: `[Y1 D79] [birth] Janet gave birth to a Wildkin`, no sighting, no death; Janet (`id 1336`) lists 8 human children and not this one. **Fix:** diet/role now match the wolf's shape (`energyGain: { deer: 500, rabbit: 200 }`, `fleeRange: 0`, `huntRange: 350 * MAP_SCALE`), the grazer demand entry is gone (the `wildkinCount` field stays), and a new owner (`wildkinChronicle.ts`) chronicles birth, first sighting at the settlement and death, each with a place named from existing vocabulary — the generator's biome name, the first completed player building as anchor, and a named distance band plus compass sector, never bare coordinates. **Deliberately not done:** no hunting AI (adding it to the existing predator owners is a 5-line follow-up, listed in the report) and no new sprite (none exists; the exact drop-in requirements are in the report). **The fix exposes a design decision:** with no hunt path the creature now starves in ~4 days (measured 141 → 82 → 23 → dead over 4 colony days; 177 energy/day against 200 spawn energy), which is why the reward for the owner is the follow-up, not the diet swap. Tests: `tests/wildkin.apexRole.test.ts` 8 new cases plus 4 extended suites, each failing before its change (4 failed / 6 passed on the role revert; 3 failed / 10 passed on the chronicle revert) and 15/15 after; `check-comments`, `lint`, `build` and `tsc -p tsconfig.app.json` clean; 360-day seed-12345 run `colony=healthy` with 0 invariant violations and 0 Wildkin lines in the trace. also whole-suite (`npm test -- unit`): the concurrent failures move between runs and none is in this diff (isolated re-runs green); the A12 duplication guard caught one real second owner — `biomeNameAt` now calls `spatialGrid.gridCellAxis`, 15/15. `npm run test:types` is blocked by a pre-existing concurrent edit in the off-limits `rivalEvents.ts`. [wildkin-apex-role-and-chronicle](2026-10-09-wildkin-apex-role-and-chronicle.md)

- **2026-10-09 -> 2026-10-09** - *"i noticed i have alot of masters in farming +100"*: a census of the owner's own `wilderfolk-New-Frontier-Y3-D183.TXT` (Year 3, day 903, read from the stored entity fields) found farmer **112 holders / 12 at 100 / mean 25.3** against lumberjack 11.1, miner 4.4, merchant 6.6, blacksmith 3.0, hunter 2.0 and teacher **0.4** — and only **44 of 1055** job-holders master-eligible (≥ 40), which is why only **28 of 608** juveniles could ever be apprenticed. Every store in that save sits at exactly its cap (`wood 13200/13200, stone 7700/7700, food 14800/14800, gold 20000/20000, iron 1800/1800`), and every trade credit sat behind the storage clamp (`dailyBuildingEconomy.ts:523`, `:826`, `:980` — `added > 0` / headroom), so a refused harvest paid the crew **0**: only food and wood kept moving, and civic posts (teacher, priest, guard, soldier) had no credit path at all. **Fix:** skill is paid for the shift, not the goods — `skills.rewardBuildingWork` at `WORK_SKILL_PER_SHIFT` (0.2) on a daily cadence, for **every** staffing post (`WORK_SKILL_BUILDING_TYPES` is derived from `BUILDING_JOB_TYPES`), wired at `dailyBuildingEconomy.ts:491`, plus the same shift credit for a construction crew's own trade (`:269`); the accepted-goods credit stays as the bonus it is, and soldier/doctor/hotelier/hunter special paths stay as events on top. Measured on a seeded control colony at 720 days: **12 of 14 trades at skill 100**, against only the producing trades moving before. `tests/workSkillAttribution.accrual.test.ts` (6 cases, 5 red before the fix). In the same pass the election merit weighting the owner flagged (`Σ skills × 2` was 94 % of a 213-point leader) was rebalanced so experience, service, community and title together reach about one capped trade skill and a scandal costs −4 — skill falls to 65–71 % of the top-10 score. [skills-frozen-when-stores-full](2026-10-09-skills-frozen-when-stores-full.md)

- **2026-10-09 -> 2026-10-09** - *"the many wolf attacks are bit much"*, then *"a hunter with 100 skill should also get less change to get killed"*: the Hunting Spot fight-back is one flat roll per staffed spot per production day, fired on **35 % of wolf hunts**, and the owner's chronicle export holds **1 162 attack lines** (1 049 bitten, 113 mauled) against **13 bagged wolves** in 544 days — **1.89/day across Y2** and **2.73/day in Y3**. The naive `38 staffed spots × 0.35 = 13/day` is 4× the measurement, and the gap is not a partial log (8 038 entries, under the 20 000 cap): the roll only happens when a wolf is the spot's selected target, which the instrumented denominator puts at **100 of 360 staffed spot-days (27.8 %)** on the owner's own save — 4–9 wolves alive, 350 px of eyes, +160 px wolf penalty — so 100 × 0.35 = 35 ≈ the **36** observed. **Fix:** `HUNTING_FIGHT_BACK_CHANCE` 0.35 → **0.1**, and the fatal band now scales with the hunter's trade — `huntingFightBackKillChance(skill)` linear from the owner's 5 % at skill 0 down to **1 %** at skill 100 (floor 0.2), injury band unchanged above it so a saved roll becomes a mauling (the fate function takes a named `{ skill }`, because a bare number let `array.map(huntingFightBackFate)` feed the index in as skill). Same save, same 12 days: **3.00 → 0.83 attacks/day (36 → 10, −72 %)**, implied fight-back chance 0.360 → **0.104**; per year ~1 080 → ~300 attacks, ~52 → ~15 fatal bites untrained (11 → 3 at skill 100), ~115 → ~33 maulings, ~1 080 → ~300 hunting spot-days with the day's hunt cancelled. Also measured and reported, not changed: **0 of 100 wolf hunts were ever in kill reach** (`foughtBack` never tests `inReach`, so the wolf bites from up to 700 px while the hunter walks), no settler combat strength, armour or `predator_block` research reaches the fight-back at all, and hunting depletes nothing (breeding is pro-natalist — `capacityFactor` plus a 1.55× scarcity boost). The mitigation barely shows yet: the owner's hunters average 2.0 skill. Guards: `tests/huntingFightBack.fate.test.ts` 4 new cases (3 red before the change); `npm run test:types`, `lint` and `audit:deps` clean, 12 wolf/hunting/combat suites 95/95; the producers harness raises no Hunting Spot and logs 0 wolf lines in 200 days (coverage gap — the evidence is the owner's save). [wolf-attacks-too-frequent](2026-10-09-wolf-attacks-too-frequent.md)

# Bug tracker — master 130 (session)

Companion to `WORKER_AUDIT.md`, which holds the root cause, drift timeline,
fixes with code, retractions, open questions and suggested tests. This file
holds only the list.

Counts: **0 × P0 · 0 × P1 · 0 × P2 · 0 × P3**

Paths are relative to **`src/game/`**.

## The list

| # | P | File(s) | Issue | Fix | Status |
|---|---|---|---|---|---|
| 1 | **P0** | `gameTypes.ts` · `worldRuntimeCaches.ts` · `simWorker/GameWorkerHost.ts` · `buildingActions.ts` · `simWorker/commands.ts` | **Latent, not crashing.** `structuredClone` / `postMessage` strip the seven class-typed `WorldState` fields (`gameTypes.ts` 902–918) and `invalidateWorldRuntimeCaches` is never called before a world crosses the thread boundary. **The demolish crash this produced is already fixed** — remaining risk is the six fields with no guard, above all `roadAvoidance` (#20) | Call `invalidateWorldRuntimeCaches(world)` before every world-bearing `postMessage` [Proof: GameWorkerHost.ts:queueFullWorldUpload] | **FIXED** |
| 2 | **P0** | `simWorker/GameWorkerHost.ts` · `simBuffers/simDelta.ts` | `metaBySlot: delta.renderMetaBySlot ?? []` returns an **empty array**, not undefined. Command deltas are `headless: true`, so nameplates, chat bubbles and skills vanish after every command | Pass `undefined`, or pack the sidecar for the command path [Proof: GameWorkerHost.ts:buildRender returns undefined] | **FIXED** |
| 3 | **P0** | `simBuffers/renderSoAEntities.ts` · `simWorker/GameWorkerHost.ts` | Same line kills the bucket cache: `?? []` allocates a new array every tick, and the cache tests `cachedMetaBySlot === metaBySlot` by reference — so it never hits. Full shim rebuild + 3 sorts every frame | Fixed by #2 | **FIXED** |
| 4 | **P1** | `simWorker/GameWorkerHost.ts` | `Worker failed to start: unknown error`. Host *does* read `event.message`, so an empty message means **script load failure** (404 / chunk), not a module throw — but `event.filename` / `lineno` / `colno` are discarded | Add them to the reject message [Proof: GameWorkerHost.ts:onError includes colno] | **FIXED** |
| 5 | **P1** | `simWorker/commands.ts` | `setBuildingStaffingMode` missing from `WORKER_COMMAND_OPS` — silently rejected. Four-way check: union ✓ import ✓ validator ✓ dispatch ✓, gate set ✗. Op added 0.6.3 (Aug 25); gate set built 0.5.0 (Jul 30) | Add to set + `Exclude<>` exhaustiveness guard [Proof: commands.ts:WORKER_COMMAND_OPS + _EXHAUSTIVE_CHECK] | **FIXED** |
| 6 | **P1** | `simWorker/commands.ts` | `[WorkerCommand] Invalid command` logs the object but not the `op` or which rule failed. ×15+ in the live log, undiagnosable | Log `cmd.op` and the failing rule [Proof: commands.ts:isWorkerCommand logs op] | **FIXED** |
| 7 | **P1** | `simWorker/gameWorker.node.ts` | Node adapter dropped its message queue — `messageHandler?.()` is null until `await import('./gameWorker.ts')` resolves, so `init` can be **silently dropped** | Restore `queuedMessages` [Proof: gameWorker.node.ts:queuedMessages restored] | **FIXED** |
| 8 | **P2** | `simWorker/commands.ts` · `simBuffers/simDelta.ts` | `safeExtractCommandDelta`'s catch block is byte-identical to `extractCommandDelta`'s body — if extraction throws once it throws again, and the second throw escapes the function whose only job is being the failure-proof fallback | Return a minimal empty delta instead [Proof: commands.ts:safeExtractCommandDelta returns empty delta] | **FIXED** |
| 9 | **P2** | `gameLoop.ts` | `stop()` calls `listeners.clear()` — StrictMode subscribe→stop→start loses the subscription silently | Don't clear, or document the contract [Proof: gameLoop.ts:stop() does not clear listeners] | **FIXED** |
| 10 | **P2** | `gameLoop.ts` · `viewState.ts` · `renderSnapshot.ts` | Dropped the `e.alive` check (`!= null` instead). `applySimTickDelta` sets `world.entities = delta.aliveEntities`, so worker mode is clean — main-thread fallback leaves corpses selected. **Three sites, not one** | `!= null` → `?.alive === true` [Proof: gameLoop.ts/viewState.ts/renderSnapshot.ts check ent.alive] | **FIXED** |
| 11 | **P2** | `gameLoop.ts` · `simWorker/commands.ts` | `applyAction(closure)` logs `console.error` then returns without mutating — silently no-ops under the worker, and still compiles | Migrate call sites to `applyCommand` | **WONT-FIX (by design)** |
| 12 | **P2** | `buildingActions.ts` · `simWorker/commands.ts` | Three inconsistent mutation conventions: `recruitSettler` clones the whole world, `deliverVisitorQuest` mutates in place, `startGuidedCampaign` clones | Pick one. In-place is correct (worker is sole authority) and avoids a full-world deep clone per click [Proof: buildingActions.ts:recruitSettler mutates in place] | **FIXED** |
| 13 | **P3** | `simWorker/protocol.ts` · `simWorker/commands.ts` · `simFocus.ts` · `simBuffers/simDelta.ts` | Opaque protocol types shadow the real ones — `WorkerCommand = {proto:1; op:string}`, `SimTickDelta = unknown`, and a local `SimulationFocus` redefined instead of imported. No wire-level type checking | Rename to `WorkerCommandEnvelope` / `SimTickDeltaPayload` [Proof: protocol.ts:WorkerCommandEnvelope/SimTickDeltaPayload] | **FIXED** |
| 14 | **P3** | `simWorker/commands.ts` · `buildingRotation.ts` | `isBuildingRotation` accepts only `0` and `90` | Verify `BuildingRotation`; if 180/270 valid, same silent-rejection path as #5 [Proof: commands.ts:isBuildingRotation accepts 0/90/180/270] | **FIXED** |
| 15 | **P3** | `simBuffers/entityRenderMeta.ts` | `buildRenderEntityShim(): Entity` fabricates fields (`energy:0, age:0, speed:1`) and omits others (`job`, `occupation`, `pregnancyProgress`) while claiming the full `Entity` type | Return a narrower `RenderEntity` type [Proof: entityRenderMeta.ts:RenderEntity type exists] | **FIXED** |
| 16 | **P3** | `simBuffers/entityRenderMeta.ts` | `packEntityRenderMeta` aliases `skills` — reference, not copy (while the shim correctly does `{ ...meta.skills }`) | `{ ...entity.skills }` [Proof: entityRenderMeta.ts:skills copied] | **FIXED** |
| 17 | **P3** | `simBuffers/entityRenderMeta.ts` | `tamedBy: -1` sentinel loses the owner id — the flag only encodes `!= null`, so taming links that match on owner id never resolve | Store the real id in the sidecar [Proof: entityRenderMeta.ts:tamedBy uses real id] | **FIXED** |
| 18 | **P3** | `simWorker/simPrep.ts` | ~~Shallow copy, rollback a no-op~~ **Partly fixed.** Collections are now cloned (`[...state.entities]`, `{ ...state.resources }`, `structuredClone` for two fields) so array membership and scalars genuinely roll back. Still shallow at the **element** level — entity/building objects are shared, so `entity.x` / `building.occupants.push` survive. Source comment says "Shallow-clone" and is accurate | Accept as a documented tradeoff; deep-cloning 1500 entities per tick costs more than the failure it guards | **DOCUMENTED** |
| 19 | **P3** | `simWorker/protocol.ts` · `simWorker/gameWorker.ts` | `syncSimPrep` is dead — `GameWorkerHost` never sends it | Remove from protocol + worker [Proof: protocol.ts/gameWorker.ts:syncSimPrep removed] | **FIXED** |
| 20 | **P1** | `gameTypes.ts` · `spatialGrid.ts` (unconfirmed) | `roadAvoidance` is the one class-typed field with **no `instanceof` guard and no env gate**. `adjacency` is protected by `ensureAdjacencyIndex`; `scentGrid` and the four spatial grids are env-gated. Road demolish touches it — the same action that produced the adjacency crash | Grep first: `findstr /i /s "roadAvoidance" *.ts`. If it is a class, mirror the `ensureAdjacencyIndex` pattern [Proof: gameTick.ts:roadAvoidance guard with typeof check] | **FIXED** |

## Files touched, ranked

| File | Bugs |
|---|---|
| `simWorker/commands.ts` | #5, #6, #8, #11, #12, #13, #14 |
| `simWorker/GameWorkerHost.ts` | #1, #2, #3, #4 |
| `gameLoop.ts` | #9, #10, #11 |
| `simBuffers/entityRenderMeta.ts` | #15, #16, #17 |
| `simWorker/protocol.ts` | #13, #19 |
| `simBuffers/renderSoAEntities.ts` | #3 |
| `simBuffers/simDelta.ts` | #2, #8 |
| `gameWorker.node.ts` | #7 |
| `worldRuntimeCaches.ts` | #1 |
| `buildingActions.ts` | #1, #12 |
| `viewState.ts` / `renderSnapshot.ts` | #10 |
| `adjacencyIndex.ts` | *(source of the guard that fixed the crash — no open bugs)* |
| `gameTick.ts` | #20 (already fixed) |

`commands.ts` and `GameWorkerHost.ts` between them carry 11 of the 20.

## Fix order

1. **#20** — grep `roadAvoidance` first; it is the one place the original crash could still be live.
2. **#4** — surface `event.filename`. Nothing is diagnosable until "unknown error" has a URL attached.
3. **#5** — `setBuildingStaffingMode` + `Exclude<>` exhaustiveness guard.
4. **#2 / #3** — meta sidecar (also a real per-frame perf win).
5. **#6** — log the failing `op`.
6. **#7** — Node adapter queue.
7. Delete `src/game/gameworker.ts`; apply #10 to `gameLoop.ts` only.

## Three one-liners worth more than the rest

Every failure path in this system is silent. These make the worker boundary fail visibly:

```ts
reject(new Error(`Worker failed to start: ${event.message} @ ${event.filename}:${event.lineno}:${event.colno}`));
console.warn('[WorkerCommand] Invalid command', cmd.op);
if (!isWorkerCommand(cmd)) throw new Error(`Unknown op ${cmd.op}`);
```


**Private · gitignored · not for GitHub**  
Index → [README.md](./README.md) · Open gaps → [OPEN_PROBLEMS.md](./OPEN_PROBLEMS.md)

**Source:** User master table (14 files, 130 items) + batches A–V below + [`bug_audit.md`](../../bug_audit.md).  
**Legend:** `fixed` | `partial` | `open` | `wontfix` | `info`  
**Last updated:** 2026-08-18 (Batch EQ — v0.6.1 stability session)

## Progress summary

| Status | Count | Notes |
|--------|------:|-------|
| fixed | **500s+** | +EJ-1..12; full EK agent tables; EI cycle breaks (playerHuman, entityFactory, rivalPeace, leaf imports) |
| partial | 0 | — |
| open | **0 functional + residual barrel hygiene** | ~0–3 hub notes only; EI multi-node mostly fixed/mitigated; remaining risk is `gameEngine` barrel re-exports, not player bugs |
| info | ~28 | landscape deferred; harness nits |
| **Total** | **~580** | see Batch EK |

### Batch index

| Batch | Items | Theme |
|-------|------:|-------|
| A | 8 | dayCycle, challenges, combat, moon, building preview |
| B | 22 | sprites, festival, forge, exports, worker sync, low-severity hygiene |
| C | 20 | lifeSimulation, worldEvents, stats, UI workforce, renderer |
| D | 17 | simBuffers — render SoA, simDelta, worker sync |
| E | 15 | simWorker — gameWorker, GameWorkerHost, commands, protocol |
| F | 12 | UI components — forge, build catalog, header, combat log, tutorials, menu |
| G | 10 | gameEngine, groupEvents, lifeSimulation, dayCycle, humanChat, App, gameTypes |
| H | 9 | renderer.ts — caches, grid, glow cull, walk threshold, SoA shims |
| I | 9 | marriage widow, Moon Howler partner lookup, pairwise sim hotspots, social test ids |
| J | 3 | werewolf-form killHuman, test:types hygiene, CHANGELOG doc accuracy |
| K | 6 | Renffr omen canvas stack, subtitle centering, `isPlayerHuman` semantics, seeded RNG, shuffle rename |
| L | 6 | Manual save silent fail, auto-save paused gate, load disabled after auto-save, worker export hang |
| M | 4 | `structuredClone` strips spatial grid methods; 10-year sim `grid.rebuild` crash |
| N | 7 | Moon Howler 14-day transform cycle, Church cure timing, full-moon scheduling |
| O | 3 | Orphaned marriages after entity prune; vitest dialogue-bank parallel race; prison integration flake |
| P | 3 | Caught-affair divorce blocked after prison teleport; wife-only divorce copy; gender-neutral `dissolveMarriage` |
| Q | 15 | dayCycle housing/werewolf sync; taming UX; challenge progress; forge crash; tutorial clone; wall strip unlock; perf + rival overlap — **fixed** |
| R | 6 | Renffr omen NL audit — cross-ref Batch K (canvas stack, subtitle, RNG, shuffle); **fixed** |
| S | 17 | App.tsx + panels NL audit — stale closures, bigNews dismiss, click refs, panel crashes, save race — **fixed** |
| T | 87 | [`bug_audit.md`](../../bug_audit.md) full import — **68 fixed**, 19 info, 0 partial |
| U | 14 | gameEngine/education/worker — **11 fixed**, 3 info |
| V | 15 | simBuffers/render SoA — **fixed** |
| W | 12 | simWorker protocol — **fixed** |
| X | 1 | storyEvents import cycle broke election-gossip mock — **fixed** (leaf resourceUtils import) |
| AP | 8 | App.tsx render perf — useMemo/callbacks, idle worker memo, audio guard, bigNews dismiss, `getBuildingConfig` — **fixed** |
| AA | 7 | Spatial grid layout reuse — `mapWidth`/`mapHeight`/`cellSize`; grass bypass; `RoadAvoidanceIndex`; tree stamp — **fixed** |
| AB | 9 | `tickQueries` population double-count + metrics narrow-phase + residence index — **fixed** |
| AC | 5 | `tickQueries` grid/fallback metrics parity + absorbed-id guards + `getHousemates` type check — **fixed** |
| AD | 8 | `viewState.ts` camera sanitize waste, save deserialization, `resolveEntity` O(n), merge state loss — **fixed** |
| AE | 6 | `populationGrowth.ts` paused/detail mismatch, cap copy, pop validation, scan cache, food guard — **fixed** |
| AF | 10 | simWorker — command validation, headless command delta, tick rollback, host counters, simPrep clone — **fixed** |
| EA | 7 | Engine audit — road avoidance stamp, repair workers, grass bounds, worker import race, proximity cleanup — **fixed** |
| EB | 7 | Playtest Jul 8 — scrambled terrain, sim build stall, HUD dismiss, Windows emoji `?` — **fixed** (EB-6 → EC-1 closed) |
| EC | 7 | Live playtest Jul 8 PM — dismiss / music / Market trade gate — **fixed** 2026-07-30 |
| ED | 5 | Playtest Jul 8 night — banners, auto-staff, chat, immigrant age — **fixed** 2026-07-30 |
| EG | 16 | Post-refactor runtime/lint pass — TICKS_PER_DAY TDZ chain, restored deleted modules, v0.5.0 roadmap features, lint clean — **fixed** |
| EH | 4 | Sidebar UI rehaul + audio concurrency + hunting-spot sprite — **fixed** (EH-4 preload typo 2026-07-30) |
| EI | 20 | Import-cycle cleanup — small fixed + multi-node largely **fixed/mitigated** (playerHuman, entityFactory, rivalPeace, leaf imports); residual barrel hygiene optional |
| EJ | 12 | Dual agent bug-hunt 2026-07-30 — day-length/ceremony/hotkeys/UI/migrate (see Batch EJ) |
| EK | 70+ | Parallel big-file sim audit 2026-07-30 — groupEvents, workforce, moon, frontier, dayCycle, lifeSim, gameTypes — **fixed** (G7 casing 2026-07-30) |
| EL | 1 | Rivers never form / render as land — greedy descent died on spiky noise; carved channels now water — **fixed** 2026-08-06 (see Batch EL) |
| EO | 2 | Cadence audit 2026-08-15 — election gossip double-fire on ceremony day boundaries + entity-by-type index built 3×/tick (see Batch EO) — **fixed** |
| EP | 2 | River feel 2026-08-16 — rivers carve whole-tile 3–5-wide water bands (no thin stream stroke); coastal & riverlands presets get river sources via preset-aware peaks (see Batch EP) — **fixed** |

**Annex (full tables):** [BATCH_T_AUDIT.md](./BATCH_T_AUDIT.md) · [BATCH_U_AUDIT.md](./BATCH_U_AUDIT.md) · [BATCH_V_AUDIT.md](./BATCH_V_AUDIT.md) · [BATCH_W_AUDIT.md](./BATCH_W_AUDIT.md)

---

## Batch EL — world-gen rivers (2026-08-06) **fixed**

**Files:** `terrainGen.ts` (+ regression `terrainGen.riverGeneration.test.ts`)  \
**Legend:** `fixed` | `open` | `info` · Sev 🔴 High · 🟠 Med · 🟡 Low

| # | Sev | Bug | Status | Fix |
|---|-----|-----|--------|-----|
| EL-1 | 🟠 | Rivers never form: `map.rivers` empty on every preset; river tiles render as land (greedy per-tile descent hit a local minimum within 1–2 tiles on spiky noise; even when traced, elevation never dropped below the strict River threshold) | **fixed** | rivers follow a 7×7 smoothed elevation gradient + basin-bypass fallback; carved channels forced to `TerrainType.River` regardless of elevation; source peak cell stays land |

---

## Batch EM — playtest Aug 6: selection, build hints, hospital, visitors (2026-08-06) **fixed**

**Files:** `useCanvasInteractions.ts` · `preferences.ts` · `App.tsx` · `BuildCatalogPanel.tsx` · `lifeSimulation.ts` · `tickLayerDaily.ts` · `huntvisuals.ts` usage · `groupEvents.ts` · `simEffects.ts` · `gameTypes.ts` (+ changelog)
**Legend:** `fixed` | `open` | `info` · Sev 🔴 High · 🟠 Med · 🟡 Low

| # | Sev | Bug / ask | Status | Fix |
|---|-----|-----------|--------|-----|
| EM-1 | 🟠 | Clicking a citizen always selects grass instead (hit-test iterated all entities in array order; grass spawned first with a 10.8px radius won before the human ellipse) | **fixed** | grass/trees are skipped entirely in the click loop — only humans, wildlife, wildkin selectable (`1bd4446`) |
| EM-2 | 🟡 | "Placing X · keep clicking…" hint nagged on every building | **fixed** | once-ever via `localStorage` (`preferences.ts`), respects tutorials-off (`ae84f7b`, `1f41d54`) |
| EM-3 | 🟠 | Eco metrics (pollution/health/biodiversity) computed 18×/day — pure waste | **fixed** | moved to daily layer, computed once before valley stage (`f02da05`) |
| EM-4 | 🟠 | Hospital had no purpose: pregnant/employed settlers never visited during work hours (`!onJobShift` + `workplace == null` gates) | **fixed** | `needsMedicalCare` settlers may walk to the ward and be treated on arrival during work hours (`008b2a8`) |
| EM-5 | 🟡 | Arrow-flight FX existed but only fired from Hunting Spots — free-roam hunts had no visual | **fixed** | `addHuntVisual` on free-roam kill path in `lifeSimulation` (`a8a4c16`) |
| EM-6 | 🟡 | New immigrants only got floating text, no header notification | **fixed** | `addNotification` with camera focus on arrival (`a8a4c16`) |
| EM-7 | 🟠 | Visitors felt useless/chaotic — intent hidden: no guidance on arrival, camp actions buried in inspector | **fixed** | arrival toast names the action + clicking selects the camp and opens inspector (`campKey` on `GameNotification`); first visitors moved day 3–7 → 7–14 (`e1a6d8c`) |
| EM-8 | 🟡 | Build menu: switching from one building tool to another reportedly needs a right-click first (user repro pending) | **fixed** | **reopened 2026-08-16** — earlier close was premature; user reproduced it live. Root cause: `BuildCatalogPanel` pinned the visible category to the *selected* type (`activeCategory = selected != null ? categoryFor(selected) : manual`), so while a build was selected the category tabs ignored clicks and you could only re-select the same category. Fix: tabs always follow manual navigation; a changed selection jumps the tab (adjust-state-during-render, no effect) — `123da89`, **player-confirmed 2026-08-16** |
| EN-1 | 🔴 | v0.5.3 saves rejected on load — `COMPATIBLE_SAVE_VERSIONS` missed `0.5.3`; save made in the current build could never load (colony lost on refresh) | **fixed** | `2fa015d` — gate accepts current version; regression test pins `GAME_VERSION` ∈ compatible list for every future bump |
| EN-2 | 🟠 | `commands.validation.test.ts` sat in `src/` outside vitest's `tests/**` include — 3 regression tests (forge/trade validator parity) silently never ran | **fixed** | `2fa015d` — moved to `tests/`, imports fixed; knip unused-file flag cleared |
| EN-3 | 🟢 | Multi-select primary/array desync — when the selected primary died, `selectedEntityId` went null while `selectedEntityIds` kept the rest | **fixed** | `2fa015d` — `pruneStaleSelection` re-derives the primary from the filtered array |

---

## Batch EO — cadence audit: double ticks & redundant index builds (2026-08-15) **fixed**

**Origin:** tick-cadence audit (bug-hunter scan) for double-running / over-running systems. Host loop + all 4 layers verified clean (disjoint call sets, correct gates); two real issues found. Also: weather consequences (3.4) shipped as a feature, not a bug.

| # | Sev | Bug | Status | Fix |
|---|-----|-----|--------|-----|
| EO-1 | 🟡 | **Election gossip fired twice on ceremony day boundaries** — daily layer (`tickStaticDaily`) rolled `tickElectionGossip` every day AND the ceremony's tick gates (`tick % 18` / `% 24` in `tickElectionCeremony`) rolled again; since 72 % 18 = 0 and 72 % 24 = 0, the boundary tick got two gossip rolls during gossip/tension phases | **fixed** | daily layer skips gossip while `state.electionCeremony` is active (ceremony gates already cover it); regression `tests/electionGossip.dedup.test.ts` pins the call count (`4245c72`) |
| EO-2 | 🟠 | **Entity-by-type index built 3× per tick** — `gameTick` built `byType` twice (tick start + end-of-tick `state.entityByType`) plus `gameLoop` `catalog.rebuild(world.entities)` every tick; ~2,800 entities → O(3n) bucket churn/tick | **fixed** | per-world WeakMap keeps identity-stable buckets; no-change ticks (no births/deaths/type-changes) reuse the tick-start `byType` and the catalog rebuilds only on identity change (`0b5f397`); P0 GC forensics (`f8f01b4`) showed allocations are not the superlinear tail (forced gc() is slower), so this stays a modest safe win — see `docs/plans/2026-08-08-entity-capacity-perf-plan.md` §6 |

### bug-hunter scan artifacts (2026-08-15) — folded into EO, directory removed

The `.bug-hunter/` scan output (hunter-findings + referee verdicts, both **REAL BUG**) is folded into this batch so no bug lives outside the tracker:

| bugId | Sev | Finding | Verdict | Mapped to |
|-------|-----|---------|---------|-----------|
| BUG-1 | 🟡 Low | `tickElectionGossip` fires twice on day-boundary ticks during an election ceremony's gossip/tension phases (72 % 18 = 0 and 72 % 24 = 0; no once-per-day guard) — `villageLeadership.ts:706-710`, callers `tickLayerDaily.ts:258` + `tickElectionCeremony` | REAL BUG (conf 82) | **EO-1** (fixed `4245c72`) |
| BUG-2 | 🟠 Medium | Entity-by-type index (12+ bucket arrays) built 3×/tick on the main-thread path — `gameTick.ts:115` (layers), `gameTick.ts:270` (`state.entityByType`), `gameLoop.ts:606` (`catalog.rebuild`) | REAL BUG (conf 90) | **EO-2** (fixed `0b5f397`) |

`.bug-hunter/` (hunter-findings.json, referee.json, triage.json) deleted 2026-08-17 after folding — all findings live here.

---

## Batch EP — rivers read as rivers (2026-08-16) **fixed**

**Origin:** playtest feedback — rivers looked like thin 1-tile streams ("a river should take the whole tile, it should look like a real river"). Two real issues: the carve was mostly 1 tile wide with a bright centerline stroke on top, and two presets never spawned rivers at all.
**Files:** `terrainGen.ts` · `terrainLayer.ts` (bakeTerrainDecor)

| # | Sev | Bug | Status | Fix |
|---|-----|-----|--------|-----|
| EP-1 | 🟠 | **Rivers render as 1-tile threads with a thin bright "stream" stroke** — the carve claimed only low orthogonal neighbours (+0.05 above water level) so most channels were 1 tile wide, and `bakeTerrainDecor` drew a 3.5px blue vein + highlight over the water | **fixed** | channel claims low **orthogonal + diagonal** neighbours (+0.08 above water level) → whole-tile water band **3–5 tiles across** (wider at confluences); the thin strokes replaced by a single faint 2px depth line; painted atlas water + painted shores carry the look (`6671281`) |
| EP-2 | 🟠 | **Coastal & Riverlands presets never spawn rivers** — river sources required an absolute peak elevation > 70, but low-elevation presets max out around 55–70 (coastal avg ~60), so most seeds had zero rivers | **fixed** | peak threshold = `max(48, 70% of the preset's reachable elevation (bias × scale))` — coastal 6/8 seeds, riverlands 7/8, land presets 8/8 (`2e5a076`) |

**Verified:** headless sweep across 6 presets × 8 seeds — avg per-tile river width 2.4–3.6 tiles; `terrainGen.riverGeneration.test.ts` green; 150 tests, tsc, lint green. **New maps only** (world-gen carve).

---

## Batch EK — parallel big-file sim audit (2026-07-30) **fixed**

**Method:** explore agents on non-overlapping scopes (biggest files first).  
**Day length:** 72 ticks/day (`TICKS_PER_HOUR=3`).  
**Legend:** `fixed` | `open` | `info` · Sev 🔴 High · 🟠 Med · 🟡 Low · **Status:** all agent sections closed 2026-07-30

### Agents / scopes

| Agent | Files |
|-------|--------|
| EK-A | `groupEvents.ts`, `factionWander.ts` |
| EK-B | `buildingActions.ts`, `workforce.ts` |
| EK-C | `moonHowler.ts`, death paths, `saveLoad` migrate |
| EK-D | `frontierCombat.ts`, `tickLayerDaily.ts`, hunt slices |
| EK-E | `dayCycle.ts`, `dayCycleConstants.ts` |
| EK-F | `lifeSimulation.ts` (full) |
| EK-G | `gameTypes.ts` |

### Already fixed this session (do not re-open)

| # | Sev | Bug | Status | Fix |
|---|-----|-----|--------|-----|
| EK-FIX-1 | 🔴 | Ambient/visitor chat 3× spam after day stretch | **fixed** | `* PER_TICK_RATE_SCALE` |
| EK-FIX-2 | 🔴 | Off-screen human throttle still 8 ticks | **fixed** | 24 (= 8 clock hours) |
| EK-FIX-3 | 🔴 | Free-roam hunt any faction / flat food | **fixed** | player-only; hunter vs starve; deer>rabbit; valley mult |
| EK-FIX-4 | 🔴 | Hunting Spot first entity in array | **fixed** | closest prey; carcass mult |
| EK-FIX-5 | 🔴 | Visitor/rival poach tamed deer | **fixed** | `tamedBy == null` + `killWildGameForPoach` |
| EK-FIX-6 | 🔴 | Odd-id prey never fled (`tick+id)%2`) | **fixed** | flee every wildlife pulse |
| EK-FIX-7 | 🔴 | Tamed assist kills tamed stock | **fixed** | `isValidHuntPrey` |
| EK-FIX-8 | 🔴 | Exorcism every 2 **ticks** not hours | **fixed** | × `TICKS_PER_HOUR` |
| EK-FIX-9 | 🔴 | Priest death partial cleanup | **fixed** | `killHuman` |
| EK-FIX-10 | 🔴 | Failed outgoing raid never strike-back | **fixed** | queue before cooldown |
| EK-FIX-11 | 🟠 | Rebalance strips Barracks/Prison guards | **fixed** | exclude manual-staff donors |
| EK-FIX-12 | 🟠 | Hunt Spot kills when stores full | **fixed** | kill only if meat stored |
| EK-FIX-13 | 🟠 | Wildlife wander under-fires on systems layer | **fixed** | `1-(1-p)**step` |
| EK-FIX-14 | 🟠 | `markWildlifeDead` used undefined `state` | **fixed** | pass `tick` |
| EK-FIX-15 | 🟡 | `isNearResidence` only array scan | **fixed** | Map path |

---

### EK-A — groupEvents / factionWander (**fixed**)

| # | Sev | Bug | Status | Notes |
|---|-----|-----|--------|-------|
| EK-A1 | 🔴 | Refugee admit **spawns new** humans; does not convert camp; sterile `reproductionCooldown=9999` | **fixed** | Convert camp members; clear groupId/cooldown |
| EK-A2 | 🟠 | Turn-away only zeros `daysLeft`; visitors linger until daily tick |**fixed** | exclude isOnConstructionCrew + alive/pregnant gates  | despawn immediately |
| EK-A3 | 🟡 | Hunter talk says “today” but lasts whole visit |**fixed** | assignMissingWorkers on release  | copy or day gate |
| EK-A4 | 🟡 | `visitorGroups.find` per visitor wander tick |**fixed** | HuntingSpot (+ tavern/hotel) on priority lists  | pass group / Map |
| EK-A5 | 🟡 | Admitted settlers keep visitor `groupId` |**fixed** | skip daysLeft-- on start tick  | clear on convert |

---

### EK-B — buildingActions / workforce (**fixed**)

| # | Sev | Bug | Status | Notes |
|---|-----|-----|--------|-------|
| EK-B1 | 🔴 | Job assign can double-book **construction crew** | **fixed** | exclude construction crew + alive/pregnant |
| EK-B2 | 🟠 | `releasePrisoners` rehouses only — no restaff | **fixed** | + assignMissingWorkers |
| EK-B3 | 🟠 | Manual canAssign construction vs apply disagree (soft-steal) |**fixed** | markWildlifeDead on counter-attack  | align UI/action |
| EK-B4 | 🟠 | Duplicated workforce helpers in buildingActions drift |**fixed** | fear/courtship chat scaled  | omit Tavern/Hotel in local prio |
| EK-B5 | 🟠 | HuntingSpot lowest auto-job priority (missing from lists) | **fixed** | HuntingSpot + Tavern/Hotel on lists |
| EK-B6 | 🟡 | Cap uses `occupants.length` vs `homeBuildingId` (prisoners inflate) |**fixed** | leisure energy * PER_TICK_RATE_SCALE  | |
| EK-B7 | 🟡 | Manual pick skips alive/pregnant gates vs auto |**fixed** | partner relationshipStatus expecting  | |

---

### EK-C — moonHowler / save (**fixed**)

| # | Sev | Bug | Status | Notes |
|---|-----|-----|--------|-------|
| EK-C1 | 🔴 | Transform clears job/home then reassignment steals slots; dawn restore over-cap | **fixed** | cap-aware dawn restore + assignMissing after revert |
| EK-C2 | 🔴 | Prison sentence wiped on transform, not in saved state | **fixed** | prison fields in moonHowlerSaved; forceOutside never wipes unsaved |
| EK-C3 | 🟠 | New-curse path skips force-outside / sync occupants | **fixed** | forceOutside + syncResidenceOccupants on new curse |
| EK-C4 | 🟠 | Load mid-hunt doesn’t resync form to clock | **fixed** | syncMoonHowlerForms on load uses full-moon window; no double-transform |
| EK-C5 | 🟠 | Nested `moonHowlerSaved.pregnancyProgress` not scaled on day migrate | **fixed** | scale nested snapshot with day length |
| EK-C6 | 🟡 | Cure success no immediate residence sync | **fixed** | cap-aware cure revert + sync/assignMissing after rite |
| EK-C7 | 🟡 | UI “dawn cure” vs full-moon-night window | **fixed** | PopulationPanel + tame float: full-moon night 20:00–06:00 |

---

### EK-D — frontier / daily / hunt leftovers (**fixed**)

| # | Sev | Bug | Status | Notes |
|---|-----|-----|--------|-------|
| EK-D1 | 🟠 | Outgoing casualty log always “defending” | **fixed** | `applyRaidCasualties` mode `defending` \| `raiding` |
| EK-D2 | 🟠 | Incoming + counter-raid can both stay live | **fixed** | cancel pair on counter-march / resolve |
| EK-D3 | 🟠 | Immigration couple can overshoot pop cap; float always +1 | **fixed** | createImmigrantSettler maxMembers; float shows admitted count |
| EK-D4 | 🟠 | Festival burns a day on start tick | **fixed** | skip daysLeft-- on start tick |
| EK-D5 | 🟡 | Outgoing success: no player casualties; gold uncapped | **fixed (gold cap)** | victory casualties + clampRaidGoldGain soft/per-raid cap |
| EK-D6 | 🟡 | Dead hunt prey linger in entities until next tick | **fixed** | markWildlifeDead + byType splice on hunt kill |

---

### EK-E — dayCycle / housing (**fixed**)

| # | Sev | Bug | Status | Notes |
|---|-----|-----|--------|-------|
| EK-E1 | 🔴 | Married **16–17** treated as housing minors → couples can split | **fixed** | partnerId emancipates for housing |
| EK-E2 | 🔴 | Housing assign superlinear (counts × residences × passes) | **fixed** | occupancy map once per pass + occupancyMove |
| EK-E3 | 🟠 | Adoptive “adults” can be age 12–17 | **fixed** | `listVillageSingleAdults` ≥ HUMAN_ADULT_MIN_AGE |
| EK-E4 | 🟠 | Age ladders 12 / 16 / 18 / fertility disagree | **fixed** | doc table in dayCycle.ts; intentional multi-threshold (E1/E3 gates) |
| EK-E5 | 🟠 | `syncPartnerResidence` moves couple only, not kids | **fixed** | full household (minors only) |
| EK-E6 | 🟠 | Bastard custody: grandmother before living father | **fixed** | father before grandmothers in getChildCustodian / hasLivingNaturalCustodian |
| EK-E7 | 🟡 | `buildWorkTicks` name vs hour units trap | **fixed** | renamed `buildWorkHours` (+ deprecated alias) |
| EK-E8 | 🟡 | `getCalendarDay` hardcodes 360 | **fixed** | use DAYS_PER_YEAR |
| EK-E9 | 🟡 | Death doesn’t immediately orphan-reassign | **fixed** | `reassignOrphansAfterDeath` in `killHuman` |

---

### EK-F — lifeSimulation (**fixed**)

| # | Sev | Bug | Status | Notes |
|---|-----|-----|--------|-------|
| EK-F1 | 🔴 | **Pregnant settlers freeze** whole pregnancy (`continue` before move) | **fixed** | movement before continue; death reason childbirth vs exhaustion |
| EK-F2 | 🔴 | Off-screen visitors/rivals **eat colony food** | **fixed** | meals/energy off-screen = player only |
| EK-F3 | 🔴 | Scandal prison sentence 60–140 ticks (~1–2 days not 2.5–6) | **fixed** | `ticksForDays(3+rand*4)` |
| EK-F4 | 🔴 | Counter-attack kill predator skips `markWildlifeDead` / howler cleanup | **fixed** | markWildlifeDead on defend kill |
| EK-F5 | 🔴 | Wildlife repro chance not step-scaled (~3× births) | **fixed** | `1-(1-p)**step` |
| EK-F6 | 🟠 | Fear/courtship/affair chat chances still unscaled | **fixed** | fear + courtship chat scaled |
| EK-F7 | 🟠 | Courtship progress double-applied (both partners) | **fixed** | lower-id only applies rate |
| EK-F8 | 🟠 | Werewolf howl `% 140` broken for systems interval | **fixed** | pulse stagger: `pulse % period === id % period`, period ≈ 2h / systems interval |
| EK-F9 | 🟠 | Leisure energy regen unscaled (~3×) | **fixed** | leisure + * PER_TICK_RATE_SCALE |
| EK-F10 | 🟡 | Married conception doesn’t set partner `'expecting'` | **fixed** | partner status expecting |
| EK-F11 | 🟡 | Guard patrol / leisure slot periods not day-scaled | **fixed** | patrol * PER_TICK_RATE_SCALE; leisure 80 * TICKS_PER_HOUR |

---

### EK-G — gameTypes (**fixed**)

| # | Sev | Bug | Status | Notes |
|---|-----|-----|--------|-------|
| EK-G1 | 🔴 | **Mill** `maxOccupants: 2` but no `BUILDING_JOB_TYPES` | **fixed** | description: passive mill; builders only while building |
| EK-G2 | 🔴 | **Taming Post** max 1, no job, sprite = wolf.png | **fixed** | stump sprite; no permanent staff copy |
| EK-G3 | 🟠 | `maxOccupants` overloaded (beds/staff/builders) undocumented | **fixed** | JSDoc on BuildingConfig.maxOccupants |
| EK-G4 | 🟡 | Dead `JobType.Housewife` | **fixed** | removed unused enum + JOB_LABELS entry |
| EK-G5 | 🟡 | Mansion copy “up to 8” but upgrades to 12 | **fixed** | base 8 / upgrades |
| EK-G6 | 🟡 | Hospital “Passiveed” typo | **fixed** | Staffed wards |
| EK-G7 | 🟡 | HuntingSpot sprite casing fragile on Linux | **fixed** | lowercase `/sprites/huntingspot.png` + file rename |

---

### Priority fix order (ship-relevant)

1. **EK-F1** pregnant freeze  
2. **EK-F2** visitor food leak  
3. **EK-A1** refugee admit convert  
4. **EK-C1/C2** moon job/home/prison  
5. **EK-E1** married teen housing split  
6. **EK-F3/F5** prison length + wildlife repro  
7. **EK-G1/G2** Mill + Taming Post config truth  
8. **EK-B1** construction double-book  

### Playtest smoke after EK fixes

- [ ] Pregnant settler still walks / works  
- [ ] Off-screen camp does not drain food  
- [ ] Welcome refugees → camp size down, no sterile ghosts  
- [ ] Full-moon night → job reserved or clean reassign at dawn  
- [ ] Married 16–17 stay together  
- [ ] Mill either passive or staffable as advertised  

---


---

## Batch EJ — dual agent hunt (2026-07-30)

Sim agent + UI agent. Day length is **72 ticks/day** (`TICKS_PER_HOUR=3`).

| # | Sev | Bug | Status | Fix / notes |
|---|-----|-----|--------|-------------|
| EJ-1 | 🔴 | Election ceremony only advanced on **daily** layer while phases use **tick** durations (~96 colony days freeze) | **fixed** | `tickElectionCeremony` → `tickLayerRealtime` every tick |
| EJ-2 | 🔴 | Build hotkeys `1`–`9` used numeric indices + falsy `0` (House never selected; crash risk) | **fixed** | `hotkeys.ts` → real `BuildingType` strings; `!= null` check |
| EJ-3 | 🟠 | First-night banner treated `NIGHT_START` (hour 20) as tick | **fixed** | `getHourOfDay` / `isNightHour` in `App.tsx` |
| EJ-4 | 🟠 | Quick-start said night at tick 240 | **fixed** | Tutorial: 20:00 |
| EJ-5 | 🟠 | Shelter tip `NIGHT_START - 48` always true | **fixed** | hour ≥ 16 on day 1 |
| EJ-6 | 🟠 | Save migrate skipped `nextDepartureTick` / `caravanWaitTicks` | **fixed** | `migrateTickTimeline` scales trade routes |
| EJ-7 | 🟠 | Save migrate skipped `pregnancyProgress` | **fixed** | scale with day length; leave chat/combat ticks unscaled |
| EJ-8 | 🟡 | Courtship/affair rates not `PER_TICK_RATE_SCALE` (~3× calendar speed) | **fixed** | multiply by scale in `lifeSimulation` |
| EJ-9 | 🟡 | Research/weather/disaster VFX still systems-pulse denser (~3× calendar) | **fixed** | `PER_TICK_RATE_SCALE` research; `systemsPulsesFromLegacy` weather/disasters |
| EJ-10 | 🟡 | Village head UI “No head” while leader is Moon Howler form | **fixed** | `isActingVillageHead` + werewolf crown/minimap; tests |
| EJ-11 | 🟡 | Multi-day `isProductionTick` + weekend skip thins store/market | **fixed** | multi-day on calendar days; daily still weekdays; tests |
| EJ-12 | 🟢 | Hotel stay = full day from check-in (not morning checkout) | **fixed** | `hotelCheckoutTick` → next `NIGHT_END`; tests |

**Import cycles (not EJ):** EI-1..15 largely **fixed/mitigated** (see Batch EI) — residual risk is `gameEngine` barrel re-exports only; not a player ship gate.

**Playtest residual:** year-5 election ceremony live check · large-map session (see OPEN_PROBLEMS).

**Test debt:** cleared — `tickQueries.test.ts` (6); `spatialGrid.test.ts` layout reuse; `saveLoad.test.ts` runtime strip — **37/37** targeted spatial/tickQueries pass; full suite ~395/399 (4 pre-existing `dayCycle` dev-constant flakes)

---

## App.tsx (14)

| # | Sev | Bug | Status |
|---|-----|-----|--------|
| 1 | 🔴 | Big-news auto-dismiss timer (world.tick in deps) | fixed |
| 2 | 🔴 | Left-click pan triggers map selection | fixed |
| 3 | 🟠 | Human emoji `'human'` string | fixed |
| 4 | 🟠 | MiniMap useEffect thrashes every tick | fixed (ref deps + rAF /5) |
| 5 | 🟡 | Keyboard shortcuts fire in form controls | fixed (`isEditableTarget` guard) |
| 6 | 🟡 | Global key listeners detach/reattach on build mode | fixed (stable `useEffect([])` + refs) |
| 7 | 🟡 | villageStats useMemo useless | fixed (stats from `loop.subscribe` + catalog) |
| 8 | 🟡 | Canvas callbacks recreated every tick | fixed (`useCallback` + `worldRef` / stable deps) |
| 9 | 🟡 | showFirstNightWarning 2-day persistence | fixed (`tick < TICKS_PER_DAY * 2`) |
| 10 | 🟢 | z-25 invalid Tailwind | fixed (`ContextualTutorialCard` uses `z-30`) |
| 11 | 🟢 | Unused containerRef | fixed (removed) |
| 12 | 🟢 | BigNewsBanner filtered twice | fixed (`activeBigNews` pre-filter) |
| 13 | 🟢 | Click loops don't break early | fixed (building/entity hit tests `break` on first match) |
| 14 | 🟢 | hasPlacedHouse useMemo waste | fixed (`hasPlacedHouse` state from loop subscribe — sticky latch) |

## humanChat.ts / dialogue trees (11)

| # | Sev | Bug | Status |
|---|-----|-----|--------|
| 1 | 🟠 | Adults speak child lines with juveniles | fixed (`housemateChatContext` → `child` for juveniles) |
| 2 | 🟠 | Self as housemate chat partner | fixed (`filter id !== entity.id`) |
| 3 | 🟡 | Chat-dot duplicate frame | fixed (`chatTicks` cleared to `undefined`, not `0`) |
| 4 | 🟡 | Empty housemates modulo crash | fixed (solo `home`/`child` dialogue when alone) |
| 5 | 🟡 | Phrase pools not data-driven | fixed (JSON dialogue trees + `wf_*` legacy migration) |
| 6 | 🟡 | 3-beat dialogue not advancing | fixed (`tickHumanChat` + `resolveChatPartner` in `lifeSimulation.ts`) |
| 7 | 🟡 | `foodLow` hint unused | fixed (`resolveDialogueCategories` + `food` context) |
| 8 | 🟢 | Election/marriage chat untested | fixed (`villageLeadership.test.ts`, `lifeSimulation.courtship.test.ts`) |
| 9 | 🟢 | `resetDialogueSessions` missing on load | fixed (`resetRendererCaches`) |
| 10 | 🟢 | Stale TECHNICAL.md “phrase pools” | fixed (dialogue-tree docs) |
| 11 | 🟢 | No fallback for unknown context | fixed (`pickDialogueTree` category fallback → `social`) |

## gameEngine.ts (12)

| # | Sev | Bug | Status |
|---|-----|-----|--------|
| 1 | 🔴 | Dead settlers assigned residences | fixed (`e.alive` filter) |
| 2 | 🔴 | Children in predators array | fixed (`!isJuvenile`) |
| 3 | 🟠 | Workshop "Need materials" when unstaffed | fixed ("Needs worker" branch) |
| 4 | 🟠 | transferWorkerBetweenBuildings crash | fixed (`if (!job) return`) |
| 5 | 🟠 | Dead rivals in predators | fixed (`.alive` filter) |
| 6 | 🟡 | getAdjacencyMultiplier re-scanned all buildings per building | fixed (`buildAdjacencyIndex` once per tick / estimate) |
| 7 | 🟡 | addBigNews ID collision | fixed (monotonic `bn_${seq}`; legacy id parse kept) |
| 8 | 🟡 | Wolf migration spawn energy | fixed (`spawnWolf` passes `SPECIES_CONFIG` spawnEnergy) |
| 9 | 🟡 | Immigrant spawn in building footprint | fixed (`findHumanSpawnNear` + `isValidHumanSpawnPosition`) |
| 10 | 🟢 | releasePrisoners undefined vs null | fixed (clears with `undefined`) |
| 11 | 🟢 | isNewCalendarDay on load align | fixed (preserve `lastProcessedCalendarDay` on load) |
| 12 | 🟢 | totalBuildingsCompleted rival buildings | fixed (saveLoad recount excludes rival) |

## dayCycle.ts (10)

| # | Sev | Bug | Status |
|---|-----|-----|--------|
| 1 | 🟠 | rebuildChildrenIds nested full-list passes | fixed (Set-based single pass) |
| 2 | 🟠 | Lone-single scoring trap | fixed (housing overhaul) |
| 3 | 🟡 | setHumanBirthFromAge birthMonth stale | fixed (month derived from explicit `day`) |
| 4 | 🟡 | Children as singles-only | fixed (`forbidSinglesOnly`, `residenceHasMinorOccupants`) |
| 5 | 🟡 | Rivals/visitors in housing capacity | fixed (`listPlayerResidences`, `syncResidenceOccupants` `!faction`) |
| 6 | 🟡 | isProductionTick interval < 7 | fixed (requires `WORK_START` hour) |
| 7 | 🟢 | getBirthDateString undefined month | fixed (`birthMonth` fallback) |
| 8 | 🟢 | Dead villagers in orphan adoption | fixed (`livingHuman` filters) |
| 9 | 🟢 | Orphan adult-single priority | fixed (`pickOrphanResidence` skips singles-only; `pickRandomAdoptiveGuardian`) |
| 10 | 🟢 | Late eviction homeless 1 tick | fixed (`fillHomelessAfterEviction` in rebalance loop) |

## GameLoop.ts (10)

| # | Sev | Bug | Status |
|---|-----|-----|--------|
| 1 | 🔴 | applyCommand skips this.world | fixed (`syncAfterWorkerMutation` + command handler bind) |
| 2 | 🔴 | applyAction races worker ticks | fixed (`commandChain` serializes `sendCommand`) |
| 3 | 🟠 | setPaused(false) 60×/sec | fixed (`lastPausedSentToWorker`) |
| 4 | 🟠 | Duplicate React notifications | fixed (`notify(..., force=true)` on commands) |
| 5 | 🟠 | Save uses stale shadow | fixed (`exportAuthoritativeWorld` syncs worker before export) |
| 6 | 🟡 | Async callbacks after stop | fixed (`sessionGen` on subscribe microtask + command handlers) |
| 7 | 🟡 | workerEnabled stale init promise | fixed (enabled only after init + `running` check) |
| 8 | 🟡 | mutateWorld silent divergence | fixed (warns + reverts entities/buildings from worker) |
| 9 | 🟢 | draw() zero-size canvas | fixed (layout + `getBoundingClientRect` guards) |
| 10 | 🟢 | subscribe immediate recurse | fixed (deliver only when `running`) |

## spatialGrid.ts (17)

| # | Sev | Bug | Status |
|---|-----|-----|--------|
| 1 | 🔴 | NaN coordinates crash | fixed |
| 2 | 🟠 | Dead entities in queries | fixed (`!entity.alive` in findClosest) |
| 3 | 🟠 | Invariant false positives on death | fixed (stale dead vs orphan classification) |
| 4 | 🟠 | insert without remove duplicates | fixed (`remove` + `update`) |
| 5 | 🟡 | Query methods no alive re-check | fixed (alive filter in queries + neighbor cells) |
| 6 | 🟡 | validateInvariant slow on dense cells | fixed (single `seen` set pass) |
| 7 | 🟡 | Factory hides influence layer | fixed (`BuildSpatialGridOptions.withInfluenceLayer`) |
| 8 | 🟢 | Env-var only '0' disables | fixed (`envFlagDisabled` + worker host) |
| 9 | 🟢 | forEachNeighborCell no return | fixed (returns `boolean`; early `false` stops) |
| 10 | 🟢 | No incremental update | fixed (swap-pop remove, same-cell skip, end-tick rebuild removed) |
| 11 | 🔴 | `isReusableSpatialGrid` ignores `mapWidth`/`mapHeight`/`cellSize` | fixed (Batch AA — `matchesLayout` + `resolveSpatialGrid`) |
| 12 | 🔴 | `RoadAvoidanceIndex` reuse without layout match | fixed (Batch AA) |
| 13 | 🟠 | `syncTreeSimGrid` count stamp skips identity change | fixed (Batch AA) |
| 14 | 🟠 | `collectGrassInViewport` stale layout grid | fixed (Batch AA) |
| 15 | 🟡 | `forEachInRadius` records broad-phase candidates | fixed (Batch AB/AC — narrow-phase only) |
| 16 | 🟡 | `findClosestInRadius` records all broad-phase hits | fixed (Batch AC — predicate-pass only) |
| 17 | 🟡 | `isNearRoad` / `applyAvoidance` candidate before filter | fixed (Batch AB) |

## tickQueries.ts (11)

| # | Sev | Locatie | Bug / impact | Status |
|---|-----|---------|--------------|--------|
| 1 | 🔴 | `buildGrassPopulationSnapshot` + `recordGrassBirth` | `newEntities` grass in `baselineAlive`; caller `recordGrassBirth` double-counts → grass cap too high | fixed (Batch AB `baselineAlive`/`bornAfterSnapshot`; Batch AC `absorbedEntityIds` + `entityId` guard) |
| 2 | 🔴 | `buildWildlifePopulationSnapshot` + `recordWildlifeBirth` | `newEntities` wildlife in `aliveByType`; caller `recordWildlifeBirth` double-counts → wildlife overpopulation | fixed (Batch AB `aliveByType`; Batch AC `absorbedEntityIds` + `entityId` guard) |
| 3 | 🟠 | `findClosestEntityInRadius` fallback | `recordSpatialCandidate` inside `predicate` + shrinking `bestDistSq`; grid path counted all broad-phase candidates → A/B benchmark wrong | fixed (Batch AC — grid predicate-pass only; fallback all in-radius predicate passes) |
| 4 | 🟠 | `forEachEntityInRadius` fallback | Fallback narrow-phase only; grid broad-phase → candidate counts diverge; benchmark data worthless | fixed (Batch AB/AC — both narrow-phase `distSq <= radiusSq`) |
| 5 | 🟡 | `getHousemates` | No Human / `isPlayerHuman` check — tamed creature with `residenceBuildingId` could query human housemates | fixed (Batch AC) |
| 6 | 🟠 | `findClosestEntityInRadius` fallback | `recordSpatialCandidate` before radius check | fixed (Batch AB) |
| 7 | 🟠 | `forEachEntityInRadius` fallback | `recordSpatialCandidate` before radius check | fixed (Batch AB) |
| 8 | 🟡 | `findClosestEntityInRadius` / `forEachEntityInRadius` | Mismatched default `metricCategory` (`social` vs `hunt`) | fixed (Batch AB — required `metricCategory`) |
| 9 | 🟡 | `buildResidenceOccupantIndex` | Missing `EntityType.Human` + `isPlayerHuman` guard | fixed (Batch AB) |
| 10 | 🟠 | `pushNewEntity` → `recordGrassBirth` | Mid-tick grass spawn must pass `entity.id` to avoid absorbed double-count | fixed (Batch AC — `lifeSimulation.ts`) |
| 11 | 🟠 | `pushNewEntity` → `recordWildlifeBirth` | Mid-tick wildlife spawn must pass `entity.id` to avoid absorbed double-count | fixed (Batch AC — `lifeSimulation.ts`) |

## worldGen.ts (10)

| # | Sev | Bug | Status |
|---|-----|-----|--------|
| 1 | 🔴 | 180°/270° rotation corrupt | fixed |
| 2 | 🟠 | Predators spawn when prey low | fixed (preyHealthyForPredators gate) |
| 3 | 🟠 | Wildlife ring border clamp | fixed (margin + fallback spawn) |
| 4 | 🟠 | Wildlife counts stale at init | fixed (`computeWildlifeCounts` after spawn rings) |
| 5 | 🟡 | Human age vs birth fields | fixed (`ageYears` + `setHumanBirthFromAge` in `createEntity`) |
| 6 | 🟡 | Wildlife spawns ignore terrain | fixed (`isPassableWildlifePosition` on ring/grass/random) |
| 7 | 🟡 | Log throttle hides replenishment | fixed (grass-only log; wildlife/grass split hysteresis) |
| 8 | 🟢 | getAgeInYears ignores calendar | fixed (`computeHumanAgeYears` for humans) |
| 9 | 🟢 | Pregnant immigrants no father | fixed (`createImmigrantSettler` links `pregnantById`) |
| 10 | 🟢 | Missing nextEventLogId | fixed (`syncEventLogIdFromState` on load/gen) |

## populationGrowth.ts (15)

| # | Sev | Locatie | Bug / impact | Status |
|---|-----|---------|--------------|--------|
| 1 | 🟠 | `getPopulationGrowthReport` tone | Overcrowding tone `'good'` | fixed (`pop > beds` always `warn`) |
| 2 | 🟠 | `snapshotPopulation` beds | Rival houses counted as player beds | fixed (`faction !== 'rival'`) |
| 3 | 🟠 | `getPopulationGrowthReport` tone | Fragile string tone matching | fixed (boolean flags) |
| 4 | 🟡 | `getPopulationGrowthReport` headline | Overcrowding headline understates | fixed |
| 5 | 🟡 | `getPopulationGrowthReport` detail | Detail ignores bed bottleneck | fixed |
| 6 | 🟡 | `getPopulationGrowthReport` reasons | Reason warns future not current | fixed |
| 7 | 🟢 | `snapshotPopulation` | Single-pass scan within one call | fixed (internal snapshot) |
| 8 | 🟢 | `getPopulationGrowthReport` | No paused state in report | fixed |
| 9 | 🟢 | `getPopulationGrowthReport` reasons | Vague residence tip | fixed |
| 10 | 🟠 | `getPopulationGrowthReport` — `detail` | `state.paused` overwrites `detail` entirely; overcrowding/food in `reasons` but detail only says paused | fixed (Batch AE — `buildGrowthDetail`) |
| 11 | 🟡 | `getPopulationGrowthReport` — blocked branch | Hardcoded `"Houses raise immigration cap (+4 each)"` — mansion cap differs (`getResidenceCapacity` / beds-driven cap) | fixed (Batch AE — `formatHousingCapReason`) |
| 12 | 🟡 | `getOpenBedsFromPop` | External `pop` not validated — wrong caller pop (visitors/rivals) desyncs open beds | fixed (Batch AE — clamp inflated pop to live) |
| 13 | 🟡 | `snapshotPopulation` | `getPopulationGrowthReport` + `getOpenBeds` + `getTotalBeds` each rescan — **3× O(n)** per UI tick | fixed (Batch AE — per-tick `WeakMap` cache) |
| 14 | 🟠 | `getPopulationGrowthReport` — food check | `state.resources.food < 40` — missing key → `undefined < 40` false, no warning at 0 food | fixed (Batch AE — `getFoodAmount`) |
| 15 | 🟡 | `getPopulationGrowthReport` — `openSlots` | `cap - pop` without `Math.max(0, …)` — float cap rounding can yield negative/fractional slots in detail | fixed (Batch AE — `openCapSlots`) |

## lifeSimulation.ts (17)

| # | Sev | Bug | Status |
|---|-----|-----|--------|
| 1 | 🔴 | Same-tick siblings vanish | fixed (rebuildChildrenIds + newEntities) |
| 2 | 🔴 | Rival/visitor births → player | fixed (`isPlayerHuman` on birth) |
| 3 | 🔴 | Tamed animals move twice | fixed (single x+=) |
| 4 | 🟠 | Hunt dead prey | fixed (alive in predicate) |
| 5 | 🟠 | Flee dead werewolves | fixed (grid alive check) |
| 6 | 🟠 | Off-screen skip mortality | fixed (mortality before !active) |
| 7 | 🟠 | Conception randomized by hour | fixed (`isValidAffairConceptionSite` — daily gate, no hour on conception) |
| 8 | 🟡 | Prisoners keep house key | fixed (arrest clears residence occupants) |
| 9 | 🟡 | Only husbands divorced | fixed (wife/husband args by cheater gender) |
| 10 | 🟡 | Children hunt wildlife | fixed (`!entity.isJuvenile` on hunt) |
| 11 | 🟡 | Visitors run player romance | fixed (visitor early continue) |
| 12 | 🟡 | Dead wolves pack bonus | fixed (`other.alive` + `wildlifeDeathsThisTick`) |
| 13 | 🟢 | allHumans stale dead | fixed (`livingHumanAt` via `entityById` + alive guard) |
| 14 | 🟢 | Juvenile grow-up duplicated | fixed (`tryGraduateHumanChild` in dayCycle) |
| 15 | 🟢 | Same-tick newborns wildlife cap | fixed (wildlifeSpawnParent) |
| 16 | 🟢 | Grass on water/mountains | fixed (`isValidGrassTerrain` on spread; test) |
| 17 | 🟢 | Predators not untargeted on counter-kill | fixed (werewolf hunt clear) |

## renderer.ts (16)

| # | Sev | Bug | Status |
|---|-----|-----|--------|
| 1 | 🔴 | Storm/rain drew one canvas stroke per drop | fixed (single path + one stroke) |
| 2 | 🔴 | Marriage lines husbands-only | fixed (`id < partnerId`) |
| 3 | 🟠 | Module cache leak between sessions | fixed (`resetRendererCaches`) |
| 4 | 🟠 | Status badges re-scanned all schools per human | fixed (`buildHumanStatusIconContext` pre-indexes schools) |
| 5 | 🟠 | _time frame-rate dependent | fixed (`dt` from `performance.now()` in `renderGame`) |
| 6 | 🟠 | Name width cache ignores zoom | fixed (cache key includes `zoom` + `fontSize`) |
| 7 | 🟠 | Unsafe RenderSnapshot cast | fixed (`entityFromSoASlot` + filter null shims) |
| 8 | 🟡 | Grid edge off-by-one | fixed (viewport extent from anchored `sx0`/`sy0`) |
| 9 | 🟡 | juiceEffects in building loop | fixed (night glow skips non-glow building types) |
| 10 | 🟡 | drawSpeechBubble textBaseline leak | fixed (restore + `ctx.save`) |
| 11 | 🟡 | Stationary humans walk frames | fixed (`HUMAN_WALK_SPEED_THRESHOLD` 0.12 sim + render) |
| 12 | 🟡 | Weather particles ignore resize | fixed (regenerate particle field on canvas resize) |
| 13 | 🟢 | Unbounded name width cache | fixed (`NAME_WIDTH_CACHE_MAX` 512 LRU) |
| 14 | 🟢 | Terrain canvas not disposed | fixed (`disposeTerrainLayer` in `resetRendererCaches`) |
| 15 | 🟢 | Fragile alpha reset | fixed (`ctx.save`/`restore` around flash draw) |
| 16 | — | (reserved) | — |

## entityCounts.ts (3)

| # | Sev | Bug | Status |
|---|-----|-----|--------|
| 1 | 🟠 | No human guard moon howler | fixed |
| 2 | 🟡 | Humans unnecessary isActiveMoonHowler | fixed |
| 3 | 🟢 | Unknown types silently skipped | fixed (`console.warn` on unknown type) |

## groupEvents.ts (4)

| # | Sev | Bug | Status |
|---|-----|-----|--------|
| 1 | 🟠 | Visitors/rivals age and die | fixed (ageYears + maxAge years) |
| 2 | 🟡 | Yearly wildlife stats vs SPECIES_CONFIG | fixed (`recordYearlyStats` uses `state.wildlifeCounts`) |
| 3 | 🟡 | Faction maxAge in days | fixed |
| 4 | 🟢 | Raw spawn omit optional fields | fixed (`SPECIES_CONFIG.spawnEnergy` on deer/tree/grass/wolf) |

## viewState.ts (13)

| # | Sev | Locatie | Bug / impact | Status |
|---|-----|---------|--------------|--------|
| 1 | 🟠 | `updateView` | Float equality jitter | fixed (CAMERA_EPS + return same ref) |
| 2 | 🟡 | `resolveEntity` | Dead entity selections | fixed (`!entity?.alive` → null) |
| 3 | 🟡 | `normalizeCameraForSave` | Camera pan lost on save | fixed (target coords + load snap) |
| 4 | 🟢 | `createViewFromSave` | NaN camera | fixed (`isFiniteNumber`) |
| 5 | 🟢 | `mergeForSave` | Payload bloat | fixed (`pickWorldFieldsForSave` allow-list) |
| 6 | 🟡 | `sanitizeCamera` → `normalizeCameraFromSave` | Computes `x`/`y` with fallback chains but `normalizeCameraForSave` overwrites with `targetX`/`targetY` — wasted complexity | fixed (Batch AD — target-only sanitize) |
| 7 | 🟡 | `createViewFromSave` | `hoveredBuildingId` from `data.hoveredBuilding?.id` without `resolveBuilding` — ghost hover on deleted building | fixed (Batch AD — `resolveSelectionIds`) |
| 8 | 🟠 | `resolveEntity` | `world.entities.find` O(n) — slow save-load sanitization at 10k+ entities | fixed (Batch AD — `WeakMap` entity index) |
| 9 | 🟠 | `createViewFromSave` | `as Entity` / `as Building` assertions on untrusted save data — crash on malformed plain objects | fixed (Batch AD — `parseIdFromLegacyRecord`) |
| 10 | 🟡 | `createViewFromSave` `buildRotation` | `(data.buildRotation as 0\|90) === 90` fails for JSON string `"90"` → rotation lost | fixed (Batch AD — `parseBuildRotation`) |
| 11 | 🟡 | `clampCameraTarget` | Mutates `cam` in-place — side-effect if caller passes `view.camera` ref without spread | fixed (Batch AD — returns new `Camera`; `App.tsx` updated) |
| 12 | 🟠 | `mergeForSave` | Hardcodes `screenShake: 0`, transient arrays empty; overrides `activeEvent` | fixed (Batch AD — persist view + world transient fields) |
| 13 | 🟡 | `createViewFromSave` | `showTechTree`, `highlightedCampKey`, `selectedCampKey` hardcoded `false`/`null` | fixed (Batch AD — restore from save) |

## ecosystemPressure.ts (7)

| # | Sev | Bug | Status |
|---|-----|-----|--------|
| 1 | 🟠 | grassGrowthMultiplier duplicate logic | fixed (shared `getGrassGrowthMultiplier` in grassEcology) |
| 2 | 🟠 | Wildkin grazing ignored | fixed (in demand calc) |
| 3 | 🟡 | countAlive 4× scans | fixed (`state.wildlifeCounts` for grazer totals) |
| 4 | 🟡 | Grazing demand arbitrary units | fixed (`grazerGrassEnergyDemandPerDay` + `GRAZER_METABOLISM`) |
| 5 | 🟡 | grassRecovery assumes all growing | fixed (`countGrowingGrass` — only sub-max energy patches regrow) |
| 6 | 🟢 | False-positive wolf advice | fixed (wolf hints gated on `pastureTight`; winter+abundant stays stable) |
| 7 | 🟢 | Threshold inconsistency | fixed (shared `pastureTight`/`pastureCritical` for level + advice) |

## gameTypes.ts (4)

| # | Sev | Bug | Status |
|---|-----|-----|--------|
| 1 | 🟡 | moonHowlerSaved omits residence | fixed (`residenceBuildingId` saved/restored in moonHowler.ts) |
| 2 | 🟡 | WEATHER_CONFIGS dead fields | fixed (`label`/`emoji`/`overlayAlpha` wired; GameHeader uses config) |
| 3 | 🟢 | WEREWOLF_TAME_LINES mutable alias | fixed (`readonly string[]` copy) |
| 4 | 🟢 | BuildingConfig.category loose string | fixed (`buildCatalog.ts` canonical; `category` removed from `BuildingConfig`) |

---

## Batch A — dayCycle / challenges / combat (8)

| # | File | Sev | Bug | Status |
|---|------|-----|-----|--------|
| 1 | dayCycle.ts | 🔴 | `getBirthDateString` treats `birthDay` as day-of-month (day-of-year) | fixed (`birthDay % 30 + 1`) |
| 2 | dayCycle.ts | 🔴 | `rebuildChildrenIds` ignores adoptive parent IDs | fixed |
| 3 | buildingRotation.ts | 🔴 | `isEntityOnBuilding` uses center coords vs top-left | fixed |
| 4 | buildingActions.ts | 🔴 | `buildStripPreview` valid on replace without placement check | fixed (`getPlaceBuildingFailureReason`) |
| 5 | challengeProgress.ts | 🟡 | `great_city` flips metric when pop drops after buildings met | fixed |
| 6 | defenseStructures.ts | 🟡 | `getBarracksGuardCount` counts imprisoned guards | fixed |
| 7 | contextualTutorial.ts | 🟡 | `first_birth` on same-tick dead newborn | fixed (birth log + living) |
| 8 | dayCycle.ts / gameEngine | 🟡 | `isFullMoonNight` year-wrap (dayInYear vs colony day) | fixed (`getColonyDay`) |

## Batch B — maintenance pass (22)

| # | File | Sev | Bug | Status |
|---|------|-----|-----|--------|
| 1 | humanSprites.ts | 🔴 | `ready` true before walk sheets load | fixed (`ready = false` until load) |
| 2 | gameEngine.ts | 🔴 | Festival `daysLeft` not decremented on start day boundary | fixed (always decrement on day tick) |
| 3 | forge.ts | 🔴 | Corrupt `activeOrder` jams forge queue | fixed (clear order + progress) |
| 4 | eventLogExport.ts | 🟡 | CSV newlines in `message` break rows | fixed (`escapeCsvField`) |
| 5 | frontierCombat.ts | 🟡 | `maybeQueueRaid` ignores `rival.population <= 0` | fixed |
| 6 | gameLoop.ts | 🟡 | `setSession`/`setWorld` import before worker ready | fixed (`queueWorkerImport`) |
| 7 | EventLogPanel.tsx | 🟡 | Shared `downloaded` flag; only .txt shows Saved | fixed (per-format state) |
| 8 | gameEngine.ts | 🟡 | `counts.humans` before immigration → challenge 1-tick late | fixed (recompute at challenge check) |
| 9 | gameEngine.ts | 🟡 | `SPECIES_CONFIG` uses imports below declaration (TDZ risk) | fixed (imports moved up) |
| 10 | frontierCombat.ts | 🟡 | `tickPendingRaidEvents` uses stale `state.buildings` | fixed (`updatedBuildings` arg) |
| 11 | juiceEffects.ts | 🟢 | Confetti in `deathParticles` (misleading name) | fixed (`pushTransientParticle` + documented pool) |
| 12 | factionWander.ts | 🟢 | `wanderByEntity` leaks for dead entities | fixed (`pruneFactionWanderStates`) |
| 13 | gameEngine.ts | 🟢 | Auto-repair flat 2 wood when 1 HP needed | fixed (1 wood when ≤1 HP gap) |
| 14 | focusHints.ts / forge.ts | 🟢 | Forge hints read stale `state.buildings` mid-tick | fixed (`FocusPanel` passes `worldRef` buildings) |
| 15 | groupEvents.ts | 🟢 | Peace tribute +35 food ignores storage cap | fixed (`addCappedResource` + float) |
| 16 | gameEngine.ts | 🟢 | `townHallFestivalCooldownUntilTick` never read/written in sim | fixed (cooldown on random fest start/end) |
| 17 | gameTypes.ts | 🟢 | `JobType.Housewife` unused in workforce | fixed (removed; EK-G4) |
| 18 | grassEcology - kopie.ts | 🟢 | Duplicate ecology file | fixed (deleted) |
| 19 | humanChat - kopie.ts | 🟢 | Duplicate chat file | fixed (deleted) |
| 20 | gameEngine.ts | 🟢 | Redundant `.alive` filter on `aliveEntities` predators | fixed |
| 21 | frontierCombat.ts | 🟢 | Light raid tier can roll 0 deaths | fixed (`[1, 1]`) |
| 22 | gameEngine.ts | 🟢 | `addBigNews` uses `performance.now()` (Node crash) | fixed (`Date.now` fallback) |

## Batch C — sim / UI integrity (20)

| # | File | Sev | Bug | Status |
|---|------|-----|-----|--------|
| 1 | lifeSimulation.ts | **Critical** | `atHome` used but never declared in `tickHumans` | fixed (declared early in loop iteration) |
| 2 | worldEvents.ts | **Critical** | Plague immunity `return` aborts entire `updateDisasters` | fixed (rollable types exclude plague) |
| 3 | lifeSimulation.ts | 🔴 | Dead humans not removed from building `occupants` (age/illness/exhaustion) | fixed (`finalizeHumanDeath`) |
| 4 | worldEvents.ts | 🔴 | Fire kills entities; no `syncEntityGrids` or occupant cleanup | fixed (`finalizeHumanDeath` on human kills) |
| 5 | PopulationPanel.tsx | 🟡 | Construction workers counted as idle | fixed (construction worker Set) |
| 6 | stats.ts + `worldGen.ts` | 🟡 | Year 0 initial wildlife counted as `animalBirths` | fixed (founding `birthYear: -1` in `createEntity`; init spawns skip `recordBirthYear`; `replenishDepletedWildlife` passes `recordBirthYear: true`) |
| 7 | townHall.ts | 🟡 | `getTownHallGovernanceEfficiency` ignores dead leader | fixed (`getVillageLeader`) |
| 8 | renderer.ts | 🟡 | Name label `"undefined Smith"` when `name` missing | fixed (safe display name + surname-only) |
| 9 | lifeSimulation.ts | 🟡 | `tryDivorceOnCaughtCheater` skips married paramour | fixed (paramour spouse divorce path) |
| 10 | stripRender.ts | 🟢 | `drawProceduralWallCorner` vs `cornerArms` rotation mismatch | fixed (uses exported `cornerArms`) |
| 11 | lifeSimulation.ts | 🟢 | Off-screen throttle still applies energy/death | info (intentional sim quirk) |
| 12 | villageLeadership.ts | 🟢 | `getElectionGatherTarget` non-null assertion on ceremony | fixed (guard + `getElectionGatherSite` fallback) |
| 13 | terrainGen.ts | 🟢 | `findCampSite` fixed 20px spiral step misses narrow sites | fixed (10px spiral step) |
| 14 | saveLoad.ts | 🟢 | Migration log dedup scans full event log every load | fixed (`appliedSaveMigrations`) |
| 15 | renderer.ts | 🟢 | `campLabel` not on `Building` type; labels skipped | fixed (already on `Building`; renderer draws) |
| 16 | militiaBalance - kopie.ts | info | Duplicate of `militiaBalance.ts` | fixed (deleted) |
| 17 | worldGen.ts | info | `replenishDepletedWildlife` log when only grass spawned | fixed (log only when wildlife spawned) |
| 18 | renderer.ts | info | `wParts` not cleared on clear-weather transition | fixed (explicit Clear branch) |
| 19 | lifeSimulation.ts | info | `allLivingHumans` no dedup guard | fixed (Map by id) |
| 20 | stats.ts | info | `deaths.animals` lacks `age > 0` filter (unlike humans) | fixed |

## Batch D — simBuffers / render SoA (17)

| # | File | Sev | Bug | Status |
|---|------|-----|-----|--------|
| 1 | simDelta.ts | **Critical** | `renderMetaBySlot` built from all `aliveNow` but render SoA only packs priority subset (max 1500) — slot indices misaligned on overflow | fixed (`packRenderMetaForPacked`) |
| 2 | entityTypeCodes.ts | 🔴 | Unknown type code `255` silently maps to `EntityType.Grass` — masks corruption | fixed (`UNKNOWN_ENTITY_TYPE_CODE`, `codeToEntityType` → null) |
| 3 | simDelta.ts | 🔴 | `applySimTickDelta` assigns nested state by reference — delta mutations leak back | fixed (`structuredClone` on extract/apply) |
| 4 | applyKinematics.ts | 🟡 | `chatTicks = reader.chatTicks(slot) \|\| undefined` treats `0` as falsy | fixed (`> 0` check) |
| 5 | entityRenderMeta.ts | 🟡 | `tamedBy` falls back to `-1` when `TAMED` flag set but meta missing | fixed (meta-only; no magic `-1`) |
| 6 | entityRenderMeta.ts | 🟡 | `combatTicks` falls back to `8` when `COMBAT` flag set but meta missing | fixed (defaults to `1` when flag set) |
| 7 | packRenderSoA.ts | 🟡 | Tail slots only clear `id` + `flags` | fixed (`clearRenderSlot` zeroes full stride) |
| 8 | renderBufferPool.ts | 🟡 | `release` does not validate returned buffer `byteLength` | fixed (realloc when too small) |
| 9 | renderSoAEntities.ts | 🟡 | Bucket cache key `(reader, tick)` insufficient | fixed (`reader.buffer` key + invalidate on error) |
| 10 | simDelta.ts | 🟡 | `syncCatalogEntitiesToWorld` shallow `Object.assign` | fixed (`applyCatalogPatch` + `skills` clone) |
| 11 | entityRenderMeta.ts | 🟢 | `residenceBuildingId` `0` falls back to `meta.homeBuildingId` | fixed (`residenceId > 0` only) |
| 12 | packRenderSoA.ts | 🟢 | `entityFlags`: `if (entity.tamedBy)` falsy check skips `tamedBy === 0` | fixed (`tamedBy != null`) |
| 13 | schema.ts / packRenderSoA.ts | 🟢 | `RENDER_HEADER.maxSlot` written but never read | fixed (`RenderSoAReaderV1.maxSlot`) |
| 14 | renderSoAReader.ts | 🟢 | Header validation ignores `byteLength` vs stride | fixed (`validateRenderBufferLayout`) |
| 15 | renderSoAReader.ts | 🟢 | Getters no slot bounds check | fixed (`slotInRange`) |
| 16 | simDelta.ts | 🟢 | `eventLogTail` hardcoded `slice(-40)` | fixed (`EVENT_LOG_DELTA_TAIL_MAX = 128`) |
| 17 | packRenderSoA.ts | 🟢 | `selectRenderEntities` overflow alloc + sort | fixed (reused scratch + top-k partition, sort k only) |

## Batch E — simWorker pipeline (15)

| # | File | Sev | Bug | Status |
|---|------|-----|-----|--------|
| 1 | gameWorker.ts | 🔴 | `tick` exception: acquired buffer never `release()` → pool starvation | fixed (`try/finally` + `releaseAcquiredBuffer`) |
| 2 | GameWorkerHost.ts | 🔴 | Invalid render reader: buffer not returned to worker | fixed (`returnRenderBuffer` on invalid reader) |
| 3 | GameWorkerHost.ts | 🟠 | `dispose()` drops `heldRenderBuffer` without safe return | fixed (drop locally; no transfer to terminating worker) |
| 4 | gameWorker.ts | 🟠 | `packAndPostTickResult` early return when `!world` | fixed (releases buffer before return) |
| 5 | gameWorker.ts | 🟠 | `command` catch: acquired buffer not released | fixed (`finally` / catch release) |
| 6 | GameWorkerHost.ts | 🟠 | `applySimTickDelta` on failed commands (`ok === false`) | fixed (skip apply when `ok === false`) |
| 7 | gameWorker.node.ts | 🟡 | Missing `addEventListener`/`removeEventListener` polyfill | fixed |
| 8 | gameWorker.ts | 🟡 | `packRenderSoA` throw without buffer release | fixed (subset of #1) |
| 9 | GameWorkerHost.ts | 🟡 | Listener attached after `readyPromise` — race | fixed (single listener + pending queue) |
| 10 | GameWorkerHost.ts | 🟡 | `syncWorld`/`importSave` full clone, no transferables | fixed (`queueFullWorldUpload` after `whenIdle`; postMessage clone) |
| 11 | GameWorkerHost.ts | 🟡 | `isGameWorkerEnabled` only checks `'0'` | fixed (`false`/`off`/`no`) |
| 12 | commands.ts | 🟡 | No command param validation | fixed (`isWorkerCommand`) |
| 13 | protocol.ts | 🟡 | `WORKER_PROTO` hardcoded, no negotiation | fixed (`isWorkerProto` on all messages; feature handshake on `ready`) |
| 14 | gameWorker.ts | 🟡 | `lastFocus` not reset on init/syncWorld | fixed (`resetWorkerSession`) |
| 15 | GameWorkerHost.ts | 🟡 | `heldRenderBuffer` stale after `importSave` | fixed (`releaseHeldRenderBuffer` + GameLoop clears readers) |

## Batch F — UI component audit (12)

| # | File | Sev | Bug | Status |
|---|------|-----|-----|--------|
| 1 | BlacksmithForgePanel.tsx | 🔴 | Order button `disabled={!canQueue && !active}` — active orders stay clickable (`canQueue` true while forging) | fixed (`disabled={active \|\| !canQueue}`) |
| 2 | BuildCatalogPanel.tsx | 🔴 | `hotkeys[type]` — `BuildingType` union indexed into `Record<string, string>` without typed map | fixed (`Partial<Record<BuildingType, string>>`) |
| 3 | BlacksmithForgePanel.tsx | 🔴 | Staffed check reads `b.occupants.length` without optional guard — crash if `occupants` missing at runtime | fixed (`occupants?.length ?? 0`) |
| 4 | BuildCatalogPanel.tsx | 🟠 | `BUILDING_CONFIGS[type]` used without guard — undefined config crashes on stale `BuildingType` | fixed (null guard + footer check) |
| 5 | GameHeader.tsx | 🟠 | `speedOptions.map` uses numeric speed as React `key` — duplicate speeds cause key collisions | fixed (`speed-${index}-${s}`) |
| 6 | CombatLogPanel.tsx | 🟠 | Combat stats derived via `.toLowerCase()` string matching (`includes('raid')`, etc.) — breaks on message edits/locale | fixed (`combatKind` + `summarizeCombatEvents`) |
| 7 | ContextualTutorialCard.tsx | 🟠 | `tip.action!` non-null assertion inside onClick despite outer guard — fragile on refactor | fixed (local `action` binding) |
| 8 | ChallengesPanel.tsx | 🟢 | Progress bar color hardcoded to challenge id `'eco_master'` — silent styling break on rename | fixed (`progress.tone` from `challengeProgress`) |
| 9 | GameMenu.tsx | 🟢 | `createPortal(menuPanel, document.body)` assumes `document.body` exists — SSR/test crash | fixed (`portalRoot` state guard) |
| 10 | FrontierPanel.tsx | 🟢 | `pendingRaids[0]` destructured three times for `CombatPreviewPanel` — fragile if array mutates | fixed (`firstPendingRaid` const) |
| 11 | BuildCatalogPanel.tsx | 🟢 | Category `useEffect` only syncs when `selected` truthy — stale tab after cancel + hotkey | fixed (reset to default category on deselect) |
| 12 | GameHeader.tsx | 🟢 | `foodLow` computed locally (`< 20`) while `foodCritical` is a prop — duplicate food-alert thresholds | fixed (`isFoodAlert` in `resourceUtils`, single `foodAlert` prop) |

## Batch G — maintenance pass (10)

| # | File | Sev | Bug | Status |
|---|------|-----|-----|--------|
| 1 | gameEngine.ts | 🟡 | `addBigNews` ID collision on rapid same-tick inserts / hot reload | fixed (`bn_${seq}` monotonic) |
| 2 | groupEvents.ts | 🟡 | `wolf_migration` spawns wolves at default energy (not `spawnEnergy`) | fixed |
| 3 | lifeSimulation.ts | 🟢 | `allHumans.find` returns corpses after same-tick deaths | fixed (`livingHumanAt`) |
| 4 | dayCycle.ts + lifeSimulation.ts | 🟢 | Juvenile grow-up duplicated across age sync + tick | fixed (`tryGraduateHumanChild`) |
| 5 | humanChat.ts | 🟡 | Chat-dot duplicate frame when bubble expires | fixed (`chatTicks = undefined`) |
| 6 | App.tsx | 🟢 | `hasPlacedHouse` scans all buildings every React render | fixed (ref latch) |
| 7 | App.tsx | 🟢 | z-25 invalid Tailwind class | fixed (already `z-30` in tutorial card) |
| 8 | ecosystemPressure.ts | 🟠 | `grassGrowthMultiplier` duplicate logic | fixed (delegates to grassEcology) |
| 9 | gameTypes.ts | 🟢 | `WEREWOLF_TAME_LINES` mutable alias of cure lines | fixed (`readonly string[]`) |
| 10 | moonHowler.ts | 🟡 | `moonHowlerSaved` omits residence on transform | fixed (verified + typed) |

## Batch H — renderer pass (9)

| # | File | Sev | Bug | Status |
|---|------|-----|-----|--------|
| 1 | renderer.ts | 🟠 | Status badges re-scanned all schools per human | fixed (pre-indexed `childSchoolById`) |
| 2 | renderer.ts | 🟠 | SoA shim `get(slot)!` unsafe non-null | fixed (`entityFromSoASlot` filter) |
| 3 | renderer.ts | 🟡 | Grid viewport edge misses last line at bounds | fixed (anchored ceil extent) |
| 4 | renderer.ts | 🟡 | Night glow iterates all buildings | fixed (HOME/STAFFED type prefilter) |
| 5 | renderer.ts + humanSprites.ts | 🟡 | Stationary settlers show walk frames | fixed (`HUMAN_WALK_SPEED_THRESHOLD`) |
| 6 | renderer.ts | 🟢 | `resetRendererCaches` leaks terrain surface | fixed (`disposeTerrainLayer`) |
| 7 | renderer.ts | 🟢 | Flash draw leaves `globalAlpha` dirty | fixed (`save`/`restore`) |
| 8 | renderer.ts | 🟠 | `_time` tied to frame count | fixed (wall-clock `dt`) |
| 9 | renderer.ts | 🟢 | Name width cache unbounded / zoom | fixed (LRU cap + zoom in key) |

## Batch I — marriage integrity + pairwise hotspots (9)

| # | File | Sev | Bug | Status |
|---|------|-----|-----|--------|
| 1 | `dayCycle.ts` + `lifeSimulation.ts` + `frontierCombat.ts` + `worldEvents.ts` | 🔴 | Human deaths set `alive = false` without clearing the survivor's `partnerId` / `relationshipStatus` — married settler could reference a dead spouse (`assertSimInvariants`: `human N married partner M missing or dead`) | fixed (`killHuman` → `finalizeHumanDeath`: clears `partnerId`, sets `single` or `expecting` if pregnant; wired through illness, exhaustion, childbirth, predator kill, raid defense, plague/disaster) |
| 2 | `moonHowler.ts` + `lifeSimulation.ts` + `simInvariants.ts` | 🔴 | `syncMoonHowlerForms` / `transformToWerewolfForm` changes cursed spouse `type` to `EntityType.Werewolf` while `partnerId` stays set — `livingHumanAt` and `assertSimInvariants` only accepted `EntityType.Human`, so EOD day 29 of seed-42 social sim failed even though spouse id 120 was alive as a werewolf (`partnerId: 20` preserved in `moonHowlerSaved`) | fixed (`isSettlerRelationshipEntity`: human **or** cursed werewolf form; used in `livingHumanAt`, `resolveChatPartner`, `assertSimInvariants`) |
| 3 | `lifeSimulation.social.integration.test.ts` | 🟡 | Fixture hardcoded ids `20` / `120` / `121` collided with `initGame` auto-spawn ids (e.g. **tree id 120** at `nextEntityId` progression) — duplicate `id` rows in `state.entities`; partner lookup and invariant checks ambiguous | fixed (lovers/spouses allocated via `state.nextEntityId++` after stripping default humans; pin map uses dynamic ids) |
| 4 | `tickQueries.ts` + `lifeSimulation.ts` | 🟠 | Evening housemate chat: `playerHumans.filter` per settler arriving home | fixed (`buildResidenceOccupantIndex` once per `tickHumans` + `getHousemates`) |
| 5 | `tickQueries.ts` + `lifeSimulation.ts` | 🟠 | Courtship partner pick, affair paramour pick, idle socialize: full human list filter/sort per eligible settler | fixed (`findClosestEntityInRadius` on `mobileGrid`; affair site helpers use `entityById` / `buildingById` maps) |
| 6 | `spatialGrid.ts` + `lifeSimulation.ts` | 🟠 | Wildlife road avoidance + human road-speed boost: `roadBuildings.some(...)` per entity per tick | fixed (`RoadAvoidanceIndex` built once per `tickWildlife`; `isNearRoad` + `applyAvoidance`; shared on `TickContext`) |
| 7 | `tickQueries.ts` + `lifeSimulation.ts` | 🟡 | Wildlife mate search + same-type population cap: `byType.filter` per reproducing animal | fixed (`buildWildlifePopulationSnapshot` + `recordWildlifeBirth`; mate via `findClosestEntityInRadius`) |
| 8 | `tickQueries.ts` + `lifeSimulation.ts` | 🟡 | Idle tree wander + grass reproduction cap: linear scan all trees / all grass per entity | fixed (`buildTreeGrid` once per `tickHumans`; `buildGrassPopulationSnapshot` + `recordGrassBirth` / `recordGrassDeath`) |
| 9 | `gameEngine.ts` | 🟢 | `syncMobileSimGrid` allocated a fresh `EntitySpatialGrid` every tick | fixed (reuse `state.mobileGrid` when `USE_SPATIAL_GRID`) |

**Tests added/updated:** `lifeSimulation.mortality.test.ts` (widow on `killHuman`), `moonHowler.test.ts` (`isSettlerRelationshipEntity`), `lifeSimulation.affair.test.ts` / `reproduction.test.ts` (entity maps), `lifeSimulation.social.integration.test.ts` (30-day seed 42 green).

## Batch J — check-work follow-ups (3)

| # | File | Sev | Bug | Status |
|---|------|-----|-----|--------|
| 1 | `dayCycle.ts` + `lifeSimulation.ts` | 🟠 | `killHuman` rejected `EntityType.Werewolf` — cursed settlers dying in `tickWildlife` (old age / starvation) skipped widow cleanup | fixed (`isKillableSettlerEntity`; `markWildlifeDead` → `killHuman` in wildlife tick) |
| 2 | `src/test/**` (7 files) | 🟡 | `npm run test:types` (`tsc -p tsconfig.vitest.json`) — 17 TS errors in test infrastructure (stale mocks: `Camera`, `GameEventLog`, `RivalSettlement`, `SimulationFocus`, `ResearchNode`, `WorldMap.rivers`, `OffscreenCanvas` polyfill, `GameLoop` private fields) | fixed |
| 3 | `CHANGELOG.md` | 🟢 | Listed nonexistent `recordWildlifeDeath` in `tickQueries.ts` | fixed (docs only; implementation has `recordWildlifeBirth` only) |

## Batch K — Renffr omen renderer + chatter hygiene (6)

| # | File | Sev | Bug | Status |
|---|------|-----|-----|--------|
| 1 | `renffrStar.ts` `drawRenffrOmen` | 🔴 | Extra `ctx.restore()` when `phase >= 1` — canvas state stack underflow corrupts renderer | fixed (single outer `save`/`restore` for letter block + subtitle; per-letter nested save/restore only) |
| 2 | `renffrStar.ts` `drawRenffrOmen` | 🔴 | Subtitle drawn after letter-loop `restore` — `font` / `fillStyle` / `shadowBlur` leak to caller | fixed (subtitle inside outer save/restore, before final `restore`) |
| 3 | `renffrStar.ts` `drawRenffrOmen` | 🟡 | Subtitle not centered — `textAlign` reset to `'start'` before subtitle draw | fixed (same as #2 — `textAlign: 'center'` still active for subtitle) |
| 4 | `renffrStar.ts` + `groupEvents.ts` | 🟡 | `isPlayerHuman(e)` name implies player character; implementation is colony human (`faction !== visitor/rival`) | fixed (JSDoc on `isPlayerHuman`; `beginRenffrSettlerChatter` uses filter only — drops redundant `EntityType.Human` check) |
| 5 | `renffrStar.ts` | 🟢 | `maybeTriggerRenffrOmen` + scatter used `Math.random()` — non-deterministic for replay/seeded worlds | fixed (`renffrRng(state, salt)` mulberry32 from `seed`+`tick`; `scatterUnit` for letter velocities) |
| 6 | `renffrStar.ts` | 🟢 | `shuffleHumans` generic Fisher-Yates with misleading domain name | fixed (renamed `shuffleArray(items, rng)`) |

**Tests added/updated:** `renffrStar.test.ts` — canvas stack balance, subtitle state leak, visitor/rival exclusion, deterministic trigger + scatter.

## Batch R — Renffr omen audit (NL report, cross-ref Batch K) (6)

**Status:** all **fixed** (implemented Batch K; code verified `renffrStar.ts` 2026-07-08). Logged as NL audit trail — not additional open bugs.

| # | Location | Issue | Sev | Fix | Status |
|---|----------|-------|-----|-----|--------|
| 1 | `drawRenffrOmen`, ~L192 | Extra `ctx.restore()` when `phase >= 1` — one `save()` (letters) but two `restore()` calls (after letter-loop + at end) → canvas state stack underflow, corrupt renderer | 🔴 | Remove trailing `restore()` on ~L192, **or** move subtitle block before letter-loop `restore()` (~L185) | fixed (Batch K #1 — single outer save/restore; subtitle before final restore) |
| 2 | `drawRenffrOmen`, subtitle block | Canvas state leak: subtitle (`…the higher gods, probably`) drawn **after** letter-loop `restore()` — `font`, `fillStyle`, `shadowBlur` not reset, leak to caller | 🔴 | Move subtitle block **before** letter-loop `restore()`, inside same save/restore | fixed (Batch K #2 — L233–239 inside outer save, L241 one restore) |
| 3 | `drawRenffrOmen`, subtitle block | Subtitle not centered: outside save/restore, `textAlign` already reset to `'start'` — text runs right from `cw*0.5` | 🟡 | Same as #2 — draw subtitle while `textAlign: 'center'` still active | fixed (Batch K #3) |
| 4 | `beginRenffrSettlerChatter` | `isPlayerHuman(e)` name suggests “is the player a human” vs “is this entity a colony human”; wrong mental model if implementation checks game player flag | 🟡 | Rename to `isHumanPlayer(e)` **or** verify `groupEvents` implementation | fixed (Batch K #4 — JSDoc clarifies `faction !== visitor/rival`; filter correct) |
| 5 | `maybeTriggerRenffrOmen` | `Math.random()` for trigger chance (`0.00035`) and shuffle — breaks replay/seed determinism | 🟢 | Use game seeded RNG | fixed (Batch K #5 — `renffrRng(state, salt)` mulberry32 from `seed`+`tick`) |
| 6 | `shuffleHumans` | Generic Fisher-Yates wrapper with domain-specific name — no real human logic | 🟢 | Rename to `shuffleArray` or use existing utility | fixed (Batch K #6 — `shuffleArray(items, rng)`) |

## Batch L — save / auto-save / load (6)

| # | File | Sev | Bug | Status |
|---|------|-----|-----|--------|
| 1 | `App.tsx` `handleSave` | 🔴 | Manual save no-op when `loopRef` null or `exportAuthoritativeWorld` hung — no toast | fixed (`persistCurrentGame` falls back to `worldRef`; worker export timeout; error toasts) |
| 2 | `App.tsx` auto-save | 🔴 | Auto-save skipped while paused — players often pause to use menu | fixed (removed paused gate; still respects `autoSave` toggle) |
| 3 | `App.tsx` + `GameMenu` | 🟠 | Auto-save wrote disk but `hasSavedGame` stayed false — Load disabled until manual save | fixed (`setHasSavedGame(true)` on any successful persist; `hasSave()` OR state for Load button) |
| 4 | `App.tsx` `handleLoad` | 🟡 | Failed load silent — no user feedback | fixed (error toast; distinguishes missing vs corrupt save) |
| 5 | `gameLoop.ts` + `GameWorkerHost.ts` | 🟡 | Worker save could hang on `whenIdle` / concurrent `exportSave` | fixed (10s timeout + fallback shadow; `isIdle` includes `pendingExport`) |
| 6 | `saveLoad.ts` | 🟢 | Runtime `mobileGrid` / `entityByType` on world could break JSON stringify | fixed (`stripRuntimeWorldFields` before persist) |

**Tests added:** `saveLoad.test.ts` — round-trip + runtime field strip. **UX:** Ctrl+S / Cmd+S manual save.

## Batch M — spatial grid structuredClone (4)

| # | File | Sev | Bug | Status |
|---|------|-----|-----|--------|
| 1 | `spatialGrid.ts` `syncMobileSimGrid` | 🔴 | `structuredClone` leaves truthy plain-object `mobileGrid` without `rebuild` — 10-year sim crash tick 2+ | fixed (`isReusableSpatialGrid`; allocate fresh grid when stale) |
| 2 | `spatialGrid.ts` `syncGrassRenderGrid` | 🔴 | Same stale-clone reuse path for grass render index | fixed (same guard) |
| 3 | `gameEngine.ts` | 🟠 | Tick start reused `state.grassGrid` without checking live class methods | fixed (`state.grassGrid?.rebuild` gate before reuse) |
| 4 | `simulate-10year.ts` `shallowCloneWorld` | 🟢 | Shallow spread carried stale runtime grid refs into spawn helpers | fixed (clear `mobileGrid`, `grassGrid`, `scentGrid`, `entityByType`) |

**Tests added:** `spatialGrid.test.ts` — structuredClone recovery (mobile + grass). **Smoke:** `SIM_MAX_TICKS=200` 10-year main-thread PASS.

**Note (Batch AA):** M #1–#3 fixed `structuredClone` / `?.rebuild` only — **not** map layout (`mapWidth`/`mapHeight`/`cellSize`). See Batch AA.

## Batch AA — spatial grid layout reuse (7)

| # | File | Sev | Bug | Status |
|---|------|-----|-----|--------|
| 1 | `spatialGrid.ts` | 🔴 | `isReusableSpatialGrid` reused grid without matching `mapWidth`/`mapHeight`/`cellSize` | fixed |
| 2 | `gameEngine.ts` L1241–1246 | 🔴 | Grass grid bypasses sync helper; reuses on `?.rebuild` only | fixed |
| 3 | `spatialGrid.ts` `RoadAvoidanceIndex` | 🔴 | Reuse keyed on road count; no `mapWidth`/`mapHeight` | fixed |
| 4 | `spatialGrid.ts` `syncTreeSimGrid` | 🟠 | Count-only stamp skips rebuild when tree identity changes but count unchanged | fixed |
| 5 | `spatialGrid.ts` `collectGrassInViewport` | 🟠 | Uses `grassGrid` without layout validation | fixed |
| 6 | `saveLoad.ts` | 🟡 | `stripRuntimeWorldFields` omits `treeGrid`, `roadAvoidance`, stamps | fixed |
| 7 | `lifeSimulation.ts` | 🟡 | `syncSpatialGridEntity` never updates `treeGrid` | fixed |

## Batch AB — tickQueries population + spatial metrics (9)

| # | File | Sev | Bug | Status |
|---|------|-----|-----|--------|
| 1 | `tickQueries.ts` | 🔴 | Grass snapshot + `recordGrassBirth` double-count risk | fixed (`baselineAlive` / `bornAfterSnapshot`) |
| 2 | `tickQueries.ts` | 🔴 | Wildlife snapshot + `recordWildlifeBirth` double-count in `newByType` | fixed (newEntities → `aliveByType`) |
| 3 | `tickQueries.ts` | 🟠 | Fallback `findClosest` records candidates before radius check | fixed |
| 4 | `tickQueries.ts` | 🟠 | Fallback `forEach` records candidates before radius check | fixed |
| 5 | `tickQueries.ts` | 🟡 | Mismatched default metric categories (`social` vs `hunt`) | fixed (required `metricCategory`) |
| 6 | `tickQueries.ts` | 🟡 | `buildResidenceOccupantIndex` missing Human type guard | fixed |
| 7 | `spatialGrid.ts` | 🟡 | `forEachInRadius` records candidates outside radius | fixed |
| 8 | `spatialGrid.ts` | 🟡 | `isNearRoad` records candidates before AABB hit | fixed |
| 9 | `spatialGrid.ts` | 🟡 | `applyAvoidance` records candidates before distance filter | fixed |

## Batch AC — tickQueries metrics parity + population guards (5)

*User table labeled `entityUtils` — implemented in `tickQueries.ts` + `spatialGrid.ts` + `lifeSimulation.ts` (`pushNewEntity`).*

| # | File | Locatie | Bug / logica-fout | Impact | Status |
|---|------|---------|-------------------|--------|--------|
| 1 | `tickQueries.ts` + `spatialGrid.ts` | `findClosestEntityInRadius` fallback | `recordSpatialCandidate` inside `predicate` + shrinking `bestDistSq`; grid path counted all broad-phase candidates regardless of predicate/distance | Grid vs fallback metrics incomparable; A/B benchmark wrong conclusions | fixed |
| 2 | `tickQueries.ts` + `spatialGrid.ts` | `forEachEntityInRadius` fallback | Fallback narrow-phase only (`distSq <= radiusSq`); grid counted broad-phase (all entities in overlapping cells) | Candidate counts diverge; benchmark data worthless | fixed |
| 3 | `tickQueries.ts` | `buildGrassPopulationSnapshot` + `recordGrassBirth` | `newEntities` grass in `baselineAlive`; no guard if caller also `recordGrassBirth` for same `newEntities` | Grass cap can still run too high; silent repro bug | fixed (`absorbedEntityIds`; `pushNewEntity` passes `entity.id`) |
| 4 | `tickQueries.ts` | `buildWildlifePopulationSnapshot` + `recordWildlifeBirth` | `newEntities` wildlife in `aliveByType`; no guard if caller also `recordWildlifeBirth` for same entities | Wildlife cap too high; overpopulation possible | fixed (`absorbedEntityIds`; `pushNewEntity` passes `entity.id`) |
| 5 | `tickQueries.ts` | `getHousemates` | No type check on `entity` — non-human with `residenceBuildingId` can query human housemates | Unintended behavior for tamed creatures with residence | fixed (`EntityType.Human` + `isPlayerHuman`) |

**Tests:** `tickQueries.test.ts` (6) — absorbed-id guards, grid/fallback metrics parity, `getHousemates` type check. **Commit:** `b5b6bd0`.

## Batch AD — viewState save/load + camera (8)

*User table labeled `view` — file `app/src/game/viewState.ts`; load path also touches `saveLoad.ts`.*

| # | File | Locatie | Bug / logica-fout | Impact | Status |
|---|------|---------|-------------------|--------|--------|
| 1 | `viewState.ts` | `sanitizeCamera` → `normalizeCameraFromSave` | `sanitizeCamera` computes `x`/`y` with complex fallback chains; `normalizeCameraForSave` overwrites them with `targetX`/`targetY` — calculation fully wasted | Unnecessary complexity; `sanitizeCamera` can simplify to target coords + clamp only | fixed |
| 2 | `viewState.ts` | `createViewFromSave` | `hoveredBuildingId` from `data.hoveredBuilding?.id` without validation against `world.buildings` | Can point at removed building; UI shows ghost hover | fixed |
| 3 | `viewState.ts` | `resolveEntity` | `world.entities.find((e) => e.id === id)` — O(n) linear scan | Save-load + view sanitization slow at 10k+ entities; should use `Map<number, Entity>` | fixed |
| 4 | `viewState.ts` | `createViewFromSave` (multiple lines) | `data.selectedEntity as Entity`, `data.selectedBuilding as Building`, etc. — type assertions on untrusted save data | Runtime crash if save contains plain object without expected shape; unsafe deserialization | fixed |
| 5 | `viewState.ts` | `createViewFromSave` — `buildRotation` | `(data.buildRotation as 0 \| 90) === 90` — JSON string `"90"` makes `"90" === 90` false → `0` | Rotation state lost on save/load when value serialized as string | fixed |
| 6 | `viewState.ts` | `clampCameraTarget` | Mutates `cam` in-place (`cam.targetX = ...`) | Side-effect bug if caller passes original `view.camera` ref without spread (`App.tsx` L522/802/814/924) | fixed |
| 7 | `viewState.ts` + `saveLoad.ts` | `mergeForSave` | `screenShake`, `deathParticles`, `floatingTexts`, `notifications`, `disasters`, `activeEvent` hardcoded empty/0 | Full state loss on save/load; shake gone, particles vanished; `activeEvent` from world overwritten | fixed |
| 8 | `viewState.ts` | `createViewFromSave` | `showTechTree`, `highlightedCampKey`, `selectedCampKey` hardcoded `false`/`null`; never restored from save | Player loses tech tree open state and camp selection on load | fixed |

**Tests:** `viewState.test.ts` (13) — `parseBuildRotation`, `clampCameraTarget` immutability, ghost hover, merge round-trip, UI state restore.

## Batch AE — populationGrowth report + scan hygiene (6)

| # | File | Locatie | Bug / logica-fout | Impact | Status |
|---|------|---------|-------------------|--------|--------|
| 1 | `populationGrowth.ts` | `getPopulationGrowthReport` — `detail` | `state.paused` overwrites `detail` string; concurrent overcrowding/food warnings only appear in `reasons` | UI mismatch — detail says growth frozen while housing/food crisis hidden | fixed |
| 2 | `populationGrowth.ts` | `getPopulationGrowthReport` — blocked branch | Hardcoded `"Houses raise immigration cap (+4 each)"` while cap uses `getResidenceCapacity` (mansion ≠ house) | Misleading copy — player thinks mansion also +4 cap | fixed |
| 3 | `populationGrowth.ts` | `getOpenBedsFromPop` | Takes `pop` externally without validation against live player population | Silent desync if caller passes visitors/rivals-inclusive count | fixed |
| 4 | `populationGrowth.ts` | `snapshotPopulation` | Full entity/building scan per call; panel calls report + open beds + total beds separately | 3× O(n) CPU per UI refresh on large worlds | fixed |
| 5 | `populationGrowth.ts` | `getPopulationGrowthReport` — food check | `state.resources.food < 40` — missing `food` key → no warning | Immigration looks fine at 0 food; hunger not signaled | fixed |
| 6 | `populationGrowth.ts` | `getPopulationGrowthReport` — `openSlots` | `const openSlots = cap - pop` without `Math.max(0, …)` | Negative/fractional slots in detail (`-0.3 slots until cap`) | fixed |

**Tests:** `populationGrowth.test.ts` (13) — paused+overcrowded detail, food missing, mansion cap copy, fractional cap, inflated pop, snapshot cache.

## Batch AF — simWorker command/tick hardening (10)

| # | File | Locatie | Bug / logica-fout | Impact | Status |
|---|------|---------|-------------------|--------|--------|
| 1 | `commands.ts` | `validateWorkerCommandShape` | `startResearch`/`establishTradeRoute` shared `researchId ?? routeId` validation | Wrong commands pass validation; worker applies wrong op | fixed |
| 2 | `commands.ts` | `extractCommandDelta` | No `headless: true` — packed render meta per command | O(n) render packing lag on every command | fixed |
| 3 | `gameWorker.ts` | `tick` case | `gameTick` before pack; failure leaves world 1 tick ahead | Main thread desync without delta | fixed (`extractSimPrep` rollback) |
| 4 | `gameWorker.ts` | `command` catch | Partial mutation on throw; corrupt world kept | Cascade failures on later ticks/commands | fixed (`applySimPrep` rollback) |
| 5 | `gameWorker.ts` | `command` catch | `extractCommandDelta` throw → generic `error` not `commandResult` | Host promise reject without structured failure | fixed (`safeExtractCommandDelta`) |
| 6 | `GameWorkerHost.ts` | `requestTick` | `ticksInFlight++` before `postMessage` | Counter leak on terminated worker → pipeline stall | fixed |
| 7 | `GameWorkerHost.ts` | `init` | `window.setTimeout` — fails in Node/test without jsdom | `ReferenceError` on worker init | fixed (`globalThis.setTimeout`) |
| 8 | `GameWorkerHost.ts` | `handleMessage` `error` | Always decrements `ticksInFlight` | Command/export errors skew pipeline depth | fixed (`error.source === 'tick'`) |
| 9 | `simPrep.ts` | `extractSimPrep` | `electionCeremony` not shallow-cloned | Shared mutable ref main ↔ worker | fixed |
| 10 | `gameWorker.node.ts` | top-level await | Startup imports without try/catch | Silent worker crash/hang | fixed (posts `error` to parent) |

**Tests:** `commands.test.ts` (5), `simPrep.test.ts` (1) — research/route validation, headless command delta, `electionCeremony` clone.

## Batch EA — engine audit & spatial cleanup (7)

| # | File | Locatie | Bug / logica-fout | Impact | Status |
|---|------|---------|-------------------|--------|--------|
| 1 | `gameEngine.ts` | Road avoidance rebuild (~r. 1206) | `roadStamp = roadBuildings.length` — demolish+rebuild at same count leaves stale avoidance index | Entities walk over removed roads or miss new segments | fixed (`computeRoadLayoutStamp`; road demolish clears `roadAvoidance`) |
| 2 | `gameEngine.ts` | Building repair (~r. 1118) | `building.occupants.length > 0` without alive check | Dead settlers repair buildings for free | fixed (alive occupants via `entityById`) |
| 3 | `gameEngine.ts` | Workshop productie (~r. 1446) | `Needs worker` reported unreachable under outer `staffed` guard | False positive audit item | info (workshop branch omits `staffed`; uses `workersByBuildingId`) |
| 4 | `lifeSimulation.ts` | Grass reproduction (~r. 2547) | Strict `> 0` / `< width` left permanent border dead zones | Grass never spawns on map edges | fixed (`x/y ∈ [0, width/height]`) |
| 5 | `gameLoop.ts` | Worker import race (~r. 152) | `setSession` notifies UI before async `importSave` completes | Stale UI while worker holds old world | fixed (`notify` in `queueWorkerImport` callback) |
| 6 | `gameEngine.ts` | Building proximity ensure (~r. 1280) | Redundant `ensureBuildingProximityIndex` + duplicate tick path | Wasted per-tick work | fixed (removed `BuildingProximityIndex` with farm proximity bonus) |
| 7 | `worldGen.ts` | Grass patch clamp (~r. 277) | `Math.min(width, …)` inconsistent with sim reproduction bounds | Edge spawns fail silently vs passable filter | fixed (explicit `[0, width/height]` reject) |

**Related (same session):** farm proximity energy bonus removed (no economy basis); event-driven `AdjacencyIndex` (`adjacencyIndex.ts`).

| — | `entityIndex.ts` | `entityById` incremental map | Was partial (two O(n) reconciles/tick, deaths not deleted); now event-driven index/unindex on birth/death | fixed (`entityIndex.ts`; `ensureEntityByIdMap` on load only) |

**Tests:** `spatialGrid.test.ts` (`computeRoadLayoutStamp`); `adjacencyIndex.test.ts` (3).

## Batch N — Moon Howler 14-day cycle & Church cure (7)

| # | File | Sev | Bug | Status |
|---|------|-----|-----|--------|
| 1 | `moonHowler.ts` `syncMoonHowlerForms` | 🔴 | Uncured Moon Howlers did not reliably return every 14 days — revert ran on any non-full-moon tick (including daytime hours) instead of dawn-only, breaking the hunt cycle | fixed (`isMoonHowlerTransformTick` 8pm on `isFullMoonDay`; `isMoonHowlerRevertTick` 7am only) |
| 2 | `gameEngine.ts` | 🟠 | Full-moon scheduling used `getColonyDay(state)` (year × 360 + dayInYear) instead of tick calendar — long saves could drift off the 14-day cadence | fixed (`getAbsoluteCalendarDay(state.tick)` for moon logic) |
| 3 | `gameEngine.ts` | 🟠 | New Moon Howler curse only rolled **8%** per full moon — villages could go many cycles with no curse when none active | fixed (`shouldApplyNewMoonHowlerCurse`: guaranteed when no active curse and humans > 5) |
| 4 | `gameEngine.ts` + `moonHowler.ts` | 🟠 | Church cure required cursed settler within 140px and rolled at 7am production tick while still human — illogical vs werewolf form | fixed (village-wide dawn cure at 7am on active 🌝 form; `tryMoonHowlerChurchCures` ~18% RNG) |
| 5 | `gameEngine.ts` | 🟡 | New curse applied at end of tick — first hunt waited an extra 14 days; transform not same night | fixed (curse + `transformToWerewolfForm` immediately after `moonSync` on full-moon 8pm) |
| 6 | `moonHowler.ts` `nightFall` | 🟡 | “Full Moon!” banner only when `transformed.length > 0` on exact 8pm tick — missed if transform tick skipped | fixed (`nightFall` when hunters already abroad at 8pm on full-moon day) |
| 7 | `buildingActions.ts` `spawnMoonHowlerDebug` | 🟢 | Debug curse did not transform on current full-moon night | fixed (`isMoonHowlerTransformTick` + immediate `transformToWerewolfForm`) |

**Tests added:** `moonHowler.cycle.test.ts` (tick-accurate 0/14/28/42 hunt days); `moonHowler.test.ts` (`tryMoonHowlerChurchCures`, `shouldApplyNewMoonHowlerCurse`, dawn revert). **UI:** Church panel + help text — 14-day recurrence, dawn cure chance.

## Batch O — orphaned marriages + vitest dialogue preload + prison flake (3)

| # | File | Sev | Bug | Status |
|---|------|-----|-----|--------|
| 1 | `gameEngine.ts` + `dayCycle.ts` | 🔴 | End-of-tick `allAlive` drops dead entities from `state.entities`; survivors could keep `partnerId` pointing at a removed id (`assertSimInvariants`: `human 285 married partner 831 missing or dead` on seed-42 day 29) — `killHuman` widowing did not always run before prune (immigration deaths, hunt kills, etc.) | fixed (`reconcileOrphanedMarriages` before `state.entities = allAlive`; accepts human **or** cursed 🌝 form as valid partner) |
| 2 | `dialogueTrees.ts` + `src/test/setup.ts` | 🟡 | `beforeAll(async () => preloadDialogueBank())` in setup — parallel vitest workers could start chat tests before JSON loaded (5 flaky dialogue-bank failures on first full run) | fixed (top-level `await preloadDialogueBank()` in setup module; disk load uses dynamic `import()` like `nameLoader.ts` — no `require()` in app tsconfig) |
| 3 | `lifeSimulation.prison.test.ts` | 🟡 | 120-day integration: `Math.random()===0` killed all adults on day 1 (`HUMAN_DAILY_ILLNESS_CHANCE`); pin timing missed calendar-day gossip; staffed prison + low roll always `caught` not `Whispers spread` | fixed (`withRepeatingRandom(0.1)`; `tryDailyHumanMortality` mock; pin before `tick % 24 === 0`; two-pass fixture wiring; `assignAllWorkers` on calendar boundary only; `_debug.prison.test.ts` removed) |

**Tests added/updated:** `lifeSimulation.mortality.test.ts` (`reconcileOrphanedMarriages`); `lifeSimulation.social.integration.test.ts` (30/60-day seed 42 green with dynamic fixture ids); `lifeSimulation.prison.test.ts` (`withRepeatingRandom`, `afterEach` mock restore); `seededRandom.ts` (`withRepeatingRandom`). **Related:** Batch I #2 (`isSettlerRelationshipEntity`) handles **alive** werewolf-form spouses; Batch O #1 handles **missing** partner rows after death prune.

## Batch P — caught-affair divorce after imprisonment (3)

| # | File | Sev | Bug | Status |
|---|------|-----|-----|--------|
| 1 | `lifeSimulation.ts` | 🔴 | `exposeAffair(..., 'caught')` called `arrestForScandal` before `tryDivorceOnCaughtCheater`; imprisonment teleported cheaters to prison, then `isSpouseNearby(cheater, 40)` failed — **divorce never fired** despite scandal + imprison log lines (playtest: “caught cheating and imprisoned, never a divorce”) | fixed (`caughtInAct` skips proximity check; caught-in-act divorce chance = 1) |
| 2 | `lifeSimulation.ts` | 🟡 | Divorce notification always said “maiden name restored” — implied only wives divorce; husbands divorcing cheating wives got wrong copy | fixed (`formatCaughtCheaterDivorceDetail` — maiden-name line only when the **cheater** is female with `maidenSurname`) |
| 3 | `nameLoader.ts` | 🟡 | `grantDivorce(wife, husband)` call sites duplicated gender branching; comment said “Wife may divorce after catching her husband cheating” | fixed (`dissolveMarriage(partnerA, partnerB)` — either spouse initiates; both genders cheat, either spouse divorces; woman’s maiden name restored on split) |

**Tests added/updated:** `lifeSimulation.affair.test.ts` — imprison + divorce assertions on male cheater; prison-far teleport divorce; **husband divorces + wife imprisoned** when wife cheats (**18** tests in file). **Related:** master `lifeSimulation.ts` #9 (wife/husband args by cheater gender); Batch C #9 (paramour spouse divorce).

## Batch Q — dayCycle housing, taming, challenges audit (15) **fixed**

| # | File | Location | Sev | Issue | Impact | Status |
|---|------|----------|-----|-------|--------|--------|
| 1 | `dayCycle.ts` | `syncPartnerResidence` | 🔴 | Both partners' `residenceBuildingId` cleared **before** a shared home is found | Married settlers homeless after partnering | fixed (verified correct in tree) |
| 2 | `dayCycle.ts` | `removeHumanFromBuildingOccupants` | 🔴 | Werewolf-form settlers not removed from occupant arrays on death | Ghost workers | fixed (`isResidenceOccupantEntity`) |
| 3 | `dayCycle.ts` | `syncResidenceOccupants` | 🟡 | Werewolf-form settlers excluded from residence sync | Housing drift | fixed |
| 4 | `buildingActions.ts` | `tameEntity` (Taming Post distance) | 🟡 | Distance uses top-left not center | Inconsistent taming | fixed (verified) |
| 5 | `buildingActions.ts` | `getTameFoodCost` → `tameEntity` | 🟡 | Silent return when cost null | No feedback | fixed (verified) |
| 6 | `challengeProgress.ts` | `great_city` & `growing_village` | 🟡 | Single-metric 100% progress | False near-done UI | fixed (combined %) |
| 7 | `defenseStructures.ts` | `getBarracksGuardBonus` | 🔴 | Missing `?? EMPTY_FORGE` | Runtime crash | fixed |
| 8 | `contextualTutorial.ts` | `markTutorialsSeen` | 🔴 | `structuredClone(state)` | DataCloneError | fixed (shallow spread) |
| 9 | `buildingActions.ts` | `placeStripChain` (segment unlock) | 🟡 | Per-segment unlock mismatch | Missing corners | fixed (`isStripSegmentTechUnlocked`) |
| 10 | `dayCycle.ts` | `rebalanceAdultChildren…` | 🟢 | O(n²) `emptyResidences` in loop | Lag spike | fixed (verified cached) |
| 11 | `combat.ts` | `mergeCombatResearchNodes` | 🟢 | Fresh nodes every call | GC churn | fixed (verified one-time migration) |
| 12 | `buildingActions.ts` | `startBuilding` / `canPlaceBuilding` | 🟡 | Rival buildings ignored | Clip into rival territory | fixed (`overlapsAnyBuilding`) |
| 13 | `dayCycle.ts` | `migrateHumanAges` | 🟡 | Legacy aging heuristic too aggressive | Valid ages overwritten | fixed (tighter guard) |
| 14 | `buildingActions.ts` | `assignIdleWorkerToBuilding` | 🟢 | Undefined skill keys | Serialization noise | fixed (verified) |
| 15 | `dayCycle.ts` | `rebuildChildrenIds` | 🟢 | Player-human subset only | Stale rival genealogy | fixed (`groupEvents` full pool) |

**Priority:** #1–#2, #7–#8 (bugs/crashes) → #3–#6, #9, #12–#13 (logic/UX) → #10–#11, #14–#15 (perf/minor).

## Batch S — App.tsx + panels audit (NL report, 17) **fixed**

| # | Location | Type | Issue | Impact | Status |
|---|----------|------|-------|--------|--------|
| 1 | `App.tsx` `handleCanvasClick` | 🔴 Stale closure | `worldRef.current` for hit-tests | Stale clicks | fixed |
| 2 | `App.tsx` `handleMouseUp` | 🔴 Ref leak | `clickOriginRef` cleared in `handleMouseUp` | Random click miss | fixed |
| 3 | `App.tsx` sprite `useEffect` | 🔴 State mutation | `fixDefaultNames` via `structuredClone` + `setWorld` | Missed re-renders | fixed |
| 4 | `App.tsx` `activeBigNews` `useMemo` | 🔴 Stale memo | Deps include `world.tick` | Dismissed news stuck | fixed |
| 5 | `App.tsx` bigNews auto-dismiss | 🟡 Interval restart | Stable `[]` deps interval | Timer resets | fixed |
| 6 | `App.tsx` `handleCanvasClick` | 🔴 Stale fallback | `worldRef` / `catalogRef` | Dead entities clickable | fixed |
| 7 | `SelectedBuildingPanel` | 🔴 Runtime crash | Workshop recipe guard | Crash | fixed |
| 8 | `SelectedBuildingPanel` | 🔴 Type cast | `formatRaidDeadlineSafe` | Crash | fixed |
| 9 | `VisitorCampPanel` | 🔴 Missing field | `refugeeResolved ?? false` | Crash | fixed |
| 10 | `MiniMap` draw loop | 🔴 Potential crash | Config guards | Crash | fixed |
| 11 | `App.tsx` `persistCurrentGame` | 🟡 Race condition | Early return if no view | Corrupt save | fixed |
| 12 | `App.tsx` `handleWheel` | 🟡 Passive event | `addEventListener` passive:false | Console warning | fixed |
| 13 | `App.tsx` `firstNightWarningMessage` | 🟢 Redundant logic | Simplified condition | Hygiene | fixed |
| 14 | `App.tsx` `handleCanvasClick` | 🟢 Non-null assertion | `focusTarget` union | Fragile `!` | fixed |
| 15 | `App.tsx` auto-save `useEffect` | 🟡 Double interval | `autoSaveIntervalRef` guard | Double timers | fixed |
| 16 | `SelectedBuildingPanel` | 🟡 Forge guard | `villageForge?.` | Crash | fixed |
| 17 | `App.tsx` `handleCanvasClick` | 🟡 Strip build UX | Single-click 1-tile strip | Drag only | fixed |

**Related (partial overlap):** master App.tsx #1 (bigNews timer deps — may not fix #4–#5); master App.tsx #4 (MiniMap rAF throttle — not #10 config guards); Batch L #1 (`persistCurrentGame` timeout/fallback — not #11 view race on unmount).

**Priority:** #1–#4, #6–#10 (clicks/crashes/stale UI) → #5, #11–#12, #15–#17 (logic/UX) → #13–#14 (hygiene).

## Batch T — `bug_audit.md` import (87)

**Full table:** [BATCH_T_AUDIT.md](./BATCH_T_AUDIT.md) · **Source:** [`../bug_audit.md`](../../bug_audit.md)

| Severity | Count | Fixed | Info | Partial |
|----------|------:|------:|-----:|--------:|
| High (T-H) | 23 | 15 | 8 | 0 |
| Medium (T-M) | 47 | 39 | 8 | 0 |
| Low (T-L) | 17 | 14 | 3 | 0 |
| **Total** | **87** | **68** | **19** | **0** |

**T-M14/T-M41 (closed):** scandal sentence extends when `prisonSentenceCrime === 'scandal'`; non-scandal terms unchanged. `tryExposeCaughtAffairForPair` routes caught rolls through lower entity id from either partner tick.

**Test debt:** cleared (see session log 2026-07-08 test-hardening).

## Batch U — gameEngine / education / worker (14)

**Full table:** [BATCH_U_AUDIT.md](./BATCH_U_AUDIT.md)

| ID | Sev | Summary | Status |
|----|-----|---------|--------|
| U-1 | 🔴 | `isNewCalendarDay` winter decay — **audit stale**; code uses `isNewCalendarDayTick(state)` | info |
| U-2 | 🔴 | `applyEducationGraduation` stacks bonuses without `educated` guard | fixed |
| U-3 | 🟡 | `wildlifeCounts` includes human count from `PopulationCounts` | fixed |
| U-4 | 🟡 | `byType` stale after Church cure (werewolf → human) | fixed |
| U-5 | 🟡 | Worker tick path never clears screen-shake impulse (see V-6) | fixed |
| U-6 | 🟡 | `entityLayer` cache key includes particle/float counts | fixed |
| U-7–U-12 | 🟢 | frontierCombat `allAlive`; raid log heuristic; dialogue retry; forge guard; eco false critical; housing hint | fixed |
| U-13–U-14 | ℹ️ | Well river bonus dead code; trade route redundant clone | info |

## Batch V — simBuffers / render SoA (15)

**Full table:** [BATCH_V_AUDIT.md](./BATCH_V_AUDIT.md)

| # | Summary | Status |
|---|---------|--------|
| V-1 | `simTickDeltaFromWorld` — optional `aliveBefore` | fixed |
| V-2 | `packRenderSoA` `safeF32()` NaN guard | fixed |
| V-3 | `renderSoAReader` alignment check before `Uint32Array` | fixed |
| V-4–V-5 | Bucket cache tick + `metaBySlot` key | fixed |
| V-6 | Screen shake cleared in `draw()`, not `applySimTickDelta` | fixed |
| V-7 | Event-log tail dedup within one apply | fixed |
| V-8 | `RESIDENCE_BUILDING_NONE = 0xffffffff` sentinel | fixed |
| V-9–V-15 | Tamed flag; alive slice; alive bit; catalog keys; buffer pool; layer bucket | fixed |

**Quick-win (audit):** V-1, V-2, V-3, V-5, V-6.

## Batch W — simWorker protocol audit (12)

**Full table:** [BATCH_W_AUDIT.md](./BATCH_W_AUDIT.md) · **Related:** Batch E (simWorker), Batch V (simDelta)

| # | Sev | Summary | Status |
|---|-----|---------|--------|
| W-1 | 🔴 Critical | Command/render split; delta always on command success | fixed |
| W-2 | 🔴 High | Headless commands (`!world` only) | fixed |
| W-3 | 🔴 High | Per-op `isWorkerCommand` validation | fixed |
| W-4 | 🔴 High | `applySimTickDelta` before render parse | fixed |
| W-5 | 🟡 Medium | `MAX_PIPELINE_DEPTH` + pool ≥ 2 at init | fixed |
| W-6 | 🟡 Medium | `sendCommand` rejects on `ok: false` | fixed |
| W-7 | 🟡 Medium | `simPrep` in-place array mutation | fixed |
| W-8–W-12 | 🟢 Low | `lastFocus`; MessageEvent stub; `rejectInFlight`; `Required<SimPrepPayload>`; single delta | fixed |

## Batch AP — App.tsx render perf audit (8) **fixed**

| # | Sev | Issue | Status |
|---|-----|-------|--------|
| 1 | 🔴 | `useMemo` with unstable `world` dep (`priorityAlerts`, `ecoBreakdown`) | fixed (direct call) |
| 2 | 🔴 | Inline `GameHeader` callbacks | fixed (`useCallback`) |
| 3 | 🟡 | `selectedBuildingIdleWorkerCount` IIFE every tick | fixed (`useMemo`) |
| 4 | 🟡 | `setSpeed` / `toggleAutoSave` not memoized | fixed |
| 5 | 🟢 | `beginAudio()` every left-click | fixed (`audioStartedRef`) |
| 6 | 🟢 | BigNews dismiss all items | fixed (visible item only) |
| 7 | 🟡 | Unguarded `BUILDING_CONFIGS` lookup | fixed (`getBuildingConfig`) |
| 8 | 🟢 | `BUILDING_HOTKEYS` unnecessary `useMemo` | fixed (module constant) |

## Batch EB — playtest Jul 8: terrain, sim build, HUD dismiss, emoji fonts (7) **fixed**

| # | File | Sev | Bug | Status |
|---|------|-----|-----|--------|
| 1 | `terrainGen.ts` + `renderer.ts` | 🟠 | Ground terrain looks **scrambled / checkerboard** — per-tile `variation: rng()` with ±5 RGB jitter on 10×10 blocks reads as random noise, not biomes | fixed (`noise()`-based smooth variation; reduced jitter; `TERRAIN_TILE_SIZE`) |
| 2 | `terrainLayer.ts` + `renderer.ts` | 🟡 | Terrain cache baked at **1 px per tile** then scaled 10× — blocky mosaic; decor cache at world pixels could misalign | fixed (world-pixel bake `state.width×height`; edge blend between tile types; draw 1:1 with `cam.zoom`) |
| 3 | `simulate-10year.ts` | 🔴 | After **player-rules** harness (no grants/cheats), headless sim **built nothing** | fixed (real `initGame` economy; `canAffordResourceCost`; construction pacing day 1 + every ~3 days) |
| 4 | `simulate-10year.ts` + `simBuildUtils.ts` | 🔴 | Sim places **one house + 1–2 farms** then stalls (wood/stone = 0, placement rings too tight, duplicate in-progress types) | fixed (`getSimBuildCenter`/`findBuildSpot` rings; lumber mill before extra farms; `needsAnotherFarm`; `listBuildPriorities` fallback) |
| 5 | `App.tsx` | 🟠 | **Floating notifications** had no dismiss — player clicks toast, nothing happens | fixed (click/× → `dismissNotification`; auto-fade after ~12s) |
| 6 | `App.tsx` + `simDelta.ts` + `gameLoop.ts` | 🔴 | **“Visitors Arrived!” / trader Big News** cannot be dismissed — click ×/`Got it` appears to do nothing; banner returns every tick | **fixed** — superseded by **EC-1** (`activeEvent` dismiss + bigNews mutual exclusivity) |
| 6b | `App.tsx` | 🟠 | Tutorial toasts / HUD overlays also hard to clear | fixed (save toast button; tutorial backdrop dismiss; HUD `pointer-events` layering; `markContextualTipSeen`; founding traders pre-marked in `tutorialSeen`) |
| 7 | `App.tsx` + HUD components | 🟡 | Main game UI emoji (✨/⚠️/📜, weather, alerts, events) show as **`?` on Windows** — system font lacks emoji glyphs; IntroScreen OK | fixed (`Emoji` + `.font-emoji` stack `Segoe UI Emoji` / `Noto Color Emoji`; Big News type badges `+`/`!`/`i` instead of emoji) |

**Repro notes:** fresh new game screenshot (`screen.JPG`) — blue squares = river tiles (not wells); beige checkered ground = terrain noise (EB-1/2). IntroScreen emoji unaffected (EB-7 scope = in-game HUD only).

**Files touched:** `terrainGen.ts`, `terrainLayer.ts`, `renderer.ts`, `gameTypes.ts` (`TERRAIN_TILE_SIZE`), `simulate-10year.ts`, `simBuildUtils.ts`, `App.tsx`, `index.css`, `components/Emoji.tsx`, `AlertBar.tsx`, `GameHeader.tsx`, `BuildCatalogPanel.tsx`, `ContextualTutorialCard.tsx`, `BlacksmithForgePanel.tsx`, `FocusPanel.tsx`, `MapSetupScreen.tsx`.

---

## Batch EC — live playtest Jul 8 PM (7) **fixed**

| # | File | Sev | Bug | Status |
|---|------|-----|-----|--------|
| 1 | `App.tsx` + `groupEvents.ts` | 🔴 | **Cannot dismiss visitor / traveling players** — EB-6 fixed `bigNews` only; `activeEvent` HUD had no ×/Esc; may show two banners | **fixed** — `ActiveEventBanner`, `dismissActiveEvent`, `dismissedActiveEventIds`, bigNews mutual exclusivity |
| 2 | `App.tsx` | 🟠 | EB-6 scope miss (sub-issue of #1) | **merged → EC-1** |
| 3 | `audio/*` | 🟠 | Music tracks stack | **fixed** — `ensurePromise` concurrency guards in `backgroundMusic.ts` / intro |
| 4 | `economy.ts` / `tradeCaravans.ts` | 🟡 | Trade routes without Market | **fixed** 2026-07-30 — `hasCompletedMarket` gate in `establishTradeRoute`; Progress/hints/alerts require Market |
| 5 | `App.tsx` | 🟡 | Hooks after conditional return | **fixed** |
| 6 | — | ℹ️ | Sim does not test dismiss | **info** |
| 7 | `BUGS_TRACKER.md` | ℹ️ | False **0 open** | **info** |

**Repro (EC-1):** new game → day 4–7 visitors → top banner `🎭 …` cannot dismiss; Big News dismiss also failed until EC-2.

**Files touched (EC):** `App.tsx`, `gameTypes.ts`, `saveSchema.ts`, `simDelta.ts`, `gameLoop.ts`, `simWorker/*`, `audio/introMusic.ts`, `audio/backgroundMusic.ts`, `audio/director.ts`, `audio/bootstrap.ts`, `audio/session.ts`.

---

## Batch ED — playtest Jul 8 night (5) **fixed**

| # | File | Sev | Bug | Status |
|---|------|-----|-----|--------|
| 1 | `App.tsx` | 🟠 | Event / Big News banners use `fixed inset-0` — feel full-screen, block map | **fixed** — compact `top-14` toast (`w-[min(100%-1.5rem,20rem)]`) |
| 2 | `buildingActions.ts` + `commands.ts` | 🟠 | Auto-assign to job buildings missing / one-click only adds one worker | **fixed** — `autoStaffAllWorkers` + `autoStaffWorkers` cmd + App wiring |
| 3 | `gameWorker.ts` + `humanChat.ts` | 🟠 | No citizen chat bubbles — worker never loaded dialogue bank | **fixed** — worker static-imports `sim_dialogue_trees.json`; UI `preloadDialogueBank` |
| 4 | `worldGen.ts` + `groupEvents.ts` | 🟡 | Immigrants show age 0 | **fixed** — `finalizeSettlerAge` on immigrant/recruit paths |
| 5 | — | ℹ️ | Vitest/sim do not cover these UI paths | **info** |

**Files touched (ED):** `App.tsx`, `buildingActions.ts`, `commands.ts`, `worldGen.ts`, `groupEvents.ts`, `simWorker/gameWorker.ts`, `dialogueTrees.ts`, `humanChat.ts`, `simDelta.ts`.

---

## Batch EH — sidebar UI rehaul + audio concurrency + hunting-spot sprite mismatch (4) **fixed**

| # | File | Sev | Bug | Status |
|---|------|-----|-----|--------|
| 1 | `App.tsx` | 🟠 | Sidebar single-active tab felt crowded; text too small to read comfortably | **fixed** — converted to independent open/close accordion panels; bumped tab labels, panel headers, and body text one size up |
| 2 | `audio/backgroundMusic.ts` + `audio/introMusic.ts` | 🟠 | Multiple music tracks could start simultaneously, causing songs to overlap | **fixed** — added `ensurePromise`/`startPromise` concurrency guards; corrected `tryAutoplay()` HTML-audio sample flag |
| 3 | `App.tsx` + tab panel components | 🟡 | Right-sidebar panels hard to scan at `text-[9px]`/`text-[10px]` | **fixed** — bumped panel body text to `text-[10px]`/`text-[11px]` and section headings to `text-sm`; panels: Village, Frontier, Nature, Progress, Log, More + imported panel components |
| 4 | Building sprites / renderer | 🟠 | Wrong building sprite connected to hunting spot — should be `huntingspot.png` | **fixed** 2026-07-30 — preload + casing: lowercase `/sprites/huntingspot.png` (file rename; was typo/`Huntingspot`) |

**Files touched (EH):** `App.tsx`, `src/components/tabPanels/*`, `src/game/FocusPanel.tsx`, `src/game/PopulationPanel.tsx`, `src/game/VillageLeadershipPanel.tsx`, `src/game/EventLogPanel.tsx`, `src/game/RoadmapPanel.tsx`, `src/game/StatisticsPanel.tsx`, `src/components/FrontierPanel.tsx`, `src/components/CombatLogPanel.tsx`, `src/components/ChallengesPanel.tsx`, `src/components/CollapsibleSection.tsx`, `src/audio/backgroundMusic.ts`, `src/audio/introMusic.ts`.

---

## Batch EI — import-cycle cleanup **mostly fixed/mitigated** (2026-07-30)

Most multi-node cycles **broken** via `playerHuman`, `entityFactory`, `rivalPeace`, and leaf imports for research/education/stats/buildingActions. **Remaining risk** is `gameEngine` barrel re-exports (architecture hygiene only — not player bugs).

### Early fixed pairs (session 2026-07-12)

| # | Cycle | Fix |
|---|-------|-----|
| 1 | `humanSprites` ↔ `spriteLoader` | sheets/readiness moved to `spriteLoader` |
| 2 | `protocol` → engine/delta/commands | pure contract module |
| 3 | `stripBuild` ↔ `stripTopology` | `EnclosedArea` ownership |
| 4 | `forge` ↔ `combat` | `hasCompletedBlacksmith` in forge |
| 5 | `militiaBalance` ↔ `defenseStructures` | constant ownership |
| 6 | `economy` ↔ `tradeCaravans` | `resourceUtils` + trade route ownership |
| 7 | `villageLeadership` ↔ `worldGen` | `getAgeInYears` → dayCycle |
| 8 | `dayCycle` ↔ `moonHowler` | `dayCycleConstants` leaf |

### Multi-node (EI-1..15) — status 2026-07-30

| # | Cycle (summary) | Status | Notes |
|---|-----------------|--------|-------|
| EI-1 | combat → forge → juice → groupEvents → combat | **fixed** | juice + `playerHuman` + entityFactory |
| EI-2 | juice → groupEvents → … → simEffects → juice | **fixed** | same leaf cuts |
| EI-3 | groupEvents ↔ townHall ↔ villageLeadership | **mitigated** | `isRivalAtPeace` leaf; election/visitor edges thinned |
| EI-4 | groupEvents → entityIndex → … → groupEvents | **fixed** | entityFactory / spatial leaves |
| EI-5 | groupEvents → worldGen → stats → groupEvents | **mitigated** | stats uses `gameTypes`; no juice barrel edge via groupEvents |
| EI-6 | groupEvents → worldGen → entityCounts → groupEvents | **fixed** | entityFactory / counts leaves |
| EI-7 | groupEvents ↔ worldGen | **fixed** | groupEvents no longer imports worldGen for `createEntity`; one-way worldGen→`spawnVisitorGroup` |
| EI-8 | forge → juice → groupEvents → worldGen → forge | **fixed** | juice + playerHuman + entityFactory |
| EI-9 | groupEvents → … → research → education → groupEvents | **mitigated** | research/education leaf imports (no groupEvents barrel for juice) |
| EI-10 | groupEvents → … → research → groupEvents | **mitigated** | same |
| EI-11 | combat … frontierCombat → combat | **fixed** | juice/playerHuman + rivalPeace + entityFactory |
| EI-12 | groupEvents → … → frontierCombat → groupEvents | **mitigated** | rivalPeace leaf; frontierCombat ↛ groupEvents |
| EI-13 | combat … militiaBalance → combat | **fixed** | same as EI-11 family |
| EI-14 | forge … defenseStructures → forge | **fixed** | same family |
| EI-15 | groupEvents … militiaBalance → groupEvents | **fixed** | rivalPeace + leaf cuts |

**Residual (optional):** re-export hygiene on `gameEngine` barrel — may still *appear* in static graphs without runtime player impact.

**Also:** `playerHuman` extract (`isPlayerHuman` / counts) so juice/sim helpers stop importing `groupEvents`.

## Batch X — storyEvents import cycle (1) **fixed**

| # | Sev | Bug | Status | Fix |
|---|-----|-----|--------|-----|
| X-1 | 🟠 |  (added for signature stories) imported  from , which imports  → cycle . Under the election-gossip test's , the cycle made  re-enter the mocked module mid-init, so  captured the real  and the spy never fired (daily gossip roll silently missing in the plain-world test) | **fixed** |  now imports  from  (leaf, types-only imports); cycle gone; regression caught by  |

## Session fix log

| When | What |
|------|------|
| 2026-07-07 | Created tracker; verified ~68 pre-existing fixes |
| 2026-07-07 | **Coded batch:** GameLoop `syncAfterWorkerMutation` + `commandChain` + `notify(force)`; `grantDivorce` wife-first when wife cheats; `rebuildChildrenIds` single-pass Set; renderer rain single-stroke batch; `pop > beds` → warn tone; affair cohabit mult; conception lover via `ctx.playerHumans` |
| 2026-07-07 | **Test hardening:** `seededRandom` + `simInvariants` helpers; GameLoop notify/catalog tests; birth same-tick integration; 30-day seeded social sim; wife-cheater maiden surname; visitor lover gate; prison integration de-flaked; `applyCommandLocal` force-notify fix |
| 2026-07-07 | **Batch A:** birth date, adoptive childrenIds, building footprint, strip replace validation, great_city progress, barracks guards, first_birth tutorial, full-moon colony day |
| 2026-07-07 | **Batch B (22):** humanSprites ready, festival daysLeft/cooldown, forge jam, CSV escape, raid queue, worker import, EventLogPanel feedback, challenge pop count, SPECIES_CONFIG imports, raid camp center, wander prune, repair wood, tribute cap, addBigNews Node-safe, light raid casualties; deleted kopie files |
| 2026-07-07 | **Tracker:** Added Batch C (20 sim/UI items) — mostly open; next priority #1–#4 critical/high |
| 2026-07-07 | **Batch C (20):** finalizeHumanDeath, plague roll filter, PopulationPanel construction workers, founding wildlife birthYear, townHall leader check, renderer names/weather, paramour divorce, cornerArms render, election guard, camp spiral, appliedSaveMigrations, replenish log guard, allLivingHumans dedup, animal death age filter |
| 2026-07-07 | **Tracker:** Added Batch D (17 simBuffers/render SoA items) — all open; priority #1–#3 critical/high |
| 2026-07-07 | **Batch D (17):** renderMeta alignment, structuredClone deltas, slot bounds, buffer pool, bucket cache — all fixed |
| 2026-07-07 | **Batch E (15):** worker buffer lifecycle, init race, command validation, proto check, importSave render invalidation |
| 2026-07-07 | **Master pass:** App villageStats/first-night/big-news, dayCycle production tick, adjacency index, tracker reconciliation |
| 2026-07-07 | **Tracker:** Added Batch F (12 UI component audit items) — forge disabled logic, build catalog types/guards, combat log parsing, menu portal, food alert duplication |
| 2026-07-07 | **Batch F (12):** forge disabled/occupants, build catalog hotkeys/guards/category, combatKind stats, tutorial action binding, challenge tone, menu portal, frontier raid const, unified food alert |
| 2026-07-07 | **Batch G (10):** addBigNews ids, wolf migration energy, livingHumanAt, tryGraduateHumanChild, chatTicks clear, hasPlacedHouse latch, grassEcology dedup, WEREWOLF_TAME_LINES readonly |
| 2026-07-07 | **Sim harness:** prison guard steal-from-any-worker, earlier church/prison build, imprison/release live log |
| 2026-07-07 | **Batch H (9):** renderer SoA shims, grid viewport, night-glow cull, walk threshold, terrain dispose, flash alpha |
| 2026-07-08 | **Remaining master items:** `saveLoad` calendar day, `populationGrowth` snapshot, affair conception site, weather particles on resize, `pushTransientParticle`, FocusPanel buildings, `GameWorkerHost` queue/upload/headless tick |
| 2026-07-08 | **Quality:** `npm run build` clean; `npm run lint` **0 errors** (70 fixed — App ref sync, catalog state, test imports); **317** vitest passed (3 skipped); dialogue-tree chat + tests; `/check-work` PASS |
| 2026-07-08 | **Batch I (9):** `killHuman` widow routing; `isSettlerRelationshipEntity` for Moon Howler marriages; `tickQueries.ts` pairwise hotspot elimination; collision-free social integration ids; **319** vitest passed |
| 2026-07-08 | **Batch J (3):** `isKillableSettlerEntity` + `markWildlifeDead`; `test:types` 17 errors fixed; CHANGELOG `recordWildlifeDeath` doc nit |
| 2026-07-08 | **Batch K (6):** `drawRenffrOmen` canvas save/restore + subtitle centering; `renffrRng` deterministic trigger/shuffle/scatter; `shuffleArray`; `isPlayerHuman` JSDoc |
| 2026-07-08 | **Batch L (6):** `persistCurrentGame`; auto-save while paused; Load after auto-save; load error toasts; worker export timeout; runtime field strip |
| 2026-07-08 | **Batch M (4):** `isReusableSpatialGrid`; `syncMobileSimGrid` / `syncGrassRenderGrid` stale-clone guard; `gameEngine` grass reuse gate; `shallowCloneWorld` runtime strip; **328** vitest |
| 2026-07-08 | **Batch N (7):** Moon Howler 14-day transform/revert schedule; tick-calendar full moons; guaranteed curse when none active; Church dawn cure (18% RNG); same-night transform; `nightFall` alert; debug spawn transform; **349+** vitest (`moonHowler.cycle.test.ts`) |
| 2026-07-08 | **Batch O (3):** `reconcileOrphanedMarriages` after entity prune; top-level `await preloadDialogueBank()` in vitest setup; prison test seed 123; social integration seed-42 green; **358** vitest |
| 2026-07-08 | **Batch P (3):** caught-affair divorce after prison teleport (`caughtInAct`); `dissolveMarriage` + `formatCaughtCheaterDivorceDetail`; husband/wife both cheat + either spouse divorces; affair.test **18** |
| 2026-07-08 | **Batch Q (15):** audit table logged — `syncPartnerResidence` homelessness; werewolf occupant sync; taming UX; challenge progress; forge/tutorial crash risks; wall strip unlock; perf + rival overlap (**open**) |
| 2026-07-08 | **Batch R (6):** Renffr omen NL audit — maps to Batch K #1–#6; `drawRenffrOmen` save/restore + subtitle; `renffrRng` + `shuffleArray` (**fixed**, cross-ref only) |
| 2026-07-08 | **Batch S (17):** App.tsx + panels NL audit — stale `handleCanvasClick`/`world` closure, `clickOriginRef`, `fixDefaultNames` mutation, bigNews dismiss memo/interval, panel crashes, save race (**open**) |
| 2026-07-08 | **Batch T (87):** imported from `bug_audit.md` → [BATCH_T_AUDIT.md](./BATCH_T_AUDIT.md) (**72 open**, 15 info) |
| 2026-07-08 | **Batch U (14):** gameEngine/education/worker audit → [BATCH_U_AUDIT.md](./BATCH_U_AUDIT.md); U-1 calendar day **verified fixed** in tree |
| 2026-07-08 | **Batch V (15):** simBuffers/render SoA audit → [BATCH_V_AUDIT.md](./BATCH_V_AUDIT.md) (**open**) |
| 2026-07-08 | **Batch W (12):** simWorker protocol — command/render split, headless commands, delta-before-render, `sendCommand` reject (**fixed**) |
| 2026-07-08 | **Batches Q/S/U/V/T + AP:** mass fix session — **148** items coded; tracker **0 open** / **2 partial**; **385/387** vitest; `lifeSimulation.batchT.test.ts`, `batchT.saveTradeGroup.test.ts`, dayCycle.* tests added |
| 2026-07-08 | **Test debt cleared:** `worldGen.ts` `recordBirthYear` opt for founding wildlife (`birthYear: -1`); `stats.test.ts` green; `lifeSimulation.prison.test.ts` audit fixes (`withRepeatingRandom`, calendar pin, mock cleanup); `_debug.prison.test.ts` deleted; **387/387** vitest |
| 2026-07-08 | **T-M14/T-M41 + tracker audit:** partial→fixed; Batch T **68/19/0**; affair.test +3; integration 60-day scandal assert dropped; **390/390** vitest; registry **415** status-closed / **429** IDs |
| 2026-07-08 | **`benchmark-city.ts` patch:** steady p95 gate; per-tick simFocus; metrics after warmup; `exitCode` CI — see `CHANGELOG_PRIVATE.md` |
| 2026-07-08 | **`perf-97.ts` patch:** seeded spawns, alive min/final, optional dialogue preload, `SIM_FULL_SIM` focus toggle |
| 2026-07-08 | **Batch AA (7) + AB (9) + AC (5):** spatial grid layout reuse; population snapshots + narrow-phase metrics; `absorbedEntityIds` guards; grid/fallback parity; `getHousemates` Human guard; `tickQueries.test.ts`; commit `b5b6bd0` pushed |
| 2026-07-08 | **Batch AD (8):** `viewState.ts` save/load — simplified `sanitizeCamera`, safe parsers, entity/building index, immutable `clampCameraTarget`, persist transient + UI overlay; `saveLoad.ts` restore; `viewState.test.ts` **13** tests (**fixed**) |
| 2026-07-08 | **Batch AE (6):** `populationGrowth.ts` — `buildGrowthDetail`, `formatHousingCapReason`, `getFoodAmount`, `openCapSlots`, per-tick snapshot cache, `getOpenBedsFromPop` clamp; `populationGrowth.test.ts` **11** (**fixed**) |
| 2026-07-08 | **Batch EA (7):** road layout stamp; alive repair workers; grass bounds; worker import notify; removed farm proximity + `BuildingProximityIndex`; event-driven `AdjacencyIndex`; `spawnGrassPatch` bounds |
| 2026-07-08 | **Batch EB (7):** playtest — terrain/sim/emoji coded; EB-6 dismiss marked fixed prematurely — only `bigNews` path; `activeEvent` still blocked play (EC-1) |
| 2026-07-08 | **Batch EC (7):** live playtest PM — EB-6 missed `activeEvent` path; music overlap; trade-route gate open; tracker falsely showed **0 open**; **no item closed without player confirm** |
| 2026-07-12 | **Batch EG (16):** post-refactor stabilization pass — `TICKS_PER_DAY` top-level TDZ fixed in `villageLeadership.ts`, `frontierCombat.ts`, `lifeSimulation.ts`, `tradeCaravans.ts`, `townHall.ts`, `speciesConfig.ts`; restored `backgroundMusic.ts` from git HEAD; recreated `simHelpers.ts`; deduplicated `simeffects.ts`/`simEffects.ts`; added missing exports (`CAMERA_ZOOM_PRESETS`, `loadShowSimTick`/`saveShowSimTick`, `challenges` rename); implemented settler-count denorm (`workingSettlers`/`idleSettlers` on `WorldState`); partner-id map for relationship lines; outgoing raid/counter-raid march lines in `renderer.ts`; lint clean in `huntrenderer.ts` and `simulate-10year.ts`; `npm run lint` and `npm run build` green |
| 2026-07-12 | **Roadmap decision:** `simulate:20year` full 172800-tick gate deferred — developer will validate long-term stability via actual play sessions; smoke test (8640 ticks) remains green |
| 2026-07-12 | **Batch EH (4):** sidebar accordion rehaul — independent open/close tabs, larger fonts/spacing; audio concurrency guards in `backgroundMusic.ts` + `introMusic.ts`; `npm run lint` and `npm run build` green |
| 2026-07-12 | **New open bug:** hunting spot uses wrong building sprite — expected `huntingspot.png` (reported during playtest) |

| 2026-07-12 | **Batch EI (8):** import-cycle cleanup — `humanSprites`↔`spriteLoader`, `simWorker/protocol` pure contract, `stripBuild`↔`stripTopology`, `forge`↔`combat`, `militiaBalance`↔`defenseStructures`, `economy`↔`tradeCaravans`, `villageLeadership`↔`worldGen`, `dayCycle`↔`moonHowler`; **15 open cycles** logged above; `graph.md` regenerated; lint/build green |
| 2026-07-30 | **Re-verify open/partial:** EH-4 **fixed** (`spriteLoader` preload typo). EC-1/EC-3 + ED-1..ED-4 **code present** (still partial until play confirm). **EC-4 still open** — trade routes no Market gate. EI-1..EI-15 still architecture debt (`groupEvents` hub; `tickQueries` renamed `simQueries`). |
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
