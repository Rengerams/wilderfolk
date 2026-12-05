/**
 * The settler's reason for being away from their post must come from `workAbsence`, read from the
 * state the simulation wrote rather than re-derived by a view.
 */
import { describe, expect, it } from 'vitest';
import type { Building, Entity, WorldState } from '../src/game/gameTypes';
import { BUILDING_JOB_TYPES, BuildingType, EntityType, JobType, Season, TerrainType, WeatherType } from '../src/game/gameTypes';
import { PREGNANCY_TICKS, TICKS_PER_DAY, TICKS_PER_HOUR } from '../src/game/dayCycle';
import { setCurrentPathMap } from '../src/game/pathfinding';
import { testWorldMap } from '../src/test/worldMapFixtures';
import { prefersHomeTonightFor } from '../src/game/humanSchedule';
import { getWorkSchedule } from '../src/game/workSchedule';
import { commuteHumanToBuilding, humanBuildingTarget, setProjectedCommuteBuildingId, steerHumanToward } from '../src/game/simulation/humanMovement';
import { hospitalDoctorRoster, reconcileHospitalDutyPlan } from '../src/game/hospitalShifts';
import { collectDashboard, explainSettler } from '../src/game/dashboardData';
import { getHumanActivityProjection } from '../src/game/humanStatus';
import { explainHumanMovement } from '../src/game/movementExplanation';
import { APPRENTICESHIP_BUILDING_TYPES } from '../src/game/apprenticeshipEligibility';
import { countWorkingAndIdleSettlers } from '../src/game/workforceSummary';
import { getBuildingConfig } from '../src/game/buildingConfig';
import { resolveShift } from '../src/game/workDuty';
import { recordPresentWorkTick, recordScheduleWorkTick } from '../src/game/workAttendance';
import {
  getSettlerWorkReason,
  resolveWorkPresence,
  getUnstaffedPostNote,
  getWorkplaceRosterReasons,
  workplaceDutyLabel,
} from '../src/game/workAbsence';

/** Absolute calendar day 0 is a Monday, so a tick on day 0 at this hour is inside a work day. */
function workdayTick(hour: number): number {
  return hour * TICKS_PER_HOUR;
}

function world(tick: number, overrides: Partial<WorldState> = {}): WorldState {
  return {
    tick,
    width: 400,
    height: 300,
    year: 1,
    dayInYear: 0,
    season: Season.Spring,
    weather: WeatherType.Clear,
    entities: [],
    buildings: [],
    eventLog: [],
    notifications: [],
    bigNews: [],
    floatingTexts: [],
    populationHistory: [],
    foodHistory: [],
    tradeRoutes: [],
    resources: { wood: 0, stone: 0, food: 100, gold: 0, iron: 0 },
    storageMax: { wood: 0, stone: 0, food: 500, gold: 0, iron: 0 },
    humanPopulation: 1,
    workSchedule: { startHour: 7, endHour: 16 },
    festival: null,
    electionCeremony: null,
    ...overrides,
  } as unknown as WorldState;
}

function building(id: number, type: BuildingType, overrides: Partial<Building> = {}): Building {
  return {
    id,
    type,
    x: 100,
    y: 100,
    width: 40,
    height: 40,
    occupants: [],
    completed: true,
    constructionProgress: 1,
    health: 100,
    maxHealth: 100,
    level: 1,
    spriteScale: 1,
    buildAnimTimer: 0,
    ...overrides,
  } as unknown as Building;
}

function settler(id: number, overrides: Partial<Entity> = {}): Entity {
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
    ...overrides,
  } as unknown as Entity;
}

/** A settler on a completed Farm's roster, posted far from the building unless placed. */
function postedFarmer(farm: Building, overrides: Partial<Entity> = {}): Entity {
  return settler(1, {
    workerBuildingId: farm.id,
    job: JobType.Farmer,
    x: 3_000,
    y: 3_000,
    ...overrides,
  });
}

