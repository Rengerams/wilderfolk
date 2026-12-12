/**
 * Phase 1 production order, through the real `gameTick`:
 * - camera focus must not change how far a traveller walks (S-06),
 * - a crew paid on the rota but never at its post earns no output (W-136),
 * - a site no crew can be posted to finishes in its advertised days (S-18),
 * - the Defense preset raises barracks guards before the trades (W-09).
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { gameTick } from '../src/game/gameEngine';
import { createBuilding, createEntity, initGame } from '../src/game/worldGen';
import { blockedColumn, testWorldMap } from '../src/test/worldMapFixtures';
import { buildingAccessPoint, isAtBuildingReach } from '../src/game/buildingAccess';
import { getReadOnlyPathGrid } from '../src/game/pathfinding';
import { BUILDING_CONFIGS } from '../src/game/buildings';
import { addResource, updateStorageCaps } from '../src/game/economy';
import {
  BuildingType,
  EntityType,
  JobType,
  MapSize,
  Season,
  WeatherType,
  type Building,
  type Entity,
  type WorldState,
} from '../src/game/gameTypes';
import type { SimulationFocus } from '../src/game/simFocus';
import { TICKS_PER_DAY, TICKS_PER_HOUR, tickAtDailyPhase } from '../src/game/dayCycleClock';
import { rebuildEntityByIdMap } from '../src/game/entityIndex';
import { invalidateCachedEntityByType } from '../src/game/entityTypeCache';
import { resetSimRng, setSimSeed, stampWorldSimRng } from '../src/game/simRng';
import { applySimPrep, extractSimPrep } from '../src/game/simWorker/simPrep';
import { jobBuildingPriorityForPolicy } from '../src/game/workforcePolicy';
import { getWorkdayAttendance, recordScheduleWorkTick, recordPresentWorkTick } from '../src/game/workAttendance';
import { transformToWerewolfForm } from '../src/game/moonHowler';
import { getValleyFarmYieldMultiplier, getValleyHuntYieldMultiplier } from '../src/game/ecologyStage';
import { getWorkScheduleHours, getWorkSchedule } from '../src/game/workSchedule';
import { ensureEntitySkills, SKILL_IDLE_DECAY_PER_DAY, WORK_SKILL_PER_SHIFT } from '../src/game/skills';
import { readSkill } from '../src/game/skillRead';
import * as workDuty from '../src/game/workDuty';
import { evaluateWorkerFit } from '../src/game/careers/workerFit';

const TEST_SEED = 20_261_112;
const SETTLER_ID = 9001;
const ON_SCREEN: SimulationFocus = { minX: 0, maxX: 1000, minY: 0, maxY: 1000 };
const OFF_SCREEN: SimulationFocus = { minX: -3000, maxX: -2000, minY: -3000, maxY: -2000 };

/** An isolated 100 × 100-tile world; the generated colony is discarded, not reused. */
function isolatedWorld(blocked = false): WorldState {
  const state = initGame({
    size: MapSize.Medium,
    width: 1000,
    height: 1000,
    seed: TEST_SEED,
    skipTerrain: true,
  });
  state.worldMap = testWorldMap({
    tilesX: 100,
    tilesY: 100,
    seed: TEST_SEED,
    tileType: blocked ? blockedColumn(50) : undefined,
  });
  state.entities = [];
  state.buildings = [];
  state.nextEntityId = SETTLER_ID + 1;
  state.nextBuildingId = 9100;
  state.tick = TICKS_PER_DAY;
  state.weather = WeatherType.Clear;
  state.season = Season.Spring;
  state.villageLeaderId = null;
  state.electionCeremony = null;
  state.pendingElectionYear = null;
  state.festival = null;
  state.spotlightLore = null;
  state.inventionFair = null;
  state.pendingRaidEvents = [];
  state.pendingOutgoingRaidEvents = [];
  state.pendingDiplomacyEvents = [];
  state.pendingStoryEvents = [];
  state.resources.food = 50;
  rebuildEntityByIdMap(state);
  invalidateCachedEntityByType(state);
  return state;
}

function settler(x: number, y: number): Entity {
  return createEntity(EntityType.Human, x, y, SETTLER_ID, 400, false, {
    gender: 'male',
    name: 'Aster',
    surname: 'Reed',
    ageYears: 30,
    colonyDay: 0,
  });
}

function completedBuilding(type: BuildingType, x: number, y: number, id: number): Building {
  const building = createBuilding(type, x, y, id);
  building.completed = true;
  building.constructionProgress = 100;
  building.health = building.maxHealth;
  building.spriteScale = 1;
  return building;
}

function runTicks(state: WorldState, ticks: number, focus: SimulationFocus): void {
  for (let tick = 0; tick < ticks; tick++) gameTick(state, focus);
}

afterEach(() => {
  resetSimRng();
});

