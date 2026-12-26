# Fishing Spots without shore access trap assigned fishers

- Bug: water-only placement permits Fishing Spots with no usable shore approach; existing employees remain assigned to an impossible workplace.
- Status: resolved (local validation; PR CI pending).
- Severity: high.
- Date discovered: 2026-12-26.
- Version/build: 0.6.5.1, main 8b899f9e4.
- Reporter: D330 New Frontier user save, read-only audit.
- Area: placement, building access, workforce, staffing projection.
- Owner modules: placementUtils.ts, buildingAccess.ts, pathfinding.ts, workforce.ts, dashboardData.ts.

## Status history
- 2026-12-26 — reproduced: 99 finished Fishing Spots, 18 with zero canonical access points, 17 staffed by 33 fishers who logged no witnessed work today. All 33 had a valid home approach. One additional dock was vacant.
- 2026-12-26 — fix: require a legal finished-footprint shore approach on placement, release affected active workers at normal staffing reconciliation, show the blocked reason; focused regression and exact-save replay passed.

## Observed behavior
At Y2 D330, tick 198979 (Friday 21:35), 195 fishers had a recorded shift, 141 had witnessed attendance, and 54 had zero. Among those 54, route pricing found 33 with no approach to their dock, two over the two-hour limit, 17 pending and two within the limit. The site problem is not an inference from missing attendance: canonical buildingAccessPoints returned zero at the same 17 staffed sites. The whole map contained 18 blocked docks.

## Expected behavior
New Fishing Spots are placed only where their finished footprint has access from real walkable ground. A completed physically unusable post must not consume active workers indefinitely. Do not remove jobs just because an otherwise accessible route is pending or long; preserve custody and deployment reservations, historical skills and witnessed attendance.

## Root cause and fix
The terrain owner required only a water tile inside the footprint. A dock fully in water or sealed by adjacent footprints had no valid facade, but established jobs were retained even when the site had no approach at all. The shared placement verdict now evaluates canonical buildingAccessPoints on a copied grid with the completed solid footprint stamped by pathfinding's existing owner. The workforce reconciliation checks current geometry once and excludes/access-releases only Fishing Spots proven to have no approach; its signature includes the blocked sites. The selected building vacancy explanation names the same geometry defect.

No automatic demolition, relocation, fabricated work, land creation or water traversal. Existing structures survive, workers retain their skills and can take normal reachable vacancies. Players may restore access or build replacements; auto-play's reachable placement and measured food-deficit recovery continue to use existing owners.

## Reproduction and verification
- `tests/fishingSpot.shoreAccess.test.ts`: on original main both regressions fail (offshore dock accepted, worker stays at impossible post). With patch, both pass; a third topology-recovery regression proves the preserved dock can regain staff without a forced reconciliation. Actual command and preview agree, a shoreline dock remains legal, reachable incumbent retained, skill and career history preserved.
- First focused run: 135/135 across fishing access, placement ghost, workforce transitions and virtual-player health.
- Real save replay on patched code, with canonical load and forced staff pass: 2,094 living player settlers and 1,267 buildings unchanged; 18 inaccessible docks remain but zero assigned workers and zero occupants at those docks. All 33 affected workers idle at this particular snapshot because no available legal job was found in the passes; no Fisher skill changed. Zero simulation invariant errors.
- No new saved fields. Full local standard runner stopped on the sandbox’s tsx IPC socket EPERM; the legacy DNA guard passed with the Node import loader. Owner/overlap/semantic duplicate/import-cycle/text duplicate/type/lint/Knip and every named phase proof passed. Remote CI pending.
