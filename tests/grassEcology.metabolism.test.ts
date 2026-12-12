/**
 * Grazer metabolism is one rule: the wildlife tick and the grazing-pressure estimate must price
 * the same eased burn, or the ecology stage reacts to demand the simulation never consumes.
 */
import { describe, expect, it } from 'vitest';
import { EntityType, Season } from '../src/game/gameTypes';
import { SPECIES_CONFIG } from '../src/game/speciesConfig';
import {
  GRAZE_BITE_ENERGY,
  getGrazerDailyDemand,
  getGrazerEnergyLossPerTick,
  getWinterEnergyPenalty,
} from '../src/game/grassEcology';
import { TICKS_PER_DAY } from '../src/game/dayCycle';

describe('grazer metabolism has one owner', () => {
  it('applies the grass-eater ease on top of the species base burn', () => {
    expect(getGrazerEnergyLossPerTick('deer')).toBeCloseTo(SPECIES_CONFIG[EntityType.Deer].energyLossPerTick * 0.82, 10);
    expect(getGrazerEnergyLossPerTick('rabbit')).toBeCloseTo(SPECIES_CONFIG[EntityType.Rabbit].energyLossPerTick * 0.82, 10);
  });

  it('derives daily demand from that same eased burn, not a mirrored constant', () => {
    const season = Season.Spring;
    const easedBurn = SPECIES_CONFIG[EntityType.Deer].energyLossPerTick * 0.82;
    const bitesPerDay = ((easedBurn + getWinterEnergyPenalty(season)) * TICKS_PER_DAY)
      / SPECIES_CONFIG[EntityType.Deer].energyGain.grass;
    expect(getGrazerDailyDemand('deer', season)).toBeCloseTo(bitesPerDay * GRAZE_BITE_ENERGY, 10);
  });
});
