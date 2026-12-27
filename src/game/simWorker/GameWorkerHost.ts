
import type { WorldState } from '../gameTypes';
import { profileStart, profileEnd, type PerformanceSnapshot } from '../performanceProfiler';
import type { SimulationFocus } from '../simFocus';
import { createRenderSoAReader, type RenderSoAReaderV1 } from '../simBuffers/renderSoAReader';
import type { EntityRenderMeta } from '../simBuffers/entityRenderMeta';
import { packRenderMetaForSlots } from '../simBuffers/entityRenderMeta';
import { applySimTickDelta, isSimTickDelta, type SimTickDelta } from '../simBuffers/simDelta';
import { RENDER_SOA_VERSION } from '../simBuffers/schema';
import { decideRepeatedError, type RepeatedErrorState } from '../repeatedErrorLog';
import { RENDER_BUFFER_POOL_SIZE } from '../simBuffers/renderBufferPool';
import { ScentGridReader } from '../scentGrid';
import { hydrateWorldRuntimeCaches, invalidateWorldRuntimeCaches } from '../worldRuntimeCaches';
import { adoptWorldSimRngStamp, snapshotSimRng } from '../simRng';
import type { WorkerCommand } from './commands';
import {
  assertWorkerFeatures,
  isWorkerProto,
  isWorkerSimVersion,
  WORKER_PROTO,
  workerProtoMismatch,
  workerSimVersionMismatch,
  type WorkerFeature,
  type WorkerRequest,
  type WorkerResponse,
} from './protocol';
import { GAME_VERSION } from '../version';

export interface WorkerTickRender {
  reader: RenderSoAReaderV1;
  metaBySlot?: EntityRenderMeta[];
  scentReader: ScentGridReader | null;
}

export type TickResultHandler = (
  world: WorldState,
  delta: SimTickDelta,
  render: WorkerTickRender | null,
  tickChanged: boolean,
) => void;

export type CommandResultHandler = (
  world: WorldState,
  delta: SimTickDelta,
  render: WorkerTickRender | null,
  ok: boolean,
  reason?: string,
) => void;

export type WorkerFaultHandler = (
  source: 'tick' | 'command' | 'export' | 'general',
  message: string,
  lastAppliedCommandId?: number,
) => void;

/**
 * The player-authored slice of UI state a patch may carry. Only fields the player authors belong
 * here; tick-authored fields would rewind the worker from a stale host snapshot.
 */
export type WorkerUiPatch = Pick<
  WorldState,
  | 'autoSave'
  | 'nextFloatingTextId'
  | 'dismissedBigNewsIds'
  | 'dismissedNotificationIds'
  | 'dismissedActiveEventIds'
  | 'tutorialSeen'
>;

/**
 * Max ticks in flight. One keeps command latency and the stale-state window bounded; the render pool
 * keeps a slot each for the display buffer and a command's render refresh.
 */
export const MAX_PIPELINE_DEPTH = 1;

/** A requested export, and the timer that frees the host if its reply never arrives. */
type PendingExport = {
  resolve: (world: WorldState) => void;
  reject: (err: Error) => void;
  deadline: ReturnType<typeof setTimeout>;
};

/** How long an export may wait for its reply before the host stops counting it. */
const EXPORT_REPLY_DEADLINE_MS = 30000;

/** Maximum wait for the worker to return the final unthrottled CPU sample. */
const PROFILING_STOP_REPLY_DEADLINE_MS = 30000;

/**
 * How long a command may wait for its reply: the freeze guard, since `canPipelineTick()` refuses
 * every tick while a command is pending. Must not exceed the loop's stall ceiling.
 */
export const COMMAND_REPLY_DEADLINE_MS = 15000;

/** Identical worker faults inside this window are counted, not re-logged. */
const WORKER_ERROR_LOG_REPEAT_WINDOW_MS = 5000;

