# Dismissed Big News and event banners reappeared after reload

- Bug: The worker's authoritative export kept dismissed Big News cards and the dismissed active event, and the load boundary ignored the dismissal ledgers, so closed banners returned.
- Status: resolved
- Severity: medium
- Date discovered: 2026-12-08
- Version/build: 0.6.5.1
- Reporter: save/worker audit of the current source
- Area: Save, worker UI projection
- Owner module: `src/game/simWorker/uiPatch.ts`, `src/game/saveLoad.ts`, `src/game/simEffects.ts`
- Related PR/commit: none yet

## Status history
- 2026-12-08 — resolved: the ledgers filter the worker queue and the load projection.

## Observed behavior

`applyWorkerUiPatch` adopted `dismissedBigNewsIds` and `dismissedActiveEventIds` but only filtered
notifications. The worker's `bigNews`/`activeEvent` therefore stayed live and were saved. On load,
`bigNews` and `activeEvent` were restored without consulting either ledger. A card dismissed before
saving could be shown again; an auto-expired card could also return because `expireBigNews` marks
`dismissed` but does not record the ledger.

## Expected behavior

The dismissal ledgers are authoritative. A dismissed card or banner is absent from the worker's
authoritative queue and cannot be restored by a save/load cycle.

## Reproduction steps
1. In worker mode, dismiss a Big News card and an active event.
2. Save and reload.
3. Observe the card/banner is visible again until the next delta filters the display replica.

## Evidence

- `src/game/simWorker/uiPatch.ts` — ledgers adopted; queues untouched.
- `src/game/saveLoad.ts` — `bigNews`/`activeEvent` restored from the payload only.
- `src/game/simBuffers/simDelta.ts` — preservation helpers existed only for delta application.

## Root cause

The notification path was fixed but the same preservation rule was not shared with the Big News and
active-event queues.

## Fix

Moved the two preservation helpers into `simEffects.ts` beside the notification helper; `uiPatch` now
filters the worker queue; `saveLoad` applies the same ledgers. An auto-expired card with `dismissed:
true` is also filtered on load.

## Save/migration impact

Existing saves heal on load: ledger-listed cards are dropped. New saves no longer carry them.

## Verification result

- PASS: `tests/workerUiPatch.merge.test.ts` (new case drops a dismissed card and event).
- PASS: `tests/saveBoundary.elementRules.test.ts`, `npm run test:types`, `npm run lint`, full standard gate.
