import { describe, expect, it } from 'vitest';
import { findPath, findRouteCost, getCurrentPathGrid, getNavigationQuote, hasUnreachableWalkTarget, lineCrossesBlocked, resetPathGridCaches, setCurrentPathMap, steerWithPath } from '../src/game/pathfinding';
import { getCurrentPathfinderTickCounters, resetPathfinderSession, setPathfindingMetricsEnabled } from '../src/game/pathfindingMetrics';
import { BuildingType, PATH_CELL } from '../src/game/gameTypes';
import { building, human } from '../src/test/factories';
import { testWorldMap } from '../src/test/worldMapFixtures';
import type { PathGrid } from '../src/game/pathfinding';

const GRID_SIDE = 400;
const START_X = 20;
const START_Y = 100;
const TARGET_X = 380;
const TARGET_Y = 100;
const OBSTACLE_X = 22;
const OBSTACLE_Y = 100;

describe('road-aware search budgets', () => {
  it('distinguishes a stopped unresolved walker from a definitive blocked route', () => {
    resetPathGridCaches();
    const side = 300;
    const grid: PathGrid = {
      cols: side, rows: side, blocked: new Uint8Array(side * side),
      road: new Uint8Array(side * side),
    };
    grid.road![0] = 1;
    for (let y = 0; y < 200; y++) grid.blocked[y * side + 150] = 1;
    const walker = human(1, { x: 205, y: 205, vx: 4, vy: 0 });
    const targetX = 2805;
    const targetY = 205;
    const key = 'pending-detour';
    const result = steerWithPath(walker, targetX, targetY, 6, key, grid);
    // This fixture's exact search is expensive; either a legal route already
    // exists under the distance budget or the explicitly unresolved leg stops.
    expect(['pending', 'path']).toContain(result);
    expect(hasUnreachableWalkTarget(walker, targetX, targetY, key, grid)).toBe(false);
    if (result === 'pending') {
      expect(walker.vx).toBe(0);
      expect(walker.vy).toBe(0);
      expect(steerWithPath(walker, targetX, targetY, 6, key, grid)).toBe('pending');
    }
    const disconnected: PathGrid = { cols: 12, rows: 12, blocked: new Uint8Array(144) };
    for (let y = 0; y < 12; y++) disconnected.blocked[y * 12 + 6] = 1;
    const stopped = human(2, { x: 25, y: 25, vx: 4, vy: 0 });
    expect(steerWithPath(stopped, 95, 25, 6, 'unreachable', disconnected)).toBe('blocked');
    expect(hasUnreachableWalkTarget(stopped, 95, 25, 'unreachable', disconnected)).toBe(true);
    expect(stopped.vx).toBe(0);
  });

  it('treats a zero-node absent same-tile quote as observation only', () => {
    resetPathGridCaches();
    const grid: PathGrid = { cols: 3, rows: 3, blocked: new Uint8Array(9) };
    const point = { x: 1, y: 1 };
    expect(getNavigationQuote(grid, point, point, { maxNodes: 0 }))
      .toEqual({ status: 'pending', reason: 'search-budget' });
    const priced = getNavigationQuote(grid, point, point, { maxNodes: 1 });
    expect(priced.status).toBe('priced');
    expect(getNavigationQuote(grid, point, point, { maxNodes: 0 })).toBe(priced);
  });

  it('keeps bounded movement reachable with an unrelated road tile', () => {
    const grid: PathGrid = {
      cols: GRID_SIDE,
      rows: GRID_SIDE,
      blocked: new Uint8Array(GRID_SIDE * GRID_SIDE),
      road: new Uint8Array(GRID_SIDE * GRID_SIDE),
    };
    grid.road![0] = 1;
    grid.blocked[OBSTACLE_Y * GRID_SIDE + OBSTACLE_X] = 1;

    const path = findPath(grid, START_X, START_Y, TARGET_X, TARGET_Y);
    expect(path).not.toBeNull();
    expect(path?.[0]).toEqual({ x: START_X, y: START_Y });
    expect(path?.at(-1)).toEqual({ x: TARGET_X, y: TARGET_Y });
    expect(path?.some(({ x, y }) => x === OBSTACLE_X && y === OBSTACLE_Y)).toBe(false);
    // Use an intentionally impossible one-node budget to establish the contract.
    // Whether a 6,000-node search succeeds is a property of the map and cache,
    // never a cross-runtime invariant for this independent path test.
    resetPathGridCaches();
    expect(getNavigationQuote(grid, { x: START_X, y: START_Y },
      { x: TARGET_X, y: TARGET_Y }, { maxNodes: 1 }).status).toBe('pending');
    expect(findRouteCost(grid, START_X, START_Y, TARGET_X, TARGET_Y, 131_072)).not.toBeNull();
  });

  it('still steers with a bounded fallback when a distant road exhausts the shared quote', () => {
    const map = testWorldMap({ tilesX: GRID_SIDE, tilesY: GRID_SIDE, seed: 7001 });
    const road = building(1, BuildingType.Road, { x: 5, y: 5, width: 10, height: 10 });
    const wall = building(2, BuildingType.Wall, {
      x: (OBSTACLE_X + 0.5) * PATH_CELL,
      y: (OBSTACLE_Y + 0.5) * PATH_CELL, width: 10, height: 10,
    });
    setCurrentPathMap(map, [road, wall]);
    try {
      const grid = getCurrentPathGrid()!;
      const walker = human(9, {
        x: (START_X + 0.5) * PATH_CELL, y: (START_Y + 0.5) * PATH_CELL,
      });
      const targetX = (TARGET_X + 0.5) * PATH_CELL;
      const targetY = (TARGET_Y + 0.5) * PATH_CELL;
      // A deliberately long 360-tile detour creates a wide margin over the
      // 6,000-node discounted A* cap while the directer movement heuristic
      // still finds the route within its own bounded budget.
      expect(lineCrossesBlocked(grid, walker.x, walker.y, targetX, targetY)).toBe(true);
      resetPathfinderSession();
      setPathfindingMetricsEnabled(true);
      try {
        const shared = getNavigationQuote(grid, { x: START_X, y: START_Y },
          { x: TARGET_X, y: TARGET_Y }, { maxNodes: 6000 });
        expect(shared.status).toBe('pending');
        // The steering owner must not cache 'pending' as a blocked destination.
        expect(steerWithPath(walker, targetX, targetY, 6, 'road-budget-walker')).toBe('path');
        expect(Number.isFinite(walker.vx + walker.vy)).toBe(true);
        expect(Math.hypot(walker.vx, walker.vy)).toBeGreaterThan(0);
        const counters = getCurrentPathfinderTickCounters();
        expect(counters.maxNodesExceeded).toBeGreaterThan(0);
        expect(counters.pathsFound).toBeGreaterThan(0);
      } finally {
        setPathfindingMetricsEnabled(false);
      }
    } finally {
      setCurrentPathMap(null);
    }
  });

  it('routes a long detour under the default budget instead of leaving it pending', () => {
    // A wall forces a ~360-tile detour and one road tile discounts the admissible heuristic, which
    // widens the search past the old flat 12,000-node cap. A capped search froze trade caravans at
    // their own market door, so the default budget follows the trip length.
    const side = 300;
    const grid: PathGrid = {
      cols: side,
      rows: side,
      blocked: new Uint8Array(side * side),
      road: new Uint8Array(side * side),
    };
    grid.road![0] = 1;
    for (let y = 0; y < 200; y++) grid.blocked[y * side + 150] = 1;

    expect(findPath(grid, 20, 20, 280, 20, 12_000)).toBeNull();
    const path = findPath(grid, 20, 20, 280, 20);
    expect(path?.[0]).toEqual({ x: 20, y: 20 });
    expect(path?.at(-1)).toEqual({ x: 280, y: 20 });
    expect(path!.length).toBeGreaterThan(300);
  });
});
