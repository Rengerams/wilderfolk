/*
 * Hunting Spot daily production must use the shared wildlife death and
 * reverse-hunt-target transitions, not a partial death path.
 */
import { describe, expect, it, vi } from 'vitest';
import {
  BuildingType,
  EntityType,
  JobType,
  Season,
  WeatherType,
} from '../src/game/gameTypes';
import type { Building, Entity, WorldState } from '../src/game/gameTypes';

const cleanupSpies = vi.hoisted(() => ({
  markWildlifeDead: vi.fn(),
  clearHuntersTargetingPrey: vi.fn(),
}));

vi.mock('../src/game/simulation/simulationEntities', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/game/simulation/simulationEntities')>();
  return {
    ...actual,
    markWildlifeDead: (...args: Parameters<typeof actual.markWildlifeDead>) => {
      cleanupSpies.markWildlifeDead(...args);
      return actual.markWildlifeDead(...args);
    },
    clearHuntersTargetingPrey: (...args: Parameters<typeof actual.clearHuntersTargetingPrey>) => {
      cleanupSpies.clearHuntersTargetingPrey(...args);
      return actual.clearHuntersTargetingPrey(...args);
    },
  };
});

import { TICKS_PER_DAY } from '../src/game/dayCycle';
import { DAY_CLOSE_TICK_OF_DAY, TICKS_PER_HOUR } from '../src/game/dayCycleClock';

/**
 * These fixtures are ticked by the real `gameTick`: `tickWildlife` reads `maxAge` for
 * old-age death, and an absent `reproductionCooldown` is `NaN`, so both stay load-bearing.
 */
function human(id: number, overrides: Partial<Entity> = {}): Entity {
  return {
    id,
    type: EntityType.Human,
    x: 100,
    y: 100,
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
    job: JobType.Hunter,
    // The witnessed field shift the day-close settlement pays.
    scheduleWorkedTicksToday: 8 * TICKS_PER_HOUR,
    scheduleWorkedSiteIdToday: 10,
    scheduleWorkedJobToday: JobType.Hunter,
    schedulePresentTicksToday: 8 * TICKS_PER_HOUR,
    schedulePresentSiteIdToday: 10,
    ...overrides,
  } as Entity;
}

function deer(id: number): Entity {
  return {
    id,
    type: EntityType.Deer,
    // Beside the hunter (100,100) on purpose: the spot's reach is bodies touching, so a
    // deer 30 px away is not shot; in game the hunter walks to the animal.
    x: 112,
    y: 100,
    energy: 500,
    maxEnergy: 500,
    age: 10,
    maxAge: 4380,
    reproductionCooldown: 576,
    birthYear: 0,
    birthMonth: 0,
    birthDay: 0,
    alive: true,
    size: 12,
    speed: 1,
    vx: 0,
    vy: 0,
    flash: 0,
    animFrame: 0,
    spriteAngle: 0,
    childrenIds: [],
    generation: 0,
    isJuvenile: false,
  } as Entity;
}

function huntingSpot(occupants: number[]): Building {
  return {
    id: 10,
    type: BuildingType.HuntingSpot,
    x: 80,
    y: 80,
    width: 40,
    height: 40,
    occupants,
    level: 1,
    constructionProgress: 100,
    completed: true,
    health: 100,
    maxHealth: 100,
    spriteScale: 1,
    buildAnimTimer: 0,
    huntingSpotPrey: 'deer',
  };
}

