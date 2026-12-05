/**
 * Value checks at the load boundary: an id allocator that is missing or rewound, duplicate ids, bad
 * festival days and clock fields must be refused as "the session, or the reason".
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { initGame, createBuilding } from '../src/game/worldGen';
import { createEntity, finalizeSettlerAge } from '../src/game/entityFactory';
import { rebuildEntityByIdMap } from '../src/game/entityIndex';
import { createInitialView } from '../src/game/viewState';
import { buildSaveData, loadGameFromParsed, loadGameFromParsedOutcome, describeSaveLoadOutcome } from '../src/game/saveLoad';
import { getSimSeed, resetSimRng, setSimSeed } from '../src/game/simRng';
import { BuildingType, EntityType, JobType, MapSize, WeatherType, type GameEventLog, type WorldState } from '../src/game/gameTypes';
import { createEmptyLifetimeStats } from '../src/game/stats';
import { addBigNews } from '../src/game/simEffects';
import { logEvent, EVENT_LOG_MAX_ENTRIES } from '../src/game/eventLog';
import { gameTick } from '../src/game/gameTick';
import { TICKS_PER_DAY, TICKS_PER_HOUR, tickAtDailyPhase } from '../src/game/dayCycleClock';
import { extractSimPrep } from '../src/game/simWorker/simPrep';
import { doctorHospitalDuty, reconcileHospitalDutyPlan } from '../src/game/hospitalShifts';
import { getWorkdayAttendance, recordScheduleWorkTick, recordPresentWorkTick } from '../src/game/workAttendance';

let initialPayload: Record<string, unknown> | undefined;

function realPayload(): Record<string, unknown> {
  resetSimRng();
  if (!initialPayload) {
    const world = initGame({ skipTerrain: true, seed: 4242, size: MapSize.Medium });
    initialPayload = buildSaveData(world, createInitialView(world.width, world.height));
  }
  return structuredClone(initialPayload);
}

function buildWorld(payload: Record<string, unknown>): WorldState | null {
  const outcome = loadGameFromParsedOutcome(payload);
  return outcome.ok ? outcome.world : null;
}

beforeEach(() => {
  resetSimRng();
});

afterEach(() => {
  resetSimRng();
});

describe('a refused load leaves the running session exactly as it was', () => {
  it('restores the live RNG when an invalid save is refused', () => {
    const payload = realPayload();
    setSimSeed(777);
    const before = getSimSeed();
    // Missing resources is a genuine invalid save; missing researchNodes is a supported
    // legacy-save case.
    delete payload.resources;

    const outcome = loadGameFromParsedOutcome(payload);

    expect(outcome.ok).toBe(false);
    expect(getSimSeed()).toBe(before);
  });

  it('still adopts the saved auto-save setting on a load that succeeds', () => {
    const payload = realPayload();
    payload.autoSave = false;

    const world = buildWorld(payload);

    expect(world?.autoSave).toBe(false);
  });
});

describe('the id allocators are made safe to consume', () => {
  it('refuses absent retirement history instead of inferring it from surviving ids', () => {
    const payload = realPayload();
    delete payload.nextEntityId;
    const outcome = loadGameFromParsedOutcome(payload);
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) expect(outcome.detail).toContain('identity counters');
  });

  it('repairs a rewound allocator that would collide with a live id', () => {
    const payload = realPayload();
    payload.nextEntityId = 1;

    const world = buildWorld(payload)!;

    const highest = Math.max(...world.entities.map((entity) => entity.id));
    expect(world.nextEntityId).toBeGreaterThan(highest);
  });

  it('never lowers an allocator that is already above every live id', () => {
    const payload = realPayload();
    const generous = 999_999;
    payload.nextEntityId = generous;

    const world = buildWorld(payload)!;

    expect(world.nextEntityId).toBe(generous);
  });

  it('retires the id of a settler the genealogy registry still keeps', () => {
    const payload = realPayload();
    const entities = payload.entities as { id: number }[];
    if (entities.length === 0) throw new Error('fixture needs entities');
    const deadSettlerId = Math.max(...entities.map((entity) => entity.id)) + 10;
    payload.genealogyRegistry = {
      people: {
        [String(deadSettlerId)]: {
          id: deadSettlerId,
          name: 'Forgotten',
          birthSurname: '',
          surname: '',
          alive: false,
          partners: [],
          childrenIds: [],
        },
      },
    };
    payload.nextEntityId = 1;

    const world = buildWorld(payload)!;

    expect(world.nextEntityId).toBeGreaterThan(deadSettlerId);
  });

  it('refuses a stored allocator that has no usable successor left', () => {
    const payload = realPayload();
    payload.nextEntityId = Number.MAX_SAFE_INTEGER - 1;

    expect(loadGameFromParsedOutcome(payload).ok).toBe(false);
  });

  it('ignores a remembered id with no usable successor, so the floored allocator can still advance', () => {
    const payload = realPayload();
    payload.genealogyRegistry = {
      people: {
        [`${Number.MAX_SAFE_INTEGER - 1}`]: {
          id: Number.MAX_SAFE_INTEGER - 1,
          name: 'Forgotten',
          birthSurname: '',
          surname: '',
          alive: false,
          partners: [],
          childrenIds: [],
        },
      },
    };
    payload.nextEntityId = 1;

    const world = buildWorld(payload)!;

    expect(Number.isSafeInteger(world.nextEntityId + 1)).toBe(true);
    expect(world.nextEntityId).toBeLessThanOrEqual(Number.MAX_SAFE_INTEGER - 2);
  });

  it('ignores a retired id no allocator could advance past, instead of flooring onto it', () => {
    const payload = realPayload();
    payload.genealogyRegistry = {
      people: {
        [`${Number.MAX_SAFE_INTEGER}`]: {
          id: Number.MAX_SAFE_INTEGER,
          name: 'Forgotten',
          birthSurname: '',
          surname: '',
          alive: false,
          partners: [],
          childrenIds: [],
        },
      },
    };
    payload.nextEntityId = 1;

    const world = buildWorld(payload)!;

    expect(Number.isSafeInteger(world.nextEntityId)).toBe(true);
  });

  it('preserves the first building id when an empty colony is reloaded', () => {
    const payload = realPayload();
    payload.buildings = [];
    payload.nextBuildingId = 0;
    expect(buildWorld(payload)?.nextBuildingId).toBe(0);
  });

  it('keeps the live building id floor without a rival building list', () => {
    const payload = realPayload();
    payload.nextBuildingId = 1;

    const world = buildWorld(payload)!;

    expect(Number.isSafeInteger(world.nextBuildingId)).toBe(true);
  });
});

describe('entity ids must be integers, non-negative and unique', () => {
  function firstTwoEntities(payload: Record<string, unknown>): Record<string, unknown>[] {
    const list = payload.entities as Record<string, unknown>[];
    if (list.length < 2) throw new Error('fixture needs two entities');
    return list;
  }

  it('refuses a repeated id by name, because entityById would silently drop one of them', () => {
    const payload = realPayload();
    const list = firstTwoEntities(payload);
    list[1].id = list[0].id;

    const outcome = loadGameFromParsedOutcome(payload);

    expect(outcome.ok).toBe(false);
    if (!outcome.ok) expect(outcome.detail).toContain('duplicate');
  });

  it('refuses a fractional id', () => {
    const payload = realPayload();
    firstTwoEntities(payload)[0].id = 1.5;

    expect(loadGameFromParsedOutcome(payload).ok).toBe(false);
  });

  it('refuses a negative id', () => {
    const payload = realPayload();
    firstTwoEntities(payload)[0].id = -4;

    expect(loadGameFromParsedOutcome(payload).ok).toBe(false);
  });

  it('refuses an id with no successor, which would leave the allocator unable to advance', () => {
    const payload = realPayload();
    firstTwoEntities(payload)[0].id = Number.MAX_SAFE_INTEGER;

    expect(loadGameFromParsedOutcome(payload).ok).toBe(false);
  });

  it('refuses an id whose floored allocator could no longer hand out a usable successor', () => {
    const payload = realPayload();
    firstTwoEntities(payload)[0].id = Number.MAX_SAFE_INTEGER - 1;

    expect(loadGameFromParsedOutcome(payload).ok).toBe(false);
  });

  it('refuses the top id an allocator could hand out, which leaves the allocator nothing to hand out', () => {
    const payload = realPayload();
    firstTwoEntities(payload)[0].id = Number.MAX_SAFE_INTEGER - 3;

    expect(loadGameFromParsedOutcome(payload).ok).toBe(false);
  });

  it('loads the highest id a save keeps, leaving an allocator the next save still accepts', () => {
    const payload = realPayload();
    firstTwoEntities(payload)[0].id = Number.MAX_SAFE_INTEGER - 4;
    payload.nextEntityId = 1;

    const world = buildWorld(payload)!;

    // The floor is the highest allocator value a save may carry, so the state the load produced is savable.
    expect(world.nextEntityId).toBe(Number.MAX_SAFE_INTEGER - 3);
    expect(loadGameFromParsedOutcome(buildSaveData(world, createInitialView(world.width, world.height))).ok).toBe(true);
  });

  it('still loads the uncorrupted payload, so those refusals are about the corruption', () => {
    expect(loadGameFromParsedOutcome(realPayload()).ok).toBe(true);
  });
});

describe('a festival must be one the daily tick can actually end', () => {
  it('drops a festival whose daysLeft is not a number, which would never expire', () => {
    const payload = realPayload();
    payload.festival = { active: true, name: 'Harvest Festival', daysLeft: 'abc' };

    const world = buildWorld(payload)!;

    expect(world.festival).toBeNull();
  });

  it('drops a festival that has already run out', () => {
    const payload = realPayload();
    payload.festival = { active: true, name: 'Harvest Festival', daysLeft: 0 };

    expect(buildWorld(payload)!.festival).toBeNull();
  });

  it('keeps a well-formed festival', () => {
    const payload = realPayload();
    payload.festival = { active: true, name: 'Harvest Festival', daysLeft: 3 };

    expect(buildWorld(payload)!.festival).toEqual({
      active: true,
      name: 'Harvest Festival',
      daysLeft: 3,
    });
  });
});

describe('the clock fields must be whole numbers the calendar can derive a date from', () => {
  /** The refusal detail a player is shown, so the failing field is actionable rather than a blank reason. */
  function refusalDetail(payload: Record<string, unknown>): string {
    const outcome = loadGameFromParsedOutcome(payload);
    if (outcome.ok) throw new Error('payload was expected to be refused');
    return describeSaveLoadOutcome(outcome);
  }

  it('refuses a negative tick, which the header would read as a year before the settlement', () => {
    const payload = realPayload();
    payload.tick = -1;

    expect(loadGameFromParsedOutcome(payload).ok).toBe(false);
    expect(refusalDetail(payload)).toContain('tick');
  });

  it('refuses a fractional tick, which no tick layer ever advances to a day boundary', () => {
    const payload = realPayload();
    payload.tick = 10.5;

    expect(loadGameFromParsedOutcome(payload).ok).toBe(false);
    expect(refusalDetail(payload)).toContain('tick');
  });

  it('refuses a tick past the last one whose day boundary is exact', () => {
    const payload = realPayload();
    // One day is added to a live tick by the calendar helpers, so the largest safe integer is past
    // the last usable tick and would round the day boundary the displayed date is derived from.
    payload.tick = Number.MAX_SAFE_INTEGER;

    expect(loadGameFromParsedOutcome(payload).ok).toBe(false);
    expect(refusalDetail(payload)).toContain('tick');
  });

  it('refuses a processed calendar day the daily gate could never pass again', () => {
    const payload = realPayload();
    // `isNewCalendarDayTick` runs the daily layer on `day > lastProcessedCalendarDay`, so a day
    // ahead of every real one stops days, seasons, ageing and births for good.
    payload.lastProcessedCalendarDay = 1e21;

    expect(loadGameFromParsedOutcome(payload).ok).toBe(false);
    expect(refusalDetail(payload)).toContain('lastProcessedCalendarDay');
  });

  it('still loads the uncorrupted payload, keeping its tick', () => {
    const payload = realPayload();

    const world = buildWorld(payload)!;

    expect(world.tick).toBe(payload.tick);
    expect(Number.isSafeInteger(world.tick)).toBe(true);
  });
});

