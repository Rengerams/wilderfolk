import type { Building } from '../buildings';
import { BUILDING_JOB_TYPES, JobType, isJobType } from '../gameTypes';
import { HUMAN_ADULT_MIN_AGE } from '../daycycleconstants';
import { isPlayerHumanShiftOwner } from '../playerHuman';
import { PROFILE_REVISION, bumpRevision } from '../entityRevision';

/** Compact, genuine worked shifts. One credit per person, profession and settled day. */
export const MAX_CREDITED_DAYS = 65_535;
export const MAX_CAREER_DAY = 2_147_483_647;
interface CareerJobHistory {
  days: number;
  lastDay: number;
}
export type CareerHistory = Partial<Record<JobType, CareerJobHistory>>;

/** The shift recorder reads only attendance, eligibility and history, not a full entity. */
type CareerWorker = Parameters<typeof isPlayerHumanShiftOwner>[0] & {
  alive: boolean;
  age: number;
  scheduleLastWorkedSiteId?: number | null;
  scheduleLastWorkedJob?: JobType | null;
  careerHistory?: CareerHistory;
};

/** A missing or corrupt legacy record represents no invented previous shifts. */
export function normalizeCareerHistory(raw: unknown): CareerHistory | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  if (Object.keys(raw).filter(key => key !== 'settler' && key !== 'unemployed').length > Object.values(JobType).length) return undefined;
  const out: CareerHistory = {};
  for (const job of Object.values(JobType)) {
    if (job === JobType.Guard) continue;
    const row = (raw as Record<string, unknown>)[job];
    if (row === undefined) continue;
    if (row === null || typeof row !== 'object' || Array.isArray(row)) continue;
    const { days, lastDay } = row as Record<string, unknown>;
    if (!Number.isSafeInteger(days) || (days as number) < 1 || (days as number) > MAX_CREDITED_DAYS
      || !Number.isSafeInteger(lastDay) || (lastDay as number) < 0
      || (lastDay as number) > MAX_CAREER_DAY
      || (days as number) > (lastDay as number) + 1) continue;
    out[job] = { days: days as number, lastDay: lastDay as number };
  }
  return Object.keys(out).length ? out : undefined;
}

/** Sole write path for attended career credits; final-tick attendance settlement supplies observed hours. */
export function recordCareerWork<T extends CareerWorker>(
  worker: T, site: Building | Pick<Building, 'id' | 'type' | 'completed'>, job: JobType, day: number, observedHours: number,
  source: 'settled-shift' | 'construction-receipt' = 'settled-shift',
): boolean {
  if (!isJobType(job) || !isPlayerHumanShiftOwner(worker) || !worker.alive
    || worker.age < HUMAN_ADULT_MIN_AGE) return false;
  if (!Number.isSafeInteger(day) || day < 0 || day > MAX_CAREER_DAY
    || !Number.isFinite(observedHours) || observedHours <= 0) return false;
  if (source === 'construction-receipt') {
    // The construction payer supplies its site snapshot and explicitly witnessed Builder hours.
    if (job !== JobType.Builder || site.completed) return false;
  } else if (worker.scheduleLastWorkedSiteId !== site.id || worker.scheduleLastWorkedJob !== job
    || !site.completed || BUILDING_JOB_TYPES[site.type] !== job) return false;
  const previous = worker.careerHistory?.[job];
  if (previous && (previous.lastDay >= day || previous.days >= MAX_CREDITED_DAYS)) return false;
  const history = worker.careerHistory ?? (worker.careerHistory = {});
  history[job] = { days: (previous?.days ?? 0) + 1, lastDay: day };
  bumpRevision(worker, PROFILE_REVISION);
  return true;
}
