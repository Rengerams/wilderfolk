# Wilderfolk v0.6.5.3 — The Living Town

**Target version:** 0.6.5.3  
**Current application version:** 0.6.5.2  
**Created:** 26 December 2026  
**Baseline:** [main at b87c67f5](https://github.com/Rengerams/wilderfolk/commit/b87c67f59bb9d9d50441567b523a1a1f12c73506) (merged release [#308](https://github.com/Rengerams/wilderfolk/pull/308)).

> A village has grown into a town. Now make it feel like one.
>
> **Shorter journeys. Neighbourhoods with character. Citizens with ambitions. Leaders with promises to keep.**

## 1. Release vision

The previous release established the foundations: inherited aptitudes, actual attendance, career history, family custody, automatic employment, shared route planning, strategic warfare, living ecology and scalable simulation. The [0.6.5.2 implementation roadmap](roadmap_V.0.6.5.2.md) records those accepted features.

Version 0.6.5.3 builds on them rather than rebuilding them. At a population of two thousand, the player should be able to understand where people live, whether they can genuinely reach work and services, which neighbourhoods are struggling, and what actions would improve their lives. The settlement should continue to tell stories without requiring the player to manage every individual.

**Status policy:** This is the new feature roadmap. Every unchecked item is proposed, not implemented. Mark an item complete only after its feature is merged into main, with the corresponding PR reference. Tests, implementation work orders and benchmarks belong in their own plans and logs, not in this checklist. Priorities are proposed scope, not delivery dates.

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

- [ ] **Reliable shift arrivals:** calculate departure and return intentions from the real route, scheduled start, actual location and current needs. Workers with established jobs are not silently reassigned merely because a route calculation is pending.
- [ ] **Persistent workplace and school access recovery:** detect confirmed broken access after construction, demolition, terrain changes or household relocation; retry pending routes fairly, recover eligible assignments and expose genuine blockers. Preserve committed duty and apprenticeship relationships.
- [ ] **Commute-aware household matching:** prefer arrangements that improve access to employment and education without breaking family privacy, custody, capacity or existing reasonable journeys. Prevent repeat moves between equivalent or progressively worse locations.
- [ ] **Daily attendance breakdown:** show who was scheduled, who arrived, who completed a meaningful portion of the shift, and who missed it. Retain the reason at the time of the missed commitment where observable; do not infer yesterday's absence from today's location. Patrol duty, school and apprenticeships retain their distinct meanings.
- [ ] **School catchment planning:** project unmet pupil demand and show where additional staffed school capacity or a transport link would solve it. Retain the accepted reachability and vacancy-exchange rules from v0.6.5.2.

### 2.2 Housing and needs

- [ ] **Stable households:** eliminate remaining transient child/custodian mismatches, protect dependent minors and reserved beds, and converge on stable homes without unnecessary daily relocations.
- [ ] **Housing suitability view:** distinguish vacant beds from rooms that can legally accept a family or single resident, with addressable housing shortfalls by household size.
- [ ] **Predictable daily routines:** balance meal, rest and stamina recovery around actual journey and duty windows. A tired worker may need recovery; a child must retain a sensible supervised routine; neither should get stranded in an endless work/needs loop.
- [ ] **Service access without abandonment:** when a settler cannot reach a necessary bed, meal, treatment or school, explain the missing service and prioritise a reachable alternative where one exists.

### 2.3 Sustainable growth and production

- [ ] **Stock-aware automatic production planning:** stop adding producers simply because the adult population grows when stores remain nearly full and supply covers consumption. Distinguish low output, lack of staff, lack of storage, inaccessible sites and genuine shortage.
- [ ] **Demand-led expansion:** use measured output and consumption, construction materials, workforce availability and expected capacity before starting a new project; avoid stalled queues and repeated requests for buildings that cannot be placed.
- [ ] **Late-game food and housing resilience:** forecast reserve pressure as the population grows, protect essential production, and improve automatic balancing without granting free resources or arbitrary capacity.

---

## 3. Why is my town doing that? — P0

The existing workforce, education, movement and priority-alert projections remain the source of truth. The missing feature is a coordinated explanation that connects them.

- [ ] **Town health overview:** one clickable view of realised work hours, missed shifts, school attendance, home suitability, food/material reserves and staff shortages. Show denominators and age eligibility; never confuse adults with the total population.
- [ ] **Decision explanations:** select a worker, household, pupil or building and see the actual reason for a decision, the relevant constraints, and meaningful alternatives when available. Separate confirmed facts from pending route calculations and estimates.
- [ ] **Staffing history:** explain why a vacancy remains open, why a particular worker was preferred and why a job changed; use observed routes and vocational fit rather than a list of every unavailable citizen.
- [ ] **Actionable alerts:** let the player filter or prioritise categories, link warnings to the affected location or group, distinguish ongoing problems from stale messages and avoid notification spam.
- [ ] **Impact previews:** show which homes, jobs, school places or services would be affected by a proposed road, bridge, closure, district priority or schedule change. Clearly label forecasts as estimates, not guaranteed simulation results.
- [ ] **Targeted bulk actions:** select appropriate buildings or district groups for policy, upgrades and repair priorities through the same command boundaries as individual actions. Do not reintroduce manual per-worker hiring.

---

## 4. Neighbourhoods with character — P1

### 4.1 District identity

- [ ] **Create and name districts:** draw, edit and remove district boundaries; support residential, farming, industrial, civic and mixed-use identities with readable map colours and labels.
- [ ] **District inspector:** show actual residents, households, available family-sized accommodation, local jobs, staffing, school and service access, happiness, reserves and safety. District totals reconcile with town-wide totals.
- [ ] **Local amenities and character:** neighbourhoods develop identities from their residents and surroundings, including gathering places, greenery, access to care and nearby work. District labels alone confer no artificial bonus.
- [ ] **District development:** display expansion needs and allow local planning priorities. Priorities guide construction and services; they do not override the global path, staffing, housing or resource rules.
- [ ] **District events:** a local fair, neighbourhood petition, shared improvement project or community celebration can involve actual resident participants and appear in the Chronicle.

### 4.2 Service coverage

- [ ] **Service coverage map:** project reachable staffed schools, hospitals, markets, inns and community venues using the canonical travel/access system. Distinguish a building on the map from a functioning service.
- [ ] **Local service pressure:** show which districts lack capacity or have long journeys to necessary services, and where a new facility would serve the most people.
- [ ] **Accessible town centres:** make routes and shared facilities meaningful through existing road speeds, physical approach points and real demand, without hard-wiring districts to isolated populations.

---

## 5. Citizens with ambitions — P1

The inherited fourteen-dimensional genome, personal marks, witnessed career history and existing relationship owners are accepted. Extend their actual effects, not their data models in parallel.

### 5.1 Whole-life personality

- [ ] **Leisure with personality:** settlers choose reachable compatible hobbies and social places based on current needs, schedule, friendships and contextual aptitudes.
- [ ] **Parenting and household priorities:** meaningful differences in caregiving, play, family support and household choices, bounded by custody and child safety rules.
- [ ] **Relationship dynamics:** extend contextual personality effects on loyalty, conflict, reconciliation and long-term companionship without deterministic outcomes based on a single trait.
- [ ] **Personal memory and life events:** important friendship, family, bereavement, achievement and settlement experiences can shape subsequent reactions and appear in a concise personal history. Store meaningful milestones rather than an unbounded daily log.
- [ ] **Individual aspirations:** a small set of realistic ambitions, such as mastering a profession, keeping a family close, helping the community or establishing a home, can influence decisions without creating a second job or housing engine.

### 5.2 Careers and education

- [ ] **Advanced vocational specialisation:** experienced workers can progress toward role-specific specialisms with defined benefits and trade-offs, grounded in witnessed work and inherited fit.
- [ ] **Mentoring and succession:** qualified masters can effectively train eligible apprentices and transfer knowledge before retirement or death; school outcomes support rather than guarantee a vocational path.
- [ ] **Construction career receipts:** credit actual construction attendance at the appropriate site and time, rather than inventing experience from assignment.
- [ ] **Meaningful graduation and career transitions:** follow a young adult's transition from school to apprenticeship or employment, make reasons for unavailable paths visible, and retain previous experience across job changes.

---

## 6. The seasons are not just scenery — P1

The existing independent human needs, active ecology stages, seasonal effects and food ledger remain authoritative. Hostile weather and disasters are presently disabled. Enable individual event types only when their warning, consequence and recovery mechanics are coherent.

- [ ] **Seasonal preparedness:** show expected food, fuel, shelter, staffing and material requirements, with reserve coverage over time and the main causes of projected shortages.
- [ ] **Material and food reserve policy:** allow the player to set sensible reserve priorities for essential consumption, winter preparation and discretionary expansion; existing economy owners enforce conservation and actual debits.
- [ ] **Local disruption and recovery:** introduce a small first set of bounded events, such as a damaged road, local fire or severe storm damage, with visible causes or warnings, meaningful damage and practical recovery choices. Avoid arbitrary town-wide punishment.
- [ ] **Emergency work priorities:** temporarily redirect available workers to critical repairs or assistance without duplicating staffing rules or abandoning mandatory duty.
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

- [ ] **Large-colony assignment stability (P0):** further reduce repeated housing, social and employment searches while preserving their outcomes and fairness; keep route requests, world mutations and worker updates bounded.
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

The previous release roadmap remains historical; the [changelog](CHANGELOG.md) records actual changes. This document will evolve as agreed features merge.

**The goal is not merely a bigger settlement. It is a town whose people have reasons to be where they are, a future they can work toward, and a story worth remembering.**
