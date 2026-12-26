import { BuildingType, type Building, type Entity, type HumanNeedsState } from '../gameTypes';
import { TICKS_PER_HOUR } from '../dayCycleClock';
import { HUMAN_ADULT_MIN_AGE, NIGHT_END, NIGHT_START } from '../daycycleconstants';
import { evaluateAptitudeInfluence } from '../personality/traitEvaluation';

export const HUMAN_NEEDS = {
  INITIAL_STAMINA: 80,
  NUTRITION_BASE_LOSS_PER_SIM_HOUR: 1.2,
  NUTRITION_WORK_EXTRA_PER_SIM_HOUR: 0.16,
  NUTRITION_WALK_EXTRA_PER_SIM_HOUR: 0.12,
  NUTRITION_RESTORED_PER_FOOD_UNIT: 10,
  EAT_ENTER_NUTRITION: 90,
  EAT_COOLDOWN_SIM_HOURS: 2,
  REST_LOSS_AWAKE_PER_SIM_HOUR: 4,
  SLEEP_RECOVERY_PER_SIM_HOUR: 100 / (24 - NIGHT_START + NIGHT_END),
  // A 17-hour waking day (9h work + 8h leisure) uses 70 stamina;
  // shorter player-configured shifts use less, longer shifts use more.
  STAMINA_WORK_LOSS_PER_SIM_HOUR: 6,
  STAMINA_WALK_LOSS_PER_SIM_HOUR: 5,
  STAMINA_AWAKE_LOSS_PER_SIM_HOUR: 2,
  STAMINA_IDLE_RECOVERY_PER_SIM_HOUR: 5,
  WELL_STAMINA_DRAIN_MULTIPLIER: 0.8,
  WELL_RADIUS_PX: 400,
  HOSPITAL_STAMINA_RECOVERY_MULTIPLIER: 1.1,
  REST_CRITICAL: 20,
  REST_RECOVERY_TARGET: 85,
  RECOVERY_SLEEP_HOURS: 8,
  STAMINA_CRITICAL: 15,
  STAMINA_BREAK_RECOVERED: 50,
  NUTRITION_STARVING: 8,
  NUTRITION_FAMINE_BITE_THRESHOLD: 30,
  STARVATION_FATAL_SIM_HOURS: 48,
  UNHEATED_WINTER_NUTRITION_MULTIPLIER: 1.5,
} as const;

/** Single (nonstacking) well access check using squared world-pixel distance. */
export function hasNearbyWell(entity: Pick<Entity, 'x' | 'y'>, wells: readonly Building[]): boolean {
  const radiusSquared = HUMAN_NEEDS.WELL_RADIUS_PX ** 2;
  for (const well of wells) {
    if (well.type !== BuildingType.Well || !well.completed) continue;
    // buildingGeometry: x/y already ARE the authoritative building centre.
    const dx = entity.x - well.x;
    const dy = entity.y - well.y;
    if (dx * dx + dy * dy <= radiusSquared) return true;
  }
  return false;
}

const bounded = (n: number, fallback: number): number =>
  Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : fallback;

/** The one clamped runtime stamina mutation; normalization constructs a new state. */
function setHumanStamina(needs: HumanNeedsState, stamina: number): void {
  needs.stamina = bounded(stamina, 0);
}

/** Creation uses native stamina; the old positional factory input is converted at its boundary. */
export function initialHumanNeeds(stamina: number = HUMAN_NEEDS.INITIAL_STAMINA): HumanNeedsState {
  return { nutrition: 80, rest: 85, stamina: bounded(stamina, HUMAN_NEEDS.INITIAL_STAMINA), severeHungerTicks: 0 };
}

/** Compatibility conversion for saved pre-needs humans and the historical spawn initializer only. */
export function legacyHumanNeeds(energy?: number, maxEnergy?: number): HumanNeedsState {
  return initialHumanNeeds(typeof energy === 'number' && typeof maxEnergy === 'number'
    && maxEnergy > 0 && Number.isFinite(maxEnergy) ? energy / maxEnergy * 100 : HUMAN_NEEDS.INITIAL_STAMINA);
}

export function normalizeHumanNeeds(entity: Pick<Entity, 'needs'>, fallback = initialHumanNeeds()): HumanNeedsState {
  const old = entity.needs;
  const result: HumanNeedsState = {
    nutrition: bounded(old?.nutrition ?? fallback.nutrition, fallback.nutrition),
    rest: bounded(old?.rest ?? fallback.rest, fallback.rest),
    stamina: bounded(old?.stamina ?? fallback.stamina, fallback.stamina),
    severeHungerTicks: Number.isFinite(old?.severeHungerTicks)
      ? Math.max(0, Math.floor(old!.severeHungerTicks!)) : 0,
  };
  if (typeof old?.lastMealTick === 'number' && Number.isSafeInteger(old.lastMealTick) && old.lastMealTick >= 0) result.lastMealTick = old.lastMealTick;
  if (typeof old?.lastAdvancedTick === 'number' && Number.isSafeInteger(old.lastAdvancedTick) && old.lastAdvancedTick >= 0) result.lastAdvancedTick = old.lastAdvancedTick;
  if (old?.breakUntilRecovered === true) result.breakUntilRecovered = true;
  if (old?.nightDutyRecoveryPending === true) result.nightDutyRecoveryPending = true;
  if (typeof old?.sleepRecoveryUntilTick === 'number' && Number.isSafeInteger(old.sleepRecoveryUntilTick) && old.sleepRecoveryUntilTick >= 0) result.sleepRecoveryUntilTick = old.sleepRecoveryUntilTick;
  entity.needs = result;
  return result;
}

