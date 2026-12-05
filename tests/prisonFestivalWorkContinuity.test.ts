/**
 * Owner rulings: a prison is open 24 hours, a festival does not suspend work, and every staffed post
 * records attendance for its own duty window.
 */
import { describe, expect, it } from 'vitest';
import { BuildingType, EntityType, JobType, Season, WeatherType } from '../src/game/gameTypes';
import type { Building, Entity, WorldState } from '../src/game/gameTypes';
import { prepareWorkforce } from '../src/game/workforce';
import { getWorkerSkillMultiplier } from '../src/game/skills';
import { gameTick } from '../src/game/gameTick';
import { TICKS_PER_DAY, TICKS_PER_HOUR, setHumanBirthFromAge } from '../src/game/dayCycle';
import { homeStandPosition } from '../src/game/simulation/humanMovement';
import { isAtBuildingReach } from '../src/game/buildingAccess';
import { tickPrisonPresence } from '../src/game/prisonGuardDuty';
import { getHourOfDay } from '../src/game/dayCycleClock';
import { getVenueSchedule, getVenueScheduleHours, isFestivalOverrideActive, isVenueServiceHour } from '../src/game/venueSchedule';
import { getHumanActivityStatus, getHumanActivityProjection } from '../src/game/humanStatus';
import { isChildAtSchool } from '../src/game/education';

const PRISON_ID = 10;
const PRISON_X = 600;
const PRISON_Y = 40;

function human(id: number, overrides: Partial<Entity> = {}): Entity {
  const entity: Entity = {
    id,
    type: EntityType.Human,
    x: 150,
    y: 60,
    energy: 0,
    maxEnergy: 0,
    needs: { nutrition: 80, rest: 85, stamina: 100 },
    age: 30,
    birthYear: 0,
    birthMonth: 0,
    birthDay: 0,
    maxAge: 90,
    reproductionCooldown: 0,
    alive: true,
    size: 10,
    speed: 2,
    vx: 0,
    vy: 0,
    flash: 0,
    animFrame: 0,
    spriteAngle: 0,
    childrenIds: [],
    generation: 0,
    isJuvenile: false,
    job: undefined,
    ...overrides,
  };
  // The birth date follows the age, so a midnight sync cannot reset an adult fixture to zero.
  setHumanBirthFromAge(entity, entity.age, 0);
  return entity;
}

