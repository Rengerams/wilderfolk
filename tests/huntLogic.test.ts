import { HUNTING_SPOT_PREY_OPTIONS, isValidHuntingSpotPrey } from '../src/game/huntingSpotPrey';
/**
 * Hunting rules — free-roam food yields and prey validity after ecology / day-length work.
 */
import { describe, expect, it } from 'vitest';
import { EntityType } from '../src/game/gameTypes';
import type { Entity, WorldState } from '../src/game/gameTypes';

// Both rules are exported owners — import them rather than re-deriving the tables here.
import { freeHuntFoodGain } from '../src/game/simulation/humanNeeds';
import { isValidHuntPrey } from '../src/game/simulation/simulationEntities';
import { getValleyHuntYieldMultiplier } from '../src/game/ecologyStage';
import { ValleyEcology } from '../src/game/gameConstants';

describe('free-roam hunt food', () => {
  const baseState = {
    valleyStage: 'stable' as const,
    researchNodes: [],
  } as unknown as WorldState;

  it('deer yields more meat than rabbit', () => {
    expect(freeHuntFoodGain(EntityType.Deer, baseState)).toBeGreaterThan(
      freeHuntFoodGain(EntityType.Rabbit, baseState),
    );
  });

  it('prices every tabled prey type above the fallback for untabled ones', () => {
    // A Werewolf has no table entry, so it is the fallback; asserting the ordering rather than the
    // numbers keeps this test from restating the tuning table.
    const fallback = freeHuntFoodGain(EntityType.Werewolf, baseState);
    expect(freeHuntFoodGain(EntityType.Wolf, baseState)).toBeGreaterThan(fallback);
    expect(freeHuntFoodGain(EntityType.Fox, baseState)).toBeGreaterThan(fallback);
  });

  it('cuts hunt yield by stage while the ladder runs, and reads stable while it is parked', () => {
    const damaged = { ...baseState, valleyStage: 'damaged' } as WorldState;
    const switchState = ValleyEcology as unknown as { ENABLED: boolean };
    const wasEnabled = switchState.ENABLED;
    try {
      switchState.ENABLED = true;
      expect(getValleyHuntYieldMultiplier(damaged)).toBeLessThan(1);
      expect(freeHuntFoodGain(EntityType.Deer, damaged)).toBeLessThan(
        freeHuntFoodGain(EntityType.Deer, baseState),
      );

      switchState.ENABLED = false;
      expect(getValleyHuntYieldMultiplier(damaged)).toBe(1);
      expect(freeHuntFoodGain(EntityType.Deer, damaged)).toBe(freeHuntFoodGain(EntityType.Deer, baseState));
    } finally {
      switchState.ENABLED = wasEnabled;
    }
  });
});

describe('hunt prey validity', () => {
  it('rejects tamed animals', () => {
    const deer = {
      id: 2,
      alive: true,
      type: EntityType.Deer,
      tamedBy: 1,
    } as Entity;
    expect(isValidHuntPrey(deer, EntityType.Deer, 9)).toBe(false);
  });

  it('accepts wild deer', () => {
    const deer = {
      id: 2,
      alive: true,
      type: EntityType.Deer,
    } as Entity;
    expect(isValidHuntPrey(deer, EntityType.Deer, 9)).toBe(true);
  });

  it('rejects self and dead', () => {
    const deer = { id: 2, alive: false, type: EntityType.Deer } as Entity;
    expect(isValidHuntPrey(deer, EntityType.Deer, 2)).toBe(false);
    deer.alive = true;
    expect(isValidHuntPrey(deer, EntityType.Deer, 2)).toBe(false);
  });
});

describe('moon howler rite cooldown ticks', () => {
  it('exorcism interval is clock hours × ticks-per-hour (not raw 2 ticks)', async () => {
    const { MOON_HOWLER_EXORCISM_INTERVAL_HOURS } = await import('../src/game/moonHowler');
    const { TICKS_PER_HOUR } = await import('../src/game/dayCycle');
    expect(MOON_HOWLER_EXORCISM_INTERVAL_HOURS * TICKS_PER_HOUR).toBe(24);
  });
});

describe('L43 hunting spot prey ids', () => {
  it('accepts only own prey option ids and rejects Object.prototype keys', () => {
    for (const option of HUNTING_SPOT_PREY_OPTIONS) {
      expect(isValidHuntingSpotPrey(option.id)).toBe(true);
    }
    expect(isValidHuntingSpotPrey('toString')).toBe(false);
    expect(isValidHuntingSpotPrey('constructor')).toBe(false);
    expect(isValidHuntingSpotPrey('__proto__')).toBe(false);
    expect(isValidHuntingSpotPrey(42)).toBe(false);
  });
});