export interface HumanNeedsObservation {
  tick: number;
  elapsedTicks?: number;
  sleeping: boolean;
  working: boolean;
  /** Scheduled duty at night; only witnessed work incurs subsequent recovery. */
  nightDuty?: boolean;
  /** Keep an owed recovery pending during temporary absence from the same shift. */
  dutyInProgress?: boolean;
  moving: boolean;
  /** Genuine stationary needs break; ordinary off-duty idling is not a recovery break. */
  resting?: boolean;
  hasWell?: boolean;
  hasHospital?: boolean;
  /** Winter with the fire unlit: cold raises the calorie burn. */
  unheatedWinter?: boolean;
}

export function advanceHumanNeeds(entity: Entity, obs: HumanNeedsObservation): HumanNeedsState {
  const needs = entity.needs ?? normalizeHumanNeeds(entity);
  if (needs.lastAdvancedTick === obs.tick) return needs;
  const ticks = Math.max(0, Math.floor(obs.elapsedTicks ??
    (needs.lastAdvancedTick === undefined ? 1 : obs.tick - needs.lastAdvancedTick)));
  const hours = ticks / TICKS_PER_HOUR;
  const nutritionLoss = HUMAN_NEEDS.NUTRITION_BASE_LOSS_PER_SIM_HOUR
    + (obs.working ? HUMAN_NEEDS.NUTRITION_WORK_EXTRA_PER_SIM_HOUR : 0)
    + (obs.moving ? HUMAN_NEEDS.NUTRITION_WALK_EXTRA_PER_SIM_HOUR : 0);
  const coldMultiplier = obs.unheatedWinter ? HUMAN_NEEDS.UNHEATED_WINTER_NUTRITION_MULTIPLIER : 1;
  needs.nutrition = bounded(
    needs.nutrition - nutritionLoss * hours * coldMultiplier * (entity.age < HUMAN_ADULT_MIN_AGE ? 0.85 : 1),
    0,
  );
  needs.rest = bounded(needs.rest + hours * (obs.sleeping
    ? HUMAN_NEEDS.SLEEP_RECOVERY_PER_SIM_HOUR : -HUMAN_NEEDS.REST_LOSS_AWAKE_PER_SIM_HOUR), 0);
  let staminaRate = obs.sleeping ? HUMAN_NEEDS.SLEEP_RECOVERY_PER_SIM_HOUR
    : obs.working ? -HUMAN_NEEDS.STAMINA_WORK_LOSS_PER_SIM_HOUR
      : obs.moving ? -HUMAN_NEEDS.STAMINA_WALK_LOSS_PER_SIM_HOUR
        : obs.resting ? HUMAN_NEEDS.STAMINA_IDLE_RECOVERY_PER_SIM_HOUR
          : -HUMAN_NEEDS.STAMINA_AWAKE_LOSS_PER_SIM_HOUR;
  // Only a patient actually sleeping in a staffed hospital gets its 10% care bonus.
  if (obs.sleeping && obs.hasHospital) {
    staminaRate *= HUMAN_NEEDS.HOSPITAL_STAMINA_RECOVERY_MULTIPLIER;
  }
  if (staminaRate < 0) {
    // The labor activity prices work only; walking keeps its base drain.
    if (obs.working) staminaRate /= evaluateAptitudeInfluence(entity, 'labor').factor;
    if (obs.hasWell) staminaRate *= HUMAN_NEEDS.WELL_STAMINA_DRAIN_MULTIPLIER;
  }
  setHumanStamina(needs, needs.stamina + staminaRate * hours);
  // Intent latching belongs to the single physiology mutator. Read-only status
  // queries must never modify saved human state or change the next sim tick.
  if (needs.breakUntilRecovered === true) {
    if (needs.stamina >= HUMAN_NEEDS.STAMINA_BREAK_RECOVERED) needs.breakUntilRecovered = undefined;
  } else if (needs.stamina < HUMAN_NEEDS.STAMINA_CRITICAL) {
    needs.breakUntilRecovered = true;
  }
  needs.severeHungerTicks = needs.nutrition <= HUMAN_NEEDS.NUTRITION_STARVING
    ? (needs.severeHungerTicks ?? 0) + ticks : 0;
  // Night-shift employees must be able to sleep after a real overnight duty,
  // rather than waiting to collapse from a critically low rest reserve.
  if (obs.working && obs.nightDuty) needs.nightDutyRecoveryPending = true;
  if (!obs.working && !obs.dutyInProgress && needs.nightDutyRecoveryPending) {
    needs.nightDutyRecoveryPending = undefined;
    if (!obs.sleeping && needs.rest < HUMAN_NEEDS.REST_RECOVERY_TARGET) {
      needs.sleepRecoveryUntilTick = obs.tick + HUMAN_NEEDS.RECOVERY_SLEEP_HOURS * TICKS_PER_HOUR;
    }
  }
  if (needs.rest >= HUMAN_NEEDS.REST_RECOVERY_TARGET) {
    needs.sleepRecoveryUntilTick = undefined;
  } else if (!obs.sleeping && needs.rest < HUMAN_NEEDS.REST_CRITICAL &&
    (needs.sleepRecoveryUntilTick ?? 0) <= obs.tick) {
    needs.sleepRecoveryUntilTick = obs.tick + HUMAN_NEEDS.RECOVERY_SLEEP_HOURS * TICKS_PER_HOUR;
  }
  needs.lastAdvancedTick = obs.tick;
  return needs;
}

