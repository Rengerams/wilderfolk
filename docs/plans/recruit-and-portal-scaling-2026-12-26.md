# Recruitment and portal scaling — 26 December 2026

The owner reported a near-crash on recruit. At the actual D330 tick 198979,
2,094 living player settlers and 1,267 buildings, the canonical worker-owned
recruit command ran an evening settlement-wide housing sweep, including commute
optimisation. On identical inputs, without the sampling profiler, the command
changed from 5,164 ms (at least 1,024 sampled synchronous route searches) to
49.5 ms (no sampled route searches), seating the same new settler in home #1653.
The next real game tick reported no invariant violations in either run. The
broader simulation still takes time; this is a command-specific improvement,
not a claim that the browser or the entire game can sustain 10x speed. The
real Chromium GameWorkerHost acknowledged the same command in 753 ms including transfer and replica application. The population rose from 2,094 to 2,095, the recruit had home #1653, the confirmed debit was 30 food and 20 gold, and the replica reported zero invariant errors. The isolated browser fixture used the actual worker, not a mock; it did not render the full App canvas. The
existing assignment pulse handles broader housing and jobs; one newly purchased
adult cannot take priority over a pre-existing homeless queue.

## Portal activation experiment

On the actual Huge preset grid dimensions, 615×461, compare identical long
quotes with the existing portal test seam off and on. Both use the production
navigation ledger, now including all final partial macro slices. Each route
priced identically within numerical tolerance. The measured production node
limit of 24,000 was respected on every tick.

| Fixture | Fine-only work | Forced portal work | Fine ticks / portal ticks | Decision |
| --- | ---: | ---: | ---: | --- |
| Open diagonal | 401 | 23,619 | 2 / 2 | Do not activate |
| Open offset | 123,075 | 127,110 | 7 / 7 | No demonstrated work benefit |
| Wall with far-end gap | 136,510 | 420,046 | 7 / 19 | Do not activate |
| Paved horizontal strip | 172,762 | 456,279 | 9 / 21 | Do not activate |

A single cold profiled save replay also showed considerable timing variance
under parallel test load; no whole-tick parity or general throughput gain is
claimed from that run. Existing large-population gates and exact price tests
remain the acceptance basis. Raising the active map threshold downward would
increase work badly on plausible landscapes; the supported-preset gate remains
unchanged until evidence actually supports activation.
