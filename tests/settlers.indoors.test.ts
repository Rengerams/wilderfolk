import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { building, human } from '../src/test/factories';
import { BuildingType, EntityType, JobType, type WorldState } from '../src/game/gameTypes';
import { commuteDistanceToBuilding, commuteHumanToBuilding, enterHumanBuilding, homeStandPosition, humanBuildingTarget, isCommutingToBuilding } from '../src/game/simulation/humanMovement';
import { buildingAccessPoint } from '../src/game/buildingAccess';
import { tickHumanHospitalPatientCare } from '../src/game/humanHospitalBehavior';
import { packEntityRenderMeta, buildRenderEntityShim } from '../src/game/simBuffers/entityRenderMeta';
import { packRenderSoA } from '../src/game/simBuffers/packRenderSoA';
import { createRenderSoAReader } from '../src/game/simBuffers/renderSoAReader';
import { gameTick } from '../src/game/gameTick';
import { createEntity } from '../src/game/entityFactory';
import { buildSaveData } from '../src/game/saveLoad';
import { initGame } from '../src/game/worldGen';
import { buildRenderSnapshot } from '../src/game/renderSnapshot';
import { createInitialView } from '../src/game/viewState';
import { _cachedHumans, resetEntityCaches, updateCachedEntitiesFromSoA } from '../src/game/renderer/entityCache';
import { observeIndoorPatients } from '../src/game/virtualPlayer';
import { TICKS_PER_HOUR } from '../src/game/dayCycleClock';
import { PREGNANCY_TICKS } from '../src/game/dayCycle';
import { prefersHomeTonightFor } from '../src/game/humanSchedule';
import { canPursueSecretAffair } from '../src/game/simulation/humanRelationships';
import { drawHumans, drawLeaderAuraOverlay } from '../src/game/renderer/humans';

