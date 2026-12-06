/** Canonical read-only shift and equipment duty; no inspector, movement or diplomacy dependencies. */
import type { Building, Entity, WorldState } from './gameTypes';
import { BuildingType, JobType } from './gameTypes';
import { TICKS_PER_DAY, TICKS_PER_HOUR, getAbsoluteCalendarDay, getHourOfDay, isWorkDay } from './dayCycleClock';
import { HUMAN_ADULT_MIN_AGE, MOON_HOWLER_NIGHT_START, NIGHT_END } from './daycycleconstants';
import { isOnMoonHowlerNightShift } from './humanSchedule';
import { getWorkSchedule, isOnWorkScheduleShift, type WorkSchedule } from './workSchedule';
import { getVenueWorkerServiceWindow } from './venueSchedule';
import { prisonDutyForGuard } from './prisonShifts';
import { canStartPrisonWatch, currentCommittedPrisonWatch, prisonGuardCrewPosition } from './prisonGuardDuty';
import { isBarracksGuard } from './defenseStructures';
import { doctorHospitalDuty } from './hospitalShifts';
import { resolveHumanWorkplace } from './workforceSummary';
import { isImprisoned } from './housingModel';
import { isPlayerHuman } from './playerHuman';

/** One absolute duty interval. `endTick` is exclusive, so a shift may span midnight. */
interface DutyWindow {
  startTick: number;
  endTick: number;
  kind: 'day' | 'venue' | 'prison' | 'hospital';
}

/** Project the prison owner's timing without allocating a mapping closure per query. */
function prisonWindow(window: NonNullable<ReturnType<typeof prisonDutyForGuard>['current']>): DutyWindow {
  return { startTick: window.startTick, endTick: window.endTick, kind: 'prison' };
}

/** Whether the current duty or its next departure falls within the quoted commute. */
export function isDutyCommuteDue(duty: ShiftDuty, tick: number, leadHours: number): boolean {
  const start = duty.upcoming?.startTick;
  return duty.onShift || (start != null && start > tick && start - tick <= leadHours * TICKS_PER_HOUR);
}

/** The one workplace duty result shared by simulation, absence reasons and projections. */
export interface ShiftDuty {
  onShift: boolean;
  /** The shift covering the current tick, or `null` when the settler has none. */
  current: DutyWindow | null;
  /** The next strictly future shift, present only when the caller opted into lookahead. */
  upcoming?: DutyWindow | null;
  prisonDuty?: ReturnType<typeof prisonDutyForGuard>['current'];
  moonPriestDuty?: boolean;
  patrolAssignment?: boolean;
}

const VENUE_BY_BUILDING: Partial<Record<BuildingType, 'tavern' | 'hotel'>> = {
  [BuildingType.Tavern]: 'tavern',
  [BuildingType.Hotel]: 'hotel',
};

/** A whole-hour window on the calendar day containing `tick`. */
function dayWindow(startHour: number, endHour: number, tick: number, kind: DutyWindow['kind']): DutyWindow {
  const dayStart = getAbsoluteCalendarDay(tick) * TICKS_PER_DAY;
  return {
    startTick: dayStart + startHour * TICKS_PER_HOUR,
    endTick: dayStart + endHour * TICKS_PER_HOUR,
    kind,
  };
}

/**
 * Whole-hour duty boundaries preserve the existing clock-hour eligibility: the tick's floored hour
 * must satisfy `startHour <= hour < endHour`, so fractional venue windows round up at both ends.
 */
function venueWindow(startHour: number, endHour: number, tick: number): DutyWindow {
  return dayWindow(Math.ceil(startHour), Math.ceil(endHour), tick, 'venue');
}

/** The next assigned start, bounded by the ordinary workweek even for priests. */
function upcomingDayWindow(schedule: WorkSchedule, tick: number, includeMoonDuty: boolean, includeOrdinary: boolean): DutyWindow | null {
  const dayStart = getAbsoluteCalendarDay(tick) * TICKS_PER_DAY;
  const duration = Math.max(0, schedule.endHour - schedule.startHour);
  for (let offset = 0; offset <= 8; offset++) {
    const day = dayStart + offset * TICKS_PER_DAY;
    const start = day + schedule.startHour * TICKS_PER_HOUR;
    const eligible = includeOrdinary && start > tick && isWorkDay(start);
    if (includeMoonDuty) {
      const moonStart = day + MOON_HOWLER_NIGHT_START * TICKS_PER_HOUR;
      if (moonStart > tick && (!eligible || moonStart < start) && isOnMoonHowlerNightShift(moonStart)) {
        return moonDutyWindow(moonStart);
      }
    }
    if (eligible) {
      return {
        startTick: start,
        endTick: start + duration * TICKS_PER_HOUR,
        kind: 'day',
      };
    }
  }
  return null;
}

