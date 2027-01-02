/**
 * The worker is a separate realm whose `simRng` starts at seed 1, so `resetWorkerSession` must
 * adopt the incoming world's seed on `init`, `importSave` and `syncWorld`.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { WORKER_PROTO, type WorkerRequest, type WorkerResponse } from '../src/game/simWorker/protocol';
import { initGame } from '../src/game/gameEngine';
import { buildSaveData, loadGameFromFileTextOutcome } from '../src/game/saveLoad';
import { createInitialView } from '../src/game/viewState';
import { TICKS_PER_DAY, WORKDAY_CLOSE_TICK } from '../src/game/dayCycleClock';
import { createBuilding } from '../src/game/worldGen';
import { createSeededRng, getSimRng, getSimSeed, resetSimRng } from '../src/game/simRng';
import { BuildingType, EntityType, MapSize, type WorldState } from '../src/game/gameTypes';
import { applySimTickDelta, isSimTickDelta } from '../src/game/simBuffers/simDelta';
import { playerHumanCount } from '../src/game/playerHuman';

interface SelfShim {
  onmessage: ((event: { data: WorkerRequest }) => void) | null;
  onerror: unknown;
  onunhandledrejection: unknown;
  postMessage: (message: unknown, transfer?: unknown) => void;
}

/** The worker module reads `self` at import time, so the shim has to exist first. */
let loaded: { shim: SelfShim; posted: unknown[] } | null = null;

async function workerWithSelfShim(): Promise<{ shim: SelfShim; posted: unknown[] }> {
  if (loaded) return loaded;
  const posted: unknown[] = [];
  const shim: SelfShim = {
    onmessage: null,
    onerror: null,
    onunhandledrejection: null,
    postMessage: (message) => {
      posted.push(message);
    },
  };
  (globalThis as { self?: unknown }).self = shim;
  // Imported once: the module registers its handler on the shim above, and a second import
  // would return the cached module without touching a new shim.
  const { installWorkerMessageHandlers } = await import('../src/game/simWorker/gameWorker');
  installWorkerMessageHandlers();
  if (!shim.onmessage) throw new Error('gameWorker did not register an onmessage handler');
  loaded = { shim, posted };
  return loaded;
}

describe('sim worker realm adopts the world seed', () => {
  afterEach(() => {
    resetSimRng();
  });

  it('seeds simRng from the incoming world on init', async () => {
    const { shim, posted } = await workerWithSelfShim();
    const world = initGame({ size: MapSize.Medium, seed: 24680 });

    // A fresh realm: nothing has seeded this module state yet.
    resetSimRng();
    expect(getSimSeed()).toBe(1);

    await shim.onmessage!({
      data: { type: 'init', proto: WORKER_PROTO, world, features: [], headless: true },
    });

    expect(posted[0]).toMatchObject({ type: 'ready', proto: WORKER_PROTO });
    expect(getSimSeed()).toBe(24680);
    // …and the realm really draws the creating realm's stream, not the seed-1 one.
    expect(getSimRng('entityFactory')()).toBe(createSeededRng(24680, 'entityFactory')());
  });

  it('re-seeds on importSave, so a swapped world cannot keep the old streams', async () => {
    const { shim, posted } = await workerWithSelfShim();

    const first = initGame({ size: MapSize.Medium, seed: 111 });
    await shim.onmessage!({
      data: { type: 'init', proto: WORKER_PROTO, world: first, features: [], headless: true },
    });
    expect(getSimSeed()).toBe(111);
    getSimRng('entityFactory')(); // consume a draw, as a running tick would

    const second = initGame({ size: MapSize.Medium, seed: 222 });
    await shim.onmessage!({
      data: { type: 'importSave', proto: WORKER_PROTO, world: second, uploadId: 42 },
    });

    expect(posted.at(-1)).toMatchObject({ type: 'worldUploaded', proto: WORKER_PROTO, uploadId: 42 });
    expect(getSimSeed()).toBe(222);
    expect(getSimRng('entityFactory')()).toBe(createSeededRng(222, 'entityFactory')());
  });
});
describe('lightweight worker commands', () => {
  it('updates the schedule without resending unchanged buildings or genealogy', async () => {
    const { shim, posted } = await workerWithSelfShim();
    const replica = initGame({ seed: 54, skipTerrain: true });
    const buildings = structuredClone(replica.buildings);
    await shim.onmessage!({ data: { type: 'init', proto: WORKER_PROTO, world: structuredClone(replica), features: [] } });
    await shim.onmessage!({ data: {
      type: 'command', proto: WORKER_PROTO, commandId: 1,
      cmd: { proto: 1, op: 'setWorkSchedule', startHour: 6, endHour: 15 },
    } });
    const reply = posted.at(-1) as WorkerResponse;
    if (reply.type !== 'commandResult' || !isSimTickDelta(reply.delta)) throw Error('missing schedule delta');
    expect(reply.ok).toBe(true);
    expect(reply.commandId).toBe(1);
    expect(reply.delta.buildings).toBeUndefined();
    expect(reply.delta.changedBuildings).toHaveLength(0);
    expect(reply.delta).not.toHaveProperty('genealogyRegistry');
    applySimTickDelta(replica, structuredClone(reply.delta), { cloneMode: 'transfer' });
    expect(replica.workSchedule).toEqual({ startHour: 6, endHour: 15 });
    expect(replica.buildings).toEqual(buildings);
  });
});