describe('focus does not change travel time (S-06)', () => {
  it('walks an out-of-focus settler as far per game tick as an in-focus one', () => {
    const focused = isolatedWorld();
    const offscreen = isolatedWorld();
    const start = { x: 100, y: 500 };

    for (const state of [focused, offscreen]) {
      // A separate house object per world: the two runs must not share mutable building state.
      const home = completedBuilding(BuildingType.House, 900, 500, 9100);
      state.buildings = [home];
      const walker = settler(start.x, start.y);
      walker.residenceBuildingId = home.id;
      state.entities = [walker];
      rebuildEntityByIdMap(state);
      invalidateCachedEntityByType(state);
      // 23:00: the settler walks home; the run stays clear of the midnight daily pass.
      state.tick = TICKS_PER_DAY + 23 * TICKS_PER_HOUR;
    }

    // Two focused ticks record the commanded walk in both worlds; then only the door changes.
    setSimSeed(TEST_SEED);
    runTicks(focused, 2, ON_SCREEN);
    setSimSeed(TEST_SEED);
    runTicks(offscreen, 2, ON_SCREEN);

    const focusedStart = { x: focused.entities[0].x, y: focused.entities[0].y };
    const offscreenStart = { x: offscreen.entities[0].x, y: offscreen.entities[0].y };
    expect(offscreenStart).toEqual(focusedStart);

    setSimSeed(TEST_SEED);
    runTicks(focused, 8, ON_SCREEN);
    setSimSeed(TEST_SEED);
    runTicks(offscreen, 8, OFF_SCREEN);

    const focusedDistance = Math.hypot(
      focused.entities[0].x - focusedStart.x,
      focused.entities[0].y - focusedStart.y,
    );
    const offscreenDistance = Math.hypot(
      offscreen.entities[0].x - offscreenStart.x,
      offscreen.entities[0].y - offscreenStart.y,
    );

    expect(focusedDistance, 'fixture premise: the settler is travelling').toBeGreaterThan(50);
    expect(offscreenDistance).toBeCloseTo(focusedDistance, 6);
  });

  it('arrives at the same doorstep while out of focus', () => {
    const focused = isolatedWorld();
    const offscreen = isolatedWorld();

    for (const state of [focused, offscreen]) {
      const home = completedBuilding(BuildingType.House, 900, 500, 9100);
      state.buildings = [home];
      const walker = settler(100, 500);
      walker.residenceBuildingId = home.id;
      state.entities = [walker];
      rebuildEntityByIdMap(state);
      invalidateCachedEntityByType(state);
      state.tick = TICKS_PER_DAY + 23 * TICKS_PER_HOUR;
    }

    // Two focused ticks record the same commanded walk in both worlds; the door then changes.
    setSimSeed(TEST_SEED);
    runTicks(focused, 2, ON_SCREEN);
    setSimSeed(TEST_SEED);
    runTicks(offscreen, 2, ON_SCREEN);

    // The rest of the walk happens overnight, so nobody has a reason to leave the doorstep again.
    setSimSeed(TEST_SEED);
    runTicks(focused, 60, ON_SCREEN);
    setSimSeed(TEST_SEED);
    runTicks(offscreen, 60, OFF_SCREEN);

    for (const [label, state] of [['in focus', focused], ['out of focus', offscreen]] as const) {
      const walker = state.entities[0];
      const home = state.buildings[0];
      expect(state.worldMap, `${label} fixture keeps its map`).toBeTruthy();
      const atDoor = isAtBuildingReach(walker, home, getReadOnlyPathGrid(state.worldMap!, [home]));
      expect(
        atDoor || walker.indoorBuildingId === home.id,
        `${label} settler reached the house`,
      ).toBe(true);
    }
  });
});

/** One farm, one assigned farmer and their starting position; the day runs 07:00 → final daily production. */
function farmDay(blocked: boolean): { state: WorldState; farm: Building; worker: Entity } {
  const state = isolatedWorld(blocked);
  const farm = completedBuilding(BuildingType.Farm, 650, 500, 9101);
  state.buildings = [farm];
  if (!state.worldMap) throw new Error('fixture must supply a world map');
  // The canonical frontage: the on-post settler stands where the arrival rule accepts them.
  const onPost = buildingAccessPoint(farm, getReadOnlyPathGrid(state.worldMap, [farm]));
  // The west side of the full-height river can never reach the farm; the east side can.
  const worker = settler(blocked ? 350 : onPost.x, blocked ? 500 : onPost.y);
  worker.job = JobType.Farmer;
  worker.occupation = 'farmer';
  worker.workerBuildingId = farm.id;
  farm.occupants = [worker.id];
  state.entities = [worker];
  // Day 1 07:00: day 0's production anchor is tick 0, which the calendar gate rejects.
  state.tick = TICKS_PER_DAY + 7 * TICKS_PER_HOUR;
  rebuildEntityByIdMap(state);
  invalidateCachedEntityByType(state);
  return { state, farm, worker };
}

