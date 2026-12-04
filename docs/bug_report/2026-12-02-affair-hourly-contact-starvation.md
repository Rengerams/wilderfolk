# Affair progression starved by one daily slot

- Status: investigating (code and regression prepared)
- Severity: high (relationship simulation)
- Date: 2026-12-02
- Build: main `ffcde73f`
- Reporter: owner reports no secret relationships, scandals or divorces in a large colony.

## Evidence and root cause
The single waking-hour gate in humanTick gives each married settler only one daily opportunity. Work, commute, sleep, spouse proximity and a 5–10% roll can independently suppress it; the encounter owner picks the nearest candidate rather than maintaining an eligible existing pair. The owner previously accepted a 95-unit tryst radius, not actual close contact. This is a new recurrence of progression starvation, not the historical rumour-before-establishment fault.

## Fix
Move the one authoritative encounter owner to an ID-staggered hourly opportunity with a distinct day/hour roll and mutual awake/off-duty contact. Retain the former per-attempt chances, existing DNA modifier, reciprocal candidate map, establishment threshold and social duties. Prefer an eligible known candidate in actual close range. No second progress writer or scheduler. Existing saves require no migration. Hourly odds are a pacing choice pending live measurement.

## Verification
Added same-day consecutive successful encounters, known-candidate priority, close-contact and between-pulse regression coverage in the existing affair cadence suite. Tests and live large-colony measurement not yet run.

## 2026-12-04 review follow-up
The new close-contact encounter rule exposed a movement mismatch: two pending lovers within 22 units of the same residence could still be more than 22 units apart. Pursuit now shares the canonical pair-distance verdict and approaches the actual nearby counterpart through the existing path owner; established pursuit also waits for real contact. Added real-tick pursuit and strict contact boundary regressions. CI pending; no save changes.
