# Minors can reserve hotel beds independently

- Bug: a one-year-old can obtain an independent hotel reservation.
- Status: resolved locally; CI pending.
- Severity: medium (simulation consistency).
- Date discovered: 2026-12-23.
- Version/build: 0.6.5.1, main 1e42320.
- Reporter: player asked whether a child can reserve a hotel.
- Owner: hotelStay.ts; humanTick.ts and humanStatus.ts consume the policy.

## Reproduction and root cause

At 23:00 a minor far from home meets the same commute and availability checks as an adult. Neither reservation nor the persisted-bed validity predicate verified age or supervising adults. A staffed but otherwise unrelated hotel could accept the minor.

## Fix

Use one live reservation predicate. An adult natural/adoptive parent or the existing household custodian must already hold a valid bed and physically be inside the same hotel. Minors cannot use an unrelated or unstaffed hotel, consume a normal bed, and return home when no supervised bed is available. Guardian checkout, death, absence and expired beds invalidate dependent reservations; stale saved unaccompanied pointers are cleared before realtime. Sleep requires confirmed entry, valid supervision and the canonical age-specific sleep window.

The existing per-tick index tracks up to the hotel's normal capacity of reservation identities and counts valid members dynamically, without scanning the full colony for each hotel candidate. The selected-hotel roster and selected-settler activity use the same owner. No save schema change.

## Verification

Regression tests cover an unrelated hotel, an adult still en route, parental/adoptive supervision, real movement and sleep recovery, guardian departure/death, old save pointers, and the eight-bed limit. Existing adult lodging and shift/physiology tests continue to apply.

## Status history

- 2026-12-23: implemented and locally verified; CI pending.
