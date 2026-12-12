import { MIN_SPECIAL_DUTY_REST_HOURS } from '../src/game/workSchedule';
/**
 * A2 hospital rota: stable daily +1 rotation, identity-committed slots, safe roster transitions,
 * minimum rest and the cold-start/save contract. The committed plan is the only duty source.
 */
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import SelectedBuildingPanel from '../src/components/SelectedBuildingPanel';
import type { Building, Entity, WorldState } from '../src/game/gameTypes';
import { BuildingType, EntityType, JobType } from '../src/game/gameTypes';
import { TICKS_PER_DAY, TICKS_PER_HOUR, getAbsoluteCalendarDay } from '../src/game/dayCycleClock';
import { applySimPrep, extractSimPrep } from '../src/game/simWorker/simPrep';
import { demolishBuildingInPlace } from '../src/game/buildingMaintenanceActions';
import { createBuilding, initGame } from '../src/game/worldGen';
import { createEntity } from '../src/game/entityFactory';
import { invalidateEntityByIdMap } from '../src/game/entityIndex';
import { assignWorkerTransition, clearWorkerAssignment, restoreWorkerRosterAfterCustody, syncJobBuildingOccupants, transferWorkerBetweenBuildings } from '../src/game/workforce';
import {
  HOSPITAL_SHIFT_HOURS,
  HOSPITAL_SHIFT_WINDOWS,
  doctorHospitalDuty,
  hospitalCoverageSummary,
  hospitalDoctorRoster,
  hospitalDutyWindow,
  reconcileHospitalDutyPlan,
} from '../src/game/hospitalShifts';

const WARD_ID = 42;

function hospital(ids: number[], id = WARD_ID): Building {
  return {
    id,
    type: BuildingType.Hospital,
    x: 100,
    y: 100,
    width: 40,
    height: 40,
    occupants: [...ids],
    completed: true,
    constructionProgress: 1,
    health: 100,
    maxHealth: 100,
    level: 1,
    spriteScale: 1,
    buildAnimTimer: 0,
  } as unknown as Building;
}

function doctor(id: number, hospitalId = WARD_ID): Entity {
  return {
    id,
    type: EntityType.Human,
    alive: true,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    energy: 0,
    maxEnergy: 0,
    needs: { nutrition: 80, rest: 85, stamina: 100 },
    age: 30,
    isJuvenile: false,
    job: JobType.Doctor,
    workerBuildingId: hospitalId,
  } as unknown as Entity;
}

/** A fresh state object per tick rebuilds the canonical entity index (no stale cached map). */
function at(day: number, hour: number, ward: Building, doctors: Entity[]): WorldState {
  return {
    tick: day * TICKS_PER_DAY + hour * TICKS_PER_HOUR,
    entities: doctors,
    buildings: [ward],
  } as unknown as WorldState;
}

/** The committed plan for a day, committed by the simulation owner at its midnight boundary. */
function planForDay(ward: Building, doctors: Entity[], day: number) {
  const state = at(day, 0, ward, doctors);
  reconcileHospitalDutyPlan(state, ward);
  return ward.hospitalDutyPlan;
}

function stableRoster(size: number): { ward: Building; doctors: Entity[] } {
  const ids = Array.from({ length: size }, (_, index) => index + 1);
  return { ward: hospital(ids), doctors: ids.map((id) => doctor(id)) };
}

