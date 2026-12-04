# Affair discovery and spouse routing

- Status: investigating (code and regression prepared)
- Severity: high (scandal/divorce outcome)
- Date: 2026-12-02
- Build: main `ffcde73f`
- Reporter: owner reports missing scandals and divorces.

## Evidence and root cause
Both realtime discovery call sites were behind canPursueSecretAffair and the spouse-occupied-home veto: a spouse close enough to block pursuit also blocked observing an already-established pair. Gossip could miss its single scheduled hour; when its stable lower-ID lead was the single lover, exposeAffair only looked for that lead's spouse. Caught exposure did not increment the same diagnostic as rumour exposure. This recurs on a different call path from the archived 2026-09-16 caught-in-act issue.

## Fix
Observe established, awake, off-duty close contact before pursuit is vetoed. Keep the existing witnessed divorce and arrest owners; validate reciprocal marriages and count exposure in exposeAffair. Retry the same day-keyed gossip chance at free hourly opportunities, not a new random chance per hour. Rumours produce feuds for each actual cheated spouse but do not cause forced divorce or jail. Remove duplicated caught call sites and split pending from established pursuit, sharing visual feedback. Preserve amicable divorce's existing once-daily rate. No save schema change.

## Verification
Existing affair cadence suite now drives a real tick with a spouse within the blocking radius; rumour suite exercises a lower-ID single gossip lead. CI and live large-colony measurements pending.

## 2026-12-04 review follow-up
The awake eligibility gate also rejected established sleeping lovers. The existing pre-movement overnight observation now captures actual shared-residence contact independently of sleep/pursuit eligibility; the same realtime discovery transition observes it even while sleeping. Added nearby and distant spouse real-tick cases; CI pending. No new scheduler or save fields.