export class GameWorkerHost {
  private worker: Worker | null = null;
  private ready = false;
  private ticksInFlight = 0;
  private tickRequestTimes: number[] = [];
  private lastCompletedTickLatencyMs: number | null = null;
  private lastWorkerErrorLog: RepeatedErrorState | null = null;
  getLastCompletedTickLatencyMs(): number | null { return this.lastCompletedTickLatencyMs; }
  private latestPerformanceSnapshot: PerformanceSnapshot | null = null;
  private nextProfilingRequestId = 0;
  private pendingProfilingStop: {
    requestId: number;
    resolve: (snapshot: PerformanceSnapshot) => void;
    reject: (error: Error) => void;
    deadline: ReturnType<typeof setTimeout>;
  } | null = null;
  private pendingFocus: SimulationFocus | undefined;
  private onTickResult: TickResultHandler | null = null;
  private onCommandResult: CommandResultHandler | null = null;
  private onWorkerFault: WorkerFaultHandler | null = null;
  /** Highest command id the worker has acknowledged; used when a crash cannot report its own. */
  private lastAppliedCommandId = 0;
  private worldRef: WorldState | null = null;
  private pendingCommand: {
    resolve: (delta: SimTickDelta) => void;
    reject: (err: Error) => void;
    deadline: ReturnType<typeof setTimeout>;
  } | null = null;
  private pendingExport: PendingExport | null = null;
  private idleWaiters: Array<() => void> = [];
  /** Woken when the worker handshake settles — see `whenReady()`. */
  private readyWaiters: Array<() => void> = [];
  private lastPausedSent: boolean | null = null;
  private lastSpeedSent: number | null = null;
  private generation = 0;
  /** Latest render buffer kept on main for drawing — returned when superseded. */
  private heldRenderBuffer: { index: number; buffer: ArrayBuffer; lease: number } | null = null;
  private commandChain: Promise<void> = Promise.resolve();
  private uploadBarrier = false;
  private queuedUploads = 0;
  private nextUploadId = 0;
  private pendingUpload: { id: number; resolve: () => void; reject: (error: Error) => void; deadline: ReturnType<typeof setTimeout> } | null = null;

  getGeneration(): number {
    return this.generation;
  }

  async init(world: WorldState): Promise<void> {
    if (typeof Worker === 'undefined') {
      throw new Error('Web Workers are not available in this environment');
    }
    if (RENDER_BUFFER_POOL_SIZE < 2) {
      throw new Error(`RENDER_BUFFER_POOL_SIZE must be >= 2, got ${RENDER_BUFFER_POOL_SIZE}`);
    }
    // Refuse a re-init rather than silently orphaning the running worker; every in-tree caller
    // constructs a fresh host per boot, so this is a guard, not a supported path.
    if (this.worker != null || this.ready) {
      throw new Error('GameWorkerHost.init() called on a host that is already initialized');
    }
    // Fresh hosts have no prior worker to dispose; waking ready waiters here would
    // make concurrent whenReady() calls resolve before the handshake.
    const initGen = this.generation;
    this.worldRef = hydrateWorldRuntimeCaches(world);
    this.worker = new Worker(new URL('./gameWorker.ts', import.meta.url), { type: 'module' });
    this.ready = false;
    this.lastPausedSent = null;
    this.lastSpeedSent = null;

    const pendingBeforeReady: WorkerResponse[] = [];
    const requestedFeatures: WorkerFeature[] = ['renderSoA_v1'];
    let timeout: ReturnType<typeof setTimeout> | undefined;

    const readyPromise = new Promise<void>((resolve, reject) => {
      let settled = false;
      timeout = globalThis.setTimeout(() => {
        if (!settled) {
          settled = true;
          reject(new Error('Worker init timeout'));
        }
      }, 15000);

      const onError = (event: ErrorEvent) => {
        if (initGen !== this.generation) return;
        const location = event.filename ? ` @ ${event.filename}:${event.lineno ?? 0}:${event.colno ?? 0}` : '';
        const errorMessage = `${event.message || 'unknown script error'}${location}`;
        const err = new Error(`Worker error: ${errorMessage}`);

        if (!settled) {
          settled = true;
          if (timeout) globalThis.clearTimeout(timeout);
          reject(new Error(`Worker failed to start: ${errorMessage}`));
          return;
        }
        this.rejectInFlight(err, { resetAllTicks: true });
        this.onWorkerFault?.('general', err.message, this.lastAppliedCommandId);
      };

      const onMessage = (event: MessageEvent<WorkerResponse>) => {
        if (initGen !== this.generation) return;
        const msg = event.data;

        if (!this.ready) {
          if (msg.type === 'ready') {
            if (!isWorkerProto(msg.proto)) {
              if (!settled) {
                settled = true;
                if (timeout) globalThis.clearTimeout(timeout);
                reject(new Error(workerProtoMismatch(msg.proto)));
              }
              return;
            }
            // A worker built from another version can speak the protocol but not run this world.
            if (!isWorkerSimVersion(msg.simVersion, GAME_VERSION)) {
              if (!settled) {
                settled = true;
                if (timeout) globalThis.clearTimeout(timeout);
                reject(new Error(workerSimVersionMismatch(GAME_VERSION, msg.simVersion)));
              }
              return;
            }
            try {
              assertWorkerFeatures(requestedFeatures, msg.buffers);
            } catch (err) {
              if (!settled) {
                settled = true;
                if (timeout) globalThis.clearTimeout(timeout);
                reject(err instanceof Error ? err : new Error(String(err)));
              }
              return;
            }
            if (!settled) {
              settled = true;
              if (timeout) globalThis.clearTimeout(timeout);
              this.ready = true;
              resolve();
              this.resolveReadyWaiters();
            }
            for (const pending of pendingBeforeReady) this.handleMessage(pending);
            pendingBeforeReady.length = 0;
            return;
          }
          if (msg.type === 'error') {
            if (!settled) {
              settled = true;
              if (timeout) globalThis.clearTimeout(timeout);
              reject(new Error(msg.message));
            }
            return;
          }
          pendingBeforeReady.push(msg);
          return;
        }

        this.handleMessage(msg);
      };

      this.worker!.addEventListener('message', onMessage);
      this.worker!.addEventListener('error', onError);
    });

    try {
      invalidateWorldRuntimeCaches(this.worldRef);
      this.worldRef.simRng = snapshotSimRng();
      const init: WorkerRequest = {
        type: 'init',
        proto: WORKER_PROTO,
        world: this.worldRef,
        features: requestedFeatures,
      };
      this.worker.postMessage(init);
      hydrateWorldRuntimeCaches(this.worldRef);

      await readyPromise;

      if (initGen !== this.generation) {
        throw new Error('Worker disposed during init');
      }
    } catch (err) {
      this.dispose();
      throw err;
    } finally {
      if (timeout) globalThis.clearTimeout(timeout);
    }
  }

