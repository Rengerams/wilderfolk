/// <reference lib="webworker" />
import { canonicalDialogueBank, installDialogueBankPayload } from '../dialogueTrees';
import { gameTick } from '../gameTick';
import { GAME_VERSION } from '../version';
import {
  hydrateWorldRuntimeCaches,
  invalidateWorldRuntimeCaches,
} from '../worldRuntimeCaches';
import { adoptSimSeedFromWorld, restoreSimRng, stampWorldSimRng } from '../simRng';
import { snapshotHistoryRevisions, type HistoryRevisions } from '../historyRevisions';
import { areNamesLoaded, loadNames } from '../nameLoader';
import { repairJuvenileAssignmentsOnLoad } from '../dayCycle';
import { getAbsoluteCalendarDay, getTickOfDay, normalizeWorkdaySettlementDay, WORKDAY_CLOSE_TICK } from '../dayCycleClock';
import { isWorkAttendanceSnapshotValid } from '../workAttendance';
import { hasValidHospitalDutySnapshot } from '../hospitalShifts';
import { hasValidPrisonDutySnapshot } from '../prisonGuardDuty';
import { resetDialogueSessions } from '../humanChat';

installDialogueBankPayload(canonicalDialogueBank);

/* Core runtime types */
import type { Entity, WorldState } from '../gameTypes';

/* Rendering & simulation helpers */
import { packRenderSoA } from '../simBuffers/packRenderSoA';
import { RenderBufferPool, type AcquiredRenderBuffer } from '../simBuffers/renderBufferPool';
import {
  extractSimTickDelta,
  snapshotReplicaBuildings,
  profileFieldCoverage,
  relationshipFieldCoverage,
  splitStaticProps,
  stripCoveredEntityFields,
  type BuildingFingerprint,
  type SimTickDelta,
} from '../simBuffers/simDelta';
import { PROFILE_REVISION, RELATIONSHIP_REVISION, revisionOf } from '../entityRevision';
import { getPerformanceSnapshot, maybeWorkerPerformanceSnapshot, profileEnd, profileStart, setPerformanceProfilingEnabled, type PerformanceSnapshot } from '../performanceProfiler';
import { getPathfinderReport, resetPathfinderSession, setPathfindingMetricsEnabled } from '../pathfindingMetrics';
import { ensureScentGrid, isScentGridRuntime, ScentGrid, USE_SCENT_GRID } from '../scentGrid';

/* Worker-side command logic */
import {
  applyWorkerCommand,
  isWorkerCommand,
  isLightweightWorkerCommand,
  safeExtractCommandDelta,
} from './commands';

/* Simulation preparation helpers */
import { applySimPrep, extractSimPrep } from './simPrep';
import { applyWorkerUiPatch } from './uiPatch';

/* Protocol contract */
import {
  assertWorkerFeatures,
  isWorkerProto,
  WORKER_PROTO,
  workerProtoMismatch,
  type WorkerFeature,
  type WorkerRequest,
  type WorkerResponse,
} from './protocol';

/* -------------------------------------------------------------------------- */
/*  Worker state                                                              */
/* -------------------------------------------------------------------------- */
let world: WorldState | null = null;
let bufferPool: RenderBufferPool | null = null;
/** Highest host command id applied in this worker session; a fault reports it so replays skip it. */
let lastAppliedCommandId = 0;
let headlessMode = false;
let lastFocus: import('../simFocus').SimulationFocus | undefined;
/** Relationship revisions the display world already received; reset with the session. */
let relationshipRevisionsSent = new Map<number, number>();
/** Static decor the display already holds; only roster changes ship after the first delta. */
let staticPropsSent = new Set<number>();
/** Profile-field revisions the display already holds; refreshed on change or every few minutes. */
let profileFieldsSent = new Map<number, { revision: number; tick: number }>();

