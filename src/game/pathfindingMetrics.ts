/**
 * Pathfinder instrumentation — the real A* counters, so path calls can be reported honestly.
 * Opt-in via env flag, per-tick and session buckets, zero overhead when disabled; `pathfinding.ts` writes it.
 */

import { envFlagOn } from './envFlags';

export interface PathfinderCounters {
  /** `findPath` invocations, including the cheap pre-A* rejects. */
  findPathCalls: number;
  /** Nodes popped and expanded inside the A* loop. */
  nodesExpanded: number;
  /** A* runs that produced a route. */
  pathsFound: number;
  /** A* runs that exhausted the open set without reaching the goal. */
  pathsFailed: number;
  /** Failed runs that stopped because `maxNodes` was reached (not because no route exists). */
  maxNodesExceeded: number;
  /** Calls rejected before A* ran (out of bounds, no walkable endpoint, start === goal). */
  earlyRejects: number;
  /** `lineCrossesBlocked` line-of-sight samples (the cheap pre-A* gate). */
  lineChecks: number;
  /** Passability-grid rebuilds — the whole-map scan, so this should stay near 1 per map. */
  gridRebuilds: number;
  /** Waypoint cache hits in `steerWithPath` (an A* run avoided). */
  cacheHits: number;
  /** Waypoint cache misses that triggered an A* run. */
  cacheMisses: number;
  /** Resumable navigation jobs created for in-tick route demand. */
  navigationJobs: number;
  /** Navigation jobs that reached a definitive verdict (priced, unreachable or cap). */
  navigationCompleted: number;
  /** In-tick route requests answered as pending by the navigation ledger. */
  navigationPending: number;
  /** Nodes consumed by resumable navigation slices — the ledger's per-tick work. */
  navigationNodes: number;
  /** Portal-graph chunks built lazily — the hierarchy's topology maintenance. */
  portalChunks: number;
  /** Routes answered by a completed portal corridor instead of a fine A* search. */
  portalRoutes: number;
  /** Requests answered by a shared destination field (priced or proven unreachable). */
  destinationFieldAnswers: number;
}

export interface PathfinderReport {
  /** Ticks in which any pathfinding activity was recorded. */
  ticks: number;
  /** Absolute counters for the whole measured session. */
  session: PathfinderCounters;
  /** Session totals divided by `ticks`, so the figures are comparable with the spatial report. */
  perTick: PathfinderCounters;
  /** Mean expanded nodes per A* run — the shape of the search, not just its volume. */
  nodesPerCall: number;
  /** Share of A* runs served from the waypoint cache, 0 when no run happened. */
  cacheHitRate: number;
}

const COUNTER_KEYS = [
  'findPathCalls',
  'nodesExpanded',
  'pathsFound',
  'pathsFailed',
  'maxNodesExceeded',
  'earlyRejects',
  'lineChecks',
  'gridRebuilds',
  'cacheHits',
  'cacheMisses',
  'navigationJobs',
  'navigationCompleted',
  'navigationPending',
  'navigationNodes',
  'portalChunks',
  'portalRoutes',
  'destinationFieldAnswers',
] as const satisfies readonly (keyof PathfinderCounters)[];

function createEmptyCounters(): PathfinderCounters {
  return {
    findPathCalls: 0,
    nodesExpanded: 0,
    pathsFound: 0,
    pathsFailed: 0,
    maxNodesExceeded: 0,
    earlyRejects: 0,
    lineChecks: 0,
    gridRebuilds: 0,
    cacheHits: 0,
    cacheMisses: 0,
    navigationJobs: 0,
    navigationCompleted: 0,
    navigationPending: 0,
    navigationNodes: 0,
    portalChunks: 0,
    portalRoutes: 0,
    destinationFieldAnswers: 0,
  };
}

/** In-place zeroing to avoid GC allocations during high-speed benchmark loops. */
function zeroCountersInPlace(counters: PathfinderCounters): void {
  for (let i = 0; i < COUNTER_KEYS.length; i++) {
    counters[COUNTER_KEYS[i]] = 0;
  }
}

let enabled = envFlagOn(
  'PATHFINDING_METRICS',
  typeof import.meta !== 'undefined' ? import.meta.env?.VITE_PATHFINDING_METRICS : undefined,
);
const tickCounters: PathfinderCounters = createEmptyCounters();
const sessionCounters: PathfinderCounters = createEmptyCounters();
let measuredTicks = 0;

