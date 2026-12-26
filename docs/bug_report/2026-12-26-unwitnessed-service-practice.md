# Unwitnessed medical and civic practice

- Bug: A claimed explicit doctor or stale hall occupant can gain professional skill without performing the service.
- Status: resolved locally
- Severity: medium
- Date discovered: 2026-12-26
- Version/build: 0.6.5.2, inspected integration base 7f3b584
- Reporter: roadmap career-extension review
- Area: witnessed service practice
- Owner modules: hospitalCare.ts and townHall.ts

## Status history

- 2026-12-26 — resolved locally: specialization and service skill now consume the same verified role, workplace and presence evidence.

## Observed behavior and reproduction

Call the existing hospital treatment owner with an absent roster doctor's ID and
`doctorPresent: true`. The old owner paid the named doctor's skill even though
the physical scan could not see them. Similarly, a stale hall occupant at the
correct coordinates but no longer assigned as an official was paid skill during
a successful petition. The former behavior is directly exposed by the absent
doctor fixture in `tests/careers.serviceSpecialization.test.ts`; the latter by
the stale-assignment civic fixture.

## Expected behavior and fix

An actual service still uses its existing eligibility, cadence and effect;
specialization and skill practice additionally require a living adult player
settler in the matching profession and assigned workplace, physically present,
not imprisoned or deployed elsewhere. Medical care uses the explicit treating
doctor when provided; the existing shared ward/petition service uses the
verified present crew. Skill remains owned by gainSkill and no extra career day
is created. A false presence claim or stale roster cannot activate the earned
specialist benefit or gain skill.

## Save compatibility

None for medical/civic receipts. No new career-history field or migration.
The independent classroom specialization records only its actual teaching
subset of attendance, persisted as an optional numeric field; legacy saves
do not assume any specialist instruction.

## Verification

Focused service tests exercise the actual ward round, petition owner and
gameTick classroom entry, including save and worker delta. Broad affected
hospital, civic, school and production tests are run in the implementation
branch; remote CI remains pending.
