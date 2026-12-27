# Slow worker command dropped before its reply deadline

- Bug: the frame watchdog used the tick stall threshold for an in-flight command, so a valid slow `recruitSettler` was torn down and discarded while the transport still allowed another 5 seconds for its reply.
- Status: resolved
- Severity: high
- Date discovered: 2026-12-16
- Version/build: 0.6.5.2 working tree
- Reporter: owner console log from a large colony
- Area: simulation worker command watchdog and recruitment
- Owner modules: `src/game/gameLoop.ts`, `src/game/settlerInteractionActions.ts`, `src/game/simWorker/commands.ts`
- Related: [Repeated workforce donor scans stall the simulation worker](2026-11-28-workforce-donor-scan-worker-stall.md), [Worker command timeout replays an unconfirmed operation after recovery](2026-10-29-worker-timeout-replays-unconfirmed-command.md), [Worker watchdog replays its timed-out command](2026-12-05-worker-watchdog-replays-command.md)

## Status history
- 2026-12-16 — resolved: the command watchdog now waits for the transport reply deadline, and worker-owned recruitment no longer copies the colony or runs an unscheduled full housing convergence. Live browser replay remains unverified.

## Observed behavior

The owner's console showed:

```text
[GameLoop] Worker silent 13035ms with 0 tick(s) in flight (threshold 10000ms, last measured tick latency 2042ms, command in flight=yes, hidden=false)
[GameLoop] Worker command stalled — recovering simulation worker
[GameLoop] Unconfirmed command not replayed after worker fault: recruitSettler
```

The command was unacknowledged and the player's recruit action was dropped.

## Expected behavior

A command that is still inside the transport's command reply deadline must not be declared stalled by the frame watchdog. Once the transport deadline genuinely expires, the existing command-fault handling may drop the unconfirmed operation rather than replaying it. Recruiting one settler must not copy the entire authoritative world in worker mode or run a full-colony housing convergence for a single newcomer.

## Reproduction steps

1. Load the owner's large save (2,630 entities, 1,209 buildings) and play in worker mode.
2. Issue **Recruit Settler** while the worker is busy.
3. With the frame watchdog threshold below the command reply deadline, the command is discarded before its own timeout.

## Evidence

- The console log names the stalled operation as `recruitSettler` and reports `threshold 10000ms` with `command in flight=yes`. The transport's `COMMAND_REPLY_DEADLINE_MS` is 15,000 ms.
- Source trace: `GameLoop.frameBody` compared command age against `workerStallThresholdMs()` (10–15 s), while `GameWorkerHost.sendCommand` owns a separate 15 s reply deadline.
- Local profile of the owner save (Node, not the live browser): the original worker-owned command path took about 1.46 s including `extractSimPrep`; after the change it measured about 0.89 s. The live browser was much slower than local Node, which is why the 10 s frame threshold was reached.

## Root cause

Two independent issues combined. The frame command watchdog reused the latency-adaptive tick threshold, which has a 10 s floor, instead of respecting the fixed command reply deadline. Separately, `recruitSettler` always deep-cloned the whole world even when the worker owned it, and its reconciliation ran `assignMissingResidences` without a sweep tick, forcing global housing convergence on every recruit.

## Fix / proposed fix

- `GameLoop.frameBody` now uses `Math.max(stallMs, COMMAND_REPLY_DEADLINE_MS)` for a pending command, so the watchdog cannot preempt the command's own timeout. The tick watchdog is unchanged.
- `recruitSettler` accepts the existing `ownership` convention: worker-owned calls mutate the authoritative world in place; isolated calls still copy it.
- Newcomer housing uses the scheduled sweep bucket and the canonical workforce pass. The command dispatcher passes ownership through.
- Regression coverage covers the frame watchdog not preempting before the reply deadline, the watchdog still dropping an expired command, and owned versus isolated recruitment.

## Save/migration impact

