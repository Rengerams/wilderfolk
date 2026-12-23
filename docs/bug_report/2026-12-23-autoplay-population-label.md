# Auto-play labels adult counts as all settlers

- Bug: industrial action and waiting text incorrectly calls the adult population the settler population; crop bootstrap messages also use the adult count.
- Status: resolved locally; CI pending.
- Severity: low (misleading HUD and decisions).
- Date discovered: 2026-12-23.
- Version/build: 0.6.5.1, main dd7b1993.
- Reporter: player screenshot with 29 producers for 1464 settlers, reporting total population 1996.
- Owner module: virtualPlayer.ts.

## Observed behavior and root cause

Industry's expansion target is deliberately based on adult labor; the message uses that same count but calls it all settlers. Food bootstrap already plans for all living player humans and counts crop sites, yet its explanation reported adults and all food producers. The HUD renders the supplied reason unchanged.

The supplied Y2 D305 save confirms 1,996 living player-owned humans, exactly 1,464 aged 18 or older and 532 minors, and 29 completed Lumber Mills. No population is missing.

## Expected behavior and fix

Industry proposals and waiting reasons explicitly say adults. Food bootstrap reports the actual crop-site count and total living settler count used by the policy. No changes to construction, demand thresholds, staffing, scheduling or save state.

## Reproduction and verification

In tests/virtualPlayerHealthVerdict.test.ts, a 30-person colony with 18 adults generated a food reason saying 18 settlers; another 30-person colony with 24 adults generated an industry reason saying 24 settlers. Updated regression assertions failed on the original code. After the fix, the action and HUD waiting reason report the proper population, and all 147 virtual-player tests pass across four files. Save migration: none.