/** Moon Howler night duty spans 22:00 through 06:00, so the window may start the previous day. */
function moonDutyWindow(tick: number): DutyWindow {
  const dayStart = getAbsoluteCalendarDay(tick) * TICKS_PER_DAY;
  if (getHourOfDay(tick) >= MOON_HOWLER_NIGHT_START) {
    return {
      startTick: dayStart + MOON_HOWLER_NIGHT_START * TICKS_PER_HOUR,
      endTick: dayStart + (24 + NIGHT_END) * TICKS_PER_HOUR,
      kind: 'day',
    };
  }
  return {
    startTick: dayStart - (24 - MOON_HOWLER_NIGHT_START) * TICKS_PER_HOUR,
    endTick: dayStart + NIGHT_END * TICKS_PER_HOUR,
    kind: 'day',
  };
}

/**
 * Canonical workplace duty shared by simulation and projections, using the existing schedule owners.
 * `state.tick` is the only time input. Lookahead is opt-in and absent by default, so a boolean duty
 * check never searches a future calendar.
 */
export function resolveShift(
  state: WorldState,
  entity: Entity,
  workplace: Building | undefined,
  includeUpcoming = false,
): ShiftDuty {
  if (!workplace) return { onShift: false, current: null, ...(includeUpcoming ? { upcoming: null } : {}) };
  const tick = state.tick;
  const completed = workplace?.completed === true;
  const isInnkeeper =
    entity.job === JobType.Innkeeper && workplace?.type === BuildingType.Tavern && completed;
  const isHotelier =
    entity.job === JobType.Hotelier && workplace?.type === BuildingType.Hotel && completed;

  const venueKind = VENUE_BY_BUILDING[workplace.type];
  const isVenueWorker = venueKind != null && (venueKind === 'tavern' ? isInnkeeper : isHotelier);
  if (venueKind != null && isVenueWorker) {
    const venueIndex = workplace.occupants.indexOf(entity.id);
    const venueCount = workplace.occupants.length;
    if (venueIndex < 0) return { onShift: false, current: null, ...(includeUpcoming ? { upcoming: null } : {}) };
    const workerWindow = getVenueWorkerServiceWindow(state, venueKind, venueIndex, venueCount);
    const current = venueWindow(workerWindow.startHour, workerWindow.endHour, tick);
    if (current.startTick >= current.endTick) {
      return { onShift: false, current: null, ...(includeUpcoming ? { upcoming: null } : {}) };
    }
    const onShift = tick >= current.startTick && tick < current.endTick;
    const upcoming = includeUpcoming
      ? (tick < current.startTick
        ? current
        : venueWindow(workerWindow.startHour, workerWindow.endHour, tick + TICKS_PER_DAY))
      : undefined;
    return { onShift, current: onShift ? current : null, ...(includeUpcoming ? { upcoming } : {}) };
  }

  const isPrisonGuardAtPost =
    entity.job === JobType.PrisonGuard && workplace?.type === BuildingType.Prison && completed;
  if (entity.job === JobType.Doctor && workplace?.type === BuildingType.Hospital && completed) {
    const duty = doctorHospitalDuty(state, workplace, entity, includeUpcoming);
    return {
      onShift: duty.current != null,
      current: duty.current ? { ...duty.current, kind: 'hospital' } : null,
      ...(includeUpcoming
        ? { upcoming: duty.upcoming ? { ...duty.upcoming, kind: 'hospital' } : null }
        : {}),
    };
  }

  if (isPrisonGuardAtPost) {
    const initialized = workplace.prisonDutyInitialized === true;
    const crew = includeUpcoming || !initialized ? prisonGuardCrewPosition(state, workplace, entity.id) : null;
    const windows = crew ? prisonDutyForGuard(crew.positions, crew.size, tick, includeUpcoming) : null;
    const current = initialized ? currentCommittedPrisonWatch(entity, workplace, tick) : windows?.current ?? null;
    const forecast = windows?.upcoming;
    const upcoming = forecast && canStartPrisonWatch(entity, forecast.startTick, tick) ? forecast : null;
    const prisonDuty = current ?? upcoming;
    return {
      onShift: current != null,
      current: current ? prisonWindow(current) : null,
      ...(includeUpcoming ? { upcoming: upcoming ? prisonWindow(upcoming) : null } : {}),
      ...(prisonDuty ? { prisonDuty } : {}),
    };
  }

  const hour = getHourOfDay(tick);
  const schedule = getWorkSchedule(state);
  const goWorkTime = isOnWorkScheduleShift(state, hour);
  const ordinaryWorkplace =
    workplace != null
    && (!completed || (workplace.type !== BuildingType.Church
      && workplace.type !== BuildingType.TownHall
      && workplace.type !== BuildingType.Prison
      && workplace.type !== BuildingType.Hospital
      && workplace.type !== BuildingType.Hotel));
  const patrolAssignment = entity.job === JobType.Soldier && workplace?.type === BuildingType.Barracks
    && isBarracksGuard(entity.id, entity.workerBuildingId, state.buildings);
  const onDayJobShift =
    (goWorkTime && !isInnkeeper && (ordinaryWorkplace || patrolAssignment))
    || (entity.job === JobType.Official
      && workplace?.type === BuildingType.TownHall
      && completed
      && goWorkTime);
  const isPriest = entity.job === JobType.Priest
    && workplace?.type === BuildingType.Church && completed;
  const moonPriestDuty = isPriest && isOnMoonHowlerNightShift(tick, hour);
  const onShift = onDayJobShift || (isPriest && goWorkTime) || moonPriestDuty;
  const current = onShift
    ? (moonPriestDuty && !goWorkTime
      ? moonDutyWindow(tick)
      : dayWindow(schedule.startHour, schedule.endHour, tick, 'day'))
    : null;
  let upcoming: DutyWindow | null = null;
  if (includeUpcoming) {
    const ordinary = isPlayerHuman(entity) && (ordinaryWorkplace || patrolAssignment || isPriest
      || (entity.job === JobType.Official && workplace.type === BuildingType.TownHall && completed));
    if (ordinary || isPriest) upcoming = upcomingDayWindow(schedule, tick, isPriest, ordinary);
  }
  return {
    onShift,
    current,
    ...(includeUpcoming ? { upcoming } : {}),
    ...(moonPriestDuty ? { moonPriestDuty } : {}),
    ...(patrolAssignment ? { patrolAssignment } : {}),
  };
}