  dispose(): void {
    this.generation++;
    this.heldRenderBuffer = null;
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.ready = false;
    this.ticksInFlight = 0;
    this.tickRequestTimes = [];
    this.lastAppliedCommandId = 0;
    this.lastCompletedTickLatencyMs = null;
    this.pendingFocus = undefined;
    this.uploadBarrier = false;
    this.queuedUploads = 0;
    this.settleUpload((pending) => pending.reject(new Error('Worker disposed during world upload')));
    this.onTickResult = null;
    this.onCommandResult = null;
    this.onWorkerFault = null;
    this.worldRef = null;
    this.lastPausedSent = null;
    this.lastSpeedSent = null;
    this.settleCommand((pending) => pending.reject(new Error('Worker disposed')));
    this.settleExport((pending) => pending.reject(new Error('Worker disposed')));
    this.settleProfilingStop((pending) => pending.reject(new Error('Worker disposed')));
    this.commandChain = Promise.resolve();
    const waiters = this.idleWaiters;
    this.idleWaiters = [];
    for (const wake of waiters) wake();
    // Ready waiters must not hang forever on a disposed host; they re-check `isReady()`.
    this.resolveReadyWaiters();
  }

  isReady(): boolean {
    return this.ready && this.worker != null;
  }

  getAuthoritativeWorld(): WorldState | null {
    return this.worldRef;
  }

  getTicksInFlight(): number {
    return this.ticksInFlight;
  }

  hasTickInFlight(): boolean {
    return this.ticksInFlight > 0;
  }

  /**
   * Whether another tick may be posted right now: no upload barrier, at most one authoritative tick
   * outstanding, and no command result in flight (it takes its own render-buffer slot).
   */
  canPipelineTick(): boolean {
    // Keep a single authoritative tick outstanding. A multi-tick backlog delays player
    // commands and increases the stale-state window during worker recovery.
    return !this.uploadBarrier && this.ticksInFlight < MAX_PIPELINE_DEPTH && this.pendingCommand == null;
  }

  hasCommandInFlight(): boolean {
    return this.pendingCommand != null;
  }

  isIdle(): boolean {
    return this.ticksInFlight === 0 && this.pendingCommand == null && this.pendingExport == null;
  }

  whenIdle(): Promise<void> {
    if (this.isIdle()) return Promise.resolve();
    return new Promise((resolve) => {
      this.idleWaiters.push(resolve);
    });
  }

  /**
   * Resolves once the worker handshake has completed, or immediately when already ready; callers
   * that must not poll `GameLoop.workerBooting` wait here instead.
   */
  whenReady(): Promise<void> {
    if (this.isReady()) return Promise.resolve();
    return new Promise((resolve) => {
      this.readyWaiters.push(resolve);
    });
  }

  private resolveReadyWaiters(): void {
    if (this.readyWaiters.length === 0) return;
    const waiters = this.readyWaiters;
    this.readyWaiters = [];
    for (const wake of waiters) wake();
  }

  private resolveIdleWaiters(): void {
    if (!this.isIdle() || this.idleWaiters.length === 0) return;
    const waiters = this.idleWaiters;
    this.idleWaiters = [];
    for (const wake of waiters) wake();
  }

  setTickResultHandler(handler: TickResultHandler | null): void {
    this.onTickResult = handler;
  }

