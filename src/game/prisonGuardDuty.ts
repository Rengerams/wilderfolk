/**
 * Prison guard duty, on two cadences: hourly presence sampling and a daily escape roll per hour nobody
 * stood on the post. An escape frees one prisoner early; the settler stays in the colony.
 */
import { restoreWorkerRosterAfterCustody } from './workforce';
import type { Building, Entity, WorldState } from './gameTypes';
import { BuildingType } from './gameTypes';
import { isPlayerHuman } from './playerHuman';
import { ensureEntityByIdMap } from './entityIndex';
import { logEvent } from './eventLog';
import { addFloatingText, addNotification } from './simEffects';
import { humanDisplayName } from './citizenId';
import { Prison } from './gameConstants';
import { getHourOfDay, isStartOfClockHour } from './dayCycleClock';
import { isAtBuildingReach } from './buildingAccess';
import { getSimRng, randomBool, randomChoice } from './simRng';
import {
  PRISON_GUARDS_FOR_FULL_COVERAGE,
  PRISON_GUARDS_MAX,
  PRISON_SHIFTS,
  prisonRoster,
  prisonShiftsAtHour,
  unguardedPrisonHours,
  vacantPrisonShifts,
  type PrisonRosterEntry,
} from './prisonShifts';

/** Domain-isolated RNG stream: deterministic per run seed, separate from other systems. */
const RNG_OWNER = 'prison-guard-duty';

function heldPrisoners(state: WorldState, prisonId: number): Entity[] {
  const out: Entity[] = [];
  for (const e of state.entities) {
    if (e.alive && e.prisonBuildingId === prisonId && isPlayerHuman(e)) out.push(e);
  }
  return out;
}

/**
 * The living entity for an id: canonical map first, scan fallback for unindexed spawns, `alive` tested
 * either way because the map can hold an entity whose `alive` was cleared.
 */
function livingEntityById(
  state: WorldState,
  entityById: Map<number, Entity>,
  id: number,
): Entity | undefined {
  const found = entityById.get(id) ?? state.entities.find((e) => e.id === id);
  return found?.alive ? found : undefined;
}

type PrisonPost = Pick<Building, 'occupants' | 'x' | 'y' | 'width' | 'height'>;

function eligiblePrisonGuard(guard: Entity | undefined): guard is Entity {
  return !!guard?.alive && isPlayerHuman(guard) && guard.job === 'prison_guard';
}

function comparePrisonGuardDistance(a: Entity, b: Entity, postX: number, postY: number): number {
  return Math.hypot(postX - a.x, postY - a.y) - Math.hypot(postX - b.x, postY - b.y) || a.id - b.id;
}

/** Resolve the whole crew for hourly/daily settlement and display, not realtime duty queries. */
export function prisonGuardIds(state: WorldState, prison: PrisonPost): number[] {
  const entityById = ensureEntityByIdMap(state);
  const guards: Entity[] = [];
  for (const id of prison.occupants) {
    const guard = livingEntityById(state, entityById, id);
    if (eligiblePrisonGuard(guard)) guards.push(guard);
  }
  if (guards.length > PRISON_GUARDS_MAX) {
    const postX = prison.x + prison.width / 2;
    const postY = prison.y + prison.height / 2;
    guards.sort((a, b) => comparePrisonGuardDistance(a, b, postX, postY));
    guards.length = PRISON_GUARDS_FOR_FULL_COVERAGE;
  }
  return guards.map(guard => guard.id);
}

/** Read one guard's position mask, without creating or sorting an array for the post. */
export function prisonGuardCrewPosition(
  state: WorldState, prison: PrisonPost, guardId: number,
): { size: number; positions: number } {
  const byId = ensureEntityByIdMap(state);
  const guard = byId.get(guardId);
  if (!eligiblePrisonGuard(guard)) return { size: 0, positions: 0 };
  let size = 0;
  let matches = 0;
  let positions = 0;
  for (const id of prison.occupants) {
    if (!eligiblePrisonGuard(byId.get(id))) continue;
    if (id === guardId) {
      matches++;
      if (size < PRISON_GUARDS_MAX) positions |= 1 << size;
    }
    size++;
  }
  if (size <= PRISON_GUARDS_MAX || matches === 0) return { size, positions };

  // Match the sorted legacy three-closest roster without sorting it.
  const postX = prison.x + prison.width / 2;
  const postY = prison.y + prison.height / 2;
  let rank = 0;
  for (const id of prison.occupants) {
    if (id === guardId) continue;
    const candidate = byId.get(id);
    if (eligiblePrisonGuard(candidate) && comparePrisonGuardDistance(candidate, guard, postX, postY) < 0) rank++;
  }
  positions = 0;
  for (let i = rank; i < Math.min(rank + matches, PRISON_GUARDS_FOR_FULL_COVERAGE); i++) positions |= 1 << i;
  return { size: PRISON_GUARDS_FOR_FULL_COVERAGE, positions };
}