describe('production pays only witnessed attendance (W-136)', () => {
  it.each([
    { case: 'a scheduled crew that never reached the post', worker: { scheduleWorkedTicksToday: 108 }, mobile: false, ticks: 0 },
    { case: 'a scheduled crew witnessed for five ticks', worker: { scheduleWorkedTicksToday: 108, schedulePresentTicksToday: 5 }, mobile: false, ticks: 5 },
    { case: 'a resolved day with no shift', worker: { scheduleWorkedTicksToday: 0, schedulePresentTicksToday: 0, scheduleLastWorkedHours: 9 }, mobile: false, ticks: 0 },
    { case: 'no mobile hunter without witnessed work', worker: { scheduleWorkedTicksToday: 108, schedulePresentTicksToday: 0 }, mobile: true, ticks: 0 },
    { case: 'no oversized legacy aggregate', worker: { scheduleWorkedTicksToday: 108, schedulePresentTicksToday: TICKS_PER_DAY + 1 }, mobile: false, ticks: 0 },
    { case: 'a legacy save with only settled hours', worker: { scheduleLastWorkedHours: 6 }, mobile: false, ticks: 0 },
    { case: 'a deployed leader with stale settled hours', worker: { raidDeploymentId: 'outgoing_test', scheduleLastWorkedHours: 9, scheduleLastWorkedSiteId: 9101 }, mobile: false, ticks: 0 },
    { case: 'a deployed hunter with stale mobile rota', worker: { raidDeploymentId: 'outgoing_test', scheduleWorkedTicksToday: 108, scheduleLastWorkedHours: 9 }, mobile: true, ticks: 0 },
  ])('pays $case', ({ worker, mobile, ticks }) => {
    const site = completedBuilding(mobile ? BuildingType.HuntingSpot : BuildingType.Farm, 100, 100, 9101);
    const settler = createEntity(EntityType.Human, 100, 100, 9001, 100, false, { name: 'Worker' });
    Object.assign(settler, { age: 30, alive: true, isJuvenile: false,
      scheduleWorkedSiteIdToday: site.id, schedulePresentSiteIdToday: site.id,
      scheduleWorkedJobToday: mobile ? JobType.Hunter : JobType.Farmer, ...worker });
    expect(getWorkdayAttendance(settler, new Map([[site.id, site]])).ticks).toBe(ticks);
  });

  it('keeps mobile attendance at the recorded Hunting Spot after reassignment without paying the new farm rota', () => {
    const hunt = completedBuilding(BuildingType.HuntingSpot, 100, 100, 9101);
    const farm = completedBuilding(BuildingType.Farm, 200, 200, 9102);
    const worker = createEntity(EntityType.Human, 100, 100, 9001, 100, false, { name: 'Worker', ageYears: 30 });
    Object.assign(worker, { age: 30, alive: true, isJuvenile: false, job: JobType.Hunter, workerBuildingId: hunt.id });
    const sites = new Map([[hunt.id, hunt], [farm.id, farm]]);
    recordScheduleWorkTick(worker, 5 * TICKS_PER_HOUR);
    recordPresentWorkTick(worker, 3 * TICKS_PER_HOUR, hunt.id, 'field');
    Object.assign(worker, { job: JobType.Farmer, workerBuildingId: farm.id });
    recordScheduleWorkTick(worker, 4 * TICKS_PER_HOUR);
    const attendance = getWorkdayAttendance(worker, sites);
    expect(attendance.ticks).toBe(3 * TICKS_PER_HOUR);
    expect(attendance.entries).toEqual([
      { siteId: hunt.id, job: JobType.Hunter, ticks: 3 * TICKS_PER_HOUR, fixedPostTicks: 0 },
    ]);
    expect(getWorkdayAttendance(worker, new Map([[farm.id, farm]])).ticks).toBe(0);
  });

  it('keeps farm output civic-neutral while a real festival still boosts it', () => {
    const outputs = [false, true].flatMap(staffed => [false, true].map(festival => {
      const { state, worker, farm } = farmDay(false);
      worker.needs = { nutrition: 100, rest: 100, stamina: 100, severeHungerTicks: 0 };
      worker.skills = { [JobType.Farmer]: 30 };
      const hall = completedBuilding(BuildingType.TownHall, 800, 700, 9102);
      state.buildings.push(hall);
      if (staffed) {
        for (const id of [9201, 9202, 9203]) {
          const official = createEntity(EntityType.Human, 800, 700, id, 100, false, { ageYears: 30 });
          Object.assign(official, { job: JobType.Official, workerBuildingId: hall.id, skills: { [JobType.Official]: 100 } });
          state.entities.push(official);
          hall.occupants.push(official.id);
        }
        state.villageLeaderId = 9201;
        state.entities[1].occupation = 'leader';
      }
      state.festival = festival ? { active: true, name: 'Test Festival', daysLeft: 2 } : null;
      state.tick = tickAtDailyPhase(1, 'workdayClose') - 1;
      state.productionDeferred = true;
      witnessSiteShift(worker, farm, 108, JobType.Farmer);
      rebuildEntityByIdMap(state);
      invalidateCachedEntityByType(state);
      setSimSeed(TEST_SEED);
      gameTick(state, ON_SCREEN);
      return state.economyLedger?.produced.farms ?? 0;
    }));
    expect(outputs[0]).toBeGreaterThan(0);
    expect(outputs[1]).toBeGreaterThan(outputs[0]);
    expect(outputs.slice(2)).toEqual(outputs.slice(0, 2));
  });

  it('settles earned human farm output, skill and career credit after a Moon Howler transformation exactly once', () => {
    const run = (transformed: boolean, witnessed: boolean) => {
      const { state, worker, farm } = farmDay(false);
      worker.needs = { nutrition: 100, rest: 100, stamina: 100, severeHungerTicks: 0 };
      worker.skills = { [JobType.Farmer]: 30 };
      state.tick = tickAtDailyPhase(1, 'workdayClose') - 1;
      state.productionDeferred = true;
      if (witnessed) witnessSiteShift(worker, farm, 108, JobType.Farmer);
      if (transformed) {
        worker.moonHowlerCursed = true;
        transformToWerewolfForm(worker, state.buildings);
        expect(worker.type).toBe(EntityType.Werewolf);
        expect(worker.workerBuildingId).toBeUndefined();
        expect(farm.occupants).not.toContain(worker.id);
        expect(getWorkdayAttendance(worker, new Map([[farm.id, farm]])).ticks).toBe(witnessed ? 108 : 0);
        invalidateCachedEntityByType(state);
      }
      setSimSeed(TEST_SEED);
      gameTick(state, ON_SCREEN);
      const output = state.economyLedger?.produced.farms ?? 0;
      const skill = readSkill(worker, JobType.Farmer);
      const career = worker.careerHistory?.[JobType.Farmer]?.days ?? 0;
      expect(getWorkdayAttendance(worker, new Map([[farm.id, farm]])).ticks).toBe(0);
      gameTick(state, ON_SCREEN);
      expect(readSkill(worker, JobType.Farmer)).toBe(skill);
      expect(worker.careerHistory?.[JobType.Farmer]?.days ?? 0).toBe(career);
      return { output, skill, career };
    };
    const human = run(false, true);
    expect(human.output).toBeGreaterThan(0);
    expect(human.skill).toBeGreaterThan(30);
    expect(human.career).toBe(1);
    expect(run(true, true)).toEqual(human);
    const absent = run(true, false);
    expect(absent.output).toBe(0);
    expect(absent.skill).toBeLessThanOrEqual(30);
    expect(absent.career).toBe(0);
  });

  it('restores a pre-close rollback snapshot and replays one earned settlement', () => {
    const { state, worker, farm } = farmDay(false);
    worker.needs = { nutrition: 100, rest: 100, stamina: 100, severeHungerTicks: 0 };
    worker.skills = { [JobType.Farmer]: 30 };
    state.tick = tickAtDailyPhase(1, 'workdayClose') - 1;
    state.lastWorkdaySettlementDay = 0;
    state.productionDeferred = true;
    witnessSiteShift(worker, farm, 48, JobType.Farmer);
    setSimSeed(TEST_SEED);
    stampWorldSimRng(state);
    const prep = extractSimPrep(state);
    const startingFood = state.resources.food;
    gameTick(state, ON_SCREEN);
    const payout = {
      food: state.resources.food,
      farmOutput: state.economyLedger?.produced.farms,
      skill: readSkill(worker, JobType.Farmer),
      career: worker.careerHistory?.[JobType.Farmer]?.days,
    };
    expect(payout.food).toBeGreaterThan(startingFood);
    expect(payout.farmOutput).toBeGreaterThan(0);
    expect(payout.skill).toBeGreaterThan(30);
    expect(payout.career).toBe(1);

    applySimPrep(state, prep);
    const restored = state.entities.find(entity => entity.id === worker.id)!;
    expect(state.tick).toBe(tickAtDailyPhase(1, 'workdayClose') - 1);
    expect(state.lastWorkdaySettlementDay).toBe(0);
    expect(state.productionDeferred).toBe(true);
    expect(state.resources.food).toBe(startingFood);
    expect(restored.schedulePresentTicksToday).toBe(48);
    expect(readSkill(restored, JobType.Farmer)).toBe(30);
    expect(restored.careerHistory?.[JobType.Farmer]?.days ?? 0).toBe(0);

    gameTick(state, ON_SCREEN);
    expect(state.lastWorkdaySettlementDay).toBe(1);
    expect(restored.schedulePresentTicksToday).toBe(0);
    expect({
      food: state.resources.food,
      farmOutput: state.economyLedger?.produced.farms,
      skill: readSkill(restored, JobType.Farmer),
      career: restored.careerHistory?.[JobType.Farmer]?.days,
    }).toEqual(payout);
    gameTick(state, ON_SCREEN);
    expect(state.tick).toBe(2 * TICKS_PER_DAY);
    expect(readSkill(restored, JobType.Farmer)).toBe(payout.skill);
    expect(restored.careerHistory?.[JobType.Farmer]?.days).toBe(1);
  });

  it('closes all 96 ticks of an evening hospital duty on the final tick', () => {
    const state = isolatedWorld();
    const hospital = completedBuilding(BuildingType.Hospital, 650, 500, 9101);
    state.buildings = [hospital];
    const door = buildingAccessPoint(hospital, getReadOnlyPathGrid(state.worldMap!, [hospital]));
    state.entities = [1, 2, 3].map(id => Object.assign(settler(door.x, door.y), {
      id, job: JobType.Doctor, workerBuildingId: hospital.id,
    }));
    hospital.occupants = state.entities.map(entity => entity.id);
    rebuildEntityByIdMap(state);
    invalidateCachedEntityByType(state);
    state.tick = TICKS_PER_DAY + 16 * TICKS_PER_HOUR - 1;
    const eveningDoctor = state.entities[0];
    runTicks(state, 95, ON_SCREEN);
    expect(eveningDoctor.schedulePresentTicksToday).toBe(95);
    gameTick(state, ON_SCREEN);
    expect(eveningDoctor.scheduleLastWorkedHours).toBe(8);
    expect(eveningDoctor.schedulePresentTicksToday).toBe(0);
  });

  it.each(['deployment', 'custody'] as const)('settles witnessed work after %s without accruing new attendance', interruption => {
    const { state, worker, farm } = farmDay(false);
    worker.needs = { nutrition: 100, rest: 100, stamina: 100, severeHungerTicks: 0 };
    recordScheduleWorkTick(worker, 48, farm.id, JobType.Farmer);
    recordPresentWorkTick(worker, 48, farm.id);
    if (interruption === 'deployment') worker.raidDeploymentId = 'outgoing_test';
    else {
      const prison = completedBuilding(BuildingType.Prison, 800, 500, 99999);
      prison.occupants = [worker.id];
      state.buildings.push(prison);
      worker.prisonBuildingId = prison.id;
      worker.prisonerUntilTick = 3 * TICKS_PER_DAY;
    }
    recordPresentWorkTick(worker, 1, farm.id);
    expect(getWorkdayAttendance(worker, new Map([[farm.id, farm]])).ticks).toBe(48);
    state.tick = tickAtDailyPhase(1, 'workdayClose') - 1;
    state.productionDeferred = true;
    gameTick(state, ON_SCREEN);
    expect(worker.scheduleLastWorkedHours).toBe(4);
    expect(state.economyLedger?.produced.farms).toBeGreaterThan(0);
    expect(worker.careerHistory?.[JobType.Farmer]?.days).toBe(1);
  });

  it('does not pay a deployed production leader from yesterday\'s nine-hour shift', () => {
    const deployed = farmDay(false);
    const local = farmDay(false);
    for (const { state, worker, farm } of [deployed, local]) {
      state.villageLeaderId = worker.id;
      worker.occupation = 'leader';
      worker.scheduleWorkedTicksToday = 0;
      worker.schedulePresentTicksToday = 0;
      worker.scheduleLastWorkedHours = 9;
      worker.scheduleLastWorkedSiteId = farm.id;
      state.tick = tickAtDailyPhase(1, 'production') - 1;
    }
    witnessSiteShift(local.worker, local.farm, 108, JobType.Farmer);
    deployed.worker.raidDeploymentId = 'outgoing_raid_test';
    const skillBefore = readSkill(deployed.worker, JobType.Farmer);
    expect(getWorkdayAttendance(deployed.worker, new Map([[deployed.farm.id, deployed.farm]]))).toMatchObject({ ticks: 0, siteId: undefined });
    setSimSeed(TEST_SEED);
    gameTick(deployed.state, ON_SCREEN);
    setSimSeed(TEST_SEED);
    gameTick(local.state, ON_SCREEN);
    expect(deployed.state.economyLedger?.produced.farms ?? 0).toBe(0);
    expect(local.state.economyLedger?.produced.farms ?? 0).toBeGreaterThan(0);
    expect(readSkill(deployed.worker, JobType.Farmer)).toBe(skillBefore);
  });

  it('pays an on-post crew and pays a never-at-post crew nothing', () => {
    const onPost = farmDay(false);
    const absent = farmDay(true);

    // Observe current counters at 18:00 before the final daily settlement.
    runTicks(onPost.state, 1 + (18 - 7) * TICKS_PER_HOUR, ON_SCREEN);
    runTicks(absent.state, 1 + (18 - 7) * TICKS_PER_HOUR, ON_SCREEN);

    // The rota credited both crews; only one was ever witnessed at the post.
    expect(absent.worker.scheduleWorkedTicksToday ?? 0).toBeGreaterThan(0);
    expect(absent.worker.schedulePresentTicksToday ?? 0).toBe(0);
    expect(onPost.worker.schedulePresentTicksToday ?? 0).toBeGreaterThan(0);

    runTicks(onPost.state, tickAtDailyPhase(1, 'workdayClose') - onPost.state.tick, ON_SCREEN);
    runTicks(absent.state, tickAtDailyPhase(1, 'workdayClose') - absent.state.tick, ON_SCREEN);
    const onPostFood = onPost.state.economyLedger?.produced.farms ?? 0;
    const absentFood = absent.state.economyLedger?.produced.farms ?? 0;
    expect(onPostFood, 'the on-post crew produced food').toBeGreaterThan(0);
    expect(absentFood, 'rota credit is not presence').toBe(0);
  });

  it('settles both complete 15:00–21:00 shifts before midnight', () => {
    const { state, worker, farm } = farmDay(false);
    state.workSchedule = { startHour: 15, endHour: 21 };
    for (const day of [1, 2]) {
      state.tick = day * TICKS_PER_DAY + 15 * TICKS_PER_HOUR - 1;
      const onPost = buildingAccessPoint(farm, getReadOnlyPathGrid(state.worldMap!, [farm]));
      Object.assign(worker, { x: onPost.x, y: onPost.y });
      runTicks(state, 6 * TICKS_PER_HOUR, ON_SCREEN);
      expect(worker.schedulePresentTicksToday).toBe(6 * TICKS_PER_HOUR);
      const before = readSkill(worker, JobType.Farmer);
      const outputBefore = state.economyLedger?.produced.farms ?? 0;
      runTicks(state, tickAtDailyPhase(day, 'workdayClose') - state.tick, ON_SCREEN);
      expect(state.economyLedger?.produced.farms ?? 0).toBeGreaterThan(outputBefore);
      expect(readSkill(worker, JobType.Farmer) - before).toBeGreaterThanOrEqual(0.19 * evaluateWorkerFit(worker, JobType.Farmer).aptitudeFactor);
      expect(worker.schedulePresentTicksToday ?? 0).toBe(0);
      gameTick(state, ON_SCREEN);
      expect(worker.schedulePresentTicksToday ?? 0).toBe(0);
    }
  });

  it('charges the full witnessed industrial shift only at the deferred ecology boundary', () => {
    const { state, worker } = farmDay(false);
    const mine = completedBuilding(BuildingType.Mine, 650, 500, 9101);
    state.buildings = [mine];
    mine.occupants = [worker.id];
    worker.job = JobType.Miner;
    worker.occupation = 'miner';
    worker.workerBuildingId = mine.id;
    Object.assign(worker, buildingAccessPoint(mine, getReadOnlyPathGrid(state.worldMap!, [mine])));
    state.workSchedule = { startHour: 12, endHour: 23 };
    worker.scheduleWorkedTicksToday = 6 * TICKS_PER_HOUR;
    worker.schedulePresentTicksToday = 6 * TICKS_PER_HOUR;
    worker.scheduleWorkedSiteIdToday = mine.id;
    worker.schedulePresentSiteIdToday = mine.id;
    const previous = state.settledEcology;
    state.tick = tickAtDailyPhase(1, 'evening') - 1;
    worker.scheduleWorkedJobToday = JobType.Miner;

    gameTick(state, ON_SCREEN);
    expect(state.ecologySettlementPending).toBe(true);
    expect(state.settledEcology).toBe(previous);

    // Supply the remaining witnessed hours before the real late-phase settlement.
    witnessSiteShift(worker, mine, 11 * TICKS_PER_HOUR, JobType.Miner);
    worker.scheduleWorkSegmentsToday = undefined;
    state.tick = tickAtDailyPhase(1, 'construction') - 1;
    gameTick(state, ON_SCREEN);

    expect(state.ecologySettlementPending).toBe(false);
    expect(state.settledEcology?.industrialEmissions).toBeCloseTo(5 / BUILDING_CONFIGS[BuildingType.Mine].maxOccupants);
  });

  it('settles evening output before its ecology warning at day close', () => {
    const produce = (transition: boolean): number => {
      resetSimRng();
      setSimSeed(TEST_SEED);
      const { state, farm } = farmDay(false);
      state.workSchedule = { startHour: 15, endHour: 21 };
      state.valleyStage = 'strained';
      state.valleyStageSinceDay = 0;
      state.valleyRawStressStreakDays = 2;
      if (transition) state.pendingEcosystemHealthDelta = -100;
      state.tick = TICKS_PER_DAY + 15 * TICKS_PER_HOUR - 1;

      runTicks(state, 3 * TICKS_PER_HOUR + 1, ON_SCREEN);
      expect(state.productionDeferred).toBe(true);
      expect(state.productionValleyStage).toBe('strained');
      expect(state.ecologySettlementPending).toBe(true);
      expect(state.valleyStage).toBe('strained');
      expect(state.economyLedger?.produced.farms ?? 0).toBe(0);
      expect(getValleyFarmYieldMultiplier(state, state.productionValleyStage)).toBe(1);
      expect(getValleyHuntYieldMultiplier(state, state.productionValleyStage)).toBe(0.9);

      runTicks(state, tickAtDailyPhase(1, 'workdayClose') - state.tick, ON_SCREEN);
      expect(state.productionDeferred).toBe(false);
      expect(state.productionValleyStage).toBeUndefined();
      expect(state.ecologySettlementPending).toBe(false);
      expect(state.settledEcology).toBeDefined();
      if (transition) expect(state.valleyStage).toBe('damaged');
      expect(farm.completed).toBe(true);
      return state.economyLedger?.produced.farms ?? 0;
    };

    const beforeWarning = produce(false);
    const afterWarning = produce(true);
    expect(beforeWarning).toBeGreaterThan(0);
    expect(afterWarning).toBe(beforeWarning);
  });

  it('records apprenticeship attendance without adding a production seat or ordinary trade XP', () => {
    const runProduction = (withApprentice: boolean) => {
      resetSimRng();
      const { state, worker, farm } = farmDay(false);
      ensureEntitySkills(worker).farmer = 80;
      witnessSiteShift(worker, farm, 108, JobType.Farmer);
      let apprentice: Entity | undefined;
      if (withApprentice) {
        apprentice = createEntity(EntityType.Human, worker.x, worker.y, state.nextEntityId++, 400, false, {
          gender: 'male', name: 'Apprentice', surname: 'Reed', ageYears: 20, colonyDay: 0,
        });
        worker.apprenticeId = apprentice.id;
        apprentice.apprenticeOfId = worker.id;
        apprentice.workerBuildingId = undefined;
        ensureEntitySkills(apprentice).farmer = 10;
        witnessSiteShift(apprentice, farm, 108, JobType.Farmer);
        state.entities.push(apprentice);
        rebuildEntityByIdMap(state);
        invalidateCachedEntityByType(state);
      }
      state.tick = tickAtDailyPhase(1, 'production') - 1;
      setSimSeed(TEST_SEED);
      gameTick(state, ON_SCREEN);
      if (apprentice) {
        expect(apprentice.schedulePresentTicksToday).toBe(0);
        expect(apprentice.scheduleLastWorkedHours).toBe(9);
        expect(apprentice.scheduleLastWorkedSiteId).toBe(farm.id);
        expect(farm.occupants).toEqual([worker.id]);
        // The daily lesson follows the production XP pass. The mentor's own lesson credit is 0.05.
        const masterSkillAtLesson = readSkill(worker, JobType.Farmer) - 0.05 * evaluateWorkerFit(worker, JobType.Farmer).aptitudeFactor;
        const lesson = (0.4 + masterSkillAtLesson / 100 * 0.5) * evaluateWorkerFit(apprentice, JobType.Farmer).aptitudeFactor;
        expect(readSkill(apprentice, JobType.Farmer)).toBeCloseTo(10 + lesson, 10);
      }
      return state.economyLedger?.produced.farms ?? 0;
    };
    const control = runProduction(false);
    expect(control).toBeGreaterThan(0);
    expect(runProduction(true)).toBe(control);
  });

  it('prices and teaches only the workers who attended, never an absent roster member', () => {
    /** One production tick with the rota already settled: the fixture states attendance directly. */
    const runProduction = (withAbsentMaster: boolean) => {
      resetSimRng();
      const fixture = farmDay(false);
      witnessSiteShift(fixture.worker, fixture.farm, 108, JobType.Farmer);
      let master: Entity | undefined;
      if (withAbsentMaster) {
        // Assigned and credited on the rota, but never witnessed at the post: the absent master.
        master = createEntity(EntityType.Human, 350, 500, SETTLER_ID + 1, 400, false, {
          gender: 'male', name: 'Master', surname: 'Reed', ageYears: 55, colonyDay: 0,
        });
        master.job = JobType.Farmer;
        master.occupation = 'farmer';
        master.workerBuildingId = fixture.farm.id;
        master.scheduleWorkedTicksToday = 108;
        master.schedulePresentTicksToday = 0;
        ensureEntitySkills(master).farmer = 50;
        fixture.farm.occupants.push(master.id);
        fixture.state.entities.push(master);
        rebuildEntityByIdMap(fixture.state);
        invalidateCachedEntityByType(fixture.state);
      }
      fixture.state.tick = tickAtDailyPhase(1, 'production') - 1;
      gameTick(fixture.state, ON_SCREEN);
      return {
        produced: fixture.state.economyLedger?.produced.farms ?? 0,
        attendingSkill: readSkill(fixture.worker, JobType.Farmer),
        masterSkill: master ? readSkill(master, JobType.Farmer) : undefined,
      };
    };

    const control = runProduction(false);
    const withMaster = runProduction(true);

    // The absent master's skill must not raise the crew's output multiplier...
    expect(withMaster.produced).toBe(control.produced);
    // ...and must not earn trade XP for a shift they never worked.
    expect(withMaster.masterSkill, 'absent roster member receives idle decay, not trade XP').toBeCloseTo(50 - SKILL_IDLE_DECAY_PER_DAY, 8);
    expect(control.attendingSkill, 'the attending farmer learned the trade').toBeGreaterThan(0);
  });
});

