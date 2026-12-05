# Route backlog stalls walking

- Bug: Walkers paused for many ticks while the calendar advanced.
- Status: mitigation verified; long individual waits remain possible.
- Severity: high
- Date discovered: 2026-12-05
- Version/build: 0.6.5.2 development; baseline `88e34ece1`
- Reporter: player observation and a New Frontier save replay
- Area: navigation admission, scheduling and offscreen movement
- Owner modules: `src/game/pathfinding.ts`, `src/game/simulation/humanMovement.ts`

## Observed behavior and reproduction

Replay the affected New Frontier save from tick 150228 through tick 150444 with the standard 24,000-node allowance. In the first 60 ticks, the baseline recorded 14,900 settler-ticks with a pending route and no movement. The queue could grow between trims, and trimming discarded active search work. A commanded walk could also stay stopped offscreen after its route became available.

## Expected behavior and fix

Enforce admission caps before allocating a job, retain live frontiers, and service work commutes, other walking and background pricing on the same ledger. A busy ledger does not spend route work on optional short safe detours. Walking requests reuse shared route evidence and resume pending commanded walks without waking resting settlers. Keep the priced pace on direct work approaches, clamping the last step to the destination rather than applying leisure easing. No new scheduler, save data or work-hour rules.

## Verification

Same-save replay, same per-tick allowance: first-60 wait-person-ticks fell from 14,900 to 11,106; peak queued jobs over the whole run fell from 2,065 to 223. Of 308 ordinary workers, workplace presence rose from 80 to 106 at 07:00, from 199 to 261 at 08:00, and from 274 to 285 at 09:00. This is a presence snapshot, not a proof of each worker's punctuality. The longest observed pending streak increased from 94 to 106 ticks, so the change does not guarantee every journey arrives on time. Tests cover bounded admission, route continuity under edits and offscreen resumption.

The existing S-14 gameTick regression caught an approach slowing from 24.64 to 14 px/tick after the routing change exposed the direct leg. It now checks the same unmodified minimum-speed contract.

## Deferred route admission follow-up

After restoring the priced work approach, replayed the same save and traced route outcomes. Lyn's longest uninterrupted wait was 107 ticks; 84 pending calls were denied admission, including 79 for one route. There was no grid reset during this wait. The slot cap protected existing frontiers but gave denied walkers no place in line. Bounded receipts now retain recently deferred walks in request order and admit them before fresh demand next tick. They do not allocate search workspaces or change the node allowance. Unstarted walks free their slots after four idle ticks; an active search frontier keeps its original expiry.

The fixture gives an older deferred walker the only freed slot even when a new walker asks first on the next tick. It fails on the previous PR head and passes after the change. The same-save replay reduced the worst uninterrupted wait from 107 to 76 ticks and first-60 wait-person-ticks from 11,106 to 8,452. Workplace presence at 07:00 improved from 76 to 86 (of 308); at 08:00 it went 245 to 243, and at 09:00 284 to 285. The worst wait is shorter, not eliminated; these are snapshot counts, not punctuality guarantees.
