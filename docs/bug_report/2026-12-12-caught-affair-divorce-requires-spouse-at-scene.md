# Caught affairs stopped ending marriages when the spouse was not at the scene

- Bug: A caught affair only became a divorce when the cheated spouse already stood within the 55-unit walk-in radius, and rumour exposure only started a feud. In a large village the spouse was almost never there, so new affairs stopped producing cheating divorces.
- Status: resolved
- Severity: high
- Date discovered: 2026-12-12
- Version/build: 0.6.5.1
- Reporter: player save report (`wilderfolk-New-Frontier-Y2-D164.json`) and source trace
- Area: affairs, scandals and divorce
- Owner module: `src/game/simulation/humanRelationships.ts`
- Related PR/commit: none yet

## Status history
- 2026-12-12 — resolved: caught discovery no longer requires the spouse at the scene; caught offenders divorce every reciprocal marriage.

## Observed behavior

The supplied Year-2 Day-164 save had 217 marriages, 186 scandals, 87 caught events and 146 divorces, but
the newest cheating divorce was day 65. Two later affairs (day 133 and day 164) produced whispers or
were still active, with no divorce.

The active day-164 affair was `Alva#2915` with `Celsa#8364`; they stood 3 pixels apart while Alva's
spouse `Song#6047` stood 69 pixels away — just outside the 55-pixel `AFFAIR_WALK_IN_RADIUS`.

`tryExposeCaughtAffair` returned before its discovery roll unless a spouse was within that radius, and
`tryDivorceOnCaughtCheater` repeated the same proximity test. Rumor exposure deliberately stayed
feud-only. In practice a large village could keep affairs secret from the spouse forever.

## Expected behavior

A caught affair is public discovery: the probability roll decides whether the pair is caught, and a
caught married offender's marriage ends. The cheated spouse does not have to be physically present at
the exact tryst. Rumor exposure keeps its lighter, feud-only consequence.

## Reproduction steps
1. Load the supplied save.
2. Inspect the active Alva/Celsa affair: pair distance 3, spouse distance 69.
3. Tick several days while the pair is together: no caught event and no divorce because the spouse is
   outside the walk-in radius.

## Evidence

- `tryExposeCaughtAffair` — early `if (!spousePresent) return;`.
- `tryDivorceOnCaughtCheater` — `!isSpouseNearby(offender, …, AFFAIR_WALK_IN_RADIUS)` filtered every
  marriage out.
- Save event log: newest cheating divorce at day 65; later affairs at days 133 and 164.
- Three-day replay of the save after the fix: 6 scandal events and 3 divorces, including
  `Song Mclaurin divorced Alva Mclaurin after catching them with Celsa Pryor` on the first tick.

## Root cause

The code treated "the spouse is physically at the scene" as the definition of discovery, then repeated
that condition at the divorce step. This made the discovery roll unreachable for most affairs.

## Fix

`tryExposeCaughtAffair` now performs the discovery roll whenever an established, intimate pair is
together; the existing chance (higher when the spouse is walking in at home) decides whether they are
caught. `tryDivorceOnCaughtCheater` evaluates every reciprocal marriage of the caught offenders without
a proximity filter. Rumor exposure is unchanged.

## Save/migration impact

None. The fix changes future discovery outcomes only.

## Verification result

- PASS: `tests/affairExposure.rumour.test.ts` (new case: caught affair with the spouse far away still
  divorces; 7 tests total).
- PASS: `tests/affair.cadence.test.ts`, `tests/affairTrystSite.walkIn.test.ts`.
- PASS: supplied-save three-day replay: 3 divorces, 6 scandals, including the active day-164 affair.
- PASS: `npm run test:types`, standard gate.
