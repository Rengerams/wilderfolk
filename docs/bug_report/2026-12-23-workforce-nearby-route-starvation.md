# Nearby job applicants wait behind distant route requests

- Bug: automatic hiring can exhaust its bounded route allowance on distant applicants before reaching a nearby available worker.
- Status: resolved locally; CI pending.
- Severity: high.
- Date discovered: 2026-12-23.
- Version/build: 0.6.5.1, main 7f913ce.
- Reporter: player screenshot and Y2 D286 save showing six empty completed barracks despite 335 eligible idle adults.
- Owner: workforce.ts, pickIdleWorkerForBuilding; the route owner remains commuteReach.ts.

## Reproduction and root cause

Put 300 potential applicants with unresolved routes before one nearby reachable adult in the entity list. With the previous scan order, the shared search allowance is exhausted and the nearby adult never receives a route check. The new focused regression fails on the previous implementation. In the supplied save, several barracks have pending route quotes; site 1597 has 81 independently priced legal idle commutes. An isolated staffing/ledger replay from identical save records shows sites 1596 and 1597 staffed by pulse 15 with the change, versus still empty at that point before it. Other vacancies can legitimately remain after staffing.

## Fix

Use a cheap geometric lower bound to order the existing canonical candidate scan. Once a worker is confirmed, skip candidates whose best possible quarter-hour band is strictly worse. Preserve original encounter order for exact ties and the existing actual route, skill, career, and capacity gates. No extra search budget or fictitious successful route. No save schema change.

## Verification

The focused starvation regression fails before and passes after. Existing deferred-route retry, workforce transition, persistent commute, policy, cooldown and commute estimate tests pass. The isolated save replay is not a full live-world timing guarantee.

## Status history

- 2026-12-23: reproduced and fixed locally; CI pending.
