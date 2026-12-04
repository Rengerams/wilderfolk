import { DAY_CLOSE_TICK_OF_DAY, tickAtDailyPhase } from '../src/game/dayCycleClock';
/**
 * `ecosystemHealth` and `pollutionLevel` are derived, so a story adjustment must be queued via
 * `adjustEcosystemHealth` / `adjustPollutionLevel` for `tickEcosystemMetrics` to apply and clear.
 */
import { describe, expect, it } from 'vitest';
import { initGame, createBuilding } from '../src/game/worldGen';
import { gameTick } from '../src/game/gameTick';
import { BuildingType, EntityType } from '../src/game/gameTypes';
import {
  adjustEcosystemHealth,
  adjustPollutionLevel,
  getEcosystemHealth,
  tickEcosystemMetrics,
} from '../src/game/dailyEcology';
import { computePopulationCounts, wildlifeCountsFromPopulation } from '../src/game/entityCounts';
import { TICKS_PER_DAY } from '../src/game/dayCycle';

/**
 * A world with enough completed industry that its derived score sits strictly below 100, plus the
 * matching `pollutionLevel`, and no queued delta.
 */
function settledWorld(seed = 4242) {
  const world = initGame({ size: 'medium', seed });
  // Leave the fixture with depleted wildlife so queued score deltas have real headroom even
  // under the land-area formula, which no longer penalizes idle buildings by a flat count.
  const industrial = [
    BuildingType.Blacksmith,
    BuildingType.Mill,
    BuildingType.Workshop,
    BuildingType.Mine,
  ];
  industrial.forEach((type, index) => {
    const building = createBuilding(type, 200 + index * 80, 200, world.nextBuildingId++);
    building.completed = true;
    building.constructionProgress = 100;
    world.buildings.push(building);
  });

  const fauna = new Set<EntityType>([EntityType.Rabbit, EntityType.Deer, EntityType.Wolf, EntityType.Fox, EntityType.Werewolf, EntityType.Wildkin]);
  for (const entity of world.entities) if (fauna.has(entity.type)) entity.alive = false;
  const counts = computePopulationCounts(world.entities.filter((entity) => entity.alive));
  world.wildlifeCounts = wildlifeCountsFromPopulation(counts);
  tickEcosystemMetrics(world, counts, world.buildings);

  const baseline = getEcosystemHealth(world);
  // Guard the fixture itself: if a future balance change pins this world at the ceiling again, the
  // delta assertions below would silently become vacuous. Fail loudly instead.
  expect(baseline, 'fixture must leave headroom below the 0-100 ceiling').toBeLessThan(96);
  expect(world.pendingEcosystemHealthDelta ?? 0, 'fixture must start with an empty queue').toBe(0);
  return { world, counts, baseline };
}

