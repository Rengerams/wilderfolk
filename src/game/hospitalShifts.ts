/**
 * Deterministic round-the-clock hospital shifts.
 *
 * One owner commits an identity-based rota per calendar day: the daily plan is written once at the
 * simulation boundary before realtime (including midnight and cold starts) and only its not-yet-started slots
 * may be reconciled when the roster changes. Started slots stay committed, so a transfer, death or
 * reordering can never move an already-started shift or schedule an unsafe replacement.
 */
import type { Building, Entity, WorldState } from './gameTypes';
import { BuildingType, JobType } from './gameTypes';
import { TICKS_PER_DAY, TICKS_PER_HOUR, getAbsoluteCalendarDay } from './dayCycleClock';
import { ensureEntityByIdMap } from './entityIndex';
import { isPlayerHuman } from './playerHuman';
import { isImprisoned } from './housingModel';
import { HUMAN_ADULT_MIN_AGE } from './daycycleconstants';

export const HOSPITAL_SHIFT_HOURS = 8;
const HOSPITAL_SHIFTS_PER_DAY = 3;
/** D1: at least eight hours between committed shifts, even across hospitals and day boundaries. */
export const HOSPITAL_MIN_REST_HOURS = 8;
const HOSPITAL_REST_TICKS = HOSPITAL_MIN_REST_HOURS * TICKS_PER_HOUR;
const HOSPITAL_SHIFT_TICKS = HOSPITAL_SHIFT_HOURS * TICKS_PER_HOUR;

const blockedVacancies = new WeakMap<Building, { plan: Building['hospitalDutyPlan']; inputsBySlot: string[] }>();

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

