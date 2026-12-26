import { getCalendarDay } from './dayCycleClock';
import { Time } from './gameConstants';
import type { WorldState } from './gameTypes';
import { winterHeatingWoodNeeded } from './economy';
import { dailyFoodNeedForSettlers, getRecentFoodFlow } from './economyLedger';
import { countHomelessSettlers } from './housingModel';
import { playerHumanCount } from './playerHuman';
import { getOpenPlayerBeds, snapshotPopulation } from './populationGrowth';
import { getFoodCriticalThreshold, isFoodCriticalAmount } from './resourceUtils';
import { RESOURCE_METAS } from './resourceTypes';

/** A reserve-only planning horizon, not a weather or population prediction. */
const FOOD_PREPARATION_DAYS = 7;

/** Read-only seasonal planning; no speculative production or state changes. */
export function collectSeasonalPreparedness(state: WorldState) {
  const day = getCalendarDay(state.tick);
  const winterStart = Time.DAYS_PER_YEAR - Time.DAYS_PER_SEASON;
  const daysUntilWinter = Math.max(0, winterStart - day);
  const inWinter = day >= winterStart;
  // The midnight pass has already paid or refused today's heating; remaining demand is future burns.
  const heatingDays = inWinter ? Time.DAYS_PER_YEAR - day - 1 : Time.DAYS_PER_SEASON;
  const people = playerHumanCount(state.entities);
  const fuelPerDay = winterHeatingWoodNeeded(people);
  const futureFuelNeed = fuelPerDay * heatingDays;
  const rationPerDay = dailyFoodNeedForSettlers(people);
  const food = state.resources.food;
  const wood = state.resources.wood;
  const foodTarget = rationPerDay * FOOD_PREPARATION_DAYS;
  const criticalFood = getFoodCriticalThreshold(people);
  const recent = getRecentFoodFlow(state, FOOD_PREPARATION_DAYS);
  const foodCritical = people > 0 && isFoodCriticalAmount(food, people);
  const daysUntilCritical = foodCritical ? 0 : people > 0 && recent && recent.netPerDay < 0
    ? Math.max(0, food - criticalFood) / -recent.netPerDay : null;

  const homes = snapshotPopulation(state);
  return {
    inWinter,
    daysUntilWinter,
    heatingDays,
    people,
    food: {
      stock: food,
      perDay: rationPerDay,
      critical: foodCritical,
      criticalThreshold: criticalFood,
      coverageDays: rationPerDay > 0 ? food / rationPerDay : null,
      targetDays: FOOD_PREPARATION_DAYS,
      target: foodTarget,
      gap: Math.max(0, foodTarget - food),
      capacityGap: Math.max(0, foodTarget - state.storageMax.food),
      recent,
      daysUntilCritical,
    },
    heating: {
      stock: wood,
      perDay: fuelPerDay,
      target: futureFuelNeed,
      gap: Math.max(0, futureFuelNeed - wood),
      capacityGap: Math.max(0, futureFuelNeed - state.storageMax.wood),
      coverageDays: fuelPerDay > 0 ? Math.floor(wood / fuelPerDay) : null,
      heatedToday: inWinter ? state.villageCanHeat ?? null : null,
    },
    shelter: {
      totalBeds: homes.beds,
      openAssignableBeds: getOpenPlayerBeds(state),
      homeless: countHomelessSettlers(state),
      leaderHouseBeds: homes.leaderHouseBeds,
    },
    materials: (['stone', 'iron', 'gold'] as const).map(key => ({
      key,
      label: RESOURCE_METAS[key].label,
      stock: state.resources[key],
      cap: state.storageMax[key],
    })),
  };
}
