# Redundant weather cadence

- Bug: weather rolls use a separate frequently polled timer and static tints are recreated every render frame.
- Status: resolved
- Severity: low
- Date discovered: 2026-12-02
- Version/build: main `e5637421`
- Reporter: owner performance profiler observation
- Area: simulation weather and weather presentation
- Owner module: worldEvents.ts (weather selection); renderer/weather.ts (presentation)

## Status history
- 2026-12-12 — resolved: verified in the merged tree; the current standard and full gates pass.
- 2026-12-02 — investigating: static source trace confirmed redundant checks and tint preparation; changes and regression tests prepared, CI and profiling pending.

## Observed behavior
The owner reported a render.weather profiler row containing 405 ms total; the copied columns were merged, so per-call timings are not established. The systems layer calls updateWeather every four simulation ticks, or 72 times per day, although it only rolls every 200 calls. Weather tint allocation and colour parsing occur every frame; particles update every frame.

## Expected behavior
Select weather once at midnight through the existing daily layer. Cache static tints and limit particle simulation to 30 Hz, keeping drawing on the normal render pass.

## Reproduction steps
1. Inspect gameTick, tickLayerSystems, worldEvents and renderer/weather in the inspected build.
2. Run a colony with weather visuals and the performance profiler enabled.
3. Compare weather rendering and update invocation counts; the old renderer updates once per frame.

## Evidence and root cause
updateWeather increments a separate modulo counter from tickLayerSystems. drawWeather calls effect.tint, applyTint and effect.update on each frame even when weather and hour remain unchanged. Actual canvas paint costs have not been isolated.

## Fix
Move the existing updateWeather owner to the midnight daily pass after completed-day weather effects and grass settlement; retain a 36% daily reroll chance and existing conditional seasonal probabilities. Cache prepared weather/daylight tints and use the shared render delta for particle cadence. Move snow accumulation into its existing update method rather than mutating during draw.

## Save/migration impact
Existing weather is retained; the legacy weatherTimer remains in save and worker formats but no longer controls scheduling. The next selection is at midnight. Seeded outcomes may differ from earlier builds due to intentional cadence changes.

## Verification result
The first CI run passed 3,499 of 3,500 tests. The new cadence assertion incorrectly assumed `initGame` starts at tick zero; it starts at 08:00. Corrected the test to count actual absolute midnight crossings from the initial tick, retaining per-tick assertions, exactly two calls and the legacy timer check. Production scheduling is unchanged. CI must rerun on the corrected commit.

Static trace confirmed the old calls. Cadence and renderer regression tests added in tests/weatherConsequences.test.ts. CI, gameplay visual review and before/after profile: NOT RUN.
