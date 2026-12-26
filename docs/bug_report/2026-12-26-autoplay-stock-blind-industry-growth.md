# Auto-play adds production capacity while material shelves are already full

- Bug: population-based industry expansion can spend resources and construction hours on Lumber Mills, Quarries or Mines even while their outputs are abundant. The HUD can falsely name an unnecessary producer as a blocker.
- Status: resolved locally — focused regressions pass; long-run and hosted CI verification pending.
- Severity: high (large-colony growth, workforce availability, material use).
- Date discovered: 2026-12-26 (roadmap carry-over following player reports of full wood stores and repeated producer requests).
- Version/build: 0.6.5.2, main `b87c67f59bb9d9d50441567b523a1a1f12c73506`.
- Reporter: player observation and deterministic fixture in `tests/virtualPlayerHealthVerdict.test.ts`.
- Area: Virtual Player / material demand.
- Owner module: `virtualPlayer.ts`; authoritative capacity remains `economy.computeStorageMax`.

## Status history

- 2026-12-26 — investigating: reproduced with the real auto-play decision and waiting-reason entry points.
- 2026-12-26 — resolved locally: action/HUD regressions, typecheck, lint, ownership/semantic and duplicate-code gates pass.

## Observed behavior

A colony with 24 adults, one Lumber Mill, Quarry and Mine, healthy food supplies and wood/stone/iron stocks of 790/290/290 proposes another raw-material producer because its nominal target is two per material. The actual base caps of 800/300/300 are almost full; a stale larger snapshot cannot justify expansion. Another fixture stores 790 wood, 650 stone and 750 iron after a completed storehouse; while an earlier Lumber Mill is still under construction, the HUD reports “Lumber Mill is still going up — 790 wood left” even though available material is ample. A depleted stone shelf also waits behind an independent unfinished Lumber Mill.

This is distinct from the known Store placement/capacity problem and the previously fixed unreachable-producer problem: unnecessary expansion arises from stock-blind demand, not an inaccessible site.

## Expected behavior

Actual material capacity and the current stock should bound optional growth. Raising a storehouse does not consume all the stock previously stored in it. A genuine depleted shelf must still recover and must not be blocked by construction serving another resource. Do not duplicate an unfinished producer of the same type; continue other lawful auto-play actions when optional material expansion is deferred. Waiting messages must reflect the same demand as actions.

## Reproduction and evidence

Run `vitest run tests/virtualPlayerHealthVerdict.test.ts -t 'near-full material|completed storehouse|depleted shelf ahead'`. Before the fix, all three cases fail against the actual action ladder or waiting-reason function: unexpected material-producer proposal, a false Lumber Mill construction wait, and no Quarry action during unrelated material construction.

## Root cause

`decideIndustry` and `virtualPlayerWaitingReason` independently considered an industry type to need scaling whenever its completed count fell below `ceil(adults / 12)`. Neither checked material stocks or actual capacity. A global unfinished-industry condition blocked low-stock construction for every material, even when an unfinished site served another resource.

## Fix

Use one `industryDemands` projection for both the decision and HUD. The 85% threshold uses current completed-building capacity from the economy owner. Additional producers below the nominal population ceiling must also have stock below three minimum-stock floors per planned producer, a conservative ahead-of-need buffer rather than a claim of measured material flow. This prevents a capacity increase alone from reviving needless industry. Genuine depleted shelves bypass speculative reserves and take priority over optional growth; an unrelated pending site does not block recovery, while a same-type pending site does. Existing legal placement, commute and workforce authorities are unchanged.

## Save/migration impact

None. No new persisted fields, simulation writes, population caps, resource gifts, or altered staffing rules. The policy reads existing material stocks and buildings.

## Verification result

- Baseline focused reproduction: 3 failed as expected.
- Patched `vitest run tests/virtualPlayerHealthVerdict.test.ts tests/virtualPlayer.storePressure.test.ts tests/virtualPlayer.test.ts tests/virtualPlayer.foodProducer.test.ts tests/colonyBotCacheHydration.test.ts`: 155 passed, 5 suites.
- `node scripts/test.mjs types`, `lint`, `semantic` and `dup`: passed; docs verification and diff check passed.
- Real seed 12345 producer-colony integration: in progress.
- Full-year balance and measured material-flow forecasting remain separate follow-up scope.
