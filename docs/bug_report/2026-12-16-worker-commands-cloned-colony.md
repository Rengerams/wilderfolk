# Worker-owned commands deep-copied the whole colony

- Bug: 23 player-command handlers still ran `structuredClone` on the entire world even when the simulation worker owned the authoritative state, paying a whole-colony copy on every build, repair, staffing, diplomacy or other command.
- Status: resolved
- Severity: medium
- Date discovered: 2026-12-16
- Version/build: 0.6.5.2 working tree
- Reporter: owner performance question following the slow-command report
- Area: simulation worker command mutation ownership
- Owner modules: `buildingMaintenanceActions.ts`, `buildingPlacementActions.ts`, `buildingStaffingActions.ts`, `forge.ts`, `frontierCombat.ts`, `rivalDiplomacy.ts`, `settlerInteractionActions.ts`, `storyEvents.ts`, `townHall.ts`, `tradeCaravans.ts`, `simWorker/commands.ts`
- Related: [Slow worker command dropped before its reply deadline](2026-12-16-recruit-command-dropped-before-reply-deadline.md)

## Status history
- 2026-12-16 — resolved: ownership is threaded through the remaining clone-based command handlers; worker-owned calls mutate in place and isolated calls retain copies.

## Observed behavior

The worker is the sole authority during normal play and already takes a rollback snapshot before applying a command, yet most domain handlers always copied the whole `WorldState`. Only `upgradeBuilding`, `assignStaffWorkerToBuilding`, `autoStaffAllWorkers` and (after the earlier fix) `recruitSettler` respected `ownership`.

On the supplied save in local Node profiling:

- `structuredClone(world)` took about **186 ms**.
- An isolated `repairBuilding` command took about **180 ms**.
- The same command in worker-owned mode took under **1 ms** after the change.

## Expected behavior

Worker-owned command handlers mutate the authoritative world directly; failures are covered by the existing worker `extractSimPrep` rollback and delta path. Isolated calls (main-thread fallback, optimistic preview, tests) continue to return copies so a failed or preview mutation cannot touch their source.

## Reproduction steps

1. Load a large save with the simulation worker active.
2. Issue any of the affected commands (for example repair a damaged building, start construction, toggle a gate, queue a forge order, send a gift or host a festival).
3. Before the fix, the handler deep-copied the whole world before doing its small state change.

## Evidence

- `grep` audit of whole-world `structuredClone` calls found 23 command handlers ignoring ownership after the recruit/upgrade/assign/auto-staff fixes.
- The affected handlers were: `repairBuilding`, `repairBuildings`, `toggleWallGate`, `startBuilding`, `placeStripChain`, `fillBuildingWorkers`, `removeStaffWorkerFromBuilding`, `queueForgeOrder`, `provokeRival`, `queueRaidDefense`, `respondToRaidEvent`, `launchRaidOnRival`, `resolveRaidVictory`, `sendRivalGift`, `establishRivalTradePact`, `showStrengthToRival`, `signPeaceTreaty`, `respondToDiplomacyEvent`, `spawnMoonHowlerDebug`, `tameEntity`, `respondToStoryEvent`, `hostTownFestival` and `establishTradeRoute`.
- Local timing on the supplied save: `structuredClone` 186 ms; isolated `repairBuilding` 180 ms; owned `repairBuilding` under 1 ms.

## Root cause

The `ownership` convention was only wired into a few command handlers. Most domain actions were written for copy semantics and always cloned, so the worker inherited a full-world clone on every player command.

## Fix / proposed fix

- Each of the 23 handlers now accepts `ownership: 'isolated' | 'owned'`, defaulting to `'isolated'`, and uses `ownership === 'owned' ? originalState : structuredClone(originalState)`.
- `applyWorkerCommand` threads its ownership mode through every affected dispatch case, including the build-debug path.
- `queueRaidDefense` forwards ownership to its payoff delegate.
- Remaining deliberate copies: `respondToOutgoingRaidEvent` still begins with a full copy because its aftermath report compares a pre-battle snapshot (a narrower snapshot would be the next improvement); `createOptimisticDisplayWorld` remains a preview copy; the one-time asset-preload clone in `App.tsx` and load-time save clones are outside the command path.
- The worker still calls `extractSimPrep` before each command for rollback safety; that is a smaller shallow entity/building copy and remains intentional.

## Save/migration impact

None. No saved fields or schema changed.

## Verification result

- `npx vitest run tests/workerCommand.roundtrip.test.ts` — PASS (30 tests), including a parameterized owned-vs-isolated parity table for repair, toggle, staffing, removal and building placement.
- Affected domain suites (29 files, including combat, diplomacy, story, forge, trade, moon howler and workforce) — PASS (374 tests).
- `npx tsc -p tsconfig.app.json --noEmit` — PASS.
- `npm test -- standard` — PASS: 492 files, 3,844 tests, including type-check, lint, ownership and semantic gates.
- `npm run build` — PASS.
