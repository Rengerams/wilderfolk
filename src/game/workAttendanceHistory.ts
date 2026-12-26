import type { Entity } from './gameTypes';
import { getAbsoluteCalendarDay, TICKS_PER_DAY } from './dayCycleClock';
import { bumpRevision, PROFILE_REVISION } from './entityRevision';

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
const MAX_RECORDED_DUTY_DAYS = 7;

/** All samples are bounded to one calendar day, and come only from the actual duty recorder. */
export function recordDutyObservation(entity: Entity, tick: number, reason: MissedDutyReason | undefined): void {
  const day = getAbsoluteCalendarDay(tick);
  let row = entity.dutyObservationToday;
  if (!row || row.day !== day) {
    // If a discontinuous clock jump discarded a partial day, do not mislabel it as settled.
    row = { day, scheduledTicks: 0, witnessedTicks: 0, missed: {} };
    entity.dutyObservationToday = row;
  }
  if (row.scheduledTicks >= TICKS_PER_DAY) return;
  row.scheduledTicks++;
  if (reason === undefined) row.witnessedTicks++;
  else row.missed[reason] = (row.missed[reason] ?? 0) + 1;
}

/** Archive the actual partial/full-day sample once; legacy aggregate attendance is not evidence. */
export function settleDutyObservations(entity: Entity, day: number): void {
  const row = entity.dutyObservationToday;
  entity.dutyObservationToday = undefined;
  if (!row || row.day !== day || row.scheduledTicks === 0) return;
  entity.dutyObservationHistory = [...(entity.dutyObservationHistory ?? []).filter(old => old.day !== day), row]
    .sort((a, b) => a.day - b.day).slice(-MAX_RECORDED_DUTY_DAYS);
  bumpRevision(entity, PROFILE_REVISION);
}

/** Validate without inventing unknown evidence, trusting unbounded imported dictionaries, or inferring causes. */
export function normalizeDutyObservationDay(value: unknown, tickScale = 1): DutyObservationDay | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const raw = value as DutyObservationDay;
  if (!Number.isSafeInteger(raw.day) || raw.day < 0 || !Number.isSafeInteger(raw.scheduledTicks)
    || raw.scheduledTicks <= 0 || raw.scheduledTicks * tickScale > TICKS_PER_DAY
    || !Number.isSafeInteger(raw.witnessedTicks) || raw.witnessedTicks < 0 || raw.witnessedTicks > raw.scheduledTicks
    || !raw.missed || typeof raw.missed !== 'object' || Array.isArray(raw.missed)) return undefined;
  const missed: DutyObservationDay['missed'] = {};
  let total = 0;
  for (const [key, count] of Object.entries(raw.missed)) {
    if (!Object.hasOwn(MISSED_DUTY_LABELS, key) || !Number.isSafeInteger(count) || count <= 0) return undefined;
    missed[key as MissedDutyReason] = count * tickScale;
    total += count;
  }
  if (total + raw.witnessedTicks !== raw.scheduledTicks) return undefined;
  return { day: raw.day, scheduledTicks: raw.scheduledTicks * tickScale, witnessedTicks: raw.witnessedTicks * tickScale, missed };
}

export function normalizeDutyObservationHistory(value: unknown, tickScale = 1): DutyObservationDay[] | undefined {
  if (!Array.isArray(value) || value.length > MAX_RECORDED_DUTY_DAYS) return undefined;
  const rows = new Map<number, DutyObservationDay>();
  for (const row of value) {
    const valid = normalizeDutyObservationDay(row, tickScale);
    if (valid) rows.set(valid.day, valid);
  }
  return [...rows.values()].sort((a, b) => a.day - b.day);
}
