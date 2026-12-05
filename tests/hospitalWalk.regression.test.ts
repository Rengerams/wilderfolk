/**
 * One pregnancy hospital rule: the lifecycle's 85% threshold plus a staffed ward sends a settler to
 * hospital regardless of shift, and below it pregnancy never routes anyone away from work.
 */
import { describe, expect, it } from 'vitest';
import { pickHospitalWalkTarget } from '../src/game/hospitalCare';
import {
  isPregnancyHospitalPriority,
  isStaffedHospital,
  tickHumanDoctorHospitalService,
  tickHumanHospitalPatientCare,
  shouldAttemptHospitalTreatment,
} from '../src/game/humanHospitalBehavior';
import { isPregnancyHospitalDue } from '../src/game/simulation/humanLifecycle';
import { doctorHospitalDuty, HOSPITAL_SHIFT_HOURS, reconcileHospitalDutyPlan } from '../src/game/hospitalShifts';
import { personDayRoll } from '../src/game/simRng';
import { PREGNANCY_TICKS, TICKS_PER_DAY, TICKS_PER_HOUR } from '../src/game/dayCycle';
import { BuildingType, JobType } from '../src/game/gameTypes';
import type { Building, Entity, WorldState } from '../src/game/gameTypes';

/** The one threshold, as a test fixture may spell it: 85% of the term. */
const HOSPITAL_THRESHOLD_PROGRESS = PREGNANCY_TICKS * 0.85;

function entity(x: number, y: number, overrides: Partial<Entity> = {}): Entity {
  const stamina = (overrides.energy ?? 100) / (overrides.maxEnergy ?? 100) * 100;
  return {
    id: 1,
    type: 'human',
    x,
    y,
    vx: 0,
    vy: 0,
    alive: true,
    age: 25,
    energy: 100,
    maxEnergy: 100,
    needs: { nutrition: 80, rest: 85, stamina: Math.max(0, Math.min(100, stamina)) },
    gender: 'female',
    isJuvenile: false,
    ...overrides,
  } as Entity;
}

function hospital(id: number, x: number, y: number, occupants: number[] = []): Building {
  return {
    id,
    type: BuildingType.Hospital,
    x,
    y,
    width: 40,
    height: 32,
    occupants,
    level: 1,
    constructionProgress: 100,
    completed: true,
    health: 100,
    maxHealth: 100,
    spriteScale: 1,
    buildAnimTimer: 0,
  };
}

describe('pickHospitalWalkTarget', () => {
  it('returns the nearest staffed hospital when farther than 28px', () => {
    const patient = entity(0, 0, { pregnant: true });
    const near = hospital(1, 500, 0);
    const far = hospital(2, 900, 0);
    const target = pickHospitalWalkTarget(patient, [near, far]);
    expect(target?.id).toBe(near.id);
  });

  it('returns undefined when the settler is already at a hospital (<= 28px)', () => {
    const patient = entity(10, 10, { pregnant: true });
    expect(pickHospitalWalkTarget(patient, [hospital(1, 0, 0)])).toBeUndefined();
  });

  it('returns undefined when there is no staffed hospital', () => {
    const patient = entity(0, 0, { pregnant: true });
    expect(pickHospitalWalkTarget(patient, [])).toBeUndefined();
  });

  it('still picks a hospital when it is far away (walking distance is not capped)', () => {
    const patient = entity(0, 0);
    expect(pickHospitalWalkTarget(patient, [hospital(1, 10_000, 10_000)])?.id).toBe(1);
  });

  it('does not admit a merely tired settler standing at the hospital door', () => {
    const ward = { ...hospital(1, 100, 100, [7]), width: 120, height: 80 };
    const visitor = entity(ward.x, ward.y + ward.height / 2 + 20, {
      energy: 150,
      needs: { nutrition: 80, rest: 40, stamina: 30, severeHungerTicks: 0 },
    });

    expect(shouldAttemptHospitalTreatment(visitor, true, 0)).toBe(false);
    tickHumanHospitalPatientCare({
      state: { tick: 0 } as WorldState,
      entity: visitor,
      staffedHospitals: [ward],
      speed: 2,
    });

    expect(visitor.indoorBuildingId).toBeUndefined();
  });

  it('admits an exhausted patient at a large hospital by its entrance, not its footprint centre', () => {
    const ward = { ...hospital(1, 100, 100, [7]), width: 120, height: 80 };
    // Standing at the south door: 60 px from the centre, 8 px from the entrance.
    const patient = entity(ward.x, ward.y + ward.height / 2 + 20, { energy: 10, pregnant: false });

    tickHumanHospitalPatientCare({
      state: { tick: 0 } as WorldState,
      entity: patient,
      staffedHospitals: [ward],
      speed: 2,
    });

    expect(patient.indoorBuildingId).toBe(ward.id);
  });

  it('does not mark a patient indoors while they are still more than a door away', () => {
    const ward = { ...hospital(1, 100, 100, [7]), width: 120, height: 120 };
    const door = { x: ward.x + ward.width / 2, y: ward.y + ward.height + 12 };
    const patient = entity(door.x, door.y - 20, { energy: 10 });

    tickHumanHospitalPatientCare({
      state: { tick: 0 } as WorldState,
      entity: patient,
      staffedHospitals: [ward],
      speed: 2,
    });

    expect(patient.indoorBuildingId).toBeUndefined();
  });
});

