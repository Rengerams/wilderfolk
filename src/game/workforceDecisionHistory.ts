import type { CommuteVerdict } from './commuteReach';
import type { Entity } from './gameTypes';
import { PROFILE_REVISION, bumpRevision } from './entityRevision';

/** A bounded receipt of an actual idle-worker selection, never reconstructed on demand. */
export const MAX_HIRING_ALTERNATIVES = 5;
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

export function hiringCandidateEvidence(id: number, quote: CommuteVerdict, accepted: boolean): HiringCandidateEvidence {
  if (quote.status === 'priced') return { id, route: accepted ? 'reachable' : 'over-limit', travelHours: quote.travelHours, leadHours: quote.leadHours };
  return { id, route: accepted ? 'bootstrap' : quote.status, routeDetail: quote.status === 'pending' ? quote.reason : undefined };
}

/** Reject malformed or unbounded imported evidence; never infer missing records for old saves. */
export function normalizeHiringDecisionReceipt(value: HiringDecisionReceipt | undefined, tickScale = 1): HiringDecisionReceipt | undefined {
  if (!value || !Number.isSafeInteger(value.tick) || value.tick < 0 || !Number.isSafeInteger(value.buildingId) || value.buildingId < 0
    || !Array.isArray(value.alternatives) || value.alternatives.length > MAX_HIRING_ALTERNATIVES) return undefined;
  const valid = (row: HiringCandidateEvidence | undefined) => row && Number.isSafeInteger(row.id) && row.id >= 0
    && ['reachable', 'over-limit', 'unreachable', 'pending', 'bootstrap'].includes(row.route)
    && (row.routeDetail === undefined || ['search-budget', 'node-budget', 'complexity-cap', 'no-grid'].includes(row.routeDetail))
    && (row.fit === undefined || Number.isFinite(row.fit))
    && [row.travelHours, row.leadHours, row.band, row.rankHours, row.skill, row.aptitudeFactor, row.order, row.creditedDays].every(number => number === undefined || (Number.isFinite(number) && number >= 0));
  if (!valid(value.selected) || !value.alternatives.every(valid) || !['reachable', 'bootstrap'].includes(value.selected.route)
    || value.alternatives.some(row => row.id === value.selected.id)
    || ![value.eligible, value.beyondLowerBound, value.prunedByBand, value.checked, value.rejected, value.pending].every(number => Number.isSafeInteger(number) && number >= 0)
    || value.checked + value.prunedByBand + value.beyondLowerBound !== value.eligible || value.pending > value.rejected || value.rejected >= value.checked) return undefined;
  const clean = (row: HiringCandidateEvidence): HiringCandidateEvidence => ({
    id: row.id, route: row.route, travelHours: row.travelHours, leadHours: row.leadHours,
    band: row.band, rankHours: row.rankHours, routeDetail: row.routeDetail, fit: row.fit,
    skill: row.skill, aptitudeFactor: row.aptitudeFactor, order: row.order, creditedDays: row.creditedDays,
  });
  return { tick: value.tick * tickScale, buildingId: value.buildingId, selected: clean(value.selected),
    alternatives: value.alternatives.map(clean), eligible: value.eligible, beyondLowerBound: value.beyondLowerBound,
    prunedByBand: value.prunedByBand, checked: value.checked, rejected: value.rejected, pending: value.pending };
}

/** Replace the historical record only when automatic staffing successfully commits its appointment. */
export function recordHiringDecisionReceipt(worker: Entity, receipt: HiringDecisionReceipt | undefined): void {
  if (!receipt) return;
  worker.hiringDecisionReceipt = receipt;
  bumpRevision(worker, PROFILE_REVISION);
}