/** Stamp the already-observed shift into the existing recorder's daily fields. */
function witnessSiteShift(worker: Entity, site: Building, ticks: number, job: JobType): void {
  worker.scheduleWorkedTicksToday = ticks;
  worker.scheduleWorkedSiteIdToday = site.id;
  worker.scheduleWorkedJobToday = job;
  worker.schedulePresentTicksToday = ticks;
  worker.schedulePresentSiteIdToday = site.id;
}

describe('crewless zero-slot sites finish in their advertised days (S-18)', () => {
  it.each([
    { type: BuildingType.Wall, days: BUILDING_CONFIGS[BuildingType.Wall].buildTime },
    { type: BuildingType.Barn, days: BUILDING_CONFIGS[BuildingType.Barn].buildTime },
    { type: BuildingType.Mill, days: BUILDING_CONFIGS[BuildingType.Mill].buildTime },
  ])('builds a crewless $type in its $days advertised day(s)', ({ type, days }) => {
    const state = isolatedWorld();
    const site = createBuilding(type, 500, 500, 9102);
    state.buildings = [site];
    // A settler is present but cannot be posted to a zero-slot site, so the site is its own builder.
    state.entities = [settler(300, 500)];
    rebuildEntityByIdMap(state);
    invalidateCachedEntityByType(state);

    let productionDay = 1;
    for (let elapsed = 0; elapsed < days - 1; elapsed++) {
      state.constructionSettlementPending = true;
      state.tick = tickAtDailyPhase(productionDay++, 'construction') - 1;
      gameTick(state, ON_SCREEN);
      expect(site.completed, `finishes early after ${elapsed + 1} day(s)`).toBe(false);
    }
    state.constructionSettlementPending = true;
    state.tick = tickAtDailyPhase(productionDay, 'construction') - 1;
    gameTick(state, ON_SCREEN);
    expect(site.completed, `finishes within ${days} advertised day(s)`).toBe(true);
    expect(site.occupants, 'a zero-slot site never keeps a crew').toEqual([]);
  });

  it.each([
    { type: BuildingType.Barn, resource: 'wood' as const },
    { type: BuildingType.Silo, resource: 'food' as const },
    { type: BuildingType.WoodStorehouse, resource: 'iron' as const },
  ])('refreshes $resource capacity when a $type completes at 23:00', ({ type, resource }) => {
    const state = isolatedWorld();
    const site = createBuilding(type, 500, 500, 9104);
    site.constructionProgress = 99;
    state.buildings = [site];
    state.entities = [settler(300, 500)];
    rebuildEntityByIdMap(state);
    invalidateCachedEntityByType(state);

    // This is the snapshot calculated before completion by the regular 18:00 owner.
    updateStorageCaps(state);
    const previousCap = state.storageMax[resource];
    const previousSpoilage = state.foodSpoilageRate;
    state.resources[resource] = previousCap;
    state.tick = tickAtDailyPhase(1, 'construction') - 1;
    gameTick(state, ON_SCREEN);

    expect(site.completed).toBe(true);
    expect(state.storageMax[resource], 'completion left the resource at its old cap')
      .toBeGreaterThan(previousCap);
    expect(addResource(state, resource, 100), 'an overnight gain still hits the obsolete cap').toBe(100);
    if (type === BuildingType.Silo) {
      expect(state.foodSpoilageRate, 'Silo spoilage remained on yesterday\'s rate')
        .toBeLessThan(previousSpoilage);
    }
  });

  it('lets a real crew beat those advertised days', () => {
    const advertised = BUILDING_CONFIGS[BuildingType.Farm].buildTime;
    const state = isolatedWorld();
    const site = createBuilding(BuildingType.Farm, 500, 500, 9103);
    site.completed = false;
    site.constructionProgress = 0;
    state.buildings = [site];
    // Two idle adults are exactly the pool construction hires from; a Farm takes a crew of two.
    state.entities = [SETTLER_ID, SETTLER_ID + 1].map((id) => createEntity(
      EntityType.Human, 380 + (id - SETTLER_ID) * 20, 500, id, 400, false,
      { gender: 'male', name: 'Bram', surname: 'Reed', ageYears: 30, colonyDay: 0 },
    ));
    site.occupants = state.entities.map((person) => person.id);
    rebuildEntityByIdMap(state);
    invalidateCachedEntityByType(state);

    const shiftTicks = getWorkScheduleHours(getWorkSchedule(state)) * TICKS_PER_HOUR;
    for (const worker of state.entities) witnessSiteShift(worker, site, shiftTicks, JobType.Builder);
    state.tick = tickAtDailyPhase(1, 'construction') - 1;
    gameTick(state, ON_SCREEN);
    expect(site.completed, `one day of a crew is not enough for a ${advertised}-day advert`).toBe(false);
    for (const worker of state.entities) witnessSiteShift(worker, site, shiftTicks, JobType.Builder);
    state.constructionSettlementPending = true;
    state.tick = tickAtDailyPhase(2, 'construction') - 1;
    gameTick(state, ON_SCREEN);
    expect(site.completed, 'a witnessed crew finishes ahead of the passive advertised days').toBe(true);
  });
});