/** The stable roster without duplicate occupant ids, in roster order. */
function uniqueRoster(occupants: readonly number[]): number[] {
  const seen = new Set<number>();
  const out: number[] = [];
  for (const id of occupants) {
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

/** The absolute window of one coverage slot on one absolute calendar day. */
export function hospitalDutyWindow(day: number, slot: number): HospitalDutyWindow {
  const window = HOSPITAL_SHIFT_WINDOWS[slot];
  const dayStart = day * TICKS_PER_DAY;
  return {
    startTick: dayStart + window.startHour * TICKS_PER_HOUR,
    endTick: dayStart + window.endHour * TICKS_PER_HOUR,
  };
}

/** A stored plan is authoritative only for the day it was committed for; anything else is stale. */
function planFor(hospital: Pick<Building, 'hospitalDutyPlan'>, day: number) {
  const plan = hospital.hospitalDutyPlan;
  if (!plan || plan.day !== day || !Array.isArray(plan.slots)
    || plan.slots.length !== HOSPITAL_SHIFTS_PER_DAY) return null;
  for (let slot = 0; slot < plan.slots.length; slot++) {
    const id = plan.slots[slot];
    if (id !== null && (!Number.isSafeInteger(id) || id < 0 || plan.slots.indexOf(id) !== slot)) return null;
  }
  return plan;
}

/** A valid commitment names one complete shift on its declared calendar day. */
function isDutyInterval(commitment: Entity['hospitalDutyCommitment']): boolean {
  if (!commitment || !Number.isSafeInteger(commitment.day) || commitment.day < 0
    || !Number.isSafeInteger(commitment.hospitalId) || commitment.hospitalId < 0
    || !Number.isSafeInteger(commitment.startTick)) return false;
  const offset = commitment.startTick - commitment.day * TICKS_PER_DAY;
  return offset >= 0 && offset < TICKS_PER_DAY && offset % HOSPITAL_SHIFT_TICKS === 0
    && commitment.endTick === commitment.startTick + HOSPITAL_SHIFT_TICKS;
}

function commitmentOf(doctor: Entity) {
  const commitment = doctor.hospitalDutyCommitment;
  return commitment && isDutyInterval(commitment) ? commitment : undefined;
}

/** Identify the doctor-side receipt for the ward's exact slot. */
function ownsHospitalSlot(
  commitment: Entity['hospitalDutyCommitment'],
  hospitalId: number,
  day: number,
  window: HospitalDutyWindow,
): boolean {
  return commitment != null && commitment.day === day && commitment.hospitalId === hospitalId
    && commitment.startTick === window.startTick && commitment.endTick === window.endTick;
}

function hasValidPreviousDuty(commitment: NonNullable<Entity['hospitalDutyCommitment']>): boolean {
  const prior = commitment.previous;
  return prior === undefined || (isDutyInterval(prior) && prior.day < commitment.day
    && prior.endTick + HOSPITAL_REST_TICKS <= commitment.startTick);
}

function isHospitalRestDeadline(restUntil: number, tick: number): boolean {
  return Number.isSafeInteger(restUntil) && restUntil >= 0 && restUntil <= tick + HOSPITAL_REST_TICKS;
}

/** Validate live receipts without rewriting commitments or imposing a save-only rest delay. */
export function hasValidHospitalDutySnapshot(state: WorldState): boolean {
  const day = getAbsoluteCalendarDay(state.tick);
  for (const hospital of state.buildings) {
    const plan = hospital.hospitalDutyPlan;
    if (plan === undefined) continue;
    if (!plan || hospital.type !== BuildingType.Hospital || !hospital.completed
      || !Number.isSafeInteger(plan.day) || plan.day < 0 || plan.day > day || !planFor(hospital, plan.day)) return false;
  }
  for (const entity of state.entities) {
    const commitment = entity.hospitalDutyCommitment;
    if (commitment !== undefined && (!commitment || !isDutyInterval(commitment) || commitment.day > day
      || !hasValidPreviousDuty(commitment))) return false;
    const restUntil = entity.hospitalDutyRestUntilTick;
    if (restUntil !== undefined && !isHospitalRestDeadline(restUntil, state.tick)) return false;
  }
  return true;
}

/** Validate save data before snapshotting it and reserve rest when prior duty is unknown. */
export function repairHospitalDutyOnLoad(state: WorldState): void {
  const hospitals = new Map<number, Building>();
  const day = getAbsoluteCalendarDay(state.tick);
  for (const hospital of state.buildings) {
    if (hospital.type !== BuildingType.Hospital || !hospital.completed) {
      delete hospital.hospitalDutyPlan;
      continue;
    }
    const planDay = hospital.hospitalDutyPlan?.day;
    if (planDay !== day || !planFor(hospital, day)) delete hospital.hospitalDutyPlan;
    hospitals.set(hospital.id, hospital);
  }
  const entities = new Map<number, Entity>();
  for (const doctor of state.entities) {
    entities.set(doctor.id, doctor);
    const commitment = commitmentOf(doctor);
    if (!commitment || commitment.day > day) delete doctor.hospitalDutyCommitment;
    else if (!hasValidPreviousDuty(commitment)) {
      delete commitment.previous;
    }
    const restUntil = doctor.hospitalDutyRestUntilTick;
    if (restUntil !== undefined && !isHospitalRestDeadline(restUntil, state.tick)) {
      delete doctor.hospitalDutyRestUntilTick;
    }
    const hospital = hospitals.get(doctor.workerBuildingId ?? -1);
    if (hospital && !hospital.hospitalDutyPlan && !doctor.hospitalDutyCommitment
      && doctor.hospitalDutyRestUntilTick == null && doctor.job === JobType.Doctor) {
      doctor.hospitalDutyRestUntilTick = state.tick + HOSPITAL_REST_TICKS;
    }
  }
  for (const hospital of hospitals.values()) {
    const plan = hospital.hospitalDutyPlan;
    if (!plan) continue;
    for (let slot = 0; slot < plan.slots.length; slot++) {
      const id = plan.slots[slot];
      if (id == null) continue;
      const doctor = entities.get(id);
      const window = hospitalDutyWindow(day, slot);
      if (doctor && ownsHospitalSlot(commitmentOf(doctor), hospital.id, day, window)) continue;
      plan.slots[slot] = null;
      if (doctor && window.startTick <= state.tick && state.tick < window.endTick + HOSPITAL_REST_TICKS) {
        doctor.hospitalDutyRestUntilTick = state.tick + HOSPITAL_REST_TICKS;
      }
    }
  }
}

/** A living assigned player doctor of this hospital who is not jailed or deployed. */
function isEligibleHospitalDoctor(hospital: Building, doctor: Entity | undefined): doctor is Entity {
  return hospital.type === BuildingType.Hospital && hospital.completed && doctor != null
    && doctor.alive && !doctor.isJuvenile && doctor.age >= HUMAN_ADULT_MIN_AGE
    && doctor.job === JobType.Doctor
    && isPlayerHuman(doctor)
    && doctor.workerBuildingId === hospital.id
    && !isImprisoned(doctor)
    && doctor.raidDeploymentId == null
    && hospital.occupants.includes(doctor.id);
}

/** D1: at most one committed shift per calendar day and at least eight hours between shifts. */
function isRestedFor(doctor: Entity, day: number, startTick: number, nowTick: number, projectedEnd?: number): boolean {
  if (startTick < (doctor.hospitalDutyRestUntilTick ?? 0)) return false;
  if (projectedEnd !== undefined) return projectedEnd + HOSPITAL_REST_TICKS <= startTick;
  const reservation = commitmentOf(doctor);
  // This owner reconciles before the current tick samples duty, so an exact-start reservation is still unstarted.
  const last = reservation && reservation.startTick >= nowTick && reservation.hospitalId !== doctor.workerBuildingId
    ? reservation.previous : reservation;
  if (!last) return true;
  if (last.day === day) return false;
  return last.endTick + HOSPITAL_REST_TICKS <= startTick;
}

/**
 * The stable +1 preference for one slot, falling back through the roster to the next eligible rested
 * doctor. Returns `undefined` when nobody is safe, leaving the slot genuinely uncovered.
 */
function pickDoctorForSlot(
  state: WorldState,
  hospital: Building,
  day: number,
  slot: number,
  slots: readonly (number | null)[],
  projectedEnds?: ReadonlyMap<number, number>,
): Entity | undefined {
  const entities = ensureEntityByIdMap(state);
  const roster = uniqueRoster(hospital.occupants).filter(id => isEligibleHospitalDoctor(hospital, entities.get(id)));
  const window = hospitalDutyWindow(day, slot);
  const startTick = window.startTick;
  if (day === getAbsoluteCalendarDay(state.tick)) {
    for (const id of roster) {
      const doctor = entities.get(id);
      if (doctor && !slots.includes(id) && ownsHospitalSlot(commitmentOf(doctor), hospital.id, day, window)) return doctor;
    }
  }
  if (startTick < state.tick) return undefined;
  const size = roster.length;
  if (!size || slot >= Math.min(size, HOSPITAL_SHIFTS_PER_DAY)) return undefined;
  const preferred = ((day + slot) % size + size) % size;
  for (let step = 0; step < size; step++) {
    const id = roster[(preferred + step) % size];
    if (slots.includes(id)) continue;
    const doctor = entities.get(id);
    if (!isEligibleHospitalDoctor(hospital, doctor)) continue;
    if (!isRestedFor(doctor, day, startTick, state.tick, projectedEnds?.get(id))) continue;
    return doctor;
  }
  return undefined;
}

/** Commit the slot to the doctor so rest and one-shift-per-day survive roster changes. */
function commitSlot(doctor: Entity, hospital: Building, day: number, slot: number): void {
  const window = hospitalDutyWindow(day, slot);
  const last = commitmentOf(doctor);
  if (ownsHospitalSlot(last, hospital.id, day, window)) return;
  const previous = last && last.day < day ? { day: last.day, hospitalId: last.hospitalId, startTick: last.startTick, endTick: last.endTick } : last?.previous;
  doctor.hospitalDutyCommitment = {
    ...(previous && previous.endTick + HOSPITAL_REST_TICKS > day * TICKS_PER_DAY ? { previous } : {}),
    day,
    hospitalId: hospital.id,
    startTick: window.startTick,
    endTick: window.endTick,
  };
}

/** Pure allocation for a day with no commitment yet; the simulation owner commits this result. */
function buildHospitalDutyPlan(state: WorldState, hospital: Building, day = getAbsoluteCalendarDay(state.tick), projectedEnds?: ReadonlyMap<number, number>) {
  const slots: (number | null)[] = new Array<number | null>(HOSPITAL_SHIFTS_PER_DAY).fill(null);
  for (let slot = 0; slot < HOSPITAL_SHIFTS_PER_DAY; slot++) {
    if (hospitalDutyWindow(day, slot).endTick <= state.tick) continue;
    const doctor = pickDoctorForSlot(state, hospital, day, slot, slots, projectedEnds);
    if (doctor) slots[slot] = doctor.id;
  }
  return { day, slots };
}

/** Only simulation reconciliation may persist the daily allocation and rest reservations. */
function ensureHospitalDutyPlan(state: WorldState, hospital: Building) {
  const day = getAbsoluteCalendarDay(state.tick);
  const existing = planFor(hospital, day);
  if (existing) return existing;
  const plan = buildHospitalDutyPlan(state, hospital);
  const entities = ensureEntityByIdMap(state);
  for (let slot = 0; slot < plan.slots.length; slot++) {
    const id = plan.slots[slot];
    const doctor = id == null ? undefined : entities.get(id);
    if (doctor) commitSlot(doctor, hospital, day, slot);
  }
  hospital.hospitalDutyPlan = plan;
  return plan;
}

/**
 * Runs before realtime samples this tick. Exact-start slots may still change; once their first
 * sample is past, the receipt is retained and an ineligible doctor cannot be replaced mid-shift.
 */
export function reconcileHospitalDutyPlan(state: WorldState, hospital: Building): void {
  const plan = ensureHospitalDutyPlan(state, hospital);
  const day = plan.day;
  const entities = ensureEntityByIdMap(state);
  let slots = plan.slots;
  let vacancyInputs: string | undefined;
  for (let slot = 0; slot < HOSPITAL_SHIFTS_PER_DAY; slot++) {
    const window = hospitalDutyWindow(day, slot);
    if (window.startTick < state.tick) continue;
    const committedId = slots[slot];
    if (committedId != null) {
      const doctor = entities.get(committedId);
      const commitment = doctor ? commitmentOf(doctor) : undefined;
      const ownsSlot = ownsHospitalSlot(commitment, hospital.id, day, window);
      if (ownsSlot && isEligibleHospitalDoctor(hospital, doctor)) continue;
      // A stale live-index entry must not rewrite a dead doctor’s receipt.
      if (ownsSlot && doctor?.alive && commitment) doctor.hospitalDutyCommitment = commitment.previous;
      if (slots === plan.slots) slots = [...slots];
      slots[slot] = null;
    }
    if (slot >= Math.min(hospital.occupants.length, HOSPITAL_SHIFTS_PER_DAY)) continue;
    vacancyInputs ??= hospitalVacancyInputs(state, hospital, entities);
    let attempts = blockedVacancies.get(hospital);
    if (attempts?.plan !== plan) {
      attempts = { plan, inputsBySlot: [] };
      blockedVacancies.set(hospital, attempts);
    }
    if (attempts.inputsBySlot[slot] === vacancyInputs) continue;
    const replacement = pickDoctorForSlot(state, hospital, day, slot, slots);
    if (!replacement) {
      attempts.inputsBySlot[slot] = vacancyInputs;
      continue;
    }
    vacancyInputs = undefined;
    if (slots === plan.slots) slots = [...slots];
    slots[slot] = replacement.id;
    commitSlot(replacement, hospital, day, slot);
  }
  if (slots !== plan.slots) hospital.hospitalDutyPlan = { day, slots };
}

/** Inputs that can change the result of a failed future-slot allocation. */
function hospitalVacancyInputs(state: WorldState, hospital: Building, entities: ReadonlyMap<number, Entity>): string {
  let inputs = String(Math.floor(state.tick / HOSPITAL_SHIFT_TICKS));
  for (const id of hospital.occupants) {
    const doctor = entities.get(id);
    if (!isEligibleHospitalDoctor(hospital, doctor)) continue;
    const commitment = commitmentOf(doctor);
    inputs += `|${id}:${doctor.hospitalDutyRestUntilTick ?? ''}:${commitment?.hospitalId ?? ''}:${commitment?.startTick ?? ''}:${commitment?.previous?.endTick ?? ''}`;
  }
  return inputs;
}

/** Current-day coverage from the same eligible allocation/commitments as individual duty. */
export function hospitalDoctorRoster(state: WorldState, hospital: Building): HospitalDoctorShift[] {
  const day = getAbsoluteCalendarDay(state.tick);
  const plan = planFor(hospital, day) ?? buildHospitalDutyPlan(state, hospital);
  const entities = ensureEntityByIdMap(state);
  const roster: HospitalDoctorShift[] = [];
  for (let slot = 0; slot < plan.slots.length; slot++) {
    const id = plan.slots[slot];
    if (id == null || !isEligibleHospitalDoctor(hospital, entities.get(id))) continue;
    const window = HOSPITAL_SHIFT_WINDOWS[slot];
    roster.push({ doctorId: id, startHour: window.startHour, endHour: window.endHour });
  }
  return roster;
}

/** Count eligible posted doctors outside the ward's committed coverage, not stale roster rows. */
export function countHospitalRestingDoctors(
  state: WorldState, hospital: Building, roster: readonly HospitalDoctorShift[],
): number {
  const entities = ensureEntityByIdMap(state);
  return uniqueRoster(hospital.occupants).filter(id =>
    isEligibleHospitalDoctor(hospital, entities.get(id)) && !roster.some(shift => shift.doctorId === id),
  ).length;
}

/** Forecast the same safe allocation over a bounded roster cycle, without mutating commitments. */
function projectUpcomingShift(
  state: WorldState,
  hospital: Building,
  doctor: Entity,
  plan: NonNullable<Building['hospitalDutyPlan']>,
): HospitalDutyWindow | null {
  const projectedEnds = new Map<number, number>();
  for (let slot = 0; slot < plan.slots.length; slot++) {
    const id = plan.slots[slot];
    if (id != null) projectedEnds.set(id, hospitalDutyWindow(plan.day, slot).endTick);
  }
  for (let offset = 1; offset <= 8; offset++) {
    const day = plan.day + offset;
    const next = buildHospitalDutyPlan(state, hospital, day, projectedEnds);
    const assigned = next.slots.indexOf(doctor.id);
    if (assigned >= 0) return hospitalDutyWindow(day, assigned);
    for (let slot = 0; slot < next.slots.length; slot++) {
      const id = next.slots[slot];
      if (id != null) projectedEnds.set(id, hospitalDutyWindow(day, slot).endTick);
    }
  }
  return null;
}

/**
 * The doctor's actual absolute duty: the committed current shift and, when requested, the next
 * strictly future committed or projected shift. Current-only never searches a future calendar.
 */
export function doctorHospitalDuty(
  state: WorldState,
  hospital: Building,
  doctor: Entity,
  includeUpcoming = false,
): { current: HospitalDutyWindow | null; upcoming?: HospitalDutyWindow | null } {
  const tick = state.tick;
  const day = getAbsoluteCalendarDay(tick);
  if (!isEligibleHospitalDoctor(hospital, doctor)) return { current: null, ...(includeUpcoming ? { upcoming: null } : {}) };
  const plan = planFor(hospital, day) ?? buildHospitalDutyPlan(state, hospital);
  const slot = plan.slots.indexOf(doctor.id);
  const window = slot >= 0 ? hospitalDutyWindow(day, slot) : null;
  const current = window != null && tick >= window.startTick && tick < window.endTick
    ? window
    : null;
  if (!includeUpcoming) return { current };
  for (let candidate = 0; candidate < HOSPITAL_SHIFTS_PER_DAY; candidate++) {
    if (plan.slots[candidate] !== doctor.id) continue;
    const upcoming = hospitalDutyWindow(day, candidate);
    if (upcoming.startTick > tick) return { current, upcoming };
  }
  return { current, upcoming: projectUpcomingShift(state, hospital, doctor, plan) };
}

/** Format the actual eligible coverage returned by hospitalDoctorRoster. */
export function hospitalCoverageSummary(roster: readonly HospitalDoctorShift[]): string {
  const staffed = roster.length;
  return staffed === HOSPITAL_SHIFTS_PER_DAY
    ? `24-hour coverage scheduled: ${HOSPITAL_SHIFTS_PER_DAY} × ${HOSPITAL_SHIFT_HOURS}-hour shifts, including weekends.`
    : `Coverage: ${staffed} of ${HOSPITAL_SHIFTS_PER_DAY} daily shifts. Assign at least ${HOSPITAL_SHIFTS_PER_DAY} doctors for 24-hour care.`;
}
