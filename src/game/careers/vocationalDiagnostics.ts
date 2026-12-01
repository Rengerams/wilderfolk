import type { JobType, BuildingType } from '../gameTypes';
import type { ResourceKey } from '../resourceTypes';

export interface VocationalCandidate {
  id: number;
  skill: number;
  creditedDays: number;
  aptitudeFactor: number;
  selectionScore: number;
  commuteBand?: number;
  commuteHours?: number;
  age?: number;
}

export type VocationalDiagnosticEvent =
  | { kind: 'selection'; mode: 'idle' | 'construction' | 'scholar' | 'apprentice'; buildingId: number; job: JobType; selectedId: number; candidates: VocationalCandidate[]; winningBand?: number }
  | { kind: 'assignment'; personId: number; buildingId: number; job: JobType; aptitudeFactor: number; skill: number }
  | { kind: 'transfer'; personId: number; fromBuildingId: number; buildingId: number; job: JobType; aptitudeFactor: number; skill: number }
  | { kind: 'skill-credit'; personId: number; job: JobType; aptitudeFactor: number | null; base: number; before: number; after: number; fixedAward: boolean }
  | { kind: 'skill-decay'; personId: number; job: JobType; before: number; after: number }
  | { kind: 'training-start' | 'training-complete'; personId: number; masterId: number; job: JobType; skill: number; aptitudeFactor: number; masterSkill: number }
  | { kind: 'training-lesson'; personId: number; masterId: number; job: JobType; before: number; after: number; masterSkill: number }
  | { kind: 'training-abort'; personId: number; masterId: number }
  | { kind: 'production-context'; buildingId: number; job: JobType; workedIds: number[]; workedHours: number; skillMultiplier: number; presenceMultiplier: number; fatigueMultiplier: number; totalMultiplier: number }
  | { kind: 'production'; buildingId: number; buildingType: BuildingType; job: JobType | undefined; resource: ResourceKey; requested: number; accepted: number }
  | { kind: 'construction-progress'; buildingId: number; buildingType: BuildingType; before: number; after: number; crew: { id: number; share: number }[] };

export let vocationalDiagnosticSink: ((event: VocationalDiagnosticEvent) => void) | undefined;

/** Opt-in observation only; disabled in normal play, never persisted. */
export function setVocationalDiagnosticSink(sink: typeof vocationalDiagnosticSink): void {
  vocationalDiagnosticSink = sink;
}