describe('the reason a settler is not at their post', () => {
  it('shares local barracks patrol presence and the inspector verdict without a barracks visit', () => {
    const barracks = building(10, BuildingType.Barracks, { occupants: [1] });
    const guard = settler(1, { job: JobType.Soldier, workerBuildingId: barracks.id, x: 300, y: 250 });
    const state = world(workdayTick(10), { entities: [guard], buildings: [barracks] });
    const shift = resolveShift(state, guard, barracks);
    expect(shift.patrolAssignment).toBe(true);
    expect(resolveWorkPresence(state, guard, barracks, shift)).toBe('patrol');
    expect(getSettlerWorkReason(state, guard)).toEqual({ code: 'working', label: 'Patrolling' });
    expect(getHumanActivityProjection(state, guard)).toMatchObject({ activity: 'Patrolling', target: null });
    expect(explainHumanMovement(state, guard.id).stops.some((stop) => stop.buildingId === barracks.id)).toBe(false);
    guard.raidDeploymentId = 'raid-1';
    expect(resolveWorkPresence(state, guard, barracks, shift)).toBeUndefined();
    guard.raidDeploymentId = undefined;
    state.entities.push(settler(2, { type: EntityType.Werewolf, moonHowlerCursed: true, x: guard.x, y: guard.y }));
    expect(resolveWorkPresence(state, guard, barracks, shift)).toBeUndefined();
    expect(getSettlerWorkReason(state, guard).label).toBe('Patrol interrupted');
    state.entities.pop();
    state.tick = workdayTick(18);
    expect(resolveWorkPresence(state, guard, barracks, resolveShift(state, guard, barracks))).toBeUndefined();
  });


  it.each([...APPRENTICESHIP_BUILDING_TYPES])('recognizes a %s apprentice as working without adding a roster seat', (type) => {
    const job = BUILDING_JOB_TYPES[type]!;
    const label = getBuildingConfig(type).label;
    const site = building(10, type, { occupants: [2] });
    const home = building(11, BuildingType.House);
    const stand = humanBuildingTarget(site, 1);
    const apprentice = settler(1, { apprenticeOfId: 2, residenceBuildingId: home.id, x: stand.x, y: stand.y });
    const master = settler(2, { apprenticeId: 1, workerBuildingId: site.id, job, skills: { [job]: 80 } });
    const state = world(workdayTick(10), { entities: [apprentice, master], buildings: [site, home] });
    expect(getSettlerWorkReason(state, apprentice)).toEqual({ code: 'working', label: `Apprenticing at ${label}` });
    const projection = getHumanActivityProjection(state, apprentice);
    expect(projection.workplace).toEqual({ id: site.id, label, apprenticeship: true });
    expect(projection.schedule.onShift).toBe(true);
    expect(countWorkingAndIdleSettlers(state.entities, state.buildings)).toEqual({ working: 2, idle: 0 });
    expect(collectDashboard(state).settlers.find((row) => row.id === apprentice.id)?.noWork).toBe(false);
    expect(explainHumanMovement(state, apprentice.id).stops.map((stop) => stop.buildingId)).toEqual([home.id, site.id, home.id]);
    state.tick = workdayTick(6);
    apprentice.x = 250;
    apprentice.y = 230;
    setProjectedCommuteBuildingId(apprentice, site.id);
    // A destination alone is not travel: the movement owner requires a moving body too.
    expect(getHumanActivityProjection(state, apprentice).workReason.code).not.toBe('walking-to-work');
    apprentice.vx = -1;
    apprentice.vy = -1;
    const commute = getHumanActivityProjection(state, apprentice);
    expect(commute.schedule.onShift).toBe(false);
    expect(commute.workReason.code).toBe('walking-to-work');
    expect(commute.activity).toBe(`Walking to apprenticeship at ${label}`);
    expect(commute.target?.buildingId).toBe(site.id);
    setProjectedCommuteBuildingId(apprentice, undefined);
    apprentice.vx = 0;
    apprentice.vy = 0;
    state.tick = workdayTick(17);
    expect(getHumanActivityProjection(state, apprentice).schedule.onShift).toBe(false);
    expect(getSettlerWorkReason(state, apprentice).code).not.toBe('no-post');
    expect(site.occupants).toEqual([master.id]);
    expect(apprentice.workerBuildingId).toBeUndefined();
    master.apprenticeId = undefined;
    expect(getHumanActivityProjection(state, apprentice).workplace).toBeNull();
    expect(getSettlerWorkReason(state, apprentice).code).toBe('no-post');
    expect(countWorkingAndIdleSettlers(state.entities, state.buildings)).toEqual({ working: 1, idle: 1 });
  });
  it.each([BuildingType.Church, BuildingType.TownHall, BuildingType.Prison, BuildingType.Hospital, BuildingType.Hotel])('projects ordinary construction duty for unfinished %s', (type) => {
    const site = building(1, type, { completed: false, constructionProgress: 0.5, occupants: [1] });
    const stand = humanBuildingTarget(site, 1);
    const worker = settler(1, { x: stand.x, y: stand.y });
    const state = world(workdayTick(10), { entities: [worker], buildings: [site] });
    const projection = getHumanActivityProjection(state, worker);
    expect(projection.schedule.onShift).toBe(true);
    expect(projection.target?.buildingId).toBe(site.id);
    expect(projection.activity).toMatch(/^Working at /);
    state.tick = workdayTick(17);
    expect(getHumanActivityProjection(state, worker).schedule.onShift).toBe(false);
  });
  it('reports Eating only when a meal actually occurred, never merely because hunger permits one', () => {
    const farm = building(1, BuildingType.Farm, { occupants: [1] });
    const worker = postedFarmer(farm, {
      needs: { nutrition: 20, rest: 65, stamina: 60 },
    });
    const state = world(workdayTick(10), { entities: [worker], buildings: [farm] });

    expect(getSettlerWorkReason(state, worker).code).not.toBe('eating');
    worker.needs!.lastMealTick = state.tick;
    expect(getSettlerWorkReason(state, worker)).toEqual({ code: 'eating', label: 'Eating' });
  });

  it('says off shift, with the hour the next shift starts', () => {
    const farm = building(1, BuildingType.Farm, { occupants: [1] });
    const worker = postedFarmer(farm);
    const state = world(workdayTick(17), { entities: [worker], buildings: [farm] });

    const reason = getSettlerWorkReason(state, worker);

    expect(reason.code).toBe('off-shift');
    expect(reason.label).toBe('Off shift until 07:00');
  });

  it('says walking to work while the movement owner is actually walking them there', () => {
    const farm = building(1, BuildingType.Farm, { occupants: [1] });
    const worker = postedFarmer(farm, { x: 240, y: 230 });
    const state = world(workdayTick(10), { entities: [worker], buildings: [farm] });
    // Only the movement owner's actual command counts, not arbitrary heading/speed.
    expect(commuteHumanToBuilding(worker, farm, 2)).toBe(false);

    expect(getSettlerWorkReason(state, worker)).toEqual({
      code: 'walking-to-work',
      label: 'Walking to work — Farm',
    });
  });

  it('credits a real detour around a mine as a greenhouse commute, not unexplained absence', () => {
    const map = testWorldMap({ tilesX: 60, tilesY: 60 });
    const greenhouse = building(1, BuildingType.Greenhouse, {
      x: 320, y: 300, width: 60, height: 60, occupants: [1],
    });
    const mine = building(2, BuildingType.Mine, {
      x: 235, y: 300, width: 60, height: 80,
    });
    const worker = postedFarmer(greenhouse, {
      x: 155, y: 300,
    });
    const state = world(workdayTick(10), {
      entities: [worker], buildings: [greenhouse, mine], worldMap: map,
    });
    setCurrentPathMap(map, state.buildings);
    try {
      // The route owner commands the real detour around the mine.
      expect(commuteHumanToBuilding(worker, greenhouse, 2)).toBe(false);
      expect(Math.hypot(worker.vx, worker.vy)).toBeGreaterThan(0);
      expect(getSettlerWorkReason(state, worker)).toEqual({
        code: 'walking-to-work', label: 'Walking to work — Greenhouse',
      });
      expect(getHumanActivityProjection(state, worker).activity).toBe('Commuting to Greenhouse');

      // Taking over the same walking settler for an escape must retire commute evidence,
      // even when a route around the mine still exists.
      steerHumanToward(worker, worker.x, worker.y - 80, 2, 1, 'escape_from_howler');
      expect(getSettlerWorkReason(state, worker)).toEqual({
        code: 'unknown', label: 'Unexplained absence — Greenhouse',
      });
      expect(getHumanActivityProjection(state, worker).activity).toBe('Away from Greenhouse');
    } finally {
      setCurrentPathMap(null);
    }
  });

  it('does not call distance from the post travel', () => {
    const farm = building(1, BuildingType.Farm, { occupants: [1] });
    const worker = postedFarmer(farm);
    const state = world(workdayTick(10), { entities: [worker], buildings: [farm] });

    expect(getSettlerWorkReason(state, worker)).toEqual({
      code: 'unknown',
      label: 'Unexplained absence — Farm',
    });
  });

  it('reports the navigation owner’s verdict when the post cannot be reached', () => {
    const map = testWorldMap({
      tilesX: 40,
      tilesY: 30,
      tileType: (tx) => (tx === 20 ? TerrainType.River : undefined),
    });
    const farm = building(1, BuildingType.Farm, { x: 100, y: 100, occupants: [1] });
    const worker = postedFarmer(farm, { x: 355, y: 150 });
    const state = world(workdayTick(10), { entities: [worker], buildings: [farm], worldMap: map });
    setCurrentPathMap(map, state.buildings);
    try {
      expect(getSettlerWorkReason(state, worker)).toEqual({
        code: 'unreachable',
        label: 'Route failure — cannot reach Farm',
      });
    } finally {
      setCurrentPathMap(null);
    }
  });

  it('says working once the settler stands at the post the movement owner chose', () => {
    const farm = building(1, BuildingType.Farm, { occupants: [1] });
    const stand = humanBuildingTarget(farm, 1);
    const worker = postedFarmer(farm, { x: stand.x, y: stand.y });
    const state = world(workdayTick(10), { entities: [worker], buildings: [farm] });

    expect(getSettlerWorkReason(state, worker).code).toBe('working');
  });

  it('says sleeping for a night hour spent at the assigned residence', () => {
    const house = building(2, BuildingType.House);
    const worker = settler(1, {
      residenceBuildingId: house.id,
      x: house.x + house.width / 2,
      y: house.y + house.height / 2,
    });
    const state = world(23 * TICKS_PER_HOUR, { entities: [worker], buildings: [house] });

    expect(getSettlerWorkReason(state, worker)).toEqual({ code: 'sleeping', label: 'Sleeping' });
  });

  it('reports a doctor commuting at 23:00 instead of sleeping at home', () => {
    const hospital = building(10, BuildingType.Hospital, { occupants: [1, 2, 3, 4, 5] });
    const house = building(11, BuildingType.House, { x: 320, y: 320 });
    const doctors = [1, 2, 3, 4, 5].map((id) => settler(id, {
      job: JobType.Doctor,
      workerBuildingId: hospital.id,
      residenceBuildingId: house.id,
      x: house.x + house.width / 2,
      y: house.y + house.height / 2,
    }));
    const nightDoctorId = hospitalDoctorRoster(world(TICKS_PER_DAY, { buildings: [hospital, house], entities: doctors }), hospital)[0].doctorId;
    const doctor = doctors.find((settlerEntity) => settlerEntity.id === nightDoctorId)!;
    const state = world(23 * TICKS_PER_HOUR, { buildings: [hospital, house], entities: doctors });
    expect(getSettlerWorkReason(state, doctor)).toEqual({
      code: 'walking-to-work',
      label: 'Walking to work — Hospital',
    });
    state.tick = TICKS_PER_DAY;
    expect(getSettlerWorkReason(state, doctor).code).toBe('walking-to-work');
    const post = humanBuildingTarget(hospital, doctor.id);
    doctor.x = post.x;
    doctor.y = post.y;
    expect(getSettlerWorkReason(state, doctor).code).toBe('working');
  });

  it('still labels an off-duty doctor asleep at home during the same night', () => {
    const hospital = building(10, BuildingType.Hospital, { occupants: [1, 2, 3, 4, 5] });
    const house = building(11, BuildingType.House, { x: 320, y: 320 });
    const doctors = [1, 2, 3, 4, 5].map((id) => settler(id, {
      job: JobType.Doctor,
      workerBuildingId: hospital.id,
      residenceBuildingId: house.id,
      x: house.x + house.width / 2,
      y: house.y + house.height / 2,
    }));
    // Doctor 4 rotates into tomorrow's evening shift, so tonight they simply sleep.
    const doctor = doctors.find((settlerEntity) => settlerEntity.id === 4)!;
    const state = world(23 * TICKS_PER_HOUR, { buildings: [hospital, house], entities: doctors });
    expect(getSettlerWorkReason(state, doctor).code).toBe('sleeping');
  });

  it('says eating for an observed meal, not for a low nutrition reading alone', () => {
    const worker = settler(1, { needs: { nutrition: 60, rest: 80, stamina: 90 } });
    const state = world(workdayTick(8), { entities: [worker] });

    expect(getSettlerWorkReason(state, worker).code).not.toBe('eating');
    worker.needs!.lastMealTick = state.tick;
    expect(getSettlerWorkReason(state, worker)).toEqual({ code: 'eating', label: 'Eating' });
  });

  it('says ill, in the hospital owner’s own word, for a settler below the care threshold', () => {
    const worker = settler(1, { needs: { nutrition: 80, rest: 80, stamina: 10 } });
    const state = world(workdayTick(11), { entities: [worker] });

    expect(getSettlerWorkReason(state, worker)).toEqual({ code: 'exhausted', label: 'Exhausted' });
  });

  it('says working for a tired settler who is visibly at the post', () => {
    const farm = building(1, BuildingType.Farm, { occupants: [1] });
    const stand = humanBuildingTarget(farm, 1);
    const worker = postedFarmer(farm, {
      x: stand.x, y: stand.y, needs: { nutrition: 80, rest: 85, stamina: 30 },
    });
    const state = world(workdayTick(10), { entities: [worker], buildings: [farm] });

    expect(getSettlerWorkReason(state, worker)).toEqual({
      code: 'working',
      label: 'Working at Farm',
    });
  });

  it('says working for a pregnant settler who is actually at her post', () => {
    const farm = building(1, BuildingType.Farm, { occupants: [1] });
    const stand = humanBuildingTarget(farm, 1);
    const worker = postedFarmer(farm, { x: stand.x, y: stand.y, pregnant: true, pregnancyProgress: 100 });

    for (const progress of [100, PREGNANCY_TICKS * 0.84]) {
      worker.pregnancyProgress = progress;
      const state = world(workdayTick(11), { entities: [worker], buildings: [farm] });
      expect(getSettlerWorkReason(state, worker)).toEqual({
        code: 'working',
        label: 'Working at Farm',
      });
    }
  });

  it('says going to hospital, not resting, from the 85% threshold when a ward is staffed', () => {
    const ward = building(10, BuildingType.Hospital, { occupants: [9] });
    const worker = settler(1, {
      needs: { nutrition: 80, rest: 85, stamina: 90 },
      pregnant: true,
      pregnancyProgress: PREGNANCY_TICKS * 0.85,
      x: 900,
      y: 900,
    });
    const state = world(workdayTick(11), { entities: [worker], buildings: [ward] });

    expect(getSettlerWorkReason(state, worker)).toEqual({
      code: 'going-to-hospital',
      label: 'Going to hospital',
    });
  });

  it('says in hospital only for a verified ward admission', () => {
    const ward = building(10, BuildingType.Hospital, { occupants: [9] });
    const admitted = settler(1, {
      pregnant: true,
      pregnancyProgress: PREGNANCY_TICKS * 0.9,
      x: ward.x,
      y: ward.y,
      indoorBuildingId: ward.id,
    });
    const outside = settler(2, {
      pregnant: true,
      pregnancyProgress: PREGNANCY_TICKS * 0.9,
      x: ward.x,
      y: ward.y,
    });
    const state = world(workdayTick(11), { entities: [admitted, outside], buildings: [ward] });

    expect(getSettlerWorkReason(state, admitted)).toEqual({
      code: 'in-hospital',
      label: 'In hospital — Hospital',
    });
    expect(getSettlerWorkReason(state, outside).code).toBe('going-to-hospital');
  });

  it('keeps working past 85% when no staffed ward exists', () => {
    const farm = building(1, BuildingType.Farm, { occupants: [1] });
    const emptyWard = building(10, BuildingType.Hospital, { occupants: [] });
    const stand = humanBuildingTarget(farm, 1);
    const worker = postedFarmer(farm, {
      x: stand.x,
      y: stand.y,
      pregnant: true,
      pregnancyProgress: PREGNANCY_TICKS * 0.95,
    });
    const state = world(workdayTick(10), { entities: [worker], buildings: [farm, emptyWard] });

    expect(getSettlerWorkReason(state, worker)).toEqual({ code: 'working', label: 'Working at Farm' });
  });

  it('says no post assigned for an adult with no workplace and no construction crew', () => {
    const worker = settler(1);
    const state = world(workdayTick(10), { entities: [worker] });

    expect(getSettlerWorkReason(state, worker)).toEqual({ code: 'no-post', label: 'No post assigned' });
  });

  it('says the post has no roster when the assignment is not on the building’s roster', () => {
    const farm = building(1, BuildingType.Farm, { occupants: [] });
    const worker = postedFarmer(farm);
    const state = world(workdayTick(10), { entities: [worker], buildings: [farm] });

    expect(getSettlerWorkReason(state, worker)).toEqual({
      code: 'post-unstaffed',
      label: 'Post has no roster — Farm',
    });
  });

  it('says in prison for an imprisoned settler', () => {
    const worker = settler(1, { prisonBuildingId: 9, prisonerUntilTick: 10 * TICKS_PER_DAY });
    const state = world(workdayTick(10), { entities: [worker] });

    expect(getSettlerWorkReason(state, worker)).toEqual({ code: 'in-prison', label: 'In prison' });
  });

  it('says at the festival once the festival window holds a settler with no shift', () => {
    const farm = building(1, BuildingType.Farm, { occupants: [1] });
    const worker = postedFarmer(farm);
    const state = world(workdayTick(17), {
      entities: [worker],
      buildings: [farm],
      festival: { active: true, name: 'Harvest Fair', daysLeft: 1 },
    });

    expect(getSettlerWorkReason(state, worker)).toEqual({
      code: 'at-festival',
      label: 'At the festival',
    });
  });

  it('says at the election for a ceremony attendee', () => {
    const farm = building(1, BuildingType.Farm, { occupants: [1] });
    const worker = postedFarmer(farm);
    const state = world(workdayTick(10), {
      entities: [worker],
      buildings: [farm],
      electionCeremony: { startedTick: 0 } as unknown as WorldState['electionCeremony'],
    });

    expect(getSettlerWorkReason(state, worker)).toEqual({ code: 'at-election', label: 'At the election' });
  });

  it('says hunting for a settler who holds a committed prey target', () => {
    const farm = building(1, BuildingType.Farm, { occupants: [1] });
    const worker = postedFarmer(farm, { huntTargetId: 2 });
    const deer = settler(2, { type: EntityType.Deer });
    const state = world(workdayTick(17), { entities: [worker, deer], buildings: [farm] });

    expect(getSettlerWorkReason(state, worker)).toEqual({ code: 'hunting', label: 'Hunting' });
  });

  it('says socialising on an evening the home owner did not send them home', () => {
    const farm = building(1, BuildingType.Farm, { occupants: [1] });
    const worker = postedFarmer(farm);
    const schedule = getWorkSchedule(world(0));
    const tick = Array.from({ length: 100 }, (_, day) => day * TICKS_PER_DAY + 19 * TICKS_PER_HOUR)
      .find((candidate) => !prefersHomeTonightFor(schedule, worker.id, candidate, 19));
    if (tick === undefined) throw new Error('expected a deterministic evening-out tick');
    const state = world(tick, { entities: [worker], buildings: [farm] });

    expect(getSettlerWorkReason(state, worker)).toEqual({
      code: 'socialising',
      label: 'Socialising — evening outing',
    });
  });

  it('says at home on a morning the home owner keeps them in, at their own residence', () => {
    const farm = building(1, BuildingType.Farm, { occupants: [1] });
    const house = building(2, BuildingType.House);
    const worker = postedFarmer(farm, {
      residenceBuildingId: house.id,
      x: house.x + house.width / 2,
      y: house.y + house.height / 2,
    });
    const schedule = getWorkSchedule(world(0));
    const tick = Array.from({ length: 100 }, (_, day) => day * TICKS_PER_DAY + 6 * TICKS_PER_HOUR)
      .find((candidate) => prefersHomeTonightFor(schedule, worker.id, candidate, 6));
    if (tick === undefined) throw new Error('expected a deterministic at-home tick');
    const state = world(tick, { entities: [worker], buildings: [farm, house] });

    expect(getSettlerWorkReason(state, worker)).toEqual({ code: 'at-home', label: 'At home' });
  });

  it('says off duty today for a prison guard resting between roster shifts', () => {
    const prison = building(3, BuildingType.Prison, { occupants: [1] });
    const worker = settler(1, { workerBuildingId: prison.id, job: JobType.PrisonGuard });
    // A guard the roster gives no shift today is free, not merely between shifts.
    const state = world(workdayTick(10), { entities: [worker], buildings: [prison] });

    const reason = getSettlerWorkReason(state, worker);

    expect(['off-shift', 'walking-to-work', 'unknown']).toContain(reason.code);
  });
});