/** Buildings snapshot for diff-mode deltas (only changed buildings are shipped). */
let prevBuildingsSnapshot: Map<number, BuildingFingerprint> | null = null;
/** Geometry signature of the last acknowledged building delta; drives host cache retention. */
let prevBuildingGeometry: Map<number, string> | null = null;
/** History revisions at the last acknowledged tick; unchanged families are not re-shipped. */
let prevHistoryRevisions: HistoryRevisions | null = null;
let previousEventHeadId: WorldState['eventLog'][number]['id'] | undefined;
/** The received full upload is already held by the host, before worker-side repair. */
let uploadedReplicaBaseline: {
  buildings: Map<number, BuildingFingerprint>;
  geometry: Map<number, string>;
  history: HistoryRevisions;
  eventHead: WorldState['eventLog'][number]['id'] | undefined;
  relationships: Map<number, number>;
} | null = null;


/** Profiler snapshots carry the A* shape behind the pathfinding stages; no A* ran here otherwise. */
function withPathfinderReport(snapshot: PerformanceSnapshot | undefined): PerformanceSnapshot | undefined {
  if (snapshot) snapshot.pathfinder = getPathfinderReport();
  return snapshot;
}

/* -------------------------------------------------------------------------- */
/*  Utility – error reporting                                                */
/* -------------------------------------------------------------------------- */
function postError(
  message: string,
  source: 'tick' | 'command' | 'export' | 'general' = 'general',
): void {
  const response: WorkerResponse = {
    type: 'error',
    proto: WORKER_PROTO,
    message,
    source,
    lastAppliedCommandId,
  };
  self.postMessage(response);
}

/** Settled once per worker realm — see `ensureNamePoolSettled`. */
let namePoolSettled: Promise<void> | null = null;
let namePoolGateResolved = false;

export function ensureNamePoolSettled(): Promise<void> {
  // Share the in-flight load with all incoming messages. A completed gate may
  // be stale after a test realm resets the name pool; only then reload.
  if (!namePoolSettled || (namePoolGateResolved && !areNamesLoaded())) {
    namePoolGateResolved = false;
    namePoolSettled = loadNames().then(() => {
      namePoolGateResolved = true;
    });
  }
  return namePoolSettled;
}

/* -------------------------------------------------------------------------- */
/*  Buffer lifecycle helpers                                                */
/* -------------------------------------------------------------------------- */
function releaseAcquiredBuffer(acquired: AcquiredRenderBuffer): void {
  bufferPool?.release(acquired.index, acquired.lease, acquired.buffer);
}

/* -------------------------------------------------------------------------- */
/*  Pack & dispatch tick result                                             */
/* -------------------------------------------------------------------------- */
/** Share replica baselines across ticks, owned recruitment and lightweight commands. */
function prepareReplicaDelta(nextWorld: WorldState, aliveNow?: Entity[]) {
  const nextBuildings = new Map<number, BuildingFingerprint>();
  const nextBuildingGeometry = new Map<number, string>();
  const delta = extractSimTickDelta(nextWorld, aliveNow, {
    cloneMode: 'transfer',
    prevBuildings: prevBuildingsSnapshot,
    nextBuildings,
    prevBuildingGeometry,
    nextBuildingGeometry,
    prevHistoryRevisions,
    previousEventHeadId,
  });
  attachStaticProps(delta);
  attachReplicaFieldCoverage(delta);
  return { delta, nextBuildings, nextBuildingGeometry };
}

function commitReplicaDelta(nextWorld: WorldState, prepared: ReturnType<typeof prepareReplicaDelta>): void {
  prevBuildingsSnapshot = prepared.nextBuildings;
  prevBuildingGeometry = prepared.nextBuildingGeometry;
  prevHistoryRevisions = snapshotHistoryRevisions(nextWorld);
  previousEventHeadId = nextWorld.eventLog[0]?.id;
  uploadedReplicaBaseline = null;
}