describe('A2 stable hospital rotation (D1/D2)', () => {
  it.each([1, 2, 3, 4, 5])('commits exactly min(n,3) distinct slots for a stable roster of %i', (size) => {
    const { ward, doctors } = stableRoster(size);
    const capacity = Math.min(size, 3);
    for (let day = 0; day < size * 2; day++) {
      // The pure projection (no plan yet for this day) already applies the +1 rule.
      expect(hospitalDoctorRoster(at(day, 0, ward, doctors), ward).map((shift) => shift.doctorId)).toEqual(
        Array.from({ length: capacity }, (_, slot) => ward.occupants[(day + slot) % size]),
      );
      const plan = planForDay(ward, doctors, day);
      expect(plan?.day).toBe(day);
      expect(plan?.slots.filter((id) => id != null)).toHaveLength(capacity);
      const committed = plan!.slots.filter((id): id is number => id != null);
      expect(new Set(committed).size).toBe(capacity);
      // D1: slot s of day d belongs to roster[(d + s) mod n]; no three-doctor deadlock.
      for (let slot = 0; slot < capacity; slot++) {
        expect(plan!.slots[slot]).toBe(ward.occupants[(day + slot) % size]);
      }
    }
  });

  it('covers each hour and exact handover on weekdays and weekends with five doctors', () => {
    const { ward, doctors } = stableRoster(5);
    expect(HOSPITAL_SHIFT_WINDOWS.map(({ label, startHour, endHour }) => [label, startHour, endHour]))
      .toEqual([['Night', 0, 8], ['Day', 8, 16], ['Evening', 16, 24]]);
    for (let day = 0; day < 14; day++) {
      const plan = planForDay(ward, doctors, day)!;
      const state = at(day, 0, ward, doctors);
      const roster = hospitalDoctorRoster(state, ward);
      expect(roster.map(({ doctorId, startHour, endHour }) => [doctorId, startHour, endHour])).toEqual([
        [plan.slots[0], 0, 8], [plan.slots[1], 8, 16], [plan.slots[2], 16, 24],
      ]);
      for (let hour = 0; hour < 24; hour++) {
        state.tick = day * TICKS_PER_DAY + hour * TICKS_PER_HOUR;
        const activeIds = doctors.filter(doctor => doctorHospitalDuty(state, ward, doctor).current !== null)
          .map(doctor => doctor.id);
        expect(activeIds, `day ${day}, hour ${hour}`).toEqual([plan.slots[Math.floor(hour / 8)]]);
      }
    }
  });

  it('rotates every doctor through one night, one day and one evening shift over a full cycle', () => {
    for (const size of [3, 4, 5]) {
      const { ward, doctors } = stableRoster(size);
      const shifts = new Map<number, { startTick: number; endTick: number }[]>();
      for (let day = 0; day < size; day++) {
        const plan = planForDay(ward, doctors, day);
        plan!.slots.forEach((id, slot) => {
          if (id == null) return;
          const list = shifts.get(id) ?? [];
          list.push(hospitalDutyWindow(day, slot));
          shifts.set(id, list);
        });
      }
      for (const id of ward.occupants) {
        const windows = shifts.get(id) ?? [];
        expect(windows, `doctor ${id} shifts`).toHaveLength(3);
        expect(new Set(windows.map((window) => (window.startTick % TICKS_PER_DAY) / TICKS_PER_HOUR)))
          .toEqual(new Set([0, 8, 16]));
        // One shift per calendar day and at least eight hours of rest between committed shifts.
        const sorted = [...windows].sort((a, b) => a.startTick - b.startTick);
        for (let i = 1; i < sorted.length; i++) {
          expect(getAbsoluteCalendarDay(sorted[i].startTick))
            .not.toBe(getAbsoluteCalendarDay(sorted[i - 1].startTick));
          expect((sorted[i].startTick - sorted[i - 1].endTick) / TICKS_PER_HOUR)
            .toBeGreaterThanOrEqual(MIN_SPECIAL_DUTY_REST_HOURS);
        }
      }
    }
  });

  it('keeps the uncovered clock slots for one and two posted doctors', () => {
    const one = stableRoster(1);
    expect(planForDay(one.ward, one.doctors, 0)?.slots).toEqual([1, null, null]);
    const two = stableRoster(2);
    expect(planForDay(two.ward, two.doctors, 0)?.slots).toEqual([1, 2, null]);
    const empty = hospital([]);
    expect(planForDay(empty, [], 0)?.slots).toEqual([null, null, null]);
    const roster = hospitalDoctorRoster(at(0, 0, empty, []), empty);
    expect(roster).toEqual([]);
    expect(hospitalCoverageSummary(roster)).toContain('0 of 3');
  });

  it('reports the committed coverage in the inspector, including real gaps', () => {
    const { ward, doctors } = stableRoster(3);
    expect(hospitalCoverageSummary(hospitalDoctorRoster(at(0, 0, ward, doctors), ward))).toContain('24-hour coverage scheduled');
    planForDay(ward, doctors, 0);
    ward.hospitalDutyPlan = { day: 0, slots: [1, null, 3] };
    expect(hospitalCoverageSummary(hospitalDoctorRoster(at(0, 0, ward, doctors), ward))).toContain('2 of 3');
    doctors[0].prisonBuildingId = 99;
    expect(hospitalCoverageSummary(hospitalDoctorRoster(at(0, 0, ward, doctors), ward))).toContain('1 of 3');
  });

  it('shows only distinct eligible off-duty doctors in the hospital inspector', () => {
    const state = initGame({ seed: 4242, skipTerrain: true });
    const ward = createBuilding(BuildingType.Hospital, 100, 100, WARD_ID);
    const doctors = Array.from({ length: 5 }, (_, i) => {
      const entity = createEntity(EntityType.Human, 100, 100, 90001 + i, 100, false, {
        name: `Inspector doctor ${i + 1}`, ageYears: 30,
      });
      return Object.assign(entity, { age: 30, isJuvenile: false, job: JobType.Doctor, workerBuildingId: ward.id });
    });
    doctors[4].prisonBuildingId = 9999;
    Object.assign(ward, {
      completed: true, constructionProgress: 100, occupants: [...doctors.map(e => e.id), doctors[3].id, 99999],
    });
    state.entities = doctors;
    state.buildings = [ward];
    state.villageLeaderId = null;
    state.tick = 0;
    invalidateEntityByIdMap(state);
    reconcileHospitalDutyPlan(state, ward);

    const markup = renderToStaticMarkup(createElement(SelectedBuildingPanel, {
      state, building: ward, canAssignWorker: false, onRepair: () => {}, onUpgrade: () => {}, onDemolish: () => {},
    }));
    expect(markup).toContain('24-hour coverage scheduled');
    expect(markup).toContain('>1 doctor(s) off duty today');
    expect(markup).not.toContain('>4 doctor(s) off duty today');
  });
});

