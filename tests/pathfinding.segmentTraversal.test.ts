import { describe, expect, it } from 'vitest';
import {
  findPath, findRouteCostOutcome, getNavigationQuote, getPathGrid, getRouteBlockReason, getRouteObstruction, isWalkStepAllowed,
  lineCrossesBlocked, nearestWalkableWorldPoint, resetPathGridCaches, setCurrentPathMap,
  steerWithPath, type PathGrid,
} from '../src/game/pathfinding';
import { getCurrentPathfinderTickCounters, isPathfindingMetricsEnabled, resetPathfinderTickMetrics, setPathfindingMetricsEnabled } from '../src/game/pathfindingMetrics';
import { applyHumanWalkStep } from '../src/game/simulation/humanMovement';
import { BuildingType, PATH_CELL, TerrainType } from '../src/game/gameTypes';
import { building, human } from '../src/test/factories';
import { testWorldMap } from '../src/test/worldMapFixtures';

function grid(cols: number, rows: number): PathGrid {
  return { cols, rows, blocked: new Uint8Array(cols * rows), elevation: new Float32Array(cols * rows) };
}

const center = (tile: number) => (tile + 0.5) * PATH_CELL;

describe('one authoritative movement walkability verdict', () => {
  it('preserves same-cell stand, step and extra-blocker verdicts', () => {
    const g = grid(3, 3);
    const x = center(1), y = center(1);
    expect(lineCrossesBlocked(g, x, y, x + 1, y)).toBe(false);
    expect(isWalkStepAllowed(x, y, x + 1, y, g)).toBe(true);
    g.blocked[4] = 1;
    expect(lineCrossesBlocked(g, x, y, x + 1, y)).toBe(true);
    expect(isWalkStepAllowed(x, y, x + 1, y, g)).toBe(true);
    expect(isWalkStepAllowed(x, y, x + 1, y, g, () => true)).toBe(true);
    expect(isWalkStepAllowed(-2, y, -1, y, g)).toBe(false);
    expect(lineCrossesBlocked(g, NaN, y, x, y)).toBe(true);
  });

  it('does not skip a one-tile obstruction on a very long physical step', () => {
    const g = grid(300, 4);
    g.blocked[1 * g.cols + 151] = 1;
    const fromX = center(1), toX = center(298), y = center(1);
    expect(lineCrossesBlocked(g, fromX, y, toX, y)).toBe(true);
    expect(isWalkStepAllowed(fromX, y, toX, y, g)).toBe(false);
    expect(isWalkStepAllowed(fromX, center(2), toX, center(2), g)).toBe(true);
  });

  it('names the obstacle class behind a detour', () => {
    const river = testWorldMap({
      tilesX: 16, tilesY: 12, seed: 2725,
      tileType: (x) => (x === 7 ? TerrainType.River : undefined),
    });
    expect(getRouteBlockReason(river, [], { x: center(4), y: center(4) }, { x: center(10), y: center(4) }))
      .toBe('terrain');
    expect(getRouteBlockReason(river, [], { x: center(4), y: center(4) }, { x: center(6), y: center(4) }))
      .toBeNull();

    const open = testWorldMap({ tilesX: 16, tilesY: 12, seed: 2726 });
    const wall = building(2727, BuildingType.Wall, {
      x: center(7), y: center(4), width: PATH_CELL, height: PATH_CELL, completed: true,
    });
    expect(getRouteBlockReason(open, [wall], { x: center(4), y: center(4) }, { x: center(10), y: center(4) }))
      .toBe('structure');
  });

  it('walks a one-tile passage without letting the route skim its walls', () => {
    const g = grid(9, 3);
    // Blocked rows above and below leave row 1 as a one-tile passage.
    for (let x = 0; x < 9; x++) {
      g.blocked[0 * g.cols + x] = 1;
      g.blocked[2 * g.cols + x] = 1;
    }
    // The passage centreline keeps half a tile from both walls: the body fits with one pixel spare.
    expect(lineCrossesBlocked(g, center(0), center(1), center(8), center(1))).toBe(false);
    const route = findPath(g, 0, 1, 8, 1);
    expect(route).not.toBeNull();
    expect(route!.every((tile) => tile.y === 1)).toBe(true);
  });

  it('keeps a route a body radius off a wall it would otherwise skim', () => {
    const g = grid(12, 2);
    // One wall tile in the lower row: a shallow chord from (0, 0) to (10, 1) grazes its top edge.
    g.blocked[1 * g.cols + 5] = 1;
    const route = findPath(g, 0, 0, 10, 1);
    expect(route).not.toBeNull();
    const left = 5 * PATH_CELL;
    const top = 1 * PATH_CELL;
    const clearance = (x: number, y: number) => Math.hypot(
      Math.max(left - x, 0, x - (left + PATH_CELL)),
      Math.max(top - y, 0, y - (top + PATH_CELL)),
    );
    for (let i = 1; i < route!.length; i++) {
      const a = route![i - 1];
      const b = route![i];
      for (let t = 0; t <= 1.0001; t += 0.05) {
        const x = (a.x + 0.5 + (b.x - a.x) * t) * PATH_CELL;
        const y = (a.y + 0.5 + (b.y - a.y) * t) * PATH_CELL;
        expect(clearance(x, y), `leg ${i - 1}->${i}`).toBeGreaterThanOrEqual(PATH_CELL / 2 - 1);
      }
    }
  });

  it('agrees with route checks on blocked diagonal corners', () => {
    const g = grid(5, 5);
    g.blocked[1 * g.cols + 2] = 1;
    g.blocked[2 * g.cols + 1] = 1;
    expect(lineCrossesBlocked(g, center(1), center(1), center(2), center(2))).toBe(true);
    expect(isWalkStepAllowed(center(1), center(1), center(2), center(2), g)).toBe(false);
  });

  it('rejects the 2x2 cliff-corner shortcut in movement, A* and commute quotes', () => {
    const g = grid(2, 2);
    // Rows: [0, 40] / [40, 0]. Both endpoints match, but neither adjacent
    // cardinal tile is reachable; jumping across the corner strands walkers.
    g.elevation!.set([0, 40, 40, 0]);
    const start = { x: 0, y: 0 };
    const goal = { x: 1, y: 1 };
    expect(isWalkStepAllowed(center(0), center(0), center(1), center(1), g)).toBe(false);
    expect(lineCrossesBlocked(g, center(0), center(0), center(1), center(1))).toBe(true);
    expect(findPath(g, 0, 0, 1, 1)).toBeNull();
    expect(getNavigationQuote(g, start, goal, { maxNodes: 100 })).toEqual({ status: 'unreachable' });
  });

  it('detours around one steep orthogonal corner instead of taking its diagonal', () => {
    const g = grid(2, 2);
    // This time the upper horizontal neighbour is legal, so the route detours
    // via (1, 0) instead of attempting a diagonal over the steep (0, 1) corner.
    g.elevation!.set([0, 0, 40, 0]);
    expect(isWalkStepAllowed(center(0), center(0), center(1), center(1), g)).toBe(false);
    expect(findPath(g, 0, 0, 1, 1)).toEqual([
      { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 },
    ]);
    const quote = getNavigationQuote(g, { x: 0, y: 0 }, { x: 1, y: 1 }, { maxNodes: 100 });
    expect(quote.status).toBe('priced');
    if (quote.status === 'priced') {
      expect(quote.tiles).toEqual([
        { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 },
      ]);
    }
  });

  it('uses the identical elevation limit for physical steps and direct route checks', () => {
    const g = grid(3, 1);
    g.elevation![0] = 0;
    g.elevation![1] = 33;
    expect(lineCrossesBlocked(g, center(0), center(0), center(1), center(0))).toBe(true);
    expect(isWalkStepAllowed(center(0), center(0), center(1), center(0), g)).toBe(false);
    g.elevation![1] = 32;
    expect(isWalkStepAllowed(center(0), center(0), center(1), center(0), g)).toBe(true);
  });

  it('lets an already-blocked walker escape but not cross another blocked tile', () => {
    const g = grid(4, 3);
    g.blocked[1 * g.cols + 0] = 1;
    g.blocked[1 * g.cols + 2] = 1;
    expect(isWalkStepAllowed(center(0), center(1), center(1), center(1), g)).toBe(true);
    expect(isWalkStepAllowed(center(0), center(1), center(3), center(1), g)).toBe(false);
    expect(lineCrossesBlocked(g, center(0), center(1), center(1), center(1))).toBe(true);
  });

  it('prices a valid same-tile route at zero rather than as unreachable', () => {
    const g = grid(3, 3);
    expect(findRouteCostOutcome(g, 1, 1, 1, 1, 0))
      .toEqual({ cost: 0, budgetExhausted: false });
    g.blocked[1 * g.cols + 1] = 1;
    expect(findRouteCostOutcome(g, 1, 1, 1, 1, 0).cost).toBeNull();
  });

  it('snaps blocked A* endpoints farther than three tiles to the nearest open tile', () => {
    const g = grid(16, 16);
    g.blocked.fill(1);
    for (let x = 9; x <= 13; x++) g.blocked[9 * g.cols + x] = 0;
    const route = findPath(g, 5, 5, 13, 9);
    expect(route?.[0]).toEqual({ x: 9, y: 9 });
    expect(route?.at(-1)).toEqual({ x: 13, y: 9 });
  });

  it('chooses the physically closest tile even when it lies in a later square ring', () => {
    const map = testWorldMap({
      tilesX: 12, tilesY: 12, seed: 2711,
      tileType: (x, y) => (x === 4 && y === 4) || (x === 7 && y === 5)
        ? undefined : TerrainType.River,
    });
    expect(nearestWalkableWorldPoint(map, [], 5.99 * PATH_CELL, 5.99 * PATH_CELL))
      .toEqual({ x: center(7), y: center(5) });
  });

  it('proves a full-width river disconnect in one exact preview search', () => {
    const map = testWorldMap({
      tilesX: 220, tilesY: 220, seed: 2712,
      tileType: (x) => x === 110 ? TerrainType.River : undefined,
    });
    // The single exact search runs to its complexity ceiling, so a complete legal graph that
    // cannot reach the goal is a proven disconnect, not an exhausted-budget 'pending'.
    expect(getRouteObstruction(map, [],
      { x: center(10), y: center(110) }, { x: center(200), y: center(110) }))
      .toBe('blocked');
  });

  it('reports a proven disconnect as blocked', () => {
    const map = testWorldMap({
      tilesX: 12, tilesY: 12, seed: 2713,
      tileType: (x) => x === 6 ? TerrainType.River : undefined,
    });
    expect(getRouteObstruction(map, [],
      { x: center(2), y: center(6) }, { x: center(9), y: center(6) }))
      .toBe('blocked');
  });

  it('escapes when a blocked origin snaps to the same walkable tile as its destination', () => {
    const g = grid(3, 3);
    g.blocked.fill(1);
    g.blocked[2 * g.cols + 1] = 0;
    expect(findPath(g, 1, 1, 1, 2)).toEqual([{ x: 1, y: 1 }, { x: 1, y: 2 }]);
    expect(isWalkStepAllowed(center(1), center(1), center(1), center(2), g)).toBe(true);
  });

  it('keeps a cheaper slope-avoiding A* path instead of smoothing through costly hills', () => {
    const g = grid(5, 3);
    for (const x of [1, 3]) g.elevation![g.cols + x] = 32;
    const result = findPath(g, 0, 1, 4, 1);
    expect(result).not.toBeNull();
    expect(result!.length).toBeGreaterThan(2);
    expect(result!.some(({ y }) => y !== 1)).toBe(true);
  });

  it('treats bridge entrances as traversable even over a steep riverbed', () => {
    const g = grid(3, 1);
    g.bridge = new Uint8Array([0, 1, 0]);
    g.elevation!.set([70, 0, 70]);
    expect(isWalkStepAllowed(center(0), center(0), center(2), center(0), g)).toBe(true);
    expect(findPath(g, 0, 0, 2, 0)).not.toBeNull();
  });

  it('rejects off-map walking and clamps restored points to walkable map bounds', () => {
    const g = grid(3, 3);
    expect(isWalkStepAllowed(center(0), center(0), -1, center(0), g)).toBe(false);
    expect(isWalkStepAllowed(-1, center(0), center(0), center(0), g)).toBe(false);
    const map = testWorldMap({ tilesX: 3, tilesY: 3, seed: 2714 });
    expect(nearestWalkableWorldPoint(map, [], -5, center(1))).toEqual({ x: 0, y: center(1) });
    expect(nearestWalkableWorldPoint(map, [], NaN, center(1))).toBeNull();
  });

  it('rejects invalid A* coordinates and nonpositive fractional search budgets', () => {
    const g = grid(3, 3);
    expect(findPath(g, NaN, 0, 2, 2)).toBeNull();
    expect(findPath(g, 0.5, 0, 2, 2)).toBeNull();
    expect(getNavigationQuote(g, { x: 0, y: 0 }, { x: 2, y: 2 }, { maxNodes: 0.5 }))
      .toEqual({ status: 'pending', reason: 'search-budget' });
  });

  it('checks only the current leg while continuing an accepted route', () => {
    const map = testWorldMap({
      tilesX: 15, tilesY: 15, seed: 2715,
      tileType: (x, y) => x === 7 && y !== 10 ? TerrainType.River : undefined,
    });
    const wasEnabled = isPathfindingMetricsEnabled();
    resetPathGridCaches();
    setCurrentPathMap(map, []);
    setPathfindingMetricsEnabled(true);
    try {
      const walker = human(2715, { x: center(4), y: center(4) });
      expect(steerWithPath(walker, center(10), center(4), 2, 'cached-leg')).toBe('path');
      resetPathfinderTickMetrics();
      expect(steerWithPath(walker, center(10), center(4), 2, 'cached-leg')).toBe('path');
      expect(getCurrentPathfinderTickCounters().lineChecks).toBe(0);
      expect(getCurrentPathfinderTickCounters().cacheHits).toBe(1);
      walker.x = center(8);
      resetPathfinderTickMetrics();
      expect(steerWithPath(walker, center(10), center(4), 2, 'cached-leg')).toBe('direct');
      expect(getCurrentPathfinderTickCounters().lineChecks).toBeGreaterThan(0);
    } finally {
      resetPathfinderTickMetrics();
      setPathfindingMetricsEnabled(wasEnabled);
      setCurrentPathMap(null);
      resetPathGridCaches();
    }
  });

  it('does not turn a reused cached route into a route through a newly blocked tile', () => {
    const map = testWorldMap({
      tilesX: 15, tilesY: 15, seed: 2715,
      tileType: (x, y) => x === 7 && y !== 10 ? TerrainType.River : undefined,
    });
    resetPathGridCaches();
    setCurrentPathMap(map, []);
    try {
      const walker = human(2715, { x: center(4), y: center(4) });
      expect(steerWithPath(walker, center(10), center(4), 2, 'route-reuse')).toBe('path');
      walker.x = center(8);
      walker.y = center(4);
      // Teleporting to the other side invalidates the old segment and replans;
      // the remaining unobstructed leg should now be traversed directly.
      expect(steerWithPath(walker, center(10), center(4), 2, 'route-reuse')).toBe('direct');
    } finally {
      setCurrentPathMap(null);
      resetPathGridCaches();
    }
  });

  it('keeps full cruise pace before an off-road corner waypoint', () => {
    const map = testWorldMap({
      tilesX: 16, tilesY: 14, seed: 2716,
      tileType: (x, y) => x === 7 && y === 7 ? TerrainType.River : undefined,
    });
    resetPathGridCaches();
    setCurrentPathMap(map, []);
    try {
      const walker = human(2716, { x: center(5), y: center(7) });
      expect(steerWithPath(walker, center(10), center(7), 6, 'offroad-corner')).toBe('path');
      expect(Math.hypot(walker.vx, walker.vy)).toBeCloseTo(6);
    } finally {
      setCurrentPathMap(null);
      resetPathGridCaches();
    }
  });

  it('stands on the walker\'s own bank of a blocked destination', () => {
    // Snapping a blocked goal to the tile nearest the goal centre put an east-bank walker on the
    // west bank, so it crossed the river at a far bridge for a target ten pixels away.
    const map = testWorldMap({
      tilesX: 40, tilesY: 24, seed: 2720,
      tileType: (x, y) => (x === 20 && y !== 22 ? TerrainType.River : undefined),
    });
    resetPathGridCaches();
    setCurrentPathMap(map, []);
    try {
      const walker = human(2720, { x: center(25), y: center(10) });
      let verdict = steerWithPath(walker, center(20), center(10), 2, 'blocked-bank');
      for (let tick = 0; tick < 400 && verdict !== 'blocked'; tick++) {
        applyHumanWalkStep(walker, 1);
        verdict = steerWithPath(walker, center(20), center(10), 2, 'blocked-bank');
      }
      expect(verdict).toBe('blocked');
      expect(Math.floor(walker.x / PATH_CELL), 'never crossed the river').toBeGreaterThan(20);
      expect(Math.floor(walker.y / PATH_CELL)).toBe(10);
    } finally {
      setCurrentPathMap(null);
      resetPathGridCaches();
    }
  });

  it('keeps a blocked destination reachable when its nearest stand tile is sealed off', () => {
    // The stand tile nearest the walker was picked without a connectivity check, so a walkable tile
    // inside a water pocket ended the walk although the same ring held an open approach.
    const sealed = new Set(['9,9', '9,11', '8,10', '10,10']);
    const map = testWorldMap({
      tilesX: 20, tilesY: 20, seed: 2721,
      tileType: (x, y) => (sealed.has(`${x},${y}`) ? TerrainType.River : undefined),
    });
    resetPathGridCaches();
    setCurrentPathMap(map, []);
    try {
      const walker = human(2721, { x: center(2), y: center(8) });
      expect(steerWithPath(walker, center(10), center(10), 2, 'sealed-stand')).toBe('path');
      expect(Math.hypot(walker.vx, walker.vy), 'walker keeps moving').toBeGreaterThan(0);
    } finally {
      setCurrentPathMap(null);
      resetPathGridCaches();
    }
  });

  it('stands on a reachable tile when every nearby stand tile is sealed in a courtyard', () => {
    // Distance-only stand-point selection picked tiles inside the walled courtyard around the goal,
    // so the walk ended even though an open approach existed just outside it.
    const inBlock = (x: number, y: number) => x >= 9 && x <= 15 && y >= 9 && y <= 15;
    const map = testWorldMap({
      tilesX: 24, tilesY: 24, seed: 2722,
      tileType: (x, y) => (inBlock(x, y) && (x === 9 || x === 15 || y === 9 || y === 15 || (x === 12 && y === 12))
        ? TerrainType.River : undefined),
    });
    resetPathGridCaches();
    setCurrentPathMap(map, []);
    try {
      const walker = human(2722, { x: center(2), y: center(12) });
      // The water ring seals the interior, where the nearest stand tiles lie; only the ring outside it routes.
      expect(steerWithPath(walker, center(12), center(12), 2, 'sealed-courtyard')).toBe('path');
      expect(Math.hypot(walker.vx, walker.vy), 'walker keeps moving').toBeGreaterThan(0);
      expect(Math.sign(walker.vx), 'heads toward the reachable west approach').toBe(1);
    } finally {
      setCurrentPathMap(null);
      resetPathGridCaches();
    }
  });

  it('stops at the nearest reachable stand tile instead of a far ring around the goal', () => {
    // Ring-first stand selection committed to the ring beside the goal, so a settler had to walk
    // around the whole walled yard to reach it although a stand tile stood two tiles away.
    const inYardWall = (x: number, y: number) => (x === 18 && y >= 6 && y <= 14)
      || ((y === 6 || y === 14) && x >= 18 && x <= 26);
    const map = testWorldMap({
      tilesX: 30, tilesY: 20, seed: 2723,
      tileType: (x, y) => (inYardWall(x, y) || (x === 20 && y === 10) ? TerrainType.River : undefined),
    });
    resetPathGridCaches();
    setCurrentPathMap(map, []);
    try {
      const walker = human(2723, { x: center(14), y: center(10) });
      let verdict = steerWithPath(walker, center(20), center(10), 2, 'nearest-stand');
      for (let tick = 0; tick < 400 && verdict !== 'blocked'; tick++) {
        applyHumanWalkStep(walker, 1);
        verdict = steerWithPath(walker, center(20), center(10), 2, 'nearest-stand');
      }
      expect(verdict).toBe('blocked');
      expect(Math.floor(walker.x / PATH_CELL), 'stands west of the yard wall').toBeLessThan(18);
      expect(Math.floor(walker.y / PATH_CELL)).toBe(10);
    } finally {
      setCurrentPathMap(null);
      resetPathGridCaches();
    }
  });

  for (const goalBlocked of [false, true]) {
    it(`finds a long detour in one exact search (${goalBlocked ? 'blocked' : 'open'} goal)`, () => {
      // The old escalation ladder retried from zero at larger node limits. The single exact search
      // now runs to the complexity ceiling, so the first walking decision already holds the detour.
      // A blocked goal exercises the same search through its stand bands.
      const map = testWorldMap({
        tilesX: 240, tilesY: 240, seed: goalBlocked ? 2724 : 2723,
        tileType: (x, y) => (x === 120 && y !== 239)
          || (goalBlocked && x === 30 && y === 100) ? TerrainType.River : undefined,
      });
      resetPathGridCaches();
      setCurrentPathMap(map, []);
      try {
        const walker = human(goalBlocked ? 2724 : 2723, { x: center(210), y: center(100) });
        const goalX = center(30), goalY = center(100);
        // The read-only preview proves the detour with the same ceiling, never a second engine.
        expect(getRouteObstruction(map, [], walker, { x: goalX, y: goalY })).toBe('rerouting');
        const key = goalBlocked ? 'blocked-long-detour' : 'open-long-detour';
        const result = steerWithPath(walker, goalX, goalY, 2, key);
        expect(result).toBe('path');
        expect(Math.hypot(walker.vx, walker.vy)).toBeGreaterThan(0);
        expect(Math.floor(walker.x / PATH_CELL)).toBeGreaterThan(120);
      } finally {
        setCurrentPathMap(null);
        resetPathGridCaches();
      }
    });
  }

  it('does not give a previous walkers cached waypoints to a new walker sharing a key', () => {
    const map = testWorldMap({
      tilesX: 16, tilesY: 14, seed: 2717,
      tileType: (x, y) => x === 7 && y !== 10 ? TerrainType.River : undefined,
    });
    resetPathGridCaches();
    setCurrentPathMap(map, []);
    try {
      const first = human(2717, { x: center(4), y: center(4) });
      const second = human(2718, { x: center(8), y: center(4) });
      expect(steerWithPath(first, center(10), center(4), 2, 'shared-key')).toBe('path');
      expect(steerWithPath(second, center(10), center(4), 2, 'shared-key')).toBe('direct');
    } finally {
      setCurrentPathMap(null);
      resetPathGridCaches();
    }
  });

  it('invalidates footprint occupancy when differently sized buildings swap coordinates', () => {
    const map = testWorldMap({ tilesX: 15, tilesY: 15, seed: 2716 });
    const small = building(2716, BuildingType.Wall, { x: center(2), y: center(3),
      width: PATH_CELL, height: PATH_CELL });
    const wide = building(2717, BuildingType.Wall, { x: center(8), y: center(3),
      width: PATH_CELL * 3, height: PATH_CELL });
    resetPathGridCaches();
    const original = getPathGrid(map, [small, wide]);
    const x = small.x;
    small.x = wide.x;
    wide.x = x;
    const moved = getPathGrid(map, [small, wide]);
    expect(moved).not.toBe(original);
    expect(Array.from(moved.blocked)).not.toEqual(Array.from(original.blocked));
    resetPathGridCaches();
  });
});
