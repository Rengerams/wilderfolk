import { describe, expect, it } from 'vitest';
import { gameTick } from '../src/game/gameEngine';
import { initGame } from '../src/game/worldGen';
import { TICKS_PER_DAY, TICKS_PER_HOUR, getAbsoluteCalendarDay, isWorkDay } from '../src/game/dayCycleClock';
import { setHumanBirthFromAge } from '../src/game/dayCycle';
import { BuildingType, JobType, type Entity, type WorldState } from '../src/game/gameTypes';
import { finishedBuilding, human } from '../src/test/factories';
import { CAREER_SPECIALIZATION } from '../src/game/careers/careerProgression';
import { doctorTreatNearby, treatPatientAtHospital } from '../src/game/hospitalCare';
import { resolveCivicPetition } from '../src/game/townHall';
import { personDayRoll } from '../src/game/simRng';
import { initialHumanNeeds } from '../src/game/simulation/humanPhysiology';
import { creditChildSchoolDay, SCHOOL_DAY_MIN_TICKS } from '../src/game/education';
import { genomeFrom } from './helpers/genome';
import { rebuildEntityByIdMap } from '../src/game/entityIndex';
import { invalidateCachedEntityByType } from '../src/game/entityTypeCache';
import { buildSaveData, loadGameFromParsed } from '../src/game/saveLoad';
import { createInitialView } from '../src/game/viewState';
import { extractSimTickDelta } from '../src/game/simBuffers/simDelta';

const { days, skill, serviceFactor } = CAREER_SPECIALIZATION;
const day = days + 3;

function specialist(id: number, job: JobType, buildingId: number, active: boolean, x = 200): Entity {
  return human(id, { job, workerBuildingId: buildingId, x, y: 200, genomeV2: genomeFrom(),
    skills: { [job]: skill }, careerHistory: { [job]: { days: active ? days : days - 1, lastDay: day - 1 } } });
}

function install(world: WorldState, people: Entity[], buildings: WorldState['buildings']): void {
  world.entities = people;
  world.buildings = buildings;
  world.villageLeaderId = null;
  world.electionCeremony = null;
  world.pendingElectionYear = null;
  world.humanPopulation = people.length;
  for (const person of people) setHumanBirthFromAge(person, person.age, world.tick);
  rebuildEntityByIdMap(world);
  invalidateCachedEntityByType(world);
}

