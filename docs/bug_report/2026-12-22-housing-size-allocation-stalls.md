# Settled housing leaves villas underused

Date: 2026-12-22
Status: fixed locally; CI pending.

## Evidence

A year-two save supplied by the player contained 1,633 housed settlers and 1,529 spare beds. The housing-unit index counted 96 small family units in villas, 137 standalone singles in villas and nine houses occupied exclusively by singles. Repeated full assignment passes on the original code did not improve this distribution.

## Cause

Singles preferred an empty home over sharing an existing singles home; settled units were seldom reconsidered unless an entire smaller singles home was full and exchangeable. The signature cache also skipped unchanged villages.

## Fix

Use the smallest suitable capacity within the family privacy/kin preference tiers; pack singles into larger or already denser singles-only homes. Keep intact-household moves, existing custody and capacity guards, and commute/school constraints. Optional size moves leave bonded apprentices in place and never worsen a member’s commute, avoiding repeated size/commute cycles. Reject distant candidates by the existing geometric lower bound and retry all viable ranked destinations within the route-search budget. A bounded full-sweep pass reuses the residence writer; the final daily sweep repeats while packing makes progress. No save migration.

## Verification

On a copy of the supplied save, replaying ten full daily assignment sweeps reduced small family units in villas from 96 to 45, increased standalone singles in villas from 137 to 267, and reduced singles-only houses from nine to seven. All 1,633 settlers remained housed, with zero reported housing invariants violated; two further pulses made no moves. The more conservative commute-safe result supersedes the earlier unconstrained replay. This is a fixed-world assignment replay, not an elapsed full-game simulation. Regression tests cover allocation, household integrity, stability and scheduled continuation.
