# Worker watchdog replays its timed-out command

- Status: resolved (repeated timeout loop; initial slow command not identified)
- Date discovered: 2026-12-05
- Severity: high
- Area: simulation worker recovery
- Owner: `GameLoop.frameBody` and `fallbackFromWorker`

The frame watchdog reports an outstanding command and no tick in flight. After the worker restarts, the stalled command blocks all ticks again. The frame watchdog did not mark the failure as a command fault, so recovery queued its first, unconfirmed command again. The transport's explicit command-error path already rolled that command back.

Use the same rollback path from the frame watchdog, preserving the last confirmed state and behind it any commands not yet dispatched. A tick-only timeout still retains the player command queue. The existing transport regression now also exercises an actual frame timeout: the old code retries both commands, and the fix sends and applies only the later command after recovery.
