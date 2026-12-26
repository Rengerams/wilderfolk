# Auto-play prioritises near-full reserves over food recovery

- Bug: despite declining food production and adequate existing food capacity, auto-play spends its action on an additional Silo. A just-completed Silo can also trigger a duplicate proposal using the previous daily capacity.
- Status: resolved locally; focused regressions passed.
- Severity: medium (late-colony economy).
- Date discovered: 2026-12-26.
- Version/build: 0.6.5.2, main `b87c67f59bb9d9d50441567b523a1a1f12c73506`.
- Owner: `virtualPlayer.decideFood`, `storageNearlyFull`; canonical capacity from `economy.computeStorageMax`.

## Reproduction and correction

A settlement with food 760/800, fully upgraded Farms and a completed Mill has recorded production of 20 but consumption of 55 meals per day. The old hourly auto-play proposal builds a Silo because the reserves are 95% full. This does not address the production deficit. The repaired proposal starts a Farm. A food shelf truly at its hard capacity may still receive a Silo to preserve the next harvest, and a healthy near-full shelf still expands normally. The existing crop-upgrade and Mill priorities remain.

With the same stored amount and an already completed Silo, relying on the daily snapshot of 800 instead of the true expanded capacity also selects another Silo unnecessarily. The shared storage pressure projection derives the cap from completed buildings; material and community storage proposal checks use that same owner and the existing ratios.

## Verification

Run `vitest run tests/virtualPlayerHealthVerdict.test.ts -t Silo`. Both new tests fail on the original code; all eight Silo tests pass after repair, including the existing genuinely full reserve case. The patch changes neither food costs nor save schema and makes no claim that all late-year balancing is complete.
