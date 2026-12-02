/** Deterministic round-the-clock hospital shifts, rotated by day and posted doctor ID. */
import type { Building } from './gameTypes';
import { TICKS_PER_DAY, TICKS_PER_HOUR, getAbsoluteCalendarDay } from './dayCycleClock';

export const HOSPITAL_SHIFT_HOURS = 8;
const HOSPITAL_SHIFTS_PER_DAY = 3;

/** One source for shift windows used by the roster and the inspector. */
export const HOSPITAL_SHIFT_WINDOWS = Array.from({ length: HOSPITAL_SHIFTS_PER_DAY }, (_, slot) => ({
  startHour: slot * HOSPITAL_SHIFT_HOURS,
  endHour: (slot + 1) * HOSPITAL_SHIFT_HOURS,
  label: (['Night', 'Day', 'Evening'] as const)[slot] ?? `Shift ${slot + 1}`,
}));

export interface HospitalDoctorShift {
  doctorId: number;
  startHour: number;
  endHour: number;
}

/** An absolute hospital duty interval; `endTick` is exclusive. */
export interface HospitalDutyWindow {
  startTick: number;
  endTick: number;
}

/** Return a deterministic daily roster; with fewer than 3 doctors some shifts stay empty. */
export function hospitalDoctorRoster(hospital: Pick<Building, 'occupants'>, day: number): HospitalDoctorShift[] {
  const posted = hospital.occupants;
  if (!posted.length) return [];
  const used = Math.min(posted.length, HOSPITAL_SHIFTS_PER_DAY);
  const out: HospitalDoctorShift[] = [];
  for (let slot = 0; slot < used; slot++) {
    const index = ((day * HOSPITAL_SHIFTS_PER_DAY + slot) % posted.length + posted.length) % posted.length;
    const window = HOSPITAL_SHIFT_WINDOWS[slot];
    out.push({ doctorId: posted[index], startHour: window.startHour, endHour: window.endHour });
  }
  return out;
}

/** Compute a doctor's shift slot without allocating a roster. */
function hospitalDoctorSlotForDay(
  hospital: Pick<Building, 'occupants'>,
  day: number,
  doctorId: number,
): number {
  const posted = hospital.occupants;
  const index = posted.indexOf(doctorId);
  if (index < 0) return -1;
  const slot = ((index - day * HOSPITAL_SHIFTS_PER_DAY) % posted.length + posted.length) % posted.length;
  return slot < HOSPITAL_SHIFTS_PER_DAY ? slot : -1;
}

/** The single individual slot projection for one calendar day, derived from the roster rule. */
export function doctorHospitalShift(
  hospital: Pick<Building, 'occupants'>,
  tick: number,
  doctorId: number,
): HospitalDoctorShift | undefined {
  const slot = hospitalDoctorSlotForDay(hospital, getAbsoluteCalendarDay(tick), doctorId);
  if (slot < 0) return undefined;
  const window = HOSPITAL_SHIFT_WINDOWS[slot];
  return { doctorId, startHour: window.startHour, endHour: window.endHour };
}

/**
 * The doctor's actual absolute duty: the current shift (if the tick falls inside it) and, when
 * requested, the next strictly future shift. Current-only lookup reads today's slot and nothing else;
 * the opt-in lookahead searches the bounded roster cycle rather than assuming tomorrow is enough.
 */
export function doctorHospitalDuty(
  hospital: Pick<Building, 'occupants'>,
  tick: number,
  doctorId: number,
  includeUpcoming = false,
): { current: HospitalDutyWindow | null; upcoming?: HospitalDutyWindow | null } {
  const dayStart = getAbsoluteCalendarDay(tick) * TICKS_PER_DAY;
  const today = doctorHospitalShift(hospital, dayStart, doctorId);
  const todayWindow = today
    ? {
      startTick: dayStart + today.startHour * TICKS_PER_HOUR,
      endTick: dayStart + today.endHour * TICKS_PER_HOUR,
    }
    : null;
  const current = todayWindow != null && tick >= todayWindow.startTick && tick < todayWindow.endTick
    ? todayWindow
    : null;
  if (!includeUpcoming) return { current };

  for (let offset = 0; offset <= 8; offset++) {
    const shift = doctorHospitalShift(hospital, dayStart + offset * TICKS_PER_DAY, doctorId);
    if (!shift) continue;
    const startTick = dayStart + offset * TICKS_PER_DAY + shift.startHour * TICKS_PER_HOUR;
    if (startTick > tick) {
      return {
        current,
        upcoming: {
          startTick,
          endTick: startTick + (shift.endHour - shift.startHour) * TICKS_PER_HOUR,
        },
      };
    }
  }
  return { current, upcoming: null };
}

export function hospitalCoverageSummary(hospital: Pick<Building, 'occupants'>): string {
  const staffed = Math.min(hospital.occupants.length, HOSPITAL_SHIFTS_PER_DAY);
  return staffed === HOSPITAL_SHIFTS_PER_DAY
    ? `24-hour coverage scheduled: ${HOSPITAL_SHIFTS_PER_DAY} × ${HOSPITAL_SHIFT_HOURS}-hour shifts, including weekends.`
    : `Coverage: ${staffed} of ${HOSPITAL_SHIFTS_PER_DAY} daily shifts. Assign at least ${HOSPITAL_SHIFTS_PER_DAY} doctors for 24-hour care.`;
}
