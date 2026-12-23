# Housing kin scans make the assignment tick exceed the worker watchdog

- Bug: the final daily housing sweep spends most of a large-colony assignment tick rescanning household membership and each candidate home's occupants, so the tick can run past the worker watchdog and trigger a needless recovery.
- Status: resolved
- Severity: high
- Date discovered: 2026-12-16
- Version/build: 0.6.5.2 working tree
- Reporter: owner console log from a large colony
- Area: large-colony assignment tick, housing pipeline
- Owner modules: `src/game/housingPipeline.ts`, `src/game/housingModel.ts`
- Related: [Slow worker command dropped before its reply deadline](2026-12-16-recruit-command-dropped-before-reply-deadline.md), [Repeated workforce donor scans stall the simulation worker](2026-11-28-workforce-donor-scan-worker-stall.md), [Worker command timeout replays an unconfirmed operation after recovery](2026-10-29-worker-timeout-replays-unconfirmed-command.md)

## Status history
- 2026-12-16 — open: owner log shows a worker tick stall with one tick in flight at the 10 s threshold.
- 2026-12-16 — resolved: the measured housing-sweep hot path is indexed and combined; local profiling shows the heavy assignment tick roughly halved. The owner's exact live stall was not reproduced on this machine.

## Observed behavior

The owner's console showed a slow worker tick on a large save:

```text
[GameLoop] Worker silent 10662ms with 1 tick(s) in flight (threshold 10000ms, last measured tick latency 626ms, command in flight=no, hidden=false)
[GameLoop] Worker tick stalled — recovering simulation worker
```

The same session also lost an unconfirmed `recruitSettler` command during recovery.

## Expected behavior

The scheduled assignment pass should not repeatedly rescan the same population for housing memberships and kin relationships. A heavy but healthy assignment tick should remain within the normal worker budget on the supported colony sizes.

## Reproduction steps

1. Load the owner save (`wilderfolk-New-Frontier-Y2-D231.json`, 2,630 entities and 1,209 buildings) and advance to the 21:00 assignment pulse.
2. Run the tick and inspect `assignMissingResidences`.
3. On the reported machine the tick exceeded the 10 s watchdog; local Node profiling reproduced the heavy tick but not the full live stall.

## Evidence

- CPU profile of the 21:00 assignment tick on the supplied save before the change: `hostsNonKinOccupant` 22.6% of samples, `unitIsKinOf` 10.4%, `isPlayerHuman` 6.1%, `collectOwnHousehold` 5.5%, `pickResidenceForFamily` 4.8%.
- The assignment layer accounted for 82.1% of that tick; housing alone was 57.7%.
- Local Node measurement of the same heavy tick fell from 1.77 s to 1.01 s after the changes (scratch profiling script, not committed).
- A 600-tick local run on the supplied save showed the heaviest tick dropping from 1.50 s to 1.16 s even before the final kin-set union; the remaining cost is spread across `tickHumans` (about 60 s of the 94 s run).
- Headless Chrome at 10x with the supplied save ran 150 s without a worker stall (3–4 ticks/s and about 30–40 fps), so the owner's specific live stall was not reproduced here.

## Root cause

Three costs stacked up in the housing pass:

1. `buildHousingUnits` rebuilt an index for minor custody but then searched the alive list linearly for each custodian, partner and child; `collectOwnHousehold` also searched linearly per partner and child.
2. `pickResidenceForFamily` walked each candidate home's occupants twice per family — once for a kin check and once for an unrelated-couple check.
3. `UnitKinIndex` used separate member and parent sets, so every kin query performed two set lookups per candidate id.

The final daily sweep revisits every housing unit, so these costs hit together on the 21:00 pulse.

## Fix / proposed fix

- `buildHousingUnits` builds one id → entity map per call and reuses it for minor custody, partners and children. `collectOwnHousehold` and `collectMinorHousehold` accept an optional id map, with unchanged scan fallback.
- `pickResidenceForFamily` computes kin and unrelated-couple facts in one occupant walk (`residenceKinFacts`) and only when the candidate has outsiders and is not a lone settler; the preference tier receives that result instead of rescanning.
- `UnitKinIndex.kin` stores members and their parents in one set, so each relation check is one lookup per candidate id.
- Behavior, ordering, writes and the assignment cadence are unchanged.

## Save/migration impact

None. No saved fields or schema changed.

## Verification result

- `npx vitest run` over the 32 housing, residence and workforce suites plus `workerCommand.roundtrip.test.ts` — PASS (303 tests).
- Household and kin regression cases in `tests/housingModel.adultRule.test.ts` — PASS.
- Local heavy-tick profile on the supplied save — PASS: 1.77 s before, 1.01 s after.
- `npm test -- standard` — PASS: 492 files, 3,844 tests, including type-check, lint, ownership and semantic gates.
- `npm run build` — PASS.
- Live browser stall replay — NOT REPRODUCED in this environment; the owner's exact run remains unverified.

## Follow-up — 2026-12-23

The owner supplied a new performance trace at 2,068 inhabitants: housing averaged 1,751 ms (max 4,156 ms), workforce averaged 1,084 ms (max 2,066 ms), and the slowest simulation update was 6,453 ms. On the available Y2 day 305 save, CPU profiling identified kin scans as the main assignment cost (about 5.8 s exclusive in `unitIsKinOf` and `residenceKinFacts`).

The canonical residence ranking now visits each candidate once when a writer/route gate must reject a candidate, and maintains kin-key multiplicities only in the stable family placement phase. An unrelated home can be recognized without repeated per-occupant kin tests. Private homes skip unnecessary vacancy scans. Workforce's pre-construction housing search reuses households, occupancy, and route facts until one successful relocation, while reading current employment eligibility for each site.

Eight fixed-world assignment pulses on the same D305 save: before housing 1,688/631/351/278/1,570/345/315/282 ms; after 533/192/123/121/384/123/123/125 ms. Total housing time fell from 5,460 to 1,724 ms (~68%); staffing totals 759 to 721 ms. All eight reported housing violations remain zero and employment remains 934. These are local timings, not browser frame times, nor a replay of the latest day-685 save. The full live performance target still needs post-merge measurement.
