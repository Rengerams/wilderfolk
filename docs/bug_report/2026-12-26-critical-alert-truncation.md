# Critical alerts truncated before HUD rendering

- Status: resolved locally; integrated CI pending.
- Severity: high (critical safety information can disappear).
- Date discovered: 2026-12-26.
- Version/build: 0.6.5.2, main b87c67f59.
- Area: priority alerts and HUD.
- Owners: priorityAlerts.ts and AlertBar.tsx.

## Observed and expected behavior
The previous collector sorted its result and truncated it to four entries before the HUD could apply its critical-preserving visibility rule. With five concurrent raid warnings and a housing emergency, this necessarily omitted critical alerts. The HUD must receive the complete current set, collapse only noncritical entries, and preserve criticals under every visibility preference.

## Fix and verification
Remove the collector cutoff and its conditional warning suppression; keep visual collapse in the existing strip, and apply the new local visibility preference through the critical-preserving filter. No simulation or save schema changes. `tests/dashboard.explainability.test.ts` exercises six concurrent critical alerts and persistent visibility; `tests/alertStrip.criticalVisibility.test.ts` covers collapsed HUD visibility. Focused tests pass locally.