/**
 * Hot-path read of the enable flag. Exported so `pathfinding.ts` can skip a whole recorder
 * call where the argument is expensive to compute; the recorders themselves also guard.
 */
export function isPathfindingMetricsEnabled(): boolean {
  return enabled;
}

export function setPathfindingMetricsEnabled(value: boolean): void {
  // A disabled interval must not leak counters into a later measurement session.
  if (enabled !== value) zeroCountersInPlace(tickCounters);
  enabled = value;
}

export function resetPathfinderSession(): void {
  zeroCountersInPlace(tickCounters);
  zeroCountersInPlace(sessionCounters);
  measuredTicks = 0;
}

export function resetPathfinderTickMetrics(): void {
  zeroCountersInPlace(tickCounters);
}

/** Folds the tick bucket into the session bucket; called once per tick by the sim loop. */
export function flushPathfinderTickToSession(): void {
  if (!enabled) return;

  let hadActivity = false;
  for (let i = 0; i < COUNTER_KEYS.length; i++) {
    const key = COUNTER_KEYS[i];
    const tick = tickCounters[key];
    if (tick > 0) hadActivity = true;
    sessionCounters[key] += tick;
  }

  if (hadActivity) measuredTicks++;
  // A flush consumes this tick: repeated calls without new work are idempotent.
  zeroCountersInPlace(tickCounters);
}

export function recordFindPathCall(): void {
  if (!enabled) return;
  tickCounters.findPathCalls += 1;
}

export function recordPathNodes(count: number): void {
  if (!enabled || !Number.isFinite(count) || count <= 0) return;
  tickCounters.nodesExpanded += count;
}

export function recordPathFound(): void {
  if (!enabled) return;
  tickCounters.pathsFound += 1;
}

export function recordPathFailed(): void {
  if (!enabled) return;
  tickCounters.pathsFailed += 1;
}

export function recordPathMaxNodesExceeded(): void {
  if (!enabled) return;
  tickCounters.maxNodesExceeded += 1;
}

export function recordPathEarlyReject(): void {
  if (!enabled) return;
  tickCounters.earlyRejects += 1;
}

export function recordLineCheck(): void {
  if (!enabled) return;
  tickCounters.lineChecks += 1;
}

export function recordGridRebuild(): void {
  if (!enabled) return;
  tickCounters.gridRebuilds += 1;
}

export function recordPathCacheHit(): void {
  if (!enabled) return;
  tickCounters.cacheHits += 1;
}

export function recordPathCacheMiss(): void {
  if (!enabled) return;
  tickCounters.cacheMisses += 1;
}

export function recordNavigationJobCreated(): void {
  if (!enabled) return;
  tickCounters.navigationJobs += 1;
}

export function recordNavigationJobCompleted(): void {
  if (!enabled) return;
  tickCounters.navigationCompleted += 1;
}

export function recordNavigationPending(): void {
  if (!enabled) return;
  tickCounters.navigationPending += 1;
}

export function recordNavigationNodes(count: number): void {
  if (!enabled || !Number.isFinite(count) || count <= 0) return;
  tickCounters.navigationNodes += count;
}

export function recordPortalChunk(): void {
  if (!enabled) return;
  tickCounters.portalChunks += 1;
}

export function recordPortalRoute(): void {
  if (!enabled) return;
  tickCounters.portalRoutes += 1;
}

export function recordDestinationFieldAnswer(): void {
  if (!enabled) return;
  tickCounters.destinationFieldAnswers += 1;
}

/** Returns a detached snapshot of the current unflushed tick counters. */
export function getCurrentPathfinderTickCounters(): PathfinderCounters {
  return { ...tickCounters };
}

export function getPathfinderReport(): PathfinderReport {
  const perTick = createEmptyCounters();
  const divisor = measuredTicks > 0 ? measuredTicks : 1;

  for (let i = 0; i < COUNTER_KEYS.length; i++) {
    const key = COUNTER_KEYS[i];
    perTick[key] = sessionCounters[key] / divisor;
  }

  const calls = Math.max(0, sessionCounters.findPathCalls - sessionCounters.earlyRejects);
  const cached = sessionCounters.cacheHits + sessionCounters.cacheMisses;

  return {
    ticks: measuredTicks,
    session: { ...sessionCounters },
    perTick,
    nodesPerCall: calls > 0 ? sessionCounters.nodesExpanded / calls : 0,
    cacheHitRate: cached > 0 ? sessionCounters.cacheHits / cached : 0,
  };
}