function makeState(): WorldState {
  const hunter = human(1, { workerBuildingId: 10, huntTargetId: 2 });
  // The spot is staffed and the hunter stands at it: the hunt is anchored on the
  // hunter's position, and a spot whose worker is elsewhere does nothing.
  const prey = deer(2);
  return {
    // gameTick increments first: 107 -> 108 is a systems + 09:00 assignment boundary.
    tick: 107,
    paused: false,
    speed: 1,
    width: 400,
    height: 300,
    entities: [hunter, prey],
    buildings: [huntingSpot([hunter.id])],
    resources: { wood: 500, stone: 500, food: 0, gold: 500, iron: 0 },
    storageMax: { wood: 1000, stone: 1000, food: 1000, gold: 1000, iron: 300 },
    season: Season.Spring,
    weather: WeatherType.Clear,
    year: 0,
    dayInYear: 1,
    notifications: [],
    bigNews: [],
    floatingTexts: [],
    deathParticles: [],
    nextFloatingTextId: 1,
    nextBuildingId: 100,
    nextEntityId: 100,
    eventLog: [],
    screenShakeImpulse: 0,
    totalBuildingsCompleted: 1,
    humanPopulation: 1,
    maxHumanPopulation: 10,
    workingSettlers: 1,
    idleSettlers: 0,
    villageName: 'Hunt Test',
    villageReputation: 50,
    challenges: [],
    autoSave: false,
    wildlifeCounts: {
      grass: 0, rabbits: 0, deer: 1, wolves: 0, foxes: 0, werewolves: 0, wildkin: 0, trees: 0,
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
    festival: null,
  } as unknown as WorldState;
}

describe('Hunting Spot wildlife cleanup', () => {
  it('keeps pursuing a selected fox beyond the initial search radius', async () => {
    const { huntingSpotTarget } = await import('../src/game/huntingSpot');
    const state = makeState();
    const [hunter, fox] = state.entities;
    const spot = state.buildings[0];
    spot.huntingSpotPrey = 'fox';
    spot.huntingSpotTargetId = fox.id;
    fox.type = EntityType.Fox;
    fox.x = hunter.x + 351;
    const byType = { [EntityType.Fox]: [fox] } as Record<EntityType, Entity[]>;
    expect(huntingSpotTarget(spot, hunter, new Map([[fox.id, fox]]), byType, [])).toBe(fox);
  });

  it('abandons a committed animal inside a completed preserve and selects unprotected prey', async () => {
    const { huntingSpotTarget } = await import('../src/game/huntingSpot');
    const { getCompletedWildlifePreserves } = await import('../src/game/wildlifePopulationPolicy');
    const state = makeState();
    const [hunter, protectedDeer] = state.entities;
    const spot = state.buildings[0];
    spot.huntingSpotTargetId = protectedDeer.id;
    const outside = { ...deer(3), x: 290 };
    const preserve = { ...spot, id: 20, type: BuildingType.WildlifePreserve, x: protectedDeer.x, y: protectedDeer.y, occupants: [] };
    const byType = { [EntityType.Deer]: [protectedDeer, outside] } as Record<EntityType, Entity[]>;
    const index = new Map([[protectedDeer.id, protectedDeer], [outside.id, outside]]);
    expect(huntingSpotTarget(spot, hunter, index, byType, getCompletedWildlifePreserves([preserve]))).toBe(outside);
    preserve.completed = false;
    expect(huntingSpotTarget(spot, hunter, index, byType, getCompletedWildlifePreserves([preserve]))).toBe(protectedDeer);
  });

  it('does not fire at a distant wolf or let it counterattack after contact with other prey', async () => {
    const { gameTick } = await import('../src/game/gameTick');
    const state = makeState();
    const [hunter, wolf] = state.entities;
    const spot = state.buildings[0];
    wolf.type = EntityType.Wolf;
    wolf.x = hunter.x + 150;
    spot.huntingSpotPrey = 'wolf';
    spot.huntingSpotTargetId = 999;
    state.tick = TICKS_PER_DAY + DAY_CLOSE_TICK_OF_DAY - 1;
    spot.huntingSpotInReachTick = state.tick;
    const after = gameTick(state);
    expect(spot.huntingSpotTargetId).toBe(wolf.id);
    expect(after.huntVisuals ?? []).toHaveLength(0);
    expect(hunter.alive && wolf.alive).toBe(true);
  });

  it('uses the shared cleanup transitions when its daily hunt succeeds', async () => {
    vi.resetModules();
    const { gameTick } = await import('../src/game/gameTick');
    const { setSimSeed: setWorkerSimSeed } = await import('../src/game/simRng');
    cleanupSpies.markWildlifeDead.mockClear();
    cleanupSpies.clearHuntersTargetingPrey.mockClear();
    // Choose a real successful hunt, including the actual weekday/attendance
    // gates and the hunter's movement. A favourable RNG roll alone is not a kill.
    let success: { state: WorldState; after: WorldState; huntTick: number } | undefined;
    for (let day = 1; day <= 22 && !success; day++) {
      for (let seed = 1; seed <= 16 && !success; seed++) {
        setWorkerSimSeed(seed);
        const state = makeState();
        // Isolate the assigned hunting spot from famine-driven free hunting.
        const hunter = state.entities.find((entity) => entity.id === 1)!;
        hunter.needs = { nutrition: 100, rest: 100, stamina: 100 };
        state.tick = day * TICKS_PER_DAY + DAY_CLOSE_TICK_OF_DAY - 1;
        const after = gameTick(state);
        if (!after.entities.some((entity) => entity.id === 2)) {
          success = { state, after, huntTick: state.tick };
        }
      }
    }
    expect(success, 'no legitimate hunting-spot kill found in workday candidates').toBeDefined();

    {
      const { state, after, huntTick } = success!;

      // Wildlife is marked dead through the shared transition and then removed
      // from the authoritative entity collection at the end of the tick.
      expect(after.entities.find((entity) => entity.id === 2)).toBeUndefined();
      expect(cleanupSpies.markWildlifeDead).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ id: 2, type: EntityType.Deer }),
        undefined,
        huntTick,
        // The world, so a Wildkin's death can be chronicled from the one transition every wildlife
        // death passes through (wildkinChronicle.logWildkinDeath).
        state,
      );
      // The fourth argument is the tick's `byType` buckets: passing them scopes the
      // reverse-hunt sweep to HUNTER_TYPES instead of every living entity.
      expect(cleanupSpies.clearHuntersTargetingPrey).toHaveBeenCalledWith(
        2,
        expect.any(Map),
        expect.any(Map),
        expect.any(Object),
      );
      expect(after.entities.find((entity) => entity.id === 1)?.huntTargetId).toBeUndefined();
    }
  });
});
