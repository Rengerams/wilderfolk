# Audit remediation — 2026-12-08

**Purpose:** record what the four independent read-only reviews found, what was fixed and verified,
and which findings were deliberately deferred and why. This is a working record, not a release note.

**Baseline before changes:** `npm test -- standard` passed (491 files, 3800 tests).

## Reviews performed

- Save/load and worker parity (schema allowlist, tick delta, rollback, reload).
- Simulation ownership, tick cadence and decision-registry truth.
- UI/UX: stale projections, owner duplication, accessibility, player copy.
- Gameplay: production arithmetic, needs, raids, social/family systems.

The reviewers were read-only; every fix below was implemented and verified in this session.

## Fixed

| Defect | Fix owner | Regression evidence |
|---|---|---|
| Memoised projections froze on the reused world object | `FrontierPanel`, `App`, `useTransientGameFeedback` | Existing projection tests, type-check/lint |
| Crew presence divided the base yield by headcount | `dailyBuildingEconomy`, `workshopEconomy` | `production.attendancePacing.test.ts` |
| Grazer metabolism mirrored in the ecology estimate | `grassEcology`, `tickLayerSystems` | `grassEcology.metabolism.test.ts`, `ecologyStage.test.ts` |
| Failed raid retaliation self-blocked | `frontierCombat.maybeQueueRaid` | `frontierCombat.hostility.test.ts` |
| Dismissed Big News/event returned after reload | `simEffects`, `uiPatch`, `saveLoad` | `workerUiPatch.merge.test.ts` |
| Housing/trade alerts restated owner rules | `priorityAlerts` | `priorityAlerts.housing.test.ts` |
| Year and schedule labels bypassed owners | `App`, `SelectedEntityPanel`, `WarfareStatus`, `dashboardData` | `displayYear.oneBased.test.ts`, `dashboardData.suggestionLabels.test.ts` |
| Apprentice builder picker/writer disagreement | `buildingStaffingActions` | `buildingPanel.staffingRule.test.ts` |
| Upgrade probe used fake unlimited resources; forge ids repeated | `buildingMaintenanceActions`, `combat` | `buildingPanel.staffingRule.test.ts`, `militiaArmament.label.test.ts` |
| Alert detail hover-only; later recovery repairs hidden | `AlertBar`, `WarfareStatus` | `alertStrip.criticalVisibility.test.ts` |

Each fixed defect has a report under `docs/bug_report/2026-12-08-*.md` and an entry in
`docs/BUG_REPORTS/SUMMARY.md`. Two stale reports were reconciled with verified fixes already in
`main`: the daily-odds bucket precision and the duplicate-code baseline.

## Deferred (evidence retained)

1. **Zero-slot buildings cannot use the passive repair path.** `tickBuildingProgress` repairs only
   buildings with living occupants, while `workforce` empties non-job buildings and winter decay damages
   every completed building. Raid recovery receipts for walls/roads therefore need a player repair click.
   The recovery banner now lists every receipt, but a maintenance-crew design needs an owner decision.
2. **A second workforce reconciliation runs inside the 23:55 production close.** It is not declared in
   the assignment cadence and cannot contribute that day's work; removing it changes same-day staffing,
   so it remains an open design question.
3. **Ecology counts a Hunting Spot with any roster occupant as operating.** Production requires
   witnessed attendance. Aligning them needs a read-only operating-site projection; pricing it ad hoc
   would add a second presence rule.
4. **`villageHappiness` is computed, saved and worker-shipped but no surface reads it.** Removing it is a
   save/delta/prep surface change and belongs in its own migration.
5. **Legacy tick migration edge cases.** The election ceremony is re-read from the raw payload after the
   cloned timeline is scaled, and `inventionFair` tick fields are not scaled. This only affects pre-current
   tick-length saves with those features; it needs its own fixture.
6. **`battleLeadershipAwards` has no profile-revision bump.** No UI reads it today; a save within its
   240-tick refresh can carry an older timestamp.
7. **Scent grid is a render sidecar on the host.** A worker fallback resumes from the import-time grid;
   the measured decay masks it, and parity tests deliberately exclude the grid.
8. **Church affair deterrent may apply two church factors (0.07 × 0.72).** Intent is unconfirmed; the
   change would be a balance decision, not a mechanical fix.
9. **`AGENTS.md` still contains committed merge-conflict markers.** The protocol forbids editing that
   file without explicit owner instruction, so it was not touched.

## Verification

- `npm test -- standard` — PASS (492 files, 3807 tests).
- `npm run build` — PASS (duplicate gate, type-check, lint, production bundle).
- `npm test -- full` — PASS (14 steps: both integration files, the 360-day invariant run, worker-boundary audit,
  knip and the production bundle). The 360-day run completed with zero invariant violations.
- `node scripts/check-docs.mjs`, `node scripts/check-comments.mjs` — PASS.
- Browser smoke — FAIL, pre-existing and unrelated: the same request check fails on a clean HEAD worktree
  (`109` aborted sprite/audio requests) and on the working tree (`50` aborted sprite requests), while
  render, liveness, console, page-error and response checks pass on both. Not caused by these edits.