None. No saved fields change and the owner save needs no migration.

## Verification result

- `npx vitest run tests/gameLoop.test.ts tests/workerCommand.roundtrip.test.ts` — PASS (73 tests).
- Owner-save local command profile — PASS: command path reduced from about 1.46 s to about 0.89 s (Node measurement; not a live browser timing).
- Live browser replay of the owner's recruit action — NOT RUN.
- `npm test -- standard` — PASS: 492 files, 3,844 tests, including type-check, lint, ownership and semantic gates.
- `npm run build` — PASS.

## 2026-12-26 recurrence — recruitment still runs an evening sweep

The owner reported that hiring a settler nearly crashes the game. The worker watchdog fix remains intact; the remaining root cause was the command supplying the current tick to the *entire* housing pipeline. During the evening bucket this still triggered size exchange and commute optimisation across every other household, then a complete workforce pass.

On the owner's unchanged Y2 D330 save at tick 198979 (2,094 living settlers, 1,267 buildings), the owned typed command took 5,164 ms without the sampling profiler (6,145 ms with it), with at least 1,024 measured synchronous path searches. The same command after the fix took 49.5 ms without the sampling profiler, seated exactly one recruit in the same residence #1653, spent the same resources, and produced no invariant errors before or after the next tick. The local timing is not a guarantee of browser latency.

Recruitment now calls the existing housing owner for one newly recruited adult using the same placement rules, actual occupancy and writer. If existing settlers are unhoused, the established queue owns placement. No other household is moved; the next scheduled pulse handles broader housing and automatic employment. The existing worker deadline is unchanged.

Regression tests cover evening recruitment, existing residents, a prior homeless queue, owned versus isolated state, and exact recruit cost. No new saved fields. A real Chromium browser fixture loaded the same owner save locally, initialized the production GameWorkerHost, and sent the real typed recruit command. It acknowledged in 753 ms including browser transport, added exactly one settler (2,094 → 2,095), debited 30 food/20 gold, seated the recruit in #1653, and reported zero invariant errors. This verifies the worker boundary, not the full canvas/UI frame budget.

## 2026-12-27 recurrence — first recruitment reply resends the already uploaded colony

Owner reported a renewed crash after rebuilding the merged #310 code. The new Y2 D338 save at tick 201303 contains 2,356 living settlers and 1,283 buildings. The local owned command alone remained fast (36.8 ms), and 36 subsequent real simulation ticks had no invariant errors. The full browser App, through its actual import/confirmation flow, People → Population → Recruit Settler, acknowledged the pre-fix command but sent a 13,462,450-byte JSON-measured delta. The first command invalidated building/history baselines and retransmitted relationship data already present in the upload.

Reuse the exact incoming replica baseline before worker-side repair for the first owned recruitment, or the prior acknowledged tick's baseline. The canonical delta owner compares building fingerprints and history revisions, and existing relationship field coverage avoids retransmitting unchanged maps. Other commands retain their conservative full-delta path. Verified unchanged geometry caches remain valid; a non-preview command no longer publishes a world before its authoritative reply. The existing worker deadline, deterministic mutation, rollback, and no-replay contract are unchanged.

On the real D338 App path, the patched command reply was 5,745,423 JSON bytes (57.3% smaller), with one changed building, no repeated genealogy registry, and exactly +1 settler. The browser acknowledged the action, displayed population 2,357, and continued six subsequent ticks; no page/worker error was logged. Click-to-observation measured 3.97 s before and 3.08 s after, but the paired runs differed by one sim tick and browser scheduling, so these are descriptive timings, not a hard throughput claim. The owner's hardware crash itself was not reproduced in the controlled browser.

Worker transport regressions prove a first post-upload recruit sends the changed buildings, retains existing relationship/genealogy data on the replica, spends exactly 30 food/20 gold and advances the next tick. Separate GameLoop coverage proves no pre-acknowledgement colony notification for recruitment. No save format change.
