import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  advanceNavigationTick,
  beginNavigationTick,
  endNavigationTick,
  findRouteCost,
  getCurrentPathGrid,
  getNavigationPendingJobCount,
  getNavigationQuote,
  getNavigationTickWorkUsed,
  resetPathGridCaches,
  setCurrentPathMap,
  setNavigationTickNodeAllowanceForTests,
  steerWithPath,
  type PathGrid,
} from '../src/game/pathfinding';
import { getPerformanceSnapshot, setPerformanceProfilingEnabled } from '../src/game/performanceProfiler';
import {
  getCurrentPathfinderTickCounters,
  resetPathfinderTickMetrics,
  setPathfindingMetricsEnabled,
} from '../src/game/pathfindingMetrics';
import { BuildingType, PATH_CELL, TerrainType } from '../src/game/gameTypes';
import { finishedBuilding, human } from '../src/test/factories';
import { testWorldMap } from '../src/test/worldMapFixtures';

const TICK_ALLOWANCE = 12000;
const center = (tile: number) => (tile + 0.5) * PATH_CELL;
const START = { x: 10, y: 150 };
const GOALS = [{ x: 290, y: 150 }, { x: 290, y: 180 }, { x: 290, y: 210 }];

/**
 * 300×300 map with one vertical wall whose only gap sits at the far south row: the exact route is
 * ~60,000 expansions, several ticks of allowance and comfortably under the complexity ceiling.
 */
function walledGrid(): PathGrid {
  const side = 300;
  const blocked = new Uint8Array(side * side);
  for (let y = 0; y < side - 1; y++) blocked[y * side + 150] = 1;
  return { cols: side, rows: side, blocked };
}

/** 30×30 map with a sealed room around (5,5), so the outside can never be reached. */
function sealedRoomGrid(): PathGrid {
  const side = 30;
  const blocked = new Uint8Array(side * side);
  for (let y = 3; y <= 7; y++) {
    for (let x = 3; x <= 7; x++) {
      const edge = x === 3 || x === 7 || y === 3 || y === 7;
      if (edge) blocked[y * side + x] = 1;
    }
  }
  return { cols: side, rows: side, blocked };
}

/** The route this fixture prices in one synchronous run — the workload one tick must not swallow. */
function referenceSearch(): { cost: number | null; nodes: number } {
  setPathfindingMetricsEnabled(true);
  resetPathfinderTickMetrics();
  const cost = findRouteCost(walledGrid(), START.x, START.y, GOALS[0].x, GOALS[0].y, 131072);
  const nodes = getCurrentPathfinderTickCounters().nodesExpanded;
  setPathfindingMetricsEnabled(false);
  return { cost, nodes };
}

beforeEach(() => setNavigationTickNodeAllowanceForTests(TICK_ALLOWANCE));
afterEach(() => setNavigationTickNodeAllowanceForTests(0));