describe('the single pregnancy hospital threshold', () => {
  it('is false without a pregnancy and false below 85%', () => {
    expect(isPregnancyHospitalDue(entity(0, 0))).toBe(false);
    expect(isPregnancyHospitalDue(entity(0, 0, { pregnant: true, pregnancyProgress: 0 }))).toBe(false);
    expect(isPregnancyHospitalDue(entity(0, 0, { pregnant: true, pregnancyProgress: HOSPITAL_THRESHOLD_PROGRESS - 1 }))).toBe(false);
  });

  it('is true at exactly 85% and every later progress', () => {
    expect(isPregnancyHospitalDue(entity(0, 0, { pregnant: true, pregnancyProgress: HOSPITAL_THRESHOLD_PROGRESS }))).toBe(true);
    expect(isPregnancyHospitalDue(entity(0, 0, { pregnant: true, pregnancyProgress: PREGNANCY_TICKS }))).toBe(true);
  });

  it('needs a staffed ward as well as the threshold', () => {
    const due = entity(0, 0, { pregnant: true, pregnancyProgress: HOSPITAL_THRESHOLD_PROGRESS });
    expect(isPregnancyHospitalPriority(due, true)).toBe(true);
    expect(isPregnancyHospitalPriority(due, false)).toBe(false);
    expect(isPregnancyHospitalPriority(entity(0, 0, { pregnant: true, pregnancyProgress: 120 }), true)).toBe(false);
  });

  it('counts only a completed, staffed ward as available', () => {
    expect(isStaffedHospital(hospital(1, 0, 0, [2]))).toBe(true);
    expect(isStaffedHospital(hospital(1, 0, 0, []))).toBe(false);
    expect(isStaffedHospital({ ...hospital(1, 0, 0, [2]), completed: false })).toBe(false);
  });
});