describe('settlers inside buildings', () => {
  it.each([BuildingType.House, BuildingType.Hospital, BuildingType.School, BuildingType.Prison,
    BuildingType.Hotel, BuildingType.Tavern, BuildingType.Mill, BuildingType.Blacksmith,
    BuildingType.TownHall, BuildingType.Church, BuildingType.Greenhouse, BuildingType.Mine])('enters completed %s only after arriving', (type) => {
    const home = building(0, type, { x: 300, y: 300, occupants: [1] });
    const person = human(1, { x: -1000, y: -1000 });
    expect(commuteHumanToBuilding(person, home, 2)).toBe(false);
    expect(person.indoorBuildingId).toBeUndefined();
    Object.assign(person, buildingAccessPoint(home));
    expect(commuteHumanToBuilding(person, home, 2)).toBe(true);
    // Arrival is not entry: the activity decides, so the commuter leaves indoor state alone.
    expect(person.indoorBuildingId).toBeUndefined();
    expect([person.vx, person.vy]).toEqual([0, 0]);
    commuteDistanceToBuilding(person, home);
    enterHumanBuilding(person, home);
    expect(person.indoorBuildingId).toBe(0);
    commuteHumanToBuilding(person, building(2, type, { x: 1000, y: 1000 }), 2);
    expect(person.indoorBuildingId).toBe(0);
  });

  it.each([BuildingType.Farm, BuildingType.Quarry, BuildingType.HuntingSpot, BuildingType.FishingSpot,
    BuildingType.Market, BuildingType.Graveyard, BuildingType.Well, BuildingType.Watchtower])('keeps non-work visits to outdoor %s visible', (type) => {
    const person = human(1);
    enterHumanBuilding(person, building(1, type));
    expect(person.indoorBuildingId).toBeUndefined();
  });

  it.each([BuildingType.Farm, BuildingType.Quarry, BuildingType.Market, BuildingType.Graveyard,
    BuildingType.HuntingSpot, BuildingType.FishingSpot])('hides an on-duty worker at %s after arrival', (type) => {
    const person = human(1);
    enterHumanBuilding(person, building(1, type), true);
    expect(person.indoorBuildingId).toBe(1);
  });

  it.each([false, true])('shares outdoor workplace entry and departure (apprentice: %s)', (apprentice) => {
    const world = initGame({ skipTerrain: true, seed: 628 });
    world.worldMap = null;
    const farm = building(10, BuildingType.Farm, { x: 300, y: 300, occupants: [1] });
    const worker = human(1, {
      ...buildingAccessPoint(farm), job: JobType.Farmer, workerBuildingId: farm.id,
      ...(apprentice ? { apprenticeId: 2, skills: { [JobType.Farmer]: 80 } } : {}),
    });
    const learner = human(2, { x: 100, y: 100, apprenticeOfId: 1 });
    const attendee = apprentice ? learner : worker;
    world.entities = apprentice ? [worker, learner] : [worker];
    world.buildings = [farm];
    world.entityByType = undefined;
    world.entityById = undefined;
    world.paused = false;
    world.tick = 10 * TICKS_PER_HOUR;
    world.lastProcessedCalendarDay = 0;

    if (apprentice) {
      gameTick(world);
      expect(learner.indoorBuildingId).toBeUndefined();
      expect(learner.schedulePresentTicksToday ?? 0).toBe(0);
      Object.assign(learner, buildingAccessPoint(farm));
    }
    gameTick(world);
    expect(attendee.indoorBuildingId).toBe(farm.id);
    expect(attendee.schedulePresentTicksToday ?? 0).toBeGreaterThan(0);
    gameTick(world);
    expect(attendee.indoorBuildingId).toBe(farm.id);

    world.tick = 16 * TICKS_PER_HOUR;
    gameTick(world);
    expect(attendee.indoorBuildingId).toBeUndefined();
    expect(worker.job).toBe(JobType.Farmer);
    expect(worker.workerBuildingId).toBe(farm.id);
    if (apprentice) {
      expect(learner.workerBuildingId).toBeUndefined();
      expect(learner.apprenticeOfId).toBe(worker.id);
      expect(farm.occupants).not.toContain(learner.id);
    }
  });

  it.each([false, true])('charges absence as actual activity rather than scheduled labour (walking: %s)', (walking) => {
    const world = initGame({ skipTerrain: true, seed: 629 });
    world.worldMap = null;
    const farm = building(10, BuildingType.Farm, { x: 300, y: 300, occupants: [1] });
    const worker = human(1, {
      x: 100, y: 100, vx: walking ? 1 : 0, job: JobType.Farmer, workerBuildingId: farm.id,
      needs: { nutrition: 100, rest: 100, stamina: 100 },
    });
    world.entities = [worker];
    world.buildings = [farm];
    world.entityByType = undefined;
    world.entityById = undefined;
    world.paused = false;
    world.tick = 10 * TICKS_PER_HOUR + 1;
    world.lastProcessedCalendarDay = 0;
    gameTick(world);
    expect(worker.scheduleWorkedTicksToday).toBe(1);
    expect(worker.schedulePresentTicksToday ?? 0).toBe(0);
    expect(worker.needs!.stamina).toBeCloseTo(100 - (walking ? 5 : 2) / TICKS_PER_HOUR, 6);
    expect(worker.needs!.nutrition).toBeCloseTo(100 - (1.2 + (walking ? 0.12 : 0)) / TICKS_PER_HOUR, 6);
    Object.assign(worker, buildingAccessPoint(farm), { vx: 0, vy: 0 });
    const before = { ...worker.needs! };
    gameTick(world);
    expect(worker.schedulePresentTicksToday).toBe(1);
    expect(worker.needs!.nutrition).toBeCloseTo(before.nutrition - 1.36 / TICKS_PER_HOUR, 6);
    expect(worker.needs!.stamina).toBeLessThan(before.stamina - 2 / TICKS_PER_HOUR);
    expect(worker.workerBuildingId).toBe(farm.id);
  });

  it('charges a witnessed construction shift without a regular employment pointer', () => {
    const world = initGame({ skipTerrain: true, seed: 629 });
    world.worldMap = null;
    const site = building(10, BuildingType.House, {
      x: 300, y: 300, completed: false, constructionProgress: 10, occupants: [1],
    });
    const worker = human(1, {
      ...buildingAccessPoint(site), needs: { nutrition: 100, rest: 100, stamina: 100 },
    });
    world.entities = [worker];
    world.buildings = [site];
    world.entityByType = undefined;
    world.entityById = undefined;
    world.paused = false;
    world.tick = 10 * TICKS_PER_HOUR + 1;
    world.lastProcessedCalendarDay = 0;
    gameTick(world);
    expect(worker.workerBuildingId).toBeUndefined();
    expect(worker.schedulePresentTicksToday).toBe(1);
    expect(worker.needs!.nutrition).toBeCloseTo(100 - 1.36 / TICKS_PER_HOUR, 6);
    expect(worker.needs!.stamina).toBeLessThan(100 - 2 / TICKS_PER_HOUR);
  });

  it('starts the long existing home commute before the assignment limit would allow bedtime', () => {
    const world = initGame({ skipTerrain: true, seed: 629 });
    world.worldMap = null;
    const home = building(9, BuildingType.House, { x: 200, y: 300, occupants: [1] });
    const farm = building(10, BuildingType.Farm, { x: 1400, y: 300, occupants: [1] });
    const worker = human(1, {
      ...buildingAccessPoint(farm), job: JobType.Farmer, workerBuildingId: farm.id,
      residenceBuildingId: home.id, needs: { nutrition: 100, rest: 70, stamina: 100 },
    });
    world.entities = [worker];
    world.buildings = [home, farm];
    world.entityByType = undefined;
    world.entityById = undefined;
    world.paused = false;
    world.tick = 19 * TICKS_PER_HOUR;
    world.lastProcessedCalendarDay = 0;
    gameTick(world);
    expect(isCommutingToBuilding(worker, home)).toBe(true);
    expect(worker.workerBuildingId).toBe(farm.id);
    expect(worker.needs!.rest).toBeLessThan(70);
  });

  it('keeps the existing day-job commute as the worker approaches before the one-hour departure band', () => {
    const world = initGame({ skipTerrain: true, seed: 629 });
    world.worldMap = null;
    const home = building(9, BuildingType.House, { x: 200, y: 300, occupants: [1] });
    const farm = building(10, BuildingType.Farm, { x: 1400, y: 300, occupants: [1] });
    const worker = human(1, {
      ...buildingAccessPoint(home), job: JobType.Farmer, workerBuildingId: farm.id,
      residenceBuildingId: home.id, needs: { nutrition: 100, rest: 90, stamina: 100 },
    });
    world.entities = [worker];
    world.buildings = [home, farm];
    world.entityByType = undefined;
    world.entityById = undefined;
    world.paused = false;
    world.tick = 5 * TICKS_PER_HOUR;
    world.lastProcessedCalendarDay = 0;
    gameTick(world);
    expect(isCommutingToBuilding(worker, farm)).toBe(true);

    // A faster paved stretch has brought the worker closer: the remaining direct ETA is
    // below the time until duty, but the committed commute must not reverse to sleep/leisure.
    worker.x = 1300;
    worker.y = 300;
    gameTick(world);
    expect(isCommutingToBuilding(worker, farm)).toBe(true);
    expect(worker.schedulePresentTicksToday ?? 0).toBe(0);
  });

  it('lets an on-duty farmer hunt emergency food instead of freezing the pursuit indoors', () => {
    const world = initGame({ skipTerrain: true, seed: 629 });
    world.worldMap = null;
    const farm = building(10, BuildingType.Farm, { x: 300, y: 300, occupants: [1] });
    const worker = human(1, {
      ...buildingAccessPoint(farm), job: JobType.Farmer, workerBuildingId: farm.id,
      needs: { nutrition: 10, rest: 100, stamina: 100 },
    });
    const deer = createEntity(EntityType.Deer, worker.x + 60, worker.y, 2);
    world.entities = [worker, deer];
    world.buildings = [farm];
    world.resources.food = 0;
    world.entityByType = undefined;
    world.entityById = undefined;
    world.paused = false;
    world.tick = 10 * TICKS_PER_HOUR + 1;
    world.lastProcessedCalendarDay = 0;

    const startX = worker.x;
    gameTick(world);
    expect(worker.huntTargetId).toBe(deer.id);
    expect(worker.indoorBuildingId).toBeUndefined();
    expect(worker.x).toBeGreaterThan(startX);
  });

  it('keeps construction crews outside', () => {
    const person = human(1);
    enterHumanBuilding(person, building(1, BuildingType.Hospital, { completed: false }));
    expect(person.indoorBuildingId).toBeUndefined();
  });

  it('admits a pregnant patient already at the ward instead of leaving her outside', () => {
    const ward = building(0, BuildingType.Hospital, { x: 100, y: 100 });
    // Past the pregnancy hospital threshold, so this is the routing rule under test.
    const person = human(1, { x: 110, y: 110, pregnant: true, pregnancyProgress: PREGNANCY_TICKS });
    tickHumanHospitalPatientCare({ state: { tick: 5 } as WorldState, entity: person, staffedHospitals: [ward], speed: 2 });
    expect(person.indoorBuildingId).toBe(0);
    person.x = 1000;
    tickHumanHospitalPatientCare({ state: { tick: 5 } as WorldState, entity: person, staffedHospitals: [ward], speed: 2 });
    expect(person.indoorBuildingId).toBeUndefined();
  });

  it('keeps a pregnant patient indoors across real simulation ticks and releases her when care ends', () => {
    const world = initGame({ skipTerrain: true, seed: 622 });
    world.worldMap = null;
    world.entities = [human(1, { x: 110, y: 110, gender: 'female', pregnant: true, pregnancyProgress: 900, pregnancyDueProgress: 1000 }),
      human(2, { x: 100, y: 120, job: 'doctor', workerBuildingId: 0 })];
    world.buildings = [building(0, BuildingType.Hospital, { x: 100, y: 100, occupants: [2], staffingMode: 'manual' })];
    world.entityByType = undefined;
    world.entityById = undefined;
    world.paused = false;
    world.tick = 0;
    for (let count = 0; count < 3; count++) gameTick(world);
    const patient = world.entities.find((entry) => entry.id === 1)!;
    expect(patient.indoorBuildingId).toBe(0);
    expect(patient.alive).toBe(true);
    expect(patient.pregnancyProgress).toBeGreaterThan(900);
    expect(observeIndoorPatients(world).patients).toContainEqual({ id: 1, indoorBuildingId: 0, hospitalId: 0 });
    const fixtureDirectory = process.env.INDOOR_SMOKE_FIXTURE_DIR;
    if (fixtureDirectory) {
      mkdirSync(fixtureDirectory, { recursive: true });
      world.paused = true;
      const view = createInitialView(world.width, world.height);
      view.camera.x = 100;
      view.camera.y = 100;
      view.camera.zoom = 1.5;
      writeFileSync(join(fixtureDirectory, 'indoors.json'), JSON.stringify(buildSaveData(world, view)));
    }
    patient.pregnant = false;
    patient.needs!.stamina = 100;
    world.paused = false;
    gameTick(world);
    expect(patient.indoorBuildingId).toBeUndefined();
  });


  it('stops crediting workplace presence at the individual 85% stage without clearing the job', () => {
    const world = initGame({ skipTerrain: true, seed: 626 });
    world.worldMap = null;
    const mother = world.entities.find((person) =>
      person.alive && person.type === EntityType.Human && person.gender === 'female');
    if (!mother) throw new Error('missing founding mother');
    const farm = building(world.nextBuildingId++, BuildingType.Farm, { x: mother.x + 80,
      y: mother.y + 40, occupants: [mother.id], completed: true });
    const doctor = world.entities.find((person) => person.id !== mother.id && person.type === EntityType.Human)!;
    const ward = building(world.nextBuildingId++, BuildingType.Hospital, {
      x: mother.x + 300, y: mother.y + 300, occupants: [doctor.id], completed: true,
    });
    doctor.job = JobType.Doctor;
    doctor.workerBuildingId = ward.id;
    world.buildings.push(farm, ward);
    Object.assign(mother, humanBuildingTarget(farm, mother.id));
    mother.job = JobType.Farmer;
    mother.workerBuildingId = farm.id;
    mother.pregnant = true;
    mother.pregnancyDueProgress = 1000;
    mother.pregnancyProgress = 840;
    world.paused = false;
    world.tick = 10 * TICKS_PER_HOUR;

    gameTick(world);
    const workedBefore = mother.schedulePresentTicksToday ?? 0;
    expect(workedBefore).toBeGreaterThan(0);

    mother.pregnancyProgress = 850;
    gameTick(world);
    expect(mother.schedulePresentTicksToday).toBe(workedBefore);
    expect(mother.job).toBe(JobType.Farmer);
    expect(mother.workerBuildingId).toBe(farm.id);
  });

  it('observes missing, outdoor and dead patients without claiming admission', () => {
    const world = initGame({ skipTerrain: true, seed: 623 });
    world.buildings = [building(0, BuildingType.Hospital)];
    world.entities = [];
    expect(observeIndoorPatients(world).patients).toEqual([]);
    world.entities = [human(1, { pregnant: true, pregnancyProgress: 900, pregnancyDueProgress: 1000 }), human(2, { pregnant: true, alive: false, indoorBuildingId: 0 })];
    expect(observeIndoorPatients(world).patients).toEqual([{ id: 1, indoorBuildingId: null, hospitalId: null }]);
    world.entities[0].indoorBuildingId = 0;
    world.buildings[0].completed = false;
    expect(observeIndoorPatients(world).patients[0].hospitalId).toBeNull();
  });

  it('keeps an on-duty blacksmith at work instead of chasing an established affair', () => {
    const world = initGame({ skipTerrain: true, seed: 624 });
    world.worldMap = null;
    const workplace = building(0, BuildingType.Blacksmith, { x: 300, y: 300, occupants: [1], staffingMode: 'manual' });
    const person = human(1, { ...humanBuildingTarget(workplace, 1), gender: 'male',
      job: 'blacksmith', workerBuildingId: 0, relationshipStatus: 'married', partnerId: 2,
      affairPartnerId: 3, affairProgress: 30, residenceBuildingId: 4 });
    world.entities = [person,
      human(2, { x: 1500, y: 1500, gender: 'female', relationshipStatus: 'married', partnerId: 1, residenceBuildingId: 4 }),
      human(3, { x: 700, y: 700, gender: 'female', affairPartnerId: 1, affairProgress: 30, residenceBuildingId: 5 })];
    world.buildings = [workplace, building(4, BuildingType.House, { x: 1000, y: 1000, occupants: [1, 2] }),
      building(5, BuildingType.House, { x: 700, y: 700, occupants: [3] })];
    world.entityByType = undefined;
    world.entityById = undefined;
    world.paused = false;
    world.tick = 10 * TICKS_PER_HOUR + 1;
    world.lastProcessedCalendarDay = 0;
    gameTick(world);
    expect(person.indoorBuildingId).toBe(workplace.id);
    expect(person.schedulePresentTicksToday ?? 0).toBeGreaterThan(0);
    expect(person.affairPartnerId).toBe(3);
    expect(canPursueSecretAffair(person, 10, workplace, world.buildings, world.entityById!, world.tick)).toBe(false);
    expect(canPursueSecretAffair(person, 16, workplace, world.buildings, world.entityById!, world.tick)).toBe(true);
  });

  it('lets a zero-stamina resident reach the house rather than freezing the home commute', () => {
    const world = initGame({ skipTerrain: true, seed: 625 });
    world.worldMap = null;
    const nightTick = 23 * TICKS_PER_HOUR;
    const residentId = Array.from({ length: 50 }, (_, index) => 346 + index).find((id) =>
      prefersHomeTonightFor(undefined, id, nightTick, 23)
      && prefersHomeTonightFor(undefined, id, nightTick + TICKS_PER_HOUR, 0));
    expect(residentId).toBeDefined();
    const home = building(7, BuildingType.House, {
      x: 220, y: 220, width: 40, height: 36, occupants: [residentId!],
    });
    const porch = homeStandPosition(home, residentId!);
    const person = human(residentId!, {
      x: porch.x - 40, y: porch.y, residenceBuildingId: home.id,
      needs: { nutrition: 80, rest: 70, stamina: 0, severeHungerTicks: 0, breakUntilRecovered: true },
    });
    world.entities = [person];
    world.buildings = [home];
    // Replacing the generated colony also replaces its elected leader.
    world.villageLeaderId = null;
    world.entityByType = undefined;
    world.entityById = undefined;
    world.paused = false;
    world.tick = nightTick - 1;
    world.lastProcessedCalendarDay = 0;

    const startX = person.x;
    for (let step = 0; step < 20 && person.indoorBuildingId !== home.id; step++) gameTick(world);
    expect(person.x).toBeGreaterThan(startX);
    expect(person.indoorBuildingId).toBe(home.id);
    const beforeSleep = person.needs!.rest;
    gameTick(world);
    expect(person.needs!.rest).toBeGreaterThan(beforeSleep);
  });

  it('credits prisoner sleep only on the tick after actual cell admission', () => {
    const world = initGame({ skipTerrain: true, seed: 630 });
    world.worldMap = null;
    const prison = building(7, BuildingType.Prison, { x: 300, y: 300, occupants: [1] });
    const person = human(1, {
      x: prison.x, y: prison.y, prisonBuildingId: prison.id,
      prisonerUntilTick: 48 * TICKS_PER_HOUR,
      needs: { nutrition: 80, rest: 40, stamina: 60, severeHungerTicks: 0 },
    });
    world.entities = [person];
    world.buildings = [prison];
    world.villageLeaderId = null;
    world.entityByType = undefined;
    world.entityById = undefined;
    world.paused = false;
    world.tick = 23 * TICKS_PER_HOUR - 1;
    world.lastProcessedCalendarDay = 0;

    gameTick(world);
    expect(person.needs!.rest).toBeLessThan(40);
    expect(person.indoorBuildingId).toBe(prison.id);
    const before = { ...person.needs! };
    gameTick(world);
    expect(person.needs!.rest - before.rest).toBeCloseTo(100 / (7 * TICKS_PER_HOUR));
    expect(person.needs!.stamina - before.stamina).toBeCloseTo(100 / (7 * TICKS_PER_HOUR));
    prison.completed = false;
    const restBefore = person.needs!.rest;
    gameTick(world);
    expect(person.needs!.rest).toBeLessThan(restBefore);
    expect(person.indoorBuildingId).toBeUndefined();
  });

  it('admits an established lover at the shared tryst house and credits sleep only after entry', () => {
    const world = initGame({ skipTerrain: true, seed: 626 });
    world.worldMap = null;
    const home = building(7, BuildingType.House, { x: 220, y: 220, width: 40, height: 36, occupants: [1, 2] });
    const loverHome = building(15, BuildingType.House, { x: 600, y: 600, occupants: [3] });
    const married = human(1, {
      x: 218, y: 239, gender: 'male', relationshipStatus: 'married', partnerId: 2,
      affairPartnerId: 3, residenceBuildingId: home.id,
      needs: { nutrition: 80, rest: 40, stamina: 60, severeHungerTicks: 0 },
    });
    const spouse = human(2, { x: 900, y: 900, gender: 'female', relationshipStatus: 'married',
      partnerId: 1, residenceBuildingId: home.id });
    const lover = human(3, { x: 222, y: 239, gender: 'female', relationshipStatus: 'single',
      affairPartnerId: 1, residenceBuildingId: loverHome.id,
      needs: { nutrition: 80, rest: 40, stamina: 60, severeHungerTicks: 0 } });
    world.entities = [married, spouse, lover];
    world.buildings = [home, loverHome];
    world.villageLeaderId = null;
    world.entityByType = undefined;
    world.entityById = undefined;
    world.paused = false;
    world.tick = 23 * TICKS_PER_HOUR - 1;
    world.lastProcessedCalendarDay = 0;

    gameTick(world);
    expect(married.indoorBuildingId).toBe(home.id);
    expect(lover.indoorBuildingId).toBe(home.id);
    const restBefore = lover.needs!.rest;
    gameTick(world);
    expect(lover.indoorBuildingId).toBe(home.id);
    expect(lover.needs!.rest).toBeGreaterThan(restBefore);
    expect(lover.residenceBuildingId).toBe(loverHome.id);
  });

  it('transports indoor presence through the actual worker render buffer and hides selected leaders too', () => {
    const world = initGame({ skipTerrain: true, seed: 621 });
    const person = human(1, { x: 100, y: 100, indoorBuildingId: 0 });
    world.entities = [person];
    world.buildings = [building(0, BuildingType.Hospital)];
    world.villageLeaderId = person.id;
    const packed = packRenderSoA(world);
    const reader = createRenderSoAReader(packed.buffer)!;
    const shim = buildRenderEntityShim(reader, 0, packEntityRenderMeta(person))!;
    expect(shim.indoorBuildingId).toBe(0);
    const view = createInitialView(world.width, world.height);
    view.selectedEntityId = person.id;
    view.selectedEntityIds = [person.id];
    view.camera.x = 100;
    view.camera.y = 100;
    view.camera.zoom = 1;
    const snapshot = buildRenderSnapshot(world, view, { renderSoA: reader, renderMetaBySlot: [packEntityRenderMeta(person)] });
    resetEntityCaches();
    updateCachedEntitiesFromSoA(snapshot, 1000, 800);
    expect(_cachedHumans.map((entry) => entry.id)).toEqual([person.id]);
    const paint = vi.fn();
    const ctx = new Proxy({}, { get: () => paint, set: () => true }) as CanvasRenderingContext2D;
    drawHumans(ctx, snapshot, 1000, 800);
    drawLeaderAuraOverlay(ctx, snapshot, 1000, 800);
    expect(paint).not.toHaveBeenCalled();
  });
});