function describeVacancy(roster: readonly PrisonRosterEntry[]): string {
  const vacant = vacantPrisonShifts(roster);
  if (vacant.length === 1) return `no guard on the ${vacant[0].label.toLowerCase()} shift`;
  return `${vacant.length} of ${PRISON_SHIFTS.length} shifts unstaffed`;
}

/** Why the post was open: a shift with nobody on it, or a guard who was elsewhere. */
function describeOpenPost(roster: readonly PrisonRosterEntry[]): string {
  return vacantPrisonShifts(roster).length > 0
    ? describeVacancy(roster)
    : 'the guard on duty was away from the post';
}

/**
 * Hourly. Records each clock hour that a Prison holding a prisoner had nobody on the post — a vacant
 * shift and a guard asleep at home both count, and the hour is recorded once.
 */
export function tickPrisonPresence(state: WorldState): void {
  if (!isStartOfClockHour(state.tick)) return;
  const hour = getHourOfDay(state.tick);
  const shiftsNow = prisonShiftsAtHour(hour);
  if (shiftsNow.length === 0) return;

  const entityById = ensureEntityByIdMap(state);
  for (const prison of state.buildings) {
    if (prison.type !== BuildingType.Prison || !prison.completed) continue;
    if (heldPrisoners(state, prison.id).length === 0) continue;

    const guardIds = prisonGuardIds(state, prison);
    // Any guard on the post covers the hour: the roster says who is expected, not who is allowed, and
    // every open hour carries an escape roll.
    const posted = guardIds.some((id) => {
      const guard = livingEntityById(state, entityById, id);
      // A staffed post is reached at the walkable facade, not an arbitrary distance from the centre.
      // The movement owner already admits guards at this boundary and marks them indoors.
      return guard != null && (guard.indoorBuildingId === prison.id || isAtBuildingReach(guard, prison));
    });
    if (posted) continue;

    const hours = (prison.uncoveredPrisonHours ??= []);
    if (!hours.includes(hour)) hours.push(hour);
  }
}

/** Daily pulse — one escape chance per hour of the day nobody stood on the post. */
export function tickPrisonGuardDuty(state: WorldState): void {
  for (const prison of state.buildings) {
    if (prison.type !== BuildingType.Prison || !prison.completed) {
      continue;
    }
    const sampled = prison.uncoveredPrisonHours ?? [];
    // The day is spent: clear before rolling, so a roll that frees nobody is not retried tomorrow.
    prison.uncoveredPrisonHours = [];

    const prisoners = heldPrisoners(state, prison.id);
    if (prisoners.length === 0) continue;

    const roster = prisonRoster(prisonGuardIds(state, prison), state.tick);
    // A shift with no guard on it has nobody on the post by definition, so it needs no sampling; a
    // staffed shift counts only the hours the hourly sampler found it empty.
    const uncoveredHours = [...new Set([...unguardedPrisonHours(roster), ...sampled])]
      .sort((a, b) => a - b);
    if (uncoveredHours.length === 0) continue;

    const rng = getSimRng(RNG_OWNER);
    // One roll per unguarded hour, and every success frees a prisoner: the pool shrinks so a freed
    // settler cannot be picked again by a later hour of the same day.
    const pool = [...prisoners];
    for (let i = 0; i < uncoveredHours.length; i++) {
      if (pool.length === 0) break;
      if (!randomBool(rng, Prison.ESCAPE_CHANCE_PER_UNGUARDED_HOUR)) continue;
      const escapee = randomChoice(rng, pool);
      if (!escapee) break;
      pool.splice(pool.indexOf(escapee), 1);
      escapee.prisonBuildingId = undefined;
      escapee.prisonerUntilTick = undefined;
      escapee.prisonSentenceCrime = undefined;
      // Release clears the ownership field, so the occupant list must drop the id in the same step:
      // an occupant is a prisoner or a guard, and the next assign pulse is hours away.
      if (escapee.workerBuildingId !== prison.id) {
        prison.occupants = (prison.occupants ?? []).filter((id) => id !== escapee.id);
      }
      restoreWorkerRosterAfterCustody(escapee, state.buildings);
      const cx = prison.x + prison.width / 2;
      const cy = prison.y + prison.height / 2;
      addFloatingText(state, cx, cy - 14, 'A prisoner slipped out!', '#f59e0b');
      // The player is told, not just logged at: an escape is the consequence of a post they left open.
      addNotification(state, 'Escaped', `${humanDisplayName(escapee)} slipped out of the unguarded Prison`, 'warning');
      logEvent(
        state,
        'prison',
        `${humanDisplayName(escapee)} slipped out while the Prison was unguarded (${describeOpenPost(roster)}).`,
      );
    }
  }
}
