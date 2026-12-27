import { recordDutyObservation, settleDutyObservations } from './workAttendanceHistory';
import type { MissedDutyReason } from './workObservationTypes';
import type { Building, Entity, WorkAttendanceSegment } from './gameTypes';
import { BUILDING_JOB_TYPES, JobType, isJobType } from './gameTypes';
import { TICKS_PER_DAY, TICKS_PER_HOUR } from './dayCycleClock';
import { isPlayerHuman, isPlayerHumanShiftOwner } from './playerHuman';
import { HUMAN_ADULT_MIN_AGE } from './daycycleconstants';

function validSiteId(id: unknown): id is number {
  return typeof id === 'number' && Number.isSafeInteger(id) && id >= 0;
}

function attendanceTicks(value: unknown): number | undefined {
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) return undefined;
  return value >= 0 && value <= TICKS_PER_DAY ? value : undefined;
}

/** Preserve valid facts from disk; an impossible modern day must not fall back to legacy totals. */
export function normalizeSavedWorkSegments(value: unknown, tickScale = 1): WorkAttendanceSegment[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.length > TICKS_PER_DAY) return [];
  let totalScheduled = 0;
  let totalWitnessed = 0;
  const rows: WorkAttendanceSegment[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') continue;
    const row = raw as Record<string, unknown>;
    const { siteId, job } = row;
    const scheduled = attendanceTicks(row.scheduledTicks);
    const witnessed = attendanceTicks(row.witnessedTicks);
    const fixedPost = attendanceTicks(row.fixedPostTicks);
    if (!validSiteId(siteId) || (job !== null && !isJobType(job))
      || scheduled === undefined || witnessed === undefined || fixedPost === undefined) continue;
    const scheduledTicks = scheduled * tickScale;
    const witnessedTicks = witnessed * tickScale;
    const fixedPostTicks = fixedPost * tickScale;
    if (scheduledTicks > TICKS_PER_DAY || witnessedTicks > TICKS_PER_DAY || fixedPostTicks > TICKS_PER_DAY) return [];
    if (fixedPostTicks > witnessedTicks) continue;
    totalScheduled += scheduledTicks;
    totalWitnessed += witnessedTicks;
    if (totalScheduled > TICKS_PER_DAY || totalWitnessed > TICKS_PER_DAY) return [];
    rows.push({ siteId, job, scheduledTicks, witnessedTicks, fixedPostTicks });
  }
  return rows;
}

/** Validate a snapshot at a trusted timeline resolution without inferring any work. */
export function isWorkAttendanceSnapshotValid(entity: Entity, ticksPerDay = TICKS_PER_DAY): boolean {
  const rows = entity.scheduleWorkSegmentsToday;
  if (rows !== undefined) return Array.isArray(rows) && normalizeSavedWorkSegments(rows)?.length === rows.length;
  for (const raw of [entity.scheduleWorkedTicksToday, entity.schedulePresentTicksToday]) {
    if (raw === undefined) continue;
    const ticks = attendanceTicks(raw);
    if (ticks === undefined || ticks > ticksPerDay) return false;
  }
  return true;
}

/** Recover only provable current-day facts from a pre-segment save or fixture. */
function legacyWorkSegments(entity: Entity): WorkAttendanceSegment[] {
  const scheduled = attendanceTicks(entity.scheduleWorkedTicksToday ?? 0);
  const witnessed = attendanceTicks(entity.schedulePresentTicksToday ?? 0);
  if (scheduled === undefined || witnessed === undefined) return [];
  const scheduledSite = entity.scheduleWorkedSiteIdToday;
  const presentSite = entity.schedulePresentSiteIdToday;
  if (scheduledSite === -1 || presentSite === -1) return [];
  const job = isJobType(entity.scheduleWorkedJobToday) ? entity.scheduleWorkedJobToday : null;
  const rows: WorkAttendanceSegment[] = [];
  if (validSiteId(scheduledSite) && scheduled > 0) {
    const present = presentSite === scheduledSite ? witnessed : 0;
    rows.push({ siteId: scheduledSite, job, scheduledTicks: scheduled,
      witnessedTicks: present, fixedPostTicks: present });
  }
  if (validSiteId(presentSite) && witnessed > 0 && (presentSite !== scheduledSite || scheduled === 0)) {
    rows.push({ siteId: presentSite, job: null, scheduledTicks: 0,
      witnessedTicks: witnessed, fixedPostTicks: witnessed });
  }
  return rows;
}

