# First romantic approaches interrupted between searches

High severity · resolved · 2026-12-16 · 0.6.5.1 · player report and simulation trace

## Reproduction and cause

Place free adults 60 units apart without existing interest. Run the approaching adult's social or hourly search and then one more decision tick. A single or married settler could lose the destination to idle movement before making contact. Only existing relationships had a target between scans.

## Resolution and verification

In humanTick, tickHumans now rechecks a travel-only ID between searches. Existing contact and commitment rules still own progress. Old saves start with no destination. Both cases in tests/affair.cadence.test.ts failed before the change and passed afterward, including travel without progress and cancellation on imprisonment.

## Status history

2026-12-16 — Reproduced, fixed and verified.
