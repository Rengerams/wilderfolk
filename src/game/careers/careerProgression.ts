import { JobType, isJobType, type Entity } from '../gameTypes';
import { readSkill } from '../skillRead';
import { MAX_CAREER_DAY, type CareerHistory } from './careerHistory';

export type CareerTier = 'practiced' | 'experienced' | 'master';
interface CareerMilestone {
  tier?: CareerTier;
  tierAtDay?: number;
  trainedAtDay?: number;
}
export type CareerMilestones = Partial<Record<JobType, CareerMilestone>>;

/** Only the fields this career milestone updater mutates. */
interface CareerProgressionCarrier {
  careerMilestones?: CareerMilestones;
  careerHistory?: CareerHistory;
}

/** Work thresholds grant descriptive history, never a skill or staffing advantage. */
export const CAREER_TIER_DAYS = { practiced: 15, experienced: 60, master: 180 } as const;

/** Player-facing name of each descriptive tier above. */
export const CAREER_TIER_LABELS: Readonly<Record<CareerTier, string>> = {
  practiced: 'Practiced',
  experienced: 'Experienced',
  master: 'Master',
};

// Specialisation uses actual trade history plus maintained skill; never a new saved counter.
export const CAREER_SPECIALIZATION = { days: 240, skill: 75, outputFactor: 1.10, serviceFactor: 1.10 } as const;

const SPECIALIST_TITLES: Readonly<Partial<Record<JobType, string>>> = {
  [JobType.Farmer]: 'Agricultural specialist',
  [JobType.Lumberjack]: 'Forestry specialist',
  [JobType.Miner]: 'Extraction specialist',
  [JobType.Fisher]: 'Fisheries specialist',
  [JobType.Hunter]: 'Hunting specialist',
  [JobType.Merchant]: 'Commerce specialist',
  [JobType.Blacksmith]: 'Metalworking specialist',
  [JobType.Builder]: 'Construction specialist',
};

const SERVICE_SPECIALISTS: Readonly<Partial<Record<JobType, { title: string; label: string }>>> = {
  [JobType.Doctor]: { title: 'Medical specialist', label: 'treatment stamina recovery' },
  [JobType.Official]: { title: 'Civic specialist', label: 'petitioner comfort' },
  [JobType.Teacher]: { title: 'Teaching specialist', label: 'classroom learning' },
};

interface CareerSpecialization {
  readonly title: string;
  readonly active: boolean;
  readonly outputFactor: number;
  readonly service?: { readonly label: string; readonly factor: number };
}

/** A qualifying trade has one real benefit; service jobs never receive an industrial output multiplier. */
export function getCareerSpecialization(
  job: JobType, creditedDays: number, currentSkill: number,
): CareerSpecialization | undefined {
  const title = SPECIALIST_TITLES[job];
  const service = SERVICE_SPECIALISTS[job];
  if (!title && !service) return undefined;
  const active = Number.isSafeInteger(creditedDays) && creditedDays >= CAREER_SPECIALIZATION.days
    && Number.isFinite(currentSkill) && currentSkill >= CAREER_SPECIALIZATION.skill;
  if (title) return { title, active, outputFactor: active ? CAREER_SPECIALIZATION.outputFactor : 1 };
  if (!service) return undefined;
  return { title: service.title, active, outputFactor: 1, service: { label: service.label, factor: active ? CAREER_SPECIALIZATION.serviceFactor : 1 } };
}

/** The service owner must establish actual attendance before consuming this read-only factor. */
export function careerServiceFactor(
  person: Pick<Entity, 'careerHistory' | 'skills'>, job: JobType,
): number {
  return getCareerSpecialization(job, person.careerHistory?.[job]?.days ?? 0, readSkill(person, job))?.service?.factor ?? 1;
}

export function normalizeCareerMilestones(raw: unknown, history?: CareerHistory): CareerMilestones | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  if (Object.keys(raw).filter(key => key !== 'settler' && key !== 'unemployed').length > Object.values(JobType).length) return undefined;
  const out: CareerMilestones = {};
  for (const job of Object.values(JobType)) {
    if (job === JobType.Guard) continue;
    const row = (raw as Record<string, unknown>)[job];
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    const item = row as Record<string, unknown>;
    const trained = item.trainedAtDay;
    const tier = item.tier;
    const tierDay = item.tierAtDay;
    const validDay = (v: unknown): v is number =>
      typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= MAX_CAREER_DAY;
    const milestone: CareerMilestone = {};
    if (validDay(trained)) milestone.trainedAtDay = trained;
    if ((tier === 'practiced' || tier === 'experienced' || tier === 'master')
      && validDay(tierDay) && (history?.[job]?.days ?? 0) >= CAREER_TIER_DAYS[tier]) {
      milestone.tier = tier;
      milestone.tierAtDay = tierDay;
    }
    if (Object.keys(milestone).length) out[job] = milestone;
  }
  return Object.keys(out).length ? out : undefined;
}

/** Only a genuine credited shift or actual apprenticeship completion may advance milestones. */
export function advanceCareerProgression(
  person: CareerProgressionCarrier, job: JobType, day: number, source: 'work' | 'training',
): boolean {
  if (!isJobType(job) || !Number.isSafeInteger(day) || day < 0 || day > MAX_CAREER_DAY) return false;
  const previous = person.careerMilestones?.[job];
  if (source === 'training') {
    if (previous?.trainedAtDay !== undefined) return false;
    const milestones = person.careerMilestones ?? (person.careerMilestones = {});
    milestones[job] = { ...previous, trainedAtDay: day };
    return true;
  }
  const days = person.careerHistory?.[job]?.days ?? 0;
  const tier: CareerTier | undefined = days >= CAREER_TIER_DAYS.master ? 'master'
    : days >= CAREER_TIER_DAYS.experienced ? 'experienced'
    : days >= CAREER_TIER_DAYS.practiced ? 'practiced' : undefined;
  if (!tier || previous?.tier === tier) return false;
  const milestones = person.careerMilestones ?? (person.careerMilestones = {});
  milestones[job] = { ...previous, tier, tierAtDay: day };
  return true;
}
