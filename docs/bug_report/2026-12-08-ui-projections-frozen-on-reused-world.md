# UI projections froze on the in-place-reused world object

- Bug: Frontier, campaign-guide, trade-badge, battle-soldier and Big News projections were memoised on `WorldState` references that the simulation reuses, so they stopped updating after the first render.
- Status: resolved
- Severity: high
- Date discovered: 2026-12-08
- Version/build: 0.6.5.1
- Reporter: UI/UX audit of the current source
- Area: React presentation
- Owner module: `src/components/FrontierPanel.tsx`, `src/App.tsx`, `src/hooks/useTransientGameFeedback.ts`
- Related PR/commit: none yet

## Status history
- 2026-12-08 — resolved: removed the reference-keyed memoisation and re-read the owners every render.

## Observed behavior

`GameWorkerHost` applies each tick delta to one `worldRef` object and the fallback loop calls
`gameTick(this.world, …)` in place. `FrontierPanel` was exported through `memo(...)`, `App` wrapped
`currentCampaignStep`, the trade-ready count and the live raid soldier count in `useMemo(..., [world])`,
and `useTransientGameFeedback` memoised `activeBigNews` on `world.bigNews`.

Because the reference never changed, the Frontier window kept its opening readiness/relationship state,
the First-Spring guide stayed on its first step, the Trade badge could read "0 ready" beside a ready
route, the battle report's "still afield" count froze, and Big News appended in place by the
main-thread path did not appear.

## Expected behavior

Presentation reads the authoritative `WorldState` on every render. A memo is allowed only when its
dependency actually changes; this project documents the reused-world rule in
`src/components/tabPanels/VillageTabPanel.tsx`.

## Reproduction steps
1. Start a colony, open the Frontier window, and advance several days.
2. Observe rival relationship/readiness and loot values remain at their opening values.
3. Alternatively, append a Big News item in place during the main-thread path: no banner appears.

## Evidence

`src/components/FrontierPanel.tsx` exported `memo(FrontierPanel)`;
`src/hooks/GameWorkerHost.ts` applies deltas to one reused world;
`src/App.tsx` used `useMemo(..., [world])` for the campaign step, trade count and soldiers.

## Root cause

Reference-keyed memoisation against an object the simulation mutates in place.

## Fix

Removed the `memo` wrapper and the four reference-keyed `useMemo` wrappers; the projections now run as
plain reads, matching `getPriorityAlerts` and the dashboard. No gameplay calculation moved.

## Save/migration impact

None.

## Verification result

- PASS: `npx vitest run tests/frontierPanelView.test.ts tests/alertStrip.criticalVisibility.test.ts tests/dashboardData.suggestionLabels.test.ts`
- PASS: `npm run test:types`, `npm run lint`
- PASS: full standard gate (491 files / 3805 tests) after the related fixes.