describe('A2 roster transition safety', () => {
  function stableThree() {
    const ward = hospital([1, 2, 3, 4]);
    const doctors = [1, 2, 3, 4].map((id) => doctor(id));
    planForDay(ward, doctors, 0);
    return { ward, doctors };
  }

  it('keeps a started slot committed when its doctor transfers mid-shift and never backfills it', () => {
    const { ward, doctors } = stableThree();
    const [a, b, c, d] = doctors;
    expect(ward.hospitalDutyPlan?.slots).toEqual([1, 2, 3]);
    // Evening (16:00–24:00) has started; C is transferred to another hospital.
    const state = at(0, 17, ward, doctors);
    c.workerBuildingId = 99;
    ward.occupants = [a.id, b.id, d.id];
    invalidateEntityByIdMap(state);
    reconcileHospitalDutyPlan(state, ward);
    expect(ward.hospitalDutyPlan?.slots).toEqual([1, 2, 3]);
    // C keeps the committed shift for rest accounting but is no longer on duty.
    expect(c.hospitalDutyCommitment).toEqual({
      day: 0, hospitalId: WARD_ID,
      startTick: 16 * TICKS_PER_HOUR, endTick: 24 * TICKS_PER_HOUR,
    });
    expect(doctorHospitalDuty(state, ward, c).current).toBeNull();
    expect(doctorHospitalDuty(state, ward, d).current).toBeNull();
  });

  it('re-offers a vacated future slot only to an eligible rested doctor', () => {
    const { ward, doctors } = stableThree();
    const [a, b, c, d] = doctors;
    const state = at(0, 9, ward, doctors);
    // Evening has not started; C leaves, D is the only rested replacement.
    c.workerBuildingId = 99;
    ward.occupants = [a.id, b.id, d.id];
    invalidateEntityByIdMap(state);
    reconcileHospitalDutyPlan(state, ward);
    expect(ward.hospitalDutyPlan?.slots).toEqual([1, 2, 4]);
    expect(c.hospitalDutyCommitment).toBeUndefined();
    expect(d.hospitalDutyCommitment).toEqual({
      day: 0, hospitalId: WARD_ID,
      startTick: 16 * TICKS_PER_HOUR, endTick: 24 * TICKS_PER_HOUR,
    });
  });

  it('leaves a future slot uncovered when every remaining doctor already worked today', () => {
    const ward = hospital([1, 2, 3]);
    const doctors = [1, 2, 3].map((id) => doctor(id));
    planForDay(ward, doctors, 0);
    const state = at(0, 9, ward, doctors);
    const c = doctors[2];
    c.workerBuildingId = 99;
    ward.occupants = [1, 2];
    invalidateEntityByIdMap(state);
    reconcileHospitalDutyPlan(state, ward);
    expect(ward.hospitalDutyPlan?.slots).toEqual([1, 2, null]);
    expect(c.hospitalDutyCommitment).toBeUndefined();
  });

  it('ignores occupant reordering and restores a removed doctor without touching started slots', () => {
    const { ward, doctors } = stableThree();
    const [a, b, c] = doctors;
    const state = at(0, 1, ward, doctors);
    ward.occupants = [c.id, a.id, b.id];
    reconcileHospitalDutyPlan(state, ward);
    expect(ward.hospitalDutyPlan?.slots).toEqual([1, 2, 3]);

    ward.occupants = [a.id, b.id];
    reconcileHospitalDutyPlan(state, ward);
    expect(ward.hospitalDutyPlan?.slots).toEqual([1, 2, null]);
    expect(c.hospitalDutyCommitment).toBeUndefined();

    ward.occupants = [a.id, b.id, c.id];
    reconcileHospitalDutyPlan(state, ward);
    expect(ward.hospitalDutyPlan?.slots).toEqual([1, 2, 3]);
  });

  it('treats a dead doctor as ineligible but keeps the committed shift', () => {
    const { ward, doctors } = stableThree();
    const [a, b, c] = doctors;
    const state = at(0, 9, ward, doctors);
    b.alive = false;
    ward.occupants = [a.id, c.id];
    invalidateEntityByIdMap(state);
    reconcileHospitalDutyPlan(state, ward);
    // The day slot (08:00–16:00) already started: immutable, and not backfilled by A or C.
    expect(ward.hospitalDutyPlan?.slots).toEqual([1, 2, 3]);
    expect(doctorHospitalDuty(state, ward, b).current).toBeNull();
    expect(b.hospitalDutyCommitment?.day).toBe(0);
  });

  it('never gives a transferred doctor a second shift or less than eight hours of rest', () => {
    const first = hospital([1]);
    const second = hospital([1], 43);
    const [x] = [doctor(1)];
    const dayZero = at(0, 0, first, [x]);
    reconcileHospitalDutyPlan(dayZero, first);
    expect(first.hospitalDutyPlan?.slots).toEqual([1, null, null]);

    // The first sample has already run: same-day duty is no longer a reservation.
    dayZero.tick += 1;
    x.workerBuildingId = 43;
    second.occupants = [1];
    first.occupants = [];
    invalidateEntityByIdMap(dayZero);
    reconcileHospitalDutyPlan(dayZero, second);
    expect(second.hospitalDutyPlan?.slots).toEqual([null, null, null]);
    expect(doctorHospitalDuty(dayZero, second, x).current).toBeNull();

    // The next day the doctor is rested and rotates into the second hospital's night shift.
    const dayOne = at(1, 0, second, [x]);
    reconcileHospitalDutyPlan(dayOne, second);
    expect(doctorHospitalDuty(dayOne, second, x).current).toEqual({
      startTick: TICKS_PER_DAY, endTick: TICKS_PER_DAY + 8 * TICKS_PER_HOUR,
    });
    expect(x.hospitalDutyCommitment?.hospitalId).toBe(43);
  });

  it.each([
    { hour: 8, destinationFirst: true },
    { hour: 8, destinationFirst: false },
    { hour: 16, destinationFirst: true },
    { hour: 16, destinationFirst: false },
  ])('moves an unstarted $hour:00 receipt without depending on destination-first=$destinationFirst', ({ hour, destinationFirst }) => {
    const { ward, doctors } = stableThree();
    const slot = hour / HOSPITAL_SHIFT_HOURS;
    const outgoing = doctors[slot];
    const replacement = doctors[3];
    // Before the boundary, destination coverage ends at the slot the doctor will fill.
    const destCrew = [10, 11].slice(0, slot).map(id => doctor(id, 43));
    const destination = hospital(destCrew.map(entity => entity.id), 43);
    planForDay(destination, destCrew, 0);
    const state = at(0, hour, ward, [...doctors, ...destCrew]);
    state.buildings.push(destination);
    ward.occupants = ward.occupants.filter(id => id !== outgoing.id);
    outgoing.workerBuildingId = destination.id;
    destination.occupants.push(outgoing.id);

    for (const hospital of destinationFirst ? [destination, ward] : [ward, destination]) {
      reconcileHospitalDutyPlan(state, hospital);
    }

    expect(ward.hospitalDutyPlan?.slots[slot]).toBe(replacement.id);
    expect(destination.hospitalDutyPlan?.slots[slot]).toBe(outgoing.id);
    expect(doctorHospitalDuty(state, ward, outgoing).current).toBeNull();
    expect(doctorHospitalDuty(state, destination, outgoing).current).toEqual(hospitalDutyWindow(0, slot));
    expect(doctorHospitalDuty(state, ward, replacement).current).toEqual(hospitalDutyWindow(0, slot));
  });

  it('retains yesterday’s rest when an unstarted reservation is cancelled during transfer', () => {
    const { ward, doctors } = stableRoster(3);
    planForDay(ward, doctors, 0);
    const eveningDoctor = doctors[2];
    planForDay(ward, doctors, 1);
    expect(eveningDoctor.hospitalDutyCommitment?.previous?.endTick).toBe(TICKS_PER_DAY);
    const newWard = hospital([eveningDoctor.id], 43);
    const state = at(1, 0, ward, doctors);
    state.buildings.push(newWard);
    eveningDoctor.workerBuildingId = newWard.id;
    ward.occupants = ward.occupants.filter(id => id !== eveningDoctor.id);
    // Reconcile the destination first: building order must not bypass the prior rest interval.
    reconcileHospitalDutyPlan(state, newWard);
    reconcileHospitalDutyPlan(state, ward);
    expect(newWard.hospitalDutyPlan?.slots).toEqual([null, null, null]);
    expect(eveningDoctor.hospitalDutyCommitment?.endTick).toBe(TICKS_PER_DAY);
    expect(doctorHospitalDuty(state, newWard, eveningDoctor).current).toBeNull();
  });

  it('restores a cancelled reservation and its previous rest interval on rollback', () => {
    const { ward, doctors } = stableRoster(3);
    planForDay(ward, doctors, 0);
    planForDay(ward, doctors, 1);
    const doctor = doctors[2];
    const state = at(1, 0, ward, doctors);
    const backup = extractSimPrep(state);
    const commitment = structuredClone(doctor.hospitalDutyCommitment);
    const plan = structuredClone(ward.hospitalDutyPlan);
    doctor.raidDeploymentId = 'outgoing_test';
    reconcileHospitalDutyPlan(state, ward);
    expect(doctor.hospitalDutyCommitment).toEqual(commitment?.previous);
    applySimPrep(state, backup);
    expect(state.buildings[0].hospitalDutyPlan).toEqual(plan);
    expect(state.entities[2].hospitalDutyCommitment).toEqual(commitment);
    expect(state.entities[2].raidDeploymentId).toBeUndefined();
  });

  it.each(['insert', 'remove', 'replace', 'reorder', 'custody', 'deployment', 'death', 'empty and refill', 'rebuild', 'transfer source first', 'transfer destination first'] as const)(
    'preserves committed duty and deterministic rollback across roster sizes and boundaries (%s)', mutation => {
      const shiftTicks = HOSPITAL_SHIFT_HOURS * TICKS_PER_HOUR;
      const restTicks = MIN_SPECIAL_DUTY_REST_HOURS * TICKS_PER_HOUR;
      const transfers = mutation === 'transfer source first' || mutation === 'transfer destination first';
      for (let size = 1; size <= 5; size++) {
        if (size === 5 && mutation === 'insert') continue;
        for (const offset of Array.from({ length: 3 }, (_, slot) => [
          slot * shiftTicks, slot * shiftTicks + 1, slot * shiftTicks + shiftTicks / 2, (slot + 1) * shiftTicks - 1,
        ]).flat()) {
          const { ward, doctors } = stableRoster(size);
          planForDay(ward, doctors, 0);
          const stablePlan = planForDay(ward, doctors, 1)!;
          const additional = doctor(size + 1);
          clearWorkerAssignment(additional);
          const receivingDoctor = doctor(size + 2, 43);
          const destination = hospital([receivingDoctor.id], 43);
          if (transfers) {
            planForDay(destination, [receivingDoctor], 0);
            planForDay(destination, [receivingDoctor], 1);
          }
          const state = at(1, 0, ward, [...doctors, additional, ...(transfers ? [receivingDoctor] : [])]);
          if (transfers) state.buildings.push(destination);
          state.tick += offset;
          const slot = Math.floor(offset / shiftTicks);
          const subjectId = stablePlan.slots[slot] ?? doctors[0].id;
          const snapshot = extractSimPrep(state);
          const previousDestinationPlan = structuredClone(destination.hospitalDutyPlan);
          const context = `roster size ${size}, tick ${offset}`;
          let originalResult: unknown;

          for (let replay = 0; replay < 2; replay++) {
            if (replay) applySimPrep(state, snapshot);
            const currentWard = state.buildings[0];
            const subject = state.entities.find(entity => entity.id === subjectId)!;
            const candidate = state.entities.find(entity => entity.id === additional.id)!;
            if (mutation === 'remove' || mutation === 'replace') clearWorkerAssignment(subject, state.buildings);
            if (mutation === 'insert' || mutation === 'replace') expect(assignWorkerTransition(candidate, currentWard)).toBe(true);
            if (mutation === 'reorder') currentWard.occupants.reverse();
            if (mutation === 'rebuild') syncJobBuildingOccupants([...state.entities].reverse(), state.buildings);
            if (transfers) transferWorkerBetweenBuildings(subject, currentWard, state.buildings[1], state.tick);
            if (mutation === 'custody') subject.prisonBuildingId = 99;
            if (mutation === 'deployment') subject.raidDeploymentId = 'outgoing_test';
            if (mutation === 'death') subject.alive = false;
            if (mutation === 'empty and refill') {
              for (const id of [...currentWard.occupants]) {
                clearWorkerAssignment(state.entities.find(entity => entity.id === id)!, state.buildings);
              }
              reconcileHospitalDutyPlan(state, currentWard);
              expect(hospitalDoctorRoster(state, currentWard), context).toEqual([]);
              expect(assignWorkerTransition(candidate, currentWard)).toBe(true);
            }
            const receivingWard = transfers ? state.buildings[1] : undefined;
            if (receivingWard && mutation === 'transfer destination first') reconcileHospitalDutyPlan(state, receivingWard);
            reconcileHospitalDutyPlan(state, currentWard);
            if (receivingWard && mutation === 'transfer source first') reconcileHospitalDutyPlan(state, receivingWard);
            if (receivingWard) expect(doctorHospitalDuty(state, currentWard, subject).current, context).toBeNull();
            if (mutation === 'custody' || mutation === 'deployment' || mutation === 'death' || mutation === 'remove') {
              expect(doctorHospitalDuty(state, currentWard, subject).current, context).toBeNull();
            }
            if (mutation === 'custody') {
              delete subject.prisonBuildingId;
              restoreWorkerRosterAfterCustody(subject, state.buildings);
              reconcileHospitalDutyPlan(state, currentWard);
            }
            if (mutation === 'deployment') {
              delete subject.raidDeploymentId;
              reconcileHospitalDutyPlan(state, currentWard);
            }

            const committed = currentWard.hospitalDutyPlan!.slots;
            const committedIds = state.buildings.flatMap(building => building.hospitalDutyPlan!.slots).filter(id => id != null);
            expect(new Set(committedIds).size, context).toBe(committedIds.length);
            if (mutation === 'reorder' || mutation === 'rebuild') expect(committed, context).toEqual(stablePlan.slots);
            for (const actual of state.buildings) {
              const baseline = actual.id === currentWard.id ? stablePlan : previousDestinationPlan!;
              for (const [index, id] of actual.hospitalDutyPlan!.slots.entries()) {
                const window = hospitalDutyWindow(1, index);
                if (window.startTick < state.tick) expect(id, context).toBe(baseline.slots[index]);
                if (id == null) continue;
                const receipt = state.entities.find(entity => entity.id === id)?.hospitalDutyCommitment;
                expect(receipt, context).toMatchObject({ day: 1, hospitalId: actual.id, ...window });
                if (receipt?.previous) expect(receipt.previous.endTick + restTicks, context).toBeLessThanOrEqual(window.startTick);
              }
            }
            const result = structuredClone({
              slots: state.buildings.map(building => building.hospitalDutyPlan?.slots),
              roster: state.buildings.map(building => hospitalDoctorRoster(state, building)),
              receipts: state.entities.map(entity => entity.hospitalDutyCommitment),
            });
            if (replay) expect(result, context).toEqual(originalResult);
            else originalResult = result;
          }
        }
      }
    },
  );

  it.each([0, 8, 16])('retains a sampled %i:00 receipt through real demolition and reposting', hour => {
    const world = initGame({ seed: 4242, skipTerrain: true });
    const former = createBuilding(BuildingType.Hospital, 100, 100, world.nextEntityId++);
    const replacement = createBuilding(BuildingType.Hospital, 300, 100, world.nextEntityId++);
    const slot = hour / HOSPITAL_SHIFT_HOURS;
    const crew = Array.from({ length: slot + 1 }, (_, index) => {
      const entity = createEntity(EntityType.Human, 100, 100, world.nextEntityId++, 100, false, {
        name: `Demolition doctor ${index + 1}`, ageYears: 30,
      });
      Object.assign(entity, { age: 30, isJuvenile: false, job: JobType.Doctor, workerBuildingId: former.id });
      return entity;
    });
    Object.assign(former, { completed: true, occupants: crew.map(entity => entity.id) });
    replacement.completed = true;
    world.buildings.push(former, replacement);
    world.entities = crew;
    invalidateEntityByIdMap(world);
    world.tick = 0;
    reconcileHospitalDutyPlan(world, former);
    const outgoing = crew[slot];
    const receipt = structuredClone(outgoing.hospitalDutyCommitment);
    expect(receipt).toMatchObject({ day: 0, hospitalId: former.id, ...hospitalDutyWindow(0, slot) });

    world.tick = hour * TICKS_PER_HOUR + 1;
    demolishBuildingInPlace(world, former.id);
    expect(world.buildings.some(building => building.id === former.id)).toBe(false);
    expect(outgoing.hospitalDutyCommitment).toEqual(receipt);
    expect(assignWorkerTransition(outgoing, replacement)).toBe(true);
    reconcileHospitalDutyPlan(world, replacement);
    expect(replacement.hospitalDutyPlan?.slots).not.toContain(outgoing.id);
    expect(doctorHospitalDuty(world, replacement, outgoing).current).toBeNull();
    expect(outgoing.hospitalDutyCommitment).toEqual(receipt);
  });

  it('rotates safely across the cycle wrap with eight hours between day-6 and day-7 shifts', () => {
    const { ward, doctors } = stableRoster(3);
    expect(planForDay(ward, doctors, 6)?.slots).toEqual([1, 2, 3]);
    expect(planForDay(ward, doctors, 7)?.slots).toEqual([2, 3, 1]);
    for (const [slot, id] of planForDay(ward, doctors, 8)!.slots.entries()) {
      if (id == null) continue;
      const commitment = doctors[id - 1].hospitalDutyCommitment;
      const window = hospitalDutyWindow(8, slot);
      expect(commitment).toMatchObject({
        day: 8, hospitalId: WARD_ID, startTick: window.startTick, endTick: window.endTick,
      });
    }
  });
});

