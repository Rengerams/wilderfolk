/**
 * Tick-layer schedule lock: `gameTick` is the only orchestrator and calls these four modules in order
 * — realtime every tick, systems on their own interval, assignment at 03/09/15/21 and
 * daily entry at 00/06/12/18/23 plus the final-tick day close (12 is empty; 23 closes
 * construction; the close settles attendance) — and no other layer may exist.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorldState } from '../src/game/gameTypes';
import { Season, WeatherType } from '../src/game/gameTypes';
import { DAY_CLOSE_TICK_OF_DAY, TICKS_PER_HOUR } from '../src/game/dayCycleClock';

const callLog = vi.hoisted(() => ({ calls: [] as string[] }));

vi.mock('../src/game/tickLayerRealtime', async () => {
  // Keep the real predator-roster owner; only the layer entry point is traced.
  const actual = await vi.importActual<typeof import('../src/game/tickLayerRealtime')>(
    '../src/game/tickLayerRealtime',
  );
  return {
    ...actual,
    tickLayerRealtime: vi.fn((state: { tick: number }) => {
      callLog.calls.push(`realtime@${state.tick}`);
    }),
  };
});

vi.mock('../src/game/tickLayerSystems', async () => {
  // The interval must come from the owner, not a literal: a mock that hardcodes it lets the real
  // constant change while this test keeps reporting the old cadence.
  const actual = await vi.importActual<typeof import('../src/game/tickLayerSystems')>(
    '../src/game/tickLayerSystems',
  );
  return {
    ...actual,
    tickLayerSystems: vi.fn((state: { tick: number }) => {
      callLog.calls.push(`systems@${state.tick}`);
    }),
  };
});

vi.mock('../src/game/tickLayerAssign', async () => {
  const actual = await vi.importActual<typeof import('../src/game/tickLayerAssign')>(
    '../src/game/tickLayerAssign',
  );
  return {
    ...actual,
    tickLayerAssign: vi.fn((state: { tick: number }) => {
      callLog.calls.push(`assign@${state.tick}`);
    }),
  };
});

vi.mock('../src/game/tickLayerDaily', () => ({
  tickLayerDaily: vi.fn((state: { tick: number }) => {
    callLog.calls.push(`daily@${state.tick}`);
  }),
  tickWinterHeating: vi.fn(() => true),
}));

vi.mock('../src/game/prisonGuardDuty', async () => {
  const actual = await vi.importActual<typeof import('../src/game/prisonGuardDuty')>(
    '../src/game/prisonGuardDuty',
  );
  return {
    ...actual,
    tickPrisonPresence: vi.fn((state: { tick: number }) => {
      if (state.tick % TICKS_PER_HOUR === 0) callLog.calls.push(`prison-presence@${state.tick}`);
    }),
  };
});


import { TICKS_PER_DAY } from '../src/game/dayCycle';
import { LAYER_SYSTEMS_INTERVAL } from '../src/game/tickLayerSystems';
import { LAYER_ASSIGN_INTERVAL } from '../src/game/tickLayerAssign';

function world(startTick: number): WorldState {
  return {
    tick: startTick,
    paused: false,
    width: 800,
    height: 600,
    entities: [],
    buildings: [],
    deathParticles: [],
    floatingTexts: [],
    researchNodes: [],
    resources: { wood: 0, stone: 0, food: 0, gold: 0, iron: 0 },
    weather: WeatherType.Clear,
    season: Season.Spring,
    year: 0,
    dayInYear: 0,
    yearlyStats: [],
    lifetimeStats: {},
    eventsThisYear: [],
    ecosystemHealth: 100,
    humanPopulation: 0,
    wildlifeCounts: {
      grass: 0, rabbits: 0, deer: 0, wolves: 0, foxes: 0, werewolves: 0, wildkin: 0, trees: 0,
    },
    workingSettlers: 0,
    idleSettlers: 0,
    nextEntityId: 1,
    nextBuildingId: 1,
    nextFloatingTextId: 1,
    villageName: 'Orderville',
    villageReputation: 0,
    storageMax: { wood: 0, stone: 0, food: 0, gold: 0, iron: 0 },
    foodSpoilageRate: 0,
    biodiversityIndex: 100,
    pollutionLevel: 0,
    challenges: [],
    autoSave: false,
    notifications: [],
    bigNews: [],
    screenShakeImpulse: 0,
    disasters: [],
    tradeRoutes: [],
    totalBuildingsCompleted: 0,
    worldMap: null,
    rivalSettlements: [],
    pendingDiplomacyEvents: [],
    pendingRaidEvents: [],
    pendingOutgoingRaidEvents: [],
    ecoHealthYearsAbove80: 0,
    villageLeaderId: null,
    leaderSinceYear: 0,
    lastElectionYear: 0,
    pendingElectionYear: null,
    electionBuildupNotifiedYear: null,
    electionCeremony: null,
    eventLog: [],
  } as unknown as WorldState;
}

async function runTicks(fromTick: number, count: number): Promise<void> {
  vi.resetModules();
  const { gameTick } = await import('../src/game/gameTick');
  let state = world(fromTick);
  for (let i = 0; i < count; i++) {
    state = gameTick(state);
  }
}

beforeEach(() => {
  callLog.calls.length = 0;
});

describe('gameTick layer orchestration (fixed schedule)', () => {
  it('protects the production cadence: TICKS_PER_DAY is 288', () => {
    expect(TICKS_PER_DAY).toBe(288);
  });

  it('pins the layer intervals the schedule law declares', () => {
    // The counts below are written as the law's literals, so these two must agree with it.
    expect(LAYER_SYSTEMS_INTERVAL).toBe(4);
    expect(LAYER_ASSIGN_INTERVAL).toBe(72);
  });

  it('calls the four layers in fixed order on a full-stack tick (288)', async () => {
    await runTicks(0, TICKS_PER_DAY);
    const tail = callLog.calls.slice(-4);
    expect(tail).toEqual(['realtime@288', 'systems@288', 'prison-presence@288', 'daily@288']);
  });

  it('runs each layer only on its declared interval over three days', async () => {
    const ticks = 3 * TICKS_PER_DAY;
    await runTicks(0, ticks);
    const count = (name: string) => callLog.calls.filter((c) => c.startsWith(`${name}@`)).length;

    expect(count('realtime')).toBe(ticks);
    expect(count('systems')).toBe(ticks / LAYER_SYSTEMS_INTERVAL);
    expect(count('assign')).toBe(ticks / LAYER_ASSIGN_INTERVAL);
    expect(count('prison-presence')).toBe(ticks / TICKS_PER_HOUR);
    expect(count('daily')).toBe(6 * (ticks / TICKS_PER_DAY));
  });

  it('fires no daily tick before the first day boundary', async () => {
    await runTicks(0, TICKS_PER_DAY / 4 - 1);
    expect(callLog.calls.some((c) => c.startsWith('daily@'))).toBe(false);
  });

  it('runs assignment at 03:00, 09:00, 15:00 and 21:00, never midnight', async () => {
    await runTicks(0, TICKS_PER_DAY);
    const assignments = callLog.calls.filter((c) => c.startsWith('assign@'));
    expect(assignments).toEqual(['assign@36', 'assign@108', 'assign@180', 'assign@252']);
  });

  it('invokes the sole daily layer at 00:00, 06:00, 12:00, 18:00, 23:00 and the day close', async () => {
    await runTicks(0, 3 * TICKS_PER_DAY);
    const dailies = callLog.calls.filter((c) => c.startsWith('daily@'));
    const dayPhases = [6, 12, 18, 23].map((hour) => hour * TICKS_PER_HOUR);
    expect(dailies).toEqual(Array.from({ length: 3 }, (_, day) =>
      [...dayPhases, DAY_CLOSE_TICK_OF_DAY, TICKS_PER_DAY]
        .map((offset) => `daily@${day * TICKS_PER_DAY + offset}`),
    ).flat());
  });

  it('produces an identical trace on repeated runs (deterministic schedule)', async () => {
    await runTicks(0, 3 * TICKS_PER_DAY);
    const first = [...callLog.calls];
    callLog.calls.length = 0;
    await runTicks(0, 3 * TICKS_PER_DAY);
    expect(callLog.calls).toEqual(first);
  });
});
