# Families cannot use beds spread across shared homes

- Bug: A family could remain separated while another household could make room without losing a bed.
- Status: resolved
- Severity: medium
- Date discovered: 2026-12-20
- Version/build: 0.6.5.1 at `5427c48`
- Reporter: player screenshot and housing regression fixtures
- Area: placement and shortage alerts
- Owner module: `src/game/housingPipeline.ts`
- Related PR/commit: accompanying housing fix

## Status history

- 2026-12-20 — Open after reproducing the missed exchange and a premature alert.
- 2026-12-21 — Resolved with shared placement and alert checks.

## Observed behavior

A split household could stay apart indefinitely. Even a family that could move directly
could trigger the warning before its turn. The later player save showed an imbalance in
home sizes with all families together. It did not establish the exact cause of the earlier alert.

## Expected behavior

Keep families together when existing housing allows a direct move or an exchange.
Preserve reserved beds and report shortages when no supported arrangement works.

## Reproduction steps

1. Put five of six family members in an eight-bed mansion. The other parent lives in a six-bed house.
2. Place an additional family of three in each home.
3. Run housing at tick 36. The mansion's other family can join the family in the house
   only if the parent moves back at the same time. The old code leaves the family split.

## Evidence

The shared-house exchange and pending third-family alert assertions failed on the original code.
A separate synthetic colony with 1,429 settlers and 2,902 beds stayed split over four pulses and a full sweep.

## Root cause

The direct placement search treated a split as stable when the custodian had a bed and no
single home had enough available beds. The alert checked the current split without checking
the next placement. Bucket scheduling also delayed some directly feasible moves.

## Fix / proposed fix

Include separated families in every housing sweep. Try direct placement, then plan intact
household moves using the beds released by the family. Commit all moves together. Use the same
availability checks in the read-only alert. Keep protected residents out of exchanges.

## Save/migration impact

No new fields or migration. The existing reconciliation pass applies the rules on load.

## Verification result

- PASS — `npm test -- unit housing residen leaderHouse adoption orphan guardian saveLoad workerTransport workerMainThread workerBoundary` (423 tests).
- PASS — The synthetic colony reunited on the first pulse and remained stable. A reserved bed still prevented the exchange in the negative fixture.
