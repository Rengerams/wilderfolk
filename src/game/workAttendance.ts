/**
 * Work attendance: the single factual record of who actually worked, where and in which trade.
 * Physical penalties belong to `simulation/humanPhysiology`; this module owns no needs or fatigue.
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
 * What the current day earned one worker: the ticks a settlement may pay for, the site they belong
 * to, the recorded trade, and the physically witnessed fixed-post share.
 */
export interface WorkdayAttendance {
  /** Payable ticks: a mobile hunter's field shift, or the fixed post's witnessed ticks. */
  ticks: number;
  /** The site those ticks belong to (`-1` mixed, `undefined` none). */
  siteId: number | undefined;
  /** The current-day practiced trade, only when the recorded provenance matches the witnessed site. */
  practicedJob: JobType | undefined;
  /** Ticks physically witnessed at a fixed post — the co-presence fact training reads. */
  presentTicks: number;
  /** Fixed-post site of the witnessed ticks (`undefined` for mobile work or none). */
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
 * The one attendance verdict every consumer reads: production, construction, the workshop forecast,
 * ecology, civic audiences, apprenticeship training, idle-skill protection and career credit.
 *
 * A mobile hunter's shift is the field itself, so its current-day schedule ticks are the payable
 * work. Every other trade is paid only for the ticks verified at its recorded post; ambiguous or
 * mixed provenance earns nothing rather than a guess, and a previous day's hours are never paid.
 */
export function getWorkdayAttendance(
  worker: Pick<Entity, 'schedulePresentTicksToday' | 'schedulePresentSiteIdToday'
    | 'scheduleWorkedTicksToday' | 'scheduleWorkedSiteIdToday' | 'scheduleWorkedJobToday'
    | 'raidDeploymentId'>,
  buildingById: ReadonlyMap<number, Building>,
): WorkdayAttendance {
  // A deployed worker is physically away, even if a legacy save retained stale counters.
  if (worker.raidDeploymentId != null) return NO_ATTENDANCE;

  const workedTicks = worker.scheduleWorkedTicksToday ?? 0;
  const recordedSiteId = worker.scheduleWorkedSiteIdToday;
  const recordedJob = worker.scheduleWorkedJobToday;
  const recordedSite = recordedSiteId == null ? undefined : buildingById.get(recordedSiteId);
  const mobileShift = recordedJob === JobType.Hunter
    && recordedSiteId != null && recordedSiteId >= 0
    && recordedSite?.completed === true
    && recordedSite.type === BuildingType.HuntingSpot;

  if (mobileShift) {
    const ticks = Math.max(0, workedTicks);
    return {
      ticks,
      siteId: ticks > 0 ? recordedSiteId : undefined,
      practicedJob: ticks > 0 && isJobType(recordedJob) ? recordedJob : undefined,
      presentTicks: 0,
      presentSiteId: undefined,
    };
  }

  const presentTicks = Math.max(0, worker.schedulePresentTicksToday ?? 0);
  if (presentTicks <= 0) return NO_ATTENDANCE;
  const presentSiteId = worker.schedulePresentSiteIdToday;
  // A mixed (-1) or missing site cannot be attributed; the day earns nothing.
  if (presentSiteId == null || presentSiteId < 0) return NO_ATTENDANCE;
  // The trade is only known when the recorded shift was worked at the same witnessed site.
  const practicedJob = isJobType(recordedJob) && recordedSiteId === presentSiteId
    ? recordedJob : undefined;
  return { ticks: presentTicks, siteId: presentSiteId, practicedJob, presentTicks, presentSiteId };
}

/**
 * The trade practiced on the completed day, resolved from the one attendance verdict. A previous
 * day's hours must never protect an idle occupation from decay.
 */
export function getPracticedJobForCompletedDay(
  entity: Entity,
  buildingById: ReadonlyMap<number, Building>,
): JobType | undefined {
  return getWorkdayAttendance(entity, buildingById).practicedJob;
}

/** One settled day: what it earned, where, and in which trade. */
export interface SettledWorkAttendance {
  workedHours: number;
  attendedTicks: number;
  attendedSiteId: number | undefined;
  practicedJob: JobType | undefined;
}

/**
 * The one calendar-day settlement of a settler's witnessed work: read the verified current-day
 * verdict, keep the historic last-worked tuple, then clear today's counters. Career credit runs
 * after this, from the returned facts, so a day is paid exactly once from its own evidence.
 */
export function settleDailyWorkAttendance(
  entity: Entity,
  buildingById: ReadonlyMap<number, Building>,
): SettledWorkAttendance {
  const attendance = getWorkdayAttendance(entity, buildingById);
  const workedHours = attendance.ticks / TICKS_PER_HOUR;
  // History keeps the same hours/site/job tuple; absent work leaves no synthetic record.
  entity.scheduleLastWorkedHours = workedHours;
  entity.scheduleLastWorkedSiteId = workedHours > 0 ? (attendance.siteId ?? -1) : undefined;
  entity.scheduleLastWorkedJob = workedHours > 0 ? (attendance.practicedJob ?? null) : undefined;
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