describe('hospital routing follows the threshold, not the shift', () => {
  function routedAt(progress: number, opts: { staffed?: boolean; overrides?: Partial<Entity> } = {}) {
    const ward = hospital(5, 400, 300, [7]);
    const patient = entity(20, 20, {
      pregnant: true,
      pregnancyProgress: progress,
      ...opts.overrides,
    });
    tickHumanHospitalPatientCare({
      state: { tick: 0 } as WorldState,
      entity: patient,
      staffedHospitals: opts.staffed === false ? [] : [ward],
      speed: 2,
    });
    return patient;
  }

  it('leaves a settler below 85% where she is, off shift or not', () => {
    const patient = routedAt(HOSPITAL_THRESHOLD_PROGRESS - 1);
    expect(Math.hypot(patient.vx, patient.vy)).toBe(0);
    expect(patient.indoorBuildingId).toBeUndefined();
  });

  it('starts hospital travel at exactly 85%', () => {
    const patient = routedAt(HOSPITAL_THRESHOLD_PROGRESS);
    expect(Math.hypot(patient.vx, patient.vy)).toBeGreaterThan(0);
    expect(patient.indoorBuildingId).toBeUndefined();
  });

  it('keeps travelling above 85% with no shift in play', () => {
    const patient = routedAt(PREGNANCY_TICKS);
    expect(Math.hypot(patient.vx, patient.vy)).toBeGreaterThan(0);
  });

  it('invents neither travel nor admission when no ward is staffed', () => {
    const patient = routedAt(PREGNANCY_TICKS, { staffed: false });
    expect(Math.hypot(patient.vx, patient.vy)).toBe(0);
    expect(patient.indoorBuildingId).toBeUndefined();
  });

  it('admits her only on real arrival at the ward', () => {
    const ward = hospital(5, 100, 100, [7]);
    const patient = entity(ward.x, ward.y, { pregnant: true, pregnancyProgress: PREGNANCY_TICKS });
    tickHumanHospitalPatientCare({
      state: { tick: 0 } as WorldState,
      entity: patient,
      staffedHospitals: [ward],
      speed: 2,
    });
    expect(patient.indoorBuildingId).toBe(ward.id);
  });

  it('gives a near-term doctor the same hospital priority as every other trade', () => {
    const doctor = routedAt(PREGNANCY_TICKS, { overrides: { job: JobType.Doctor, workerBuildingId: 5 } });
    expect(Math.hypot(doctor.vx, doctor.vy)).toBeGreaterThan(0);
  });
});

describe('doctor duty under the one pregnancy rule', () => {
  it('keeps early pregnancy out of medical care without suppressing independent grief', () => {
    const early = entity(0, 0, { pregnant: true, pregnancyProgress: 840, pregnancyDueProgress: 1000,
      needs: { nutrition: 80, rest: 80, stamina: 90, severeHungerTicks: 0 } });
    expect(shouldAttemptHospitalTreatment(early, true, 10)).toBe(false);
    early.griefUntilTick = 500;
    early.needs!.stamina = 60;
    expect(shouldAttemptHospitalTreatment(early, true, 10)).toBe(true);
  });

  /** A patient id whose daily roll clears the doctor's own 35% treatment gate on that tick. */
  function treatablePatientId(doctorId: number, tick: number): number | null {
    for (let id = 2; id < 200; id++) {
      if (personDayRoll(doctorId, tick, 901 + id) <= 0.35) return id;
    }
    return null;
  }

  /**
   * Runs the real ward round at the ticks the roster schedules it, with a patient whose roll passes,
   * so `treated` reports whether the doctor actually served.
   */
  function wardRoundServes(progress: number, staffed: boolean, due = PREGNANCY_TICKS): boolean {
    const ward = { ...hospital(5, 100, 100, [1, 2, 3, 4, 5]), width: 60, height: 40 };
    const hx = ward.x + ward.width / 2;
    const hy = ward.y + ward.height * 0.9;
    const doctor = entity(hx, hy, {
      id: 1,
      job: JobType.Doctor,
      workerBuildingId: ward.id,
      pregnant: true,
      pregnancyProgress: progress,
      pregnancyDueProgress: due,
    });
    const wardDoctors = [doctor, ...[2, 3, 4, 5].map((id) => entity(hx, hy, {
      id,
      job: JobType.Doctor,
      workerBuildingId: ward.id,
    }))];
    const shiftState = { tick: 0, entities: wardDoctors, buildings: [ward] } as unknown as WorldState;
    for (let tick = 0; tick <= 6 * TICKS_PER_DAY; tick++) {
      shiftState.tick = tick;
      reconcileHospitalDutyPlan(shiftState, ward);
      const shift = doctorHospitalDuty(shiftState, ward, doctor).current;
      if (!shift) continue;
      const roundTick = shift.startTick + (doctor.id % (HOSPITAL_SHIFT_HOURS * TICKS_PER_HOUR));
      if (tick !== roundTick) continue;
      const patientId = treatablePatientId(doctor.id, tick);
      if (patientId == null) continue;
      const patient = entity(hx, hy, {
        id: patientId,
        energy: 5,
        needs: { nutrition: 80, rest: 80, stamina: 10, severeHungerTicks: 0 },
      });
      const state = {
        tick,
        entities: [doctor, patient],
        resources: { wood: 0, stone: 0, food: 100, gold: 0, iron: 0 },
        floatingTexts: [],
        nextFloatingTextId: 1,
      } as unknown as WorldState;
      tickHumanDoctorHospitalService({
        state,
        entity: doctor,
        allHumans: [doctor, patient],
        updatedBuildings: [ward],
        staffedHospitals: staffed ? [ward] : [],
        onHospitalShift: true,
      });
      return patient.needs!.stamina > 10;
    }
    throw new Error('no scheduled ward round found in the fixture window');
  }

  it.each([0.85, 1.15])('uses the doctor’s individual due date (term factor %s)', (factor) => {
    const due = PREGNANCY_TICKS * factor;
    expect(wardRoundServes(due * 0.84, true, due)).toBe(true);
    expect(wardRoundServes(due * 0.85, true, due)).toBe(false);
  });

  it('lets a doctor at 81% run the ward round', () => {
    expect(wardRoundServes(PREGNANCY_TICKS * 0.81, true)).toBe(true);
  });

  it('keeps a doctor at 85% from serving when a staffed ward can take her', () => {
    expect(wardRoundServes(PREGNANCY_TICKS, true)).toBe(false);
  });

  it('still lets her serve at 85% when no staffed ward exists to attend', () => {
    expect(wardRoundServes(PREGNANCY_TICKS, false)).toBe(true);
  });
});

