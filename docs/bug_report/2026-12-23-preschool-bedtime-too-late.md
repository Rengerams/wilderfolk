# Preschool children use the late teenage bedtime

- Bug: preschoolers were free to play until 22:00, sharing the 23:00 bedtime of all older children.
- Status: resolved locally; CI pending.
- Severity: medium.
- Date discovered: 2026-12-23.
- Version/build: 0.6.5.1, main 7f913ce.
- Reporter: screenshot of one-year-old Wilfried Daigle walking home at midnight in winter.
- Owner: humanSchedule.ts, humanTick.ts consumption, humanStatus.ts projection.

## Reproduction and root cause

The supplied Y2 D286 save is two days earlier than the screenshot. The full-game replay did not reproduce the precise midnight delay: Wilfried started home at 22:00 and was indoors by 23:00 on both nights. It did confirm the policy defect: one-year-old and teenage settlers use the same seven-hour sleep schedule, allowing unsupervised late evening outings and only one hour for travel. The new integration fixture fails on the previous code: a one-year-old does not begin a homeward route at 18:00.

## Fix

Use one age-aware read-only child sleep plan. Children below school age head home at 18:00 and sleep 20:00–06:00 after verified indoor arrival. Others retain the previous 22:00 departure and 23:00–06:00 sleep. Real movement, emergency overrides, school duty, and physiological recovery remain owned by existing systems. Neither position nor needs are artificially changed; the status/ambient sleep readers consume the same schedule. No save schema change.

## Verification

Focused realtime test verifies the departure, actual arrival, subsequent recovery and unchanged age-six window. Existing schedule, human tick, leisure, status, chat and physiology tests pass. Exact original screenshot delay remains unverified.

## Status history

- 2026-12-23: age-specific schedule implemented and verified locally; CI pending.

Controlled replay using Wilfried's observed afternoon position on the supplied save map: leaves at 18:00, reaches the villa by 20:00, and recovers rest from 49 to 63 by 21:00.
