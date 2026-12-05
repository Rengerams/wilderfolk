# Minimap profiler counts skipped frames

- Bug: `render.minimap` counted every main frame even though only one in five could draw the minimap.
- Status: resolved in the renderer; no conclusion about black patches on the main map.
- Severity: low
- Date discovered: 2026-12-05
- Version/build: 0.6.5.2 development, baseline `88e34ece1`
- Reporter: player profiler export
- Area: minimap canvas and CPU profiler
- Owner modules: `src/components/MiniMap.tsx`, `src/game/renderer/miniMapFrame.ts`

## Reproduction and expected behavior

Run the profiler while the minimap is visible. The old row reports about one call per frame, even when four of five callbacks exit before touching the canvas. Its total elapsed time is real, but its call count and time per call include skipped checks. An unchanged paused scene also rebuilt terrain unnecessarily. Count actual paints only.

## Fix and verification

Keep the existing main-loop cadence, but skip unchanged paints; accept camera, size, DPR, map, tick, animation and same-tick scene changes. Reuse the terrain raster until its map, revision or DPR changes. No simulation or save fields change. `tests/renderer.frameOwnership.test.ts` covers the decision and command invalidation; `tests/minimap.viewportSizing.test.ts` covers visible viewport geometry.
