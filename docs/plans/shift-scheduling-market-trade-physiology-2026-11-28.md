# Wilderfolk — Unified duty, Market trade and physiology-based productivity

**Document type:** feature architecture and phased Codebot execution plan, based on [CODEBOT_FEATURE_TEMPLATE.md](CODEBOT_FEATURE_TEMPLATE.md).
**Status:** ALL OWNER DESIGN DECISIONS D1–D8 CONFIRMED — NOT IMPLEMENTED. D8-A selected on 2026-12-02 under the owner's instruction to prevent lost worked hours. Technical review incorporated on 2026-12-01; approval of this plan is not approval to merge implementation.
**Evidence baseline:** main commit [427771660bc9130dd9ac1d03d7c5a4411d657f9d](https://github.com/Rengerams/wilderfolk/tree/427771660bc9130dd9ac1d03d7c5a4411d657f9d), inspected through GitHub on 2026-11-28. Re-read all affected files against the actual implementation branch before editing. Source line numbers are approximate navigation anchors, not stable contracts; identify symbols and verify current code.
**Authority:** [AGENTS.md](../../AGENTS.md), [command rules](../command.md), [ownership overview](../../OWNERSHIP_OVERVIEW.md), [decision registry](../../src/game/simulation/decisionRegistry.ts).

## 0. Feature contract

| Field | Answer |
| --- | --- |
| Feature name | Unified workplace duty, Market-owned trade, removal of hidden schedule fatigue |
| User-visible result | Settlers follow their real workplace shifts, the Market contains trade management, and visible stamina, sleep/rest and nutrition explain needs-related production penalties. |
| Origin / priority | Direct owner request, 2026-11-28: three separate implementations following the source audit. |
| Target version | 0.6.5.2, verified in AGENTS.md; working package version stated there is 0.6.5.1. |
| Authoritative design | Sections 1–4 of this plan; existing domain rules remain authoritative except for explicit changes. |
| Current status | NOT IMPLEMENTED — existing shift owners, trade pipeline and fatigue/attendance owners are present, but not consolidated as requested. |
| Main owners | A: workDuty.resolveShift and existing roster/schedule owners. B: tradeCaravans and existing economy/skill owners. C: humanPhysiology.getHumanNeedsWorkMultiplier and attendance owners. |
| State affected | A: derived duty only, existing work/venue schedules unchanged. B: existing tradeRoutes, resources, caravan entities and logs only. C: remove Entity.scheduleFatigue; retain existing attendance, needs and career fields. |
| Existing save compatibility | Preserve format 1 and audited unversioned releases 0.6.5.0–0.6.5.2 from saveSchema.ts. Retire only obsolete schedule fatigue data at canonical serialization/load boundary; no history backfill. |
| Scope excluded | General directory reorganization, village anchor/perimeter redesign, new diplomacy rules, new needs bars, new fatigue system, new trade route types, new jobs, general balance overhaul. |
| Delivery approach | Four reviewable implementation PRs: A1 duty contract → A2 hospital rotation → B trade → C physiology and attendance. Each cuts over its own complete pipeline; no simultaneous old/new execution. |

**Problem:** duty scheduling is partially centralized but hospital next-shift and commute calculations leak into humanTick and status projections; trade rewards and village-wide production depend on civic officials and the renderer independently chooses a trade hub; fatigue duplicates physical needs and stores a hidden overtime penalty.

**Solution:** extend existing rule owners and migrate their callers. Use one read-only duty result, one Market-oriented trade calculation and route UI, and one needs-related work multiplier. Preserve attendance as a separate factual record of work, not a physical need.

**Risks:** midnight/week transitions; next-shift sleep/commute; hospital/prison staffing gaps; trade reward rounding and outstanding cargo; renderer/simulation agreement; production before midnight; old saves retaining obsolete fields; career credits for absent workers; additional allocations in realtime paths.

**Done means:**

1. Hospital, prison, venue and ordinary work resolve current duty and explicitly requested upcoming duty through the same public duty owner; actual absolute shift times drive sleep, commute and labels.
2. Hospital roster genuinely rotates when fully staffed, without introducing contiguous double shifts; prison handovers and weekly rotation remain intact.
3. Market is the commercial entrypoint. All route controls and status use one UI projection and one existing command path, including emergency material purchases before a Market exists.
4. Town Hall officials no longer directly increase caravan rewards or other settlers' production; only eligible home Market merchants and existing trade research affect the commercial bonus. Permanent civic production efficiency is removed, not transferred to the Market.
5. The route overlay agrees with the actual caravan destination, including fallback behavior.
6. No live schedule fatigue field, penalty, warning or parallel recovery rule remains. Existing needs and attendance determine output; actual work still advances careers.
7. Save/worker parity, deterministic tests and both architecture registers are verified separately for each PR.

### 0.1 Non-goals and invariants

- Preserve ordinary default 07:00–16:00, player-configurable non-wrapping work window, existing workday rules, venue opening/service policy, school and apprenticeship rules, special Moon Howler priest duty, barracks patrol assignment and deployment/equipment eligibility. Do not equate opening hours with worker attendance.
- Preserve hospital eight-hour shifts, prison nine-hour shifts with one-hour overlaps, custody/presence, and existing automatic staffing limits. Proposed hospital rotation correction is explicitly scoped in §2.
- Preserve trade eligibility, cost, resource ledgers, research modifiers, material purchase exemption, departure/arrival timing, storage limits and cargo refund semantics. No new caravan lifecycle.
- Preserve the existing needs owner, sleep/stamina/nutrition progression and thresholds unless a regression proves a specific necessary fix. Do not infer new health penalties or retune physiology without approval.
- Preserve actual attendance, site/job provenance, offscreen equivalence, production timing and career history. No artificial warnings or victory conditions.
- New file/function names below are proposed targets, not claims about existing exports. No unapproved broad folder moves.

### 0.2 Owner decisions — CONFIRMED 2026-12-01 / D8 2026-12-02

| ID / phase | Approved policy |
| --- | --- |
| D1 / A2 | Daily hospital rotation: advance the roster offset by one per absolute calendar day. Exactly min(eligible posted doctors, 3) planned slots on a stable roster, at most one 8h shift per doctor per calendar day; remaining doctors rest. Daily +1 rotation is the stable-roster preference. Across roster changes enforce at least 8h between committed shifts; safety overrides coverage where infeasible. |
| D2 / A2 | Preserve uncovered slots when fewer than three doctors are posted: one doctor covers night; two cover night/day. Rotate people among covered slots; do not extend working hours or rotate the uncovered clock slots. A safety-blocked or vacated slot remains uncovered rather than scheduling an unsafe replacement; coverage is a target, not a guarantee under roster changes. |
| D3 / B | Only eligible merchants assigned to the canonical home/hub Market contribute to the bonus. The partner settlement is the outbound destination, never the source of the home bonus. No bonus from other Markets or Stores. |
| D4 / B | Retain research multiplier and commercial factor 1 + min(0.30, eligibleMerchantCount * 0.06 + meanRawMerchantSkill * 0.0015), neutral 1 for no eligible crew. Use the sole eligibility predicate owned by tradeCaravans (see §2 B): unique living adult player Merchants assigned and rostered to the actual completed home Market, neither jailed nor deployed. Valid assignment, not momentary presence. Any non-Market hub or no eligible crew yields neutral commercial factor 1. Raw skill intentionally mirrors the former civic formula, rather than adding production DNA/aptitude modifiers. Three merchants plus mean skill 80 reach the cap; further skill yields no additional trade bonus at full staffing. |
| D5 / C | Attendance-based production and XP only for actual current-day work, including actual weekend work where applicable. Retain historical hours/site/job as history, never pay them again merely because no new sample exists. No extra non-workday output or legacy schedule-only production credit. |
| D6 / C | Career credit is based on actual witnessed work hours, not scheduled hours (9h scheduled, 4h present → 4h supplied to career owner). No credit for zero attendance. Preserve the existing career owner's day-based progression, qualification and idempotence; do not introduce fractional career days or new thresholds. Mobile hunters retain their existing field-work attendance rule. |
| D7 / B | Remove the Town Hall's permanent village-wide production multiplier entirely, without replacement. Officials and the leader must not multiply unrelated settlers' output or workshop forecasts. Preserve independent research, actual civic services, immigration, reputation, petitions, elections and explicitly triggered festivals; D7 is not removal of those distinct mechanics. |
| D8 / C | Approved implementation: one calendar-day settlement after the final realtime attendance sample (23:55 at the current 12 ticks/hour), before resetting attendance. All qualified actual work in that calendar day is visible to every applicable attendance-dependent settlement exactly once. No lost midnight or late-shift ticks, no duplicate output/XP, no carry-over payout, no extra production pipeline. Existing day/interval eligibility remains; unrelated timed services/events retain their cadence. Owner delegated the technical choice to ensure no hours are lost; choose A, not the remainder-based alternative. |

D1–D8 are binding for implementation. No owner decision remains open. D5 deliberately changes the existing non-workday production benefit; D6 deliberately changes the scheduled-hours career policy. Neither policy change alone is a confirmed bug. Loss of site/job provenance and attribution to an unrelated current workplace are separate technical defects.

## 1. Mandatory repository reconnaissance

The GitHub planning pass inspected the template, AGENTS rules and target version, command-document sections, package scripts, relevant registry and ownership entries, source functions and the recursive tree of the pinned baseline. Source excerpts provide static evidence; no local checkout, gameplay reproduction, timing measurements or implementation tests have been run. This is not a completed execution audit.

Before each implementation PR:

1. Read AGENTS.md and docs/command.md in full; verify the actual shell on the coding host. Read package.json and discover the current targeted test command with npm test -- help.
2. Re-read ownership/decision registers and relevant architecture; reconcile any concurrent PR changes before editing.
3. Search every affected symbol, import, state field, string, schema path, guard and test, including private helpers and generated ownership inventories. The migration map below is the required minimum, not a claim that code search has found every consumer.
4. Trace gameLoop → gameTick → existing realtime/systems/daily layers and command handling, including main-thread fallback and worker projections. Inspect gameWorker.ts, GameWorkerHost.ts, simPrep.ts and simDelta.ts where affected.
5. Check the existing bug index and protocol before reporting defects; record confirmed bugs with evidence and status in the implementation PR.
6. Reuse → improve → narrowly generalize. Resolve ownership conflicts before writing code. Verify source guards, lint, dependency cycles and call graph.

### Evidence ledger

| Responsibility | Canonical current owner | Actual caller/cadence | Reads/writes | Decision |
| --- | --- | --- | --- | --- |
| Ordinary and venue configuration | [workSchedule.ts](../../src/game/workSchedule.ts), [venueSchedule.ts](../../src/game/venueSchedule.ts) | Existing schedule commands; duty/read projections | world.workSchedule, tavernSchedule, hotelSchedule; existing command writes | KEEP |
| Individual duty | [workDuty.ts](../../src/game/workDuty.ts): resolveShift, resolveArmedDuty | humanTick, humanStatus, workAbsence, combat | Assignment, roster, clock; read-only | EXTEND existing duty boundary |
| Hospital roster | [hospitalShifts.ts](../../src/game/hospitalShifts.ts): hospitalDoctorRoster, private hospitalDoctorSlotForDay, doctorHospitalShift, isHospitalDoctorOnShift, isHospitalDoctorCommuteTime | Duty, humanTick, humanHospitalBehavior, workAbsence, SelectedBuildingPanel | Occupants and calendar; read-only | MODIFY roster/duty projection; remove duplicate time calculations |
| Prison roster | [prisonShifts.ts](../../src/game/prisonShifts.ts): prisonDutyForGuard, prisonRoster, shiftCoversHour | workDuty, guard/presence/UI | Guard IDs, tick; read-only | KEEP policy; use absolute shift result |
| Shift execution | [humanTick.ts](../../src/game/humanTick.ts): tickHumans | Realtime human loop | Existing movement, attendance and needs writes through owners | MODIFY to consume duty result, not compute parallel rosters |
| Trade command/lifecycle | [tradeCaravans.ts](../../src/game/tradeCaravans.ts): canEstablishTradeRoute, establishTradeRoute, tickTradeCaravans, tryAdvanceCaravanLeg | Worker command, systems pulse, human movement | tradeRoutes, entities, resources, ledgers, log via existing owners | KEEP lifecycle |
| Commercial multiplier | townHall.ts: getTownHallTradeMultiplier; tradeCaravans.ts: tradeMultiplier | Caravan arrival | Officials, Official skill, research; pure | REMOVE civic bonus; move responsibility into trade owner |
| Village-wide civic production multiplier | townHall.ts: getTownHallGovernanceEfficiency | dailyBuildingEconomy and workshopEconomy | Completed staffed Town Hall, roster count, leader assignment; pure | REMOVE under D7, no replacement |
| Hub geometry | tradeCaravans.getTradeHubCenter; renderer/humans.drawTradeRouteLines | Caravans; render frame | Buildings, positions; pure | One hub selection rule |
| Trade UI | components/tabPanels/ProgressTabPanel.tsx; App.tsx open_trade; GameHeader.tsx | Existing Progress → Trade and header/alerts | Routes and eligibility; route command callback | One reusable route panel, reachable from Market |
| Attendance | scheduleFatigue.ts: recordScheduleWorkTick, recordPresentWorkTick, getWorkdayAttendance, getPracticedJobForCompletedDay | humanTick, tickLayerDaily, economy, ecology, townHall | Existing attendance fields; recorders write, queries read | KEEP, rename module |
| Fatigue | scheduleFatigue.ts: resolveDailyScheduleFatigue, getScheduleFatigue, getScheduleProductivityMultiplier | Midnight, production/workshop | Entity.scheduleFatigue plus attendance reset | REMOVE fatigue portion; preserve settlement |
| Needs | [simulation/humanPhysiology.ts](../../src/game/simulation/humanPhysiology.ts): getHumanNeedsWorkMultiplier | Production/workshop | Entity.needs; pure | Sole needs-related productivity multiplier |
| Daily attendance/career | dailyScheduleFatigue.ts: resolveDailyVillageScheduleFatigue | tickLayerDaily midnight | Attendance snapshot; careerHistory through existing owner; fatigue eventLog | MODIFY, rename, preserve career dispatch |
| Save contract | gameTypes.ts: Entity; saveSchema.ts: ENTITY_PERSISTED_FIELDS, SAVE_FORMAT_VERSION | Load/save/worker | Attendance fields explicit; scheduleFatigue type exists but not listed in this explicit persisted-field list | Inspect actual whole-entity serialization; remove obsolete field without losing other data |

**Architecture conflict check:** workDuty already owns duty selection; do not create a replacement scheduler. The existing trade lifecycle remains the sole route/resource writer. Fatigue is explicitly registered as a separate mechanic today, so removing it requires a deliberate register cutover, not an additional multiplier.

### 1.1 AS-IS architecture (verified source)

**A — duty**

    humanTick.tickHumans / humanStatus / workAbsence
      -> workDuty.resolveShift(state, entity, workplace, hour)
      -> workSchedule / venueSchedule / prisonDutyForGuard / hospital on-shift predicate
      -> current onShift, next clock-hour metadata, optional prisonDuty
      -> humanTick separately searches hospital shift starts and computes commute branches
      -> humanSchedule.preShiftSleepPlan, movement and attendance
      -> inspector/roster status

workDuty.ts, resolveShift doctor branch (71–74, return at 73 on inspected main) returns unused next.hour = 0 for a doctor regardless of roster (internal placeholder, not a displayed midnight shift); prisonDutyForGuard already returns an absolute start tick, handling prior night's watch across midnight and weekly rotation. humanTick.ts, tickHumans (commute/next-shift block, approximately 586–664 on inspected main) computes prison commute, scans today's/tomorrow's hospital shift, and selects venue/day commute paths separately. workAbsence independently checks hospital commute/on-shift; humanStatus.ts:320–325 falls back to ordinary schedule hours for hospital/prison; the visible defect is the wrong ordinary 07:00–16:00 inspector schedule, not a displayed midnight shift. hospitalDoctorRoster uses (day * 3 + slot) modulo crew size, with a mathematically inverse helper; exactly three doctors never rotate. For fewer than three doctors only the first one/two slots are covered. This last point is current policy, not proof of a bug by itself.

**B — trade**

    ProgressTabPanel trade / App open_trade / header
      -> existing establishTradeRoute worker command
      -> tradeCaravans.canEstablishTradeRoute and establishTradeRoute
      -> tickLayerSystems.tickTradeCaravans
      -> humanTick carrier movement / tryAdvanceCaravanLeg
      -> tradeMultiplier = research multiplier * Town Hall bonus
      -> applyImports / existing resource and food-ledger owners / eventLog
      -> existing worker/view projection
    renderer/humans.drawTradeRouteLines independently selects a hub

townHall.getTownHallGovernanceEfficiency separately returns 1 for an unstaffed hall, otherwise min(1.18, 1.05 + occupants * 0.02 + 0.05 when leader is on the roster). At normal three-slot capacity, the bonus is 11% or 16% with the leader. dailyBuildingEconomy.ts (globalEff, approximately lines 399–401) and workshopEconomy.ts (governanceMultiplier, approximately lines 101 and 119) both apply it. describeTownHallPerks advertises efficiency. These are distinct from trade, immigration and festival mechanics.

tradeCaravans.ts:12 imports getTownHallTradeMultiplier; tradeMultiplier at approximately 45–47 calls it. townHall.ts, getTownHallTradeMultiplier (locate by symbol; anchors vary across revisions), returns 1 + min(0.30, officials * 0.06 + Official skill average * 0.0015), or 1 without a staffed hall. Market already requires trade_1 research, has three worker slots, and maps to JobType.Merchant (buildings.ts and gameTypes.ts). Store also maps to Merchant, so job alone cannot establish Market eligibility. Long-range route establishment requires a completed Market, except gold-for-material purchases. getTradeHubCenter prioritizes Market, Store, Town Hall and Workshop, then any completed building or settler/map fallback; the renderer instead finds the first matching building in array order and uses its own geometry. ProgressTabPanel.tsx:255 onward currently contains the route list.

**C — fatigue and attendance**

    humanTick.tickHumans
      -> scheduleFatigue.recordScheduleWorkTick / recordPresentWorkTick
      -> dailyBuildingEconomy / workshopEconomy:
           attendance + min(schedule productivity, human needs multiplier)
      -> tickLayerDaily midnight:
           practiced-job check / skill decay
           dailyScheduleFatigue.resolveDailyVillageScheduleFatigue
           -> resolveDailyScheduleFatigue -> fatigue and attendance settlement
           -> recordCareerWork / advanceCareerProgression
           -> optional village overtime event
      -> WorkSchedulePanel.readVillageFatigue / scheduleFeedback preview

scheduleFatigue.ts:68–91 settles against the fixed nine-hour baseline: excess hours ×10 minus 4 base recovery and 3 per short hour, clamped to 0–100. The productivity multiplier falls to 0.65. This recovery ignores actual sleep. humanPhysiology.ts:207–212 already returns the clamped weakest reserve from nutrition/20, rest/20, stamina/15 with a 0.55 floor. Both production consumers take the minimum of these two separate penalties. getWorkdayAttendance distinguishes schedule/presence samples and deployment, but takes a caller-selected mobileShift boolean. Production chooses mobility by current assigned HuntingSpot; getPracticedJobForCompletedDay chooses by recorded Hunter job; workshop, dailyEcology.calculateEcosystemMetrics and townHall.tickScheduledTownHallAudiences omit the flag. dailyBuildingEconomy and townHall audiences substitute workerBuildingId when attendance.siteId is missing. In the inspected main, dailyEcology instead explicitly rejects missing/mixed site IDs, so do not claim that it also substitutes the current site without re-verifying. No positive sample can fall back to last-worked hours. Midnight career dispatch currently receives result.workedHours (scheduled hours), despite the comment saying witnessed attendance. On non-workdays, only prior hours are restored, not site/job provenance. Retaining Friday hours for later production is intentional old policy; loss of provenance and current-site substitution are the actual defects. D5 removes the deliberate fallback benefit and D6 changes career policy.

| Current owner / function | Cadence / result | Reads | Writes | Gap |
| --- | --- | --- | --- | --- |
| workDuty.resolveShift | Per duty query; current shift and clock-hour metadata | Work schedule, workplace, roster, tick | None | Missing uniform absolute shift result |
| hospitalShifts roster/slot/commute | Per query; doctor window | Occupants, day/tick | None | False rotation for 3; overlapping callers |
| prisonShifts.prisonDutyForGuard | Per query; active or upcoming duty | Crew, tick | None | Reuse existing midnight semantics |
| humanTick.tickHumans | Realtime | Duty, commute routes, needs | Existing entity state | Duplicated scheduling/next-start decisions |
| tradeCaravans.tradeMultiplier | Arrival | Research, officials | None | Wrong domain bonus |
| tradeCaravans.getTradeHubCenter | Spawn/movement/arrival | Buildings, settlers | None | Renderer implements divergent selection |
| tradeCaravans.establishTradeRoute / tickTradeCaravans / tryAdvanceCaravanLeg | Command / systems / arrival | Routes, cargo, storage | Existing route/resource/entity/log fields | Reuse |
| scheduleFatigue recorders / getWorkdayAttendance | Realtime / production | Job, age, presence, sites | Attendance counters only in recorders | Keep separate from physiology |
| scheduleFatigue.resolveDailyScheduleFatigue | Midnight | Scheduled ticks, fatigue | Fatigue, last hours/site/job and counter reset | Remove independent fatigue |
| dailyScheduleFatigue.resolveDailyVillageScheduleFatigue | Midnight | Entity list, building index | Attendance via owner, careers via owner, overtime log | Retire fatigue loop semantics; preserve daily settlement |
| humanPhysiology.getHumanNeedsWorkMultiplier | Production projection | needs | None | Reuse without second fatigue penalty |

### 1.2 Baseline and protected behavior

| Existing contract | Evidence | Preserve? | Regression files (verified present) |
| --- | --- | --- | --- |
| Ordinary work window and clock | workSchedule, dayCycleClock | YES | tests/workSchedule.bounds.test.ts; tests/workSchedule.test.ts |
| Hospital shifts and care/pregnancy priority | hospitalShifts, humanHospitalBehavior | YES, except explicit rotation/timing fix | tests/hospitalShifts.test.ts; tests/hospitalWalk.regression.test.ts; tests/pregnancyHospitalWork.test.ts |
| Prison overnight watch, handover, festival and stay | prisonShifts, humanTick | YES | tests/prisonShifts.test.ts; tests/prisonFestivalWorkContinuity.test.ts; tests/prisonGuardOnDuty.postStay.test.ts |
| Venue service and work-status reasons | venueSchedule, workAbsence | YES | tests/venueSchedule.test.ts; tests/workAbsence.reasons.test.ts |
| Trade prerequisites, purchases, iron, refunds | tradeCaravans | YES | tests/tradeRoutes.eligibility.test.ts; tests/tradeImports.iron.test.ts; tests/tradeCaravan.carrierRetention.test.ts |
| Route text and initialization | economy, trade UI | YES except ownership/copy | tests/tradeRouteRewards.copy.test.ts; tests/tradeRoutes.bootstrap.test.ts |
| Needs progression and minimum work multiplier | humanPhysiology | YES | tests/humanNeeds.calibration.test.ts; tests/humanNeeds.restAndWell.test.ts |
| Actual production attendance, skills and careers | scheduleFatigue, careers, daily economy | YES; correct false credit where evidenced | tests/production.attendancePacing.test.ts; tests/skills.attendanceOwner.test.ts; tests/careers.history.test.ts; tests/careers.progression.test.ts |
| Existing legacy save and worker contract | saveSchema, simWorker | YES except retired field | tests/saveLoad.valueIntegrity.test.ts; tests/saveLoad.workerRngSnapshot.test.ts; tests/workerMainThread.parity.test.ts |

Time and memory baselines: NOT MEASURED. Existing work scheduling is realtime, trade systems/arrival driven, fatigue settlement daily. No new cadence is authorized.

## 2. TO-BE architecture — one canonical pipeline per decision

### A. Unified duty and shift timing

    KEEP: existing schedule commands and realtime humanTick
      -> MODIFY: workDuty.resolveShift (single workplace duty contract)
      -> KEEP/MODIFY: workSchedule, venueSchedule, hospitalShifts, prisonShifts
      -> MODIFY: absolute active/upcoming shift windows from their policy owners
      -> KEEP: existing commute/path quotation and humanSchedule.preShiftSleepPlan
      -> MODIFY: humanTick consumes duty timing and movement plan; workAbsence reads same result
      -> MODIFY: humanStatus and roster UI display same actual shift

Keep different workplace policies; unifying their interface does not mean making all workplaces use the ordinary schedule. No new timer, global roster state or generic manager.

Proposed public contract in workDuty.ts: migrate resolveShift(state: WorldState, entity: Entity, workplace: Building | undefined, includeUpcoming?: boolean) to return onShift, kind, current: DutyWindow | null, optional upcoming: DutyWindow | null (omitted when not requested), existing patrolAssignment/moonPriestDuty and necessary prison metadata. Default is current-only; humanTick requests upcoming only for its actual sleep/commute consumers, preserving player-only ordinary-work lookahead. Status may request upcoming only for an explicitly selected worker; workAbsence requests it only when evaluating a real commute. Combat, leisure, relationship gates and other boolean consumers must not trigger calendar searches. Do not construct closures, full roster arrays or caches per query. One policy owner computes each window; opt-in is an execution contract, not another scheduler. DutyWindow contains startTick and endTick (absolute integer ticks, end exclusive). Make state.tick the authoritative time input; remove the redundant hour argument atomically from every caller. For fractional venue windows, preserve current whole-hour eligibility: getHourOfDay floors the tick, so both boundaries become ceil(startHour/endHour) * TICKS_PER_HOUR for the existing behavior; do not silently change actual service to sub-hour precision. The individual worker inspector displays the effective ceil-hour duty window; the venue settings display the configured service opening window, explicitly distinguished from worker duty. Do not display fractional configured worker boundaries as actual duty; test 17:00–23:00 split across uneven crew, fractional hotel starts and exact boundary ticks. Preserve explicit Moon Howler night-duty windows and weekend guards; no ordinary fallback for a worker with no assigned window. Distinguish current from strictly future upcoming duty and do not let an upcoming shift's commute/sleep override active duty. Derive display hours from the same clock, not duplicate saved fields. A rest day or unassigned worker must not be represented by an invented midnight shift.

Existing work/venue schedule owners provide current/upcoming windows using their own calendar rules; prisonDutyForGuard supplies the real watch and upcoming window (extend existing signature/result only as required; preserve active watch through weekly turnover). Hospital owner supplies actual active and next assigned shift from one canonical roster formula, searching a bounded roster cycle rather than assuming tomorrow is enough. Proposed signature: doctorHospitalDuty(hospital: Pick<Building, 'occupants'>, tick: number, doctorId: number, includeUpcoming?: boolean): { current: DutyWindow | null; upcoming?: DutyWindow | null }. Current-only lookup does not search future days; upcoming lookup uses the same private slot rule and bounded roster cycle. This is a proposed replacement boundary for existing doctorHospitalShift/on-shift/commute calculations, not an additional competing API; remove superseded wrappers after migrating all callers. Keep hospitalDoctorRoster for the distinct full-roster UI projection, deriving its slot assignments from the same rule. A1 migrates the interface without changing current rota policy; A2 owns the approved rotation and transition safety together.

**Approved policy D1/D2 (implemented in A2, not A1):** keep existing hospital coverage slot order and maximum three active shifts per day; rotate roster start by one crew index per calendar day rather than three. For stable roster [A,B,C], day 0 has A/B/C on night/day/evening, day 1 B/C/A. This rotates all three and avoids evening-to-midnight consecutive shifts. For 4–5 doctors schedule exactly three distinct doctors per stable calendar day; at most one shift per person. The remaining n-3 posted doctors are explicitly off duty, not failed assignments. Over a stable n-day cycle each doctor receives one night, one day and one evening shift (three shifts total), plus n-3 rest days. For n=1–2 retain exactly the existing covered clock slots. For a stable unique roster P of size n, day d slot s uses P[(d+s) mod n] for 0 <= s < min(n,3); its inverse uses (index-d) mod n with the same bound. For n>=3, yesterday's evening index d+2 differs from next day's night d+1; the minimum gap is at least eight hours, and distinct same-day slots cannot belong to the same doctor. For n=1–2 the evening slot is uncovered. Test the complete n-day cycle and its wrap, not just two days. The rule is a preference, not sufficient for changing membership or array order. See the binding transition rule below.

**A2 roster transition safety — binding contract.** workforce.assignWorkerTransition, clearWorkerAssignment, transfer/removal/custody paths and syncJobBuildingOccupants may change membership or ordering; sync rebuilds from human order, so an array-index formula alone cannot preserve a committed shift. Audit all writers, including load, death/despawn, jail/release, raid deployment, demolition and cross-hospital transfers. Within hospitalShifts' single ownership, use a deterministic identity-based daily commitment (not a second roster calculation). Keep already-started/ended shift commitments immutable for rest accounting; an ineligible doctor stops active duty, but cannot erase their last committed shift by transfer, removal/re-addition or reordering. Never backfill an already-started slot with a new full shift; plan remaining future slots using eligible unique IDs, stable +1 preference, deterministic tie-breaking, no more than one committed shift per doctor per calendar day and at least 8h between committed end and next start across day boundaries and hospitals. If insufficient eligible rested staff, leave a slot unfilled and report real planned coverage, not nominal occupant count. Preserve existing realtime care and emergency patient treatment policies; do not force overtime. Upcoming queries/roster UI/commute read the same committed schedule and future projection; queries must not mutate commitments. Recompute only at existing roster-change/day/shift boundaries via the existing owners; no per-tick roster generation or new timer. A2 must inspect whether existing state can prove commitments/rest; if not, add only minimal explicitly owned, bounded persistent commitment/rest provenance, with save/worker migration and cold-start behavior in A2. Old saves lacking past shift evidence cannot prove historical rest; conservatively do not schedule an unsafe immediate replacement, document the transition and test it. Do not claim stateless modulo proves safety under arbitrary roster changes.

**A2 proof:** exhaustive stable rosters n=0..5 across at least two full cycles; count exact shifts and off-duty doctors; no duplicate IDs; test every insertion/removal/replacement/reordering at each of the three shift boundaries and representative mid-shift ticks, including growth/shrink 1↔2↔3↔4↔5, empty/refilled roster, transfer between hospitals, death, jail/release, deployment/return, reload and worker handoff. Compare committed per-doctor absolute intervals across transitions, asserting no overlap, no second same-calendar-day shift and minimum 8h rest; assert unchanged stable rosters attain the intended coverage and fair full-cycle allocation. Test insufficient rest-eligible crew explicitly leaves gaps. Prove deterministic results and no extra full-population scan in hot-path current-only queries.


Commute routes remain owned by existing movement/quote utilities; humanTick supplies route-specific lead time, including prison's current two-hour approach allowance and existing departure commitment. Consolidate only timing/due evaluation at the duty/schedule boundary (absolute window + existing lead), not pathfinding or movement. Preserve special patrol, school, venue, church, festival and prison behavior. Remove the hospital two-day search and duplicate schedule checks from humanTick/workAbsence in the same cutover. No schedule calculation in panels.

### B. Market-owned commerce

    KEEP: existing UI callback and typed establishTradeRoute command
      -> KEEP: tradeCaravans eligibility and lifecycle
      -> MODIFY: single hub selection and tradeMultiplier
      -> KEEP: skill read owner, research and resource/ledger writers
      -> KEEP: existing systems/arrival cadence and save/worker state
      -> MODIFY: one shared Trade panel; Market, header and alert navigation reach it
      -> MODIFY: render projection uses the same hub rule

Approved commercial rule D3/D4: retain current research multiplier; replace civic multiplier with bounded Market merchant contribution. Use the completed canonical home/hub Market and verified eligible assigned living adult player Merchants at that Market. The sole private eligibility rule belongs inside tradeCaravans.ts (proposed isEligibleHubMerchant(worker: Entity | undefined, hubMarket: Building): boolean; no writes). Require hubMarket.completed && hubMarket.type === BuildingType.Market, worker exists, worker.alive, isPlayerHuman(worker), worker.age >= HUMAN_ADULT_MIN_AGE, worker.job === JobType.Merchant, worker.workerBuildingId === hubMarket.id, matching roster membership, !isImprisoned(worker), and worker.raidDeploymentId == null. Reuse those existing guards from their owners; deduplicate occupant IDs in the one crew aggregation and exclude stale occupants. A Store merchant or merchant of another Market is never eligible. If the canonical hub is Store, Town Hall, Workshop, another fallback building, or no building, return neutral commercial factor 1 before any crew lookup; existing research still applies. If a distinct private predicate is unnecessary, keep the exact predicate inline within tradeMultiplier as its sole owner, not both forms. Reuse skills.readSkill for JobType.Merchant and existing assignment/eligibility owners. Raw mean skill intentionally matches former civic pricing; getWorkerSkillMultiplier includes different production-specific DNA/aptitude effects and is not the commercial pricing contract. Do not duplicate readSkill. Preserve the existing 30% cap and coefficients as the approved initial balance: 1 + min(0.30, eligibleMerchantCount * 0.06 + meanMerchantSkill * 0.0015), neutral 1 for no eligible Market crew. Current tryAdvanceCaravanLeg computes tradeMultiplier before checking any leg, distance or wait; this runs during carrier movement, not only delivery. Move calculation after the at_partner wait guard and after the inbound arrival/wait guard, exactly once per actual capacity/reward evaluation; reuse the same multiplier for canStoreImports and applyImports at home. No crew/skill scan on outbound or distant/waiting inbound calls. Preserve live re-evaluation at partner and home (including staff changes and capacity), not a new persisted cargo price. Resolve the eligible Market identity via the same canonical hub selection used by movement/render; do not independently pick a first Market. D3 explicitly excludes pooling all Markets. Use a bounded/indexed lookup for the home Market crew; one cap. At full staffing (3), mean skill 80 saturates the cap (18 + 12 percentage points). Confirm existing building ownership conventions; test two Markets, Store merchants, jailed and deployed merchants, juvenile/non-player/dead entities, duplicate IDs, stale assignment, replacement/demolition, non-Market fallback and staff changes in flight. One eligibility owner only. No double-counting daily Market production skill. Before implementing, audit workforce.assignWorkerTransition, clearWorkerAssignment, transferWorkerTransition (verify actual name), restore/release, death/removal, demolition, deployment, save reconciliation and syncJobBuildingOccupants; the latter rebuilds completed job occupants from living player humans' workerBuildingId and excludes jailed people, but is not proof of correct job, age, deployment, uniqueness or freshness between syncs. Record each writer, timing and invariant; no Market-specific roster repair or second membership owner. tradeCaravans already imports ensureEntityByIdMap from entityIndex; use the canonical live ID index (verify identity, invalidation/rebuild and load/worker contracts) for the at-most-three normal hub occupant IDs, deduplicated, checking eligibility against the current assignment. Do not scan state.entities per merchant or create a separate cached crew. Measure warm and cold index paths separately: existing canonical map rebuild may be O(population) on recovery/clone/load only; warm arrival checks must be O(hub roster length) after the canonical hub lookup, not O(population × roster or carrier count). Verify existing hub lookup cost and reuse its resolved building identity/geometry within each actual check; no extra world scan merely to compute bonus. If an existing index contract fails, fix the index owner rather than invent a Market cache. Test real assignment/transfer/sync/removal/custody/deployment transitions, duplicate/stale occupants, reassigned merchants, both markets, demolition/replacement, non-Market hub, and staff changes between partner and home checks; assert current eligible crew and exact bonus and unchanged resource/route accounting. Do not copy unrelated production formulas. Remove getTownHallTradeMultiplier and any private helper only used by it after checking remaining governance consumers. Preserve actual Town Hall civic services, taxation, immigration, elections, festivals and existing diplomacy authority, not the permanent production multiplier. Under D7 delete getTownHallGovernanceEfficiency and its imports/calls from dailyBuildingEconomy and workshopEconomy in B. Keep getMultiplier(state, 'global_efficiency') and all independent production factors unchanged. Remove the governance factor from both actual and forecast formulas, update stale comments and describeTownHallPerks/other UI copy, and remove obsolete ownership and decisionRegistry references. Do not retain a constant-1 helper, move the civic multiplier to another module, or replace it with a new bonus. Verify actual production and workshop prediction are identical with/without staffed Town Hall or leader when all other inputs are fixed; use a non-festival fixture and hold research, attendance, needs, terrain and skills fixed. Preserve separate event-specific festival effects.

Keep tradeCaravans.getTradeHubCenter authoritative for geometry; extend or consolidate its internal hub selection to return building identity and access point together as needed (one rule, no duplicated search). Narrow its input to the existing required building/entity/map fields if the render snapshot is structurally compatible, or have renderSnapshot.buildRenderSnapshot project the canonical hub once; no renderer dependency on a mutable world or simulation writer. Prefer a focused pure hub selection owner only if this is required to avoid renderer/domain import cycles; move the rule (not a duplicate wrapper). Market first; preserve Store/Town Hall/Workshop/any-building/settler fallback for pre-Market purchases and existing active route recovery. Town Hall fallback is logistical compatibility, not commercial management or bonus. Renderer draws the actual hub access point and uses the existing camera transform; no independent building ordering.

Extract route display from ProgressTabPanel into proposed src/components/TradeRoutesPanel.tsx with read-only route data and the existing onEstablishTradeRoute callback. Existing global Progress → Trade remains available as the same panel, not a second list; Market inspector opens that view (or hosts the same component, but only one canonical route presentation should be active). Header/alerts/tutorials and pre-Market emergency purchases retain access. Route eligibility and reasons come from tradeCaravans; if a narrow new read-only view projection is needed, it belongs with trade rules and is used by every presentation. Do not add a new worker op or per-building route state. Market staff, route status, exports, imports and partner details remain consistent; display only values actually supplied by existing owners. No fabricated trade revenue history or new accounting subsystem.

### C. Remove fatigue; retain attendance

    KEEP: humanTick records scheduled and witnessed work
      -> MODIFY: workAttendance.ts (renamed scheduleFatigue.ts)
      -> KEEP/MODIFY: production and workshop read canonical attendance
      -> KEEP: humanPhysiology.getHumanNeedsWorkMultiplier (sole physical penalty)
      -> KEEP: skill/economy owners for actual output
      -> MODIFY: dailyWorkAttendance.ts (renamed dailyScheduleFatigue.ts)
      -> KEEP: careers owners and daily cadence
      -> MODIFY: save/load retirement and WorkSchedulePanel/feedback
      -> no hidden fatigue field, daily recovery, penalty or fatigue warning

No new physical state. Remove fatigue-specific internal aggregate names and comments (including fatigueSum/fatigueMult in production) so the sole surviving multiplier is visibly needs-owned. Production uses the existing needs multiplier directly instead of min(fatigueMultiplier, needsMultiplier); keep current needs floor/thresholds and skill/attendance factors. Workshop forecast currently filters assigned workers by positive hours without checking attendance.siteId. Migrate every attendance consumer to the single workAttendance contract below: production, construction, forecast, ecology, civic audiences, practiced-job/idle-skill protection, midnight career credit and apprenticeships' direct presence reads. A worker transferred from site A to B cannot be credited at both. Keep explicitly labeled hypothetical unstaffed previews distinct from actual output; no new parallel payroll. Longer shifts already spend stamina and reduce time for sleep/rest and nutrition. Do not add a second overtime multiplier, hidden counter or fixed-hours punishment. Keep ordinary configured hours and production's duration/attendance scaling; those are not fatigue penalties.

**C pre-cutover field inventory (mandatory, before renames).** Verify actual live writers, readers, serializers, migration, reset cadence, units, sentinels, defaults and worker transfer for each field below, against current implementation head. Do not assume a separate yesterday counter exists.

| Current field group | Verified AS-IS meaning | Required cutover proof |
| --- | --- | --- |
| scheduleWorkedTicksToday / scheduleWorkedSiteIdToday / scheduleWorkedJobToday | Rota-qualified ticks, not witnessed fixed-post work; first positive sample sets site/job, site changes set -1 and job changes set null | Preserve only valid current-day facts; Hunter exception requires recorded matching HuntingSpot; no current assignment substitution |
| schedulePresentTicksToday / schedulePresentSiteIdToday | Witnessed post ticks, independent of rota total; first sample sets site; mixed site becomes -1 | Zero or missing is not attendance; site provenance must agree with the recorded work context; no guessed credit |
| scheduleLastWorkedHours / scheduleLastWorkedSiteId / scheduleLastWorkedJob | Existing midnight snapshot of scheduled ticks converted to hours, not independent yesterday witnessed counters; weekend restore currently restores hours alone | Retain coherent historical tuple, distinguish legacy rota-only history from witnessed credit; never make last-worked history payable or count it as current XP |
| scheduleFatigue | Obsolete optional penalty; whole-entity save spread can serialize it despite omission from ENTITY_PERSISTED_FIELDS | Remove only this penalty and related logic; preserve attendance, needs and career fields; strip at canonical load/save boundaries including juvenile repair |
| undefined / null / -1 / 0 | Undefined optional legacy absence; explicit zero sampled/reset; null job or -1 site is ambiguous/mixed, not a valid attribution | Inspect actual save normalization and units (including legacy tick-resolution conversion), reject invalid/negative/nonfinite values, retain history without fabricated credit; never treat modern reset zero as legacy fallback |

Inventory `gameTypes.ts`, `saveSchema.ts`, all saveLoad/worker prep/delta and load normalizers, dayCycle juvenile repair, scheduleFatigue recorders and settlement, dailyScheduleFatigue weekend restore and career dispatch, direct diagnostic scripts and tests. Existing fields listed by saveSchema are not proof of complete serialization. Produce a writer/reader matrix and fixtures before modifying names. Explicitly find and replace old test fixtures that set only scheduleLastWorkedHours to simulate paid work with actual recorded ticks/site/job; preserve regression assertions, not old fallback behavior. Verify absent vs zero, partial samples, mixed sites/jobs, custody/deployment/transformed humans, legacy/unversioned and modern mid-day saves, before/after D8 close, weekend history, tick-resolution migration, worker/main parity, and idempotent round trips. Existing mixed/unknown legacy aggregates cannot reconstruct per-site hours; do not claim otherwise. For new work, if the existing -1/null aggregation discards otherwise valid attributable work, record a failing regression and reconcile D8's no-loss requirement with the existing mixed-provenance policy before implementation: retain exact attributable facts in the one attendance owner, with minimal registered save state only if required; do not guess or silently discard known valid hours or create parallel attendance accounting. Preserve the existing career owner's separate mixed-job qualification policy unless expressly changed.

**Canonical attendance qualification (binding C contract).** workAttendance.getWorkdayAttendance is the one read-only verdict, replacing the caller-selected mobileShift flag rather than adding a second attendance API. Proposed signature getWorkdayAttendance(worker: Entity, buildingById: ReadonlyMap<number, Building>): WorkdayAttendance, with result containing payable ticks, verified siteId, recorded practicedJob where valid, and witnessed fixed-post ticks/site for consumers that explicitly require physical presence. Use a narrow Pick or indexed building lookup already provided by caller where appropriate; never scan all buildings per worker. Resolve the recorded work-site ID, not current workerBuildingId, via the supplied index. A mobile shift means recorded current-day scheduleWorkedJobToday === JobType.Hunter AND recorded scheduleWorkedSiteIdToday resolves to the actual completed HuntingSpot; use its current-day field-work schedule ticks, consistent with the established hunter mechanic. Do not infer mobility from current assignment after transfer, from job alone, or from a boolean passed by consumers. Non-mobile work uses verified current-day presence ticks/site; reject ambiguous/missing/mixed provenance rather than guessing, and distinguish construction at an unfinished site from completed production/career credit. Preserve transformed human shift ownership, existing adult/player/alive/custody/deployment checks; apprenticeship and construction-specific eligibility belongs to those domains, not duplicate attendance predicates. No stale scheduleLastWorkedHours payout. Domain consumers may impose their own additional guards (site type/completion, training threshold, official service cadence), but may not recompute the attendance fact or mobility. Where apprenticeships need physical co-presence, use the canonical witnessed fixed-post result and keep its existing half-shift requirement; do not convert mobile hunter schedule ticks into fixed-post training presence. Build/reuse an existing building index once per consumer pass. No new persisted attendance representation merely for qualification; no unpaid remainder ledger. No new population sweep merely for qualification.

Rename scheduleFatigue.ts to workAttendance.ts; preserve public recordScheduleWorkTick, recordPresentWorkTick, getWorkplacePresenceShare and their actual types; migrate getWorkdayAttendance and getPracticedJobForCompletedDay signatures and all callers together to the indexed canonical contract. getPracticedJobForCompletedDay consumes that verdict, never its own Hunter test. Replace resolveDailyScheduleFatigue with proposed settleDailyWorkAttendance(entity: Entity, buildingById: ReadonlyMap<number, Building>): { workedHours: number; attendedTicks: number; attendedSiteId: number | undefined; practicedJob: JobType | undefined }; calculate current witnessed credit before clearing counters; use attendedTicks/TICKS_PER_HOUR for career hours, and only accept a valid site with matching current-day practiced-job provenance. The existing recordCareerWork checks scheduleLastWorkedSiteId and scheduleLastWorkedJob; make its canonical contract agree with the verified current-day result (either populate the existing snapshot from verified facts before calling it or change its signature/guards and all callers together). Never pass restored historical fields as today's evidence. Use the same qualification rule for getPracticedJobForCompletedDay and career dispatch; no second eligibility formula. Preserve completed-site and job guards, transformed settlers, mobile hunter policy, mixed-site/job rejection and same-day idempotence. This proposed signature may narrow to a Pick after checking actual consumers. No new persistent attendance history or unpaid remainder ledger under D8. Preserve the unified mobile hunter rule defined above and avoid awarding a fixed-post worker a career day for merely being scheduled. Preserve legitimate construction provenance and transformed player shift ownership.

Rename dailyScheduleFatigue.ts to dailyWorkAttendance.ts; replace resolveDailyVillageScheduleFatigue with settleDailyVillageWorkAttendance(state: WorldState, humans: readonly Entity[], buildingById: ReadonlyMap<number, Building>, moonHowlers: readonly Entity[] = []): void, in the one approved D8 daily attendance close, after all applicable completed-day readers. Under approved D6, career work must use verified present ticks/site/job for fixed workplaces and existing mobile attendance semantics, not previous-day fallback. A 9h scheduled / 4h present worker passes 4h to recordCareerWork; current careerHistory counts qualifying days, not accumulated fractional hours. Preserve its existing day increment and guards. Preserve valid last-worked hours/site/job together when retaining an earlier non-workday record; do not synthesize history. Current getWorkdayAttendance falls back to scheduleLastWorkedHours when both today counters are zero, even after a modern midnight reset; dailyBuildingEconomy also substitutes the current workerBuildingId when the attendance site is missing. This can award stale output and XP on days without fresh attendance, including weekend and reassignment cases. Separate historical display data from payable current attendance: initialized zero is explicit zero; never substitute current site for ambiguous witnessed provenance or use prior hours for career/skill credit. D5 explicitly retires the intentional old non-workday benefit; no attendance-based output/XP without current-day actual work, no legacy schedule-only payment, and no fabricated provenance. Preserve valid historic tuples for display and save history only. Preserve legitimate history as a coherent hours/site/job tuple; distinguish absent legacy samples from sampled zero at the canonical load boundary. No one-time legacy credit is approved. Legacy missing counters normalize to no payable attendance without inventing presence; preserve valid history. Do not alter unrelated non-labor economic sources. Preserve existing production day/interval eligibility; D8 replaces the 18:00/23:00 production execution time with the last tick of the calendar day; do not pay a day twice or reset attendance before consumers. See the binding day-close contract below. Retire DAILY_PHASE_HOURS.fatigue and migrate the attendance close to the existing calendar owner's final-tick phase (express it in ticks, not integer clock hours); update real callers/profile labels/tests. Keep unrelated 00:00 events at 00:00.

**Calendar-day close and late-shift accounting (binding, D8-A approved).** Current gameTick increments state.tick, executes tickLayerRealtime, then tickLayerDaily. The existing 00:00 reset therefore occurs after the first realtime sample of the new calendar day; at 18:00 the ordinary schedule alone determines deferral to 23:00, so venue/hospital/prison/night-priest hours after either cutoff can be omitted from attendance-dependent settlement even though the counters continue until midnight. Example: fully present doctor 16:00–24:00 contributes 96 ticks (8h) on day D, not just 2h or 7h at the earlier cutoffs. Guard 23:00–08:00 contributes 12 ticks on D and 96 on D+1; the 00:00 tick belongs to D+1, never D. Each day is [D*288,(D+1)*288), with 12 ticks/hour. Credit only actually recorded qualified ticks; no credit merely because a scheduled window exists. Do not shift the entire overnight shift to its starting day or count it twice.

Approved D8 implementation: use the existing gameTick/tickLayerDaily owner to invoke one day-close phase at getTickOfDay(state.tick) === TICKS_PER_DAY - 1 (23:55) after realtime sampling. Move the existing attendance-dependent production/skill settlement call, not copy it. Use the completed day's absolute day-start tick for isProductionTick and every existing building/research/XP interval gate; preserve weekend/interval policy except explicit owner changes (D5 is attendance eligibility, not permission to invent a payout on an otherwise ineligible interval day). Preserve the earlier production-day valley-stage snapshot and its intended ordering, and trace any dependencies on productionDeferred, productionValleyStage and ecologySettlementPending; remove or migrate obsolete deferral fields only after all save/worker consumers are accounted for. Run full-day attendance readers that require final totals before the single counter reset; keep timed civic audiences at their existing 18:00 service event, construction/training at 23:00 if their legal work windows are complete, and realtime hospital care/venue/prison service at existing duty times. They must not receive retroactive service or duplicate rewards; if a consumer can legally earn attendance after its own settlement, explicitly align its settlement within the existing daily layer or specify how its separate service cadence consumes that work without loss before reset. Career settlement and idle-skill qualification use the completed day D, not D-1 at the last tick; move their attendance-dependent operations together, while unrelated 00:00 year/weather/grass and other calendar events retain cadence. Remove the 00:00 attendance reset after moving it; next-day tick zero must be recorded only in fresh counters. No D8-B carry-over path, no second payout. No per-worker or per-building timer, no parallel daily production function, no second payout of previously consumed attendance, no new RNG stream.

**Cutover and exactly-once proof:** When loading an older save mid-day, the old 18:00/23:00 production may already have consumed part of today's counters. Do not repay that partial day or guess which individual ticks were consumed; inspect existing saved tick and deferral/phase flags. Define and test an explicit legacy transition (finish the old accounting day using its old settlement status without a second payout, then activate the complete new accounting day at the next midnight). If the legacy save does not retain enough provenance to reconstruct already-lost hours, disclose this migration limitation rather than inventing output; no loss or duplication is permitted for newly recorded qualified attendance under the new pipeline. New-format save/load and worker/main-thread handoff before and after the final tick must not skip or rerun settlement. Use existing phase ownership and persisted clock/rollback semantics, not an independent timer; add only minimal explicitly registered persisted phase state if current evidence proves it is necessary for idempotent migration, and update the schema/parity tests in the same PR.

Boundary tests must run the real gameTick path (not just call settlement helpers): full 16:00–24:00 hospital shift; prison 23:00–08:00 across calendar day and weekly rotation; 17:00–23:00 venue and 18:00/23:00 deferral; first midnight tick and last previous-day tick; absent worker and missed ticks; overnight Friday/Saturday and interval-eligible/ineligible days; save/load immediately before/after close, worker vs main thread, fallback/replay and same-day exactly-once resource/XP/career credit. Assert exact 96/12/96 tick totals for the fully attended examples and verify final qualified hours are observed by each applicable consumer before reset. Career progression still counts eligible days per existing policy, not fractional career days. Test resource/XP cadence, ecology stage and event ordering, no duplicated output or lost late hours. Compare existing harness results and actual timing; no tests currently run.

Remove getScheduleFatigue, getScheduleProductivityMultiplier, fatigue constants, readVillageFatigue, VillageFatigueReading, fatigue event generation and obsolete Entity.scheduleFatigue. Remove old file paths and imports rather than compatibility aliases. WorkSchedulePanel displays work schedule and existing visible needs where appropriate; replace fatigue prediction in scheduleFeedback with a truthful statement about longer scheduled work leaving less recovery time. Do not promise exact future output from schedule alone.

### 2.1 Module and state ownership

| Module | Action / sole responsibility | Public API | Writes | Direct caller |
| --- | --- | --- | --- | --- |
| workDuty.ts | EDIT, duty projection | resolveShift; resolveArmedDuty unchanged in eligibility | [] | humanTick, humanStatus, workAbsence, combat |
| workSchedule.ts / venueSchedule.ts | EDIT as needed, own calendar/window policy | Existing schedule APIs, proposed absolute window result only where needed | Existing command schedule fields only | workDuty, commands |
| hospitalShifts.ts | EDIT, own doctor rota | hospitalDoctorRoster; proposed doctorHospitalDuty replacing superseded individual projections; coverage summary | [] | workDuty, hospital behavior, roster |
| prisonShifts.ts | EDIT, own prison watch | prisonDutyForGuard (extend result), prisonRoster and coverage helpers | [] | workDuty, guard and roster consumers |
| humanSchedule.ts / movement owner | KEEP, rest/commute execution policies | preShiftSleepPlan, existing movement/quote functions | Existing owner fields only | humanTick |
| humanTick.ts / workAbsence.ts / humanStatus.ts | EDIT, consume duty | tickHumans, resolveWorkPresence, existing status queries | Existing movement/attendance through owners; projections [] | Realtime and UI |
| tradeCaravans.ts | EDIT, own route calculation/lifecycle | getTradeHubCenter, existing eligibility/route APIs, private tradeMultiplier | Existing route/entity/resource/log writes via registered owners; pure queries [] | Commands, tickLayerSystems, humanTick, UI |
| townHall.ts | EDIT, civic rules only | Existing civic functions; remove getTownHallTradeMultiplier and getTownHallGovernanceEfficiency | Existing civic writes | Daily civic systems |
| renderSnapshot.ts / renderer/humans.ts | EDIT, project and draw actual hub | buildRenderSnapshot, drawTradeRouteLines | No gameplay writes | gameLoop/render |
| components/TradeRoutesPanel.tsx | CREATE, one trade presentation | TradeRoutesPanel(props: { state: WorldState; onEstablishTradeRoute: (routeId: string) => void }) or narrower existing view props | Local UI state only | ProgressTabPanel and Market navigation |
| App.tsx / SelectedBuildingPanel.tsx / ProgressTabPanel.tsx | EDIT, existing UI navigation | Existing component callbacks; no new gameplay command | UI state only | Player |
| workAttendance.ts | RENAME/EDIT, work facts only | Existing attendance APIs; settleDailyWorkAttendance | Existing attendance counters/site/job and last-worked snapshot only | humanTick, dailyWorkAttendance, economy/skills/ecology/townHall |
| dailyWorkAttendance.ts | RENAME/EDIT, midnight orchestration | settleDailyVillageWorkAttendance | Calls attendance/career owners; no fatigue writes or log | tickLayerDaily |
| simulation/humanPhysiology.ts | KEEP, sole needs work penalty | getHumanNeedsWorkMultiplier | [] for multiplier; other needs writes unchanged | Economy/workshop |
| dailyBuildingEconomy.ts / workshopEconomy.ts | EDIT, consume attendance and needs | Existing production owners | Existing resources/skill credits | Daily layer |
| gameTypes.ts / saveSchema.ts / saveLoad.ts | EDIT as needed, retire legacy fatigue property at boundary | Existing serialization/load APIs | Canonical normalized entity only | Save/load |
| WorkSchedulePanel.tsx / scheduleFeedback.ts | EDIT, display schedule/realistic consequences | getScheduleImpactPreview; existing component | [] gameplay | Player UI |

### 2.2 Core contracts and decisions

| Question | A: duty | B: Market trade | C: attendance/needs |
| --- | --- | --- | --- |
| Trigger | Existing per-human duty query | Existing route command/systems/arrival | Existing work tick, production and midnight |
| Eligibility | Existing job, roster, completion, day, deployment and custody guards; preserve exceptions | Existing route prerequisites; valid Market crew only for bonus | Living player worker, age/custody rules, actual presence/mobile rule, no deployed local output |
| Calculation | Absolute tick windows from policy owners; one due predicate using existing commute lead | Existing research × bounded merchant contribution; one hub location | Existing physiology multiplier + attendance + skill; no hidden fatigue |
| Transition | Time advances → duty projection changes → existing movement owner acts | Route establishment/arrival → existing resource/route transition once | Record work → all applicable settlement consumers observe complete eligible period → exactly one day-close snapshot/reset and career dispatch (D8) |
| Sole writers | Existing schedule commands and movement/needs owners | tradeCaravans through resource/ledger/entity/log owners | Attendance recorders/settlement; career and physiology owners unchanged |
| UI | Same roster/duty/status result | Shared trade route panel, Market entrypoint, correct reasons | Visible needs and attendance, no fatigue gauge |
| RNG | None added | Preserve existing RNG and resource rounding | None added |
| Save/worker | Derived only; existing schedule fields | No new route data | Remove obsolete fatigue value; preserve all attendance fields |
| Complexity | Bounded small roster lookup, no new population pass | No per-carrier full-population scan; reuse available indices; one render hub read | Existing midnight loop; no extra per-human physiology pass |

Examples: a doctor assigned 08:00–16:00 exposes 08:00 actual start, not 00:00; next week's prison morning guard can commute before midnight while outgoing night guard retains watch. A Market with no valid merchants gets neutral commercial bonus, even with three skilled Town Hall officials. A fully rested, well-fed worker who previously worked overtime is not penalized by historical fatigue; a low-rest worker is penalized by the existing needs function.

### 2.3 AS-IS → TO-BE migration matrix (binding minimum)

| AS-IS function | Action | TO-BE owner/function | Direct callers migrated | Writes | PR / proof |
| --- | --- | --- | --- | --- | --- |
| workDuty.resolveShift | MODIFY | Same owner, absolute current and opt-in upcoming duty result | humanTick, workAbsence, humanStatus, resolveArmedDuty, other verified consumers | [] | A1; hospital/prison/venue/workSchedule tests and default no-lookahead |
| hospitalDoctorRoster / private hospitalDoctorSlotForDay | MODIFY | hospitalShifts, single assignment rule | Roster UI, individual duty (private slot helper stays private) | [] | A1 contract, A2 rotation and coverage cases |
| doctorHospitalShift / isHospitalDoctorOnShift / isHospitalDoctorCommuteTime | REPLACE superseded logic | hospitalShifts.doctorHospitalDuty (proposed), workDuty projection | humanTick, humanHospitalBehavior, workAbsence, workDuty, tests | [] | A; exact next shift and commuting |
| prisonDutyForGuard / prisonRoster | MODIFY as needed | Same prison owner | workDuty, prison UI/guards | [] | A; midnight and week turnover |
| workSchedule / venueSchedule window queries | MODIFY as needed | Existing policy owners | workDuty; retain actual configuration APIs | Existing setter writes only | A; ordinary/weekend/venue behavior |
| humanTick.get-next-shift and commute timing branches | REMOVE duplicated timing | resolveShift absolute windows; existing commute/movement owner | tickHumans, workAbsence | Existing movement only | A; hospitalWalk/prison continuity |
| workAbsence re-export of resolveShift | REMOVE | Direct workDuty import | humanTick, humanStatus and all callers | [] | A; no alias, workAbsence reasons |
| humanStatus schedule labels; scheduleFeedback scope | MODIFY | Read actual duty projection | Inspector, WorkSchedulePanel | [] | A; status/preview consistency |
| townHall.getTownHallTradeMultiplier | REMOVE | tradeCaravans.tradeMultiplier uses eligible Merchant skill | tradeCaravans, registries, copy | [] | B; officials neutral, merchants bounded |
| townHall.getTownHallGovernanceEfficiency | REMOVE | No replacement; research global_efficiency remains owned by existing research system | dailyBuildingEconomy, workshopEconomy, decisionRegistry, ownership and UI copy | [] | B; output and forecast unaffected by hall staffing/leader |
| tradeCaravans.tradeMultiplier | MODIFY | Same private owner | tryAdvanceCaravanLeg and related existing reward reads | [] | B; trade imports and rounding |
| tradeCaravans.getTradeHubCenter / drawTradeRouteLines | MODIFY | One hub rule, render projection/draw only | Lifecycle, movementExplanation, renderer, tests | [] | B; Market priority and fallback |
| ProgressTabPanel trade block | MOVE | TradeRoutesPanel | Existing Progress and Market navigation | UI only | B; same callback and reasons |
| establishTradeRoute / tickTradeCaravans / tryAdvanceCaravanLeg | KEEP lifecycle | Same owner | Existing commands/systems/humanTick | Existing registered route/resource/entity/log writes | B; eligibility/refund/carrier tests |
| recordScheduleWorkTick / recordPresentWorkTick | MOVE | workAttendance, signatures unchanged | humanTick, tests | Existing today counters/site/job | C; attendance pacing |
| getWorkdayAttendance / getPracticedJobForCompletedDay / getWorkplacePresenceShare | MOVE/MODIFY | workAttendance; one indexed verdict, no caller mobility flag | All direct consumers and tests | [] | C; attendance and skills |
| dailyBuildingEconomy (construction and production) / workshopEconomy (forecast) | MODIFY | Consume verified site, job and ticks; no current-site substitution or separate mobility | Existing economy/forecast entrypoints | Existing resource and XP owners only | C; transfer and hunter cases |
| dailyEcology.calculateEcosystemMetrics / townHall.tickScheduledTownHallAudiences | MODIFY | Consume same verified attendance; ecology rejects missing site; audience requires actual hall attendance and existing civic eligibility | Existing daily/civic cadence | Existing ecology/civic owners only | C; pollution and civic audience regressions |
| apprenticeships.advanceApprenticeships | MODIFY | Consume canonical witnessed presence for apprentice/master at mentor site; retain existing half-shift training threshold | 23:00 daily layer | Existing apprenticeship/skill owners only | C; apprenticeship regression |
| resolveDailyScheduleFatigue | REPLACE | workAttendance.settleDailyWorkAttendance (proposed) | dailyWorkAttendance | Last-worked snapshot and reset today counters | C; midnight/zero-presence tests |
| gameTick / tickLayerDaily / dayCycleClock / dailyWorldEvents | MODIFY per D8 | Existing single daily phase orchestration; close after final attendance sample, preserve unrelated event cadence | Production, ecology, career and reset | Existing phase/settlement state only; no remainder ledger | C; real gameTick midnight/late-shift exact-once tests |
| resolveDailyVillageScheduleFatigue | REPLACE | dailyWorkAttendance.settleDailyVillageWorkAttendance (proposed) | tickLayerDaily | Calls attendance and career owners | C; history and transformed settlers |
| getScheduleFatigue / getScheduleProductivityMultiplier | REMOVE | humanPhysiology.getHumanNeedsWorkMultiplier for physical penalty | dailyBuildingEconomy, workshopEconomy | [] | C; needs regression |
| readVillageFatigue / fatigue bands and event text | REMOVE | No replacement fatigue concept | WorkSchedulePanel, daily layer | Remove overtime log | C; preview and UI |
| dayCycle.repairJuvenileAssignmentsOnLoad | MODIFY | Same load repair owner; delete scheduleFatigue = 0 assignment | Canonical save/load juvenile repair | Existing juvenile/attendance repair writes, no fatigue | C; juvenile old-save regression |
| Entity.scheduleFatigue | REMOVE | No replacement state | Save/load, type, worker, fixtures | Canonical load retirement only | C; save round-trip |

Before each implementation PR, pin the actual base/head SHA and rerun repository-wide symbol and field search, import/call-site and writer inventory, OWNERSHIP_OVERVIEW.md and decisionRegistry.ts reconciliation (including helpers, scripts, tests and worker/save paths). Use current code and actual exported signatures; proposed identifiers and line ranges in this document are design hints only, never evidence of an existing API or permission to create duplicates. Record findings, actual owner/signature/caller changes and discrepancies in the PR before editing; update plan and both registers to actual code within that same PR. Signatures for changed existing APIs use current types unless explicitly changed in §2. Proposed DutyWindow is a plain read-only value of absolute startTick/endTick; define it once in the existing appropriate scheduling owner after dependency review, not as multiple structural copies. No public new helper until its unique caller and role are established. List all additional touched named functions discovered during execution in the ownership inventory and update this matrix with actual signatures.

**Dependencies / cutover:** A1 removes indirect duty re-export and duplicate timing in the same PR; A2 changes only the existing private roster assignment rule and coverage tests; schedule policy leaves must not import workDuty or humanTick. B removes townHall → trade bonus dependency and renderer's copied hub selection; UI calls existing command boundary. C changes all scheduleFatigue/dailyScheduleFatigue imports atomically, removing the old paths; no live fatigue reader/writer remains. No cross-phase compatibility wrappers.

### 2.4 Module boundaries and isolation

| Bounded context | Owns | Inputs/output | Allowed dependencies | Forbidden writes/imports | Trigger |
| --- | --- | --- | --- | --- | --- |
| Schedule policies | Ordinary, venue, hospital, prison windows | Roster/clock/config → absolute windows | Clock, own types/policy | No movement, UI or tick orchestration imports | Query |
| workDuty | Which policy applies | Entity/workplace/context → duty result | Policy owners, existing assignment/guard predicates | No physiology mutation, no new roster state | Query |
| Human execution | Move, rest, attend | Duty result + existing route quotation → movement/attendance | Duty and established movement/needs owners | No independent calendar/rota | Realtime |
| Trade owner | Route lifecycle, bonus, hub | Route, research, valid crew, world geometry → eligibility/reward/hub | Existing skills, economy, building access, clock | No governance bonus, no UI dependencies | Existing systems/arrival/command |
| Trade UI/render | Read-only route view/navigation | Canonical projection → display and existing callback | Owner queries or projected data | No new route writes or eligibility formula | Render/input |
| Attendance | Witnessed and scheduled work facts | Entity/site/job/step → counters or read-only attendance | Clock, human/job predicates | No needs/fatigue state or resource writes | Work tick/query/midnight |
| Daily attendance orchestration | Reset and dispatch actual career work | Indexed entities/buildings → owner calls | Attendance and career owners | No second skill writer, extra daily timer or physiology penalty | Midnight |
| Physiology | Stamina, rest, nutrition and existing work multiplier | Needs → multiplier | Existing physiology primitives | No attendance/rota calculations | Existing cadence/query |

    humanTick / status -> workDuty -> existing schedule policies -> clock
    humanTick -> existing movement and attendance recorders
    command / systems / humanTick arrival -> tradeCaravans -> skills / resource owners
    renderSnapshot and Trade UI -> trade read-only projection
    tickLayerDaily -> dailyWorkAttendance -> workAttendance + career owners
    dailyBuildingEconomy / workshopEconomy -> workAttendance + humanPhysiology

All arrows are direct calls/imports to established owners, not new independent schedulers. No reverse policy-to-orchestrator edge, no renderer state mutation, no cross-domain mutable singleton. Shared pure primitives have one owner. A single Market UI component avoids duplicated route panels; the attendance module rename is justified by removal of its old physical responsibility rather than cosmetic folder churn.

### 2.5 Acceptance and boundary proof

- A: exact shift times, stable hospital rotation, correct upcoming commute including rest days, preserved prison overlap and weekend duty. Roster UI and real status agree. Existing movement/attendance still execute once.
- B: Market merchant contribution affects caravan rewards within cap, not officials; route management is accessible via Market and existing pre-Market path; renderer and arrival share hub; imports/exports/refunds occur once.
- C: equal visible needs/attendance/skill produce equal output regardless of retired fatigue in old save. Lower needs still reduce output; absent fixed-post worker earns no fabricated current-day career credit. Actual attendance and career history survive.
- No new RNG, persisted schedules, route representations or duplicate timers. Use real worker/fallback/save fixtures. Measure hot-path changes on existing seeded harness; baseline not run.
- Each phase updates actual ownership rows, decision keys, cadence, writes and tests. Retire registrations for removed code; no registration of planned functions before implementation.

## 3. Persistence, migration and worker parity

A1 and B: no new persisted fields. A2: only minimal bounded commitment/rest provenance if existing state cannot prove transition safety; explicit save/worker migration and registration in A2. C: intentional removal of obsolete optional Entity.scheduleFatigue. ENTITY_PERSISTED_FIELDS lists attendance but not scheduleFatigue; whole-entity spread in saveLoad.ts nevertheless carries it. Inspect the current serializer and load normalizer, including dayCycle.repairJuvenileAssignmentsOnLoad, which currently writes scheduleFatigue = 0. Remove the legacy field at the existing canonical boundary if retained by unknown-field copying; verify new saves and worker projections omit it. No conversion into stamina, rest, nutrition or career history. Preserve legitimate current/last work provenance, skills, needs, transformation, assignments, route cargo and RNG. Keep save format version 1 and existing accepted legacy game versions unless repository policy demonstrably requires a migration version change; do not bump only the release display.

| Fixture | Expected | Existing test file or proposed extension |
| --- | --- | --- |
| Fresh world | No scheduleFatigue; existing duty/attendance/needs defaults | tests/scheduleFatigue.test.ts, migrate relevant attendance cases; tests/humanNeeds.calibration.test.ts |
| Old supported save | Retired fatigue ignored/removed; no new penalty or needs adjustment | tests/saveLoad.valueIntegrity.test.ts |
| Valid old partial attendance and route cargo | Preserved; no fabricated history or lost cargo | tests/tradeCaravan.carrierRetention.test.ts; tests/saveLoad.valueIntegrity.test.ts |
| Malformed fatigue value | Discard obsolete value; do not affect valid fields | tests/saveLoad.valueIntegrity.test.ts |
| Load → save → load | Idempotent canonical state, no fatigue revival | tests/saveLoad.valueIntegrity.test.ts |
| Worker delta + fallback | Same duty, trade and output as main path; no retired field | tests/workerMainThread.parity.test.ts |
| Rollback/replay | No new mutable references; existing snapshots retain legitimate state | tests/workerMainThread.parity.test.ts; inspect actual rollback fixtures before selecting exact additional tests |
| RNG snapshot | No unexpected draws introduced | tests/saveLoad.workerRngSnapshot.test.ts |

Trace entity creation, transformations, save schema, load, simPrep and simDelta together in C. No delayed migration. Actual compatibility and rollback execution: NOT RUN.

## 4. Architecture migration phases — four implementation PRs

| Phase | Depends on | Starting active architecture | Cutover | Active after | Proof / rollback |
| --- | --- | --- | --- | --- | --- |
| A1 | Current main, revalidated | workDuty plus duplicated hospital/commute timing | Extend current/opt-in upcoming duty contract, migrate all callers, remove duplicate branches/re-export; keep existing hospital rotation formula | One duty interface, distinct workplace policies | Hospital/prison/venue/ordinary tests, movement/status/worker parity; revert coherent PR |
| A2 | Merged A1 | Unified duty with existing hospital roster formula | Change only existing hospital slot assignment to approved daily +1 rotation and preserve undercoverage | Same duty pipeline with approved rotation | Stable and changed roster fixtures, rest gaps, boundary and commute tests; revert rotation without undoing A1 |
| B | Merged A2 preferred; no runtime dependency | Unified duty plus civic trade bonus and separate route rendering | Market contribution, one hub rule, shared panel and navigation, remove civic trade copy/bonus and permanent civic production factor | Existing sole caravan pipeline with Market commerce; production independent of hall staffing | Route eligibility/import/refund/UI/renderer tests; no new persisted route data |
| C | Merged B preferred; rebase to actual main | A1/A2/B plus fatigue and attendance | Replace penalty, rename attendance modules, remove field/UI/log, implement D5/D6 and save parity | Existing physiology penalty + one attendance owner | Attendance, careers, needs, old saves, production and parity tests; revert coherent PR |

**Atomic PR packaging — mandatory:** A1, A2, B and C are separate independently reviewable implementation PRs in that order. A1 must include the complete current/opt-in-upcoming duty contract, all callers, current status/commute/sleep migrations and regression coverage in one PR, without changing hospital rotation. A2 must include the stable rotation, off-duty allocation, transition-safe commitments/rest, all relevant assignment lifecycle integrations, coverage UI/lookup, any required persisted commitment fields with save/worker migration, and exhaustive tests in one PR; never merge rotation-only first. B must include the single hub identity/geometry rule, merchant eligibility and indexed reward evaluation, removal of both civic multipliers (actual production and forecast), trade UI/navigation, stale perk removal, lifecycle/route/forecast regressions and register updates in one PR; no temporary duplicate hub or reward owner. C must include field inventory, canonical attendance verdict and every consumer migration, D8 final-tick settlement and exact-once boundary, fatigue retirement, save/load/worker/legacy cutover and regression tests in one atomic PR; do not merge standalone renames, fatigue removal, partial consumer conversions or timing changes independently. Internal commits may be staged for review but each merged PR must be fully coherent and reversible; no compatibility wrapper or dual execution. If scope proves too large, revise the plan and obtain an explicit coherent alternative cutover before splitting; no ad hoc partial PR. No implementation PR is created by this planning PR.

Each PR updates the affected OWNERSHIP_OVERVIEW.md and decisionRegistry.ts entries, CHANGELOG.md, this plan's actual status and applicable architecture. Record confirmed bugs in docs/bug_report and the single SUMMARY index after duplicate search. Include exact PR-body bug counts: New: N / Updated existing: N, links to changed reports, exclude summary-only changes, refresh on every diff change. No stage may leave a shadow owner or unused future API.

### PR A1 — Unified workplace duty contract and caller migration

**Goal:** canonical current/opt-in upcoming absolute duty, accurate status, preserve existing workplace policies including hospital roster formula.
**CREATE:** no new runtime module planned; extend existing owners.
**EDIT:** src/game/workDuty.ts, hospitalShifts.ts, prisonShifts.ts, workSchedule.ts, venueSchedule.ts, humanSchedule.ts where needed, humanTick.ts, workAbsence.ts, humanStatus.ts, humanHospitalBehavior.ts, scheduleFeedback.ts, src/components/SelectedBuildingPanel.tsx and WorkSchedulePanel.tsx where status/copy changes; other actual callers identified by search. Both registers, changelog, bug report/index and relevant tests.

1. Establish current-only default and opt-in upcoming absolute window contract. Keep existing hospital slot formula in A1; extend lookup to a bounded complete roster cycle only when requested. Preserve prior-night prison watch across rotation.
2. Migrate treatment rounds, inspector, movement, workAbsence, combat, leisure and all other callers; preserve pregnancy/medical priority.
3. Feed existing preShiftSleepPlan and commute quotation from canonical timing; preserve prison travel allowance and movement commitment, remove duplicate hospital search and raw schedule fallbacks in projections. Direct imports to workDuty. Preserve player-only ordinary next-day lookup.
4. Check ordinary, venue, church, school and patrol exceptions, effective worker venue windows and no fabricated unassigned shift. Ensure current-only queries perform no upcoming search.
5. Verify, register all changed functions, record concrete bugs and report actual timings. Do not move unrelated modules.

**Accept only when:** actual doctor/guard inspector windows are correct, existing roster policy is unchanged, prison continuity and venue/ordinary regressions pass, no duplicated schedule calculations remain and current-only hot paths do not perform future-calendar lookup.

### PR A2 — Hospital rotation policy

**Goal:** implement approved D1/D2 using the existing private hospitalDoctorSlotForDay rule and its roster projection, without changing duty callers or introducing a second rota.
**EDIT:** src/game/hospitalShifts.ts, corresponding tests and affected registration/documentation only; other files only if an actual integration defect requires correction.

1. Implement daily +1 stable preference and binding transition/commitment/rest contract in the single hospital roster owner; keep coverage slots, no extra shifts. Do not ship the modulo change without transition safety and its persistence/worker tests.
2. Verify exhaustive stable cycles and roster growth/shrink/reorder/replacement/transfer scenarios from §2 A; exact rest counts, no second daily shift, no less than 8h rest, upcoming lookup, true coverage gaps, save/load and worker parity.
3. Verify A1 commute/sleep and care contracts, update relevant registers, bug reports/counts and changelog.

**Accept only when:** approved D1/D2 stable coverage and rotation hold, transition safety proof covers all listed changes, unsafe slots stay vacant, and A1 remains the sole duty contract.

### PR B — Market trade consolidation and civic production multiplier removal

**Goal:** Market owns commerce; Town Hall owns civic work, not global settler productivity. One route UI, one hub; remove the permanent civic production bonus under D7.
**CREATE:** src/components/TradeRoutesPanel.tsx (one reusable presentation, not a second route owner).
**EDIT:** src/game/tradeCaravans.ts, townHall.ts, dailyBuildingEconomy.ts, workshopEconomy.ts, buildings.ts (Market/Town Hall description and commercial capability copy only; no unrelated metadata or balancing changes), src/game/renderSnapshot.ts if projection required, src/game/renderer/humans.ts, src/components/tabPanels/ProgressTabPanel.tsx, SelectedBuildingPanel.tsx, App.tsx; existing header/alerts/tutorial/help text only where necessary. Search all trade multiplier/hub/route copy references. Both registers, changelog, bug report/index and tests.

1. Replace Town Hall trade modifier within the existing trade multiplier; use valid Market merchant crew and readSkill, preserve existing research and cap. Remove unused civic export and related claims from Town Hall description/perks. Remove getTownHallGovernanceEfficiency, both production call sites, stale efficiency perk copy and obsolete registrations in this same PR. No new multiplier or constant-1 compatibility wrapper.
2. Consolidate hub location and renderer projection; preserve actual access-point geometry, pre-Market fallback and in-flight/refund behavior.
3. Extract the existing route UI, wire Market entry into the existing Trade navigation without duplicate lists. Keep header/alerts and emergency purchases accessible.
4. Verify actual route command eligibility, merchant bonus and neutral unstafﬁed behavior, storage and refunds, route reward text, and seeded/browsed route behavior.

**Accept only when:** approved D3/D4/D7 are implemented; no multiplier scan during carrier travel/waits; staffed officials alone confer no caravan bonus, eligible merchants influence the same reward calculation, no duplicate imports/exports or route state is created, and the same Market/fallback hub is used by caravans and render lines. D7: no permanent civic multiplier in actual production or workshop forecast; with all other factors held fixed, hall staffing/leader changes do not change unrelated production. Preserve civic immigration, real civic services and event-triggered festival effects.

### PR C — Remove fatigue and retain work attendance

**Goal:** visible physical needs explain the work penalty; attendance remains a factual accounting system. D8-A is approved; late-shift completeness and exact day attribution are mandatory.
**CREATE/RENAME:** src/game/workAttendance.ts from scheduleFatigue.ts; src/game/dailyWorkAttendance.ts from dailyScheduleFatigue.ts. Remove old paths in the same commit.
**EDIT:** src/game/gameTypes.ts, saveSchema.ts/saveLoad.ts, dayCycle.ts (remove obsolete juvenile repair writer), dayCycleClock.ts, gameTick.ts and dailyWorldEvents.ts as required by approved D8 and actual serialization paths where required, humanTick.ts, tickLayerDaily.ts, dailyBuildingEconomy.ts, workshopEconomy.ts, dailyEcology.ts, townHall.ts, apprenticeships.ts, scheduleFeedback.ts, src/components/WorkSchedulePanel.tsx, career integration and other verified consumers. Check simPrep/simDelta and tests/source guards. Both registers, changelog, bug report/index.

1. Complete the pre-cutover field/writer/reader inventory and failing save/attendance regressions before renaming. Separate attendance settlement from fatigue and ensure current-day witnessed provenance is read before reset. Implement approved D8 calendar-day close and exact-once settlement, including first midnight tick ordering; no parallel scheduler. Preserve career and skill owners and transformed settlers. Preserve valid non-workday history consistently, not a lone prior-hours value.
2. Switch production/workshop to getHumanNeedsWorkMultiplier; preserve skill, attendance and existing work-hours scaling.
3. Remove fatigue field, constants, math, events, UI indicators, preview claims and stale imports. Do not add a new fatigue substitute.
4. Retire old persisted field in the same PR, verify fresh/old/round-trip/worker paths and no live references. Migrate tests to attendance or needs contracts; remove tests exclusively asserting the intentionally retired mechanic with explicit explanation, never weaken attendance assertions.
5. Verify current-day attendance, fixed-post absence, recorded-site Hunter mobility vs reassigned Hunter/non-Hunter, construction, jail, deployment, full storage XP and career progression. Verify ecology, civic audiences and apprenticeship fixed-post training consume the same canonical attendance facts with their domain-specific gates. Run tests/production.attendancePacing.test.ts, tests/skills.attendanceOwner.test.ts, tests/workshopEconomy.test.ts, tests/dailyEcology.pollutionGrading.test.ts, tests/civicPetition.cadence.test.ts and tests/apprenticeships.test.ts as affected; re-check current paths before execution.

**Accept only when:** approved D5/D6 and D8 are implemented; real gameTick boundary tests prove no lost/duplicated attendance or credit across 18:00, 23:00 and midnight; no stale/reassigned attendance credit, production, construction, workshop, ecology, civic audiences, skill decay, apprenticeships and career consume one indexed attendance verdict; no caller mobility flags or current-site substitutions; career provenance agrees; old fatigue no longer affects output, low visible needs still affect output, attendance still controls earned production/career credit, prior valid data is preserved, and no fatigue-only code or UI remains. No hidden penalty added under a new name.

## 5. Determinism, gameplay and performance proof

No new timers or global loops. D8 may relocate an existing call within the single calendar owner, not create a second production path. Duty is queried per human, including combat/leisure/absence/status paths. A1 defaults to current-only, no future search; upcoming only for actual player sleep/commute and selected-worker status, bounded by existing ordinary calendar or roster cycle. Avoid full roster arrays or closures per call; reuse existing context/indices. Compare current-only call count, lookahead count, allocations and timing against the same seed. Trade should avoid repeated population scans per carrier arrival or renderer frame; compute merchant bonus only where used, and project hub with the existing snapshot if needed. Attendance settlement relocates the existing attendance pass to the final calendar tick and reuses the same building index. Remove fatigue work rather than replace it with a second population-wide needs aggregate.

Preserve clock (288 ticks/day), existing seeded RNG, offscreen movement/attendance behavior and resource/career ownership. Use current script entrypoints, including audit:deps:cycles, graph:calls and build's overlap/duplication checks. Do not introduce a blanket architecture exception.

| Measurement | Before | After | Method |
| --- | --- | --- | --- |
| Fixed seed small/medium/larger colonies; matching days and population | NOT RUN | NOT RUN | Existing scripts/colonyHealth.ts or scripts/run-full-year.mts after verifying flags; bounded representative sample first |
| Duty hot-path timing/allocations | NOT MEASURED | NOT RUN | Existing profiling/harness; compare identical scenarios |
| Caravan progression and hub render | Static source trace only | NOT RUN | Existing browser probe and route fixtures |
| Daily production/career and needs | Static source trace only | NOT RUN | Attendance/needs regression fixtures and representative seeded colony |
| RNG / replay | NOT RUN | NOT RUN | Existing worker/RNG tests |
| Save round trip | NOT RUN | NOT RUN | Existing save fixtures |

Additional regressions: B fixed-input production and workshop forecast equality across absent/empty/staffed Town Hall and leader-on-roster variants, independent research and festival behavior preserved (D7). A fractional venue boundaries, no assigned duty, active vs upcoming sleep precedence and full-moon night; B two Markets, stale/duplicate merchant IDs, in-flight staffing change, capacity checks and no multiplier work during travel; C initialized-zero vs absent legacy sample, consecutive non-workdays, site transfer, mixed job, deployed/jailed worker, one midnight credit, production/forecast agreement, and old save round-trip. Use existing relevant test suites and name actual additions before implementation. No numerical performance claim. Full-year checks are not an automatic per-PR gate; use the established risk-proportionate suite and broader CI as necessary.

## 6. Tests — execution evidence required

All filenames in this table exist on the inspected baseline. Extend meaningful cases in these files; proposed new tests, if needed, must be explicitly named and registered by the implementer. No tests have been run for this plan.

| Invariant | Existing test file(s) | Required assertions | PR |
| --- | --- | --- | --- |
| Hospital roster | tests/hospitalShifts.test.ts | 0–5 doctors; true rotation, nonoverlap, current/next time and rest days | A |
| Hospital movement and care | tests/hospitalWalk.regression.test.ts; tests/pregnancyHospitalWork.test.ts | Real assigned shift reached; midnight travel/sleep; pregnancy priority | A |
| Prison continuity | tests/prisonShifts.test.ts; tests/prisonFestivalWorkContinuity.test.ts; tests/prisonGuardOnDuty.postStay.test.ts | Prior-night ownership, one-hour overlap, weekly rest and festival behavior | A |
| Ordinary/venue duty and absence | tests/workSchedule.bounds.test.ts; tests/workSchedule.test.ts; tests/venueSchedule.test.ts; tests/workAbsence.reasons.test.ts | Existing policy preserved; actual status times and no false on-duty | A |
| Route eligibility | tests/tradeRoutes.eligibility.test.ts; tests/tradeRoutes.bootstrap.test.ts | Completed Market gate and material exemption unchanged | B |
| Import/refund | tests/tradeImports.iron.test.ts; tests/tradeCaravan.carrierRetention.test.ts | Actual accepted imports; cap, cargo and refund retained; bonus from merchants only | B |
| UI/copy/hub | tests/tradeRouteRewards.copy.test.ts; tests/renderer.humanHotPaths.test.ts | Correct labels and same canonical hub; early no-route return | B |
| Attendance facts | tests/scheduleFatigue.test.ts; tests/dailyScheduleFatigue.test.ts (rename as appropriate); tests/production.attendancePacing.test.ts | Actual presence, scheduled-but-absent zero, midnight reset, mobile and mixed sites, zero payout on unsampled days under D5; preserve history only | C |
| Career history and skill | tests/careers.history.test.ts; tests/careers.progression.test.ts; tests/skills.attendanceOwner.test.ts | Valid work advances once; absent workers do not earn false history; transformation/legacy provenance | C |
| Physiology penalty | tests/humanNeeds.calibration.test.ts; tests/humanNeeds.restAndWell.test.ts; tests/hospitalCare.stamina.test.ts | Low needs reduce output; fully recovered worker unaffected by obsolete fatigue | C |
| Save, worker, RNG | tests/saveLoad.valueIntegrity.test.ts; tests/saveLoad.workerRngSnapshot.test.ts; tests/workerMainThread.parity.test.ts | Compatibility, canonical output, no new RNG, same main/worker behavior | A1/A2/B/C as affected |

Verified package scripts: npm run test:types, npm run lint, npm run build, npm run check:source, npm run audit:deps:cycles, npm run graph:calls, npm run audit:knip. Discover the current targeted Vitest invocation via npm test -- help; do not guess flags. Use existing scripts/autoplay_playwright_probe.py and src/game/virtualPlayer.ts for actual UI/game interaction; use existing seeded harness for gameplay. Report exact commands and PASS/FAIL/BLOCKED/NOT RUN. Do not retry failing checks blindly or weaken behavior assertions.

## 7. Documentation and bug tracking

| PR | Ownership overview / decision registry | Changelog / plan | Defects to confirm and index |
| --- | --- | --- | --- |
| A | Work schedule, hospital rota, prison duty, work presence, human status and touched helpers; workSchedule key and actual affected decisions | True shift/roster timing and unified duty | A1: doctor/guard inspector shows ordinary hours; internal unused hospital next.hour placeholder and duplicate timing. A2: three-doctor roster never rotates; verify separately. |
| B | Trade caravan/hub, Market bonus, renderer projection and civic functions; tradeCaravans key, affected civic/lookup entries | Market trade management and bonus ownership; remove permanent civic productivity factor (D7 policy change) | Renderer hub selection can disagree with actual hub; stale civic trade copy |
| C | Replace scheduleFatigue ownership/key with actual attendance ownership; update production, careerHistory, skills/physiology references and actual writes | Remove hidden overtime penalty while preserving attendance | Non-workday prior hours restored without matching provenance; production/audience current-site substitution, workshop wrong-site credit, inconsistent mobile classification among production, practiced-job, ecology and other consumers. D5/D6 are intentional policy changes, not automatically bug reports. |

Read docs/bug_report/readme.md and existing index first; avoid duplicate reports. Confirm static findings against current implementation head and reproduce or state evidence; record bugs even if fixed immediately. Scope-expanding discoveries remain open with reasons. The plan itself records findings but does not claim that formal bug reports have already been filed. PR body must include exact diff-based counts New: N / Updated existing: N and links to reports; summary index excluded. Planning PR: New: 0 / Updated existing: 0.

Update OWNERSHIP_OVERVIEW.md with every named new/moved/changed/removed function including helpers; update decisionRegistry.ts with actual decision keys, cadence, callers, exact writes and test files, not proposed ones. Pure decision projections have writes: []. Changelog entries under 300 characters, no file paths/extensions/links. Active roadmap roadmap_V.0.6.5.2.md only reflects actual merged work; no completion claim from this plan. Historical reports, year narratives and archives remain unchanged except the active bug summary index.

## 8. End-of-PR handover

**Planning handover (current state): NOT IMPLEMENTED — architectural plan only.**

- Baseline: pinned main SHA above. Implementation PR A1/A2/B/C: NOT CREATED by this planning document.
- Scope delivered: proposed design, verified source findings, migration and cutover matrix, acceptance tests. No gameplay, save, UI or registry code changed.
- Save/worker: planned compatibility above; actual migration, parity and rollback checks NOT RUN.
- Verification: GitHub source inspection and file existence check performed. Local shell/full implementation reconnaissance, TypeScript, lint, build, targeted tests, gameplay and performance: NOT RUN. No test results claimed.
- Documentation: this plan only; implementation changelog, ownership registers, roadmap and bug reports remain to be updated at their respective implementation phases.
- Risks: concurrent code changes; D1–D8 are approved; confirm implementation against them. The 30% commercial cap saturates at three merchants with mean skill 80. Unmeasured performance and existing attendance fallback must be checked.
- Cleanup: no local checkout or scratch files created for the planning pass.
- Next smallest PR: A1, beginning with revalidation of the current scheduling contracts.

Each implementation PR must replace its own handover with actual PR/commit URL, observable delivered scope, changed owner functions and registry writes, save/worker results, exact commands and outcomes, documentation/bug links, measured performance or NOT RUN, open risks and next step. Do not mark later phases complete.

## 9. Final review gate

- [ ] Re-read current branch and all mandatory engineering/command rules; verify execution environment.
- [ ] Honor recorded owner decisions D1–D8; reconcile AS-IS with any newly merged PRs.
- [ ] All changed functions mapped to a single final owner, direct callers, actual types and permitted writes.
- [ ] A1: one absolute duty interface, default no lookahead, no duplicate timing or re-exports; A2: approved rotation, explicit rest allocation, committed shift safety across all roster mutations in same roster owner.
- [ ] B: one trade lifecycle, one commercial multiplier, one hub rule and one trade presentation; no permanent civic productivity multiplier or stale perk.
- [ ] C: no live schedule fatigue property, formula, events, gauge or compatibility aliases; attendance, needs and career owners intact.
- [ ] Every phase has a coherent cutover, no dual execution and no new timer or unbounded state.
- [ ] Save/worker/rollback compatibility and determinism verified where affected.
- [ ] Ownership overview and decision registry updated with implemented functions in every code PR.
- [ ] Changelog, active plan, bug reports and bug index accurate; exact PR-body New / Updated existing counts; roadmap completion only after merge.
- [ ] Targeted regression, typecheck, lint, build, source/ownership/dependency checks recorded honestly.
- [ ] Real gameplay/visible behavior verified through existing harness, performance measured where needed.
- [ ] No weakened tests, unrelated cleanup, historical rewrites or unsupported completion claims.

**Review provenance:** The supplied Codex review refers to older plan commit 36fee6e, not this revised head; no current-head Codex approval is claimed. Static source verification only. Line anchors are not stable; symbol-based evidence takes precedence. Request a fresh review after the final documentation commit if needed.

**Stop rule:** This is a plan, not an implementation. No implementation PR is ready for merge without the required ownership, migration, bug-report and reproducible acceptance evidence.
