# Reserved manor beds mask housing pressure

- Bug: vacant reserved Leader's House beds conceal ordinary housing shortages.
- Status: resolved
- Severity: high
- Date discovered: 2026-12-27
- Version/build: 0.6.5.2, merged PR #312 (7d6907b)
- Reporter: annual auto-play simulation audit
- Area: Housing and auto-play
- Owner module: housingDiagnostics.ts; populationGrowth.ts owns effective capacity
- Related PR/commit: #312 (parent)

## Status history
- 2026-12-27 — observed actual early-year newborn housing warnings with all assignable beds occupied.
- 2026-12-29 — reproduced incorrect pressure on the merged parent by running the focused test.

- 2027-01-02 — Reproduced the same nominal-capacity mistake in the long-run stall verdict. A controlled case with one unhoused settler, six occupied ordinary beds, one occupied manor bed and 19 reserved vacancies passed despite no construction.

## Observed behavior
A completed Leader's House with vacant reserved beds makes the pressure report comfortable even when the ordinary House has five or all six occupants. The auto-play housing decision then skips ahead-of-need housing.

## Expected behavior
The pressure ratio uses ordinary beds plus occupied reserved beds, without counting vacant restricted spaces as general capacity. Nominal capacity remains available in the diagnostics.

## Reproduction steps
1. Run the new parameterized regression in virtualPlayerHealthVerdict.test.ts on the original pressure implementation.
2. Place four, five or six residents in a six-bed House and one leader in the manor, with supplied food and materials.
3. The five- and six-resident cases incorrectly report comfortable rather than tight and critical.

## Evidence
The two pressure cases failed on the exact merged parent (the four-resident control passed). Nominal beds exceed seven; usable ordinary vacancies are one and zero respectively.

## Root cause
collectHousingDiagnostics divides occupied beds by nominal capacity despite populationGrowth already providing effective capacity excluding vacant reserved manor beds.

## Fix
Use the canonical getEffectiveBedCapacity as the denominator, retaining nominal statistics and existing food, material and construction gates. Correct unrelated decision fixtures to provide the homes and spare beds they assume.

The follow-up in `scripts/colonyHealth.ts` uses the diagnostic's `openBeds` in `assessColonyStall`. A focused Node 24 replay of the verdict now flags zero assignable vacancies and clears the control with one ordinary bed free. See `tests/longRunStallVerdict.test.ts`.

## Save/migration impact
None. Pure read-only projection; no persisted fields or assignment authority change.

## Verification result
Parent focused regression reproduced failure in two cases. Corrected implementation passed all three pressure cases and 261 targeted tests across eight suites; TypeScript, lint, source and architecture gates passed. Full standard unit and annual verification remain pending.
