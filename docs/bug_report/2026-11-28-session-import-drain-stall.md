# Departing worker drain can freeze the entering session

- Bug: Session replacement can remain indefinitely blocked before the upload starts, and stale departing replies can overwrite presentation without a session barrier.
- Status: investigating
- Severity: high
- Date discovered: 2026-11-28
- Version/build: inspected PR #265 head 15e3ac241ca52e68c9e633fb4cdbb18b25d57d3c
- Reporter: worker-stall investigation / correctness review
- Area: session import and simulation transport
- Owner module: `src/game/gameLoop.ts` (transport owner: `src/game/simWorker/GameWorkerHost.ts`)
- Related PR: [#265](https://github.com/Rengerams/wilderfolk/pull/265)

## Status history
- 2026-11-28 — investigating: paused and booting states suppressed the tick/command stall detector.
- 2026-12-01 — investigating: PR keeps watchdog active and guards departing replies; independent drain deadline added for waits not observed by the frame watchdog. Fresh CI and live verification pending.

## Observed behavior
While loading a new world, the loop holds the simulation until the old host drains. The prior watchdog ran only during unpaused, non-booting simulation. An unresolved pre-upload idle promise also has no independent deadline; the upload acknowledgement timeout starts only after the drain.

## Expected behavior
A healthy drain completes normally. A stalled drain recovers from the entering world, never the departing replica; deferred commands remain session-scoped.

## Reproduction steps
1. Use the live-worker session swap fixture in tests/gameLoop.test.ts.
2. Pause the entering world and arrange a departing tick with no reply, or make whenIdle never settle with no in-flight tick and no animation frames.
3. Replace the session and observe that the import must either complete or recover within the existing drain budget; an old tick/command must not replace the entering world.
4. Release a healthy idle wait before the deadline and verify the import completes without a delayed disposal.

## Evidence
GameLoop.queueWorkerImport awaited GameWorkerHost.whenIdle without a deadline; the frame watchdog observes only outstanding ticks/commands. PR #265 guards tick/command result publication and fallback adoption during booting. This is distinct from the archived September 16 self-wait on workerBooting and October 1 export/replacement-host race.

## Root cause
Unbounded session-drain waiting depended on a conditional animation-frame watchdog, while old-host presentation could be accepted during session replacement.

## Fix / proposed fix
Keep the existing tick/command watchdog active while paused or draining. Bound the pre-upload idle wait independently using the existing export budget, clear the timer on settlement and retain generation/host identity checks. Suppress stale publication and prevent a superseded upload from clearing the current import barrier. Keep the existing upload acknowledgement deadline and recovery pipeline.

## Save/migration impact
None: lifecycle-only changes, no persisted schema changes. The entering world remains the fallback source.

## Verification result
Focused regression cases added in tests/gameLoop.test.ts (paused departing tick, stale replies, refused upload, idle timeout without frames, healthy drain and deadline cleanup). Prior PR head had successful Node.js CI and workertransport; newly added cases and live-save reproduction: NOT RUN in this review.
