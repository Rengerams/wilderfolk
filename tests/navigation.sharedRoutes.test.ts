import { beforeEach, describe, expect, it } from 'vitest';
import { BuildingType, PATH_CELL, TerrainType, type WorldState } from '../src/game/gameTypes';
import { testWorldMap } from '../src/test/worldMapFixtures';
import { building, human } from '../src/test/factories';
import { buildingAccessPoints } from '../src/game/buildingAccess';
import { quoteBuildingCommute, quoteCommute } from '../src/game/commuteReach';
import { findRouteCostOutcome, getNavigationQuote, resetPathGridCaches, RouteSearchFrontier, beginNavigationTick, serviceNavigationTick, endNavigationTick, getNavigationSliceReport, getCurrentPathGrid, resetWorldNavigationContext, steerWithPath, lineCrossesBlocked, type PathGrid } from '../src/game/pathfinding';
import {
  flushPathfinderTickToSession, getPathfinderReport, resetPathfinderSession,
  resetPathfinderTickMetrics, setPathfindingMetricsEnabled,
} from '../src/game/pathfindingMetrics';

function grid(cols = 12, rows = 12): PathGrid {
  return { cols, rows, blocked: new Uint8Array(cols * rows) };
}

describe('shared navigation route authority — checkpoint A', () => {
  it('queues exact live demand once, shares the result, services both lanes and isolates worlds', () => {
    const map = testWorldMap({ tilesX: 36, tilesY: 36, seed: 952 });
    const first = { tick: 0, worldMap: map, buildings: [] } as unknown as WorldState;
    const second = { tick: 0, worldMap: map, buildings: [] } as unknown as WorldState;
    const start = { x: 2, y: 2 };
    const goal = { x: 32, y: 32 };
    beginNavigationTick(first, true);
    try {
      const liveGrid = getCurrentPathGrid()!;
      expect(getNavigationQuote(liveGrid, start, goal, { maxNodes: 0 }).status).toBe('pending');
      expect(getNavigationQuote(liveGrid, start, goal,
        { maxNodes: 1, demand: { lane: 'movement', entityId: 7 } }).status).toBe('pending');
      expect(getNavigationQuote(liveGrid, start, goal,
        { maxNodes: 1, demand: { lane: 'movement', entityId: 8 } }).status).toBe('pending');
      expect(getNavigationQuote(liveGrid, goal, start, { maxNodes: 1 }).status).toBe('pending');
      serviceNavigationTick(first);
      const report = getNavigationSliceReport(first)!;
      expect(report.admitted).toBe(2);
      expect(report.completed).toBe(2);
      expect(report.chargedTickets).toBeLessThanOrEqual(1024);
      expect(report.actualPops).toBeLessThanOrEqual(report.chargedTickets);
      expect(report.neighborChecks).toBeLessThanOrEqual(report.chargedTickets * 8);
      expect(getNavigationQuote(liveGrid, start, goal, { maxNodes: 0 }).status).toBe('priced');
      expect(getNavigationQuote(liveGrid, goal, start, { maxNodes: 0 }).status).toBe('priced');
    } finally { endNavigationTick(first); }
    beginNavigationTick(second, true);
    try {
      expect(getNavigationQuote(getCurrentPathGrid(), start, goal, { maxNodes: 0 }).status).toBe('pending');
      serviceNavigationTick(second);
      expect(getNavigationSliceReport(second)?.admitted).toBe(0);
    } finally { endNavigationTick(second); }
    resetWorldNavigationContext(first);
    beginNavigationTick(first, true);
    try {
      expect(getNavigationQuote(getCurrentPathGrid(), start, goal, { maxNodes: 0 }).status).toBe('pending');
    } finally { endNavigationTick(first); }
  });

  it('retains a blocked destination stand search across ticks without publishing unreachable on a slice cap', () => {
    const map = testWorldMap({ tilesX: 48, tilesY: 48, seed: 955,
      tileType: (x, y) => (x === 24 && y < 44) || (x === 8 && y === 8) ? TerrainType.River : undefined });
    const world = { tick: 0, worldMap: map, buildings: [] } as unknown as WorldState;
    const walker = human(7, { x: 405, y: 85 });
    const goal = { x: 85, y: 85 };
    let verdict: ReturnType<typeof steerWithPath> = 'pending';
    let sawPending = false;
    let endpointSteps = 0;
    let reconstructionSteps = 0;
    let publicationSteps = 0;
    for (let tick = 0; tick < 100 && verdict !== 'path'; tick++) {
      world.tick = tick;
      beginNavigationTick(world, true);
      try {
        expect(lineCrossesBlocked(getCurrentPathGrid()!, walker.x, walker.y, goal.x, goal.y)).toBe(true);
        verdict = steerWithPath(walker, goal.x, goal.y, 3, 'stand-search');
        expect(verdict).not.toBe('blocked');
        if (verdict === 'pending') {
          sawPending = true;
          expect(walker.vx).toBe(0);
          expect(walker.vy).toBe(0);
        }
        serviceNavigationTick(world);
        const report = getNavigationSliceReport(world)!;
        expect(report.chargedTickets).toBeLessThanOrEqual(1024);
        expect(report.admissionSteps + report.endpointSteps + report.actualPops + report.reconstructionSteps + report.publicationSteps)
          .toBeLessThanOrEqual(report.chargedTickets);
        endpointSteps += report.endpointSteps;
        reconstructionSteps += report.reconstructionSteps;
        publicationSteps += report.publicationSteps;
      } finally { endNavigationTick(world); }
    }
    expect(sawPending).toBe(true);
    expect(endpointSteps).toBeGreaterThanOrEqual(81);
    expect(reconstructionSteps).toBeGreaterThan(0);
    expect(publicationSteps).toBeGreaterThan(0);
    expect(verdict).toBe('path');
    expect(Math.hypot(walker.vx, walker.vy)).toBeGreaterThan(0);
  });

  it('prices a blocked corner at its nearest reachable stand on a clipped grid', () => {
    const world = { tick: 0, buildings: [], worldMap: testWorldMap({ tilesX: 12, tilesY: 1,
      tileType: x => x === 0 ? TerrainType.River : undefined }) } as unknown as WorldState;
    const start = { x: 10, y: 0 };
    const goal = { x: 0, y: 0 };
    const stand = { x: 4, y: 0 };
    beginNavigationTick(world, true);
    try {
      const map = getCurrentPathGrid()!;
      getNavigationQuote(map, start, goal, { maxNodes: 1, endpointPolicy: 'walker' });
      getNavigationQuote(map, start, stand, { maxNodes: 1 });
      serviceNavigationTick(world);
      const expected = getNavigationQuote(map, start, stand, { maxNodes: 0 });
      expect(expected.status).toBe('priced');
      expect(getNavigationQuote(map, start, goal, { maxNodes: 0, endpointPolicy: 'walker' })).toEqual(expected);
    } finally { endNavigationTick(world); }
  });

  it('retargets only the moving subscriber and preserves a second waiter on the same route', () => {
    const world = { tick: 0, worldMap: testWorldMap({ tilesX: 36, tilesY: 36, seed: 954 }),
      buildings: [] } as unknown as WorldState;
    const start = { x: 2, y: 2 };
    const goal = { x: 30, y: 30 };
    const newGoal = { x: 3, y: 3 };
    beginNavigationTick(world, true);
    try {
      const map = getCurrentPathGrid()!;
      getNavigationQuote(map, start, goal, { maxNodes: 1, demand: { lane: 'movement', entityId: 7 } });
      getNavigationQuote(map, start, goal, { maxNodes: 1, demand: { lane: 'movement', entityId: 8 } });
      getNavigationQuote(map, start, newGoal, { maxNodes: 1, demand: { lane: 'movement', entityId: 7 } });
      serviceNavigationTick(world);
      expect(getNavigationSliceReport(world)?.completed).toBe(2);
      expect(getNavigationQuote(map, start, goal, { maxNodes: 0 }).status).toBe('priced');
      expect(getNavigationQuote(map, start, newGoal, { maxNodes: 0 }).status).toBe('priced');
    } finally { endNavigationTick(world); }
  });

  it('bounds queued admission, and does not let cache-only demand enqueue work', () => {
    const world = { tick: 0, worldMap: testWorldMap({ tilesX: 32, tilesY: 32, seed: 953 }),
      buildings: [] } as unknown as WorldState;
    beginNavigationTick(world, true);
    try {
      const map = getCurrentPathGrid()!;
      const goal = { x: 31, y: 31 };
      for (let i = 0; i < 160; i++) {
        const start = { x: i % 16, y: Math.floor(i / 16) };
        expect(getNavigationQuote(map, start, goal, { maxNodes: 1 }).status).toBe('pending');
      }
      serviceNavigationTick(world);
      const report = getNavigationSliceReport(world)!;
      expect(report.backpressure).toBe(32);
      expect(report.queued).toBeLessThanOrEqual(128);
      expect(report.active).toBeLessThanOrEqual(2);
      expect(report.admitted).toBeLessThanOrEqual(2);
      expect(report.chargedTickets).toBeLessThanOrEqual(1024);
    } finally { endNavigationTick(world); }
  });

  it('serves waiting requests in arrival order under fresh movement demand and coalesces retargets', () => {
    const world = { tick: 0, worldMap: testWorldMap({ tilesX: 32, tilesY: 32 }), buildings: [] } as unknown as WorldState;
    const first = { x: 0, y: 15 };
    const second = { x: 1, y: 15 };
    const obsolete = { x: 2, y: 15 };
    const replacement = { x: 3, y: 15 };
    const goal = { x: 16, y: 16 };
    const ready: number[] = [];
    for (let tick = 0; tick < 20 && ready.length < 3; tick++) {
      world.tick = tick;
      beginNavigationTick(world, true);
      try {
        const map = getCurrentPathGrid()!;
        if (tick === 0) {
          for (let i = 0; i < 200; i++) {
            getNavigationQuote(map, { x: i % 32, y: Math.floor(i / 32) }, goal, { maxNodes: 1 });
          }
          for (const [id, start] of [first, second, obsolete].entries()) {
            getNavigationQuote(map, start, goal, { maxNodes: 1, demand: { lane: 'movement', entityId: id } });
          }
          getNavigationQuote(map, replacement, goal, { maxNodes: 1, demand: { lane: 'movement', entityId: 2 } });
          // Renew the first request after its peers without surrendering its place.
          getNavigationQuote(map, first, goal, { maxNodes: 1, demand: { lane: 'movement', entityId: 0 } });
        } else {
          getNavigationQuote(map, { x: tick, y: 22 }, goal, { maxNodes: 1, demand: { lane: 'movement', entityId: 10 + tick } });
        }
        serviceNavigationTick(world);
        const report = getNavigationSliceReport(world)!;
        expect(report.chargedTickets).toBeLessThanOrEqual(1024);
        expect(report.admissionSteps).toBeLessThanOrEqual(64);
        if (tick === 0) {
          expect(report.waiting).toBe(67);
          expect(report.waitingOverflow).toBe(8);
        }
        expect(getNavigationQuote(map, obsolete, goal, { maxNodes: 0 }).status).toBe('pending');
        for (const [index, point] of [first, second, replacement].entries()) {
          if (!ready.includes(index) && getNavigationQuote(map, point, goal, { maxNodes: 0 }).status === 'priced') {
            ready.push(index);
          }
        }
      } finally { endNavigationTick(world); }
    }
    expect(ready).toEqual([0, 1, 2]);
  });

  it('bounds excess subscribers and releases waiters after a shared job completes', () => {
    const world = { tick: 0, worldMap: testWorldMap({ tilesX: 24, tilesY: 24 }), buildings: [] } as unknown as WorldState;
    const start = { x: 2, y: 2 };
    const goal = { x: 10, y: 10 };
    for (let tick = 0; tick < 3; tick++) {
      world.tick = tick;
      beginNavigationTick(world, true);
      try {
        const map = getCurrentPathGrid()!;
        if (tick === 0) {
          for (let id = 0; id < 641; id++) {
            const demand = id % 2 ? { lane: 'policy' as const, subscriber: String(id) }
              : { lane: 'movement' as const, entityId: id };
            getNavigationQuote(map, start, goal, { maxNodes: 1, demand });
          }
        }
        serviceNavigationTick(world);
        const report = getNavigationSliceReport(world)!;
        expect(report.waitingOverflow).toBe(tick === 0 ? 1 : 0);
        expect(report.waiting).toBe(128 - 64 * tick);
        expect(report.completed).toBe(tick === 0 ? 1 : 0);
        expect(getNavigationQuote(map, start, goal, { maxNodes: 0 }).status).toBe('priced');
      } finally { endNavigationTick(world); }
    }
  });

  it('releases the obsolete policy job when its owner resolves a new same-tile target', () => {
    const world = { tick: 0, worldMap: testWorldMap({ tilesX: 16, tilesY: 16 }), buildings: [] } as unknown as WorldState;
    const start = { x: 1, y: 1 };
    const goal = { x: 14, y: 14 };
    const demand = { lane: 'policy' as const, subscriber: 'school' };
    beginNavigationTick(world, true);
    try {
      const map = getCurrentPathGrid()!;
      expect(getNavigationQuote(map, start, goal, { maxNodes: 1, demand }).status).toBe('pending');
      expect(getNavigationQuote(map, start, start, { maxNodes: 1, demand }).status).toBe('priced');
      serviceNavigationTick(world);
      expect(getNavigationSliceReport(world)?.admitted).toBe(0);
    } finally { endNavigationTick(world); }
  });

  it('cancels a waiting policy retarget only on live demand and discards old reservations on reset', () => {
    const world = { tick: 0, worldMap: testWorldMap({ tilesX: 32, tilesY: 32 }), buildings: [] } as unknown as WorldState;
    const goal = { x: 31, y: 31 };
    beginNavigationTick(world, true);
    try {
      const map = getCurrentPathGrid()!;
      for (let i = 0; i < 128; i++) {
        getNavigationQuote(map, { x: i % 32, y: Math.floor(i / 32) }, goal, { maxNodes: 1 });
      }
      for (const subscriber of ['school', 'farm']) {
        const demand = { lane: 'policy' as const, subscriber };
        getNavigationQuote(map, { x: 15, y: 15 }, goal, { maxNodes: 1, demand });
        getNavigationQuote(map, goal, goal, { maxNodes: subscriber === 'school' ? 1 : 0, demand });
      }
      serviceNavigationTick(world);
      expect(getNavigationSliceReport(world)?.waiting).toBe(1);
    } finally { endNavigationTick(world); }
    resetWorldNavigationContext(world);
    world.tick++;
    beginNavigationTick(world, true);
    try {
      serviceNavigationTick(world);
      expect(getNavigationSliceReport(world)).toMatchObject({ waiting: 0, admissionSteps: 0, queued: 0, completed: 0 });
    } finally { endNavigationTick(world); }
  });

  it('resumes the same exact frontier at tiny slices without losing capped or stale pops', () => {
    const map = grid(28, 24);
    map.road = new Uint8Array(map.cols * map.rows);
    map.elevation = new Float32Array(map.cols * map.rows);
    for (let y = 0; y < 19; y++) map.blocked[y * map.cols + 14] = 1;
    for (let x = 1; x < 27; x++) map.road[19 * map.cols + x] = 1;
    for (let y = 0; y < map.rows; y++) for (let x = 0; x < map.cols; x++) {
      map.elevation[y * map.cols + x] = x * 0.75;
    }
    const exact = getNavigationQuote(map, { x: 2, y: 2 }, { x: 25, y: 3 }, { maxNodes: 4000 });
    expect(exact.status).toBe('priced');
    const frontier = new RouteSearchFrontier(map, 2, 2, 25, 3);
    expect(frontier.advance(0, 0)).toBe('pending');
    expect(frontier.work.pops).toBe(0);
    expect(frontier.advance(1, 0)).toBe('pending');
    expect(frontier.work.pops).toBe(1);
    expect(frontier.work.nodes).toBe(0);
    let status: ReturnType<RouteSearchFrontier['advance']> = 'pending';
    for (let slice = 0; slice < 10000 && status === 'pending'; slice++) {
      const before = frontier.work;
      status = frontier.advance(3, 4000);
      expect(frontier.work.pops - before.pops).toBeLessThanOrEqual(3);
      expect(frontier.work.neighbors - before.neighbors).toBeLessThanOrEqual(24);
    }
    expect(status).toBe('found');
    expect(frontier.advanceReconstruction(1)).toBe('pending');
    let reconstruction: ReturnType<RouteSearchFrontier['advanceReconstruction']> = 'pending';
    for (let slice = 0; slice < 1000 && reconstruction === 'pending'; slice++) {
      const before = frontier.work.reconstruction;
      reconstruction = frontier.advanceReconstruction(3);
      expect(frontier.work.reconstruction - before).toBeLessThanOrEqual(3);
    }
    expect(reconstruction).toBe('ready');
    const result = frontier.finish(true);
    if (exact.status === 'priced') {
      expect(result.cost).toBe(exact.costTiles);
      expect(result.path).toEqual(exact.tiles);
    }
  });

  it('keeps independently retained frontiers isolated and proves unreachable only after exhaustion', () => {
    const map = grid(20, 20);
    for (let y = 0; y < 20; y++) map.blocked[y * 20 + 10] = 1;
    const blocked = new RouteSearchFrontier(map, 2, 2, 17, 17);
    const local = new RouteSearchFrontier(map, 2, 2, 7, 7);
    expect(blocked.advance(1, 4000)).toBe('pending');
    expect(blocked.finish().hitNodeCap).toBe(true);
    expect(local.advance(Infinity, 4000)).toBe('found');
    expect(local.finish(true).path?.at(-1)).toEqual({ x: 7, y: 7 });
    expect(blocked.advance(Infinity, 4000)).toBe('unreachable');
    expect(blocked.finish()).toEqual({ path: null, cost: null, hitNodeCap: false });
  });

  beforeEach(() => {
    resetPathGridCaches();
    setPathfindingMetricsEnabled(false);
    resetPathfinderSession();
  });

  it('reuses the same frozen geometry and weighted price without another A*', () => {
    const map = grid();
    const start = { x: 1, y: 1 };
    const goal = { x: 10, y: 8 };
    setPathfindingMetricsEnabled(true);
    resetPathfinderTickMetrics();
    const first = getNavigationQuote(map, start, goal, { maxNodes: 4000 });
    const second = getNavigationQuote(map, start, goal, { maxNodes: 4000 });
    const oldCost = findRouteCostOutcome(map, start.x, start.y, goal.x, goal.y, 4000);
    flushPathfinderTickToSession();
    const searches = getPathfinderReport().session.findPathCalls;
    setPathfindingMetricsEnabled(false);
    expect(first.status).toBe('priced');
    expect(second).toBe(first);
    expect(getNavigationQuote(map, start, goal, { maxNodes: 0 })).toBe(first);
    if (first.status === 'priced') {
      expect(oldCost.cost).toBe(first.costTiles);
      expect(Object.isFrozen(first)).toBe(true);
      expect(Object.isFrozen(first.tiles)).toBe(true);
      expect(first.tiles.every(Object.isFrozen)).toBe(true);
      expect(first.tiles[0]).toEqual(start);
      expect(first.tiles[first.tiles.length - 1]).toEqual(goal);
    }
    expect(searches).toBe(1);
  });

  it('does not cache a node-budget timeout as a disconnected route', () => {
    const map = grid();
    const start = { x: 1, y: 5 };
    const goal = { x: 10, y: 5 };
    expect(getNavigationQuote(map, start, goal, { maxNodes: 1 }))
      .toEqual({ status: 'pending', reason: 'node-budget' });
    expect(getNavigationQuote(map, start, goal, { maxNodes: 4000 }).status).toBe('priced');
    const changed = grid();
    for (let y = 0; y < changed.rows; y++) changed.blocked[y * changed.cols + 6] = 1;
    expect(getNavigationQuote(changed, start, goal, { maxNodes: 4000 }))
      .toEqual({ status: 'unreachable' });
  });

  it('validates endpoint tiles rather than silently snapping onto blocked land', () => {
    const map = grid();
    map.blocked[8 * map.cols + 8] = 1;
    expect(getNavigationQuote(map, { x: 2, y: 2 }, { x: 8, y: 8 }, { maxNodes: 4000 }))
      .toEqual({ status: 'unreachable' });
    expect(getNavigationQuote(null, { x: 2, y: 2 }, { x: 8, y: 8 }, { maxNodes: 4000 }))
      .toEqual({ status: 'pending', reason: 'no-grid' });
    expect(getNavigationQuote(map, { x: 2, y: 2 }, { x: 3, y: 3 }, { maxNodes: 0 }))
      .toEqual({ status: 'pending', reason: 'search-budget' });
  });

  it('keeps uphill and downhill prices separate and discounts road tiles', () => {
    const map = grid(8, 1);
    map.elevation = new Float32Array([0, 0, 4, 8, 12, 16, 20, 20]);
    const uphill = getNavigationQuote(map, { x: 0, y: 0 }, { x: 7, y: 0 }, { maxNodes: 4000 });
    const downhill = getNavigationQuote(map, { x: 7, y: 0 }, { x: 0, y: 0 }, { maxNodes: 4000 });
    expect(uphill.status).toBe('priced');
    expect(downhill.status).toBe('priced');
    if (uphill.status !== 'priced' || downhill.status !== 'priced') return;
    expect(uphill.costTiles).toBeGreaterThan(downhill.costTiles);
    const paved = { ...map, road: new Uint8Array(8).fill(1) };
    const roadQuote = getNavigationQuote(paved, { x: 0, y: 0 }, { x: 7, y: 0 },
      { maxNodes: 4000 });
    expect(roadQuote.status).toBe('priced');
    if (roadQuote.status === 'priced') expect(roadQuote.costTiles).toBeLessThan(uphill.costTiles);
  });

  it('prices the exact distance between different points in one tile', () => {
    const map = grid();
    const origin = { x: PATH_CELL * 2 + 1, y: PATH_CELL * 2 + 1 };
    const destination = { x: PATH_CELL * 2 + 8, y: PATH_CELL * 2 + 7 };
    const result = quoteCommute(origin, destination, 1.2, map);
    expect(result.status).toBe('priced');
    if (result.status === 'priced') {
      expect(result.costTiles).toBeCloseTo(Math.hypot(7, 6) / PATH_CELL);
      expect(result.travelHours).toBeGreaterThan(0);
      expect(result.leadHours).toBe(1);
    }
    expect(quoteCommute(origin, destination, 1.2, null))
      .toEqual({ status: 'pending', reason: 'no-grid' });
  });

  it('chooses the lowest priced route across all facades, not the nearest doorstep pair', () => {
    const map = grid(60, 45);
    map.road = new Uint8Array(map.cols * map.rows);
    // The shortest facing-door pair must detour around a barrier. A paved south
    // passage is farther geometrically but cheaper after actual A* travel pricing.
    for (let y = 0; y <= 30; y++) map.blocked[y * map.cols + 25] = 1;
    for (let x = 6; x <= 45; x++) map.road[31 * map.cols + x] = 1;
    const home = building(1, BuildingType.House, {
      x: 105, y: 205, width: 40, height: 200,
    });
    const workplace = building(2, BuildingType.Farm, {
      x: 405, y: 205, width: 40, height: 200,
    });
    const start = buildingAccessPoints(home, map);
    const end = buildingAccessPoints(workplace, map);
    const facingHome = start.find((point) => point.side === 'east')!;
    const facingWork = end.find((point) => point.side === 'west')!;
    expect(facingHome).toBeDefined();
    expect(facingWork).toBeDefined();
    const facingRoute = quoteCommute(facingHome, facingWork, 6.4, map);
    const best = quoteBuildingCommute(home, workplace, 6.4, map);
    expect(facingRoute.status).toBe('priced');
    expect(best.status).toBe('priced');
    if (facingRoute.status !== 'priced' || best.status !== 'priced') return;
    expect(best.costTiles).toBeLessThan(facingRoute.costTiles);
    // A confirmed cheaper route must not be rejected near the two-hour cutoff.
    expect(best.travelHours).toBeLessThan(facingRoute.travelHours);
  });

  it('isolates cache generations and invalidates them on reset', () => {
    const map = grid();
    const start = { x: 1, y: 1 };
    const goal = { x: 9, y: 9 };
    const first = getNavigationQuote(map, start, goal, { maxNodes: 4000 });
    expect(getNavigationQuote(map, start, goal, { maxNodes: 4000 })).toBe(first);
    const changed = grid();
    changed.blocked[9 * changed.cols + 9] = 1;
    expect(getNavigationQuote(changed, start, goal, { maxNodes: 4000 }))
      .toEqual({ status: 'unreachable' });
    resetPathGridCaches();
    expect(getNavigationQuote(map, start, goal, { maxNodes: 4000 })).not.toBe(first);
  });

  it('evicts oldest routes once the bounded entry count is reached', () => {
    const map = grid(8, 8);
    const start = { x: 0, y: 0 };
    const goal = { x: 1, y: 1 };
    const first = getNavigationQuote(map, start, goal, { maxNodes: 100 });
    for (let a = 0; a < 64; a++) {
      for (let b = 0; b < 64; b++) {
        if (a === b) continue;
        getNavigationQuote(map, { x: a % 8, y: Math.floor(a / 8) },
          { x: b % 8, y: Math.floor(b / 8) }, { maxNodes: 100 });
      }
    }
    expect(getNavigationQuote(map, start, goal, { maxNodes: 100 })).not.toBe(first);
  });
});