describe('construction and production attendance are separate (PR #166 reviews)', () => {
  it.each([
    BuildingType.Church,
    BuildingType.TownHall,
    BuildingType.Hospital,
    BuildingType.Prison,
  ])('records witnessed construction at an unfinished %s', (type) => {
    const state = isolatedWorld();
    const site = createBuilding(type, 500, 500, 9200);
    site.completed = false;
    site.constructionProgress = 0;
    state.buildings = [site];
    const onPost = buildingAccessPoint(site, getReadOnlyPathGrid(state.worldMap!, [site]));
    const worker = settler(onPost.x, onPost.y);
    state.entities = [worker];
    site.occupants = [worker.id];
    rebuildEntityByIdMap(state);
    invalidateCachedEntityByType(state);

    // The attendance caller must stay current-only at unfinished sites.
    state.tick = TICKS_PER_DAY + (getWorkSchedule(state).startHour + 1) * TICKS_PER_HOUR - 1;
    const duty = vi.spyOn(workDuty, 'resolveShift');
    try {
      gameTick(state, ON_SCREEN);
      const siteQueries = duty.mock.calls.filter(([, person, workplace]) => person.id === worker.id && workplace?.id === site.id);
      expect(siteQueries.length).toBeGreaterThan(0);
      expect(siteQueries.every(([, , , includeUpcoming]) => !includeUpcoming)).toBe(true);
    } finally {
      duty.mockRestore();
    }
    expect(worker.scheduleWorkedSiteIdToday).toBe(site.id);
    expect(worker.schedulePresentSiteIdToday).toBe(site.id);
    expect(worker.schedulePresentTicksToday).toBeGreaterThan(0);
  });

  function constructionDay(extraTicks: number, experienced = false): {
    progress: number; food: number; finished: boolean; workerSkill: number;
  } {
    const state = isolatedWorld();
    const site = createBuilding(BuildingType.Mine, 500, 500, 9201);
    site.completed = false;
    site.constructionProgress = 0;
    state.buildings = [site];
    const senior = settler(450, 500);
    const junior = createEntity(EntityType.Human, 470, 500, SETTLER_ID + 1, 400, false,
      { gender: 'male', name: 'Luka', surname: 'Reed', ageYears: 30, colonyDay: 0 });
    if (experienced) senior.skills = { [JobType.Builder]: 100 };
    state.entities = [senior, junior];
    site.occupants = [senior.id, junior.id];
    rebuildEntityByIdMap(state);
    invalidateCachedEntityByType(state);
    const full = getWorkScheduleHours(getWorkSchedule(state)) * TICKS_PER_HOUR;
    // Keep an expert's simulated shift below the 100% cap so the helper's tick remains measurable.
    witnessSiteShift(senior, site, experienced ? Math.max(1, Math.floor(full / 4)) : full, JobType.Builder);
    if (extraTicks > 0) witnessSiteShift(junior, site, extraTicks, JobType.Builder);
    state.tick = tickAtDailyPhase(1, 'construction') - 1;
    gameTick(state, ON_SCREEN);
    return {
      progress: site.constructionProgress, food: state.resources.food,
      finished: site.completed, workerSkill: senior.skills?.[JobType.Builder] ?? 0,
    };
  }

  it('credits a witnessed 19:00–23:00 construction shift after 18:00', () => {
    const state = isolatedWorld();
    state.workSchedule = { startHour: 19, endHour: 23 };
    const site = createBuilding(BuildingType.Farm, 500, 500, 9203);
    state.buildings = [site];
    const onPost = buildingAccessPoint(site, getReadOnlyPathGrid(state.worldMap!, [site]));
    const worker = settler(onPost.x, onPost.y);
    state.entities = [worker];
    site.occupants = [worker.id];
    rebuildEntityByIdMap(state);
    invalidateCachedEntityByType(state);
    state.tick = tickAtDailyPhase(1, 'evening') - 1;
    gameTick(state, ON_SCREEN);
    expect(site.constructionProgress, 'the shift has not started at 18:00').toBe(0);
    runTicks(state, tickAtDailyPhase(1, 'workdayClose') - state.tick - 1, ON_SCREEN);
    expect(worker.schedulePresentTicksToday).toBeGreaterThan(0);
    expect(worker.scheduleWorkedJobToday).toBe(JobType.Builder);
    gameTick(state, ON_SCREEN);
    expect(state.tick).toBe(tickAtDailyPhase(1, 'construction'));
    expect(worker.schedulePresentTicksToday).toBe(0);
    expect(site.constructionProgress).toBeGreaterThan(0);
    expect(readSkill(worker, JobType.Builder)).toBeGreaterThan(0);
    expect(readSkill(worker, JobType.Farmer)).toBe(0);
    expect(worker.scheduleLastWorkedJob).toBe(JobType.Builder);
  });

  it('never lowers progress when a second builder contributes one tick', () => {
    const one = constructionDay(0);
    const extra = constructionDay(1);
    expect(one.finished).toBe(false);
    expect(extra.progress).toBeGreaterThan(one.progress);
  });

  it('does not dilute an expert when a weaker colleague helps briefly', () => {
    const expert = constructionDay(0, true);
    const withHelp = constructionDay(1, true);
    expect(expert.finished, 'slow expert fixture must remain below 100%').toBe(false);
    expect(withHelp.finished).toBe(false);
    expect(withHelp.progress).toBeGreaterThan(expert.progress);
  });

  it('does not pay 18:00 production for a site finished at 23:00', () => {
    const makeDay = (progress: number, previouslyCompleted: boolean) => {
      const state = isolatedWorld();
      const site = createBuilding(BuildingType.Farm, 500, 500, 9202);
      site.completed = previouslyCompleted;
      site.constructionProgress = progress;
      state.buildings = [site];
      const farmer = settler(450, 500);
      if (previouslyCompleted) {
        farmer.workerBuildingId = site.id;
        farmer.job = JobType.Farmer;
      }
      state.entities = [farmer];
      site.occupants = [farmer.id];
      rebuildEntityByIdMap(state);
      invalidateCachedEntityByType(state);
      const shift = getWorkScheduleHours(getWorkSchedule(state)) * TICKS_PER_HOUR;
      witnessSiteShift(farmer, site, shift, previouslyCompleted ? JobType.Farmer : JobType.Builder);
      state.tick = tickAtDailyPhase(1, 'production') - 1;
      gameTick(state, ON_SCREEN);
      const foodAtEvening = state.resources.food;
      state.tick = tickAtDailyPhase(1, 'construction') - 1;
      gameTick(state, ON_SCREEN);
      return { state, site, farmer, foodAtEvening };
    };
    const stillBuilding = makeDay(0, false);
    const justCompleted = makeDay(99, false);
    const operational = makeDay(100, true);

    expect(stillBuilding.site.completed).toBe(false);
    expect(justCompleted.site.completed).toBe(true);
    expect(readSkill(justCompleted.farmer, JobType.Builder)).toBeCloseTo(0.2 * evaluateWorkerFit(justCompleted.farmer, JobType.Builder).aptitudeFactor, 8);
    expect(readSkill(justCompleted.farmer, JobType.Farmer)).toBe(0);
    expect(readSkill(operational.farmer, JobType.Farmer)).toBeGreaterThan(0);
    expect(readSkill(operational.farmer, JobType.Builder)).toBe(0);
    expect(justCompleted.foodAtEvening).toBe(stillBuilding.foodAtEvening);
    expect(operational.foodAtEvening).toBeGreaterThan(justCompleted.foodAtEvening);
  });
});

