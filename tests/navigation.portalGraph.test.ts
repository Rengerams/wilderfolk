/**
 * Phase C: the portal hierarchy proposes a macro corridor and an admissible lower bound, and the
 * one fine kernel refines it. These cases prove the corridor bound never exceeds the exact fine
 * cost, that a refined route is only accepted when it is proven optimal, and that an inconclusive
 * macro search never changes a price or invents an unreachable.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  advanceNavigationTick,
  beginNavigationTick,
  endNavigationTick,
  findRouteCost,
  getNavigationQuote,
  getNavigationTickWorkUsed,
  resetPathGridCaches,
  setPortalRouteForced,
  type PathGrid,
  setNavigationTickNodeAllowanceForTests,
} from '../src/game/pathfinding';
import { PortalGraph } from '../src/game/navigation/portalGraph';
import {
  getCurrentPathfinderTickCounters,
  resetPathfinderTickMetrics,
  setPathfindingMetricsEnabled,
} from '../src/game/pathfindingMetrics';

const TICK_ALLOWANCE = 12000;
const MAX_NODES = 131072;

function gridOf(cols: number, rows: number, blocked: (x: number, y: number) => boolean): PathGrid {
  const cells = new Uint8Array(cols * rows);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) if (blocked(x, y)) cells[y * cols + x] = 1;
  }
  return { cols, rows, blocked: cells };
}

/** A wall down the middle with its only gap in the last row. */
function walledGrid(side: number): PathGrid {
  const wall = Math.floor(side / 2);
  return gridOf(side, side, (x, y) => x === wall && y !== side - 1);
}

/** The flat-grid fine edge rule: bounds, blocked tiles and the diagonal corner verdict. */
function flatEdgeCost(grid: PathGrid) {
  return (x: number, y: number, dx: number, dy: number): number => {
    const nx = x + dx;
    const ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= grid.cols || ny >= grid.rows) return Infinity;
    if (grid.blocked[ny * grid.cols + nx]) return Infinity;
    if (dx !== 0 && dy !== 0
      && (grid.blocked[y * grid.cols + nx] || grid.blocked[ny * grid.cols + x])) return Infinity;
    return dx !== 0 && dy !== 0 ? 1.4142 : 1;
  };
}

function driveCorridor(grid: PathGrid, start: { x: number; y: number }, goal: { x: number; y: number }) {
  const graph = new PortalGraph(grid, flatEdgeCost(grid));
  const generator = graph.findCorridorSteps(start.x, start.y, goal.x, goal.y, {
    maxWork: 5_000_000, maxExpansions: 50_000, minStepCost: 1, firstSlice: 4096,
  });
  let step = generator.next(4096);
  while (!step.done) step = generator.next(4096);
  return step.value;
}

function runQuote(grid: PathGrid, start: { x: number; y: number }, goal: { x: number; y: number }) {
  beginNavigationTick(1);
  try {
    let status = getNavigationQuote(grid, start, goal, { maxNodes: MAX_NODES }).status;
    let ticks = 0;
    const work: number[] = [getNavigationTickWorkUsed()];
    while (status === 'pending' && ticks < 200) {
      beginNavigationTick(ticks + 2);
      advanceNavigationTick();
      work.push(getNavigationTickWorkUsed());
      ticks++;
      status = getNavigationQuote(grid, start, goal, { maxNodes: MAX_NODES }).status;
    }
    return { status, ticks, work, quote: getNavigationQuote(grid, start, goal, { maxNodes: MAX_NODES }) };
  } finally {
    endNavigationTick();
  }
}

beforeEach(() => setNavigationTickNodeAllowanceForTests(TICK_ALLOWANCE));
afterEach(() => setNavigationTickNodeAllowanceForTests(0));

