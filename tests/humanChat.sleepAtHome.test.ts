/**
 * "Asleep" is `isAsleepAtHome` — at home during the `isNightHour` night window — and it gates ambient
 * chatter and the renderer cull; scripted dialogue sessions are exempt.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { BuildingType, EntityType, Season, WeatherType } from '../src/game/gameTypes';
import type { Building, Entity, WorldState } from '../src/game/gameTypes';
import type { TickContext } from '../src/game/simulation/simulationTypes';
import {
  PER_TICK_RATE_SCALE,
  TICKS_PER_DAY,
  TICKS_PER_HOUR,
  getHourOfDay,
} from '../src/game/dayCycleClock';
import { isAsleepAtHome } from '../src/game/humanSchedule';
import { endAmbientHumanChat, resetDialogueSessions } from '../src/game/humanChat';
import { resetSimRng, seededRandomForRun, setSimSeed } from '../src/game/simRng';
import { isPlayerHuman } from '../src/game/playerHuman';
import { initGame } from '../src/game/worldGen';
import { SOCIAL_STAGGER } from '../src/game/adaptiveSpatialQuery';
import { tickHumans } from '../src/game/humanTick';
import { commuteHumanToBuilding, enterHumanBuilding, homeStandPosition, isCommutingToBuilding } from '../src/game/simulation/humanMovement';

const TEST_SEED = 20_260_916;
const AMBIENT_CHANCE = 0.036 * PER_TICK_RATE_SCALE;

/** A fully-formed settler prototype, so the fixtures do not hand-build a partial Entity. */
let settlerPrototype: Entity | undefined;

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
    energy: 0,
    maxEnergy: 0,
    needs: { nutrition: 80, rest: 85, stamina: 90 },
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

