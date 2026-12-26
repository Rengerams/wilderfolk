# Child play search scaling — 26 December 2026

## Measured cause and invariant

At 1,800 player humans, the initial CPU profile attributed 1,462 ms of 2,575 ms
in tickHumans to child leisure, including repeated companion radius queries and
site validation. Instrumenting the existing seeded 1,800 and 3,000 population
harness (36 measured ticks, eight warmups each) counted 3,496 companion searches,
all starting from a blocked origin. They visited 1,657,313 in-radius candidates
and ran 820,287 unsuccessful line-of-sight checks; not one candidate was
accepted. The fixture is a deliberate stress condition, not an established town:
the existing city generator adds humans at age zero and concentrates them in
a central blocked area (1,798/1,800 and 2,998/3,000 children, all blocked).

The shared path owner rejects a direct line starting on blocked ground,
including non-finite/out-of-bounds origins. A single isGroundWalkableAt preflight
uses that same traversal, so impossible companion queries need not run at all.
For play sites, if the first group member is blocked, the original group.some
predicate rejects every candidate *before* any route quote. Returning the same
failed site result early cannot consume or reorder navigation work. Seeded
play-site and group rolls are stateless. The existing reservations, failed phase
cache, clear-origin candidate order/radius, water clearance and reachable site
rules remain unchanged. No new index or simulation state is introduced.

## Verification

Full seeded game ticks retained the original exact delta hashes: 1800
`8c0a020826c6060f`, 3000 `88c5ed426ec2d206`. Average CPU tick cost at 3000 fell
from 295.24 to 195.06 ms; at 1800, it changed from 207.26 to 215.39 ms.
Contended runs are noisy; no whole-tick improvement is claimed for 1800.

In a paired isolated test of the actual child leisure owner on cloned versions
of those city rosters, old and new implementations alternated in one process
for five measured repetitions after warmup. The complete actor-state SHA-256
matched for every run. Mean CPU time for one pass across all children:

| Player humans | Children on blocked ground | Original CPU ms | Optimized CPU ms |
|---:|---:|---:|---:|
| 1800 | 1798 | 1378.06 | 121.23 |
| 3000 | 2998 | 2636.23 | 81.54 |

These measurements isolate the pathological blocked-origin case, not general
child AI performance in a functioning town. A mixed-age synthetic city with
600 children among 1,800 player humans and 70 blocked origins retained exact
actor-state equality; there was no demonstrated timing improvement in three
noisy mixed-city passes (old CPU 73.32 ms, new 84.45 ms). Clear-origin
candidate ordering and real route queries are deliberately unchanged.

Reproduce seeded end-to-end parity with:

```bash
PERF_POPS=1800,3000 PERF_TICKS=36 PERF_WARMUP=8 PERF_PROFILE=1 node --import tsx scripts/perf-at-pop.ts
```

The focused regression exercises the actual child leisure entry with a real
spatial grid: blocked origin performs no grid scan, no playmate or destination
is invented, and a later eligible clear day searches normally. Existing
leisure, adaptive-query and path traversal suites passed (67 tests).
