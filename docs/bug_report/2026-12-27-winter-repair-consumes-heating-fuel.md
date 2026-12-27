# Automatic repairs consume tomorrow's heating fuel

- Bug: Routine daily building repairs and ordinary auto-play repairs may spend the last fuel immediately before the winter heating debit.
- Status: resolved locally
- Severity: high
- Date discovered: 2026-12-27
- Version/build: 0.6.5.2, PR #312 head 9b3756d1fc3d62abc9b8e440f32056e9d913b675
- Reporter: instrumented 360-day producer verification
- Area: winter economy
- Owner module: `dailyBuildingEconomy.ts`, `economy.ts` and `virtualPlayer.ts` (read-only bot proposal)

## Status history
- 2026-12-27 — reproduced from the synthetic annual-save fixture and fixed with the existing calendar and heating price owners.

## Evidence and reproduction
The [instrumented 360-day run](https://github.com/Rengerams/wilderfolk/actions/runs/52054778456) observed 24 unheated winter days out of 90. Wood income was zero on consecutive non-workdays; all 12 Lumber Mills were staffed. In a controlled replay using its final 555-resident synthetic save, set the clock to day 291 just before midnight, winter, with 131 wood. The routine `tickBuildingProgress` repair pass reduced 131 to 1; the next `tickWinterHeating` refused the 111 wood charge. With the new reserve, 131 remains until dawn, heating succeeds, leaving 20. This isolates a verified cause; the annual trace did not record every sink, so it does not attribute all 24 missed days to repairs.

## Root cause and fix
Routine repairs priced each structure independently from the whole current wood balance. `winterHeatingReserve` derives the exact daily price using `winterHeatingWoodNeeded`, canonical winter boundaries and the next normal workday (including the intervening non-production days). Final-tick automatic maintenance and ordinary bot repair funds retain this amount. Existing optional repair-reserve spending and optional upgrade guards respect it too. Emergency and explicitly commanded repairs retain their normal cost and authority. The reserve does not create wood, bypass paid heating, or change cold decay.

## Save/migration impact
None. The reserve is calculated, not stored.

## Verification
The controlled replay heats next dawn. `dailyEconomy.ledgerEcology.test.ts` checks weekday, weekend, year boundary and three successive weekend-related dawns without further wood. `virtualPlayer.test.ts` verifies the batch's affordable budget and its real paid command. Seven affected suites: 239 tests passed; the new annual run remains necessary to quantify long-run improvement.