describe('earned service specialization', () => {
  it('improves real ward rounds only for the specialist attending the correct hospital', () => {
    const gains: number[] = [];
    for (const [active, present] of [[false, true], [true, true], [true, false]] as const) {
      const world = initGame({ seed: 614, skipTerrain: true });
      const ward = finishedBuilding(2001, BuildingType.Hospital, { x: 200, y: 200, occupants: [1001] });
      const doctor = specialist(1001, JobType.Doctor, ward.id, active, present ? 200 : 900);
      const patient = human(1002, { x: 200, y: 200, needs: initialHumanNeeds(8) });
      install(world, [doctor, patient], [ward]);
      const firstDay = Array.from({ length: 60 }, (_, i) => day + i).find(d =>
        personDayRoll(doctor.id, d * TICKS_PER_DAY, 901 + patient.id) <= 0.35)!;
      world.tick = firstDay * TICKS_PER_DAY + 10 * TICKS_PER_HOUR;
      expect(doctorTreatNearby(world, doctor, ward, [patient])).toBe(present);
      gains.push(patient.needs!.stamina - 8);
      expect(doctor.careerHistory?.doctor?.days).toBe(active ? days : days - 1);
    }
    expect(gains[0]).toBeGreaterThan(0);
    expect(gains[1]).toBeCloseTo(gains[0]! * serviceFactor, 8);
    expect(gains[2]).toBe(0);
  });

  it('presence claims for an absent specialist do not add a treatment bonus', () => {
    const world = initGame({ seed: 614, skipTerrain: true });
    const ward = finishedBuilding(2001, BuildingType.Hospital, { x: 200, y: 200, occupants: [1001] });
    const doctor = specialist(1001, JobType.Doctor, ward.id, true, 900);
    const patient = human(1002, { x: 200, y: 200, needs: initialHumanNeeds(8) });
    install(world, [doctor, patient], [ward]);
    world.tick = day * TICKS_PER_DAY;
    expect(treatPatientAtHospital(world, patient, ward, { doctorPresent: true, doctorId: doctor.id })).toBe(true);
    expect(patient.needs!.stamina - 8).toBeCloseTo(1.6 + (0.55 + 0.2 + 0.35) * 2.8);
    expect(doctor.skills!.doctor).toBe(skill);
  });

  it('improves comfort in a genuine civic hearing without inventing reputation, aid or career days', () => {
    const gains: number[] = [];
    for (const [active, present, assigned] of [[false, true, true], [true, true, true], [true, false, true], [true, true, false]] as const) {
      const world = initGame({ seed: 615, skipTerrain: true });
      const hall = finishedBuilding(2001, BuildingType.TownHall, { x: 200, y: 200, occupants: [1001] });
      const official = specialist(1001, JobType.Official, hall.id, active, present ? 200 : 900);
      if (!assigned) official.workerBuildingId = undefined;
      const petitioner = human(1002, { x: 200, y: 200, needs: initialHumanNeeds(30) });
      install(world, [official, petitioner], [hall]);
      const tick = Array.from({ length: 150 }, (_, i) => (day + i) * TICKS_PER_DAY + 10 * TICKS_PER_HOUR).find(t =>
        personDayRoll(petitioner.id, t, 821 + getAbsoluteCalendarDay(t)) <= 0.4
        && personDayRoll(petitioner.id, t, 823) < 0.55)!;
      world.tick = tick;
      petitioner.griefUntilTick = tick + TICKS_PER_DAY;
      expect(resolveCivicPetition(world, petitioner, hall)).toEqual({ kind: 'heard' });
      gains.push(petitioner.needs!.stamina - 30);
      expect(resolveCivicPetition(world, petitioner, hall)).toEqual({ kind: 'none' });
      expect(official.careerHistory?.official?.days).toBe(active ? days : days - 1);
      if (!present || !assigned) expect(official.skills!.official).toBe(skill);
    }
    expect(gains[0]).toBeCloseTo(1.2);
    expect(gains[1]).toBeCloseTo(gains[0]! * serviceFactor);
    expect(gains[2]).toBeCloseTo(gains[0]!);
    expect(gains[3]).toBeCloseTo(gains[0]!);
  });

  it('records only actual specialist-taught classroom ticks from gameTick and preserves them across save and worker delta', () => {
    const world = initGame({ seed: 616, skipTerrain: true });
    const classDay = Array.from({ length: 8 }, (_, i) => day + i).find(d => isWorkDay(d * TICKS_PER_DAY))!;
    world.tick = classDay * TICKS_PER_DAY + 9 * TICKS_PER_HOUR - 1;
    const school = finishedBuilding(2001, BuildingType.School, { x: 200, y: 200, occupants: [1001] });
    const home = finishedBuilding(2002, BuildingType.House, { x: 170, y: 200, occupants: [1001, 1002] });
    const teacher = specialist(1001, JobType.Teacher, school.id, true);
    teacher.residenceBuildingId = home.id;
    const pupil = human(1002, { age: 10, isJuvenile: true, x: 200, y: 200, genomeV2: genomeFrom(),
      schoolBuildingId: school.id, residenceBuildingId: home.id });
    install(world, [teacher, pupil], [school, home]);
    gameTick(world, { minX: 0, maxX: 1000, minY: 0, maxY: 1000 });
    expect(pupil.schoolTicksToday).toBe(1);
    expect(pupil.schoolSpecialistTicksToday).toBe(1);
    teacher.skills!.teacher = skill - 1;
    gameTick(world, { minX: 0, maxX: 1000, minY: 0, maxY: 1000 });
    expect(pupil.schoolTicksToday).toBe(2);
    expect(pupil.schoolSpecialistTicksToday).toBe(1);
    const saved = buildSaveData(world, createInitialView(world.width, world.height));
    const restored = loadGameFromParsed(saved)!.world.entities.find(e => e.id === pupil.id)!;
    expect(restored.schoolSpecialistTicksToday).toBe(1);
    const corrupt = structuredClone(saved);
    const corruptPupil = (corrupt.entities as Entity[]).find(e => e.id === pupil.id)!;
    corruptPupil.schoolSpecialistTicksToday = 200;
    expect(loadGameFromParsed(corrupt)!.world.entities.find(e => e.id === pupil.id)?.schoolSpecialistTicksToday).toBeUndefined();
    const delta = extractSimTickDelta(world);
    expect(delta.aliveEntities.find(e => e.id === pupil.id)?.schoolSpecialistTicksToday).toBe(1);
    // Raw attendance is not inferred as specialist instruction from career status.
    pupil.schoolTicksToday = SCHOOL_DAY_MIN_TICKS - 3;
    pupil.schoolSpecialistTicksToday = pupil.schoolTicksToday;
    const ordinary = { ...pupil, schoolSpecialistTicksToday: undefined };
    creditChildSchoolDay(ordinary);
    creditChildSchoolDay(pupil);
    expect(ordinary.schoolDays ?? 0).toBe(0);
    expect(pupil.schoolDays).toBe(1);
    expect(pupil.schoolTicksToday).toBe(0);
    expect(pupil.schoolSpecialistTicksToday).toBeUndefined();
    creditChildSchoolDay(pupil);
    expect(pupil.schoolDays).toBe(1);
  });
});