function logEntry(id: number, message: string): GameEventLog {
  return { id, tick: 1, year: 0, day: 0, type: 'event', message };
}

/** A payload whose event log carries exactly the entries given, newest first. */
function payloadWithEventLog(entries: GameEventLog[]): Record<string, unknown> {
  const world = initGame({ skipTerrain: true, seed: 4242, size: MapSize.Medium });
  world.eventLog = entries;
  return structuredClone(buildSaveData(world, createInitialView(world.width, world.height)));
}

describe('a loaded lifetime record is complete and numeric', () => {
  it('fills the fields the payload never carried, keeping the ones it did', () => {
    const payload = realPayload();
    payload.lifetimeStats = { totalHumansBorn: 12, goldFromTradeRoutes: 7 };

    const world = buildWorld(payload)!;

    expect(world.lifetimeStats).toEqual({
      ...createEmptyLifetimeStats(),
      totalHumansBorn: 12,
      goldFromTradeRoutes: 7,
    });
  });

  it('replaces a mistyped counter and a mistyped nested record with the empty defaults', () => {
    const payload = realPayload();
    payload.lifetimeStats = {
      totalHumansDied: 'lots',
      totalResourcesGathered: 'none',
      longestLivingHuman: { name: 5, age: 'old' },
      largestPopulation: null,
    };

    const world = buildWorld(payload)!;

    expect(world.lifetimeStats.totalHumansDied).toBe(0);
    expect(world.lifetimeStats.totalResourcesGathered).toEqual({ wood: 0, stone: 0, food: 0, gold: 0, iron: 0 });
    expect(world.lifetimeStats.longestLivingHuman).toEqual({ name: '', age: 0 });
    expect(world.lifetimeStats.largestPopulation).toEqual({ count: 0, year: 0 });
    expect(world.lifetimeStats.mostProductiveYear).toEqual({ year: 0, buildings: 0 });
  });

  it('keeps a well-formed record as it was saved', () => {
    const payload = realPayload();
    const saved = createEmptyLifetimeStats();
    saved.totalHumansBorn = 41;
    saved.totalBuildingsUpgraded = 6;
    saved.longestLivingHuman = { name: 'Ada Whitfield', age: 77 };
    saved.largestPopulation = { count: 30, year: 4 };
    payload.lifetimeStats = saved;

    const world = buildWorld(payload)!;

    expect(world.lifetimeStats).toEqual(saved);
  });

  it('still refuses a record that is not an object at all, naming it', () => {
    const payload = realPayload();
    payload.lifetimeStats = 'none';

    const outcome = loadGameFromParsedOutcome(payload);

    expect(outcome.ok).toBe(false);
    if (!outcome.ok) expect(outcome.detail).toContain('lifetimeStats');
  });
});

