import { isJobType, type Entity, type JobType } from '../gameTypes';
import { readSkill } from '../skillRead';
import { JOB_APTITUDE_ACTIVITIES } from '../personality/activityAptitudes';
import { evaluateAptitudeInfluence, type AptitudeReason } from '../personality/traitEvaluation';

/** One read-only vocational projection shared by workforce, skills, training and the inspector. */
export interface WorkerFit {
  readonly skill: number;
  readonly creditedDays: number;
  readonly aptitudeFactor: number;
  /** Skill-equivalent ranking, not a stored or earned skill. */
  readonly selectionScore: number;
  readonly reasons?: readonly AptitudeReason[];
}

export function evaluateWorkerFit(
  person: Pick<Entity, 'genomeV2' | 'skills' | 'careerHistory'>,
  job: JobType | null | undefined,
  includeReasons = false,
): WorkerFit {
  if (!isJobType(job)) return { skill: 0, creditedDays: 0, aptitudeFactor: 1, selectionScore: 0 };
  // Vocational aptitude derives solely from inherited DNA, not acquired marks.
  const influence = evaluateAptitudeInfluence({ genomeV2: person.genomeV2 }, JOB_APTITUDE_ACTIVITIES[job],
    { vocational: true, includeReasons });
  const skill = readSkill(person, job);
  const creditedDays = person.careerHistory?.[job]?.days ?? 0;
  const selectionScore = skill + (influence.factor - 1) * 100;
  if (!includeReasons) return { skill, creditedDays, aptitudeFactor: influence.factor, selectionScore };
  return {
    skill,
    creditedDays,
    aptitudeFactor: influence.factor,
    selectionScore,
    reasons: influence.reasons,
  };
}