/**
 * Credit nutrition for food already paid through the economy ledger. Eating and
 * civic food relief use the same conversion and severe-hunger reconciliation.
 */
export function creditHumanNutritionFromFood(entity: Entity, foodUnits: number): void {
  if (!Number.isFinite(foodUnits) || foodUnits <= 0) return;
  const needs = entity.needs ?? normalizeHumanNeeds(entity);
  needs.nutrition = bounded(needs.nutrition + foodUnits * HUMAN_NEEDS.NUTRITION_RESTORED_PER_FOOD_UNIT, 0);
  if (needs.nutrition > HUMAN_NEEDS.NUTRITION_STARVING) needs.severeHungerTicks = 0;
}

/** Apply a native stamina percentage-point effect; no legacy capacity conversion. */
export function adjustHumanStamina(entity: Entity, staminaPoints: number): void {
  if (!Number.isFinite(staminaPoints) || staminaPoints === 0) return;
  const needs = entity.needs ?? normalizeHumanNeeds(entity);
  setHumanStamina(needs, needs.stamina + staminaPoints);
}

/** Read only native stamina. Missing runtime needs use the same neutral initializer, never old energy. */
export function getHumanStaminaRatio(entity: Pick<Entity, 'needs'>): number {
  return bounded(entity.needs?.stamina ?? HUMAN_NEEDS.INITIAL_STAMINA, HUMAN_NEEDS.INITIAL_STAMINA) / 100;
}

/** Resume at the human-form tick, without charging the Moon Howler night again. */
export function rebaseHumanNeedsClockAfterFormRestore(entity: Entity, tick?: number): void {
  const needs = entity.needs ?? normalizeHumanNeeds(entity);
  if (tick === undefined || !Number.isSafeInteger(tick) || tick < 0) return;
  needs.lastAdvancedTick = Math.max(0, tick - 1);
}

export type HumanNeedsIntent = 'eat' | 'sleep' | 'takeBreak' | 'continueActivity';

export function resolveHumanNeedsIntent(entity: Entity, tick: number, sleeping: boolean, allowMeal = true): HumanNeedsIntent {
  if (sleeping || !entity.needs) return 'continueActivity';
  const needs = entity.needs;
  // The caller/scheduler owns meal timing; this owner decides nutrition need and cooldown.
  if (allowMeal && needs.nutrition < HUMAN_NEEDS.EAT_ENTER_NUTRITION &&
      (needs.lastMealTick == null ||
       tick - needs.lastMealTick >= HUMAN_NEEDS.EAT_COOLDOWN_SIM_HOURS * TICKS_PER_HOUR)) return 'eat';
  if (needs.rest < HUMAN_NEEDS.REST_CRITICAL || (needs.sleepRecoveryUntilTick ?? 0) > tick) return 'sleep';
  // Keep the active break until meaningful recovery, rather than toggling at its onset.
  if (needs.breakUntilRecovered === true) return 'takeBreak';
  if (needs.stamina < HUMAN_NEEDS.STAMINA_CRITICAL) return 'takeBreak';
  return 'continueActivity';
}

export function getHumanNeedsWorkMultiplier(entity: Pick<Entity, 'needs' | 'moonHowlerSaved'>): number {
  // A temporary form uses the preserved human reserves, never the predator's energy.
  const needs = entity.needs ?? entity.moonHowlerSaved?.needs;
  if (!needs) return 1;
  const lowReserve = Math.min(needs.nutrition / 20, needs.rest / 20, needs.stamina / 15);
  return Number.isFinite(lowReserve) ? Math.max(0.55, Math.min(1, lowReserve)) : 1;
}

export function hasFatalStarvation(entity: Entity): boolean {
  return (entity.needs?.severeHungerTicks ?? 0) >= HUMAN_NEEDS.STARVATION_FATAL_SIM_HOURS * TICKS_PER_HOUR;
}