describe('one bounded navigation allowance per tick', () => {
  it('bounds each tick and resumes the same search to the exact sync verdict', () => {
    resetPathGridCaches();
    const reference = referenceSearch();
    expect(reference.cost).not.toBeNull();
    // Precondition: this route genuinely costs more than a single tick's allowance.
    expect(reference.nodes).toBeGreaterThan(TICK_ALLOWANCE);
    const grid = walledGrid();

    beginNavigationTick(1);
    try {
      let status = getNavigationQuote(grid, START, GOALS[0], { maxNodes: 1000 }).status;
      expect(status).toBe('pending');
      let ticks = 0;
      while (status === 'pending' && ticks < 60) {
        beginNavigationTick(ticks + 2);
        advanceNavigationTick();
        expect(getNavigationTickWorkUsed()).toBeLessThanOrEqual(TICK_ALLOWANCE);
        ticks++;
        status = getNavigationQuote(grid, START, GOALS[0], { maxNodes: 1000 }).status;
      }
      // The search needed more than one bounded slice, and resuming it reached the real verdict.
      expect(ticks).toBeGreaterThan(1);
      expect(status).toBe('priced');
      const quote = getNavigationQuote(grid, START, GOALS[0], { maxNodes: 1000 });
      expect(quote.status === 'priced' ? quote.costTiles : null).toBeCloseTo(reference.cost!, 5);
    } finally {
      endNavigationTick();
      resetPathGridCaches();
    }
  });

  it('shares one job for identical requests and reports pending, never unreachable', () => {
    resetPathGridCaches();
    const grid = walledGrid();
    beginNavigationTick(1);
    try {
      const first = getNavigationQuote(grid, START, GOALS[0], { maxNodes: 1000 });
      const second = getNavigationQuote(grid, START, GOALS[0], { maxNodes: 1000 });
      expect(first.status).toBe('pending');
      expect(second.status).toBe('pending');
      expect(getNavigationPendingJobCount()).toBe(1);
      // A different long route keeps its own job; identical requests above shared the first one.
      getNavigationQuote(grid, START, { x: 290, y: 250 }, { maxNodes: 1000 });
      expect(getNavigationPendingJobCount()).toBe(2);
    } finally {
      endNavigationTick();
      resetPathGridCaches();
    }
  });

  it('serves several concurrent requests inside the same allowance and completes them all', () => {
    resetPathGridCaches();
    const grid = walledGrid();
    beginNavigationTick(1);
    try {
      for (const goal of GOALS) {
        expect(getNavigationQuote(grid, START, goal, { maxNodes: 1000 }).status).toBe('pending');
      }
      expect(getNavigationPendingJobCount()).toBe(3);
      let pending = 3;
      for (let tick = 0; tick < 90 && pending > 0; tick++) {
        beginNavigationTick(tick + 2);
        advanceNavigationTick();
        expect(getNavigationTickWorkUsed()).toBeLessThanOrEqual(TICK_ALLOWANCE);
        pending = GOALS.filter((goal) =>
          getNavigationQuote(grid, START, goal, { maxNodes: 1000 }).status === 'pending').length;
      }
      expect(pending).toBe(0);
      for (const goal of GOALS) {
        expect(getNavigationQuote(grid, START, goal, { maxNodes: 1000 }).status).toBe('priced');
      }
    } finally {
      endNavigationTick();
      resetPathGridCaches();
    }
  });

  it('bounds admission during a burst and keeps room for actual movement', () => {
    resetPathGridCaches();
    setNavigationTickNodeAllowanceForTests(1);
    const grid = walledGrid();
    beginNavigationTick(1);
    try {
      for (let i = 0; i < 280; i++) {
        const quote = getNavigationQuote(grid, START, { x: 290, y: i }, { maxNodes: 1000 });
        expect(quote.status).toBe('pending');
      }
      expect(getNavigationPendingJobCount()).toBe(200);
      for (let i = 0; i < 100; i++) {
        getNavigationQuote(grid, { x: 9, y: 150 }, { x: 290, y: i }, { maxNodes: 1000, movement: true });
      }
      expect(getNavigationPendingJobCount()).toBe(224);
      for (let i = 0; i < 100; i++) {
        getNavigationQuote(grid, { x: 8, y: 150 }, { x: 290, y: i }, { maxNodes: 1000, movement: true, commute: true });
      }
      expect(getNavigationPendingJobCount()).toBe(256);
      // The next tick neither drops nor restarts still-live work just to enforce a late cap.
      endNavigationTick();
      beginNavigationTick(2);
      expect(getNavigationPendingJobCount()).toBe(256);
      advanceNavigationTick();
      expect(getNavigationTickWorkUsed()).toBeLessThanOrEqual(1);
    } finally {
      endNavigationTick();
      resetPathGridCaches();
    }
  });

  it('frees an abandoned unstarted walk without discarding a live search frontier', () => {
    resetPathGridCaches();
    setNavigationTickNodeAllowanceForTests(1);
    const grid = walledGrid();
    const walk = { maxNodes: 1000, movement: true };
    const nearby = { x: 28, y: 150 };
    beginNavigationTick(1);
    try {
      // The short walk spends its first node immediately. The long one has no workspace yet.
      expect(getNavigationQuote(grid, START, nearby, walk).status).toBe('pending');
      expect(getNavigationTickWorkUsed()).toBe(1);
      expect(getNavigationQuote(grid, START, GOALS[0], walk).status).toBe('pending');
      expect(getNavigationPendingJobCount()).toBe(2);
      endNavigationTick();

      beginNavigationTick(6);
      expect(getNavigationPendingJobCount()).toBe(1);
      setNavigationTickNodeAllowanceForTests(64);
      advanceNavigationTick();
      expect(getNavigationQuote(grid, START, nearby, { maxNodes: 0 }).status).toBe('priced');
      expect(getNavigationQuote(grid, START, GOALS[0], { maxNodes: 0 }).status).toBe('pending');
    } finally {
      endNavigationTick();
      resetPathGridCaches();
    }
  });

  it('gives a freed admission slot to a deferred walker before new movement demand', () => {
    resetPathGridCaches();
    setNavigationTickNodeAllowanceForTests(1);
    const grid = walledGrid();
    const walk = { maxNodes: 1000, movement: true };
    const previous = { x: 12, y: 151 };
    const newcomer = { x: 13, y: 151 };
    beginNavigationTick(1);
    try {
      for (let i = 0; i < 200; i++) getNavigationQuote(grid, START, { x: 290, y: i }, { maxNodes: 1000 });
      for (let i = 0; i < 23; i++) getNavigationQuote(grid, { x: 9, y: 150 }, { x: 290, y: i }, walk);
      const short = { x: 12, y: 150 };
      getNavigationQuote(grid, START, short, walk);
      expect(getNavigationPendingJobCount()).toBe(224);
      expect(getNavigationQuote(grid, START, previous, walk).status).toBe('pending');
      setNavigationTickNodeAllowanceForTests(12);
      advanceNavigationTick();
      expect(getNavigationQuote(grid, START, short, { maxNodes: 0 }).status).toBe('priced');
      expect(getNavigationPendingJobCount()).toBe(223);
      endNavigationTick();

      setNavigationTickNodeAllowanceForTests(4096);
      beginNavigationTick(2);
      expect(getNavigationQuote(grid, START, newcomer, walk).status).toBe('pending');
      advanceNavigationTick();
      expect(getNavigationQuote(grid, START, previous, { maxNodes: 0 }).status).toBe('priced');
      expect(getNavigationQuote(grid, START, newcomer, { maxNodes: 0 }).status).toBe('pending');
      expect(getNavigationTickWorkUsed()).toBeLessThanOrEqual(4096);
    } finally {
      endNavigationTick();
      resetPathGridCaches();
    }
  });

  it('serves a short movement request before older long background quotes without exceeding the budget', () => {
    resetPathGridCaches();
    const grid = walledGrid();
    setNavigationTickNodeAllowanceForTests(1);
    beginNavigationTick(1);
    try {
      for (const goal of GOALS) getNavigationQuote(grid, START, goal, { maxNodes: 1000 });
      const nearby = { x: 12, y: 150 };
      expect(getNavigationQuote(grid, START, nearby, { maxNodes: 1000, movement: true }).status).toBe('pending');
      endNavigationTick();
      setNavigationTickNodeAllowanceForTests(30);
      beginNavigationTick(2);
      advanceNavigationTick();
      expect(getNavigationTickWorkUsed()).toBeLessThanOrEqual(30);
      // Read published prices without admitting any new work.
      expect(getNavigationQuote(grid, START, nearby, { maxNodes: 0 }).status).toBe('priced');
      expect(getNavigationQuote(grid, START, GOALS[0], { maxNodes: 0 }).status).toBe('pending');
    } finally {
      endNavigationTick();
      resetPathGridCaches();
    }
  });

  it('keeps an accepted safe walk after a distant road changes the grid on the same map', () => {
    const map = testWorldMap({
      tilesX: 36, tilesY: 26, seed: 4142,
      tileType: (x, y) => (x === 16 && y < 16 ? TerrainType.River : undefined),
    });
    resetPathGridCaches();
    setCurrentPathMap(map, []);
    const before = getCurrentPathGrid();
    const walker = human(41, { x: center(6), y: center(10) });
    const targetX = center(25);
    const targetY = center(10);
    expect(steerWithPath(walker, targetX, targetY, 2, 'safe-live-walk')).toBe('path');
    setCurrentPathMap(map, [finishedBuilding(99, BuildingType.Road, { x: center(4), y: center(4) })]);
    expect(getCurrentPathGrid()).not.toBe(before);
    setNavigationTickNodeAllowanceForTests(1);
    beginNavigationTick(1);
    try {
      expect(steerWithPath(walker, targetX, targetY, 2, 'safe-live-walk')).toBe('path');
      expect(getNavigationTickWorkUsed()).toBe(0);
    } finally {
      endNavigationTick();
      resetPathGridCaches();
    }
  });

  it('holds a walker still while its route is pending, then steers the finished route', () => {
    const map = testWorldMap({
      tilesX: 240, tilesY: 240, seed: 2723,
      tileType: (x, y) => (x === 120 && y !== 239 ? TerrainType.River : undefined),
    });
    resetPathGridCaches();
    setCurrentPathMap(map, []);
    beginNavigationTick(1);
    try {
      const walker = human(41, { x: center(210), y: center(100) });
      const goalX = center(30);
      const goalY = center(100);
      let verdict = steerWithPath(walker, goalX, goalY, 2, 'tick-budget');
      expect(verdict).toBe('pending');
      expect(walker.vx).toBe(0);
      expect(walker.vy).toBe(0);
      for (let tick = 0; tick < 40 && verdict !== 'path'; tick++) {
        beginNavigationTick(tick + 2);
        advanceNavigationTick();
        verdict = steerWithPath(walker, goalX, goalY, 2, 'tick-budget');
      }
      expect(verdict).toBe('path');
      expect(Math.hypot(walker.vx, walker.vy)).toBeGreaterThan(0);
    } finally {
      endNavigationTick();
      setCurrentPathMap(null);
      resetPathGridCaches();
    }
  });

  it('reports a definitively sealed goal as unreachable, never pending', () => {
    resetPathGridCaches();
    const grid = sealedRoomGrid();
    beginNavigationTick(1);
    try {
      let status = getNavigationQuote(grid, { x: 5, y: 5 }, { x: 25, y: 25 }, { maxNodes: 1000 }).status;
      for (let tick = 0; tick < 20 && status === 'pending'; tick++) {
        beginNavigationTick(tick + 2);
        advanceNavigationTick();
        status = getNavigationQuote(grid, { x: 5, y: 5 }, { x: 25, y: 25 }, { maxNodes: 1000 }).status;
      }
      expect(status).toBe('unreachable');
    } finally {
      endNavigationTick();
      resetPathGridCaches();
    }
  });

  it('reuses workspaces across a map-size change instead of stalling every job', () => {
    const mapA = testWorldMap({
      tilesX: 240, tilesY: 240, seed: 2811,
      tileType: (x, y) => (x === 120 && y !== 239 ? TerrainType.River : undefined),
    });
    const mapB = testWorldMap({
      tilesX: 160, tilesY: 160, seed: 2812,
      tileType: (x, y) => (x === 80 && y !== 159 ? TerrainType.River : undefined),
    });
    resetPathGridCaches();
    setCurrentPathMap(mapA, []);
    beginNavigationTick(1);
    try {
      // Six concurrent long routes take every private workspace the pool may keep.
      const goals = [{ x: 230, y: 60 }, { x: 230, y: 80 }, { x: 230, y: 100 },
        { x: 230, y: 120 }, { x: 230, y: 140 }, { x: 230, y: 160 }];
      for (const goal of goals) {
        getNavigationQuote(getCurrentPathGrid()!, { x: 10, y: 100 }, goal, { maxNodes: 1000 });
      }
      advanceNavigationTick();
      expect(getNavigationPendingJobCount()).toBe(6);

      // A different-sized map releases those workspaces and then asks for its own.
      setCurrentPathMap(mapB, []);
      expect(getNavigationPendingJobCount()).toBe(0);
      const gridB = getCurrentPathGrid()!;
      let status = getNavigationQuote(gridB, { x: 10, y: 80 }, { x: 40, y: 80 }, { maxNodes: 1000 }).status;
      for (let tick = 0; tick < 5 && status === 'pending'; tick++) {
        beginNavigationTick(tick + 2);
        advanceNavigationTick();
        status = getNavigationQuote(gridB, { x: 10, y: 80 }, { x: 40, y: 80 }, { maxNodes: 1000 }).status;
      }
      expect(status).toBe('priced');
    } finally {
      endNavigationTick();
      setCurrentPathMap(null);
      resetPathGridCaches();
    }
  });

  it('charges the expansions of a search that finishes inside one slice', () => {
    setPathfindingMetricsEnabled(true);
    resetPathfinderTickMetrics();
    resetPathGridCaches();
    const side = 30;
    const blocked = new Uint8Array(side * side);
    // Wall with a gap two rows below the trip, so the route detours but stays cheap.
    for (let y = 0; y <= 12; y++) blocked[y * side + 15] = 1;
    const grid: PathGrid = { cols: side, rows: side, blocked };
    beginNavigationTick(1);
    try {
      const quote = getNavigationQuote(grid, { x: 4, y: 4 }, { x: 24, y: 10 }, { maxNodes: 1000 });
      expect(quote.status).toBe('priced');
      // The whole search finished inside its first slice; its expansions are still charged.
      expect(getNavigationTickWorkUsed()).toBeGreaterThan(0);
      expect(getCurrentPathfinderTickCounters().navigationNodes).toBe(getNavigationTickWorkUsed());
    } finally {
      endNavigationTick();
      setPathfindingMetricsEnabled(false);
      resetPathGridCaches();
    }
  });

  it('drops queued work when the world grid is replaced', () => {
    resetPathGridCaches();
    const grid = walledGrid();
    beginNavigationTick(1);
    try {
      getNavigationQuote(grid, START, GOALS[0], { maxNodes: 1000 });
      expect(getNavigationPendingJobCount()).toBe(1);
      resetPathGridCaches();
      expect(getNavigationPendingJobCount()).toBe(0);
    } finally {
      endNavigationTick();
      resetPathGridCaches();
    }
  });

  it('scales the tick allowance from the measurement seam and restores the constant', () => {
    resetPathGridCaches();
    const grid = walledGrid();
    setNavigationTickNodeAllowanceForTests(2000);
    beginNavigationTick(1);
    try {
      expect(getNavigationQuote(grid, START, GOALS[0], { maxNodes: 1000 }).status).toBe('pending');
      advanceNavigationTick();
      expect(getNavigationTickWorkUsed()).toBeGreaterThan(0);
      expect(getNavigationTickWorkUsed()).toBeLessThanOrEqual(2000);
    } finally {
      endNavigationTick();
      setNavigationTickNodeAllowanceForTests(0);
      resetPathGridCaches();
    }
  });

  it('records the ledger wall time as one nav.ledger row per tick', () => {
    resetPathGridCaches();
    const grid = walledGrid();
    setPerformanceProfilingEnabled(true);
    try {
      beginNavigationTick(1);
      try {
        getNavigationQuote(grid, START, GOALS[0], { maxNodes: 1000 });
        advanceNavigationTick();
      } finally {
        endNavigationTick();
      }
      const ledger = getPerformanceSnapshot().sections.find((s) => s.name === 'nav.ledger');
      expect(ledger?.calls).toBe(1);
      expect(ledger?.totalMs).toBeGreaterThan(0);
    } finally {
      setPerformanceProfilingEnabled(false);
      resetPathGridCaches();
    }
  });
});