  setCommandResultHandler(handler: CommandResultHandler | null): void {
    this.onCommandResult = handler;
  }

  setWorkerFaultHandler(handler: WorkerFaultHandler | null): void {
    this.onWorkerFault = handler;
  }

  private releaseHeldRenderBuffer(): void {
    if (!this.heldRenderBuffer) return;
    if (this.worker) {
      this.returnRenderBuffer(
        this.heldRenderBuffer.index,
        this.heldRenderBuffer.buffer,
        this.heldRenderBuffer.lease,
      );
    }
    this.heldRenderBuffer = null;
  }

  syncWorld(world: WorldState): Promise<void> {
    return this.queueFullWorldUpload(world, 'syncWorld');
  }

  importSave(world: WorldState): Promise<void> {
    return this.queueFullWorldUpload(world, 'importSave');
  }

  private queueFullWorldUpload(world: WorldState, kind: 'importSave' | 'syncWorld'): Promise<void> {
    if (!this.worker || !this.ready) return Promise.resolve();
    const uploadGen = this.generation;
    this.uploadBarrier = true;
    this.queuedUploads++;
    const upload = this.commandChain
      .then(async () => {
        if (uploadGen !== this.generation || !this.isReady()) return;
        await this.whenIdle();
        if (uploadGen !== this.generation || !this.isReady()) return;
        this.releaseHeldRenderBuffer();
        const worker = this.worker;
        if (!worker) return;
        // Old tick results have now drained. Stage the import without adopting it: the replica stays
        // on the previous world until the worker acknowledges the upload.
        const previousWorldRef = this.worldRef;
        const uploadedWorld = hydrateWorldRuntimeCaches(world);
        invalidateWorldRuntimeCaches(world);
        world.simRng = snapshotSimRng();
        const uploadId = ++this.nextUploadId;
        const msg: WorkerRequest = kind === 'importSave'
          ? { type: 'importSave', proto: WORKER_PROTO, world, uploadId }
          : { type: 'syncWorld', proto: WORKER_PROTO, world, uploadId };
        try {
          await new Promise<void>((resolve, reject) => {
            const entry: NonNullable<GameWorkerHost['pendingUpload']> = {
              id: uploadId, resolve, reject,
              deadline: setTimeout(() => {
                if (this.pendingUpload !== entry) return;
                this.pendingUpload = null;
                reject(new Error('World upload acknowledgement timed out'));
                this.onWorkerFault?.('general', 'World upload acknowledgement timed out');
              }, 30000),
            };
            this.pendingUpload = entry;
            try { worker.postMessage(msg); }
            catch (error) {
              clearTimeout(entry.deadline);
              this.pendingUpload = null;
              const postError = error instanceof Error ? error : new Error(String(error));
              this.onWorkerFault?.('general', `${kind} upload failed: ${postError.message}`);
              reject(postError);
            }
          });
          if (uploadGen !== this.generation) return;
          // Only an acknowledged upload becomes the replica, so deltas can never be applied to a
          // world the worker refused.
          this.worldRef = uploadedWorld;
          this.lastAppliedCommandId = 0;
          this.lastPausedSent = world.paused;
          this.lastSpeedSent = world.speed;
        } catch (error) {
          if (uploadGen === this.generation) this.worldRef = previousWorldRef;
          throw error;
        } finally {
          if (this.worldRef) hydrateWorldRuntimeCaches(this.worldRef);
          if (this.worldRef !== world) hydrateWorldRuntimeCaches(world);
        }
      });

    this.commandChain = upload
      .catch((err: unknown) => {
        // Every failure that needs recovery already reports through `onWorkerFault`; this keeps the
        // chain alive so a later upload can still run.
        if (uploadGen === this.generation) console.warn(`[GameWorker] ${kind} upload failed`, err);
      })
      .finally(() => {
        if (uploadGen === this.generation) {
          this.queuedUploads = Math.max(0, this.queuedUploads - 1);
          this.uploadBarrier = this.queuedUploads > 0;
        }
      });
    return upload;
  }

  setPaused(paused: boolean): void {
    if (!this.worker || !this.ready) return;
    if (this.lastPausedSent === paused) return;
    this.lastPausedSent = paused;
    const msg: WorkerRequest = { type: 'setPaused', proto: WORKER_PROTO, paused };
    // Only remember the value as sent if the post actually left: a DataCloneError must not stop a
    // later retry.
    if (!this.postControl(msg)) this.lastPausedSent = null;
  }

  setProfilingEnabled(enabled: boolean): void {
    if (!this.worker || !this.ready) return;
    if (enabled) this.latestPerformanceSnapshot = null;
    this.postControl({ type: 'setProfiling', proto: WORKER_PROTO, enabled });
  }

