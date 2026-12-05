/**
 * The prison roster: three nine-hour shifts with a one-hour handover, covering all 24 hours.
 * `WorkSchedule` cannot wrap midnight, so shifts derive from crew position and calendar week here.
 */
import { getAbsoluteCalendarDay, TICKS_PER_DAY, TICKS_PER_HOUR } from './dayCycleClock';
import { BuildingType, type Building } from './buildings';
import type { Entity } from './gameTypes';

/** Assignment alone is not cell occupancy: the movement owner must have admitted the prisoner. */
export function isPrisonerInCell(
  entity: Pick<Entity, 'prisonBuildingId'>,
  prison: Building | undefined,
  indoorBuildingId: number | undefined,
): boolean {
  return prison?.completed === true && prison.type === BuildingType.Prison
    && entity.prisonBuildingId === prison.id && indoorBuildingId === prison.id;
}

type PrisonShiftKey = 'morning' | 'afternoon' | 'night';

export interface PrisonShift {
  key: PrisonShiftKey;
  label: string;
  /** Inclusive. */
  startHour: number;
  /** Exclusive, and below `startHour` when the shift wraps past midnight (24 = midnight). */
  endHour: number;
}

/**
 * Chronological order. A crew of three holds one shift each; the next week's rotation moves every
 * guard one shift on, so nobody keeps the nights.
 */
export const PRISON_SHIFTS: readonly PrisonShift[] = Object.freeze([
  { key: 'morning', label: 'Morning', startHour: 7, endHour: 16 },
  { key: 'afternoon', label: 'Afternoon / evening', startHour: 15, endHour: 24 },
  { key: 'night', label: 'Night', startHour: 23, endHour: 8 },
]);

/** One guard per shift — the crew that leaves no unguarded hour. */
export const PRISON_GUARDS_FOR_FULL_COVERAGE = PRISON_SHIFTS.length;

/**
 * Guard posts a Prison offers (owner's limit). One more than a full watch, so the crew can take days
 * off in turn: three of the four hold the shifts each week.
 */
export const PRISON_GUARDS_MAX = 4;

/** Cells beside the guard posts (owner's limit). */
export const PRISON_PRISONERS_MAX = 4;

/** The posts and the cells together — the building's `maxOccupants`. */
export const PRISON_OCCUPANTS_MAX = PRISON_GUARDS_MAX + PRISON_PRISONERS_MAX;

/**
 * How many prisoners a Prison holds: its occupancy minus the guard posts. The beds have one formula so
 * the arrest path and the moon-howler conversion cannot disagree about them.
 */
export function prisonPrisonerCapacity(maxOccupants: number): number {
  return Math.max(1, maxOccupants - PRISON_GUARDS_MAX);
}

/** The other half of the same split: the guard posts left after the cells. */
export function prisonGuardCapacity(maxOccupants: number): number {
  return Math.max(1, maxOccupants - prisonPrisonerCapacity(maxOccupants));
}

export interface PrisonRosterEntry {
  shift: PrisonShift;
  /** The guard holding this shift, or `null` while it is vacant. */
  guardId: number | null;
}

export function shiftCoversHour(shift: PrisonShift, hour: number): boolean {
  if (shift.endHour > shift.startHour) return hour >= shift.startHour && hour < shift.endHour;
  return hour >= shift.startHour || hour < shift.endHour;
}

/** Every clock hour of the day, in order. */
export function shiftHours(shift: PrisonShift): number[] {
  const hours: number[] = [];
  for (let hour = 0; hour < 24; hour++) {
    if (shiftCoversHour(shift, hour)) hours.push(hour);
  }
  return hours;
}

/** Which shifts are on duty at this hour — two during a handover, never none. */
export function prisonShiftsAtHour(hour: number): PrisonShift[] {
  return PRISON_SHIFTS.filter((shift) => shiftCoversHour(shift, hour));
}

/**
 * The week the game's own weekday numbering defines: `getWeekday` is `absoluteDay % 7`, so a week
 * starts where that remainder returns to zero.
 */
export function prisonWeekIndex(tick: number): number {
  return Math.floor(getAbsoluteCalendarDay(tick) / 7);
}

/** Convert a watch slot to its position in the weekly active crew. */
function prisonWatchPosition(slot: number, week: number): number {
  const count = PRISON_SHIFTS.length;
  return (((slot - week) % count) + count) % count;
}

/** Convert an active position to its index in the posted crew. */
function prisonCrewIndexAtPosition(size: number, position: number, week: number): number {
  if (position >= Math.min(size, PRISON_SHIFTS.length)) return -1;
  const start = size <= PRISON_SHIFTS.length ? 0 : ((week % size) + size) % size;
  return (start + position) % size;
}