function packAndPostTickResult(
  aliveNow: Entity[],
  acquired: AcquiredRenderBuffer,
): void {
  if (!world) {
    releaseAcquiredBuffer(acquired);
    return;
  }
  try {
    const packStart = profileStart();
    const pack = packRenderSoA(world, acquired.buffer, undefined, lastFocus, aliveNow);
    profileEnd('worker.packRenderSoA', packStart);
    const deltaStart = profileStart();
    const prepared = prepareReplicaDelta(world, aliveNow);
    const { delta } = prepared;
    profileEnd('worker.extractDelta', deltaStart);
    world.screenShakeImpulse = 0; // one-shot impulse – clear each tick

    const transferables: ArrayBuffer[] = [pack.buffer];
    let scentBuffer: ArrayBuffer | undefined;
    if (USE_SCENT_GRID && world.scentGrid) {
      const grid = ensureScentGrid(world);
      scentBuffer = grid.packSidecar(world.tick);
      transferables.push(scentBuffer);
    }

    const response: WorkerResponse = {
      type: 'tickResult',
      proto: WORKER_PROTO,
      performanceSnapshot: withPathfinderReport(maybeWorkerPerformanceSnapshot()),
      renderBuffer: pack.buffer,
      bufferIndex: acquired.index,
      bufferLease: acquired.lease,
      schemaVersion: pack.schemaVersion,
      delta,
      scentBuffer,
      lastAppliedCommandId,
    };
    self.postMessage(response, transferables);
    commitReplicaDelta(world, prepared);
  } catch (err) {
    releaseAcquiredBuffer(acquired);
    throw err;
  }
}

/* -------------------------------------------------------------------------- */
/*  Session reset                                                             */
/* -------------------------------------------------------------------------- */
/** The port accepts generated, hydrated or running worlds, never disk saves or broken receipts. */
function assertRuntimeWorldUpload(nextWorld: WorldState): void {
  if (!nextWorld || !Array.isArray(nextWorld.entities) || !Array.isArray(nextWorld.buildings)
    || Object.hasOwn(nextWorld, '_saveFormatVersion') || Object.hasOwn(nextWorld, '_version')) {
    throw new Error('Worker upload needs a runtime world; disk saves must use the save-load boundary');
  }
  if (!Number.isSafeInteger(nextWorld.tick) || nextWorld.tick < 0) throw new Error('Invalid worker world tick');
  const marker = nextWorld.lastWorkdaySettlementDay;
  if (marker !== undefined && normalizeWorkdaySettlementDay(marker, nextWorld.tick) === undefined) {
    throw new Error('Invalid worker world settlement day; use the save-load boundary');
  }
  const pending = [nextWorld.productionDeferred, nextWorld.constructionSettlementPending, nextWorld.ecologySettlementPending];
  if (pending.some(value => value !== undefined && typeof value !== 'boolean')) {
    throw new Error('Invalid worker world settlement flags; use the save-load boundary');
  }
  if (nextWorld.entities.some(entity => !isWorkAttendanceSnapshotValid(entity))) {
    throw new Error('Invalid worker world attendance ledger; use the save-load boundary');
  }
  if (getTickOfDay(nextWorld.tick) === WORKDAY_CLOSE_TICK && marker !== getAbsoluteCalendarDay(nextWorld.tick)
    && (pending.includes(true) || nextWorld.entities.some(entity => entity.scheduleWorkSegmentsToday?.some(row => row.witnessedTicks > 0)))) {
    throw new Error('Worker world has an unfinished workday at the final tick; use the save-load boundary');
  }
  if (!hasValidHospitalDutySnapshot(nextWorld)) {
    throw new Error('Invalid worker world hospital duty receipts; use the save-load boundary');
  }
  if (!hasValidPrisonDutySnapshot(nextWorld)) {
    throw new Error('Invalid worker world prison duty receipts; use the save-load boundary');
  }
}