describe('the weather fields are vetted at the load boundary', () => {
  it('refuses a weather value this build has no rule for', () => {
    const payload = realPayload();
    payload.weather = 'tornado';

    const outcome = loadGameFromParsedOutcome(payload);

    expect(outcome.ok).toBe(false);
    if (!outcome.ok) expect(outcome.detail).toContain('weather');
  });

  it('refuses a weather timer that is not a number, which would freeze the weather for good', () => {
    const payload = realPayload();
    payload.weatherTimer = 'soon';

    const outcome = loadGameFromParsedOutcome(payload);

    expect(outcome.ok).toBe(false);
    if (!outcome.ok) expect(outcome.detail).toContain('weatherTimer');
  });

  it('loads every weather this build knows', () => {
    const payload = realPayload();
    payload.weather = WeatherType.Drought;
    payload.weatherTimer = 12;

    const world = buildWorld(payload)!;

    expect(world.weather).toBe(WeatherType.Drought);
    expect(world.weatherTimer).toBe(12);
  });
});

describe('Big News cards survive a save', () => {
  it('writes the live cards and restores them instead of resetting the panel', () => {
    resetSimRng();
    const world = initGame({ skipTerrain: true, seed: 4242 });
    addBigNews(world, 'Raiders sighted', 'A raid is coming', 'negative');
    const payload = structuredClone(
      buildSaveData(world, createInitialView(world.width, world.height)),
    );

    expect(payload.bigNews).toHaveLength(1);

    const reloaded = buildWorld(payload)!;

    expect(reloaded.bigNews).toHaveLength(1);
    expect(reloaded.bigNews[0]).toMatchObject({
      title: 'Raiders sighted',
      message: 'A raid is coming',
      type: 'negative',
      dismissed: false,
    });
  });

  it('refuses a card list that is not an array, naming it', () => {
    const payload = realPayload();
    payload.bigNews = 'raiders';

    const outcome = loadGameFromParsedOutcome(payload);

    expect(outcome.ok).toBe(false);
    if (!outcome.ok) expect(outcome.detail).toContain('bigNews');
  });

  it('makes a card whose fields are unusable safe for its readers', () => {
    const payload = realPayload();
    payload.bigNews = [{ id: 'bn_7' }];

    const world = buildWorld(payload)!;

    expect(world.bigNews).toEqual([
      { id: 'bn_7', title: '', message: '', type: 'neutral', createdAt: 0, dismissed: false },
    ]);
  });

  it('normalizes malformed news before filtering retired visitor announcements', () => {
    const payload = realPayload();
    payload.bigNews = [
      { id: 'bn_7' },
      { id: 'bn_8', title: 'Visitors Arrived' },
      { id: 'bn_9', title: 42 },
      { id: 'bn_10', title: 'Harvest' },
    ];
    const outcome = loadGameFromParsedOutcome(payload);
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.world.bigNews.map(({ id, title }) => ({ id, title }))).toEqual([
      { id: 'bn_7', title: '' },
      { id: 'bn_9', title: '' },
      { id: 'bn_10', title: 'Harvest' },
    ]);
  });

  it('still refuses a card with no id, naming its position', () => {
    const payload = realPayload();
    payload.bigNews = [{ title: 'no id' }];

    const outcome = loadGameFromParsedOutcome(payload);

    expect(outcome.ok).toBe(false);
    if (!outcome.ok) expect(outcome.detail).toContain('bigNews[0].id');
  });
});

