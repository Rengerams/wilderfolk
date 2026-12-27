/** Settlers reserve hotel beds before departure. */
import { afterEach, describe, expect, it } from 'vitest';
import { BuildingType, EntityType, Season, TerrainType, WeatherType } from '../src/game/gameTypes';
import { HOTEL_GUEST_CAPACITY } from '../src/game/hotelStay';
import type { Building, Entity, WorldState } from '../src/game/gameTypes';
import type { TickContext } from '../src/game/simulation/simulationTypes';
import { TICKS_PER_DAY, TICKS_PER_HOUR, getHourOfDay } from '../src/game/dayCycleClock';
import {
  countHotelSettlerLodgers,
  createHotelLodgingIndex,
  checkoutHotelLodger,
  getHotelRoster,
  isSettlerLodgingAtHotel,
  isStaffedHotel,
  tickHotelLodging,
  lodgingHotelFor,
  needsHotelBed,
} from '../src/game/hotelStay';
import { isPlayerHuman } from '../src/game/playerHuman';
import { resetSimRng, setSimSeed } from '../src/game/simRng';
import { initGame } from '../src/game/worldGen';
import { tickHumans } from '../src/game/humanTick';
import { getHumanActivityProjection } from '../src/game/humanStatus';
import { testWorldMap } from '../src/test/worldMapFixtures';
import { advanceNavigationTick, beginNavigationTick, endNavigationTick, setCurrentPathMap, setNavigationTickNodeAllowanceForTests } from '../src/game/pathfinding';
import { buildingAccessPoint } from '../src/game/buildingAccess';

const TEST_SEED = 20_261_010;
/** 23:00 — deep night, so `stayIn` is unconditional and the old hourly home snap would fire. */
const LATE_NIGHT_OFFSET = 23 * TICKS_PER_HOUR;
/** A walkable land point on this seed, with land to its west and east. */
const WALKER_X = 1280;
const WALKER_Y = 672;

let settlerPrototype: Entity | undefined;
let lodgingMap: WorldState['worldMap'];

function baseSettler(): Entity {
  if (!settlerPrototype) {
    const probe = initGame({ skipTerrain: true, seed: 4242 });
    const found = probe.entities.find((e) => isPlayerHuman(e) && !e.isJuvenile && e.alive);
    if (!found) throw new Error('worldGen produced no settler to use as a test prototype');
    settlerPrototype = found;
  }
  return structuredClone(settlerPrototype);
}

function settler(id: number, overrides: Partial<Entity> = {}): Entity {
  return Object.assign(baseSettler(), {
    id,
    alive: true,
    isJuvenile: false,
    age: 30,
    energy: 90,
    maxEnergy: 100,
    vx: 0,
    vy: 0,
    flash: 0,
    faction: undefined,
    occupation: undefined,
    job: undefined,
    workerBuildingId: undefined,
    residenceBuildingId: undefined,
    prisonBuildingId: undefined,
    relationshipStatus: 'single',
    partnerId: undefined,
    affairPartnerId: undefined,
    affairProgress: 0,
    chatTicks: undefined,
    chatPhrase: undefined,
    chatPartnerId: undefined,
    chatDialogueSessionKey: undefined,
  }, overrides);
}

function house(id: number, x: number, y: number): Building {
  return {
    id,
    type: BuildingType.House,
    completed: true,
    faction: undefined,
    occupants: [],
    x,
    y,
    width: 40,
    height: 40,
    level: 1,
  } as unknown as Building;
}

function hotel(id: number, centreX: number, centreY: number, overrides: Partial<Building> = {}): Building {
  return {
    id,
    type: BuildingType.Hotel,
    completed: true,
    faction: undefined,
    // A completed hotel with a posted hotelier; an unstaffed one takes no guests.
    occupants: [99],
    x: centreX,
    y: centreY,
    width: 60,
    height: 52,
    level: 1,
    ...overrides,
  } as unknown as Building;
}

function hotelCentre(building: Building): { x: number; y: number } {
  return { x: building.x, y: building.y };
}

function distanceTo(entity: Entity, x: number, y: number): number {
  return Math.hypot(entity.x - x, entity.y - y);
}