  stopProfiling(): Promise<PerformanceSnapshot> {
    if (!this.worker || !this.ready) return Promise.reject(new Error('Worker not ready'));
    if (this.pendingProfilingStop) return Promise.reject(new Error('Profiler stop already pending'));
    return new Promise((resolve, reject) => {
      const requestId = ++this.nextProfilingRequestId;
      const pending = {
        requestId,
        resolve,
        reject,
        deadline: setTimeout(() => {
          if (this.pendingProfilingStop !== pending) return;
          this.settleProfilingStop((entry) => entry.reject(new Error('Worker profiler stop timed out')));
        }, PROFILING_STOP_REPLY_DEADLINE_MS),
      };
      this.pendingProfilingStop = pending;
      if (!this.postControl({ type: 'setProfiling', proto: WORKER_PROTO, enabled: false, requestId })) {
        this.settleProfilingStop((entry) => entry.reject(new Error('Unable to stop worker profiler')));
      }
    });
  }

  getPerformanceSnapshot(): PerformanceSnapshot | null {
    return this.latestPerformanceSnapshot;
  }

  setSpeed(speed: number): void {
    if (!this.worker || !this.ready) return;
    if (this.lastSpeedSent === speed) return;
    this.lastSpeedSent = speed;
    const msg: WorkerRequest = { type: 'setSpeed', proto: WORKER_PROTO, speed };
    if (!this.postControl(msg)) this.lastSpeedSent = null;
  }

  /**
   * Post a fire-and-forget control message; `postMessage` throws synchronously for a non-cloneable
   * payload, so degrade that to a worker fault instead of escaping into the caller.
   */
  private postControl(msg: WorkerRequest): boolean {
    try {
      this.worker?.postMessage(msg);
      return true;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      console.warn(`[GameWorkerHost] ${msg.type} postMessage failed`, error);
      this.onWorkerFault?.('general', error.message);
      return false;
    }
  }

  patchUiState(patch: WorkerUiPatch): void {
    if (!this.worker || !this.ready) return;
    const msg: WorkerRequest = {
      type: 'patchUi',
      proto: WORKER_PROTO,
      autoSave: patch.autoSave,
      nextFloatingTextId: patch.nextFloatingTextId,
      dismissedBigNewsIds: patch.dismissedBigNewsIds,
      dismissedNotificationIds: patch.dismissedNotificationIds,
      dismissedActiveEventIds: patch.dismissedActiveEventIds,
      tutorialSeen: patch.tutorialSeen,
    };
    this.postControl(msg);
  }

  sendCommand(cmd: WorkerCommand): Promise<SimTickDelta> {
    // Commands must not overtake a full-world import even if the tick queue is empty.
    if (this.uploadBarrier) return this.commandChain.then(() => this.sendCommand(cmd));
    if (!this.worker || !this.ready) {
      return Promise.reject(new Error('Worker not ready'));
    }
    if (this.pendingCommand) {
      return Promise.reject(new Error('Command already in flight'));
    }
    return new Promise((resolve, reject) => {
      const entry = {
        resolve,
        reject,
        // No reply: free the pipeline, or every later tick is refused and the world stops advancing
        // while the renderer keeps drawing. The fault also hands the loop back to main-thread ticks.
        deadline: setTimeout(() => {
          if (this.pendingCommand !== entry) return;
          const reason = `Worker command timed out (op=${cmd.op})`;
          this.settleCommand((pending) => pending.reject(new Error(reason)));
          this.resolveIdleWaiters();
          this.onWorkerFault?.('command', reason);
        }, COMMAND_REPLY_DEADLINE_MS),
      };
      this.pendingCommand = entry;
      const msg: WorkerRequest = { type: 'command', proto: WORKER_PROTO, cmd, commandId: (cmd as { commandId?: number }).commandId };
      try {
        this.worker!.postMessage(msg);
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        this.settleCommand((pending) => pending.reject(error));
        this.resolveIdleWaiters();
        this.onWorkerFault?.('command', `${error.message} (op=${cmd.op})`);
      }
    });
  }

  /** Settles the pending command, clearing its deadline so a settled entry leaves no timer behind. */
  private settleCommand(settle: (pending: NonNullable<GameWorkerHost['pendingCommand']>) => void): void {
    const pending = this.pendingCommand;
    if (!pending) return;
    clearTimeout(pending.deadline);
    this.pendingCommand = null;
    settle(pending);
  }

  /** Clear the profiling-stop deadline on response, fault or disposal. */
  private settleProfilingStop(
    settle: (pending: NonNullable<GameWorkerHost['pendingProfilingStop']>) => void,
  ): void {
    const pending = this.pendingProfilingStop;
    if (!pending) return;
    clearTimeout(pending.deadline);
    this.pendingProfilingStop = null;
    settle(pending);
  }