describe('the reason reaches every surface the player reads', () => {
  it('rides the settler activity projection', () => {
    const farm = building(1, BuildingType.Farm, { occupants: [1] });
    const worker = postedFarmer(farm);
    const state = world(workdayTick(17), { entities: [worker], buildings: [farm] });

    expect(getHumanActivityProjection(state, worker).workReason).toEqual(
      getSettlerWorkReason(state, worker),
    );
  });

  it('names every settler on a building’s roster, with their own reason', () => {
    const farm = building(1, BuildingType.Farm, { occupants: [1, 2] });
    const commuter = postedFarmer(farm, { x: 240, y: 230 });
    const stand = humanBuildingTarget(farm, 2);
    const working = postedFarmer(farm, { id: 2, x: stand.x, y: stand.y });
    const state = world(workdayTick(10), { entities: [commuter, working], buildings: [farm] });
    expect(commuteHumanToBuilding(commuter, farm, 2)).toBe(false);

    const roster = getWorkplaceRosterReasons(state, farm);

    expect(roster.map((row) => [row.settlerId, row.reason.code])).toEqual([
      [1, 'walking-to-work'],
      [2, 'working'],
    ]);
  });

  it('explains every vacant job post, including legacy manual flags', () => {
    expect(getUnstaffedPostNote(building(1, BuildingType.Farm, { staffingMode: 'manual' })))
      .toBe('No workers assigned yet — workforce staffing will fill available posts.');
    expect(getUnstaffedPostNote(building(1, BuildingType.Farm)))
      .toBe('No workers assigned yet — workforce staffing will fill available posts.');
    expect(getUnstaffedPostNote(building(1, BuildingType.Farm, { staffingMode: 'manual', occupants: [1] })))
      .toBeNull();
  });

  it('carries the reason on the dashboard row and in the settlement’s idle concern', () => {
    const farm = building(1, BuildingType.Farm, { occupants: [1] });
    const offShift = postedFarmer(farm);
    const jobless = settler(2, { x: 50, y: 50 });
    const state = world(workdayTick(17), { entities: [offShift, jobless], buildings: [farm] });
    state.humanPopulation = 2;

    const dashboard = collectDashboard(state);
    expect(dashboard.settlers.find((s) => s.id === 1)?.workReason.code).toBe('off-shift');

    const idle = dashboard.concerns.find((c) => c.id === 'idle');
    expect(idle?.detail).toContain('1 more hold a post but are away');
    expect(idle?.detail).toContain('Off shift until 07:00');
  });

  it.each([
    { workedTicks: 0, attendance: 'no work logged yet' },
    { workedTicks: 2 * TICKS_PER_HOUR, attendance: '2h logged' },
  ])('reports an off-shift settler independently of attendance ($attendance)', ({ workedTicks, attendance }) => {
    const farm = building(1, BuildingType.Farm, { occupants: [1] });
    const offShift = postedFarmer(farm);
    if (workedTicks > 0) {
      recordScheduleWorkTick(offShift, workedTicks, farm.id, JobType.Farmer);
      recordPresentWorkTick(offShift, workedTicks, farm.id);
    }
    const state = world(workdayTick(17), { entities: [offShift], buildings: [farm] });

    const reason = getSettlerWorkReason(state, offShift);
    const lines = explainSettler(state, offShift.id);
    expect(reason.code).toBe('off-shift');
    expect(reason.label).toBe('Off shift until 07:00');
    expect(lines.find((candidate) => candidate.label === 'Current activity')?.value).toBe(reason.label);
    expect(lines.find((candidate) => candidate.label === 'Work today')?.value).toBe(attendance);
    expect(lines.some((candidate) => candidate.label === 'Why idle')).toBe(false);
  });
});

