# Same-count stationary entity replacement leaves stale type references

- Bug: Replacing a stationary entity with a fresh object while preserving total live population can leave the cached type bucket holding the previous object.
- Status: investigating
- Severity: medium
- Date discovered: 2026-12-04
- Version/build: 0.6.5.2 development, 0694abc6151fef8a3749a1007f16eee7f16be298
- Reporter: PR #267 stationary-grid audit
- Area: simulation stationary membership
- Owner module: entityTypeCache.ts (cached buckets), gameTick.ts (authoritative tick roster), spatialGrid.ts (membership)
- Related PR: [#267](https://github.com/Rengerams/wilderfolk/pull/267)

## Evidence
The cached type buckets were validated against only the total live count. An equal-count stationary replacement can therefore feed an older object to the existing reconciliation, despite a current object in the authoritative list. Full runtime replacement already invalidates caches; this is the same-world equal-count case.

## Expected behavior
The stationary bucket and spatial membership used by the current tick must agree with the live roster, including equal-count replacements and changed cells.

## Fix
Validate the stationary roster references and counts in the existing gameTick live-entity traversal. Refresh the existing type and ID lookup caches on mismatch. The same pass uses the spatial owner's current-reference/cell proof and count to skip otherwise redundant stationary reconciliation. A failed proof, missing grid, different layout, or direct realtime invocation without proof retains the existing sync. No new scheduler or persistent state.

## Regression
tests/dailySpawn.gridSync.test.ts exercises real gameTick reuse, equal-count tree replacement and a moved tree; tests/spatialGrid.lifecycle.test.ts verifies exact member identity and invalid/moved coordinates. New CI pending.

## Status history
- 2026-12-04 — investigating: static trace confirmed; focused correction and integration coverage added, not yet verified.