function resetWorkerSession(nextWorld: WorldState): void {
  assertRuntimeWorldUpload(nextWorld);
  const incomingBuildings = snapshotReplicaBuildings(nextWorld.buildings);
  uploadedReplicaBaseline = {
    buildings: incomingBuildings.fingerprints,
    geometry: incomingBuildings.geometry,
    history: snapshotHistoryRevisions(nextWorld),
    eventHead: nextWorld.eventLog[0]?.id,
    relationships: new Map(nextWorld.entities.filter(entity => entity.alive)
      .map(entity => [entity.id, revisionOf(entity, RELATIONSHIP_REVISION)])),
  };
  repairJuvenileAssignmentsOnLoad(nextWorld);
  // Scripted dialogue sessions hold direct entity references; a reused id must not reclaim a scene.
  resetDialogueSessions();
  hydrateWorldRuntimeCaches(nextWorld);
  adoptSimSeedFromWorld(nextWorld);
  restoreSimRng(nextWorld.simRng);
  world = nextWorld;
  lastAppliedCommandId = 0;
  lastFocus = undefined;
  prevBuildingsSnapshot = null;
  prevBuildingGeometry = null;
  prevHistoryRevisions = null;
  previousEventHeadId = undefined;
  relationshipRevisionsSent = new Map();
  staticPropsSent = new Set();
  profileFieldsSent = new Map();
}

/** Split trees/grass out of the per-tick roster; the replica keeps the props it already has. */
function attachStaticProps(delta: SimTickDelta): void {
  splitStaticProps(delta, staticPropsSent);
}

/**
 * Rare entity fields (profile maps, relationship maps) cross the port only when their revision
 * changed. Both families are dropped in one pass: a second pass would copy an already-sparse roster.
 */
function attachReplicaFieldCoverage(delta: SimTickDelta): void {
  if (!world) return;
  const profileRevisions = new Map<number, number>();
  const relationshipRevisions = new Map<number, number>();
  for (const entity of world.entities) {
    profileRevisions.set(entity.id, revisionOf(entity, PROFILE_REVISION));
    relationshipRevisions.set(entity.id, revisionOf(entity, RELATIONSHIP_REVISION));
  }
  stripCoveredEntityFields(delta, [
    profileFieldCoverage(profileRevisions, profileFieldsSent, world.tick),
    relationshipFieldCoverage(relationshipRevisions, relationshipRevisionsSent),
  ]);
}