function building(
  id: number,
  type: BuildingType,
  x: number,
  y: number,
  occupants: number[],
): Building {
  return {
    id,
    type,
    x,
    y,
    width: 48,
    height: 42,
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

/**
 * `gameTick` ticks the real owners, so `maxAge` and `reproductionCooldown` are load-bearing —
 * absent, wildlife old-age death is dead code and the cooldown decrement is `NaN`.
 */
function worldState(
  entities: Entity[],
  buildings: Building[],
  festival: WorldState['festival'],
): WorldState {
  return {
    entities,
    buildings,
    tick: 0,
    paused: false,
    speed: 1,
    width: 900,
    height: 400,
    resources: { wood: 500, stone: 500, food: 500, gold: 500, iron: 0 },
    storageMax: { wood: 1000, stone: 1000, food: 1000, gold: 1000, iron: 300 },
    season: Season.Spring,
    weather: WeatherType.Clear,
    year: 0,
    dayInYear: 0,
    notifications: [],
    bigNews: [],
    floatingTexts: [],
    deathParticles: [],
    nextFloatingTextId: 1,
    nextBuildingId: 100,
    nextEntityId: 100,
    eventLog: [],
    screenShakeImpulse: 0,
    totalBuildingsCompleted: 2,
    humanPopulation: 2,
    maxHumanPopulation: 10,
    workingSettlers: 1,
    idleSettlers: 1,
    villageName: 'Ruling Vale',
    villageReputation: 50,
    challenges: [],
    autoSave: false,
    wildlifeCounts: {
      grass: 0, rabbits: 0, deer: 0, wolves: 0, foxes: 0, werewolves: 0, wildkin: 0, trees: 0,
    },
    foodSpoilageRate: 0,
    biodiversityIndex: 100,
    pollutionLevel: 0,
    disasters: [],
    tradeRoutes: [],
    eventsThisYear: [],
    worldMap: null,
    yearlyStats: [],
    lifetimeStats: {},
    rivalSettlements: [],
    pendingDiplomacyEvents: [],
    pendingRaidEvents: [],
    pendingOutgoingRaidEvents: [],
    ecoHealthYearsAbove80: 0,
    villageLeaderId: null,
    leaderSinceYear: 0,
    lastElectionYear: -1,
    pendingElectionYear: null,
    electionBuildupNotifiedYear: null,
    electionCeremony: null,
    researchNodes: [],
    unlockedTechs: [],
    activeResearch: null,
    researchProgress: 0,
    // The colony default: 07:00-16:00, the window a prison's night shift sits outside.
    workSchedule: { startHour: 7, endHour: 16 },
    festival,
  } as unknown as WorldState;
}

/**
 * A staffed Prison with one prisoner and a distant house, so a guard sent home has to walk back —
 * the distance a night duty would lose.
 */
function prisonWorld(): { state: WorldState; prison: Building; nightGuard: Entity } {
  const house = building(20, BuildingType.House, 40, 40, [1, 2, 3]);
  const prison = building(PRISON_ID, BuildingType.Prison, PRISON_X, PRISON_Y, [1, 2, 3, 4]);
  // Crew order decides the shift in week 0: morning, afternoon, night.
  const morning = human(1, { job: JobType.PrisonGuard, workerBuildingId: PRISON_ID, residenceBuildingId: 20, x: 60, y: 60 });
  const afternoon = human(2, { job: JobType.PrisonGuard, workerBuildingId: PRISON_ID, residenceBuildingId: 20, x: 80, y: 60 });
  const night = human(3, { job: JobType.PrisonGuard, workerBuildingId: PRISON_ID, residenceBuildingId: 20, x: 608, y: 71 });
  const prisoner = human(4, {
    prisonBuildingId: PRISON_ID,
    prisonerUntilTick: 1000,
    prisonSentenceCrime: 'scandal',
    x: 608,
    y: 71,
  });
  const state = worldState([morning, afternoon, night, prisoner], [house, prison], null);
  return { state, prison, nightGuard: night };
}

/** A working farm, a working tavern, a settler with no shift, and a festival through the afternoon. */
function festivalWorkWorld(): { state: WorldState; farmer: Entity; innkeeper: Entity; idler: Entity } {
  const house = building(20, BuildingType.House, 400, 200, [1, 2]);
  const farm = building(10, BuildingType.Farm, 30, 40, [1]);
  const tavern = building(30, BuildingType.Tavern, 250, 40, [2]);
  // Auto staffing is authoritative: the 15:00 assignment pulse may give any eligible unemployed
  // adult a job, so a minor is the genuinely off-duty festival participant.
  const farmer = human(1, { job: JobType.Farmer, workerBuildingId: 10, residenceBuildingId: 20, x: 54, y: 61 });
  const innkeeper = human(2, { job: JobType.Innkeeper, workerBuildingId: 30, residenceBuildingId: 20, x: 274, y: 61 });
  const idler = human(3, { age: 12, isJuvenile: true });
  setHumanBirthFromAge(idler, 12, 0);
  const state = worldState(
    [farmer, innkeeper, idler],
    [house, farm, tavern],
    { active: true, name: 'Test Festival', daysLeft: 3 },
  );
  state.tick = 15 * TICKS_PER_HOUR - 1; // Enters 15:00 inside the afternoon shift
  return { state, farmer, innkeeper, idler };
}

it('keeps a former Hunter hidden and present after arriving at a fishing post', () => {
  const jetty = building(10, BuildingType.FishingSpot, 300, 200, [1]);
  const fisher = human(1, { job: JobType.Hunter, occupation: 'Hunter', workerBuildingId: jetty.id,
    x: 345, y: 200, skills: { hunter: 12 }, huntTargetId: 99 });
  const state = worldState([fisher], [jetty], null);
  state.tick = 10 * TICKS_PER_HOUR;
  const bonusBefore = getWorkerSkillMultiplier(state, jetty);
  prepareWorkforce(state.entities, state.buildings);
  expect(fisher.job).toBe(JobType.Fisher);
  expect(fisher.occupation).toBe('Fisher');
  expect(fisher.skills?.hunter).toBe(12);
  expect(fisher.skills?.fisher).toBe(12);
  expect(getWorkerSkillMultiplier(state, jetty)).toBeCloseTo(bonusBefore * 1.24);
  prepareWorkforce(state.entities, state.buildings);
  expect(fisher.skills?.fisher).toBe(12);
  expect(fisher.huntTargetId).toBeUndefined();
  for (let i = 0; i < TICKS_PER_HOUR && fisher.indoorBuildingId == null; i++) gameTick(state);
  const arrived = [fisher.x, fisher.y];
  const present = fisher.schedulePresentTicksToday ?? 0;
  for (let tick = 1; tick <= TICKS_PER_HOUR; tick++) {
    gameTick(state);
    expect(fisher.indoorBuildingId).toBe(jetty.id);
    expect([fisher.x, fisher.y]).toEqual(arrived);
    expect(fisher.schedulePresentTicksToday).toBe(present + tick);
  }
});

it('retains an already higher Fisher skill when reconciling legacy fishing crews', () => {
  const jetty = building(10, BuildingType.FishingSpot, 300, 200, [1]);
  const fisher = human(1, { job: JobType.Hunter, workerBuildingId: jetty.id,
    skills: { hunter: 12, fisher: 23 } });
  prepareWorkforce([fisher], [jetty]);
  expect(fisher.job).toBe(JobType.Fisher);
  expect(fisher.skills?.fisher).toBe(23);
  expect(fisher.skills?.hunter).toBe(12);
});

it('records local soldier patrol and apprentice attendance through the same work counters', () => {
  const barracks = building(10, BuildingType.Barracks, 750, 300, [1]);
  const farm = building(11, BuildingType.Farm, 300, 200, [2]);
  const soldier = human(1, { job: JobType.Soldier, workerBuildingId: barracks.id, x: 100, y: 100 });
  const master = human(2, { job: JobType.Farmer, workerBuildingId: farm.id, apprenticeId: 3,
    skills: { [JobType.Farmer]: 80 }, x: 300, y: 221 });
  const apprentice = human(3, { apprenticeOfId: 2, workerBuildingId: undefined, x: 300, y: 221 });
  const state = worldState([soldier, master, apprentice], [barracks, farm], null);
  state.tick = 10 * TICKS_PER_HOUR;
  expect(isAtBuildingReach(soldier, barracks)).toBe(false);
  gameTick(state);
  expect(soldier.scheduleWorkedTicksToday).toBe(1);
  expect(soldier.schedulePresentTicksToday).toBe(1);
  expect(soldier.schedulePresentSiteIdToday).toBe(barracks.id);
  expect(apprentice.scheduleWorkedTicksToday).toBe(1);
  expect(apprentice.schedulePresentTicksToday).toBe(1);
  expect(apprentice.scheduleWorkedJobToday).toBe(JobType.Farmer);
  expect(apprentice.schedulePresentSiteIdToday).toBe(farm.id);
  expect(farm.occupants).toEqual([master.id]);
});

describe('a prison is open 24 hours', () => {
  it('counts a guard at the valid facade as present even outside the old centre-radius cutoff', () => {
    const { state, prison, nightGuard } = prisonWorld();
    // This is within the 24px reachable facade, but >55px from the building centre.
    nightGuard.x = PRISON_X - 44;
    nightGuard.y = PRISON_Y + 34;
    expect(isAtBuildingReach(nightGuard, prison)).toBe(true);
    expect(Math.hypot(nightGuard.x - prison.x, nightGuard.y - prison.y)).toBeGreaterThan(55);
    // The remaining guards are far away; only the legitimately posted night guard covers the hour.
    tickPrisonPresence(state);
    expect(prison.uncoveredPrisonHours ?? []).toEqual([]);
  });

  it('settles 12 night-watch ticks before midnight and 96 on the following day', () => {
    const { state, prison, nightGuard } = prisonWorld();
    state.tick = 6 * TICKS_PER_DAY + 23 * TICKS_PER_HOUR - 1;
    const midnight = 7 * TICKS_PER_DAY;
    const prisoner = state.entities.find(entity => entity.prisonBuildingId === prison.id)!;
    prisoner.prisonerUntilTick = midnight + TICKS_PER_DAY;
    while (state.tick < midnight - 1) gameTick(state);
    expect(nightGuard.scheduleLastWorkedHours).toBe(1);
    expect(nightGuard.schedulePresentTicksToday).toBe(0);
    gameTick(state);
    expect(nightGuard.schedulePresentTicksToday).toBe(1);
    while (state.tick < midnight + 8 * TICKS_PER_HOUR - 1) gameTick(state);
    expect(nightGuard.schedulePresentTicksToday).toBe(96);
  });

  it('holds the post at 02:00 — an hour inside the night shift, outside the work window', () => {
    const { state, prison, nightGuard } = prisonWorld();
    // From the top of the day, so the whole rotation is walked and every clock hour is sampled.
    state.tick = 0;

    let atTwoOClock: number | null = null;
    for (let i = 0; i < TICKS_PER_DAY - 1; i++) {
      gameTick(state);
      if (getHourOfDay(state.tick) !== 2) continue;
      atTwoOClock = Math.hypot(
        nightGuard.x - (prison.x + prison.width / 2),
        nightGuard.y - (prison.y + prison.height / 2),
      );
    }

    // The rostered night guard (23:00-08:00) stood on the post, not at home in bed.
    expect(atTwoOClock).not.toBeNull();
    expect(atTwoOClock!).toBeLessThanOrEqual(55);
    // And no clock hour of that day was recorded unguarded: nothing closed the prison.
    expect(prison.uncoveredPrisonHours ?? []).toEqual([]);
  });

  it('posts the new-week morning guard by 07:00, not merely someone from the overlapping watch', () => {
    const house = building(20, BuildingType.House, 350, 60, [4]);
    const prison = building(PRISON_ID, BuildingType.Prison, PRISON_X, PRISON_Y, [1, 2, 3, 4, 9]);
    // The three incumbent guards are already close. The incoming Monday watch lives
    // across town: seeing any guard at the prison would hide a late relief.
    const guards = [1, 2, 3].map((id) =>
      human(id, { job: JobType.PrisonGuard, workerBuildingId: PRISON_ID, x: 608, y: 71 }),
    );
    const incoming = human(4, {
      job: JobType.PrisonGuard, workerBuildingId: PRISON_ID,
      residenceBuildingId: 20, x: 350, y: 60,
    });
    const prisoner = human(9, {
      prisonBuildingId: PRISON_ID, prisonerUntilTick: 10000,
      prisonSentenceCrime: 'scandal', x: 608, y: 71,
    });
    const state = worldState([...guards, incoming, prisoner], [house, prison], null);
    // Week 1 starts Monday. In the rotating four-person crew guard 4 holds the 07:00 watch.
    state.tick = 6 * TICKS_PER_DAY + 16 * TICKS_PER_HOUR;
    const mondayStart = 7 * TICKS_PER_DAY + 7 * TICKS_PER_HOUR;
    while (state.tick < mondayStart) gameTick(state);
    expect(isAtBuildingReach(incoming, prison) || incoming.indoorBuildingId === prison.id,
      `incoming morning guard late: at=(${incoming.x.toFixed(1)},${incoming.y.toFixed(1)}), `
        + `post=(${prison.x},${prison.y}), job=${incoming.job}, `
        + `workerBuilding=${incoming.workerBuildingId}, stamina=${incoming.needs?.stamina}`,
    ).toBe(true);
  });

  it('holds every clock hour with a crew larger than the watch, which rests a guard each day', () => {
    // The owner's report was "prisoners escape with 8 guards on the roster". The shift rows name three
    // of the crew and list the rest as off duty, so the risk is a rotation that leaves an hour open.
    const house = building(20, BuildingType.House, 40, 40, []);
    const prison = building(PRISON_ID, BuildingType.Prison, PRISON_X, PRISON_Y, []);
    const guards = [1, 2, 3, 4].map((id) =>
      human(id, { job: JobType.PrisonGuard, workerBuildingId: PRISON_ID, residenceBuildingId: 20, x: 608, y: 71 }),
    );
    const prisoner = human(
      9,
      { prisonBuildingId: PRISON_ID, prisonerUntilTick: 1000, prisonSentenceCrime: 'scandal', x: 608, y: 71 },
    );
    house.occupants = guards.map((guard) => guard.id);
    prison.occupants = [...guards.map((guard) => guard.id), prisoner.id];
    const state = worldState([...guards, prisoner], [house, prison], null);
    state.tick = 0;

    for (let day = 0; day < 3; day++) {
      for (let t = 0; t < TICKS_PER_DAY; t++) {
        gameTick(state);
        // Read before the day boundary's pulse clears the list, or the day's own hours are invisible.
        if (t === TICKS_PER_DAY - 1) {
          const uncovered = prison.uncoveredPrisonHours ?? [];
          const guardStatus = guards.map((guard) => ({
            id: guard.id, alive: guard.alive, job: guard.job,
            workerBuildingId: guard.workerBuildingId, at: [Math.round(guard.x), Math.round(guard.y)],
            indoorBuildingId: guard.indoorBuildingId, stamina: guard.needs?.stamina,
          }));
          expect(uncovered,
            `day ${day} hours without a guard; occupants=${JSON.stringify(prison.occupants)}, guards=${JSON.stringify(guardStatus)}`,
          ).toEqual([]);
        }
      }
    }
  });
});

describe('settlers keep working during a festival', () => {
  it('keeps a farmer on his shift working at 15:00 on a festival day', () => {
    const { state, farmer } = festivalWorkWorld();
    gameTick(state);

    // Attendance is the job: the schedule owner credits every tick spent on shift.
    expect(farmer.scheduleWorkedTicksToday ?? 0).toBeGreaterThan(0);
    // The worker starts inside his farm's footprint, so a stationary worker is not a failure.
    // Test the actual activity and workplace reach, not the sign of a velocity that may be zero.
    const farm = state.buildings.find((site) => site.id === farmer.workerBuildingId)!;
    expect(isAtBuildingReach(farmer, farm) || farmer.indoorBuildingId === farm.id).toBe(true);
    expect(getHumanActivityStatus(state, farmer)).not.toBe('Gathering at festival');
  });

  it('preserves afternoon work and gathers off-duty settlers after 17:00', () => {
    const { state, farmer, idler } = festivalWorkWorld();
    // The gathering begins at 17:00; the 15:00 work sample is still outside the new festival window.
    state.tick = 15 * TICKS_PER_HOUR - 1;
    gameTick(state);

    // A rostered adult works through the festival; a minor with no job can
    // gather. The automatic workforce must not assign the minor at 15:00.
    expect(farmer.workerBuildingId).toBe(10);
    expect(idler.workerBuildingId).toBeUndefined();
    expect(getHumanActivityStatus(state, farmer)).not.toBe('Gathering at festival');
    expect(getHumanActivityStatus(state, idler)).not.toBe('Gathering at festival');
    state.tick = 17 * TICKS_PER_HOUR - 1;
    gameTick(state);
    expect(getHumanActivityStatus(state, idler)).toBe('Gathering at festival');
  });

  it('keeps the tavern open to visitors all festival day without paying the innkeeper for it', () => {
    const { state, innkeeper } = festivalWorkWorld();

    // Visitor service: the override opens the pub, whatever the configured window says.
    expect(isVenueServiceHour(state, 'tavern', 15, false)).toBe(false);
    expect(isVenueServiceHour(state, 'tavern', 15, true)).toBe(true);
    expect(isFestivalOverrideActive(state, 'tavern')).toBe(true);

    // Duty: 15:00 is outside the tavern's 17:00-23:00 window, so no work tick is recorded — crediting
    // the visitor override here would pay an innkeeper for all 24 hours of a festival day.
    gameTick(state);
    expect(innkeeper.scheduleWorkedTicksToday ?? 0, 'credited outside the configured shift').toBe(0);

    // …and the ordinary window still credits, so this is a boundary and not a dead shift.
    state.tick = 18 * TICKS_PER_HOUR - 1; // Enters 18:00, during tavern service
    gameTick(state);
    expect(innkeeper.scheduleWorkedTicksToday ?? 0, 'the 18:00 hour is inside the window').toBeGreaterThan(0);
  });

  it('keeps the innkeeper off duty after a festival ends', () => {
    const { state, innkeeper } = festivalWorkWorld();
    if (state.festival) state.festival.daysLeft = 1;
    state.tick = 18 * TICKS_PER_HOUR - 1;
    gameTick(state);
    expect(isFestivalOverrideActive(state, 'tavern')).toBe(false);
    for (let tick = state.tick; tick < TICKS_PER_DAY + 16 * TICKS_PER_HOUR; tick++) gameTick(state);
    expect(innkeeper.scheduleWorkedTicksToday ?? 0).toBe(0);
    expect(getHumanActivityStatus(state, innkeeper)).not.toBe('Working at Tavern');
  });

  it('credits a festival innkeeper for the configured window and not the whole day', () => {
    // An all-day festival override credited as work pins every innkeeper's fatigue at 100 and costs
    // the tavern a third of its output through the fatigue multiplier.
    const { state, innkeeper } = festivalWorkWorld();
    state.tick = 0;
    for (let tick = 0; tick < TICKS_PER_DAY; tick++) gameTick(state);

    // Travel time is not working time: the credited hours may be below the
    // configured window if the innkeeper had to commute before reaching work.
    expect(innkeeper.scheduleLastWorkedHours ?? 0).toBeGreaterThan(0);
    expect(innkeeper.scheduleLastWorkedHours ?? 0, 'festival duty exceeded the configured shift').toBeLessThanOrEqual(
      getVenueScheduleHours(getVenueSchedule(state, 'tavern')),
    );
  });
});

/**
 * A completed Church with one priest living in a house beside it. The church names no service window
 * of its own — only the full-moon night — so an ordinary service is the colony's day shift.
 */
function churchWorld(): { state: WorldState; priest: Entity } {
  const house = building(20, BuildingType.House, 340, 300, [1]);
  const church = building(30, BuildingType.Church, 200, 60, [1]);
  const priest = human(1, {
    job: JobType.Priest,
    workerBuildingId: 30,
    residenceBuildingId: 20,
    x: 224,
    y: 81,
    // Observe ordinary duty without a concurrent meal.
    needs: { nutrition: 100, rest: 100, stamina: 100, severeHungerTicks: 0 },
  });
  return { state: worldState([priest], [house, church], null), priest };
}

describe('a priest serving at a completed church', () => {
  it('records attendance across the colony workday, and none on a rest day', () => {
    const weekday = churchWorld();
    // Day 2 is a Wednesday, and 10:00 is inside the 07:00-16:00 window every day post works.
    weekday.state.tick = 2 * TICKS_PER_DAY + 10 * TICKS_PER_HOUR - 1; // 10:00 weekday service
    gameTick(weekday.state);
    expect(
      weekday.priest.scheduleWorkedTicksToday ?? 0,
      'a priest on ordinary service recorded no attendance',
    ).toBeGreaterThan(0);
    const weekdayActivity = getHumanActivityProjection(weekday.state, weekday.priest);
    expect(weekdayActivity.schedule.onShift).toBe(true);
    expect(weekdayActivity.target?.kind).toBe('workplace');
    expect(weekdayActivity.target?.buildingId).toBe(30);
    expect(weekdayActivity.activity).toBe('Working at Church');

    const restDay = churchWorld();
    // Day 5 is a Saturday: the same hour credits nothing to a day-shift post.
    restDay.state.tick = 5 * TICKS_PER_DAY + 10 * TICKS_PER_HOUR - 1; // 10:00 rest day
    gameTick(restDay.state);
    expect(
      restDay.priest.scheduleWorkedTicksToday ?? 0,
      'the rest day credited a service',
    ).toBe(0);
    expect(getHumanActivityProjection(restDay.state, restDay.priest).schedule.onShift).toBe(false);
  });

  it('keeps ordinary priest duty ahead of an evening festival when the colony shift extends to 21:00', () => {
    const { state, priest } = churchWorld();
    state.workSchedule = { startHour: 12, endHour: 21 };
    state.festival = { active: true, name: 'Test Festival', daysLeft: 3 };
    state.tick = 2 * TICKS_PER_DAY + 18 * TICKS_PER_HOUR - 1;
    gameTick(state);
    const church = state.buildings.find((site) => site.id === 30)!;
    expect(priest.scheduleWorkedTicksToday ?? 0).toBeGreaterThan(0);
    expect(priest.indoorBuildingId).toBe(church.id);
    expect(getHumanActivityProjection(state, priest).schedule.onShift).toBe(true);
  });

  it('still records the moon-howler night duty, which is the church’s other shift', () => {
    const { state, priest } = churchWorld();
    // The night duty begins at NIGHT_START on a full-moon day.
    state.tick = 15 * TICKS_PER_DAY + 4 - 1; // 01:20 after full-moon night, systems pulse (past midnight fatigue reset)
    gameTick(state);
    expect(
      priest.scheduleWorkedTicksToday ?? 0,
      'the moon-howler night duty stopped recording attendance',
    ).toBeGreaterThan(0);
  });
});

describe('school arrival before class', () => {
  it.each([80, 100])('gets a pupil %i pixels away to school before 09:00', (distance) => {
    const pupil = human(1, {
      x: 100, y: 100, age: 10, isJuvenile: true,
      residenceBuildingId: 20,
    });
    setHumanBirthFromAge(pupil, 10, 0);
    const teacher = human(2, { job: JobType.Teacher, workerBuildingId: 10 });
    const home = building(20, BuildingType.House, 100, 100, [1]);
    const school = building(10, BuildingType.School, 100 + distance, 100, [2]);
    const standing = homeStandPosition(home, pupil.id);
    pupil.x = standing.x;
    pupil.y = standing.y;
    const state = worldState([pupil, teacher], [home, school], null);
    state.tick = 7 * TICKS_PER_HOUR;
    while (state.tick < 9 * TICKS_PER_HOUR - 1) gameTick(state);
    expect(isChildAtSchool(pupil, school)).toBe(true);
    expect(pupil.schoolTicksToday ?? 0).toBe(0);
    gameTick(state);
    expect(pupil.schoolTicksToday).toBe(1);
  });
});
