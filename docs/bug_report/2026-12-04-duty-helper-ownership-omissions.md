# Duty and hospital test helper ownership omissions

- Bug: Named duty-window and hospital test helpers are missing from the mandatory function ownership register.
- Status: resolved
- Severity: medium
- Date discovered: 2026-12-04
- Version/build: 0.6.5.2 development, fd28a48
- Reporter: Codex inline review
- Area: engineering ownership and discoverability
- Owner module: workDuty.ts and the respective test modules; OWNERSHIP_OVERVIEW.md is the register
- Related PR/commit: [PR #266 review](https://github.com/Rengerams/wilderfolk/pull/266#discussion_r4798944493)

## Status history
- 2026-12-04 — open: review found seven named helpers absent from the ownership overview.
- 2026-12-04 — resolved in documentation: exact names recorded under existing owners; fresh automated ownership check pending.

## Observed behavior
The public duty functions were registered, but dayWindow, venueWindow, upcomingDayWindow, moonDutyWindow, planForDay, stableRoster and stableThree were not listed by name. Inspection additionally found the local toWindow adapter and named duty/production test fixture helpers needing registration.

## Expected behavior
AGENTS.md section 1 rule 5 requires every new or changed named function, including private and test-local helpers, to have a single discoverable owner.

## Reproduction steps
1. Inspect src/game/workDuty.ts and tests/hospitalShifts.test.ts on fd28a48.
2. Search OWNERSHIP_OVERVIEW.md for the seven names reported in the review.
3. Observe that the public entrypoints are listed but the named helpers are absent.

## Evidence
The inline review above and exact-name comparison of the source declarations against the register. The prior CI passed despite the omissions.

## Root cause
Ownership documentation covered public entrypoints but did not enumerate all associated named helper responsibilities.

## Fix / proposed fix
Extend the existing workDuty owner entry with its private conversion helpers and the local prison adapter; register hospital and duty fixture helpers under their actual test modules, and enumerate named production comparison helpers in the existing fixture entry. Record the duty adapters in the existing work-schedule decision entry. No runtime logic or allowed writes change.

## Save/migration impact
None; documentation and registry descriptions only.

## Verification result
PASS: exact-name check of the eight duty/hospital helpers after constructing the documentation patch. Fresh CI ownership gate not yet run on the follow-up. Prior code head fd28a48 passed all nine workflows, but that is not proof of this documentation correction.
