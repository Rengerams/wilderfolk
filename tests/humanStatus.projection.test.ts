import { describe, expect, it } from 'vitest';
import { initGame } from '../src/game/gameEngine';
import { BuildingType, MapSize, EntityType, JobType } from '../src/game/gameTypes';
import { TICKS_PER_DAY, TICKS_PER_HOUR } from '../src/game/dayCycle';
import { prefersHomeTonightFor } from '../src/game/humanSchedule';
import { DEFAULT_WORK_SCHEDULE } from '../src/game/workSchedule';
import { getHumanActivityProjection, getHumanActivityStatus } from '../src/game/humanStatus';
import { explainHumanMovement } from '../src/game/movementExplanation';
import { buildingAccessPoint } from '../src/game/buildingAccess';
import { commuteHumanToBuilding, setProjectedCommuteBuildingId } from '../src/game/simulation/humanMovement';
import { building, human } from '../src/test/factories';
import { testWorldMap } from '../src/test/worldMapFixtures';
import { beginNavigationTick, endNavigationTick, resetPathGridCaches, setCurrentPathMap, setNavigationTickNodeAllowanceForTests } from '../src/game/pathfinding';

describe('selected human activity projection', () => {
  it('returns stable read-only fields from the authoritative world', () => {
    const world = initGame({ villageName: 'Projection', size: MapSize.Medium, seed: 101 });
    const human = world.entities.find((entity) => entity.alive && entity.type === EntityType.Human);
    if (!human) throw new Error('Expected an initial human');
    const before = { tick: world.tick, x: human.x, y: human.y };

    const projection = getHumanActivityProjection(world, human);

    expect(projection.activity).toBeTypeOf('string');
    expect(projection.schedule.label).toMatch(/^(\d{2}:00–\d{2}:00|No assigned duty)$/);
    if (projection.workplace) {
      expect(projection.schedule.startHour).not.toBeNull();
      expect(projection.schedule.startHour!).toBeLessThan(projection.schedule.endHour!);
    } else {
      expect(projection.schedule).toEqual({ label: 'No assigned duty', startHour: null, endHour: null, onShift: false });
    }
    expect(projection.observedAtTick).toBe(world.tick);
    expect(projection.transition).toBeNull();
    expect(world.tick).toBe(before.tick);
    expect(human.x).toBe(before.x);
    expect(human.y).toBe(before.y);
  });

  it('shows an exhausted resident actually resting at a hotel instead of walking to a distant permanent home', () => {
    const world = initGame({ seed: 338, skipTerrain: true });
    world.tick = 23 * TICKS_PER_HOUR;
    const home = building(1, BuildingType.House, { x: 2200, y: 1200 });
    const hotel = building(2, BuildingType.Hotel, { x: 400, y: 1200 });
    const person = human(10810, { x: hotel.x, y: hotel.y, residenceBuildingId: home.id,
      indoorBuildingId: hotel.id, hotelStayBuildingId: hotel.id, hotelStayUntilTick: world.tick + 80,
      needs: { nutrition: 97, rest: 5, stamina: 21, sleepRecoveryUntilTick: world.tick + 30 } });
    world.entities = [person];
    world.buildings = [home, hotel];

    expect(getHumanActivityProjection(world, person)).toMatchObject({
      activity: 'Sleeping at hotel', home: { id: home.id }, target: { buildingId: hotel.id },
    });
    expect(explainHumanMovement(world, person.id)).toMatchObject({ status: 'none' });
    person.indoorBuildingId = undefined;
    person.x = 350;
    person.vx = 2;
    setProjectedCommuteBuildingId(person, hotel.id);
    expect(getHumanActivityProjection(world, person)).toMatchObject({ activity: 'Walking to hotel', target: { buildingId: hotel.id } });
    person.vx = 0;
    expect(getHumanActivityProjection(world, person)).toMatchObject({ activity: 'Hotel bed reserved', target: { buildingId: hotel.id } });
  });

  it('shows a real homeward route wait and does not invent a walk after recovery', () => {
    const world = initGame({ seed: 339, skipTerrain: true });
    world.tick = 23 * TICKS_PER_HOUR;
    const home = building(1, BuildingType.House, { x: 205, y: 125, width: 20, height: 20 });
    const wall = building(2, BuildingType.Wall, { x: 100, y: 120, width: 10, height: 130 });
    const person = human(3, { x: 55, y: 125, residenceBuildingId: home.id, needs: {
      nutrition: 97, rest: 0, stamina: 25, sleepRecoveryUntilTick: world.tick + 80,
    } });
    world.entities = [person];
    world.buildings = [home, wall];
    world.worldMap = testWorldMap({ tilesX: 40, tilesY: 30 });
    setCurrentPathMap(world.worldMap, world.buildings);
    setNavigationTickNodeAllowanceForTests(1);
    beginNavigationTick(world.tick);
    try {
      expect(commuteHumanToBuilding(person, home, 3)).toBe(false);
      expect(getHumanActivityProjection(world, person)).toMatchObject({ activity: 'Waiting for home route to sleep', target: { buildingId: home.id } });
      expect(explainHumanMovement(world, person.id)).toMatchObject({ status: 'pending' });
    } finally { endNavigationTick(); setCurrentPathMap(null); resetPathGridCaches(); }
    person.x = 40;
    person.vx = person.vy = 0;
    person.needs!.sleepRecoveryUntilTick = undefined;
    person.needs!.rest = 90;
    world.tick = (TICKS_PER_DAY + 9 * TICKS_PER_HOUR);
    expect(getHumanActivityProjection(world, person)).toMatchObject({ activity: 'Idle away from home', target: null });
  });

  it('reports a deployed soldier as away with the war-band, not walking home', () => {
    const world = initGame({ villageName: 'Deployed', size: MapSize.Medium, seed: 103 });
    const human = world.entities.find((entity) => entity.alive && entity.type === EntityType.Human);
    if (!human) throw new Error('Expected an initial human');
    human.raidDeploymentId = 'raid-1';

    expect(getHumanActivityStatus(world, human)).toBe('Away with the war-band');
  });

  it('does not describe a child near a Hunting Spot as a working hunter', () => {
    const world = initGame({ villageName: 'Child Activity', size: MapSize.Medium, seed: 102 });
    const child = world.entities.find((entity) => entity.alive && entity.type === EntityType.Human);
    if (!child) throw new Error('Expected a human');
    child.age = 1;
    child.isJuvenile = true;
    child.workerBuildingId = undefined;
    child.residenceBuildingId = undefined;
    child.huntTargetId = undefined;
    const spot = {
      id: 90001, type: BuildingType.HuntingSpot, x: 500, y: 500,
      width: 40, height: 40, occupants: [], level: 1,
      constructionProgress: 1, completed: true, health: 100,
      maxHealth: 100, spriteScale: 1, buildAnimTimer: 0,
    };
    world.buildings = [spot];
    child.x = 520;
    child.y = 520;

    const projection = getHumanActivityProjection(world, child);

    expect(projection.activity).toBe('Free time');
    expect(projection.schedule.label).toBe('Child — no work schedule');
    expect(projection.schedule.onShift).toBe(false);
    expect(projection.workReason.code).toBe('no-post');
    expect(projection.target).toBeNull();
  });

  it('shows the persisted school duty of a sixteen-year-old and distinguishes teacher absence and travel', () => {
    const world = initGame({ villageName: 'School Projection', size: MapSize.Medium, seed: 108 });
    const [child, teacher] = world.entities.filter((e) => e.alive && e.type === EntityType.Human);
    if (!child || !teacher) throw new Error('Expected two settlers');
    const school = {
      id: 90003, type: BuildingType.School, x: 500, y: 500,
      width: 40, height: 40, occupants: [teacher.id], level: 1,
      constructionProgress: 1, completed: true, health: 100,
      maxHealth: 100, spriteScale: 1, buildAnimTimer: 0,
    };
    world.buildings = [school];
    world.tick = 10 * TICKS_PER_HOUR;
    Object.assign(child, { age: 16, isJuvenile: true, workerBuildingId: undefined,
      residenceBuildingId: undefined, indoorBuildingId: undefined, needs: undefined,
      schoolBuildingId: school.id, x: school.x, y: school.y });
    Object.assign(teacher, buildingAccessPoint(school), { age: 30, isJuvenile: false,
      job: JobType.Teacher, workerBuildingId: school.id });
    const before = child.schoolTicksToday;
    const projection = getHumanActivityProjection(world, child);
    expect(projection.activity).toBe('Attending school');
    expect(projection.schedule).toMatchObject({ startHour: 9, endHour: 15, onShift: true });
    expect(projection.target).toMatchObject({ kind: 'school', buildingId: school.id });
    expect(projection.workplace).toBeNull();
    expect(child.schoolTicksToday).toBe(before);
    teacher.x += 300;
    expect(getHumanActivityStatus(world, child)).toBe('Waiting for teacher');
    child.x += 300;
    child.vx = 0;
    expect(getHumanActivityStatus(world, child)).toBe('Away from school');
    child.vx = 1;
    setProjectedCommuteBuildingId(child, school.id);
    expect(getHumanActivityStatus(world, child)).toBe('Walking to school');
    child.schoolBuildingId = undefined;
    expect(getHumanActivityStatus(world, child)).toBe('No assigned school seat');
  });

  it('shows real child play instead of walking home and exposes the playmate as target', () => {
    const world = initGame({ villageName: 'Child Play', size: MapSize.Medium, seed: 106 });
    const child = world.entities.find((entity) => entity.alive && entity.type === EntityType.Human);
    const companion = world.entities.find((entity) =>
      entity.alive && entity.type === EntityType.Human && entity.id !== child?.id);
    if (!child || !companion) throw new Error('Expected two settlers');
    child.isJuvenile = true;
    child.age = 10;
    child.workerBuildingId = undefined;
    const eveningTick = Array.from({ length: 100 }, (_, day) => day * TICKS_PER_DAY + 19 * TICKS_PER_HOUR)
      .find((tick) => !prefersHomeTonightFor(DEFAULT_WORK_SCHEDULE, child.id, tick, 19));
    if (eveningTick === undefined) throw new Error('Expected an evening-outing preference sample');
    world.tick = eveningTick;
    child.childPlaymateDay = Math.floor(world.tick / TICKS_PER_DAY);
    companion.isJuvenile = true;
    companion.age = 10;
    companion.indoorBuildingId = undefined;
    companion.x = child.x + 5;
    companion.y = child.y;
    companion.childPlaymateDay = child.childPlaymateDay;
    companion.childLeisureActivity = 'playing';
    companion.childLeisureTargetId = child.id;
    child.childPlaymateId = companion.id;
    child.childLeisureActivity = 'playing';
    child.childLeisureTargetId = companion.id;
    child.residenceBuildingId = 99111;

    expect(getHumanActivityStatus(world, child)).toBe(`Playing with ${companion.name}`);
    const projection = getHumanActivityProjection(world, child);
    expect(projection.target).toMatchObject({ kind: 'playmate', entityId: companion.id });
    expect(projection.target?.label).not.toBe('Evening outing');
    expect(explainHumanMovement(world, child.id).lines).toContainEqual({
      label: 'Destination', value: companion.name, tone: 'neutral',
    });
    expect(explainHumanMovement(world, child.id).lines[0]).toMatchObject({
      label: 'Activity', value: `Playing with ${companion.name}`,
    });

    companion.childLeisureActivity = undefined;
    expect(getHumanActivityStatus(world, child)).toBe('Free time');
    companion.childLeisureActivity = 'playing';
    companion.x = child.x + 200;
    expect(getHumanActivityStatus(world, child)).toBe('Free time');
    child.childLeisureTargetId = undefined;
    child.childPlaySite = {
      day: child.childPlaymateDay!, phase: 19, mateId: child.id,
      x: child.x + 60, y: child.y,
    };
    expect(getHumanActivityStatus(world, child)).toBe('Walking to play area');
    expect(getHumanActivityProjection(world, child).target?.kind).toBe('play-site');
    child.x += 60;
    expect(getHumanActivityStatus(world, child)).toBe('Playing alone');
    child.childLeisureActivity = undefined;
    child.childLeisureTargetId = undefined;
    expect(getHumanActivityStatus(world, child)).toBe('Free time');
  });


  it('projects the actual play area instead of a playmate position', () => {
    const world = initGame({ villageName: 'Play area', size: MapSize.Medium, seed: 606 });
    const child = world.entities.find((entity) => entity.alive && entity.type === EntityType.Human);
    const mate = world.entities.find((entity) =>
      entity.alive && entity.type === EntityType.Human && entity.id !== child?.id);
    if (!child || !mate) throw new Error('Expected two settlers');
    const third = structuredClone(mate);
    third.id = Math.max(...world.entities.map((e) => e.id)) + 1;
    third.alive = true;
    third.isJuvenile = true;
    mate.isJuvenile = true;
    mate.age = 10;
    mate.x = child.x + 200;
    mate.indoorBuildingId = undefined;
    world.entities.push(third);
    child.isJuvenile = true;
    child.age = 10;
    child.needs = undefined;
    child.workerBuildingId = undefined;
    child.residenceBuildingId = undefined;
    child.indoorBuildingId = undefined;
    child.childPlaymateDay = Math.floor(world.tick / TICKS_PER_DAY);
    child.childPlaymateId = mate.id;
    child.childPlayGroupIds = [child.id, mate.id, third.id];
    child.childLeisureActivity = 'playing';
    child.childLeisureTargetId = mate.id;
    child.childPlaySite = {
      day: child.childPlaymateDay,
      phase: Math.floor((world.tick % TICKS_PER_DAY) / TICKS_PER_HOUR),
      mateId: mate.id, x: child.x + 65, y: child.y + 45,
    };
    const projection = getHumanActivityProjection(world, child);
    expect(projection.activity).toBe('Walking to play area');
    expect(projection.target).toMatchObject({
      kind: 'play-site', entityId: mate.id,
      x: child.x + 65, y: child.y + 45,
    });
    expect(explainHumanMovement(world, child.id).lines).toContainEqual({
      label: 'Destination', value: `Play area with ${mate.name} + 1 friend`, tone: 'neutral',
    });
  });

  it('reports a child walking home on the scheduled commute, not free time', () => {
    const world = initGame({ villageName: 'Scheduled Child', size: MapSize.Medium, seed: 107 });
    const child = world.entities.find((entity) => entity.alive && entity.type === EntityType.Human);
    if (!child) throw new Error('Expected an initial human');
    child.isJuvenile = true;
    child.age = 10;
    child.workerBuildingId = undefined;
    child.needs = undefined;
    child.x = 500;
    child.y = 500;
    child.vx = 1;
    child.vy = 0;
    world.tick = 23 * TICKS_PER_HOUR;
    const home = {
      id: 91117, type: BuildingType.House, x: 80, y: 80,
      width: 40, height: 40, occupants: [], level: 1,
      constructionProgress: 1, completed: true, health: 100,
      maxHealth: 100, spriteScale: 1, buildAnimTimer: 0,
    };
    world.buildings.push(home);
    child.residenceBuildingId = home.id;
    // The worker projects its actual commanded building commute to the inspector host.
    setProjectedCommuteBuildingId(child, home.id);

    const projection = getHumanActivityProjection(world, child);
    expect(projection.activity).toBe('Walking home');
    expect(projection.target).toMatchObject({ kind: 'home', buildingId: home.id });
    expect(explainHumanMovement(world, child.id).lines).toContainEqual({
      label: 'Destination', value: 'House', tone: 'neutral',
    });

    // Standing still is not evidence of a commute, even if the last projected ID survives.
    child.vx = 0;
    expect(getHumanActivityStatus(world, child)).toBe('Free time');
  });

  it('does not infer adult activity from proximity to a public building', () => {
    const world = initGame({ villageName: 'No Proximity Jobs', size: MapSize.Medium, seed: 105 });
    const adult = world.entities.find((e) => e.alive && e.type === EntityType.Human);
    if (!adult) throw new Error('Expected a human');
    adult.workerBuildingId = undefined;
    adult.residenceBuildingId = undefined;
    adult.huntTargetId = undefined;
    const spot = {
      id: 90002, type: BuildingType.HuntingSpot, x: 500, y: 500,
      width: 40, height: 40, occupants: [], level: 1,
      constructionProgress: 1, completed: true, health: 100,
      maxHealth: 100, spriteScale: 1, buildAnimTimer: 0,
    };
    world.buildings = [spot];
    adult.x = 520;
    adult.y = 520;
    const projection = getHumanActivityProjection(world, adult);
    expect(projection.activity).not.toMatch(/Hunt|Working|Commuting/);
    expect(projection.target).toBeNull();
  });

  it('reports a presentation-only activity transition when the label changes', () => {
    const world = initGame({ villageName: 'Projection', size: MapSize.Medium, seed: 303 });
    const human = world.entities.find((entity) => entity.alive && entity.type === EntityType.Human);
    if (!human) throw new Error('Expected an initial human');

    const projection = getHumanActivityProjection(world, human, 'Previous activity');

    expect(projection.transition).toEqual({
      from: 'Previous activity',
      to: projection.activity,
      observedAtTick: world.tick,
    });
  });

  it('explains an assigned home that no longer exists', () => {
    const world = initGame({ villageName: 'Projection', size: MapSize.Medium, seed: 202 });
    const human = world.entities.find((entity) => entity.alive && entity.type === EntityType.Human);
    if (!human) throw new Error('Expected an initial human');
    human.residenceBuildingId = 999_999;

    const projection = getHumanActivityProjection(world, human);

    expect(projection.home).toBeNull();
    expect(projection.blockedReason).toBe('Assigned home is unavailable');
    expect(projection.observedAtTick).toBe(world.tick);
  });

  it('reports an intentional evening outing instead of implying a failed home return', () => {
    const world = initGame({ villageName: 'Projection', size: MapSize.Medium, seed: 404 });
    const human = world.entities.find((entity) => entity.alive && entity.type === EntityType.Human);
    if (!human) throw new Error('Expected an initial human');
    human.workerBuildingId = undefined;
    human.residenceBuildingId = undefined;

    const eveningTick = Array.from({ length: 100 }, (_, day) => day * TICKS_PER_DAY + 19 * TICKS_PER_HOUR)
      .find((tick) => !prefersHomeTonightFor(DEFAULT_WORK_SCHEDULE, human.id, tick, 19));
    if (eveningTick === undefined) throw new Error('Expected a deterministic evening outing sample');
    world.tick = eveningTick;

    const projection = getHumanActivityProjection(world, human);

    expect(projection.activity).toBe('Socialising — evening outing');
    expect(projection.blockedReason).toBeNull();
    expect(projection.target?.label).toBe('Evening outing');
  });

  it('distinguishes a stale workplace from a missing residence', () => {
    const world = initGame({ villageName: 'Projection', size: MapSize.Medium, seed: 505 });
    const human = world.entities.find((entity) => entity.alive && entity.type === EntityType.Human);
    if (!human) throw new Error('Expected an initial human');
    const home = {
      id: 90_001,
      type: BuildingType.House,
      x: 80,
      y: 80,
      width: 40,
      height: 40,
      occupants: [],
      level: 1,
      constructionProgress: 1,
      completed: true,
      health: 100,
      maxHealth: 100,
      spriteScale: 1,
      buildAnimTimer: 0,
    };
    world.buildings.push(home);
    human.residenceBuildingId = home.id;
    human.workerBuildingId = 999_999;

    const projection = getHumanActivityProjection(world, human);

    expect(projection.home?.id).toBe(home.id);
    expect(projection.workplace).toBeNull();
    expect(projection.blockedReason).toBe('Assigned workplace is unavailable');
  });
});