# Alert reasons and later recovery repairs were unreachable for touch and keyboard

- Bug: Alert chips exposed their actionable detail only through a hover `title`, and the recovery banner rendered only the first five repair receipts, so urgent context and later repairs could not be reached.
- Status: resolved
- Severity: medium
- Date discovered: 2026-12-08
- Version/build: 0.6.5.1
- Reporter: UI/UX audit of the current source
- Area: Accessibility, alerts and recovery
- Owner module: `src/components/AlertBar.tsx`, `src/components/WarfareStatus.tsx`
- Related PR/commit: none yet

## Status history
- 2026-12-08 — resolved: detail is rendered visibly and every repair is listed.

## Observed behavior

Each chip rendered only `alert.title`; `detail` was in `title`, which touch cannot show and keyboard focus
does not announce. Thus "Raid incoming" appeared without the rival, deadline or loot at risk.

The recovery banner mapped `recovery.repairs.slice(0, 5)`, so a sixth or later damaged building had no
repair button; the health label printed absolute HP as a percentage.

## Expected behavior

The actionable part of an alert is visible; every pending recovery repair is reachable. This codebase
already renders reasons rather than tooltipping them for raid and diplomacy choices.

## Reproduction steps
1. Open the game on a touch device or tab to an alert chip: the deadline/loot detail is unavailable.
2. Raze a village with more than five damaged buildings: the recovery banner lists five repairs only.

## Evidence

- `src/components/AlertBar.tsx` — `title={alert.detail}` and title-only chip.
- `src/components/WarfareStatus.tsx` — `recovery.repairs.slice(0, 5)` and `Math.round(home.health)`.

## Root cause

The detail was treated as supplementary metadata instead of the alert's actionable content.

## Fix

Chips render `detail` as a second visible line (title remains for hover). The recovery banner lists all
repairs in a scrollable panel and prints `health / maxHealth` as the percentage.

## Save/migration impact

None.

## Verification result

- PASS: `tests/alertStrip.criticalVisibility.test.ts` (new render case: the detail appears in visible markup as well as the title).
- PASS: `npm run test:types`, `npm run lint`, full standard gate.
