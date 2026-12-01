import { isJobType, type JobType } from './gameTypes';

/** Sole pure trade-skill reader. Unemployment is not a trade; no lazy initialization. */
export function readSkill(entity: { skills?: Partial<Record<JobType, number>> }, job: JobType | null | undefined): number {
  return isJobType(job) ? entity.skills?.[job] ?? 0 : 0;
}