  /** Settles the pending export, clearing its deadline so a settled entry leaves no timer behind. */
  private settleExport(settle: (pending: PendingExport) => void): void {
    const pending = this.pendingExport;
    if (!pending) return;
    clearTimeout(pending.deadline);
    this.pendingExport = null;
    settle(pending);
  }

  exportSave(timeoutMs = EXPORT_REPLY_DEADLINE_MS): Promise<WorldState> {
    if (this.uploadBarrier) return this.commandChain.then(() => this.exportSave(timeoutMs));
    if (!this.worker || !this.ready) {
      return Promise.reject(new Error('Worker not ready'));
    }
    if (this.pendingExport) {
      return Promise.reject(new Error('Export already in flight'));
    }
    return new Promise((resolve, reject) => {
      const entry: PendingExport = {
        resolve,
        reject,
        // A reply that never comes must not leave the host permanently un-idle: every later save would
        // wait out its whole budget before falling back to the display world.
        deadline: setTimeout(() => {
          if (this.pendingExport !== entry) return;
          this.settleExport((pending) => pending.reject(new Error('Worker export timed out')));
          this.resolveIdleWaiters();
          this.onWorkerFault?.('export', 'Worker export timed out');
        }, timeoutMs),
      };
      this.pendingExport = entry;
      const msg: WorkerRequest = { type: 'exportSave', proto: WORKER_PROTO };
      try {
        this.worker!.postMessage(msg);
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        this.settleExport((pending) => pending.reject(error));
        this.resolveIdleWaiters();
        this.onWorkerFault?.('export', error.message);
      }
    });
  }

  requestTick(focus?: SimulationFocus): boolean {
    if (!this.worker || !this.ready || !this.canPipelineTick()) return false;
    const msg: WorkerRequest = { type: 'tick', proto: WORKER_PROTO, focus };
    try {
      this.worker.postMessage(msg);
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      console.error('[GameWorker] requestTick postMessage failed', error);
      this.onWorkerFault?.('tick', error.message);
      return false;
    }
    this.ticksInFlight++;
    this.tickRequestTimes.push(performance.now());
    this.pendingFocus = focus;
    return true;
  }

  private returnRenderBuffer(bufferIndex: number, buffer: ArrayBuffer, lease: number | undefined): void {
    if (!this.worker || buffer.byteLength === 0 || lease == null) return;
    const returnMsg: WorkerRequest = {
      type: 'returnBuffer',
      proto: WORKER_PROTO,
      bufferIndex,
      bufferLease: lease,
      buffer,
    };
    try {
      this.worker.postMessage(returnMsg, [buffer]);
    } catch (err) {
      console.warn('[GameWorker] Failed to return render buffer', err);
    }
  }

  private adoptRenderBuffer(bufferIndex: number, buffer: ArrayBuffer, lease: number | undefined): void {
    if (this.heldRenderBuffer) {
      this.returnRenderBuffer(
        this.heldRenderBuffer.index,
        this.heldRenderBuffer.buffer,
        this.heldRenderBuffer.lease,
      );
    }
    this.heldRenderBuffer = lease == null ? null : { index: bufferIndex, buffer, lease };
  }

  private buildRender(
    renderBuffer: ArrayBuffer,
    scentBuffer?: ArrayBuffer,
  ): WorkerTickRender | null {
    const reader = createRenderSoAReader(renderBuffer);
    if (!reader) return null;
    const scentReader = scentBuffer ? ScentGridReader.tryCreate(scentBuffer) : null;
    const world = this.worldRef;
    return {
      reader,
      // The buffer names every packed entity, so the metadata is rebuilt from the applied world
      // instead of shipping a second copy of those fields across the worker boundary.
      metaBySlot: packRenderMetaForSlots(reader, (id) => world?.entityById?.get(id)),
      scentReader,
    };
  }

  private settleUpload(settle: (pending: NonNullable<GameWorkerHost['pendingUpload']>) => void): void {
    const pending = this.pendingUpload;
    if (!pending) return;
    clearTimeout(pending.deadline);
    this.pendingUpload = null;
    settle(pending);
  }

  private rejectInFlight(err: Error, opts?: { decrementTicks?: boolean; resetAllTicks?: boolean }): void {
    if (opts?.resetAllTicks) {
      this.ticksInFlight = 0;
      this.tickRequestTimes = [];
    } else if (opts?.decrementTicks) {
      this.ticksInFlight = Math.max(0, this.ticksInFlight - 1);
      this.tickRequestTimes.shift();
    }
    this.settleCommand((pending) => pending.reject(err));
    this.settleExport((pending) => pending.reject(err));
    this.settleProfilingStop((pending) => pending.reject(err));
    this.settleUpload((pending) => pending.reject(err));
    this.resolveIdleWaiters();
  }