describe('owned recruitment replica baseline', () => {
  it('sends only changed buildings and new relationship data even before the first tick of a loaded colony', async () => {
    const { shim, posted } = await workerWithSelfShim();
    const replica = initGame({ seed: 54, skipTerrain: true });
    replica.maxHumanPopulation = 20;
    replica.resources.food = 500;
    replica.resources.gold = 500;
    const settlers = replica.entities.filter(e => e.alive && e.type === EntityType.Human);
    expect(settlers.length).toBeGreaterThanOrEqual(2);
    settlers[0].friendships = { [settlers[1].id]: 42 };
    const start = playerHumanCount(replica.entities);
    const previousBuildings = replica.buildings.length;
    const oldGenealogy = structuredClone(replica.genealogyRegistry);
    await shim.onmessage!({ data: { type: 'init', proto: WORKER_PROTO, world: structuredClone(replica), features: [] } });
    await shim.onmessage!({ data: { type: 'command', proto: WORKER_PROTO, cmd: { proto: 1, op: 'recruitSettler' }, commandId: 1 } });
    const reply = posted.at(-1) as WorkerResponse;
    if (reply.type !== 'commandResult' || !isSimTickDelta(reply.delta)) throw Error('recruitment did not acknowledge a valid delta');
    expect(reply.ok).toBe(true);
    expect(reply.commandId).toBe(1);
    expect(reply.delta.buildings).toBeUndefined();
    expect(reply.delta.changedBuildings).toBeDefined();
    expect(reply.delta.buildingGeometryChanged).toBe(false);
    expect(reply.delta).not.toHaveProperty('genealogyRegistry');
    expect(reply.delta.aliveEntities.find(e => e.id === settlers[0].id)).not.toHaveProperty('friendships');
    applySimTickDelta(replica, structuredClone(reply.delta), { cloneMode: 'transfer' });
    expect(playerHumanCount(replica.entities)).toBe(start + 1);
    expect(replica.resources.food).toBe(470);
    expect(replica.resources.gold).toBe(480);
    expect(replica.buildings).toHaveLength(previousBuildings);
    expect(replica.entities.find(e => e.id === settlers[0].id)?.friendships).toEqual({ [settlers[1].id]: 42 });
    expect(replica.genealogyRegistry).toEqual(oldGenealogy);
    if (reply.renderBuffer && reply.bufferIndex !== undefined && reply.bufferLease !== undefined) {
      await shim.onmessage!({ data: { type: 'returnBuffer', proto: WORKER_PROTO, bufferIndex: reply.bufferIndex, bufferLease: reply.bufferLease, buffer: reply.renderBuffer } });
    }
    await shim.onmessage!({ data: { type: 'tick', proto: WORKER_PROTO } });
    const next = posted.at(-1) as WorkerResponse;
    if (next.type !== 'tickResult' || !isSimTickDelta(next.delta)) throw Error('tick after recruitment did not acknowledge');
    expect(next.delta.buildings).toBeUndefined();
    applySimTickDelta(replica, structuredClone(next.delta), { cloneMode: 'transfer' });
    expect(playerHumanCount(replica.entities)).toBe(start + 1);
  });
});