function house(id: number, overrides: Partial<Building> = {}): Building {
  return {
    id,
    type: BuildingType.House,
    completed: true,
    faction: undefined,
    occupants: [],
    x: 100,
    y: 100,
    width: 40,
    height: 40,
    level: 1,
    ...overrides,
  } as unknown as Building;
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
  state.tick = TICKS_PER_DAY + 12 * TICKS_PER_HOUR;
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

/** First aligned night tick whose ambient roll passes for this settler. */
function nightAmbientTick(id: number): number {
  setSimSeed(TEST_SEED); // the roll is a pure function of (seed, salt)
  for (let day = 1; day < 5000; day++) {
    for (let slot = 0; slot < TICKS_PER_DAY; slot++) {
      const tick = day * TICKS_PER_DAY + slot;
      if ((tick + id) % SOCIAL_STAGGER !== 0) continue;
      const hour = getHourOfDay(tick);
      if (!(hour >= 23 || hour < 6)) continue;
      if (seededRandomForRun(`chat-ambient:${id}:${tick}`) > AMBIENT_CHANCE) continue;
      // The roll is one gate only: find a night tick where the away-from-home control speaks,
      // then compare the same tick at home.
      resetDialogueSessions();
      const control = newWorld();
      control.tick = tick;
      control.buildings = [house(1)];
      const speaker = settler(id, { x: 700, y: 600, residenceBuildingId: 1 });
      const peer = settler(id + 1, { x: 710, y: 600 });
      control.entities = [speaker, peer];
      setSimSeed(TEST_SEED);
      tickHumans(control, contextFor(control, [speaker, peer]));
      if (speaker.chatPhrase !== undefined) return tick;
    }
  }
  throw new Error('no night ambient dialogue tick found');
}

afterEach(() => {
  resetSimRng();
});

describe('isAsleepAtHome', () => {
  it('sends a preschool child home at 18:00 and observes sleep only after arrival at 20:00', () => {
    const state = newWorld();
    const home = house(1, { occupants: [1] });
    const child = settler(1, { age: 1, isJuvenile: true, x: 350, y: 100,
      residenceBuildingId: home.id, needs: { nutrition: 90, rest: 50, stamina: 70 } });
    state.entities = [child];
    state.buildings = [home];
    state.tick = TICKS_PER_DAY + 18 * TICKS_PER_HOUR;
    tickHumans(state, contextFor(state, [child]));
    expect(isCommutingToBuilding(child, home)).toBe(true);
    expect(child.indoorBuildingId).toBeUndefined();
    expect(child.needs!.rest).toBeLessThan(50);
    for (let i = 1; i <= 2 * TICKS_PER_HOUR; i++) {
      state.tick++;
      tickHumans(state, contextFor(state, [child]));
    }
    expect(child.indoorBuildingId).toBe(home.id);
    expect(isAsleepAtHome(child, [home], 20)).toBe(true);
    const rest = child.needs!.rest;
    state.tick++;
    tickHumans(state, contextFor(state, [child]));
    expect(child.needs!.rest).toBeGreaterThan(rest);
    expect(isAsleepAtHome({ ...child, age: 6 }, [home], 20)).toBe(false);
  });

  const home = house(1);
  const atHome = settler(1, { x: home.x + home.width / 2, y: home.y + home.height / 2, residenceBuildingId: home.id });

  it('is true only for a resident who is near their house during the night', () => {
    expect(isAsleepAtHome(atHome, [home], 22)).toBe(false);
    expect(isAsleepAtHome(atHome, [home], 20)).toBe(false);
    expect(isAsleepAtHome(atHome, [home], 23)).toBe(true); // NIGHT_START
    expect(isAsleepAtHome(atHome, [home], 23, true)).toBe(false); // on duty
    expect(isAsleepAtHome(atHome, [home], 5)).toBe(true);
    expect(isAsleepAtHome(atHome, [home], 6)).toBe(false); // NIGHT_END
    expect(isAsleepAtHome(atHome, [home], 12)).toBe(false); // daytime at home is not sleep
  });

  it('is false away from home, without a residence, or in an unusable house', () => {
    expect(isAsleepAtHome(settler(2, { x: 900, y: 700, residenceBuildingId: home.id }), [home], 23)).toBe(false);
    expect(isAsleepAtHome(settler(3, { ...atHome, residenceBuildingId: undefined }), [home], 23)).toBe(false);
    // Night-shift worker / visitor: no residence at all, so they stay awake and visible.
    expect(isAsleepAtHome(settler(4, { x: home.x, y: home.y }), [home], 23)).toBe(false);
    const unfinished = house(9, { completed: false });
    expect(isAsleepAtHome(settler(5, { x: 120, y: 120, residenceBuildingId: unfinished.id }), [unfinished], 23)).toBe(false);
  });
});

describe('endAmbientHumanChat', () => {
  it('ends an ordinary chat, including a pair link', () => {
    const talker = settler(1, { chatPhrase: 'Lovely evening.', chatTicks: 8, chatPartnerId: 2 });
    expect(endAmbientHumanChat(talker)).toBe(true);
    expect(talker.chatPhrase).toBeUndefined();
    expect(talker.chatTicks).toBeUndefined();
    expect(talker.chatPartnerId).toBeUndefined();
  });

  it('never cuts a scripted dialogue session, and no-ops on a silent settler', () => {
    const inDialogue = settler(1, { chatPhrase: 'Line one.', chatTicks: 8, chatDialogueSessionKey: '1:2' });
    expect(endAmbientHumanChat(inDialogue)).toBe(false);
    expect(inDialogue.chatPhrase).toBe('Line one.');
    expect(inDialogue.chatTicks).toBe(8);
    expect(endAmbientHumanChat(settler(2))).toBe(false);
  });
});

describe('ambient chatter at home after dark', () => {
  it('keeps a sleeping settler silent on a tick the same settler would speak away from home', () => {
    const tick = nightAmbientTick(1);
    setSimSeed(TEST_SEED);
    expect(seededRandomForRun(`chat-ambient:1:${tick}`)).toBeLessThanOrEqual(AMBIENT_CHANCE);

    resetDialogueSessions();
    // Control: away from home at night, the ambient roll lands and the settler speaks.
    const openWorld = newWorld();
    openWorld.tick = tick;
    openWorld.buildings = [house(1)];
    const awaySpeaker = settler(1, { x: 700, y: 600, residenceBuildingId: 1 });
    const awayPeer = settler(2, { x: 710, y: 600 });
    openWorld.entities = [awaySpeaker, awayPeer];
    setSimSeed(TEST_SEED);
    tickHumans(openWorld, contextFor(openWorld, [awaySpeaker, awayPeer]));
    expect(awaySpeaker.chatPhrase, 'control settler should have started a chat').toBeDefined();

    // The same settler at home on the same tick: asleep, so silent.
    const homeWorld = newWorld();
    homeWorld.tick = tick;
    const home = house(1, { occupants: [1] });
    homeWorld.buildings = [home];
    const sleeping = settler(1, {
      ...homeStandPosition(home, 1),
      residenceBuildingId: home.id,
    });
    const homePeer = settler(2, homeStandPosition(home, 2));
    homeWorld.entities = [sleeping, homePeer];
    expect(commuteHumanToBuilding(sleeping, home, 2)).toBe(true);
    enterHumanBuilding(sleeping, home);
    expect(sleeping.indoorBuildingId).toBe(home.id);
    setSimSeed(TEST_SEED);
    tickHumans(homeWorld, contextFor(homeWorld, [sleeping, homePeer]));
    expect(sleeping.chatPhrase).toBeUndefined();
    expect(sleeping.chatTicks).toBeUndefined();
  });

  it('stops a chat that is already running when the settler is home for the night', () => {
    const tick = TICKS_PER_DAY + 23 * TICKS_PER_HOUR;
    resetDialogueSessions();
    const state = newWorld();
    state.tick = tick;
    const home = house(1, { occupants: [1] });
    state.buildings = [home];
    const talker = settler(1, {
      ...homeStandPosition(home, 1),
      residenceBuildingId: home.id,
      chatPhrase: 'Still talking.',
      chatTicks: 6,
    });
    state.entities = [talker];

    expect(commuteHumanToBuilding(talker, home, 2)).toBe(true);
    enterHumanBuilding(talker, home);
    expect(talker.indoorBuildingId).toBe(home.id);
    tickHumans(state, contextFor(state, [talker]));

    expect(talker.chatPhrase).toBeUndefined();
    expect(talker.chatTicks).toBeUndefined();
  });
});