describe('duplicate event-log ids are repaired on load', () => {
  it('drops the later entry that repeats an id, keeping the newest-first order', () => {
    const payload = payloadWithEventLog([
      logEntry(9, 'newest'),
      logEntry(9, 'duplicate of the newest'),
      logEntry(8, 'older'),
    ]);

    const world = buildWorld(payload)!;

    expect(world.eventLog.map((entry) => entry.id)).toEqual([9, 8]);
    expect(world.eventLog.map((entry) => entry.message)).toEqual(['newest', 'older']);
  });

  it('keeps issuing ids above the repaired log', () => {
    const payload = payloadWithEventLog([logEntry(4, 'a'), logEntry(4, 'b'), logEntry(3, 'c')]);

    const world = buildWorld(payload)!;
    logEvent(world, 'event', 'first line after the load');

    expect(world.eventLog[0].id).toBe(5);
    expect(new Set(world.eventLog.map((entry) => entry.id)).size).toBe(world.eventLog.length);
  });

  it('leaves a log whose ids are already unique alone', () => {
    const payload = payloadWithEventLog([logEntry(5, 'a'), logEntry(4, 'b')]);

    const world = buildWorld(payload)!;

    expect(world.eventLog.map((entry) => entry.id)).toEqual([5, 4]);
  });

  it('trims a log longer than the writers’ cap, keeping the newest entries', () => {
    const overflow = EVENT_LOG_MAX_ENTRIES + 5;
    const entries = Array.from({ length: overflow }, (_, index) =>
      logEntry(overflow - index, `line ${overflow - index}`));

    const world = buildWorld(payloadWithEventLog(entries))!;

    expect(world.eventLog).toHaveLength(EVENT_LOG_MAX_ENTRIES);
    expect(world.eventLog[0].id).toBe(overflow);
    expect(world.eventLog[world.eventLog.length - 1].id).toBe(overflow - EVENT_LOG_MAX_ENTRIES + 1);
  });
});

describe('M26 — Big News ids never collide with ids the world already used', () => {
  it('continues above a trimmed log and a dismissed id', () => {
    const state = initGame({ skipTerrain: true, seed: 20240913 });
    state.bigNews = [
      { id: 'bn_12', title: 'a', message: 'a', type: 'neutral', createdAt: 0, dismissed: false },
    ] as unknown as WorldState['bigNews'];
    state.dismissedBigNewsIds = ['bn_40'];

    addBigNews(state, 'title', 'message');

    expect(state.bigNews[state.bigNews.length - 1].id).toBe('bn_41');
  });
});

