/** Persisted observed-duty and hiring evidence contracts; no simulation owner dependencies. */
/** Observations made at the attendance owner's actual duty tick, not reconstructed explanations. */
export const MISSED_DUTY_LABELS = {
  'hospital-patient': 'Receiving hospital care',
  'hospital-travel': 'Urgent hospital travel',
  exhausted: 'Medical exhaustion',
  grieving: 'Grieving',
  'threat-nearby': 'Threat nearby',
  eating: 'Meal observed',
  'commuting': 'Work journey in progress',
  'route-pending': 'Route search pending',
  'route-blocked': 'Confirmed blocked approach',
  unknown: 'No witnessed reason',
} as const;
export type MissedDutyReason = keyof typeof MISSED_DUTY_LABELS;
export interface DutyObservationDay {
  day: number;
  scheduledTicks: number;
  witnessedTicks: number;
  missed: Partial<Record<MissedDutyReason, number>>;
}

type HiringRoute = 'reachable' | 'over-limit' | 'unreachable' | 'pending' | 'bootstrap';
export interface HiringCandidateEvidence {
  id: number;
  route: HiringRoute;
  travelHours?: number;
  leadHours?: number;
  band?: number;
  rankHours?: number;
  routeDetail?: 'search-budget' | 'node-budget' | 'complexity-cap' | 'no-grid';
  fit?: number;
  skill?: number;
  aptitudeFactor?: number;
  order?: number;
  creditedDays?: number;
}
export interface HiringDecisionReceipt {
  tick: number;
  buildingId: number;
  selected: HiringCandidateEvidence;
  alternatives: HiringCandidateEvidence[];
  eligible: number;
  beyondLowerBound: number;
  prunedByBand: number;
  checked: number;
  rejected: number;
  pending: number;
}