/** The one current-day ledger. Legacy aggregate counters are read only before its first sample. */
function ensureWorkSegments(entity: Entity): WorkAttendanceSegment[] {
  return entity.scheduleWorkSegmentsToday ?? (entity.scheduleWorkSegmentsToday = legacyWorkSegments(entity));
}

function attendanceRecorderEligible(entity: Entity, step: number): boolean {
  return entity.alive && isPlayerHuman(entity) && entity.age >= HUMAN_ADULT_MIN_AGE
    && entity.prisonBuildingId == null && entity.raidDeploymentId == null
    && Number.isSafeInteger(step) && step > 0;
}

/** Credit scheduled work and retain its exact site/job even when assignment changes mid-day. */
export function recordScheduleWorkTick(
  entity: Entity,
  step = 1,
  siteId = entity.workerBuildingId ?? -1,
  job: JobType | null = entity.job ?? null,
): void {
  if (!attendanceRecorderEligible(entity, step)) return;
  const rows = ensureWorkSegments(entity);
  const priorTicks = entity.scheduleWorkedTicksToday ?? 0;
  if (priorTicks === 0) {
    entity.scheduleWorkedSiteIdToday = siteId;
    entity.scheduleWorkedJobToday = job;
  } else {
    if (entity.scheduleWorkedSiteIdToday !== siteId) entity.scheduleWorkedSiteIdToday = -1;
    if (entity.scheduleWorkedJobToday !== job) entity.scheduleWorkedJobToday = null;
  }
  entity.scheduleWorkedTicksToday = priorTicks + step;
  if (!validSiteId(siteId)) return;
  const last = rows[rows.length - 1];
  if (last && last.siteId === siteId && last.job === job) last.scheduledTicks += step;
  else rows.push({ siteId, job, scheduledTicks: step, witnessedTicks: 0, fixedPostTicks: 0 });
}

/** Same eligibility gate as both attendance recorders. No viewport-dependent observations. */
export function recordObservedDutyTick(entity: Entity, tick: number, reason: MissedDutyReason | undefined): void {
  if (attendanceRecorderEligible(entity, 1)) recordDutyObservation(entity, tick, reason);
}

/** Credit witnessed work; only literal post presence is eligible for fixed-post training. */
export function recordPresentWorkTick(
  entity: Entity,
  step = 1,
  siteId = entity.workerBuildingId ?? -1,
  presence: 'post' | 'field' | 'patrol' = 'post',
): void {
  if (!attendanceRecorderEligible(entity, step)) return;
  const rows = ensureWorkSegments(entity);
  const priorTicks = entity.schedulePresentTicksToday ?? 0;
  if (priorTicks === 0) entity.schedulePresentSiteIdToday = siteId;
  else if (entity.schedulePresentSiteIdToday !== siteId) entity.schedulePresentSiteIdToday = -1;
  entity.schedulePresentTicksToday = priorTicks + step;
  if (!validSiteId(siteId)) return;
  const last = rows[rows.length - 1];
  const row = last?.siteId === siteId ? last : {
    siteId, job: null, scheduledTicks: 0, witnessedTicks: 0, fixedPostTicks: 0,
  };
  if (row !== last) rows.push(row);
  row.witnessedTicks += step;
  if (presence === 'post') row.fixedPostTicks += step;
}

interface WorkdayAttendanceEntry {
  siteId: number;
  job: JobType | undefined;
  ticks: number;
  fixedPostTicks: number;
}

export interface WorkdayAttendance {
  ticks: number;
  siteId: number | undefined;
  practicedJob: JobType | undefined;
  entries: readonly WorkdayAttendanceEntry[];
}

