# Wilderfolk v0.6.5.3 — The Living Town

**Target version:** 0.6.5.3\
**Current application version:** 0.6.5.2\
**Created:** 26 December 2026\
**Baseline:** [main at ca88181](https://github.com/Rengerams/wilderfolk/commit/ca881811c547673a8da5437ef2d8138cf13a6572) (merged release [#308](https://github.com/Rengerams/wilderfolk/pull/308), carry-over [#310](https://github.com/Rengerams/wilderfolk/pull/310) and recovery/placement fixes [#311](https://github.com/Rengerams/wilderfolk/pull/311)); reconciled 27 December 2026.

> A village has grown into a town. Now make it feel like one.
>
> **Shorter journeys. Neighbourhoods with character. Citizens with ambitions. Leaders with promises to keep.**

## 1. Release vision

The previous release established the foundations: inherited aptitudes, actual attendance, career history, family custody, automatic employment, shared route planning, strategic warfare, living ecology and scalable simulation. The [0.6.5.2 implementation roadmap](roadmap_V.0.6.5.2.md) records those accepted features.

Version 0.6.5.3 builds on them rather than rebuilding them. At a population of two thousand, the player should be able to understand where people live, whether they can genuinely reach work and services, which neighbourhoods are struggling, and what actions would improve their lives. The settlement should continue to tell stories without requiring the player to manage every individual.

**Status policy:** This is the new feature roadmap. A checked item records a specifically accepted implementation; unchecked items describe remaining scope, including extensions of accepted features. The two remaining broad 0.6.5.2 goals (late-game food/housing stability and high-population throughput) carry forward without a claim of full-year convergence or universal speed-up. Mark an item complete only after its feature is merged into main, with the corresponding PR reference. Tests, implementation work orders and benchmarks belong in their own plans and logs, not in this checklist. Priorities are proposed scope, not delivery dates.

| Priority | Release pillar | Player-visible outcome |
| --- | --- | --- |
| P0 — Foundation | Reliable daily life and growth | Jobs, schools, homes and production work together rather than fighting each other. |
| P0 — Foundation | Explainable management | Understand missed work, empty posts, unsuitable homes and material shortages without guessing. |
| P1 — Main feature | Districts and services | Turn one enormous village into recognisable, functioning neighbourhoods. |
| P1 — Main feature | People, professions and civic life | Careers, relationships, personal experiences and leadership create different town stories. |
| P1 — Main feature | Seasonal resilience and trade | Prepare for winter, adapt production and recover from local disruptions. |
| P2 — Stretch | Additional automation, events and very large colonies | Expand only after the foundations remain stable; defer rather than ship a half-working system. |

---

## 2. A town that actually works — P0

### 2.1 Work, school and travel

The existing two-hour commute contract, witnessed work ledger and recent shore-access fix remain the foundation. In the pre-fix D330 investigation, 701 non-patrol workers had scheduled work, but only 609 recorded any attendance and approximately 61.6% of scheduled hours were actually worked. The inaccessible fishing sites were a verified contributor, not the entire problem. The merged [shore-access repair](https://github.com/Rengerams/wilderfolk/pull/307) must not be reopened as a new feature.

- [x] **Retained-work journey pacing:** reserve actual commute time before sleep and maintain a stable departure window without changing new-assignment reachability limits ([#310](https://github.com/Rengerams/wilderfolk/pull/310)).
- [ ] **Further reliable shift arrivals:** resolve remaining observed route, actual-location and needs-related arrival failures; retain established jobs while route calculations remain pending.
- [ ] **Persistent workplace and school access recovery:** detect confirmed broken access after construction, demolition, terrain changes or household relocation; retry pending routes fairly, recover eligible assignments and expose genuine blockers. Preserve committed duty and apprenticeship relationships.
- [ ] **Commute-aware household matching:** prefer arrangements that improve access to employment and education without breaking family privacy, custody, capacity or existing reasonable journeys. Prevent repeat moves between equivalent or progressively worse locations.
- [x] **Observed missed duty history:** retain seven settled days plus current partial day of actual duty misses, keeping unobserved reasons unknown ([#310](https://github.com/Rengerams/wilderfolk/pull/310)).
- [ ] **Extend attendance breakdown:** unify scheduled, arrived, meaningful-shift and missed counts across work, school and apprenticeship scopes without conflating patrol duty or inferring historic reasons.
- [ ] **School catchment planning:** project unmet pupil demand and show where additional staffed school capacity or a transport link would solve it. Retain the accepted reachability and vacancy-exchange rules from v0.6.5.2.

### 2.2 Housing and needs

- [x] **Bounded household repairs:** canonical remarriage/release custody, youngest-first splitting, no lone-bed couple churn and atomic one-/two-support reunions preserving commutes and reserved beds ([#310](https://github.com/Rengerams/wilderfolk/pull/310)).
- [ ] **Further household stability:** resolve remaining capacity-feasible transient custody or relocation defects revealed by pressured colonies and long runs.
- [ ] **Housing suitability view:** distinguish vacant beds from rooms that can legally accept a family or single resident, with addressable housing shortfalls by household size.
- [x] **Recovery and supervision corrections:** new hotel reservations require a confirmed walkable route within two hours; distinguish reserved beds from actual arrivals; newly housed recruits start at a valid entrance and children select nearby caregivers rather than pursuing distant ones ([#311](https://github.com/Rengerams/wilderfolk/pull/311)).
- [ ] **Further predictable daily routines:** build on the retained-commute sleep/departure and actual labor expenditure fixes from #310; resolve remaining observed meal, recovery, supervision and repeated work/needs loops.
- [ ] **Service access without abandonment:** when a settler cannot reach a necessary bed, meal, treatment or school, explain the missing service and prioritise a reachable alternative where one exists.

### 2.3 Sustainable growth and production

- [x] **Stock-aware automatic production planning:** defer surplus discretionary producers, prioritize real shortages, use actual storage caps and exclude one-off windfalls/refunds from recurring food supply ([#310](https://github.com/Rengerams/wilderfolk/pull/310)).
- [ ] **Further demand-led expansion:** extend accepted measured stock/shortage and storage planning to longer-horizon capacity, workforce and project feasibility; eliminate remaining stalled queues and unplaceable project requests.
- [ ] **Late-game food and housing resilience:** forecast reserve pressure as the population grows, protect essential production, and improve automatic balancing without granting free resources or arbitrary capacity.

---

## 3. Why is my town doing that? — P0

The existing workforce, education, movement and priority-alert projections remain the source of truth. The new council view connects actual duty history, hiring receipts, food and Chronicle. Extend this existing explanation rather than inventing a second dashboard.

- [ ] **Town health overview:** one clickable view of realised work hours, missed shifts, school attendance, home suitability, food/material reserves and staff shortages. Show denominators and age eligibility; never confuse adults with the total population.
- [x] **Accurate recovery status:** show actual hotel recovery, confirmed homeward movement and known route waits; stationary residents are not reported as walking home ([#311](https://github.com/Rengerams/wilderfolk/pull/311)).
- [ ] **Broader decision explanations:** extend accepted hiring receipts and vacancy previews to household, pupil, building and other decision owners. Retain actual constraints and meaningful observed alternatives; distinguish pending routes and estimates.
- [x] **Hiring receipts and vacancy explanations:** actual rank, route and vocational factors, bounded checked alternatives and eligible/rejected/pending vacancy candidates ([#310](https://github.com/Rengerams/wilderfolk/pull/310)).
- [ ] **Extend staffing history:** explain other job changes and longer-term vacancy histories using observed evidence.
- [x] **Configurable alerts:** priority strip with linked actions and filters for noncritical categories; critical warnings remain visible ([#310](https://github.com/Rengerams/wilderfolk/pull/310)).
- [ ] **Further alert lifecycle:** distinguish active versus stale warnings and consolidate recurring notifications where appropriate.
- [x] **Bounded current-state impact previews:** district boundary changes; selected removal effects on direct links, storage, refunds and actual assigned journeys; fixed-stock sequential trade policy trial ([#310](https://github.com/Rengerams/wilderfolk/pull/310)).
- [ ] **Broader impact previews:** extend to new infrastructure, service coverage, district priority and multi-policy scenarios. Forecasts are estimates, not guaranteed evolving-world outcomes.
- [x] **Bulk repairs and removal:** budget-ordered repairs and atomic confirmed selection of up to 50 buildings for removal ([#310](https://github.com/Rengerams/wilderfolk/pull/310)).
- [ ] **Further bulk actions:** district-group policies and upgrades through the existing canonical command boundaries. No manual per-worker hiring.

---

## 4. Neighbourhoods with character — P1

### 4.1 District identity

- [x] **Create and name districts:** draw, edit, name, inspect and remove persisted residential, farming, industrial, civic, defensive and mixed districts ([#310](https://github.com/Rengerams/wilderfolk/pull/310)).
- [x] **District inspector core:** actual resident and workplace counts, school and local amenity coverage, existing guard/predator presence, building mix, happiness and bounded actual commute checks ([#310](https://github.com/Rengerams/wilderfolk/pull/310)).
- [ ] **Extend district inspector:** family-sized accommodation, reserves and broader service-coverage totals reconciled town-wide.
- [ ] **Further local amenities and character:** build on the accepted neighbourhood mix, amenity and beauty/access measures to reflect actual gathering places, greenery and changes in civic life. District labels confer no artificial bonus.
- [x] **District development preference:** optional lawful auto-play expansion priority with normal fallback ([#310](https://github.com/Rengerams/wilderfolk/pull/310)).
- [ ] **Further district development:** show unmet expansion and service needs; priorities must not override global path, staffing, housing or resource rules.
- [ ] **District events:** a local fair, neighbourhood petition, shared improvement project or community celebration can involve actual resident participants and appear in the Chronicle.

### 4.2 Service coverage

- [ ] **Service coverage map:** project reachable staffed schools, hospitals, markets, inns and community venues using the canonical travel/access system. Distinguish a building on the map from a functioning service.
- [ ] **Local service pressure:** show which districts lack capacity or have long journeys to necessary services, and where a new facility would serve the most people.
- [ ] **Accessible town centres:** make routes and shared facilities meaningful through existing road speeds, physical approach points and real demand, without hard-wiring districts to isolated populations.

---

## 5. Citizens with ambitions — P1

The inherited fourteen-dimensional genome, personal marks, witnessed career history and existing relationship owners are accepted. Extend their actual effects, not their data models in parallel.

### 5.1 Whole-life personality

- [x] **Contextual leisure personality:** social, quiet and outdoor activity aptitudes use the existing bounded activity and leisure owners ([#310](https://github.com/Rengerams/wilderfolk/pull/310)).
- [ ] **Extend leisure choices:** broader reachable hobby and social venue variety matched to actual needs, friendships and schedule.
- [ ] **Further parenting and household priorities:** extend accepted eligible parental company effects to broader family support and caregiving choices, bounded by custody and child safety.
- [ ] **Further relationship dynamics:** extend the accepted adult romantic-temptation and existing social aptitude effects to long-term companionship and reconciliation without deterministic single-trait outcomes.
- [ ] **Further personal memory and life events:** extend accepted deceased-family remembrance via durable genealogy to friendship, achievement and settlement milestones with a concise bounded history.
- [ ] **Individual aspirations:** a small set of realistic ambitions, such as mastering a profession, keeping a family close, helping the community or establishing a home, can influence decisions without creating a second job or housing engine.

### 5.2 Careers and education

- [x] **Advanced vocational specialisation:** eight productive trades and bounded doctor, official and teacher effects on actual service, with witnessed-career and maintained-skill requirements ([#310](https://github.com/Rengerams/wilderfolk/pull/310)).
- [ ] **Further specialisation:** additional service roles and meaningful choices/trade-offs beyond the accepted effects.
- [ ] **Mentoring and succession:** qualified masters can effectively train eligible apprentices and transfer knowledge before retirement or death; school outcomes support rather than guarantee a vocational path.
- [x] **Construction career receipts:** credit witnessed construction attendance, not mere assignment ([#310](https://github.com/Rengerams/wilderfolk/pull/310)).
- [ ] **Meaningful graduation and career transitions:** follow a young adult's transition from school to apprenticeship or employment, make reasons for unavailable paths visible, and retain previous experience across job changes.

---

## 6. The seasons are not just scenery — P1

The existing independent human needs, active ecology stages, seasonal effects and food ledger remain authoritative. The legacy global hostile-weather system remains disabled. The separate local emergency owner now supports storm/road damage, preventable drought fires and bounded healthcare-priority advisories (#310). Extend individual event types only when warning, consequence and recovery mechanics are coherent.

- [x] **Seasonal preparedness core:** recorded food flow/reserves, actual heating and storage costs, assignable shelter and critical stock reserves ([#310](https://github.com/Rengerams/wilderfolk/pull/310)).
- [ ] **Further seasonal planning:** broaden actionable time-horizon forecasts for staffing, fuel and materials with explicit uncertainty.
- [ ] **Material and food reserve policy:** allow the player to set sensible reserve priorities for essential consumption, winter preparation and discretionary expansion; existing economy owners enforce conservation and actual debits.
- [x] **Local disruption and recovery:** rare shared-cooldown storm/road damage, preventable drought fires, and evidence-based local healthcare pressure with lawful recovery choices ([#310](https://github.com/Rengerams/wilderfolk/pull/310)).
- [x] **Bounded emergency priorities:** paid repair and lawful temporary healthcare staffing, hospital research/construction priority respect food security and workforce constraints ([#310](https://github.com/Rengerams/wilderfolk/pull/310)).
- [ ] **Further emergency work priorities:** extend lawful assistance and critical repair staffing without abandoning mandatory duty.
- [ ] **Ecology management:** present observable habitat pressure and recovery choices; make overgrazing, overhunting, productive land conversion and restoration matter to longer-term resilience.

---

## 7. A town with neighbours, leaders and stories — P1

Strategic rivals, diplomacy, market carriers, elections and story events already exist. Expand these through consequential choices rather than passive bonuses or tactical fighting.

- [ ] **Trade agreements and delivery needs:** allow the player to request specific imports or offer surplus materials through existing market routes, with transparent costs, delivery expectations and reserve safeguards.
- [ ] **Long-term diplomatic relationships:** create recurring trade, aid or negotiation opportunities based on established trust, grievances, actual available resources and previous decisions.
- [ ] **Civic promises with visible progress:** leaders' commitments can address measurable town and district needs; residents react to outcomes and the Chronicle records fulfilled or failed commitments.
- [ ] **Town petitions and community projects:** residents request meaningful improvements to schools, service access, housing, infrastructure or local amenities. The player chooses among competing needs and sees resulting changes.
- [ ] **New community stories:** expand dialogue and Spotlight-style scenes around existing life milestones, cultural gatherings, apprentices becoming masters and neighbourhood celebrations. Participation is compatible with actual schedule and movement.

---

## 8. Scale without sacrificing simulation depth — P0/P2

- [x] **Measured scaling fixes:** newcomer-only recruitment instead of whole-colony optimization, stable counting render overflow, impossible blocked-origin child-search preflight, prepared recovery grid reuse and portal ledger accounting ([#310](https://github.com/Rengerams/wilderfolk/pull/310)).
- [ ] **Large-colony assignment stability (P0):** further reduce repeated housing, social and employment searches while preserving outcomes and fairness; keep routing and updates bounded.
- [ ] **Responsive town management (P0):** maintain usable selection, filtering, map overlays and inspections as colonies approach and exceed the observed population of roughly 2,000 people.
- [ ] **Large-map navigation expansion (P2):** activate hierarchical routing on supported presets only if it preserves reachability and real traversal costs and demonstrates a meaningful improvement; the existing shared route ledger stays authoritative.
- [ ] **Extended automated town planning (P2):** allow the Virtual Player to propose coherent district and service expansion, trade and seasonal preparation through the same commands and eligibility rules available to the player.
- [ ] **Expanded emergency portfolio (P2):** add further weather, illness or supply disruptions only after the initial event and recovery loop is stable.

---

## 9. Implementation order and boundaries

| Milestone | Feature scope | Dependency |
| --- | --- | --- |
| M1 — Reliable daily life | Sections 2–3, P0 scalability | Start here; existing attendance, housing, workforce and navigation owners. |
| M2 — The Living Town | Section 4, district and service management | Uses reliable household, occupancy, access and staffing projections from M1. |
| M3 — People and seasons | Sections 5–6 | Extend existing genetics, relationship, needs, ecology, career and economy owners. |
| M4 — A town with a future | Section 7; P2 features when justified | Real district data, reliable service/production summaries and the existing civic and trade owners. |

### Design safeguards

- Maintain one canonical owner for each decision, shared between the main thread, simulation worker, saves and automatic player. Follow [AGENTS.md](AGENTS.md) and [ownership overview](OWNERSHIP_OVERVIEW.md).
- Existing supported saves must remain loadable. New persistent features need explicit migrations or deterministic defaults, not invented attendance, identity, kinship, district membership or career history.
- A projected or pending route is not confirmed reachability. Preserve the existing two-hour assignment limit and household/custody constraints; do not simplify the game by silently relaxing them.
- Use the existing calendar and phase-compliance contracts; an implementation plan for any core change belongs under the existing plans convention.
- No tactical battle engine, projectile weapons, additional on-map enemy population system, or enemy captivity revival. Strategic simulated warfare remains the scope.
- Do not claim that a story, event, district, emergency, specialisation or optimisation is live until its implementation is accepted. If a P2 feature is not ready, defer it without blocking the release's coherent core.

The previous release roadmap records acceptance through #310; the remaining annual balance and broader performance work is still open; the [changelog](CHANGELOG.md) records actual changes. This document will evolve as agreed features merge.

**The goal is not merely a bigger settlement. It is a town whose people have reasons to be where they are, a future they can work toward, and a story worth remembering.**
