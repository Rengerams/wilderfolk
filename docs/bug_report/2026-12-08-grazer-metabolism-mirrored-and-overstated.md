# Grazer metabolism had two owners; ecology priced the wrong burn

- Bug: The wildlife tick eased grazer metabolism by 0.82, but the grazing-pressure estimate re-derived unmixed `SPECIES_CONFIG` constants, overstating demand by about 22% and distorting the valley stage.
- Status: resolved
- Severity: high
- Date discovered: 2026-12-08
- Version/build: 0.6.5.1
- Reporter: simulation-ownership audit of the current source
- Area: Ecology and wildlife
- Owner module: `src/game/grassEcology.ts`; consumers `src/game/tickLayerSystems.ts`, `src/game/ecosystemPressure.ts`, `src/game/ecologyStage.ts`
- Related PR/commit: none yet

## Status history
- 2026-12-08 — resolved: one grazer metabolism rule now feeds both the tick and the pressure estimate.

## Observed behavior

`tickWildlife` drained a rabbit/deer by `config.energyLossPerTick * 0.82 + winterPenalty`. The separate
`GRAZER_METABOLISM` table in `grassEcology.ts` copied the raw constants and omitted the ease, then
`getGrazerDailyDemand` used it for `grazingDemandPerDay`. The ecology stage therefore counted more
grazing than the simulation ever performed, which could push `valleyStage` to strained/damaged early;
that stage then lowers hunt and farm yields and adds illness pressure.

The decision registry also claimed `GRAZER_METABOLISM` owned grazer metabolism and that the pressure
report used the same rule — both false.

## Expected behavior

One owner defines the burn; the wildlife tick and every read-only estimate consume it. This is the
same contract as `SPECIES_CONFIG` owning prey energy and `getPreyEnergyGain`.

## Reproduction steps
1. Compare the deer energy loss in `tickLayerSystems.tickWildlife` with `GRAZER_METABOLISM.deer`.
2. Compute daily grass demand from both: the estimate is `4.2/…` while the tick uses `3.444/…`.

## Evidence

- `src/game/tickLayerSystems.ts` — inline `grazerEase = 0.82` for Rabbit/Deer.
- `src/game/grassEcology.ts` — mirrored `GRAZER_METABOLISM` with no ease.
- `src/game/ecosystemPressure.ts` → `getGrazingPressureReport` → `computedRawEcologyStress`.

## Root cause

A tuning table was copied instead of shared, and the copy drifted by omitting the grazer ease.

## Fix

`grassEcology.getGrazerEnergyLossPerTick(type)` now reads `SPECIES_CONFIG` and applies the one
`GRAZER_METABOLIC_EASE`; `isGrazerType` classifies the two grass-eaters; `getGrazerDailyDemand`
consumes the same helper. `tickWildlife` calls the helper and `GRAZER_METABOLISM` is deleted.

## Save/migration impact

None for stored state. Future ecology pressure is lower and matches the simulated burn.

## Verification result

- PASS: `npx vitest run tests/grassEcology.metabolism.test.ts tests/ecologyStage.test.ts`
- PASS: `npm run test:types`, `npm run lint`, full standard gate.