function newWorld(): WorldState {
  const state = initGame({ skipTerrain: true, seed: TEST_SEED });
  state.entities = [];
  state.buildings = [];
  state.pendingRaidEvents = [];
  state.pendingOutgoingRaidEvents = [];
  state.pendingDiplomacyEvents = [];
  state.pendingStoryEvents = [];
  state.electionCeremony = null;
  state.pendingElectionYear = null;
  state.resources.food = 100;
  state.resources.gold = 100;
  state.weather = WeatherType.Clear;
  state.tick = TICKS_PER_DAY + LATE_NIGHT_OFFSET;
  // Deterministic open land isolates the lodging choice from generated terrain.
  lodgingMap ??= testWorldMap({ tilesX: Math.ceil(state.width / 10), tilesY: Math.ceil(state.height / 10), seed: TEST_SEED });
  state.worldMap = lodgingMap;
  setCurrentPathMap(lodgingMap, []);
  return state;
}

function contextFor(state: WorldState, humans: Entity[]): TickContext {
  return {
    width: state.width,
    height: state.height,
    hourOfDay: getHourOfDay(state.tick),
    season: Season.Spring,
    grassMult: 1,
    reproMult: 1,
    winterPenalty: 0,
    canHeat: true,
    byType: { [EntityType.Human]: humans } as unknown as TickContext['byType'],
    aliveEntities: humans,
    newEntities: [],
    updatedBuildings: state.buildings,
    roadBuildings: [],
    playerHumans: humans.filter(isPlayerHuman),
    entityById: new Map(humans.map((h) => [h.id, h])),
    buildingById: new Map(state.buildings.map((b) => [b.id, b])),
    predators: [],
  };
}

afterEach(() => {
  resetSimRng();
  setCurrentPathMap(null);
  setNavigationTickNodeAllowanceForTests(0);
});