describe('one farm day prices collective crew-hours once', () => {
  function runFarmDay(options: { mateHours?: number; fullStore?: boolean } = {}): {
    output: number;
    skillDelta: number;
    aptitude: number;
  } {
    resetSimRng();
    setSimSeed(TEST_SEED);
    const { state, farm, worker } = farmDay(false);
    worker.needs = { nutrition: 100, rest: 100, stamina: 100, severeHungerTicks: 0 };
    worker.skills = { [JobType.Farmer]: 30 };
    witnessSiteShift(worker, farm, 9 * TICKS_PER_HOUR, JobType.Farmer);

    if (options.mateHours != null) {
      const mate = createEntity(EntityType.Human, worker.x, worker.y, state.nextEntityId++, 400, false, {
        gender: 'female', name: 'Briar', surname: 'Reed', ageYears: 30, colonyDay: 0,
      });
      Object.assign(mate, {
        job: JobType.Farmer,
        occupation: 'farmer',
        workerBuildingId: farm.id,
        needs: { nutrition: 100, rest: 100, stamina: 100, severeHungerTicks: 0 },
        skills: { [JobType.Farmer]: 30 },
      });
      state.entities.push(mate);
      farm.occupants.push(mate.id);
      witnessSiteShift(mate, farm, options.mateHours * TICKS_PER_HOUR, JobType.Farmer);
      rebuildEntityByIdMap(state);
      invalidateCachedEntityByType(state);
    }

    if (options.fullStore) {
      updateStorageCaps(state);
      state.resources.food = state.storageMax.food;
    }
    state.tick = tickAtDailyPhase(1, 'production') - 1;
    const before = readSkill(worker, JobType.Farmer);
    gameTick(state, ON_SCREEN);
    return {
      output: state.economyLedger?.produced.farms ?? 0,
      skillDelta: readSkill(worker, JobType.Farmer) - before,
      aptitude: evaluateWorkerFit(worker, JobType.Farmer).aptitudeFactor,
    };
  }

  it('does not cut the base yield when a second hand works a shorter day', () => {
    const solo = runFarmDay();
    const pair = runFarmDay({ mateHours: 4.5 });
    expect(solo.output, 'fixture premise: the farm produced food').toBeGreaterThan(0);
    expect(pair.output, 'a half-day helper reduced the full-day farm output').toBeGreaterThanOrEqual(solo.output);
  });

  it('pays the shift in both cases and the accepted-output bonus only when accepted', () => {
    const accepted = runFarmDay();
    const refused = runFarmDay({ fullStore: true });
    expect(accepted.output).toBeGreaterThan(0);
    expect(refused.output, 'fixture premise: the full store accepted nothing').toBe(0);
    // The shift itself is paid once; the branch output payer adds its documented bonus on acceptance.
    expect(refused.skillDelta).toBeCloseTo(WORK_SKILL_PER_SHIFT * refused.aptitude, 8);
    expect(accepted.skillDelta).toBeCloseTo(2 * WORK_SKILL_PER_SHIFT * accepted.aptitude, 8);
  });
});