/* -------------------------------------------------------------------------- */
/*  Worker message handlers                                                  */
/* -------------------------------------------------------------------------- */
async function dispatchWorkerMessage(event: MessageEvent<WorkerRequest>): Promise<void> {
  const msg = event.data;
  if (!isWorkerProto(msg.proto)) {
    postError(workerProtoMismatch((msg as { proto?: unknown }).proto));
    return;
  }

  try {
    await ensureNamePoolSettled();
    switch (msg.type) {
      case 'init': {
        const nextHeadlessMode = msg.headless ?? false;
        const offered: WorkerFeature[] = nextHeadlessMode
          ? []
          : USE_SCENT_GRID
            ? ['renderSoA_v1', 'scentSidecar_v1']
            : ['renderSoA_v1'];
        try {
          assertWorkerFeatures(msg.features ?? [], offered);
        } catch (err) {
          postError(err instanceof Error ? err.message : String(err));
          break;
        }
        resetWorkerSession(msg.world);
        headlessMode = nextHeadlessMode;
        bufferPool = headlessMode ? null : new RenderBufferPool();

        const ready: WorkerResponse = {
          type: 'ready',
          proto: WORKER_PROTO,
          simVersion: GAME_VERSION,
          buffers: offered,
        };
        self.postMessage(ready);
        break;
      }

      case 'importSave':
      case 'syncWorld': {
        resetWorkerSession(msg.world);
        self.postMessage({ type: 'worldUploaded', proto: WORKER_PROTO, uploadId: msg.uploadId } satisfies WorkerResponse);
        break;
      }

      case 'exportSave': {
        if (!world) {
          postError('Worker not initialized', 'export');
          break;
        }

        // Only copy the shell: never strip caches or stamp RNG on the live simulation world, so a
        // save — including a failed serialization — cannot change runtime state.
        const exportWorld = { ...world };
        // Scent is simulation state and is saved, so the export cannot drop it with the runtime caches.
        const scent = isScentGridRuntime(world.scentGrid)
          ? ScentGrid.fromRuntime(world.scentGrid)
          : undefined;
        invalidateWorldRuntimeCaches(exportWorld);
        exportWorld.scentGrid = scent;
        stampWorldSimRng(exportWorld);
        const response: WorkerResponse = {
          type: 'exportSaveResult',
          proto: WORKER_PROTO,
          world: exportWorld,
        };
        self.postMessage(response);
        break;
      }

      case 'command': {
        if (!world) {
          postError('Worker not initialized', 'command');
          break;
        }
        if (!isWorkerCommand(msg.cmd)) {
          uploadedReplicaBaseline = null;
          const delta = safeExtractCommandDelta(world);
          attachStaticProps(delta);
          attachReplicaFieldCoverage(delta);
          const response: WorkerResponse = {
            type: 'commandResult',
            proto: WORKER_PROTO,
            ok: false,
            delta,
            reason: 'Invalid worker command',
          };
          self.postMessage(response);
          break;
        }

        const before: WorldState = world;
        const lightweight = isLightweightWorkerCommand(msg.cmd);
        const prepBackup = lightweight ? null : extractSimPrep(world);
        let delta: SimTickDelta;
        let prepared: ReturnType<typeof prepareReplicaDelta> | undefined;
        try {
          world = applyWorkerCommand(world, msg.cmd, 'owned');
          // Lightweight edits only replace the world shell. Recruitment edits the owned world in place.
          if (!headlessMode && (lightweight || (msg.cmd.op === 'recruitSettler' && world === before))) {
            if (uploadedReplicaBaseline) {
              prevBuildingsSnapshot = uploadedReplicaBaseline.buildings;
              prevBuildingGeometry = uploadedReplicaBaseline.geometry;
              prevHistoryRevisions = uploadedReplicaBaseline.history;
              previousEventHeadId = uploadedReplicaBaseline.eventHead;
              relationshipRevisionsSent = uploadedReplicaBaseline.relationships;
            }
            prepared = prepareReplicaDelta(world);
            delta = prepared.delta;
          } else {
            uploadedReplicaBaseline = null;
            prevBuildingsSnapshot = null;
            prevBuildingGeometry = null;
            prevHistoryRevisions = null;
            previousEventHeadId = undefined;
            delta = safeExtractCommandDelta(world);
            attachStaticProps(delta);
            attachReplicaFieldCoverage(delta);
          }
          if (typeof msg.commandId === 'number') lastAppliedCommandId = msg.commandId;
        } catch (err) {
          if (prepBackup) applySimPrep(world, prepBackup);
          else world = before;
          uploadedReplicaBaseline = null;
          prevBuildingsSnapshot = null;
          prevBuildingGeometry = null;
          prevHistoryRevisions = null;
          previousEventHeadId = undefined;
          relationshipRevisionsSent.clear();
          profileFieldsSent.clear();
          const failedDelta = safeExtractCommandDelta(world);
          attachStaticProps(failedDelta);
          attachReplicaFieldCoverage(failedDelta);
          const response: WorkerResponse = {
            type: 'commandResult',
            proto: WORKER_PROTO,
            ok: false,
            delta: failedDelta,
            reason: err instanceof Error ? err.message : String(err),
          };
          self.postMessage(response);
          break;
        }

        let renderBuffer: ArrayBuffer | undefined;
        let bufferIndex: number | undefined;
        let bufferLease: number | undefined;
        let schemaVersion: number | undefined;
        let scentBuffer: ArrayBuffer | undefined;
        const transferables: ArrayBuffer[] = [];

        if (bufferPool) {
          const acquired = bufferPool.acquire();
          if (acquired) {
            try {
              const pack = packRenderSoA(world, acquired.buffer);
              renderBuffer = pack.buffer;
              bufferIndex = acquired.index;
              bufferLease = acquired.lease;
              schemaVersion = pack.schemaVersion;
              transferables.push(renderBuffer);

              if (USE_SCENT_GRID && world.scentGrid) {
                const grid = ensureScentGrid(world);
                scentBuffer = grid.packSidecar(world.tick);
                transferables.push(scentBuffer);
              }
            } catch (packErr) {
              releaseAcquiredBuffer(acquired);
              console.warn('[WorkerCommand] Render pack failed after command', packErr);
            }
          }
        }

        const response: WorkerResponse = {
          type: 'commandResult',
          proto: WORKER_PROTO,
          ok: true,
          delta,
          commandId: msg.commandId,
          renderBuffer,
          bufferIndex,
          bufferLease,
          schemaVersion,
          scentBuffer,
        };
        self.postMessage(response, transferables);
        if (prepared) commitReplicaDelta(world, prepared);
        break;
      }

      case 'returnBuffer': {
        if (!bufferPool) break;
        bufferPool.release(msg.bufferIndex, msg.bufferLease, msg.buffer);
        break;
      }

      case 'setPaused': {
        if (!world) break;
        world.paused = msg.paused;
        break;
      }

      case 'setSpeed': {
        if (!world) break;
        world.speed = msg.speed;
        break;
      }

      case 'setProfiling': {
        setPerformanceProfilingEnabled(msg.enabled);
        setPathfindingMetricsEnabled(msg.enabled);
        if (msg.enabled) resetPathfinderSession();
        if (!msg.enabled && msg.requestId !== undefined) {
          const response: WorkerResponse = {
            type: 'profilingStopped',
            proto: WORKER_PROTO,
            requestId: msg.requestId,
            snapshot: { ...getPerformanceSnapshot(), pathfinder: getPathfinderReport() },
          };
          self.postMessage(response);
        }
        break;
      }

      case 'patchUi': {
        if (!world) break;
        applyWorkerUiPatch(world, msg);
        break;
      }

      case 'tick': {
        if (!world) {
          postError('Worker not initialized', 'tick');
          break;
        }
        uploadedReplicaBaseline = null;
        const prepBackup = extractSimPrep(world);
        try {
          gameTick(world, msg.focus);
          lastFocus = msg.focus;
          const aliveNow = world.entities.filter((e) => e.alive);

          if (headlessMode) {
            const delta = extractSimTickDelta(world, aliveNow, {
              cloneMode: 'transfer',
            });
            attachStaticProps(delta);
            attachReplicaFieldCoverage(delta);
            world.screenShakeImpulse = 0;
            const response: WorkerResponse = {
              type: 'tickResult',
              proto: WORKER_PROTO,
              delta,
              performanceSnapshot: withPathfinderReport(maybeWorkerPerformanceSnapshot()),
              headless: true,
              lastAppliedCommandId,
            };
            self.postMessage(response);
            break;
          }

          if (!bufferPool) {
            applySimPrep(world, prepBackup);
            postError('Render buffer pool not initialized', 'tick');
            break;
          }
          const acquired = bufferPool.acquire();
          if (!acquired) {
            applySimPrep(world, prepBackup);
            postError(
              'Render buffer pool exhausted — return buffers before pipelining more ticks',
              'tick',
            );
            break;
          }

          packAndPostTickResult(aliveNow, acquired);
        } catch (err) {
            applySimPrep(world, prepBackup);
            postError(err instanceof Error ? err.message : String(err), 'tick');
        }
        break;
      }

      default:
        postError(`Unknown worker request: ${(msg as { type?: string }).type ?? '?'}`);
    }
  } catch (err) {
    const source = msg.type === 'tick'
      ? 'tick'
      : msg.type === 'exportSave'
        ? 'export'
        : msg.type === 'command'
          ? 'command'
          : 'general';
    postError(err instanceof Error ? err.message : String(err), source);
  }
}

export function installWorkerMessageHandlers(): void {
  self.onunhandledrejection = (event: PromiseRejectionEvent) => {
    postError(`Unhandled rejection: ${(event.reason as Error)?.message ?? String(event.reason)}`, 'general');
  };
  self.onerror = (event: unknown) => {
    const e = event as ErrorEvent;
    postError(
      `Worker error: ${e.message ?? String(event)} at ${e.filename ?? 'unknown'}:${e.lineno ?? 0}:${e.colno ?? 0}`,
      'general',
    );
  };
  self.onmessage = dispatchWorkerMessage;
}

// Production worker bootstrap. Tests may reattach the cached module to a new
// isolated self shim without importing a second runtime realm.
installWorkerMessageHandlers();
