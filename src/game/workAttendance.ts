/**
 * Work attendance facts: what a settler actually did at work today.
 *
 * This module owns scheduled and witnessed work samples, the one read-only attendance verdict every
 * consumer prices, and the day-close settlement of those facts. It owns no physical state: needs and
 * stamina stay with `simulation/humanPhysiology`, which is the sole work penalty.
 */
import type { Building, Entity } from './gameTypes';
import { BuildingType, JobType, isJobType } from './gameTypes';
import { TICKS_PER_HOUR } from './dayCycleClock';
import { isPlayerHuman } from './playerHuman';
import { HUMAN_ADULT_MIN_AGE } from './daycycleconstants';

/**
 * Credit `step` consecutive ticks of attendance — one call per evaluated tick, so a caller that
 * does not evaluate every tick can still record the ticks it covered (see `humanTick`).
 */
export function recordScheduleWorkTick(
  entity: Entity,
  step = 1,
  siteId = entity.workerBuildingId ?? -1,
  job: JobType | null = entity.job ?? null,
): void {
  if (!entity.alive || entity.age < HUMAN_ADULT_MIN_AGE || !isPlayerHuman(entity)) return;
  // A jailed settler keeps the reserved post but earns no attendance: a cell is not a shift.
  if (entity.prisonBuildingId != null) return;
  if (!Number.isFinite(step) || step <= 0) return;
  const priorTicks = entity.scheduleWorkedTicksToday ?? 0;
  if (priorTicks === 0) {
    entity.scheduleWorkedSiteIdToday = siteId;
    entity.scheduleWorkedJobToday = job;
  } else {
    if (entity.scheduleWorkedSiteIdToday !== siteId) entity.scheduleWorkedSiteIdToday = -1;
    if (entity.scheduleWorkedJobToday !== job) entity.scheduleWorkedJobToday = null;
  }
  entity.scheduleWorkedTicksToday = priorTicks + step;
}

/** Credit only a tick the settler actually spent at the post. */
export function recordPresentWorkTick(
  entity: Entity,
  step = 1,
  siteId = entity.workerBuildingId ?? -1,
): void {
  if (!entity.alive || entity.age < HUMAN_ADULT_MIN_AGE || !isPlayerHuman(entity)) return;
  if (entity.prisonBuildingId != null) return;
  if (!Number.isFinite(step) || step <= 0) return;
  const priorTicks = entity.schedulePresentTicksToday ?? 0;
  if (priorTicks === 0) entity.schedulePresentSiteIdToday = siteId;
  else if (entity.schedulePresentSiteIdToday !== siteId) entity.schedulePresentSiteIdToday = -1;
  entity.schedulePresentTicksToday = priorTicks + step;
}

/**
 * What a settled day earned one worker: payable ticks, the verified site they belong to, the
 * practiced trade those facts prove, and the witnessed fixed-post ticks for consumers that need
 * physical presence.
 */
export interface WorkdayAttendance {
  /** Ticks a production pass may pay for. Zero means the settler did no qualified work today. */
  ticks: number;
  /** The site those ticks were worked at; `undefined` when absent or mixed. */
  siteId: number | undefined;
  /** The recorded trade, only when the recorded site and witnessed site agree. */
  practicedJob: JobType | undefined;
  /** Ticks verified at a fixed post — a mobile hunter's field shift is never witnessed there. */
  presentTicks: number;
  presentSiteId: number | undefined;
}

const NO_ATTENDANCE: WorkdayAttendance = {
  ticks: 0,
  siteId: undefined,
  practicedJob: undefined,
  presentTicks: 0,
  presentSiteId: undefined,
};

/**
 * The one attendance verdict every consumer prices. Current-day facts only: no previous-day hours
 * are ever payable, and a missing or mixed provenance is never guessed from the current assignment.
 *
 * A mobile shift is the recorded one — `scheduleWorkedJobToday === Hunter` with its recorded site
 * resolving to that completed HuntingSpot — so a hunter transferred elsewhere earns no field credit.
 */
