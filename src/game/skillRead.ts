import { JobType } from './gameTypes';

/** Sole pure trade-skill reader. Unemployment is not a trade; no lazy initialization. */
export function readSkill(entity: { skills?: Partial<Record<JobType, number>> }, job: JobType): number {
  return job === JobType.Settler ? 0 : entity.skills?.[job] ?? 0;
}
