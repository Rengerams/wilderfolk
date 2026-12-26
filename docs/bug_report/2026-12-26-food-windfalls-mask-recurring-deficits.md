# Windfalls and refunded export food mask recurring food deficits

- Bug: food planning treats returned caravan cargo and one-off windfalls as reliable recurring meal supply.
- Status: resolved locally; focused regressions passed.
- Severity: high (delays food recovery and permits growth despite an underlying shortfall).
- Version/build: 0.6.5.3 development, roadmap integration `7f3b58414932cae398992a2bfc552c5fa55414ca`.
- Canonical owners: `economyLedger.getRecentFoodFlow`, `isMeasuredFoodDeficit`, `getProjectedFoodSupply`; accepted cargo source in `tradeCaravans.settlePendingReturns`.

## Reproduction

A colony records 40 farm food and 20 delivered trade food every day against 80 meals. A one-day windfall of 320 returned cargo/raid/tribute/reward/chronicle food makes the seven-day total positive. Previously it appeared to produce 105.7/day, so growth and food recovery could proceed as if the recurring 20/day shortage did not exist. Additionally, the real caravan abandonment/save-load/refund path records 30 returned food under the same source as new imports.

## Repair

The completed-day ledger still accounts for every accepted food unit. Its recurring meal basis excludes named one-off windfalls and the newly distinguished returned trade cargo source, preserving actual delivered imports as sustainable supply. No changes to food quantity, food costs, workforce reach, resource caps or save fields. Historic old `trade` entries cannot distinguish imported food from returned exports; keep them intact rather than guessing.

## Verification

Run `vitest run tests/economyLedger.foodFlow.test.ts tests/tradeCaravan.carrierRetention.test.ts -t 'windfall|retains over-cap'`: both baseline cases fail. After repair, the food basis shows the real 20/day recurring shortage, the raw ledger remains positive, and the recovered 30 units use the returned-cargo label. Existing trade-fed immigration and ledger reconciliation regressions retain their contract.