function makeState(tick: number, entities: Entity[]): WorldState {
  return {
    tick,
    entities,
    resources: { food: 1000 },
    floatingTexts: [],
    nextFloatingTextId: 1,
  } as unknown as WorldState;
}

/**
 * First colony day on which both the day-stable treatment roll (salt 840) and the
 * day-stable medicine roll (salt 902) pass for this settler.
 */
function findQualifyingTreatmentDay(entityId: number): number {
  for (let day = 0; day < 2000; day++) {
    const tick = day * TICKS_PER_DAY + (entityId % TICKS_PER_DAY);
    const treatRoll = personDayRoll(entityId, tick, 840);
    const medicineRoll = personDayRoll(entityId, tick, 902);
    if (treatRoll < 0.2 && medicineRoll < 0.25) return day;
  }
  throw new Error(`no qualifying hospital-treatment day for settler ${entityId}`);
}

describe('M14 hospital routing movement', () => {
  it('sets walk velocity without writing position (the human loop applies the step)', () => {
    const patient = entity(20, 16, { pregnant: true, pregnancyProgress: 900, pregnancyDueProgress: 1000, energy: 40, maxEnergy: 100 });
    const ward = hospital(5, 400, 0, [2]);
    const state = makeState(0, [patient]);

    tickHumanHospitalPatientCare({
      state,
      entity: patient,
      staffedHospitals: [ward],
      speed: 2,
    });

    expect(Math.hypot(patient.vx, patient.vy)).toBeGreaterThan(0);
    expect(patient.x).toBe(20);
    expect(patient.y).toBe(16);
  });
});

describe('M13 hospital treatment cadence', () => {
  it('treats a patient at the ward at most once per colony day', () => {
    const ward = hospital(5, -20, -16, [2]); // ward center is (0, 0)
    // Huge maxEnergy keeps the single heal from filling the patient, so every
    // treatment repeats the food cost that makes the cadence observable.
    const patient = entity(0, 0, { pregnant: true, energy: 0, maxEnergy: 100_000 });
    const state = makeState(0, [patient]);

    const day = findQualifyingTreatmentDay(patient.id);
    const foodBefore = state.resources.food;
    for (let i = 0; i < TICKS_PER_DAY; i++) {
      state.tick = day * TICKS_PER_DAY + i;
      tickHumanHospitalPatientCare({
        state,
        entity: patient,
        staffedHospitals: [ward],
        speed: 2,
      });
    }

    // The day-stable gate passing is a once-per-day event, not a licence to repeat the
    // skill + 1 food treatment on every tick of that day.
    expect(foodBefore - state.resources.food).toBe(1);
  });
});