describe('A2 persistence and cold start', () => {
  it('round-trips the committed plan and doctor commitment through a save-shaped clone', () => {
    const { ward, doctors } = stableRoster(3);
    planForDay(ward, doctors, 0);
    const saved = JSON.parse(JSON.stringify({ ward, doctors }));
    expect(saved.ward.hospitalDutyPlan).toEqual(ward.hospitalDutyPlan);
    expect(saved.doctors[0].hospitalDutyCommitment).toEqual(doctors[0].hospitalDutyCommitment);

    const restoredWard = saved.ward as Building;
    const restoredDoctors = saved.doctors as Entity[];
    const state = at(0, 10, restoredWard, restoredDoctors);
    expect(doctorHospitalDuty(state, restoredWard, restoredDoctors[0]).current).toBeNull();
    expect(doctorHospitalDuty(state, restoredWard, restoredDoctors[1]).current).toEqual({
      startTick: 8 * TICKS_PER_HOUR, endTick: 16 * TICKS_PER_HOUR,
    });
  });

  it('leaves a shift uncovered when the ward first gets a rota after that shift started', () => {
    const { ward, doctors } = stableRoster(3);
    const state = at(0, 10, ward, doctors);
    const before = structuredClone({ ward, doctors });
    expect(doctorHospitalDuty(state, ward, doctors[1]).current).toBeNull();
    expect(hospitalDoctorRoster(state, ward)).toEqual([{ doctorId: 3, startHour: 16, endHour: 24 }]);
    expect({ ward, doctors }).toEqual(before);
    reconcileHospitalDutyPlan(state, ward);
    expect(ward.hospitalDutyPlan?.slots).toEqual([null, null, 3]);
    expect(doctors[1].hospitalDutyCommitment).toBeUndefined();
  });

  it('recovers the exact active and future receipts when the ward rota is missing', () => {
    const { ward, doctors } = stableRoster(3);
    planForDay(ward, doctors, 0);
    delete ward.hospitalDutyPlan;
    ward.occupants.reverse();
    const state = at(0, 10, ward, doctors);
    const commitments = structuredClone(doctors.map(doctor => doctor.hospitalDutyCommitment));
    expect(doctorHospitalDuty(state, ward, doctors[1]).current).toEqual(hospitalDutyWindow(0, 1));
    expect(doctorHospitalDuty(state, ward, doctors[2], true).upcoming).toEqual(hospitalDutyWindow(0, 2));
    expect(ward.hospitalDutyPlan).toBeUndefined();
    reconcileHospitalDutyPlan(state, ward);
    expect(ward).toMatchObject({ hospitalDutyPlan: { slots: [null, 2, 3] } });
    expect(doctors.map(doctor => doctor.hospitalDutyCommitment)).toEqual(commitments);
  });

  it('discards a malformed stored plan or commitment instead of trusting it', () => {
    const { ward, doctors } = stableRoster(3);
    (ward as unknown as Record<string, unknown>).hospitalDutyPlan = { day: 0, slots: 'broken' };
    (doctors[0] as unknown as Record<string, unknown>).hospitalDutyCommitment = { day: NaN };
    const state = at(0, 0, ward, doctors);
    expect(doctorHospitalDuty(state, ward, doctors[0]).current).not.toBeNull();
    reconcileHospitalDutyPlan(state, ward);
    expect(ward.hospitalDutyPlan?.slots).toEqual([1, 2, 3]);
  });

  it('reports only the committed, still-assigned doctor as on duty to the inspector', () => {
    const { ward, doctors } = stableRoster(3);
    planForDay(ward, doctors, 0);
    const state = at(0, 9, ward, doctors);
    reconcileHospitalDutyPlan(state, ward);
    expect((doctorHospitalDuty(state, ward, doctors[1]).current != null)).toBe(true);
    expect((doctorHospitalDuty(state, ward, doctors[0]).current != null)).toBe(false);
    doctors[1].workerBuildingId = 99;
    expect((doctorHospitalDuty(state, ward, doctors[1]).current != null)).toBe(false);
  });

  it('keeps the ward-round projection on the committed slot', () => {
    const { ward, doctors } = stableRoster(3);
    planForDay(ward, doctors, 0);
    const state = at(0, 9, ward, doctors);
    expect(doctorHospitalDuty(state, ward, doctors[1]).current).toEqual({
      startTick: 8 * TICKS_PER_HOUR, endTick: 16 * TICKS_PER_HOUR,
    });
    expect(doctorHospitalDuty(state, ward, doctors[2]).current).toBeNull();
  });
});