describe('legacy spoilage defaults follow the economy owner', () => {
  it('takes a missing spoilage rate from the economy owner, not a second literal', () => {
    const world = initGame({ seed: 21, size: MapSize.Medium });
    const silo = createBuilding(BuildingType.Silo, 100, 100, 900);
    silo.completed = true;
    silo.constructionProgress = 100;
    world.buildings.push(silo);
    const saved = buildSaveData(world, createInitialView(world.width, world.height));
    const trimmed = JSON.parse(JSON.stringify(saved)) as Record<string, unknown>;
    delete trimmed.foodSpoilageRate;

    const loaded = loadGameFromParsed(trimmed);

    expect(loaded).not.toBeNull();
    // The Silo's cut is part of the owner's rule, so a fixed 2% fallback would read 0.02 here.
    expect(loaded!.world.foodSpoilageRate).toBeCloseTo(0.008);
  });
});

describe('workday and hospital duty save boundaries', () => {
  it('strips retired schedule fatigue on load and on save without dropping witnessed work', () => {
    const payload = realPayload();
    payload.tick = TICKS_PER_DAY + 12 * TICKS_PER_HOUR;
    const worker = (payload.entities as WorldState['entities']).find(entity => entity.type === EntityType.Human && entity.age >= 18)!;
    const site = createBuilding(BuildingType.Farm, worker.x, worker.y, payload.nextEntityId as number);
    Object.assign(site, { completed: true, occupants: [worker.id] });
    payload.buildings = [site];
    payload.nextEntityId = site.id + 1;
    Object.assign(worker, { job: JobType.Farmer, workerBuildingId: site.id, scheduleFatigue: 99,
      scheduleWorkedTicksToday: 60, scheduleWorkedSiteIdToday: site.id, scheduleWorkedJobToday: JobType.Farmer,
      schedulePresentTicksToday: 36, schedulePresentSiteIdToday: site.id });
    const world = buildWorld(payload)!;
    const restored = world.entities.find(entity => entity.id === worker.id)!;
    const witnessed = { schedulePresentTicksToday: 36, schedulePresentSiteIdToday: site.id };
    expect(restored).toMatchObject(witnessed);
    expect(restored).not.toHaveProperty('scheduleFatigue');

    Object.assign(restored, { scheduleFatigue: 99 });
    const saved = buildSaveData(world, createInitialView(world.width, world.height));
    const savedWorker = (saved.entities as WorldState['entities']).find(entity => entity.id === worker.id)!;
    expect(savedWorker).toMatchObject(witnessed);
    expect(savedWorker).not.toHaveProperty('scheduleFatigue');
  });

  it.each([
    { excess: 0, expected: TICKS_PER_DAY, sites: 2 },
    { excess: 1, expected: 0, sites: 0 },
  ])('does not pay an impossible multi-site attendance ledger (excess ticks $excess)', ({ excess, expected, sites }) => {
    const payload = realPayload();
    payload.tick = 2 * TICKS_PER_DAY - 2;
    const worker = (payload.entities as WorldState['entities']).find(entity => entity.type === EntityType.Human && entity.age >= 18)!;
    const farm = createBuilding(BuildingType.Farm, worker.x, worker.y, payload.nextEntityId as number);
    const second = createBuilding(BuildingType.Farm, worker.x + 100, worker.y, farm.id + 1);
    farm.completed = second.completed = true;
    payload.buildings = [farm, second];
    payload.nextEntityId = second.id + 1;
    const half = TICKS_PER_DAY / 2;
    Object.assign(worker, {
      job: JobType.Farmer, workerBuildingId: farm.id,
      scheduleWorkedTicksToday: half, scheduleWorkedSiteIdToday: farm.id, scheduleWorkedJobToday: JobType.Farmer,
      schedulePresentTicksToday: half, schedulePresentSiteIdToday: farm.id,
      scheduleWorkSegmentsToday: [farm, second].map((site, index) => {
        const ticks = half + index * excess;
        return { siteId: site.id, job: JobType.Farmer, scheduledTicks: ticks, witnessedTicks: ticks, fixedPostTicks: ticks };
      }),
    });
    const world = buildWorld(JSON.parse(JSON.stringify(payload)))!;
    const restored = world.entities.find(entity => entity.id === worker.id)!;
    const attendance = getWorkdayAttendance(restored, new Map(world.buildings.map(site => [site.id, site])));
    expect(attendance.ticks).toBe(expected);
    expect(attendance.entries).toHaveLength(sites);
    if (excess) expect(restored.scheduleWorkSegmentsToday).toEqual([]);
  });

  it.each([1, 2])('clears already paid legacy attendance before midnight without replaying career or idle decay (ticks before midnight: %i)', ticksBeforeMidnight => {
    const payload = realPayload();
    payload.tick = 2 * TICKS_PER_DAY - ticksBeforeMidnight;
    delete payload.constructionSettlementPending;
    delete payload.lastWorkdaySettlementDay;
    payload.productionDeferred = false;
    const adults = payload.entities as WorldState['entities'];
    const worker = adults.find(entity => entity.type === EntityType.Human && entity.age >= 18)!;
    const site = createBuilding(BuildingType.Farm, worker.x, worker.y, payload.nextEntityId as number);
    Object.assign(site, { completed: true, occupants: [worker.id] });
    payload.buildings = [site];
    payload.nextEntityId = site.id + 1;
    Object.assign(worker, { job: JobType.Farmer, workerBuildingId: site.id, scheduleWorkedTicksToday: 108,
      scheduleWorkedSiteIdToday: site.id, scheduleWorkedJobToday: JobType.Farmer,
      schedulePresentTicksToday: 48, schedulePresentSiteIdToday: site.id,
      careerHistory: { [JobType.Farmer]: { days: 1, lastDay: 0 } },
      skills: { [JobType.Farmer]: 30, [JobType.Builder]: 70 } });
    const world = buildWorld(payload)!;
    const restored = world.entities.find(entity => entity.id === worker.id)!;
    if (ticksBeforeMidnight === 2) gameTick(world);
    expect(restored.scheduleLastWorkedHours).toBe(4);
    expect(restored.careerHistory?.[JobType.Farmer]).toEqual({ days: 1, lastDay: 0 });
    expect(restored.skills?.[JobType.Builder]).toBe(70);
    expect(world.lastWorkdaySettlementDay).toBe(1);
    gameTick(world);
    expect(world.tick).toBe(2 * TICKS_PER_DAY);
    expect(restored.schedulePresentTicksToday).toBe(0);
    expect(world.lastWorkdaySettlementDay).toBe(1);

    // The following, genuinely worked day re-arms normal settlement and awards exactly one day.
    world.tick = tickAtDailyPhase(2, 'evening') - 1;
    gameTick(world);
    expect(world.productionDeferred).toBe(true);
    recordScheduleWorkTick(restored, 4 * TICKS_PER_HOUR, site.id, JobType.Farmer);
    recordPresentWorkTick(restored, 4 * TICKS_PER_HOUR, site.id);
    world.tick = tickAtDailyPhase(2, 'workdayClose') - 1;
    gameTick(world);
    expect(world.lastWorkdaySettlementDay).toBe(2);
    expect(restored.careerHistory?.[JobType.Farmer]).toEqual({ days: 2, lastDay: 2 });
  });

  it.each([
    { ticks: 1, shape: 'missing' }, { ticks: 2, shape: 'missing' },
    { ticks: 1, shape: 'malformed' }, { ticks: 2, shape: 'malformed' },
  ])('settles a segment-ledger save with $shape phase receipts at the boundary ($ticks ticks before midnight)', ({ ticks: ticksBeforeMidnight, shape }) => {
    const payload = realPayload();
    payload.tick = 2 * TICKS_PER_DAY - ticksBeforeMidnight;
    delete payload.constructionSettlementPending;
    delete payload.lastWorkdaySettlementDay;
    delete payload.productionDeferred;
    if (shape === 'malformed') {
      payload.lastWorkdaySettlementDay = '1';
      payload.productionDeferred = false;
      payload.constructionSettlementPending = 'false';
      payload.ecologySettlementPending = 'false';
    }
    const worker = (payload.entities as WorldState['entities']).find(entity => entity.type === EntityType.Human && entity.age >= 18)!;
    const farm = createBuilding(BuildingType.Farm, worker.x, worker.y, payload.nextEntityId as number);
    Object.assign(farm, { completed: true, occupants: [worker.id] });
    payload.buildings = [farm];
    payload.nextEntityId = farm.id + 1;
    Object.assign(worker, { job: JobType.Farmer, workerBuildingId: farm.id });
    recordScheduleWorkTick(worker, 108, farm.id, JobType.Farmer);
    recordPresentWorkTick(worker, 48, farm.id);
    const world = buildWorld(payload)!;
    const restored = world.entities.find(entity => entity.id === worker.id)!;
    if (ticksBeforeMidnight === 2) gameTick(world);
    expect(world.economyLedger?.produced.farms).toBeGreaterThan(0);
    expect(restored.careerHistory?.[JobType.Farmer]).toEqual({ days: 1, lastDay: 1 });
    expect(world.lastWorkdaySettlementDay).toBe(1);
    expect(restored.schedulePresentTicksToday).toBe(0);
    const twice = buildWorld(JSON.parse(JSON.stringify(buildSaveData(world, createInitialView(world.width, world.height)))))!;
    expect(twice.economyLedger?.produced.farms).toBe(world.economyLedger?.produced.farms);
    expect(twice.entities.find(entity => entity.id === worker.id)?.careerHistory?.[JobType.Farmer]).toEqual({ days: 1, lastDay: 1 });
  });

  it.each([24, 72])('rescales all witnessed segment counters in a %i-tick save', ticksPerDay => {
    const payload = realPayload();
    payload._ticksPerDay = ticksPerDay;
    payload.tick = ticksPerDay + ticksPerDay / 2;
    const worker = (payload.entities as WorldState['entities']).find(entity => entity.type === EntityType.Human && entity.age >= 18)!;
    worker.scheduleWorkSegmentsToday = [{ siteId: 7, job: JobType.Farmer, scheduledTicks: 6, witnessedTicks: 5, fixedPostTicks: 4 }];
    const world = buildWorld(payload)!;
    const scale = TICKS_PER_DAY / ticksPerDay;
    expect(world.entities.find(entity => entity.id === worker.id)?.scheduleWorkSegmentsToday).toEqual([
      { siteId: 7, job: JobType.Farmer, scheduledTicks: 6 * scale, witnessedTicks: 5 * scale, fixedPostTicks: 4 * scale },
    ]);
  });

  it.each([-1, 1, 2, '1'])('rejects invalid serialized workday settlement markers (%j)', marker => {
    const payload = realPayload();
    payload.tick = TICKS_PER_DAY + 6 * TICKS_PER_HOUR;
    payload.lastWorkdaySettlementDay = marker;
    expect(buildWorld(payload)?.lastWorkdaySettlementDay).toBeUndefined();
  });

  it.each(['destination first', 'source first'])('preserves prior hospital rest through a real save and transfer (%s)', order => {
    const world = buildWorld(realPayload())!;
    const doctors = Array.from({ length: 3 }, (_, i) => {
      const doctor = createEntity(EntityType.Human, 100, 100, world.nextEntityId++, 100, false, { name: `Doctor ${i + 1}` });
      doctor.age = 30;
      finalizeSettlerAge(doctor, world);
      world.entities.push(doctor);
      return doctor;
    });
    rebuildEntityByIdMap(world);
    const source = createBuilding(BuildingType.Hospital, 100, 100, world.nextEntityId++);
    const destination = createBuilding(BuildingType.Hospital, 300, 100, world.nextEntityId++);
    Object.assign(source, { completed: true, occupants: doctors.map(doctor => doctor.id) });
    Object.assign(destination, { completed: true, occupants: [] });
    world.buildings.push(source, destination);
    for (const doctor of doctors) Object.assign(doctor, { job: JobType.Doctor, workerBuildingId: source.id });
    world.tick = 0;
    reconcileHospitalDutyPlan(world, source);
    world.tick = TICKS_PER_DAY;
    reconcileHospitalDutyPlan(world, source);
    const eveningDoctor = doctors[2];
    const expectedCommitment = structuredClone(eveningDoctor.hospitalDutyCommitment);
    expect(expectedCommitment?.startTick).toBe(TICKS_PER_DAY + 8 * TICKS_PER_HOUR);
    expect(expectedCommitment?.previous?.endTick).toBe(TICKS_PER_DAY);

    const serialized = buildSaveData(world, createInitialView(world.width, world.height));
    const restored = buildWorld(JSON.parse(JSON.stringify(serialized)))!;
    const doctor = restored.entities.find(entity => entity.id === eveningDoctor.id)!;
    const formerWard = restored.buildings.find(building => building.id === source.id)!;
    const newWard = restored.buildings.find(building => building.id === destination.id)!;
    expect(doctor.hospitalDutyCommitment).toEqual(expectedCommitment);
    expect(formerWard.hospitalDutyPlan?.slots[1]).toBe(doctor.id);
    doctor.workerBuildingId = newWard.id;
    formerWard.occupants = formerWard.occupants.filter(id => id !== doctor.id);
    newWard.occupants = [doctor.id];
    const wards = order === 'destination first' ? [newWard, formerWard] : [formerWard, newWard];
    for (const ward of wards) reconcileHospitalDutyPlan(restored, ward);

    expect(doctor.hospitalDutyCommitment).toEqual(expectedCommitment?.previous);
    expect(formerWard.hospitalDutyPlan?.slots[1]).not.toBe(doctor.id);
    expect(newWard.hospitalDutyPlan?.slots).toEqual([null, null, null]);
    expect(doctorHospitalDuty(restored, newWard, doctor).current).toBeNull();
  });

  it.each(['missing', 'wrong ward'])('rejects a saved active rota slot with a %s commitment', kind => {
    const payload = realPayload();
    const tick = TICKS_PER_DAY + 6 * TICKS_PER_HOUR;
    payload.tick = tick;
    const worker = (payload.entities as WorldState['entities']).find(entity => entity.type === EntityType.Human && entity.age >= 18)!;
    const source = createBuilding(BuildingType.Hospital, worker.x, worker.y, payload.nextEntityId as number);
    const destination = createBuilding(BuildingType.Hospital, worker.x + 200, worker.y, source.id + 1);
    Object.assign(source, { completed: true, occupants: [worker.id], hospitalDutyPlan: { day: 1, slots: [worker.id, null, null] } });
    destination.completed = true;
    Object.assign(worker, { job: JobType.Doctor, workerBuildingId: source.id });
    if (kind === 'wrong ward') {
      worker.hospitalDutyCommitment = { day: 0, hospitalId: destination.id, startTick: 8 * TICKS_PER_HOUR, endTick: 16 * TICKS_PER_HOUR };
    }
    payload.buildings = [source, destination];
    payload.nextEntityId = destination.id + 1;
    const world = buildWorld(JSON.parse(JSON.stringify(payload)))!;
    const restored = world.entities.find(entity => entity.id === worker.id)!;
    const formerWard = world.buildings.find(building => building.id === source.id)!;
    const newWard = world.buildings.find(building => building.id === destination.id)!;
    expect(formerWard.hospitalDutyPlan?.slots).toEqual([null, null, null]);
    expect(doctorHospitalDuty(world, formerWard, restored).current).toBeNull();
    expect(restored.hospitalDutyRestUntilTick).toBe(tick + 8 * TICKS_PER_HOUR);

    formerWard.occupants = [];
    restored.workerBuildingId = newWard.id;
    newWard.occupants = [restored.id];
    reconcileHospitalDutyPlan(world, newWard);
    expect(doctorHospitalDuty(world, newWard, restored).current).toBeNull();
  });

  it('uses the post-transfer roster on the first realtime tick of a restored hospital shift', () => {
    const world = buildWorld(realPayload())!;
    const doctors = Array.from({ length: 5 }, (_, i) => {
      const doctor = createEntity(EntityType.Human, 100, 100, world.nextEntityId++, 100, false, { name: `Boundary doctor ${i + 1}` });
      doctor.age = 30;
      finalizeSettlerAge(doctor, world);
      world.entities.push(doctor);
      return doctor;
    });
    rebuildEntityByIdMap(world);
    const source = createBuilding(BuildingType.Hospital, 100, 100, world.nextEntityId++);
    const destination = createBuilding(BuildingType.Hospital, 300, 100, world.nextEntityId++);
    const [night, day, evening, spare, receivingNight] = doctors;
    Object.assign(source, { completed: true, occupants: [night.id, day.id, evening.id, spare.id] });
    Object.assign(destination, { completed: true, occupants: [receivingNight.id] });
    world.buildings.push(destination, source);
    for (const doctor of doctors.slice(0, 4)) Object.assign(doctor, { job: JobType.Doctor, workerBuildingId: source.id });
    Object.assign(receivingNight, { job: JobType.Doctor, workerBuildingId: destination.id });
    world.tick = 0;
    reconcileHospitalDutyPlan(world, source);
    reconcileHospitalDutyPlan(world, destination);
    expect(source.hospitalDutyPlan?.slots[1]).toBe(day.id);

    world.tick = 8 * TICKS_PER_HOUR - 1;
    source.occupants = [night.id, evening.id, spare.id];
    destination.occupants.push(day.id);
    day.workerBuildingId = destination.id;
    const saved = buildSaveData(world, createInitialView(world.width, world.height));
    const restored = buildWorld(JSON.parse(JSON.stringify(saved)))!;
    expect(restored.buildings.find(ward => ward.id === source.id)?.hospitalDutyPlan?.slots[1]).toBe(day.id);

    gameTick(restored);
    expect(restored.tick).toBe(8 * TICKS_PER_HOUR);
    const former = restored.buildings.find(ward => ward.id === source.id)!;
    const current = restored.buildings.find(ward => ward.id === destination.id)!;
    const transferred = restored.entities.find(doctor => doctor.id === day.id)!;
    expect(former.hospitalDutyPlan?.slots[1]).toBe(spare.id);
    expect(current.hospitalDutyPlan?.slots[1]).toBe(day.id);
    expect(doctorHospitalDuty(restored, former, transferred).current).toBeNull();
    expect(doctorHospitalDuty(restored, current, transferred).current).toEqual({ startTick: restored.tick, endTick: 16 * TICKS_PER_HOUR });
  });

  it('resumes a verified active hospital duty after loading a save with no ward rota', () => {
    const payload = realPayload();
    payload.tick = TICKS_PER_DAY + 4 * TICKS_PER_HOUR;
    const worker = (payload.entities as WorldState['entities']).find(entity => entity.type === EntityType.Human && entity.age >= 18)!;
    const site = createBuilding(BuildingType.Hospital, worker.x, worker.y, payload.nextEntityId as number);
    Object.assign(site, { completed: true, occupants: [worker.id] });
    const window = { startTick: TICKS_PER_DAY, endTick: TICKS_PER_DAY + 8 * TICKS_PER_HOUR };
    Object.assign(worker, { job: JobType.Doctor, workerBuildingId: site.id, hospitalDutyCommitment: { day: 1, hospitalId: site.id, ...window } });
    payload.buildings = [site];
    payload.nextEntityId = site.id + 1;
    const world = buildWorld(JSON.parse(JSON.stringify(payload)))!;
    const restored = world.entities.find(entity => entity.id === worker.id)!;
    const ward = world.buildings.find(building => building.id === site.id)!;
    expect(ward.hospitalDutyPlan).toBeUndefined();
    expect(doctorHospitalDuty(world, ward, restored).current).toEqual(window);
    gameTick(world);
    expect(ward.hospitalDutyPlan?.slots).toEqual([worker.id, null, null]);
    expect(restored.hospitalDutyCommitment).toEqual({ day: 1, hospitalId: site.id, ...window });
  });

  it.each([undefined, { day: 1, slots: {} }])('preserves rest and snapshots a legacy or invalid hospital plan (%j)', plan => {
    const payload = realPayload();
    payload.tick = TICKS_PER_DAY - 1;
    const worker = (payload.entities as WorldState['entities']).find(entity => entity.type === EntityType.Human && entity.age >= 18)!;
    const site = createBuilding(BuildingType.Hospital, worker.x, worker.y, payload.nextEntityId as number);
    Object.assign(site, { completed: true, occupants: [worker.id], hospitalDutyPlan: plan });
    Object.assign(worker, { job: JobType.Doctor, workerBuildingId: site.id });
    payload.buildings = [site];
    payload.nextEntityId = site.id + 1;
    const world = buildWorld(payload)!;
    expect(() => extractSimPrep(world)).not.toThrow();
    const restored = world.entities.find(entity => entity.id === worker.id)!;
    expect(restored.hospitalDutyRestUntilTick).toBe(TICKS_PER_DAY - 1 + 8 * TICKS_PER_HOUR);
    gameTick(world);
    expect(world.buildings.find(building => building.id === site.id)?.hospitalDutyPlan?.slots[0]).toBeNull();
  });
});