describe('the Defense preset raises barracks guards first (W-09)', () => {
  it('assigns the idle settler to the Barracks before the Prison and the trades', () => {
    const state = isolatedWorld();
    state.workforcePolicy = 'defense';
    const barracks = completedBuilding(BuildingType.Barracks, 400, 400, 9110);
    const prison = completedBuilding(BuildingType.Prison, 500, 400, 9111);
    const tavern = completedBuilding(BuildingType.Tavern, 600, 400, 9112);
    const farm = completedBuilding(BuildingType.Farm, 700, 400, 9113);
    state.buildings = [tavern, farm, prison, barracks];
    const idle = settler(300, 400);
    state.entities = [idle];
    rebuildEntityByIdMap(state);
    invalidateCachedEntityByType(state);

    // 09:00 is an assignment sweep; the idle settler must take the guard post.
    state.tick = 9 * TICKS_PER_HOUR - 1;
    gameTick(state, ON_SCREEN);

    expect(idle.workerBuildingId).toBe(barracks.id);
    expect(barracks.occupants).toContain(idle.id);
  });

  it('ranks the guard posts above every trade in the preset order', () => {
    const barracksRank = jobBuildingPriorityForPolicy('defense', BuildingType.Barracks);
    const prisonRank = jobBuildingPriorityForPolicy('defense', BuildingType.Prison);
    expect(barracksRank).toBe(0);
    expect(prisonRank).toBeLessThan(jobBuildingPriorityForPolicy('defense', BuildingType.Mine));
    expect(prisonRank).toBeLessThan(jobBuildingPriorityForPolicy('defense', BuildingType.Tavern));
    expect(prisonRank).toBeLessThan(jobBuildingPriorityForPolicy('defense', BuildingType.Church));
  });
});
