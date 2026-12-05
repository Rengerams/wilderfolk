/**
 * A seeded run must persist the same colony whether the ticks ran in the simulation worker or on the
 * main thread. `vi.resetModules()` gives the worker its own registry, so the two `simRng` are distinct.
 */
import { describe, expect, it, vi } from 'vitest';
import { createBuilding, initGame } from '../src/game/worldGen';
import { gameTick } from '../src/game/gameTick';
import { TICKS_PER_DAY, TICKS_PER_HOUR, WORKDAY_CLOSE_TICK } from '../src/game/dayCycleClock';
import { buildSaveData, loadGameFromParsedOutcome } from '../src/game/saveLoad';
import { createInitialView } from '../src/game/viewState';
import { loadNames } from '../src/game/nameLoader';
import { resetSimRng, snapshotSimRng, type SimRngSnapshot } from '../src/game/simRng';
import { WORKER_PROTO, type WorkerRequest, type WorkerResponse } from '../src/game/simWorker/protocol';
import { BuildingType, EntityType, JobType, type WorldState } from '../src/game/gameTypes';
import { recordPresentWorkTick, recordScheduleWorkTick } from '../src/game/workAttendance';
import { readSkill } from '../src/game/skillRead';
import { createEntity, finalizeSettlerAge } from '../src/game/entityFactory';
import { rebuildEntityByIdMap } from '../src/game/entityIndex';
import { doctorHospitalDuty, reconcileHospitalDutyPlan } from '../src/game/hospitalShifts';
import { transferWorkerBetweenBuildings } from '../src/game/workforce';

const SEED = 4242;
const TICKS = TICKS_PER_DAY * 2; // Two full 24-hour days, including both midnight boundaries

/** The `self` the worker module registers itself on when it is imported. */
interface WorkerSelf {
  onmessage: ((event: { data: WorkerRequest }) => void) | null;
  onerror: unknown;
  onunhandledrejection: unknown;
  postMessage: (message: unknown, transfer?: unknown) => void;
}

function installWorkerSelf(): { self: WorkerSelf; posted: WorkerResponse[] } {
  const posted: WorkerResponse[] = [];
  const self: WorkerSelf = {
    onmessage: null,
    onerror: null,
    onunhandledrejection: null,
    postMessage: (message) => {
      posted.push(message as WorkerResponse);
    },
  };
  (globalThis as { self?: unknown }).self = self;
  return { self, posted };
}