describe('settler lodging overnight', () => {
  it.each([['blocked', false], ['over two hours', true]] as const)('rejects a %s route and releases a stale non-arrived bed', (_label, gap) => {
    const state = newWorld();
    const home = house(1, 30, 60);
    const inn = hotel(2, 340, WALKER_Y);
    const fallback = hotel(3, 80, WALKER_Y);
    const walker = settler(1, { x: 200, y: WALKER_Y, residenceBuildingId: home.id });
    const arrived = settler(2, { x: inn.x, y: inn.y, residenceBuildingId: home.id,
      indoorBuildingId: inn.id, hotelStayBuildingId: inn.id, hotelStayUntilTick: state.tick + TICKS_PER_HOUR });
    state.worldMap = testWorldMap({ tilesX: 55, tilesY: 80, seed: 33,
      tileType: (x, y) => x === 27 && (!gap || y > 3) ? TerrainType.River : undefined });
    state.buildings = [home, inn]; state.entities = [walker, arrived];
    setCurrentPathMap(state.worldMap, state.buildings);
    expect(lodgingHotelFor(walker, state.buildings, state.entities, state.tick)).toBeUndefined();
    walker.hotelStayBuildingId = inn.id; walker.hotelStayUntilTick = state.tick + TICKS_PER_HOUR;
    tickHotelLodging(state);
    expect(walker.hotelStayBuildingId).toBeUndefined();
    expect(arrived.hotelStayBuildingId).toBe(inn.id);
    state.buildings.push(fallback);
    setCurrentPathMap(state.worldMap, state.buildings);
    expect(lodgingHotelFor(walker, state.buildings, state.entities, state.tick)).toBe(fallback);
  });

  it('does not admit an unpriced route or discard an already reserved bed when pricing is pending', () => {
    const state = newWorld();
    const home = house(1, 100, WALKER_Y);
    const inn = hotel(2, WALKER_X + 140, WALKER_Y);
    const walker = settler(1, { x: WALKER_X, y: WALKER_Y, residenceBuildingId: home.id });
    state.buildings = [home, inn]; state.entities = [walker];
    state.worldMap = null; setCurrentPathMap(null);
    expect(lodgingHotelFor(walker, state.buildings, state.entities, state.tick)).toBeUndefined();
    walker.hotelStayBuildingId = inn.id; walker.hotelStayUntilTick = state.tick + TICKS_PER_HOUR;
    tickHotelLodging(state);
    expect(lodgingHotelFor(walker, state.buildings, state.entities, state.tick)).toBe(inn);
    expect(walker.hotelStayUntilTick).toBe(state.tick + TICKS_PER_HOUR);
    // A blocked outdoor origin is not proof of disconnection: normal movement owns recovery.
    state.worldMap = lodgingMap!;
    const obstruction = house(3, walker.x, walker.y);
    state.buildings.push(obstruction);
    setCurrentPathMap(state.worldMap, state.buildings);
    tickHotelLodging(state);
    expect(walker.hotelStayBuildingId).toBe(inn.id);
    checkoutHotelLodger(walker);
    expect(lodgingHotelFor(walker, state.buildings, state.entities, state.tick)).toBeUndefined();
    // A real indoor origin legitimately starts from that building's walkable frontage.
    walker.indoorBuildingId = obstruction.id;
    expect(lodgingHotelFor(walker, state.buildings, state.entities, state.tick)).toBe(inn);
  });

  it('waits for the live route ledger instead of treating its pending route as priced', () => {
    const state = newWorld();
    const home = house(1, 100, WALKER_Y);
    const inn = hotel(2, WALKER_X + 140, WALKER_Y);
    const walker = settler(1, { x: WALKER_X, y: WALKER_Y, residenceBuildingId: home.id });
    state.worldMap = testWorldMap({ tilesX: 160, tilesY: 80, seed: 56,
      tileType: (x, y) => x === 135 && y >= 62 && y <= 72 ? TerrainType.River : undefined });
    state.buildings = [home, inn]; state.entities = [walker];
    setCurrentPathMap(state.worldMap, state.buildings);
    let candidate: Building | undefined;
    for (let i = 0; i < 10 && !candidate; i++) {
      setNavigationTickNodeAllowanceForTests(i === 0 ? 1 : 0);
      beginNavigationTick(state.tick + i);
      try {
        candidate = lodgingHotelFor(walker, state.buildings, state.entities, state.tick + i);
        if (i === 0) expect(candidate).toBeUndefined();
        advanceNavigationTick();
      } finally { endNavigationTick(); }
    }
    expect(candidate).toBe(inn);
  });

  it('lets a minor reserve only at the hotel where a parent or custodian is already lodging', () => {
    const state = newWorld();
    const home = house(1, 100, WALKER_Y);
    const nearby = hotel(2, WALKER_X, WALKER_Y);
    const familyHotel = hotel(3, WALKER_X + 40, WALKER_Y);
    const child = settler(1, { age: 1, isJuvenile: true, x: WALKER_X, y: WALKER_Y,
      residenceBuildingId: home.id, motherId: 2 });
    const mother = settler(2, { x: familyHotel.x, y: familyHotel.y, residenceBuildingId: home.id,
      hotelStayBuildingId: familyHotel.id, hotelStayUntilTick: state.tick + TICKS_PER_HOUR });
    const stranger = settler(3, { x: nearby.x, y: nearby.y, residenceBuildingId: home.id,
      indoorBuildingId: nearby.id, hotelStayBuildingId: nearby.id, hotelStayUntilTick: state.tick + TICKS_PER_HOUR });
    state.buildings = [home, nearby, familyHotel];
    state.entities = [child, mother, stranger];
    const index = createHotelLodgingIndex(state.buildings, state.entities, state.tick);

    expect(lodgingHotelFor(child, state.buildings, state.entities, state.tick, index)).toBeUndefined();
    expect(child.hotelStayBuildingId).toBeUndefined();
    mother.indoorBuildingId = familyHotel.id;
    expect(lodgingHotelFor(child, state.buildings, state.entities, state.tick, index)).toBe(familyHotel);
    expect(index.settlerLodgers(familyHotel.id)).toBe(2);
    expect(getHotelRoster(familyHotel, state.entities, state.tick).lodgers).toEqual([child, mother]);
    expect(isSettlerLodgingAtHotel(child, state.buildings, state.tick, undefined, index.people)).toBe(false);
    child.indoorBuildingId = familyHotel.id;
    child.x = familyHotel.x;
    expect(isSettlerLodgingAtHotel(child, state.buildings, state.tick, child.indoorBuildingId, index.people)).toBe(true);
    expect(getHumanActivityProjection(state, child)).toMatchObject({
      activity: 'Sleeping at hotel', target: { buildingId: familyHotel.id },
    });
    mother.indoorBuildingId = undefined;
    expect(isSettlerLodgingAtHotel(child, state.buildings, state.tick, child.indoorBuildingId, index.people)).toBe(false);
    expect(index.settlerLodgers(familyHotel.id)).toBe(1);
    expect(getHotelRoster(familyHotel, state.entities, state.tick).lodgers).toEqual([mother]);
    tickHotelLodging(state);
    expect(child.hotelStayBuildingId).toBeUndefined();
  });

  it('credits a child sleep only after real entry beside an adult lodger', () => {
    const state = newWorld();
    const home = house(1, 100, WALKER_Y);
    const inn = hotel(2, WALKER_X, WALKER_Y);
    const father = settler(2, { x: inn.x, y: inn.y, residenceBuildingId: home.id,
      indoorBuildingId: inn.id, hotelStayBuildingId: inn.id, hotelStayUntilTick: state.tick + TICKS_PER_HOUR });
    const child = settler(1, { age: 1, isJuvenile: true, x: inn.x, y: inn.y,
      fatherId: father.id, residenceBuildingId: home.id, needs: { nutrition: 80, rest: 40, stamina: 60 } });
    state.buildings = [home, inn];
    state.entities = [child, father];
    setCurrentPathMap(state.worldMap, state.buildings);
    const childDoor = buildingAccessPoint(inn);
    child.x = childDoor.x; child.y = childDoor.y;
    father.x = childDoor.x; father.y = childDoor.y;
    setSimSeed(TEST_SEED);
    tickHumans(state, contextFor(state, state.entities));
    expect(child.hotelStayBuildingId).toBe(inn.id);
    expect(child.indoorBuildingId).toBe(inn.id);
    expect(child.needs!.rest).toBeLessThan(40);
    const before = child.needs!.rest;
    state.tick++;
    tickHumans(state, contextFor(state, state.entities));
    expect(child.needs!.rest).toBeGreaterThan(before);
    father.alive = false;
    state.tick++;
    tickHotelLodging(state);
    expect(child.hotelStayBuildingId).toBeUndefined();
    expect(getHotelRoster(inn, state.entities, state.tick).lodgers).toEqual([]);
  });

  it('clears an unaccompanied saved child reservation and walks home during realtime', () => {
    const state = newWorld();
    const home = house(1, 100, WALKER_Y);
    const inn = hotel(2, WALKER_X + 90, WALKER_Y);
    const child = settler(1, { age: 1, isJuvenile: true, x: WALKER_X, y: WALKER_Y,
      residenceBuildingId: home.id, hotelStayBuildingId: inn.id, hotelStayUntilTick: state.tick + TICKS_PER_HOUR,
      needs: { nutrition: 80, rest: 40, stamina: 60, severeHungerTicks: 0 } });
    state.buildings = [home, inn];
    state.entities = [child];
    expect(countHotelSettlerLodgers(inn, state.entities, state.tick)).toBe(0);
    tickHotelLodging(state);
    expect(child.hotelStayBuildingId).toBeUndefined();
    setSimSeed(TEST_SEED);
    tickHumans(state, contextFor(state, [child]));
    expect(child.vx).toBeLessThan(0);
    expect(child.hotelStayBuildingId).toBeUndefined();
    expect(child.needs!.rest).toBeLessThan(40);
  });

  it('accepts a resident adoptive guardian but never exceeds the eight-bed capacity', () => {
    const state = newWorld();
    const home = house(1, 100, WALKER_Y);
    const inn = hotel(2, WALKER_X, WALKER_Y);
    const guardian = settler(2, { x: inn.x, y: inn.y, residenceBuildingId: home.id,
      indoorBuildingId: inn.id, hotelStayBuildingId: inn.id, hotelStayUntilTick: state.tick + TICKS_PER_HOUR });
    const child = settler(1, { age: 12, isJuvenile: true, x: inn.x, y: inn.y,
      residenceBuildingId: home.id, adoptiveFatherId: guardian.id });
    const others = Array.from({ length: HOTEL_GUEST_CAPACITY - 1 }, (_, i) =>
      settler(10 + i, { x: inn.x, y: inn.y, residenceBuildingId: home.id,
        hotelStayBuildingId: inn.id, hotelStayUntilTick: state.tick + TICKS_PER_HOUR }));
    state.buildings = [home, inn];
    state.entities = [child, guardian, ...others];
    const index = createHotelLodgingIndex(state.buildings, state.entities, state.tick);
    expect(lodgingHotelFor(child, state.buildings, state.entities, state.tick, index)).toBeUndefined();
    checkoutHotelLodger(others[0], index);
    expect(lodgingHotelFor(child, state.buildings, state.entities, state.tick, index)).toBe(inn);
    expect(index.settlerLodgers(inn.id)).toBe(HOTEL_GUEST_CAPACITY);
    checkoutHotelLodger(guardian, index);
    expect(index.settlerLodgers(inn.id)).toBe(HOTEL_GUEST_CAPACITY - 2);
    checkoutHotelLodger(child, index);
    expect(index.settlerLodgers(inn.id)).toBe(HOTEL_GUEST_CAPACITY - 2);
  });

  it('does not double-release a bed before lazy index initialization', () => {
    const state = newWorld();
    const home = house(1, 100, WALKER_Y);
    const inn = hotel(2, WALKER_X, WALKER_Y);
    const residents = Array.from({ length: HOTEL_GUEST_CAPACITY + 2 }, (_, i) =>
      settler(i + 1, { x: WALKER_X, y: WALKER_Y, residenceBuildingId: home.id }));
    state.buildings = [home, inn];
    state.entities = residents;
    for (const resident of residents.slice(0, HOTEL_GUEST_CAPACITY)) {
      expect(lodgingHotelFor(resident, state.buildings, residents, state.tick)).toBe(inn);
    }
    const index = createHotelLodgingIndex(state.buildings, residents, state.tick);
    checkoutHotelLodger(residents[0], index);
    expect(index.settlerLodgers(inn.id)).toBe(HOTEL_GUEST_CAPACITY - 1);
    expect(lodgingHotelFor(residents[8], state.buildings, residents, state.tick, index)).toBe(inn);
    expect(lodgingHotelFor(residents[9], state.buildings, residents, state.tick, index)).toBeUndefined();
    expect(index.settlerLodgers(inn.id)).toBe(countHotelSettlerLodgers(inn, residents, state.tick));
    checkoutHotelLodger(residents[1], index);
    checkoutHotelLodger(residents[1], index);
    expect(index.settlerLodgers(inn.id)).toBe(HOTEL_GUEST_CAPACITY - 1);
  });

  it('rejects expired reservations for sleep, capacity and roster before cleanup', () => {
    const state = newWorld();
    // Both sides of the expiry boundary must be inside the night window, which starts at 23:00.
    state.tick += 1;
    expect(getHourOfDay(state.tick - 1)).toBe(getHourOfDay(state.tick));
    const home = house(1, 100, WALKER_Y);
    const inn = hotel(2, WALKER_X, WALKER_Y);
    const resident = settler(1, { x: inn.x, y: inn.y, residenceBuildingId: home.id,
      indoorBuildingId: inn.id, hotelStayBuildingId: inn.id, hotelStayUntilTick: state.tick });
    state.buildings = [home, inn];
    state.entities = [resident];
    expect(isSettlerLodgingAtHotel(resident, state.buildings, state.tick - 1)).toBe(true);
    expect(isSettlerLodgingAtHotel(resident, state.buildings, state.tick)).toBe(false);
    expect(countHotelSettlerLodgers(inn, state.entities, state.tick)).toBe(0);
    expect(getHotelRoster(inn, state.entities, state.tick).lodgers).toEqual([]);
    const index = createHotelLodgingIndex(state.buildings, state.entities, state.tick);
    expect(index.settlerLodgers(inn.id)).toBe(0);
    expect(lodgingHotelFor(resident, state.buildings, state.entities, state.tick, index)).toBe(inn);
    expect(index.settlerLodgers(inn.id)).toBe(1);
    expect(resident.hotelStayUntilTick).toBeGreaterThan(state.tick);
  });

  it('clears invalid non-settler stay pointers without taking settler beds', () => {
    const state = newWorld();
    const home = house(1, 100, WALKER_Y);
    const inn = hotel(2, WALKER_X, WALKER_Y);
    const legacy = settler(88, { faction: 'visitor', hotelStayBuildingId: inn.id,
      hotelStayUntilTick: state.tick + TICKS_PER_HOUR });
    const resident = settler(1, { x: WALKER_X, y: WALKER_Y, residenceBuildingId: home.id });
    state.buildings = [home, inn];
    state.entities = [legacy, resident];
    expect(lodgingHotelFor(resident, state.buildings, state.entities, state.tick)).toBe(inn);
    tickHotelLodging(state);
    expect(legacy.hotelStayBuildingId).toBeUndefined();
    expect(resident.hotelStayBuildingId).toBe(inn.id);
    expect(getHotelRoster(inn, state.entities, state.tick).lodgers).toEqual([resident]);
  });

  it('credits one physiology sleep tick only after confirmed hotel entry', () => {
    const state = newWorld();
    const home = house(1, 100, WALKER_Y);
    const inn = hotel(2, WALKER_X, WALKER_Y);
    const walker = settler(1, {
      x: inn.x, y: inn.y, residenceBuildingId: home.id,
      needs: { nutrition: 80, rest: 40, stamina: 60, severeHungerTicks: 0 },
    });
    state.buildings = [home, inn];
    state.entities = [walker];
    setCurrentPathMap(state.worldMap, state.buildings);
    const door = buildingAccessPoint(inn);
    walker.x = door.x; walker.y = door.y;
    expect(lodgingHotelFor(walker, state.buildings, state.entities, state.tick)).toBe(inn);
    expect(isSettlerLodgingAtHotel(walker, state.buildings, state.tick)).toBe(false);
    setSimSeed(TEST_SEED);
    tickHumans(state, contextFor(state, [walker]));
    expect(walker.needs!.rest).toBeLessThan(40);
    expect(walker.indoorBuildingId).toBe(inn.id);
    expect(isSettlerLodgingAtHotel(walker, state.buildings, state.tick)).toBe(true);
    const before = { ...walker.needs! };
    state.tick++;
    tickHumans(state, contextFor(state, [walker]));
    expect(walker.needs!.rest - before.rest).toBeCloseTo(100 / (7 * TICKS_PER_HOUR));
    expect(walker.needs!.stamina - before.stamina).toBeCloseTo(100 / (7 * TICKS_PER_HOUR));
    expect(walker.energy).toBe(90); // legacy fixture field must not mirror stamina
  });

  it('sleeps at a completed hotel with a free bed when the walk home is too long for the night', () => {
    const state = newWorld();
    const walkerX = WALKER_X;
    const walkerY = WALKER_Y;
    const home = house(1, Math.round(state.width * 0.06), walkerY);
    // Far enough that the walker is not already within the hotel's arrival reach.
    const inn = hotel(2, walkerX + 90, walkerY);
    const walker = settler(1, { x: walkerX, y: walkerY, residenceBuildingId: home.id });
    state.buildings = [home, inn];
    state.entities = [walker];

    expect(getHourOfDay(state.tick)).toBe(23);
    expect(needsHotelBed(walker, state.buildings, 23), 'walk home exceeds the night').toBe(true);
    expect(lodgingHotelFor(walker, state.buildings, state.entities, state.tick)).toBe(inn);

    const before = distanceTo(walker, hotelCentre(inn).x, hotelCentre(inn).y);
    setSimSeed(TEST_SEED);
    tickHumans(state, contextFor(state, [walker]));

    expect(walker.vx, 'walks toward the hotel, not home').toBeGreaterThan(0);
    expect(distanceTo(walker, hotelCentre(inn).x, hotelCentre(inn).y)).toBeLessThan(before);

    // Control on the same tick and the same settler: with no hotel the walk is homeward, to the left.
    const noInn = newWorld();
    const control = settler(1, { x: walkerX, y: walkerY, residenceBuildingId: home.id });
    noInn.buildings = [home];
    noInn.entities = [control];
    setSimSeed(TEST_SEED);
    tickHumans(noInn, contextFor(noInn, [control]));
    expect(control.vx, 'without a hotel the settler still walks home').toBeLessThan(0);
    expect(distanceTo(control, home.x, home.y))
      .toBeGreaterThan(200);
  });

  it('takes no settler at an unstaffed hotel while the staffed one next door does', () => {
    const state = newWorld();
    const home = house(1, Math.round(state.width * 0.06), WALKER_Y);
    const unstaffed = hotel(2, WALKER_X + 90, WALKER_Y, { occupants: [] });
    const staffed = hotel(3, WALKER_X + 130, WALKER_Y);
    const walker = settler(1, { x: WALKER_X, y: WALKER_Y, residenceBuildingId: home.id });
    state.buildings = [home, unstaffed, staffed];
    state.entities = [walker];

    expect(isStaffedHotel(unstaffed)).toBe(false);
    expect(isStaffedHotel(staffed)).toBe(true);
    expect(
      lodgingHotelFor(walker, [home, unstaffed], [walker], state.tick),
      'a completed hotel with no hotelier lodges nobody',
    ).toBeUndefined();
    expect(lodgingHotelFor(walker, state.buildings, state.entities, state.tick)).toBe(staffed);
  });

  it('reserves the last bed before walking and prevents a second departure', () => {
    const state = newWorld();
    const home = house(1, 100, WALKER_Y);
    const inn = hotel(2, WALKER_X + 100, WALKER_Y);
    const guests = Array.from({ length: HOTEL_GUEST_CAPACITY - 1 }, (_, i) =>
      settler(20 + i, { x: WALKER_X, y: WALKER_Y, residenceBuildingId: home.id,
        hotelStayBuildingId: inn.id, hotelStayUntilTick: state.tick + TICKS_PER_HOUR }));
    const first = settler(1, { x: WALKER_X, y: WALKER_Y, residenceBuildingId: home.id });
    const second = settler(2, { x: WALKER_X, y: WALKER_Y, residenceBuildingId: home.id });
    state.buildings = [home, inn];
    state.entities = [first, second, ...guests];

    expect(lodgingHotelFor(first, state.buildings, state.entities, state.tick)).toBe(inn);
    expect(lodgingHotelFor(second, state.buildings, state.entities, state.tick)).toBeUndefined();
  });

  it('caps a group of own residents while all are still walking and preserves their beds', () => {
    const state = newWorld();
    const home = house(1, 100, WALKER_Y);
    const inn = hotel(2, WALKER_X + 100, WALKER_Y, { occupants: [99] });
    const residents = Array.from({ length: HOTEL_GUEST_CAPACITY + 2 }, (_, i) =>
      settler(i + 1, { x: WALKER_X, y: WALKER_Y, residenceBuildingId: home.id }));
    state.buildings = [home, inn];
    state.entities = residents;
    setSimSeed(TEST_SEED);
    tickHumans(state, contextFor(state, residents));

    expect(residents.filter((e) => e.hotelStayBuildingId === inn.id)).toHaveLength(HOTEL_GUEST_CAPACITY);
    expect(countHotelSettlerLodgers(inn, residents, state.tick)).toBe(HOTEL_GUEST_CAPACITY);
    expect(getHotelRoster(inn, residents, state.tick).lodgers).toHaveLength(HOTEL_GUEST_CAPACITY);
    expect(isSettlerLodgingAtHotel(residents[0], state.buildings, state.tick)).toBe(false);
    tickHotelLodging(state);
    expect(countHotelSettlerLodgers(inn, residents, state.tick)).toBe(HOTEL_GUEST_CAPACITY);
    expect(lodgingHotelFor(residents[0], state.buildings, residents, state.tick)).toBe(inn);
    expect(lodgingHotelFor(residents[8], state.buildings, residents, state.tick)).toBeUndefined();

    residents[0].alive = false;
    tickHotelLodging(state);
    expect(residents[0].hotelStayBuildingId).toBeUndefined();
    expect(lodgingHotelFor(residents[8], state.buildings, residents, state.tick)).toBe(inn);
    state.tick = residents[8].hotelStayUntilTick!;
    tickHotelLodging(state);
    expect(countHotelSettlerLodgers(inn, residents, state.tick)).toBe(0);
  });

  it('uses another hotel when the closest is reserved and releases a demolished destination', () => {
    const state = newWorld();
    const home = house(1, 100, WALKER_Y);
    const inn = hotel(2, WALKER_X + 100, WALKER_Y);
    const other = hotel(3, WALKER_X + 120, WALKER_Y);
    const residents = Array.from({ length: HOTEL_GUEST_CAPACITY + 1 }, (_, i) =>
      settler(i + 1, { x: WALKER_X, y: WALKER_Y, residenceBuildingId: home.id }));
    state.buildings = [home, inn, other];
    state.entities = residents;
    for (const resident of residents.slice(0, HOTEL_GUEST_CAPACITY)) {
      expect(lodgingHotelFor(resident, state.buildings, residents, state.tick)).toBe(inn);
    }
    expect(lodgingHotelFor(residents[8], state.buildings, residents, state.tick)).toBe(other);
    state.buildings = [home, inn];
    tickHotelLodging(state);
    expect(residents[8].hotelStayBuildingId).toBeUndefined();
  });

  it('goes home as before when the walk home fits in the night', () => {
    const state = newWorld();
    const walkerX = WALKER_X;
    const walkerY = WALKER_Y;
    // Nearby doorstep: less than LODGING_MIN_COMMUTE_HOURS.
    const home = house(1, walkerX - 25, walkerY);
    const inn = hotel(2, walkerX + 45, walkerY);
    const walker = settler(1, { x: walkerX, y: walkerY, residenceBuildingId: home.id });
    state.buildings = [home, inn];
    state.entities = [walker];

    expect(needsHotelBed(walker, state.buildings, 23)).toBe(false);
    expect(lodgingHotelFor(walker, state.buildings, state.entities, state.tick)).toBeUndefined();

    setSimSeed(TEST_SEED);
    for (let tick = 0; tick < 30 && walker.indoorBuildingId !== home.id; tick++) {
      tickHumans(state, contextFor(state, [walker]));
    }

    expect(walker.indoorBuildingId, 'enters the nearby home rather than reserving a hotel').toBe(home.id);
  });

  it('falls back to walking home when no hotel exists or every bed is taken', () => {
    const state = newWorld();
    const walkerY = Math.round(state.height * 0.5);
    const home = house(1, Math.round(state.width * 0.06), walkerY);
    const walker = settler(1, { x: Math.round(state.width * 0.78), y: walkerY, residenceBuildingId: home.id });
    const innCentreX = walker.x + 10;
    const inn = hotel(2, innCentreX, walkerY);
    // Lodgers stand at the hotel and, like the walker, cannot reach their own home tonight.
    const lodger = (id: number): Entity => settler(id, { x: innCentreX, y: walkerY, residenceBuildingId: home.id, hotelStayBuildingId: inn.id, hotelStayUntilTick: state.tick + TICKS_PER_HOUR });
    const seven = [2, 3, 4, 5, 6, 7, 8].map(lodger);
    const eight = [...seven, lodger(9)];

    expect(needsHotelBed(walker, [home], 23), 'the control settler does need a bed').toBe(true);
    expect(lodgingHotelFor(walker, [home], [walker], state.tick), 'no hotel at all').toBeUndefined();
    expect(lodgingHotelFor(walker, [home, inn], [walker, ...seven], state.tick), 'one bed still free').toBe(inn);
    walker.hotelStayBuildingId = undefined;
    walker.hotelStayUntilTick = undefined;
    expect(lodgingHotelFor(walker, [home, inn], [walker, ...eight], state.tick), 'all eight beds taken').toBeUndefined();

  });
});