export function getWorkdayAttendance(
  worker: Pick<Entity, 'schedulePresentTicksToday' | 'schedulePresentSiteIdToday'
    | 'scheduleWorkedTicksToday' | 'scheduleWorkedSiteIdToday' | 'scheduleWorkedJobToday'
    | 'raidDeploymentId'>,
  buildingById: ReadonlyMap<number, Building>,
): WorkdayAttendance {
  // A deployed worker is physically away, even if a legacy save retained yesterday's counters.
  if (worker.raidDeploymentId != null) return NO_ATTENDANCE;
  const workedTicks = worker.scheduleWorkedTicksToday ?? 0;
  const recordedSite = worker.scheduleWorkedSiteIdToday;
  const recordedJob = worker.scheduleWorkedJobToday;
  const recordedBuilding = recordedSite != null && recordedSite >= 0
    ? buildingById.get(recordedSite)
    : undefined;
  const mobile = recordedJob === JobType.Hunter
    && recordedBuilding?.completed === true
    && recordedBuilding.type === BuildingType.HuntingSpot
    && workedTicks > 0;
  if (mobile) {
    return {
      ticks: workedTicks,
      siteId: recordedSite,
      practicedJob: JobType.Hunter,
      presentTicks: 0,
      presentSiteId: undefined,
    };
  }
  const presentTicks = worker.schedulePresentTicksToday ?? 0;
  const presentSite = worker.schedulePresentSiteIdToday;
  if (presentTicks <= 0 || presentSite == null || presentSite < 0) return NO_ATTENDANCE;
  return {
    ticks: presentTicks,
    siteId: presentSite,
    practicedJob: isJobType(recordedJob) && recordedSite === presentSite ? recordedJob : undefined,
    presentTicks,
    presentSiteId: presentSite,
  };
}

/** Return the practiced trade before the day-close settlement clears today's attendance. */
export function getPracticedJobForCompletedDay(
  entity: Entity,
  buildingById: ReadonlyMap<number, Building>,
): JobType | undefined {
  return getWorkdayAttendance(entity, buildingById).practicedJob;
}

/** What the day-close settlement hands the career owner. */
export interface SettledWorkAttendance {
  workedHours: number;
  attendedTicks: number;
  attendedSiteId: number | undefined;
  practicedJob: JobType | undefined;
}

/**
 * Close one worker's attendance day: snapshot the verified facts, then clear today's counters.
 * A day without qualified work leaves the previous historical tuple intact rather than erasing it,
 * and that history is never payable — only these returned facts are.
 */
export function settleDailyWorkAttendance(
  entity: Entity,
  buildingById: ReadonlyMap<number, Building>,
): SettledWorkAttendance {
  const attendance = getWorkdayAttendance(entity, buildingById);
  const workedHours = attendance.ticks / TICKS_PER_HOUR;
  if (attendance.ticks > 0) {
    entity.scheduleLastWorkedHours = workedHours;
    entity.scheduleLastWorkedSiteId = attendance.siteId;
    entity.scheduleLastWorkedJob = attendance.practicedJob ?? null;
  }
  entity.scheduleWorkedSiteIdToday = undefined;
  entity.scheduleWorkedJobToday = undefined;
  entity.scheduleWorkedTicksToday = 0;
  entity.schedulePresentSiteIdToday = undefined;
  entity.schedulePresentTicksToday = 0;
  return {
    workedHours,
    attendedTicks: attendance.ticks,
    attendedSiteId: attendance.siteId,
    practicedJob: attendance.practicedJob,
  };
}

/**
 * The share of a workplace's configured window its crew actually put in — the single rule behind both
 * real production and the workshop estimate. No attendance credit means no production.
 */
export function getWorkplacePresenceShare(
  workedHours: number,
  assigned: number,
  scheduleHours: number,
  hasAttendance: boolean,
): number {
  if (assigned <= 0 || scheduleHours <= 0) return 0;
  // No recorded attendance means no production. Assignment alone never
  // proves that the worker physically attended a shift.
  if (!hasAttendance) return 0;
  const share = workedHours / scheduleHours;
  if (!Number.isFinite(share) || share <= 0) return 0;
  return Math.min(1, share);
}