type ArmedDuty = 'none' | 'hunting' | 'military';

/** Equipment eligibility reads the existing assignment and shift owners; never creates a new roster. */
export function resolveArmedDuty(state: WorldState, entity: Entity): ArmedDuty {
  if (!entity.alive || !isPlayerHuman(entity) || entity.age < HUMAN_ADULT_MIN_AGE || isImprisoned(entity)) return 'none';
  // A deployment pointer alone does not establish duty: the active raid must also roster this soldier.
  if (entity.raidDeploymentId != null) {
    if (entity.job !== JobType.Soldier) return 'none';
    const id = entity.raidDeploymentId;
    const outgoing = state.pendingOutgoingRaidEvents?.some((event) =>
      event.id === id && event.phase != null && event.soldierIds?.includes(entity.id));
    const incoming = state.pendingRaidEvents?.some((event) =>
      event.id === id && (event.phase === 'fighting' || event.phase === 'resolving')
      && event.soldierIds?.includes(entity.id));
    return outgoing || incoming ? 'military' : 'none';
  }
  if (entity.job !== JobType.Soldier && entity.job !== JobType.Hunter && entity.job !== JobType.PrisonGuard) return 'none';
  const { workplace } = resolveHumanWorkplace(entity, state.buildings, state.entities);
  if (!workplace?.completed || !workplace.occupants.includes(entity.id)) return 'none';
  if (!resolveShift(state, entity, workplace).onShift) return 'none';
  if (entity.job === JobType.Hunter && workplace.type === BuildingType.HuntingSpot) return 'hunting';
  if ((entity.job === JobType.Soldier && isBarracksGuard(entity.id, entity.workerBuildingId, state.buildings))
    || (entity.job === JobType.PrisonGuard && workplace.type === BuildingType.Prison)) return 'military';
  return 'none';
}