/** The guards on duty this week, in crew order, preserving the post's roster order. */
export function prisonOnDutyGuards(guardIds: readonly number[], tick: number): number[] {
  const week = prisonWeekIndex(tick);
  const out: number[] = [];
  for (let position = 0; position < Math.min(guardIds.length, PRISON_SHIFTS.length); position++) {
    const guardId = guardIds[prisonCrewIndexAtPosition(guardIds.length, position, week)];
    if (guardId !== undefined) out.push(guardId);
  }
  return out;
}

/** The guards resting today — the free days a crew larger than the watch earns. */
export function offDutyPrisonGuards(guardIds: readonly number[], tick: number): number[] {
  const onDuty = new Set(prisonOnDutyGuards(guardIds, tick));
  return [...guardIds].sort((a, b) => a - b).filter((guardId) => !onDuty.has(guardId));
}

/**
 * The one roster rule the guard duty and the prison window both read. Today's on-duty guards hold the
 * shifts in crew order, and the shift each holds advances one place per calendar week.
 */
export function prisonRoster(guardIds: readonly number[], tick: number): PrisonRosterEntry[] {
  const week = prisonWeekIndex(tick);
  return PRISON_SHIFTS.map((shift, slot) => ({
    shift,
    guardId: guardIds[prisonCrewIndexAtPosition(guardIds.length, prisonWatchPosition(slot, week), week)] ?? null,
  }));
}

/** One absolute prison watch interval; `endTick` is exclusive. */
export interface PrisonDutyWindow {
  shift: PrisonShift;
  startTick: number;
  endTick: number;
  onShift: boolean;
}

/** Most recent absolute start, including the previous calendar day's night watch. */
export function prisonWatchStartTick(shift: PrisonShift, tick: number): number {
  const today = tick - (tick % TICKS_PER_DAY) + shift.startHour * TICKS_PER_HOUR;
  return tick < today ? today - TICKS_PER_DAY : today;
}

export function prisonWatchEndTick(shift: PrisonShift, startTick: number): number {
  return startTick + ((shift.endHour - shift.startHour + 24) % 24) * TICKS_PER_HOUR;
}

/**
 * A shift belongs to the crew selected at its actual start tick. In particular, the
 * 23:00 night shift keeps yesterday's guard across midnight and a weekly rotation.
 * The next shift is also visible before it starts, including departures the day before
 * a 07:00 shift. Current and upcoming are separate so a caller can ask for the active
 * watch only; lookahead is opt-in. This is a projection only: no second scheduler or
 * saved state.
 */
export function prisonDutyForGuard(
  crewPositions: number,
  crewSize: number,
  tick: number,
  includeUpcoming = false,
): { current: PrisonDutyWindow | null; upcoming: PrisonDutyWindow | null } {
  if (crewPositions === 0) return { current: null, upcoming: null };
  let current: PrisonDutyWindow | null = null;
  let upcoming: PrisonDutyWindow | null = null;
  for (let slot = 0; slot < PRISON_SHIFTS.length; slot++) {
    const shift = PRISON_SHIFTS[slot];
    const lastStart = prisonWatchStartTick(shift, tick);
    const lastEnd = prisonWatchEndTick(shift, lastStart);
    if (tick < lastEnd) {
      // The initial night started before tick zero but belongs to the first simulated crew.
      const week = prisonWeekIndex(Math.max(0, lastStart));
      const position = prisonCrewIndexAtPosition(crewSize, prisonWatchPosition(slot, week), week);
      if (position >= 0 && (crewPositions & (1 << position)) !== 0) {
        // The earlier overlapping shift remains the guard's current duty until it ends.
        if (!current || lastStart < current.startTick) {
          current = {
            shift, startTick: lastStart, endTick: lastEnd, onShift: true,
          };
        }
      }
    }
    if (includeUpcoming) {
      const nextStart = lastStart + TICKS_PER_DAY;
      const week = prisonWeekIndex(nextStart);
      const position = prisonCrewIndexAtPosition(crewSize, prisonWatchPosition(slot, week), week);
      if (position >= 0 && (crewPositions & (1 << position)) !== 0
        && (!upcoming || nextStart < upcoming.startTick)) {
        upcoming = {
          shift, startTick: nextStart, endTick: prisonWatchEndTick(shift, nextStart), onShift: false,
        };
      }
    }
  }
  return { current, upcoming };
}

/** Every hour with no guard holding a shift that covers it. */
export function unguardedPrisonHours(roster: readonly PrisonRosterEntry[]): number[] {
  const covered = new Set<number>();
  for (const entry of roster) {
    if (entry.guardId == null) continue;
    for (const hour of shiftHours(entry.shift)) covered.add(hour);
  }
  const unguarded: number[] = [];
  for (let hour = 0; hour < 24; hour++) {
    if (!covered.has(hour)) unguarded.push(hour);
  }
  return unguarded;
}

export function vacantPrisonShifts(roster: readonly PrisonRosterEntry[]): PrisonShift[] {
  return roster.filter((entry) => entry.guardId == null).map((entry) => entry.shift);
}