  /** One line per fault; identical faults inside the window only bump a counter. */
  private logWorkerFault(message: string): void {
    const now = performance.now();
    const decision = decideRepeatedError(this.lastWorkerErrorLog, message, now, WORKER_ERROR_LOG_REPEAT_WINDOW_MS);
    if (!decision.log) {
      this.lastWorkerErrorLog = {
        message,
        at: this.lastWorkerErrorLog?.at ?? now,
        suppressed: decision.suppressed,
      };
      return;
    }
    if (decision.suppressed > 0) {
      console.error(`[GameWorker] ${decision.suppressed} repeated worker error(s) suppressed`);
    }
    this.lastWorkerErrorLog = { message, at: now, suppressed: 0 };
    console.error('[GameWorker]', message);
  }

  private handleMessage(msg: WorkerResponse): void {
    if (msg.type === 'worldUploaded') {
      if (!isWorkerProto(msg.proto)) {
        this.rejectInFlight(new Error(workerProtoMismatch(msg.proto)), { resetAllTicks: true });
        return;
      }
      const pending = this.pendingUpload;
      if (pending?.id === msg.uploadId) {
        clearTimeout(pending.deadline);
        this.pendingUpload = null;
        pending.resolve();
      }
      return;
    }
    if (!isWorkerProto(msg.proto)) {
      const err = new Error(workerProtoMismatch(msg.proto));
      this.logWorkerFault(`${err.message} (${msg.type})`);
      this.rejectInFlight(err, { decrementTicks: msg.type === 'tickResult' });
      return;
    }

    if (msg.type === 'error') {
      this.logWorkerFault(msg.message);
      if (typeof msg.lastAppliedCommandId === 'number') {
        this.lastAppliedCommandId = Math.max(this.lastAppliedCommandId, msg.lastAppliedCommandId);
      }
      if (msg.source === 'tick') {
        this.ticksInFlight = Math.max(0, this.ticksInFlight - 1);
        this.tickRequestTimes.shift();
      } else {
        this.ticksInFlight = 0;
        this.tickRequestTimes = [];
      }
      this.settleCommand((pending) => pending.reject(new Error(msg.message)));
      this.settleExport((pending) => pending.reject(new Error(msg.message)));
      this.settleProfilingStop((pending) => pending.reject(new Error(msg.message)));
      this.settleUpload((pending) => pending.reject(new Error(msg.message)));
      this.resolveIdleWaiters();
      this.onWorkerFault?.(msg.source ?? 'general', msg.message, this.lastAppliedCommandId);
      return;
    }

    if (msg.type === 'profilingStopped') {
      if (this.pendingProfilingStop?.requestId !== msg.requestId) return;
      this.latestPerformanceSnapshot = msg.snapshot;
      this.settleProfilingStop((pending) => pending.resolve(msg.snapshot));
      return;
    }

    if (msg.type === 'commandResult') {
      if (typeof msg.commandId === 'number') {
        this.lastAppliedCommandId = Math.max(this.lastAppliedCommandId, msg.commandId);
      }
      // Validate the envelope before touching bookkeeping: an unusable reply must still settle its
      // promise and ask the loop to recover, not leave a stale replica marked ready.
      if (!isSimTickDelta(msg.delta)) {
        const err = new Error('Invalid command delta payload');
        this.logWorkerFault(err.message);
        this.settleCommand((pending) => pending.reject(err));
        this.resolveIdleWaiters();
        this.onWorkerFault?.('command', err.message);
        return;
      }
      const pendingCommand = this.pendingCommand;
      if (pendingCommand) clearTimeout(pendingCommand.deadline);
      this.pendingCommand = null;
      if (!this.worldRef) {
        pendingCommand?.reject(new Error('Worker command result arrived with no world attached'));
        this.resolveIdleWaiters();
        return;
      }
      const delta = msg.delta;
      try {
        if (msg.ok === false) {
          applySimTickDelta(this.worldRef, delta, { cloneMode: 'transfer' });
          hydrateWorldRuntimeCaches(this.worldRef);
          this.onCommandResult?.(this.worldRef, delta, null, false, msg.reason);
          pendingCommand?.reject(new Error(msg.reason ?? 'Command failed'));
          this.resolveIdleWaiters();
          return;
        }
        const applyStart = profileStart();
        applySimTickDelta(this.worldRef, delta, { cloneMode: 'transfer' });
        profileEnd('main.applyCommandDelta', applyStart);
        const hydrateStart = profileStart();
        hydrateWorldRuntimeCaches(this.worldRef, delta.buildingGeometryChanged === false && !delta.terrainPatches?.length);
        profileEnd('main.hydrateCommand', hydrateStart);
        let render: WorkerTickRender | null = null;
        if (msg.renderBuffer != null && msg.bufferIndex != null) {
          if (msg.schemaVersion === RENDER_SOA_VERSION) {
            this.adoptRenderBuffer(msg.bufferIndex, msg.renderBuffer, msg.bufferLease);
            render = this.buildRender(msg.renderBuffer, msg.scentBuffer);
          } else {
            this.logWorkerFault(
              `Render schema mismatch: expected ${RENDER_SOA_VERSION}, got ${String(msg.schemaVersion)}`,
            );
            // The worker still expects this slot back; return it rather than leaking a lease.
            this.returnRenderBuffer(msg.bufferIndex, msg.renderBuffer, msg.bufferLease);
          }
        }
        this.onCommandResult?.(this.worldRef, delta, render, true, msg.reason);
        pendingCommand?.resolve(delta);
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        this.logWorkerFault(error.message);
        pendingCommand?.reject(error);
        this.onWorkerFault?.('command', error.message);
      }
      this.resolveIdleWaiters();
      return;
    }

    if (msg.type === 'exportSaveResult') {
      // The worker stamps this world with its own live stream positions; ours are a replica of them.
      adoptWorldSimRngStamp(msg.world);
      this.settleExport((pending) => pending.resolve(msg.world));
      this.resolveIdleWaiters();
      return;
    }

    if (msg.type !== 'tickResult') return;
    if (!isSimTickDelta(msg.delta)) {
      const err = new Error('Invalid tick delta payload');
      this.logWorkerFault(err.message);
      this.rejectInFlight(err, { resetAllTicks: true });
      this.onWorkerFault?.('tick', err.message);
      return;
    }
    if (msg.performanceSnapshot) this.latestPerformanceSnapshot = msg.performanceSnapshot;

    // The counter drops whether or not the delta can be applied, so a result with no world attached
    // cannot leave a tick in flight and trip the stall detector.
    this.ticksInFlight = Math.max(0, this.ticksInFlight - 1);
    const requestedAt = this.tickRequestTimes.shift();
    this.lastCompletedTickLatencyMs = requestedAt === undefined ? null : Math.max(0, performance.now() - requestedAt);
    if (!this.worldRef) {
      this.resolveIdleWaiters();
      return;
    }
    const delta = msg.delta;
    try {
      const applyStart = profileStart();
      applySimTickDelta(this.worldRef, delta, { cloneMode: 'transfer' });
      profileEnd('main.applySimDelta', applyStart);
      const hydrateStart = profileStart();
      const geometryUnchanged = delta.buildingGeometryChanged === false;
      hydrateWorldRuntimeCaches(this.worldRef, geometryUnchanged);
      profileEnd('main.hydrateCaches', hydrateStart);
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      this.logWorkerFault(error.message);
      this.rejectInFlight(error, { resetAllTicks: true });
      this.onWorkerFault?.('tick', error.message);
      return;
    }

    if (msg.headless || msg.renderBuffer == null || msg.bufferIndex == null) {
      this.onTickResult?.(this.worldRef, delta, null, true);
    } else if (msg.schemaVersion !== RENDER_SOA_VERSION) {
      this.logWorkerFault(
        `Render schema mismatch: expected ${RENDER_SOA_VERSION}, got ${String(msg.schemaVersion)}`,
      );
      // The worker still expects this slot back; return it rather than leaking a lease.
      this.returnRenderBuffer(msg.bufferIndex, msg.renderBuffer, msg.bufferLease);
      this.onTickResult?.(this.worldRef, delta, null, true);
    } else {
      this.adoptRenderBuffer(msg.bufferIndex, msg.renderBuffer, msg.bufferLease);
      const render = this.buildRender(msg.renderBuffer, msg.scentBuffer);
      if (!render) {
        console.error('[GameWorker] Invalid render SoA buffer');
        this.onTickResult?.(this.worldRef, delta, null, true);
      } else {
        this.onTickResult?.(this.worldRef, delta, render, true);
      }
    }

    if (this.pendingFocus !== undefined) {
      this.pendingFocus = undefined;
    }
    this.resolveIdleWaiters();
  }
}

/** Enable the simulation worker only when the runtime supports it and settings permit it. */
export function isGameWorkerEnabled(): boolean {
  if (typeof Worker === 'undefined') return false;
  const setting = import.meta.env?.VITE_USE_GAME_WORKER;
  if (setting === false || setting === 0) return false;
  if (typeof setting === 'string' && ['0', 'false', 'off', 'no'].includes(setting.trim().toLowerCase())) {
    return false;
  }
  return true;
}