describe('worker copy boundaries', () => {
  it('refuses raw saves and invalid attendance or hospital data on all upload paths', async () => {
    const { shim, posted } = await workerWithSelfShim();
    const world = initGame({ seed: 51, skipTerrain: true });
    const startingTick = world.tick;
    const send = async (data: WorkerRequest) => shim.onmessage!({ data });
    await send({ type: 'init', proto: WORKER_PROTO, world, features: [], headless: true });
    const snapshot = buildSaveData(world, createInitialView(world.width, world.height));
    await send({ type: 'importSave', proto: WORKER_PROTO, world: snapshot as unknown as WorldState, uploadId: 1 });
    expect(posted.at(-1)).toMatchObject({ type: 'error', message: expect.stringContaining('save-load boundary') });

    const malformed = structuredClone(world);
    const worker = malformed.entities.find(entity => entity.type === 'human')!;
    worker.scheduleWorkSegmentsToday = [{ siteId: 1, job: null, scheduledTicks: 1, witnessedTicks: TICKS_PER_DAY + 1, fixedPostTicks: 0 }];
    await send({ type: 'syncWorld', proto: WORKER_PROTO, world: malformed, uploadId: 2 });
    expect(posted.at(-1)).toMatchObject({ type: 'error', message: expect.stringContaining('attendance ledger') });

    const badHospital = structuredClone(world);
    const hospital = createBuilding(BuildingType.Hospital, 100, 100, badHospital.nextEntityId++);
    Object.assign(hospital, { completed: true, hospitalDutyPlan: { day: 0, slots: [1, 1, null] } });
    badHospital.buildings.push(hospital);
    await send({ type: 'init', proto: WORKER_PROTO, world: badHospital, features: [], headless: true });
    expect(posted.at(-1)).toMatchObject({ type: 'error', message: expect.stringContaining('hospital duty') });

    const premature = structuredClone(world);
    premature.lastWorkdaySettlementDay = 0;
    await send({ type: 'syncWorld', proto: WORKER_PROTO, world: premature, uploadId: 3 });
    expect(posted.at(-1)).toMatchObject({ type: 'error', message: expect.stringContaining('settlement day') });

    const pending = structuredClone(world);
    pending.tick = WORKDAY_CLOSE_TICK;
    pending.constructionSettlementPending = true;
    await send({ type: 'syncWorld', proto: WORKER_PROTO, world: pending, uploadId: 4 });
    expect(posted.at(-1)).toMatchObject({ type: 'error', message: expect.stringContaining('unfinished workday') });

    await send({ type: 'tick', proto: WORKER_PROTO });
    expect(world.tick).toBe(startingTick + 1); // The rejected replacements never displaced the live session.
    const decoded = loadGameFromFileTextOutcome(JSON.stringify(snapshot));
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) throw new Error('test save must pass canonical load');
    await send({ type: 'importSave', proto: WORKER_PROTO, world: decoded.world, uploadId: 5 });
    expect(posted.at(-1)).toMatchObject({ type: 'worldUploaded', uploadId: 5 });
  });

  it('does not commit delta baselines when posting fails and resets them on upload', async () => {
    const { shim } = await workerWithSelfShim();
    const world = initGame({ size: MapSize.Medium, seed: 71 });
    const initialTick = world.tick;
    const received: WorkerResponse[] = [];
    const originalPost = shim.postMessage;
    let failTick = true;
    shim.postMessage = (message) => {
      const response = message as WorkerResponse;
      if (response.type === 'tickResult' && failTick) throw new Error('serialization failed');
      received.push(structuredClone(response));
    };
    try {
      await shim.onmessage!({ data: { type: 'init', proto: WORKER_PROTO, world, features: [] } });
      await shim.onmessage!({ data: { type: 'tick', proto: WORKER_PROTO } });
      expect(received.at(-1)).toMatchObject({ type: 'error', source: 'tick' });
      expect(world.tick).toBe(initialTick);
      failTick = false;
      await shim.onmessage!({ data: { type: 'tick', proto: WORKER_PROTO } });
      const result = received.at(-1);
      expect(result?.type).toBe('tickResult');
      if (result?.type !== 'tickResult') throw new Error('missing tick result');
      expect(result.delta).toHaveProperty('populationHistory');
      expect(result.delta).toHaveProperty('genealogyRegistry');
      if (result.renderBuffer && result.bufferIndex !== undefined && result.bufferLease !== undefined) {
        await shim.onmessage!({ data: {
          type: 'returnBuffer', proto: WORKER_PROTO,
          bufferIndex: result.bufferIndex, bufferLease: result.bufferLease, buffer: result.renderBuffer,
        } });
      }
      const replacement = initGame({ size: MapSize.Medium, seed: 72 });
      await shim.onmessage!({ data: { type: 'syncWorld', proto: WORKER_PROTO, world: replacement, uploadId: 5 } });
      await shim.onmessage!({ data: { type: 'tick', proto: WORKER_PROTO } });
      const synced = received.at(-1);
      if (synced?.type !== 'tickResult') throw new Error('missing synced tick result');
      expect(synced.delta).toHaveProperty('populationHistory');
    } finally {
      shim.postMessage = originalPost;
    }
  });
});