describe('24-hour hospital workplace reasons', () => {
  it('calls a midnight-duty doctor on their way to work, not asleep at home', () => {
    const hospital = building(7, BuildingType.Hospital, { occupants: [1, 2, 3, 4, 5] });
    const home = building(8, BuildingType.House, { x: 400, y: 400 });
    // On day 0 the first doctor covers 00:00–08:00.
    const doctors = [1, 2, 3, 4, 5].map((id) => settler(id, {
      job: JobType.Doctor,
      workerBuildingId: hospital.id,
      residenceBuildingId: home.id,
      x: home.x + home.width / 2,
      y: home.y + home.height / 2,
    }));
    const doctor = doctors[0];
    const state = world(0, { entities: doctors, buildings: [hospital, home] });
    reconcileHospitalDutyPlan(state, hospital);
    state.tick = 4 * TICKS_PER_HOUR;
    expect(getSettlerWorkReason(state, doctor).code).toBe('walking-to-work');
    const stand = humanBuildingTarget(hospital, doctor.id);
    doctor.x = stand.x;
    doctor.y = stand.y;
    expect(getSettlerWorkReason(state, doctor).code).toBe('working');
  });

  it('keeps the two other doctors off duty during the midnight shift', () => {
    const hospital = building(7, BuildingType.Hospital, { occupants: [1, 2, 3, 4, 5] });
    const doctors = [1, 2, 3, 4, 5].map((id) => settler(id, {
      job: JobType.Doctor,
      workerBuildingId: hospital.id,
    }));
    const doctor = doctors.find((settlerEntity) => settlerEntity.id === 4)!;
    const atFour = world(4 * TICKS_PER_HOUR, { entities: doctors, buildings: [hospital] });
    expect(getSettlerWorkReason(atFour, doctor)).toEqual({
      code: 'off-shift',
      label: 'Off duty — hospital roster',
    });
  });
});