/** One read-only current-day verdict; a historical tuple is never payable attendance. */
export function getWorkdayAttendance(
  worker: Entity,
  buildingById: ReadonlyMap<number, Building>,
): WorkdayAttendance {
  const empty: WorkdayAttendance = { ticks: 0, siteId: undefined, practicedJob: undefined, entries: [] };
  if (!worker.alive || worker.age < HUMAN_ADULT_MIN_AGE || !isPlayerHumanShiftOwner(worker)
    || (worker.scheduleWorkSegmentsToday == null
      && (worker.prisonBuildingId != null || worker.raidDeploymentId != null))) return empty;
  const rows = worker.scheduleWorkSegmentsToday ?? legacyWorkSegments(worker);
  const entries: WorkdayAttendanceEntry[] = [];
  for (const row of rows) {
    const site = buildingById.get(row.siteId);
    if (!site) continue;
    const job = isJobType(row.job) ? row.job : undefined;
    const expectedJob = site.completed ? BUILDING_JOB_TYPES[site.type] : JobType.Builder;
    if (job != null && job !== expectedJob && job !== JobType.Builder) continue;
    const ticks = attendanceTicks(row.witnessedTicks) ?? 0;
    if (ticks <= 0) continue;
    const fixedPostTicks = Math.min(ticks, attendanceTicks(row.fixedPostTicks) ?? 0);
    const previous = entries.find(entry => entry.siteId === site.id && entry.job === job);
    if (previous) {
      previous.ticks = Math.min(TICKS_PER_DAY, previous.ticks + ticks);
      previous.fixedPostTicks = Math.min(previous.ticks, previous.fixedPostTicks + fixedPostTicks);
    } else entries.push({ siteId: site.id, job, ticks, fixedPostTicks });
  }
  if (!entries.length) return empty;
  const ticks = Math.min(TICKS_PER_DAY, entries.reduce((sum, entry) => sum + entry.ticks, 0));
  const siteId = entries.every(entry => entry.siteId === entries[0].siteId) ? entries[0].siteId : undefined;
  const job = entries[0].job;
  // Preserve the career owner's mixed-site/job policy even though production can use exact segments.
  const practicedJob = siteId !== undefined && job !== undefined
    && entries.every(entry => entry.job === job)
    && worker.scheduleWorkedSiteIdToday !== -1
    && worker.scheduleWorkedJobToday !== null ? job : undefined;
  return { ticks, siteId, practicedJob, entries };
}

/** Snapshot only qualified work, then clear the completed day's counters together. */
export function settleDailyWorkAttendance(
  entity: Entity,
  buildingById: ReadonlyMap<number, Building>,
  preserveIdleHistory = false,
  observedDay?: number,
): { workedHours: number; attendedTicks: number; attendedSiteId: number | undefined; practicedJob: JobType | undefined } {
  const attendance = getWorkdayAttendance(entity, buildingById);
  const workedHours = attendance.ticks / TICKS_PER_HOUR;
  if (workedHours > 0 || !preserveIdleHistory) {
    entity.scheduleLastWorkedHours = workedHours;
    entity.scheduleLastWorkedSiteId = workedHours > 0 ? (attendance.siteId ?? -1) : undefined;
    entity.scheduleLastWorkedJob = workedHours > 0 ? (attendance.practicedJob ?? null) : undefined;
  }
  entity.scheduleWorkedSiteIdToday = undefined;
  entity.scheduleWorkedJobToday = undefined;
  entity.scheduleWorkedTicksToday = 0;
  entity.schedulePresentSiteIdToday = undefined;
  entity.schedulePresentTicksToday = 0;
  entity.scheduleWorkSegmentsToday = undefined;
  if (observedDay !== undefined) settleDutyObservations(entity, observedDay);
  return { workedHours, attendedTicks: attendance.ticks,
    attendedSiteId: attendance.siteId, practicedJob: attendance.practicedJob };
}

/** The share of a configured workplace window the crew actually put in. */
export function getWorkplacePresenceShare(
  workedHours: number,
  assigned: number,
  scheduleHours: number,
  hasAttendance: boolean,
): number {
  if (assigned <= 0 || scheduleHours <= 0 || !hasAttendance) return 0;
  const share = workedHours / scheduleHours;
  return Number.isFinite(share) && share > 0 ? Math.min(1, share) : 0;
}
