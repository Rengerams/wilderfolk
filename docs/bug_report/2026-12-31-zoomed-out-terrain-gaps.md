# Zoomed-out terrain shows black gaps

- Bug: Zoomed-out maps show dark gaps while terrain is progressively baked, and panning back rebuilds recently viewed ground.
- Status: resolved
- Severity: high
- Date discovered: 2026-12-31
- Version/build: 0.6.5.2, main 971c9153
- Reporter: player screenshot and Huge-map save
- Area: terrain renderer
- Owner module: `src/game/renderer/terrain.ts`
- Related PR/commit: PR #319

## Status history
- 2026-12-31 — reproduced in a focused renderer test and fixed locally.

## Observed behavior
At 25% zoom the player sees large black rectangular regions as they pan across a Huge map. Trees can appear over the empty ground; the ground appears later but disappears again after panning away and back.

## Expected behavior
A coarse ground preview should appear promptly at all zoom levels and recently viewed chunks should not immediately need rebaking.

## Reproduction steps
1. Start the player's Huge continental world (seed 467885) and zoom to 25%.
2. Pan across the map and return to a recently viewed area.
3. Observe empty dark ground regions while chunks bake.
4. Run `npx vitest run tests/groundChunk.bands.test.ts -t 'shows coarse terrain'` on the parent revision: only two chunks are drawn in the first frame.

## Evidence and root cause
`targetGroundStep` reaches 4 at 25% zoom, and the old preview step was also capped at 4. No coarse stand-in was allocated at that zoom; a chunk was drawn only after its complete bake. Chunks outside the viewport margin were immediately disposed.

## Fix
Permit a coarser preview at low zoom and retain up to 48 recently viewed offscreen chunks, while retaining the existing per-frame bake budget and disposal on map change.

## Save/migration impact
None. Rendering caches are transient.

## Verification result
The new focused first-frame regression failed before the fix. Ground chunk coverage, panning reuse, budget and rebake tests pass locally. Browser verification with the player's actual save is pending.
