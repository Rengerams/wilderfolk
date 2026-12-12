# Housing placement audit gives incorrect reasons

- Bug: already housed adults are logged as homeless / assignment when moved by household-sharing rules.
- Status: resolved
- Severity: medium
- Date discovered: 2026-12-02
- Version/build: 0.6.5.2 development, main 4dac8f03aba235247651d1906bbe89a8447cfc55
- Reporter: owner, Y2 D161 save and relocation monitor
- Area: housing / diagnostics
- Owner module: housingPipeline.ts

## Status history
- 2026-12-12 — resolved: verified in the merged tree; the current standard and full gates pass.
- 2026-12-02 — investigating: source fix and regression changes; CI pending.

## Observed behavior
At tick 149688 Pascal moved #473 → #841 and Gaston #122 → #1383, yet both were logged as homeless / assignment. Juanita was actually unhoused. The exact historical trigger is not recoverable from that log.

## Expected behavior
The audit states the actual decision trigger and labels the phase placement, not homelessness.

## Reproduction steps
1. Place a single adult with a couple and provide a separate singles-only home with a spare bed.
2. Run the existing placement planner and apply the result.
3. Before the fix the monitor reports homeless / assignment even though the adult already held a bed.

## Root cause
The existing unitNeedsMove predicate discarded the triggering branch and planRelocation substituted the generic homeless placement label.

## Fix
Replace the boolean predicate with unitMoveReason, retaining identical branch outcomes. Carry that reason through the plan and the existing relocation writer and fallback paths. The legacy scheduling phase remains unchanged internally and is reported as placement. The monitor remains read-only. Separate per-member origin reporting is out of scope.

## Save/migration impact
None; no saved state or scheduling changes.

## Verification result
Static inspection only; regression assertions updated for homeless, singles separation and family reunion. Tests, typecheck, lint and CI not run.