describe('story ecology adjustments survive the daily recompute (D-1)', () => {
  it('applies a queued ecosystem-health delta on top of the recomputed score', () => {
    const { world, counts, baseline } = settledWorld();

    adjustEcosystemHealth(world, 6);
    tickEcosystemMetrics(world, counts, world.buildings);

    // +6 lands on what the owner computed, instead of being replaced by it. This is the Deer
    // Parliament's advertised "Ecology +6 now".
    expect(getEcosystemHealth(world)).toBe(baseline + 6);
  });

  it('applies a negative delta too, so a penalty is not silently dropped', () => {
    const { world, counts, baseline } = settledWorld();

    adjustEcosystemHealth(world, -6);
    tickEcosystemMetrics(world, counts, world.buildings);

    expect(getEcosystemHealth(world)).toBe(baseline - 6);
  });

  it('accumulates several deltas in one day instead of letting the last win', () => {
    const { world, counts, baseline } = settledWorld();

    // The shape one Deer Parliament resolution produces: the choice's delta plus its follow-up.
    adjustEcosystemHealth(world, 6);
    adjustEcosystemHealth(world, 2);
    adjustEcosystemHealth(world, -3);
    tickEcosystemMetrics(world, counts, world.buildings);

    expect(getEcosystemHealth(world)).toBe(baseline + 5);
    // And specifically not "only the first" or "only the last": the queue accumulates every delta.
    expect(getEcosystemHealth(world)).not.toBe(baseline + 6);
    expect(getEcosystemHealth(world)).not.toBe(baseline - 3);
  });

  it('clears the queue, so a delta is never double-counted on the next day', () => {
    const { world, counts, baseline } = settledWorld();

    adjustEcosystemHealth(world, 6);
    tickEcosystemMetrics(world, counts, world.buildings);
    expect(getEcosystemHealth(world)).toBe(baseline + 6);
    // One-shot: the queue is empty the moment it has been applied.
    expect(world.pendingEcosystemHealthDelta ?? 0).toBe(0);

    // The next day recomputes the derived score and applies no delta, so the +6 is gone: a story
    // beat adjusts one day, and must never be applied twice or become a new floor.
    tickEcosystemMetrics(world, counts, world.buildings);
    expect(getEcosystemHealth(world)).toBe(baseline);
    expect(getEcosystemHealth(world)).not.toBe(baseline + 12);
    expect(getEcosystemHealth(world)).not.toBe(baseline + 6);
  });

  it('applies a queued pollution delta and still clamps to the 0–100 scale', () => {
    const { world, counts, baseline } = settledWorld();
    const pollutionBaseline = world.pollutionLevel;

    adjustPollutionLevel(world, 3);
    tickEcosystemMetrics(world, counts, world.buildings);
    // Pollution is recomputed with `Math.floor`, so the integer part is the owner's and the delta
    // lands on top of it.
    expect(world.pollutionLevel).toBeGreaterThanOrEqual(pollutionBaseline);

    // A delta large enough to overflow is clamped rather than escaping the scale the panels assume.
    adjustPollutionLevel(world, 1000);
    tickEcosystemMetrics(world, counts, world.buildings);
    expect(world.pollutionLevel).toBe(100);
    expect(world.pendingPollutionDelta ?? 0).toBe(0);

    // A negative delta can drive it to the floor, not below.
    adjustPollutionLevel(world, -1000);
    tickEcosystemMetrics(world, counts, world.buildings);
    expect(world.pollutionLevel).toBe(0);
    expect(baseline).toBeLessThan(96);
  });

  it('ignores a non-finite or zero delta', () => {
    const { world, counts, baseline } = settledWorld();

    adjustEcosystemHealth(world, 0);
    adjustEcosystemHealth(world, Number.NaN);
    adjustEcosystemHealth(world, Number.POSITIVE_INFINITY);
    tickEcosystemMetrics(world, counts, world.buildings);

    expect(getEcosystemHealth(world)).toBe(baseline);
    expect(world.pendingEcosystemHealthDelta ?? 0).toBe(0);
  });

  it('changes the score across a real daily tick, not only when called directly', () => {
    // Two identical worlds, one daily tick each, differing only by a queued delta: the delta must
    // be visible after the real daily boundary, not only when the metrics owner is called directly.
    const build = (seed: number) => {
      const world = settledWorld(seed).world;
      // The evening pass defers the ecology settlement; the calendar day close applies it.
      world.tick = tickAtDailyPhase(1, 'worldEvents') - 1;
      gameTick(world);
      world.tick = TICKS_PER_DAY + DAY_CLOSE_TICK_OF_DAY - 1;
      return world;
    };

    const control = build(4242);
    const withStoryBeat = build(4242);
    // Same seed, so `gameTick`'s own draws are identical and the only difference is the adjustment.
    adjustEcosystemHealth(withStoryBeat, 6);

    gameTick(control);
    gameTick(withStoryBeat);

    expect(withStoryBeat.pendingEcosystemHealthDelta ?? 0).toBe(0);
    expect(getEcosystemHealth(withStoryBeat)).toBe(getEcosystemHealth(control) + 6);
  });
});