describe('A2 upcoming duty', () => {
  it('offers the committed later slot today before the stable projection', () => {
    const { ward, doctors } = stableRoster(3);
    const state = at(0, 10, ward, doctors);
    const upcoming = doctorHospitalDuty(state, ward, doctors[2], true).upcoming;
    expect(upcoming).toEqual({
      startTick: 16 * TICKS_PER_HOUR, endTick: 24 * TICKS_PER_HOUR,
    });
  });

  it('reaches the next midnight shift from the previous evening', () => {
    const { ward, doctors } = stableRoster(3);
    const nightDoctor = doctors[1];
    const state = at(0, 23, ward, doctors);
    const before = doctorHospitalDuty(state, ward, nightDoctor, true);
    expect(before.current).toBeNull();
    expect(before.upcoming).toEqual({
      startTick: TICKS_PER_DAY, endTick: TICKS_PER_DAY + 8 * TICKS_PER_HOUR,
    });
  });

  it('skips an unsafe projected shift instead of promising less than eight hours of rest', () => {
    const { ward, doctors } = stableRoster(3);
    const [, b] = doctors;
    b.hospitalDutyCommitment = {
      day: 0, hospitalId: WARD_ID,
      startTick: 16 * TICKS_PER_HOUR, endTick: 24 * TICKS_PER_HOUR,
    };
    const state = at(0, 20, ward, doctors);
    const upcoming = doctorHospitalDuty(state, ward, b, true).upcoming;
    // Tomorrow's preferred night shift has no rest. The forecast must match the safe allocator.
    expect(upcoming).not.toBeNull();
    expect(upcoming!.startTick).toBeGreaterThanOrEqual(TICKS_PER_DAY + 8 * TICKS_PER_HOUR);
    const future = at(getAbsoluteCalendarDay(upcoming!.startTick), 0, ward, doctors);
    reconcileHospitalDutyPlan(future, ward);
    future.tick = upcoming!.startTick;
    expect(doctorHospitalDuty(future, ward, b).current).toEqual(upcoming);
  });

  it('does not search a future calendar unless lookahead is requested', () => {
    const { ward, doctors } = stableRoster(3);
    const state = at(0, 23, ward, doctors);
    const currentOnly = doctorHospitalDuty(state, ward, doctors[1]);
    expect(currentOnly.upcoming).toBeUndefined();
    expect(currentOnly.current).toBeNull();
  });
});

describe('hospital shift display windows', () => {
  it('provides complete display windows from the same shift owner', () => {
    expect(HOSPITAL_SHIFT_WINDOWS.map((shift) => shift.label)).toEqual(['Night', 'Day', 'Evening']);
    expect(HOSPITAL_SHIFT_WINDOWS.map((shift) => [shift.startHour, shift.endHour]))
      .toEqual([[0, 8], [8, 16], [16, 24]]);
    expect(HOSPITAL_SHIFT_HOURS).toBe(8);
  });
});
