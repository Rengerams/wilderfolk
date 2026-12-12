import { EntityType, Season, WeatherType } from './gameTypes';
import { PER_TICK_RATE_SCALE, TICKS_PER_DAY } from './dayCycle';
import { SPECIES_CONFIG } from './speciesConfig';

/**
 * Grass energy one blade regains per colony day at multiplier 1. This is the old per-tick rate
 * applied once per day — the defect was multiplying it by `TICKS_PER_DAY`, not the rate itself.
 * `tickGrassDaily` and `getGrazingPressureReport` both read this one rule.
 */
export const GRASS_GROWTH_PER_DAY = 2.5;

/** Matches graze bite size when fauna nibble grass. */
export const GRAZE_BITE_ENERGY = 8;

/** Grass patches at or above this energy can be grazed. */
export const GRASS_GRAZE_MIN_ENERGY = 5;

/** Matches `SPECIES_CONFIG[EntityType.Grass].maxEnergy`. */
export const GRASS_MAX_ENERGY = 100;

/** Seasonal/weather multiplier for `tickGrassDaily` growth. */
export function getGrassGrowthMultiplier(season: Season, weather: WeatherType): number {
  let base = 1.0;
  switch (season) {
    case Season.Spring:
      base = 1.8;
      break;
    case Season.Summer:
      base = 1.2;
      break;
    case Season.Fall:
      base = 0.7;
      break;
    // Was 0.15 — winter grass crash wiped grazers by mid-year with no player hunting.
    case Season.Winter:
      base = 0.35;
      break;
  }

  if (weather === WeatherType.Rain) base *= 1.3;
  if (weather === WeatherType.Drought) base *= 0.3;
  if (weather === WeatherType.Snow) base *= 0.55;

  return base;
}

export function getWinterEnergyPenalty(season: Season): number {
  // Softer winter burn so fauna survive a full cold season if grass remains.
  return season === Season.Winter ? 0.22 * PER_TICK_RATE_SCALE : 0;
}

/**
 * Grass energy consumed per day to sustain one grazer at metabolic equilibrium.
 * Uses the same bite size and tick cadence as the wildlife simulation.
 */
function grazerGrassEnergyDemandPerDay(
  energyLossPerTick: number,
  grassEnergyGain: number,
  winterPenalty = 0,
): number {
  const safeGain = Math.max(1, grassEnergyGain);
  const bitesPerDay = ((energyLossPerTick + winterPenalty) * TICKS_PER_DAY) / safeGain;
  return bitesPerDay * GRAZE_BITE_ENERGY;
}

/**
 * Metabolic ease for species that take a grass bite. The wildlife tick and the grazing-pressure
 * estimate must share it, or the ecology stage prices a burn the simulation never performs.
 */
const GRAZER_METABOLIC_EASE = 0.82;

/** Species that eat grass; the Wildkin is an apex predator and stays out of this rule. */
export type GrazerType = 'deer' | 'rabbit';

export function isGrazerType(type: string): type is GrazerType {
  return type === EntityType.Deer || type === EntityType.Rabbit;
}

/** The one grazer metabolism rule: species base burn with the grass-eater ease applied. */
export function getGrazerEnergyLossPerTick(type: GrazerType): number {
  return SPECIES_CONFIG[type].energyLossPerTick * GRAZER_METABOLIC_EASE;
}

/** Convenience helper calculating daily grass demand for a specific grazer species. */
export function getGrazerDailyDemand(type: GrazerType, season: Season): number {
  const gain = SPECIES_CONFIG[type].energyGain.grass ?? 0;
  return grazerGrassEnergyDemandPerDay(
    getGrazerEnergyLossPerTick(type),
    gain,
    getWinterEnergyPenalty(season),
  );
}
