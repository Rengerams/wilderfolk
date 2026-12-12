# Inspector probed upgrade eligibility with fake unlimited resources

- Bug: The building inspector determined whether an upgrade was structurally possible by calling the price gate with an `Infinity`-resource synthetic world; a future cost change would silently hide affordable upgrades.
- Status: resolved
- Severity: low
- Date discovered: 2026-12-08
- Version/build: 0.6.5.1
- Reporter: UI/UX audit of the current source
- Area: Building maintenance presentation
- Owner module: `src/game/buildingMaintenanceActions.ts`
- Related PR/commit: none yet

## Status history
- 2026-12-08 — resolved: the owner exposes its structural gate.

## Observed behavior

`SelectedBuildingPanel` asked `getBuildingUpgradeEligibility` with a cloned world whose wood, stone and
gold were `Infinity`, trusting that the gate reads only those three resources. The panel also restated
the forge-order id list for the "Open Blacksmith" button. Both are presentation copies of ownership rules.

## Expected behavior

The upgrade owner answers "is there another level?" without a price probe; the armament owner marks its
forge steps.

## Reproduction steps
1. Inspect a completed level-1 building.
2. The structural/pricing split is inferred only by fabricating resources; no explicit gate exists.

## Evidence

- `src/components/SelectedBuildingPanel.tsx` — `resources: { wood: Infinity, … }`.
- `src/components/tabPanels/VillageTabPanel.tsx` — eight hardcoded forge-order ids.

## Root cause

The eligibility owner did not expose its structural half, so the UI constructed a synthetic world.

## Fix

Added `canUpgradeBuildingStructurally(building)` in the owner and refactored
`getBuildingUpgradeEligibility` to compose it. The panel calls it directly. `ArmamentStep` now carries
`forgeOrderId`, set by `getArmamentSteps`; the panel checks that field.

## Save/migration impact

None.

## Verification result

- PASS: `tests/buildingPanel.staffingRule.test.ts`, `tests/militiaArmament.label.test.ts`
- PASS: `npm run test:types`, `npm run lint`, full standard gate.
