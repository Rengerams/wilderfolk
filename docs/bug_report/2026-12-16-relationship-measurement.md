# Relationship measurement missed seeded residents and full days

Medium severity · resolved · 2026-12-16 · 0.6.5.1 · simulation investigation

Run scripts/measure-relationship-feel.ts and trace candidate reconciliation after first contact. The script appended people without indexing them, so the lookup treated their partners as missing. It also ran only 72 ticks per reported day.

The script now registers residents through indexLivingEntity and uses TICKS_PER_DAY. Seed 42 includes compatible singles and records weddings. No save changes.

## Status history

2026-12-16 — Verified 60 days with five weddings and six established affairs. The same corrected scenario on the original gameplay code produced five weddings and five affairs.
