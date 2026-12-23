# School seats remain assigned beyond the commute limit

- Bug: pupils retain impossible school assignments despite reachable schools with capacity.
- Status: resolved locally; CI pending.
- Severity: high (education, travel and sleep).
- Date discovered: 2026-12-23.
- Version/build: 0.6.5.1, main 01a6d85.
- Reporter: player asked why children lodge far from home.
- Owner: education.ts, shared commuteReach.ts and navigation ledger.

## Reproduction and root cause

The supplied Y2 D286 save had 195 school-age residents, 155 seats assigned and 40 incumbent schools beyond the two-hour rule even under the most favorable geometric road bound. Twelve of the hotel-lodging minors had impossible school assignments; all twelve had confirmed alternatives on the actual map with sufficient joint capacity.

Existing assignments skipped reach checks except on daily review. The review retained any pending incumbent without first eliminating provably impossible routes. School enrollment also reused the exhausted assignment-pass request allowance, so unresolved route costs could never be consumed until another system opened a new pass. Finally, sequential first-choice assignment could exhaust a pupil's sole reachable school while a flexible incumbent could use a different vacancy.

## Fix

Use the existing conservative lower bound to immediately release impossible incumbent seats and skip impossible candidates. Reopen one bounded pricing pass only when enrollment or review needs route prices; the shared navigation ledger still owns the total node budget. Keep pending but potentially feasible incumbents and the existing daily transfer hysteresis. New enrollment uses only confirmed feasible options. A capacity-aware augmenting path can move an enrolled pupil to a different confirmed legal vacancy only if it admits another pupil, preserving every existing enrollment and never moving an incumbent who is already indoors at their classroom.

## Verification

New regressions reject impossible incumbents before daily review, retry nearby route quotes and transfer a flexible pupil to open the only feasible seat for a waiting pupil. Existing school rosters, daily transfer, navigation and attendance tests pass.

In an isolated replay on the real supplied map, with the original saved assignments and shared navigation ledger, the first pulse releases all 40 provably impossible seats. All 12 hotel-lodging pupils receive a confirmed school within two hours by pulse 59. By pulse 299, 193/195 pupils have seats (previously 155/195); no school exceeds capacity and none of the 40 impossible assignments remains. The other two pupils remain unassigned, not falsely enrolled. This is a school-assignment replay, not an entire day or city simulation.

## Status history

- 2026-12-23: locally reproduced, corrected and verified; CI pending.
