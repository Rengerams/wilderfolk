/**
 * Post-taming animal care: each tamed animal consumes 15% of a human's daily food (0.45/day).
 * Status steps fed → warning → shortage → fed when rations resume.
 */
import type { Entity, WorldState } from './gameTypes';
import { EntityType } from './gameTypes';
import { getColonyDay } from './dayCycle';
import { addNotification } from './simEffects';
import { spendFood } from './economyLedger';
import { ensureEntityByIdMap } from './entityIndex';
import { Human, Animal } from './gameConstants';
import { isPlayerHuman } from './playerHuman';
import { adjustHumanStamina } from './simulation/humanPhysiology';

const FLAG_FED_DAY = 'animal_care_fed_day';
const FLAG_STATUS = 'animal_care_status';
const FLAG_WARNING_DAY = 'animal_care_warning_day';
const FLAG_SHORTAGE_DAY = 'animal_care_shortage_day';

export type AnimalCareStatus = 'fed' | 'warning' | 'shortage';

const STATUS_CODES: Record<AnimalCareStatus, number> = {
  fed: 1,
  warning: 2,
  shortage: 3,
};

/** Daily ration for a tamed animal, derived from authoritative diet settings. */
const ANIMAL_DAILY_FOOD = Human.DAILY_FOOD_CONSUMPTION * Animal.FOOD_RATIO_OF_HUMAN;
/** Energy restored to a tamed animal's owner each fed day (per animal). */
const TAMED_ANIMAL_OWNER_STAMINA_BONUS = 1.6;
const FOREIGN_PET_OWNER_ENERGY_BONUS = 8;

export function countTamedAnimals(state: WorldState): number {
  // A pet is a living animal with an owner, full stop: removal of the owner clears `tamedBy` at
  // `reconcileFamilyReferencesAfterRemoval`, which makes the animal wild and huntable again.
  let count = 0;
  for (const e of state.entities) {
    if (e.alive && e.tamedBy != null) count++;
  }
  return count;
}

export function getAnimalCareStatus(state: WorldState): AnimalCareStatus {
  const code = state.storyFlags?.[FLAG_STATUS] ?? STATUS_CODES.fed;
  return code === STATUS_CODES.shortage ? 'shortage' : code === STATUS_CODES.warning ? 'warning' : 'fed';
}

/**
 * True when the colony provided today's tamed-animal ration. When false, tamed predators may hunt
 * for themselves instead of relying on the pantry.
 */
export function tamedAnimalsFedToday(state: WorldState): boolean {
  return (state.storyFlags?.[FLAG_FED_DAY] ?? -1) === getColonyDay(state);
}

const EARLY_RATION = 'animal_care_early_';
const LOW_ENERGY_RATIO = 0.2;

/** Advance this pet's daily ration before the wildlife starvation check. */
export function tryEarlyRation(state: WorldState, animal: Entity): void {
  if (!animal.alive || animal.tamedBy == null || animal.energy >= animal.maxEnergy * LOW_ENERGY_RATIO) return;
  const day = getColonyDay(state);
  const key = EARLY_RATION + animal.id;
  if (state.storyFlags?.[key] === day || tamedAnimalsFedToday(state)) return;
  if (state.resources.food < ANIMAL_DAILY_FOOD) return;
  spendFood(state, 'taming', ANIMAL_DAILY_FOOD);
  state.storyFlags ??= {};
  state.storyFlags[key] = day;
  animal.energy = animal.maxEnergy;
}

/** Daily bounded care pulse — called after building production in tickLayerDaily. */
export function tickAnimalCare(state: WorldState): void {
  const day = getColonyDay(state);
  const flags = state.storyFlags;
  let hasEarlyRations = false;
  if (flags) {
    for (const key of Object.keys(flags)) {
      if (!key.startsWith(EARLY_RATION)) continue;
      if (flags[key] === day) hasEarlyRations = true;
      else delete flags[key];
    }
  }
  const tamed = countTamedAnimals(state);
  if (tamed === 0) return;
  let unpaid = tamed;
  if (hasEarlyRations) {
    for (const pet of state.entities) {
      if (pet.alive && pet.tamedBy != null && flags?.[EARLY_RATION + pet.id] === day) unpaid--;
    }
  }

  const lastFedDay = state.storyFlags?.[FLAG_FED_DAY] ?? -1;
  const alreadyFedToday = lastFedDay === day;
  const previousStatus = getAnimalCareStatus(state);
  const cost = unpaid * ANIMAL_DAILY_FOOD;

  if (!alreadyFedToday && state.resources.food >= cost) {
    if (cost > 0) spendFood(state, 'taming', cost);
    state.storyFlags = {
      ...state.storyFlags,
      [FLAG_FED_DAY]: day,
      [FLAG_STATUS]: STATUS_CODES.fed,
      [FLAG_WARNING_DAY]: -1,
      [FLAG_SHORTAGE_DAY]: -1,
    };
    if (previousStatus === 'shortage' || previousStatus === 'warning') {
      addNotification(state, '🐾 Animals fed again', 'The tamed animals are back on rations.', 'success');
    }
    // A fed pet gives its owner a small daily stamina lift (foreign owners retain their separate energy model). The canonical id → living-entity map is
    // read first, with the entity scan kept as fallback for unindexed spawns.
    const entityById = ensureEntityByIdMap(state);
    for (const animal of state.entities) {
      if (!animal.alive || animal.tamedBy == null) continue;
      if (flags?.[EARLY_RATION + animal.id] !== day) animal.energy = animal.maxEnergy;
      const owner =
        entityById.get(animal.tamedBy) ??
        state.entities.find((h) => h.alive && h.type === EntityType.Human && h.id === animal.tamedBy);
      if (owner?.alive && owner.type === EntityType.Human) {
        if (isPlayerHuman(owner)) {
          adjustHumanStamina(owner, TAMED_ANIMAL_OWNER_STAMINA_BONUS);
        } else {
          // Preserve legacy energy semantics for foreign owners.
          owner.energy = Math.min(owner.maxEnergy, owner.energy + FOREIGN_PET_OWNER_ENERGY_BONUS);
        }
      }
    }
    return;
  }

  if (!alreadyFedToday) {
    const warningDay = state.storyFlags?.[FLAG_WARNING_DAY] ?? -1;
    // `FLAG_SHORTAGE_DAY` records an announced shortage, so the warning fires once per episode;
    // the fed branch clears both markers.
    const shortageAlreadyAnnounced = (state.storyFlags?.[FLAG_SHORTAGE_DAY] ?? -1) >= 0;
    if (warningDay >= 0 && day - warningDay >= 2) {
      // Two consecutive days without food → shortage.
      state.storyFlags = {
        ...state.storyFlags,
        [FLAG_SHORTAGE_DAY]: day,
        [FLAG_STATUS]: STATUS_CODES.shortage,
      };
      if (!shortageAlreadyAnnounced) {
        addNotification(state, '🐾 Animal shortage', 'Tamed animals are hungry — food is needed.', 'warning');
      }
    } else if (warningDay < 0) {
      state.storyFlags = {
        ...state.storyFlags,
        [FLAG_WARNING_DAY]: day,
        [FLAG_STATUS]: STATUS_CODES.warning,
      };
      addNotification(state, '🐾 Animal rations low', 'No food ration available for tamed animals today.', 'warning');
    }
  }
}