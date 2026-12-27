# Children pursue distant and indoor caregivers as outdoor targets

- Bug: A child can select a caregiver across the whole map during voluntary leisure, or follow an indoor caregiver's world position rather than entering their shared home.
- Status: resolved locally; integration pending.
- Severity: high
- Date discovered: 2026-12-27
- Owner module: `src/game/humanLeisureBehavior.ts`

## Observed behavior

An owner D339 screenshot showed a one-year-old following a caregiver while stationary outside a northwest mansion. The earlier D338 save replay reproduced the same behavior through and beyond the screenshot's tick 201440: the child stopped around (17,66) between 09:00 and 11:00, with the selected mother still near (2071,1430) after hotel checkout, approximately 2,465 world units distant. At 15:00 the child remained near the mansion with that remote target. A second child followed a caregiver physically inside the neighboring shared mansion and repeatedly stopped short of the building. In the 192-tick replay some local children and adults moved, and no tracked settler remained both outside and completely motionless for all 192 ticks. The stationary periods were real, but not a permanent overall movement freeze. No pair of the thirteen completed nearby solid building bounding boxes in the northwestern neighborhood overlaps, and the three mansions have 13, 4 and 10 legal building frontages, respectively. The static route to the distant caregiver is a long detour, not a proven disconnection; the duplicate-building concern is separate from this reproduced selection defect. The owner's save is not included in the repository.

## Root cause and fix

The shared caregiver eligibility predicate checked work, sleep and custody but never distance, and a caregiver's indoor world position was passed to outdoor steering. Limit leisure following to two existing local friendship radii (192 world units), including cancellation of an existing offscreen follow target when the caregiver leaves that radius. A child's nearby eligible indoor caregiver can be joined only at the child's own valid residence; use the existing building commute and actual entry instead of targeting the indoor sprite. Other indoor/remote caregivers are not voluntary follow targets, so the existing safe play fallback remains available. No change to custody, mandatory sleep, school, worker transport, or persisted schema.

## Verification

The new remote-caregiver regression uses the same relevant IDs and far/near geometry: baseline chose the distant mother (10828) rather than the nearby father (10690). The real entrance regression on a walkability grid failed to enter the shared mansion. Both pass after the change, including offscreen follow cancellation. All 67 child leisure, inspector and hotel tests passed. A second live owner-save continuation ran 150 ticks to 201453 (11:45). The same child selected the nearby father instead of the remote mother, advanced from (17,66) at 08:00 to (75,45) and moving at 11:15, and stood near the local caregiver at (82,45) by the final sample. Baseline at 11:15 was still (17,66), stationary with the distant caregiver selected. Another child was indoors in the shared mansion during this interval; the second following child also moved. This confirms the reported target/behavior correction but does not assert every local movement is continuous or all unrelated navigation issues have been resolved.