describe('hierarchical portal graph', () => {
  it('keeps the macro lower bound at or below the exact fine cost, including diagonal crossings', () => {
    const open = gridOf(64, 64, () => false);
    const openGoal = { x: 60, y: 8 };
    const openFine = findRouteCost(open, 4, 60, openGoal.x, openGoal.y, MAX_NODES)!;
    const openCorridor = driveCorridor(open, { x: 4, y: 60 }, openGoal);
    expect(openCorridor.status).toBe('found');
    if (openCorridor.status === 'found') {
      expect(openCorridor.corridor.lowerBound).toBeLessThanOrEqual(openFine + 1e-6);
      expect(openCorridor.corridor.chunks.length).toBeGreaterThan(1);
    }

    const walled = walledGrid(64);
    const walledFine = findRouteCost(walled, 4, 32, 60, 32, MAX_NODES)!;
    const walledCorridor = driveCorridor(walled, { x: 4, y: 32 }, { x: 60, y: 32 });
    expect(walledCorridor.status).toBe('found');
    if (walledCorridor.status === 'found') {
      expect(walledCorridor.corridor.lowerBound).toBeLessThanOrEqual(walledFine + 1e-6);
    }
  });

  it('certifies and uses a corridor on open ground, matching the exact fine price', () => {
    setPathfindingMetricsEnabled(true);
    resetPathfinderTickMetrics();
    setPortalRouteForced(true);
    resetPathGridCaches();
    try {
      const reference = findRouteCost(gridOf(64, 64, () => false), 4, 60, 60, 8, MAX_NODES);
      const grid = gridOf(64, 64, () => false);
      const result = runQuote(grid, { x: 4, y: 60 }, { x: 60, y: 8 });
      expect(result.status).toBe('priced');
      expect(result.quote.status === 'priced' ? result.quote.costTiles : null).toBeCloseTo(reference!, 6);
      // The corridor was proven optimal and answered the request, not the unrestricted fallback.
      expect(getCurrentPathfinderTickCounters().portalRoutes).toBeGreaterThan(0);
      expect(result.work.every((used) => used <= TICK_ALLOWANCE)).toBe(true);
    } finally {
      setPortalRouteForced(false);
      setPathfindingMetricsEnabled(false);
      resetPathGridCaches();
    }
  });

  it('charges the final partial macro slice as well as fine expansions to the ledger', () => {
    const grid = gridOf(64, 64, () => false);
    const graph = new PortalGraph(grid, flatEdgeCost(grid));
    const budget = 4096;
    const steps = graph.findCorridorSteps(4, 60, 60, 8, {
      maxWork: MAX_NODES, maxExpansions: 4096, minStepCost: 1, firstSlice: budget,
    });
    let step = steps.next(budget);
    let macroWork = 0;
    while (!step.done) {
      macroWork += step.value;
      step = steps.next(budget);
    }
    macroWork += budget - step.value.remainingSlice;
    expect(step.value.status).toBe('found');
    setPathfindingMetricsEnabled(true);
    resetPathfinderTickMetrics();
    setPortalRouteForced(true);
    resetPathGridCaches();
    try {
      const result = runQuote(grid, { x: 4, y: 60 }, { x: 60, y: 8 });
      expect(result.status).toBe('priced');
      expect(getCurrentPathfinderTickCounters().portalRoutes).toBe(1);
      expect(result.work.reduce((sum, value) => sum + value, 0)).toBe(
        macroWork + getCurrentPathfinderTickCounters().nodesExpanded,
      );
      expect(result.work.every(used => used <= TICK_ALLOWANCE)).toBe(true);
    } finally {
      setPortalRouteForced(false);
      setPathfindingMetricsEnabled(false);
      resetPathGridCaches();
    }
  });

  it('falls back to the exact fine search when a walled corridor cannot be certified', () => {
    setPathfindingMetricsEnabled(true);
    resetPathfinderTickMetrics();
    setPortalRouteForced(true);
    resetPathGridCaches();
    try {
      const reference = findRouteCost(walledGrid(64), 4, 32, 60, 32, MAX_NODES);
      const grid = walledGrid(64);
      const result = runQuote(grid, { x: 4, y: 32 }, { x: 60, y: 32 });
      expect(result.status).toBe('priced');
      expect(result.quote.status === 'priced' ? result.quote.costTiles : null).toBeCloseTo(reference!, 6);
      expect(result.work.every((used) => used <= TICK_ALLOWANCE)).toBe(true);
    } finally {
      setPortalRouteForced(false);
      setPathfindingMetricsEnabled(false);
      resetPathGridCaches();
    }
  });

  it('reports a sealed room as unreachable and never fabricates a corridor route', () => {
    setPortalRouteForced(true);
    resetPathGridCaches();
    try {
      const grid = gridOf(48, 48, (x, y) =>
        ((x === 3 || x === 9) && y >= 3 && y <= 9) || ((y === 3 || y === 9) && x >= 3 && x <= 9));
      const corridor = driveCorridor(grid, { x: 6, y: 6 }, { x: 40, y: 40 });
      expect(corridor.status).toBe('inconclusive');
      const result = runQuote(grid, { x: 6, y: 6 }, { x: 40, y: 40 });
      expect(result.status).toBe('unreachable');
    } finally {
      setPortalRouteForced(false);
      resetPathGridCaches();
    }
  });

  it('keeps the hierarchy off at the largest preset size until a benchmark lowers the gate', () => {
    setPathfindingMetricsEnabled(true);
    resetPathfinderTickMetrics();
    resetPathGridCaches();
    try {
      // The Huge preset's real grid (615×461) is below the activation gate: measured macro work on
      // the real map is 6–9× the fine search, so no preset may pay for a corridor that cannot certify.
      const grid = gridOf(615, 461, () => false);
      const result = runQuote(grid, { x: 20, y: 20 }, { x: 220, y: 220 });
      expect(result.status).toBe('priced');
      expect(getCurrentPathfinderTickCounters().portalChunks).toBe(0);
      expect(getCurrentPathfinderTickCounters().portalRoutes).toBe(0);
    } finally {
      setPathfindingMetricsEnabled(false);
      resetPathGridCaches();
    }
  });

  it('drops the hierarchy with the replaced grid generation', () => {
    setPortalRouteForced(true);
    resetPathGridCaches();
    try {
      const open = gridOf(48, 48, () => false);
      expect(runQuote(open, { x: 4, y: 24 }, { x: 44, y: 24 }).status).toBe('priced');
      // A new grid object with a wall forces a fresh graph; the old corridor cannot be reused.
      const walled = gridOf(48, 48, (x, y) => x === 24 && y !== 47);
      const result = runQuote(walled, { x: 4, y: 24 }, { x: 44, y: 24 });
      expect(result.status).toBe('priced');
      const reference = findRouteCost(gridOf(48, 48, (x, y) => x === 24 && y !== 47), 4, 24, 44, 24, MAX_NODES);
      expect(result.quote.status === 'priced' ? result.quote.costTiles : null).toBeCloseTo(reference!, 6);
    } finally {
      setPortalRouteForced(false);
      resetPathGridCaches();
    }
  });
});
