# Render overflow scaling — 26 December 2026

## Scope and evidence

Roadmap 0.6.5.2 §17 requires population-scale profiling. The seeded city harness
(`PERF_POPS=1800,3000 PERF_TICKS=36 PERF_WARMUP=8 PERF_PROFILE=1`) found
realtime humans to be the dominant simulation-tick cost. At 1,800 player humans
the average tick was 200.19 ms (182.68 ms in tickHumans); at 3,000 it was 315.31
ms (292.55 ms in tickHumans). Contention affects these absolute measurements.
This change addresses a separate, measurable render-transfer hot path; it does
not claim to solve human AI scaling or navigation fairness.

The worker's authoritative living roster exceeds the 3,000 render slots even at
1,800 player humans. The previous packer (base b87c67f) allocated the packed
array and used reusable index/score arrays for top-k partition followed by a
comparison sort. All existing scores are integer multiples of 100; dividing by
100 preserves any equal-score groups. The packer now computes capped counting
ranges in descending rank and seats members in their original roster order.
Selection cost is O(n + 121), with no comparison sort.

## Paired measurement

Same seeded city fixtures, same immutable alive roster, same process, same
reused buffer, three alternating focuses (no focus, rectangle 0–800 in each
axis, rectangle 400–1600 in each axis); 200 warmups and 1,600 measured packs for
each implementation. The temporary baseline implementation was read directly
from the base commit and verified against the replacement byte-for-byte before
measurement. CPU time is user plus system divided by the number of packs.

| Player humans | Alive roster | Old CPU ms/pack | New CPU ms/pack | Reduction | Old/new wall ms/pack |
|---:|---:|---:|---:|---:|---:|
| 1,800 | 3,136 | 3.761 | 2.125 | 43.5% | 4.224 / 2.439 |
| 3,000 | 4,336 | 2.637 | 1.767 | 33.0% | 2.630 / 1.626 |

Wall timings vary with other processes. These are isolated pack costs, not
estimated whole-game frame-rate gains. Three-focus byte hashes matched the
baseline inside each fixture:
`2da7f4eaee9e8605834e9a8b7c3334b6c7220b3b23a4c18f7148a0327c2d141b`
and `443eaf4f07d1711bc3f24eb9ff62d9bdfc4de4e74eb4977325044de4a67e125d`.
The permanent opt-in benchmark reuses the established profile fixture:

```bash
PERF_RENDER=1 PERF_POPS=1800,3000 PERF_TICKS=1600 PERF_WARMUP=200 node --import tsx scripts/perf-at-pop.ts
```

## Contracts and follow-up

No save, gameplay, worker protocol, overflow roster priority, stable tie,
selected entity or hunt-target slot changes. Non-overflow retains source roster
order. Shared scratch arrays are local to the packer and never escape into
simulation state. Regression covers overlapping focus and base-score tiers,
ties cut off by capacity, repeated buffer reuse and target references both
inside and outside the packed roster. Broader AI, daily spikes, actual browser
frame cadence and high-population mobile performance still require independent
measurement.