describe('seeded worker versus main-thread parity', () => {
  it.each([
    { boundary: 'two calendar days', ticks: TICKS, closeFixture: false, alreadySettled: false, midnights: 2 },
    { boundary: 'the witnessed workday close', ticks: 1, closeFixture: true, alreadySettled: false, midnights: 0 },
    { boundary: 'the witnessed workday close and midnight', ticks: 2, closeFixture: true, alreadySettled: false, midnights: 1 },
    { boundary: 'a post-production failure and retry', ticks: 2, closeFixture: true, alreadySettled: false, midnights: 1, failureStage: 'production' as const },
    { boundary: 'a post-attendance failure and retry', ticks: 2, closeFixture: true, alreadySettled: false, midnights: 1, failureStage: 'attendance' as const },
    { boundary: 'reloaded close at midnight', ticks: 1, closeFixture: true, alreadySettled: true, midnights: 1 },
    { boundary: 'reloaded close at 00:05', ticks: 2, closeFixture: true, alreadySettled: true, midnights: 1 },
    { boundary: 'a reloaded hospital rota at midnight', ticks: 1, closeFixture: false, alreadySettled: false, midnights: 1 },
    { boundary: 'a reloaded two-ward transfer at 08:00', ticks: 1, closeFixture: false, alreadySettled: false, midnights: 0 },
  ])('persists the same colony across $boundary on the worker and main thread',
    async ({ boundary, ticks, closeFixture, alreadySettled, midnights, failureStage }) => {
    // ---- Main thread: the path `GameLoop.frame` takes with the worker unavailable. ----
    await loadNames().catch(() => {});
    resetSimRng();
    let mainThread = initGame({ skipTerrain: true, seed: SEED });
    const farmer = mainThread.entities.find(entity => entity.type === EntityType.Human && entity.age >= 18)!;
    let settled: { farmOutput: number; skill: number } | undefined;
    if (closeFixture) {
      const farm = createBuilding(BuildingType.Farm, farmer.x, farmer.y, mainThread.nextEntityId++);
      Object.assign(farm, { completed: true, constructionProgress: 1, occupants: [farmer.id], staffingMode: 'manual' });
      mainThread.buildings.push(farm);
      Object.assign(farmer, { job: JobType.Farmer, workerBuildingId: farm.id, skills: { [JobType.Farmer]: 30 } });
      recordScheduleWorkTick(farmer, 108, farm.id, JobType.Farmer);
      recordPresentWorkTick(farmer, 48, farm.id);
      mainThread.tick = TICKS_PER_DAY + WORKDAY_CLOSE_TICK - 1;
      mainThread.productionDeferred = true;
      mainThread.constructionSettlementPending = true;
      mainThread.lastWorkdaySettlementDay = 0;
      if (alreadySettled) {
        gameTick(mainThread);
        expect(mainThread.tick).toBe(TICKS_PER_DAY + WORKDAY_CLOSE_TICK);
        expect(mainThread.lastWorkdaySettlementDay).toBe(1);
        expect(farmer.schedulePresentTicksToday).toBe(0);
        expect(farmer.careerHistory?.[JobType.Farmer]?.days).toBe(1);
        settled = { farmOutput: mainThread.economyLedger?.produced.farms ?? 0, skill: readSkill(farmer, JobType.Farmer) };
        expect(settled.farmOutput).toBeGreaterThan(0);
        expect(settled.skill).toBeGreaterThan(30);
      }
      const saved = buildSaveData(mainThread, createInitialView(mainThread.width, mainThread.height));
      const loaded = loadGameFromParsedOutcome(JSON.parse(JSON.stringify(saved)));
      if (!loaded.ok) throw new Error(loaded.detail);
      mainThread = loaded.world;
      expect(mainThread.lastWorkdaySettlementDay).toBe(alreadySettled ? 1 : 0);
      expect(mainThread.entities.find(entity => entity.id === farmer.id)?.schedulePresentTicksToday).toBe(alreadySettled ? 0 : 48);
    }
    let hospitalBoundary: { wardId: number; expectedNightDoctorId: number; previousEveningDoctorId: number } | undefined;
    let transferBoundary: { previousWardId: number; newWardId: number; transferredDoctorId: number; replacementDoctorId: number } | undefined;
    if (boundary === 'a reloaded hospital rota at midnight' || boundary === 'a reloaded two-ward transfer at 08:00') {
      const transfer = boundary === 'a reloaded two-ward transfer at 08:00';
      // Restrict the fixture to the specified doctors through the load-time assignment sweep.
      mainThread.entities = mainThread.entities.filter(entity => entity.type !== EntityType.Human);
      const ward = createBuilding(BuildingType.Hospital, farmer.x, farmer.y, mainThread.nextEntityId++);
      const doctors = Array.from({ length: transfer ? 5 : 3 }, (_, i) => {
        const doctor = createEntity(EntityType.Human, farmer.x, farmer.y, mainThread.nextEntityId++, 100, false, {
          name: `Handoff doctor ${i + 1}`, ageYears: 30,
        });
        doctor.age = 30;
        finalizeSettlerAge(doctor, mainThread);
        Object.assign(doctor, { job: JobType.Doctor, workerBuildingId: ward.id });
        mainThread.entities.push(doctor);
        return doctor;
      });
      const ids = doctors.slice(0, transfer ? 4 : 3).map(doctor => doctor.id);
      Object.assign(ward, { completed: true, constructionProgress: 1, occupants: ids, staffingMode: 'manual' });
      mainThread.buildings.push(ward);
      rebuildEntityByIdMap(mainThread);
      mainThread.tick = 0;
      reconcileHospitalDutyPlan(mainThread, ward);
      expect(ward.hospitalDutyPlan?.slots).toEqual(ids.slice(0, 3));
      if (transfer) {
        const destination = createBuilding(BuildingType.Hospital, farmer.x + 150, farmer.y, mainThread.nextEntityId++);
        Object.assign(destination, {
          completed: true, constructionProgress: 1, occupants: [doctors[4].id], staffingMode: 'manual',
        });
        doctors[4].workerBuildingId = destination.id;
        // Reconcile the receiving ward first when the first real tick samples 08:00.
        mainThread.buildings.unshift(destination);
        reconcileHospitalDutyPlan(mainThread, destination);
        mainThread.tick = 8 * TICKS_PER_HOUR - 1;
        transferWorkerBetweenBuildings(doctors[1], ward, destination, mainThread.tick);
        transferBoundary = { previousWardId: ward.id, newWardId: destination.id,
          transferredDoctorId: doctors[1].id, replacementDoctorId: doctors[3].id };
      } else {
        mainThread.tick = TICKS_PER_DAY - 1;
        hospitalBoundary = { wardId: ward.id, expectedNightDoctorId: doctors[1].id, previousEveningDoctorId: doctors[2].id };
      }
      const saved = buildSaveData(mainThread, createInitialView(mainThread.width, mainThread.height));
      const loaded = loadGameFromParsedOutcome(JSON.parse(JSON.stringify(saved)));
      if (!loaded.ok) throw new Error(loaded.detail);
      mainThread = loaded.world;
      expect(mainThread.buildings.find(building => building.id === ward.id)?.occupants).toEqual(ward.occupants);
    }

    // Both engines must start from the very same generated world, as a real host upload does.
    const initialWorld = structuredClone(mainThread);
    initialWorld.simRng = snapshotSimRng();
    for (let i = 0; i < ticks; i++) gameTick(mainThread);
    const mainThreadRng = snapshotSimRng();
    const mainThreadPayload = buildSaveData(
      mainThread,
      createInitialView(mainThread.width, mainThread.height),
    ) as Record<string, unknown>;

    // ---- The real worker module, in its own module registry. ----
    const { self, posted } = installWorkerSelf();
    vi.resetModules();
    const workerSimRng = await import('../src/game/simRng');
    const workerNameLoader = await import('../src/game/nameLoader');
    await workerNameLoader.loadNames().catch(() => {});
    const { installWorkerMessageHandlers } = await import('../src/game/simWorker/gameWorker');
    installWorkerMessageHandlers();
    if (!self.onmessage) throw new Error('gameWorker did not register an onmessage handler');
    const send = self.onmessage;

    // What `GameWorkerHost.queueFullWorldUpload` posts: the world plus its RNG positions.
    const seedWorld = structuredClone(initialWorld);
    const seedWorldRng: SimRngSnapshot | undefined = seedWorld.simRng;

    await send({ data: { type: 'init', proto: WORKER_PROTO, world: seedWorld, features: [], headless: true } });
    if (failureStage) {
      const error = `test failure after earned ${failureStage}`;
      const economy = await import('../src/game/dailyBuildingEconomy');
      const attendance = await import('../src/game/dailyWorkAttendance');
      const settleAttendance = attendance.settleDailyVillageWorkAttendance;
      const failure = failureStage === 'production'
        ? vi.spyOn(economy, 'tickBuildingProgress').mockImplementationOnce(state => {
          expect(state.economyLedger?.produced.farms).toBeGreaterThan(0);
          throw new Error(error);
        })
        : vi.spyOn(attendance, 'settleDailyVillageWorkAttendance').mockImplementationOnce((...args) => {
          settleAttendance(...args);
          const workerFarmer = args[0].entities.find(entity => entity.id === farmer.id);
          expect(workerFarmer?.careerHistory?.[JobType.Farmer]?.days).toBe(1);
          expect(workerFarmer?.schedulePresentTicksToday).toBe(0);
          throw new Error(error);
        });
      try {
        await send({ data: { type: 'tick', proto: WORKER_PROTO } });
        expect(posted).toContainEqual(expect.objectContaining({ type: 'error', message: error }));
        await send({ data: { type: 'exportSave', proto: WORKER_PROTO } });
        const rolledBack = posted.find((message): message is Extract<WorkerResponse, { type: 'exportSaveResult' }> =>
          message.type === 'exportSaveResult')!.world;
        expect(rolledBack.tick).toBe(initialWorld.tick);
        expect(rolledBack.resources).toEqual(initialWorld.resources);
        expect(rolledBack.lastWorkdaySettlementDay).toBe(initialWorld.lastWorkdaySettlementDay);
        expect(rolledBack.entities.find(entity => entity.id === farmer.id)?.schedulePresentTicksToday).toBe(48);
        expect(rolledBack.entities.find(entity => entity.id === farmer.id)?.careerHistory?.[JobType.Farmer])
          .toEqual(initialWorld.entities.find(entity => entity.id === farmer.id)?.careerHistory?.[JobType.Farmer]);
        posted.length = 0;
      } finally {
        failure.mockRestore();
      }
    }
    for (let i = 0; i < ticks; i++) await send({ data: { type: 'tick', proto: WORKER_PROTO } });
    await send({ data: { type: 'exportSave', proto: WORKER_PROTO } });

    const exported = posted.filter(
      (message): message is Extract<WorkerResponse, { type: 'exportSaveResult' }> =>
        (message as { type?: unknown }).type === 'exportSaveResult',
    );
    expect(exported, 'the worker must answer exportSave').toHaveLength(1);
    const exportResult = exported[0];
    if (!exportResult) throw new Error('worker exportSaveResult is missing its world');
    const workerWorld: WorldState = exportResult.world;
    const workerRng = workerSimRng.snapshotSimRng();

    // Guard the fixture: the run must have actually moved the colony, or equality proves little.
    expect(seedWorldRng, 'the hand-off must carry RNG positions').toBeDefined();
    expect(mainThread.tick).toBe(initialWorld.tick + ticks);
    expect(Math.floor(mainThread.tick / TICKS_PER_DAY)).toBe(
      Math.floor(initialWorld.tick / TICKS_PER_DAY) + midnights,
    );
    expect(mainThread.entities.length).toBeGreaterThan(2);
    expect(workerWorld.tick).toBe(mainThread.tick);

    // The two realms drew the same streams, from the same hand-off ...
    expect(workerRng).toEqual(mainThreadRng);

    // ... and therefore persist the same colony. `_savedAt` is a wall-clock stamp, not state.
    const workerPayload = buildSaveData(
      workerWorld,
      createInitialView(workerWorld.width, workerWorld.height),
    ) as Record<string, unknown>;
    delete mainThreadPayload._savedAt;
    delete workerPayload._savedAt;
    // Saves cross a JSON boundary in production, so compare the persisted representation rather
    // than in-memory object identity.
    const workerSaved = JSON.parse(JSON.stringify(workerPayload)) as Record<string, unknown>;
    const mainSaved = JSON.parse(JSON.stringify(mainThreadPayload)) as Record<string, unknown>;
    // The predator-scent sidecar is a derived AI cache shipped to the worker on its own transferable
    // buffer; it is not colony state. Compare the colony, like the other rebuilt runtime caches.
    delete workerSaved.scentGrid;
    delete mainSaved.scentGrid;
    // Report the first concrete divergent field instead of allowing Vitest to
    // truncate a 2,500-entity object into "no visual difference".
    function differences(a: unknown, b: unknown, path = '$', found: string[] = []): string[] {
      if (found.length >= 20 || Object.is(a, b)) return found;
      if (typeof a !== typeof b || a === null || b === null ||
          typeof a !== 'object' || typeof b !== 'object') {
        found.push(`${path}: worker=${JSON.stringify(a)} main=${JSON.stringify(b)}`);
        return found;
      }
      const left = a as Record<string, unknown>;
      const right = b as Record<string, unknown>;
      const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
      for (const key of keys) {
        differences(left[key], right[key], `${path}.${key}`, found);
        if (found.length >= 20) break;
      }
      return found;
    }
    const mismatches = differences(workerSaved, mainSaved);
    expect(mismatches, `First ${mismatches.length} divergent saved fields:\\n${mismatches.join('\\n')}`).toEqual([]);

    if (hospitalBoundary) {
      const { wardId, expectedNightDoctorId, previousEveningDoctorId } = hospitalBoundary;
      const restored = loadGameFromParsedOutcome(JSON.parse(JSON.stringify(workerPayload)));
      if (!restored.ok) throw new Error(restored.detail);
      const ward = restored.world.buildings.find(building => building.id === wardId)!;
      const nightDoctor = restored.world.entities.find(entity => entity.id === expectedNightDoctorId)!;
      const previousEveningDoctor = restored.world.entities.find(entity => entity.id === previousEveningDoctorId)!;
      expect(ward.hospitalDutyPlan?.day).toBe(1);
      expect(ward.hospitalDutyPlan?.slots[0]).toBe(nightDoctor.id);
      expect(doctorHospitalDuty(restored.world, ward, nightDoctor).current).toEqual({
        startTick: TICKS_PER_DAY, endTick: TICKS_PER_DAY + 8 * TICKS_PER_HOUR,
      });
      expect(doctorHospitalDuty(restored.world, ward, previousEveningDoctor).current).toBeNull();
      expect(previousEveningDoctor.hospitalDutyCommitment?.previous?.endTick).toBe(TICKS_PER_DAY);
      expect(previousEveningDoctor.hospitalDutyCommitment?.startTick).toBe(TICKS_PER_DAY + 8 * TICKS_PER_HOUR);
    }

    if (transferBoundary) {
      const { previousWardId, newWardId, transferredDoctorId, replacementDoctorId } = transferBoundary;
      const restored = loadGameFromParsedOutcome(JSON.parse(JSON.stringify(workerPayload)));
      if (!restored.ok) throw new Error(restored.detail);
      const former = restored.world.buildings.find(building => building.id === previousWardId)!;
      const current = restored.world.buildings.find(building => building.id === newWardId)!;
      const transferred = restored.world.entities.find(entity => entity.id === transferredDoctorId)!;
      const replacement = restored.world.entities.find(entity => entity.id === replacementDoctorId)!;
      expect(former.hospitalDutyPlan?.slots[1]).toBe(replacement.id);
      expect(current.hospitalDutyPlan?.slots[1]).toBe(transferred.id);
      expect(doctorHospitalDuty(restored.world, former, transferred).current).toBeNull();
      const shift = { startTick: 8 * TICKS_PER_HOUR, endTick: 16 * TICKS_PER_HOUR };
      expect(doctorHospitalDuty(restored.world, current, transferred).current).toEqual(shift);
      expect(doctorHospitalDuty(restored.world, former, replacement).current).toEqual(shift);
    }

    if (closeFixture) {
      const loaded = loadGameFromParsedOutcome(JSON.parse(JSON.stringify(workerPayload)));
      if (!loaded.ok) throw new Error(loaded.detail);
      const restored = loaded.world.entities.find(entity => entity.id === farmer.id)!;
      expect(loaded.world.lastWorkdaySettlementDay).toBe(1);
      expect(restored.schedulePresentTicksToday).toBe(0);
      expect(restored.scheduleLastWorkedHours).toBe(4);
      expect(restored.careerHistory?.[JobType.Farmer]?.days).toBe(1);
      if (settled) {
        expect(readSkill(restored, JobType.Farmer)).toBe(settled.skill);
        const ledger = workerWorld.economyLedger;
        expect(ledger?.produced.farms ?? 0).toBe(ledger?.day === 1 ? settled.farmOutput : 0);
      } else {
        expect(readSkill(restored, JobType.Farmer)).toBeGreaterThan(30);
        if (ticks === 1) expect(workerWorld.economyLedger?.produced.farms).toBeGreaterThan(0);
      }
    }

  });
});
