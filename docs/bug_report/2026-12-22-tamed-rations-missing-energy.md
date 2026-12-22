# Paid rations leave tamed animals hungry

- Bug: The colony paid for food without restoring pet energy.
- Status: open
- Severity: high
- Date discovered: 2026-12-22
- Version/build: 0.6.5.1, pre-fix animalCare.ts blob undefined
- Reporter: Renger
- Area: wildlife survival
- Owner module: src/game/animalCare.ts
- Related PR: [#296](https://github.com/Rengerams/wilderfolk/pull/296)

## Status history
- 2026-12-22 — open: confirmed by source trace. Fix proposed in #296, pending integration verification.

## Observed behavior
The pantry lost 0.45 food per pet and the owner received a bonus. The pet could still starve.

## Expected behavior
The daily ration restores the animal's energy once per day.

## Reproduction steps
1. Use the seed 1 medium world fixture in tests/animalCare.test.ts on day 10 with one living tamed deer at 7/90 energy and 50 food.
2. Run tickAnimalCare before the fix.
3. Observe 49.55 food and fed status while the deer remains at 7 energy.

## Evidence
The successful branch called spendFood and updated owner stamina only. tickWildlife deducted metabolism and killed animals at zero energy.

## Root cause
The paid ration loop omitted the animal energy assignment.

## Fix / proposed fix
Restore energy on payment. Also refill at taming and advance the daily ration below 20% before the death check. Credit advances at 18:00.

## Save/migration impact
Optional storyFlags entries record advance days by animal ID. Older saves have no advances. No migration required.

## Verification result
- PASS: node --input-type=module with isolated TypeScript functions and stubbed dependencies, including mixed payments, rollover and zero food.
- NOT RUN locally: npx vitest run tests/animalCare.test.ts and full save/load integration.
