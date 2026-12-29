/**
 * Grid pathfinding over the terrain map — bounded A* over the cached walkability grid, with
 * routes cached per walker; no route means stop rather than walk through a barrier.
 */
import type { Building, Entity, WorldMap } from './gameTypes';
import { BUILDING_CONFIGS, BuildingType, PATH_CELL } from './gameTypes';
import {
  Walkability,
  getTerrainRevision,
  isWalkableTerrainType,
  tileAt,
} from './terrain/terrainGrid';
import { profileStart, profileEnd, profileDuration } from './performanceProfiler';
import { getBuildingFootprintRect } from './buildingGeometry';
import {
  recordFindPathCall,
  recordGridRebuild,
  recordLineCheck,
  recordPathCacheHit,
  recordPathCacheMiss,
  recordPathEarlyReject,
  recordPathFailed,
  recordPathFound,
  recordPathMaxNodesExceeded,
  recordPathNodes,
  recordNavigationJobCompleted,
  recordNavigationJobCreated,
  recordNavigationNodes,
  recordNavigationPending,
  recordDestinationFieldAnswer,
  recordPortalRoute,
} from './pathfindingMetrics';
import { faceVelocity, ROAD_SPEED_MULT } from './simulation/movementSteering';
import { OpenSetMinHeap } from './navigation/openSetHeap';
import { getPortalGraph, PORTAL_CHUNK_CELLS, type PortalEdgeCost } from './navigation/portalGraph';
import {
  advanceDestinationField,
  createDestinationField,
  readDestinationFieldRoute,
  type DestinationField,
} from './navigation/destinationField';

/** Slope cost per unit elevation (0–100 scale) — steep climbs tax the route. */
const SLOPE_UP_COST = 0.015;
const SLOPE_DOWN_COST = 0.004;
/** Single-tile elevation step (0–100 scale) above which the edge is an impassable cliff. */
const CLIFF_STEP = 32;
/**
 * Half the settler's 10 px sprite, minus one pixel: how close a route may bring the body to a
 * blocked cell. A full half-tile would make a one-tile passage unwalkable, so one pixel stays free.
 */
const WALKER_BODY_RADIUS_PX = PATH_CELL / 2 - 1;
/** A road tile costs this fraction of a normal step — exactly the travel time the road speed saves. */
const ROAD_STEP_COST = 1 / ROAD_SPEED_MULT;
const PATH_MAX_SEARCH_NODES = 12000;
/**
 * A route search's node budget grows with the trip it prices. A flat cap made every long
 * cross-map walk report "pending" forever — which froze trade caravans at the market door — while
 * a short walk never needed it. The admissible heuristic stays weak on long legs, so the widened
 * search is priced per tile of the straight leg, never per grid size.
 */
const PATH_SEARCH_NODES_BASE = 4000;
const PATH_SEARCH_NODES_PER_TILE = 100;
const PATH_SEARCH_NODE_CEILING = 60000;

/** Node budget for one route search: the historical floor for short trips, widened for long ones. */
function searchNodeBudget(sx: number, sy: number, tx: number, ty: number): number {
  const dx = Math.abs(tx - sx);
  const dy = Math.abs(ty - sy);
  const octileTiles = Math.max(dx, dy) + 0.4142 * Math.min(dx, dy);
  return Math.min(PATH_SEARCH_NODE_CEILING,
    Math.max(PATH_MAX_SEARCH_NODES, Math.ceil(PATH_SEARCH_NODES_BASE + PATH_SEARCH_NODES_PER_TILE * octileTiles)));
}
const PATH_ARRIVAL_DISTANCE_PX = 8;
const ROAD_DETOUR_RECHECK_TILES = 20;

/** Footprints that stay walkable even when the structure is complete. */
const WALKABLE_BUILDING_TYPES = new Set<Building['type']>([
  BuildingType.Road,
  BuildingType.Bridge,
  BuildingType.Square,
  BuildingType.GroundReinforcement,
]);

/**
 * Completed structures are solid to walkers; a closed gate and a legacy wall block.
 * An open gate, roads, bridges, the square and reinforced ground remain walkable.
 */
function isWalkingObstacle(b: Building): boolean {
  if (!b.completed) return false;
  if (b.type === BuildingType.WallGate) return b.gateClosed === true;
  if (BUILDING_CONFIGS[b.type]?.decor) return false;
  return !WALKABLE_BUILDING_TYPES.has(b.type);
}

/** Completed player roads and bridges: walkable, and cheaper than open ground. */
export function isWalkableRoad(b: Building): boolean {
  return (
    b.completed &&
    (b.type === BuildingType.Road || b.type === BuildingType.Bridge)
  );
}

/** Exact footprint test shared by path pricing and the per-walker speed bonus. */
function isRoadSurfacePoint(b: Building, x: number, y: number): boolean {
  return x >= b.x - b.width / 2 && x < b.x + b.width / 2
    && y >= b.y - b.height / 2 && y < b.y + b.height / 2;
}

/** Stamps `value` over every grid tile a building's footprint covers, clamped to the grid. */
function stampBuildingFootprint(
  grid: Uint8Array,
  cols: number,
  rows: number,
  b: Building,
  value = 1,
  surfaces?: Map<number, Building[]>,
): void {
  // Building positions are centres, not top-left corners. The walking mask must
  // cover the same footprint that placement and rendering use.
  const x0 = Math.max(0, Math.floor((b.x - b.width / 2) / PATH_CELL));
  const y0 = Math.max(0, Math.floor((b.y - b.height / 2) / PATH_CELL));
  const x1 = Math.min(cols - 1, Math.ceil((b.x + b.width / 2) / PATH_CELL) - 1);
  const y1 = Math.min(rows - 1, Math.ceil((b.y + b.height / 2) / PATH_CELL) - 1);

  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const index = y * cols + x;
      grid[index] = value;
      if (surfaces) {
        const entries = surfaces.get(index);
        if (entries) entries.push(b);
        else surfaces.set(index, [b]);
      }
    }
  }
}

/** Lightweight signature of the buildings matching `matches`, so the grid rebuilds only when they change. */
function buildingSignature(
  buildings: Building[] | undefined,
  matches: (b: Building) => boolean,
): string {
  if (!buildings?.length) return '';
  // Bind footprint coordinates to each building ID. A commutative sum would
  // miss swapped positions, leaving an obsolete collision grid in the cache.
  let hash = 2166136261;
  let count = 0;
  for (const b of buildings) {
    if (!matches(b)) continue;
    hash = Math.imul(hash ^ b.id, 16777619);
    hash = Math.imul(hash ^ Math.round(b.x * 1024), 16777619);
    hash = Math.imul(hash ^ Math.round(b.y * 1024), 16777619);
    hash = Math.imul(hash ^ Math.round((b.rotation ?? 0) * 1024), 16777619);
    hash = Math.imul(hash ^ Math.round(b.width * 1024), 16777619);
    hash = Math.imul(hash ^ Math.round(b.height * 1024), 16777619);
    hash = Math.imul(hash ^ (b.type === BuildingType.Bridge ? 1 : 0), 16777619);
    hash = Math.imul(hash ^ (b.gateClosed === true ? 1 : 0), 16777619);
    count++;
  }
  return `${count}:${hash >>> 0}`;
}

export interface PathGrid {
  cols: number;
  rows: number;
  blocked: Uint8Array;
  /** Terrain and bridge passability before completed solid-building footprints are applied. */
  terrainBlocked?: Uint8Array;
  /** Per-tile elevation (0–100) for slope-aware A*. Absent on legacy maps. */
  elevation?: Float32Array;
  /** 1 on every tile a completed road or bridge covers. Absent when the map has none. */
  road?: Uint8Array;
  /** A* discount only where the waypoint at the tile centre is actually on a paved footprint. */
  roadCost?: Uint8Array;
  /** Bridge decks remain traversable even above deep riverbeds. */
  bridge?: Uint8Array;
  /** Partial-cell footprint index for exact point-speed checks (including narrow legacy roads). */
  roadSurfaces?: Map<number, Building[]>;
}

let gridCache: PathGrid | null = null;
let gridCacheSeed = '';
let gridCacheMap: WorldMap | null = null;

// Only stable grid generations qualify; null marks eligibility before the first diagonal.
let diagonalClearance = new WeakMap<PathGrid, Uint8Array | null>();

/**
 * The passability grid's cache identity: seed alone does not identify the tiles, so preset,
 * blocking/cheapening buildings, size and runtime terrain overrides are all part of it.
 */
function pathGridCacheKey(map: WorldMap, buildings?: Building[]): string {
  const seed = typeof map.seed === 'number' ? map.seed : 1;
  const obstacles = buildingSignature(buildings, isWalkingObstacle);
  const roads = buildingSignature(buildings, isWalkableRoad);
  return `${seed}|${map.preset}|${obstacles}|${roads}|${map.width}x${map.height}|t${getTerrainRevision()}`;
}

/**
 * The one place a passability grid is built. Both accessors below share the blocked-terrain
 * and wall rules — they differ only in who owns the cache.
 */
function buildPathGrid(map: WorldMap, buildings?: Building[]): PathGrid {
  const cols = map.width;
  const rows = map.height;
  const blocked = new Uint8Array(cols * rows);
  const terrainBlocked = new Uint8Array(cols * rows);
  const elevation = new Float32Array(cols * rows);

  // Teraforge's L0 path grid is the authoritative occupancy layer; maps without one fall back to
  // the tile owner, so both answer "can a walker stand here?" through one rule.
  const hasPathGrid = !!map.pathGrid && map.pCols === cols && map.pRows === rows;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      const t = tileAt(map, x, y);
      if (!t) continue;
      elevation[i] = t.elevation;
      // The L0 grid is authoritative: water and generator-reserved decor (a big rock) both bar
      // walking; a map without one falls back to the terrain trait.
      blocked[i] = hasPathGrid
        ? (map.pathGrid![i] === Walkability.Open ? 0 : 1)
        : (isWalkableTerrainType(t.type) ? 0 : 1);
      terrainBlocked[i] = blocked[i];
    }
  }
  let road: Uint8Array | null = null;
  let bridge: Uint8Array | undefined;
  const roadSurfaces = new Map<number, Building[]>();
  if (buildings) {
    // Only a bridge opens water; a road never makes impassable ground walkable.
    for (const b of buildings) {
      if (!isWalkableRoad(b)) continue;
      road ??= new Uint8Array(cols * rows);
      stampBuildingFootprint(road, cols, rows, b, 1, roadSurfaces);
      if (b.type === BuildingType.Bridge) {
        bridge ??= new Uint8Array(cols * rows);
        stampBuildingFootprint(bridge, cols, rows, b);
        stampBuildingFootprint(blocked, cols, rows, b, 0);
        stampBuildingFootprint(terrainBlocked, cols, rows, b, 0);
      }
    }
    for (const b of buildings) {
      if (isWalkingObstacle(b)) stampBuildingFootprint(blocked, cols, rows, b);
    }
  }
  // A* prices only paved tile centres; the footprint index still supports
  // exact speed eligibility on narrow roads between tile centres.
  let roadCost: Uint8Array | undefined;
  if (road) {
    const centreMask = new Uint8Array(cols * rows);
    for (const [index, surfaces] of roadSurfaces) {
      const x = ((index % cols) + 0.5) * PATH_CELL;
      const y = (Math.floor(index / cols) + 0.5) * PATH_CELL;
      if (surfaces.some((b) => isRoadSurfacePoint(b, x, y))) {
        centreMask[index] = 1;
        roadCost ??= centreMask;
      }
    }
  }
  return road ? { cols, rows, blocked, terrainBlocked, elevation, road, roadCost, roadSurfaces, bridge }
    : { cols, rows, blocked, terrainBlocked, elevation };
}

/** The simulation's grid. `setCurrentPathMap` swaps `currentGrid` and clears the waypoint cache. */
export function getPathGrid(map: WorldMap, buildings?: Building[]): PathGrid {
  const cacheKey = pathGridCacheKey(map, buildings);
  if (gridCache && gridCacheMap === map && gridCacheSeed === cacheKey) {
    return gridCache;
  }
  recordGridRebuild();
  gridCache = buildPathGrid(map, buildings);
  diagonalClearance.set(gridCache, null);
  gridCacheSeed = cacheKey;
  gridCacheMap = map;
  return gridCache;
}

/** Derive the wildlife-only terrain restriction once per shared grid revision.
 * The caller supplies the same water/bridge verdict as the step integrator.
 * Never mutate the human grid or introduce a second route search.
 */
let wildlifePathGrids = new WeakMap<PathGrid, PathGrid>();

export function getWildlifePathGrid(
  grid: PathGrid,
  waterBlocked: (tx: number, ty: number) => boolean,
): PathGrid {
  const cached = wildlifePathGrids.get(grid);
  if (cached) return cached;
  const blocked = grid.blocked.slice();
  const terrainBlocked = grid.terrainBlocked?.slice();
  for (let ty = 0; ty < grid.rows; ty++) {
    for (let tx = 0; tx < grid.cols; tx++) {
      if (!waterBlocked(tx, ty)) continue;
      const i = ty * grid.cols + tx;
      blocked[i] = 1;
      if (terrainBlocked) terrainBlocked[i] = 1;
    }
  }
  const strictGrid = { ...grid, blocked, terrainBlocked };
  wildlifePathGrids.set(grid, strictGrid);
  return strictGrid;
}

/**
 * A second, independent grid cache for read-only consumers (the logistics overlay) that must not
 * clear the simulation's waypoint cache or its grid-build metric.
 */
let readOnlyGridCache: PathGrid | null = null;
let readOnlyGridCacheSeed = '';
let readOnlyGridCacheMap: WorldMap | null = null;

export function getReadOnlyPathGrid(map: WorldMap, buildings?: Building[]): PathGrid {
  const cacheKey = pathGridCacheKey(map, buildings);
  if (readOnlyGridCache && readOnlyGridCacheMap === map && readOnlyGridCacheSeed === cacheKey) {
    if (!diagonalClearance.has(readOnlyGridCache)) diagonalClearance.set(readOnlyGridCache, null);
    return readOnlyGridCache;
  }
  readOnlyGridCache = buildPathGrid(map, buildings);
  readOnlyGridCacheSeed = cacheKey;
  readOnlyGridCacheMap = map;
  return readOnlyGridCache;
}

/** Read-only hypothetical solid footprint; leave the live grid and route caches unchanged. */
export function previewSolidObstacleGrid(grid: PathGrid, building: Building): PathGrid {
  const blocked = grid.blocked.slice();
  stampBuildingFootprint(blocked, grid.cols, grid.rows, building);
  return { ...grid, blocked };
}

/**
 * Choose the geometrically closest walkable tile centre. Scan Chebyshev rings in order, but
 * keep looking while a future ring can still contain a *closer* centre than the best so far.
 * This shared owner also lets A* recover from a blocked endpoint more than three tiles deep.
 */
function nearestWalkableTile(
  grid: PathGrid,
  startX: number,
  startY: number,
  worldX: number,
  worldY: number,
  additionalBlocked?: (tx: number, ty: number) => boolean,
): { x: number; y: number } | null {
  const { cols, rows, blocked } = grid;
  let best: { x: number; y: number } | null = null;
  let bestDistanceSq = Infinity;
  const maxRadius = Math.max(cols, rows);
  const worldInsideStart = worldX >= startX * PATH_CELL && worldX < (startX + 1) * PATH_CELL
    && worldY >= startY * PATH_CELL && worldY < (startY + 1) * PATH_CELL;
  for (let radius = 1; radius <= maxRadius; radius++) {
    const minX = Math.max(0, startX - radius);
    const maxX = Math.min(cols - 1, startX + radius);
    const minY = Math.max(0, startY - radius);
    const maxY = Math.min(rows - 1, startY + radius);
    for (let ty = minY; ty <= maxY; ty++) {
      const onEdgeRow = ty === minY || ty === maxY;
      // Interior rows only contribute their two endpoints. Jump over their interior
      // rather than visiting every cell of the square to discard it.
      const stride = onEdgeRow ? 1 : Math.max(1, maxX - minX);
      for (let tx = minX; tx <= maxX; tx += stride) {
        if (blocked[ty * cols + tx] !== 0 || additionalBlocked?.(tx, ty)) continue;
        const dx = (tx + 0.5) * PATH_CELL - worldX;
        const dy = (ty + 0.5) * PATH_CELL - worldY;
        const distanceSq = dx * dx + dy * dy;
        if (distanceSq >= bestDistanceSq) continue;
        bestDistanceSq = distanceSq;
        best = { x: tx, y: ty };
      }
    }
    // Any as-yet-unvisited ring is at least (radius + 0.5) tile widths away.
    // Outside-map recovery scans all rings; its origin need not be in the start cell.
    if (best && worldInsideStart && bestDistanceSq <= ((radius + 0.5) * PATH_CELL) ** 2) break;
  }
  return best;
}

/** Rings scanned around a blocked destination for a stand point the walker can actually reach. */
const GOAL_STAND_RINGS = 4;

/** A tile a walker cannot stand on: outside the grid, or blocked by terrain, footprint or decor. */
function tileBlockedForWalker(grid: PathGrid, tx: number, ty: number): boolean {
  return tx < 0 || ty < 0 || tx >= grid.cols || ty >= grid.rows
    || grid.blocked[ty * grid.cols + tx] !== 0;
}

/**
 * Walkable tiles around a blocked destination, grouped into distance bands measured from the walker.
 * Bands stay separate so the nearest reachable stand is tried before any farther one, instead of one
 * bulk target set letting the search pick a stand tile far from the walker.
 */
function standTilesForWalker(
  grid: PathGrid,
  goalX: number,
  goalY: number,
  fromX: number,
  fromY: number,
): { x: number; y: number }[][] {
  const { cols, rows, blocked } = grid;
  const bands = new Map<number, { x: number; y: number }[]>();
  for (let radius = 1; radius <= GOAL_STAND_RINGS; radius++) {
    const minX = Math.max(0, goalX - radius);
    const maxX = Math.min(cols - 1, goalX + radius);
    const minY = Math.max(0, goalY - radius);
    const maxY = Math.min(rows - 1, goalY + radius);
    for (let ty = minY; ty <= maxY; ty++) {
      const onEdgeRow = ty === minY || ty === maxY;
      for (let tx = minX; tx <= maxX; tx++) {
        if (!onEdgeRow && tx !== minX && tx !== maxX) continue;
        if (blocked[ty * cols + tx] !== 0) continue;
        // The walker's own tile needs no route; a one-tile "path" would read as blocked.
        if (tx === fromX && ty === fromY) continue;
        const band = Math.round(Math.hypot(tx - fromX, ty - fromY));
        const known = bands.get(band);
        if (known) known.push({ x: tx, y: ty });
        else bands.set(band, [{ x: tx, y: ty }]);
      }
    }
  }
  return [...bands.entries()].sort(([a], [b]) => a - b).map(([, tiles]) => tiles);
}

/**
 * Route to a destination the walker cannot stand on. Stand tiles are searched nearest the walker
 * first, so the walk ends at the closest reachable one instead of a far ring around the obstacle; a
 * band with no route falls through, which keeps the route on the walker's side of a river or wall.
 */
function routeToBlockedGoal(
  grid: PathGrid,
  sx: number,
  sy: number,
  goalX: number,
  goalY: number,
  goalBlocked: boolean,
  collectMetrics = true,
  maxNodes?: number,
  preview = false,
  commute = false,
): RouteSearchResult {
  const budget = maxNodes ?? searchNodeBudget(sx, sy, goalX, goalY);
  // A read-only preview runs its own bounded search and never queues demand on the live ledger.
  if (navigationTickActive && !preview) {
    const pending = requestNavigationRoute({
      grid, sx, sy, tx: goalX, ty: goalY, maxNodes: SHARED_ROUTE_NODE_LIMIT,
      exact: !goalBlocked, keepFullPath: false, purpose: 'goal', goalBlocked, commute,
    });
    // A null verdict is pending, never a proven no-route: the ledger's job continues next tick.
    return pending ?? { path: null, cost: null, hitNodeCap: true };
  }
  if (!goalBlocked) {
    return walkRoute(grid, sx, sy, goalX, goalY, budget, collectMetrics);
  }
  const targets = new Uint8Array(grid.cols * grid.rows);
  for (const band of standTilesForWalker(grid, goalX, goalY, sx, sy)) {
    targets.fill(0);
    for (const tile of band) targets[tile.y * grid.cols + tile.x] = 1;
    const result = walkRoute(grid, sx, sy, goalX, goalY, budget, collectMetrics, targets);
    // A spent node budget proves nothing about the farther bands: report it as pending.
    if (result.path || result.hitNodeCap) return result;
  }
  return { path: null, cost: null, hitNodeCap: false };
}

/** Find a valid stand point for a restored entity, with bridge and building masks applied. */
export function nearestWalkableWorldPoint(
  map: WorldMap,
  buildings: Building[] | undefined,
  x: number,
  y: number,
  additionalBlocked?: (tx: number, ty: number) => boolean,
  preparedGrid?: PathGrid,
): { x: number; y: number } | null {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  // Simulation callers already holding the current grid avoid hashing all buildings again.
  const grid = preparedGrid ?? getReadOnlyPathGrid(map, buildings);
  if (grid.cols <= 0 || grid.rows <= 0) return null;
  const startX = Math.max(0, Math.min(grid.cols - 1, Math.floor(x / PATH_CELL)));
  const startY = Math.max(0, Math.min(grid.rows - 1, Math.floor(y / PATH_CELL)));
  if (grid.blocked[startY * grid.cols + startX] === 0 && !additionalBlocked?.(startX, startY)) {
    return { x: Math.min(Math.max(x, 0), grid.cols * PATH_CELL - 1),
      y: Math.min(Math.max(y, 0), grid.rows * PATH_CELL - 1) };
  }
  const tile = nearestWalkableTile(grid, startX, startY, x, y, additionalBlocked);
  return tile ? { x: (tile.x + 0.5) * PATH_CELL, y: (tile.y + 0.5) * PATH_CELL } : null;
}

/**
 * Whether a walker may stand at an exact world point: terrain and bridge passability use the
 * point's tile, but solid buildings block by their exact footprint, not by every tile they touch.
 */
export function isExactWorldPointWalkable(
  map: WorldMap,
  buildings: Building[] | undefined,
  x: number,
  y: number,
): boolean {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  const grid = getReadOnlyPathGrid(map, buildings);
  if (grid.cols <= 0 || grid.rows <= 0 ||
      x < 0 || y < 0 || x >= grid.cols * PATH_CELL || y >= grid.rows * PATH_CELL) return false;
  const tx = Math.floor(x / PATH_CELL);
  const ty = Math.floor(y / PATH_CELL);
  const terrainBlocked = grid.terrainBlocked ?? grid.blocked;
  if (terrainBlocked[ty * grid.cols + tx] !== 0) return false;
  if (!buildings?.length) return true;
  for (const building of buildings) {
    if (!isWalkingObstacle(building)) continue;
    const rect = getBuildingFootprintRect(building);
    if (x >= rect.left && x < rect.right && y >= rect.top && y < rect.bottom) return false;
  }
  return true;
}

/** Test seam: drop both grid caches so a case starts from a known state. */
export function resetPathGridCaches(): void {
  gridCache = null;
  gridCacheSeed = '';
  gridCacheMap = null;
  readOnlyGridCache = null;
  readOnlyGridCacheSeed = '';
  readOnlyGridCacheMap = null;
  searchWorkspace = undefined;
  searchOpenSet = undefined;
  sharedRouteCaches = new WeakMap<PathGrid, SharedNavigationCache>();
  wildlifePathGrids = new WeakMap<PathGrid, PathGrid>();
  diagonalClearance = new WeakMap<PathGrid, Uint8Array | null>();
  pathCache.clear();
  clearNavigationState();
  scratchPool.length = 0;
  scratchAllocated = 0;
  currentPathMap = null;
  currentGrid = null;
}

interface PathSearchWorkspace {
  scores: Float64Array;
  parents: Int32Array;
  stamps: Uint32Array;
  generation: number;
}

let searchWorkspace: PathSearchWorkspace | undefined;

/** Searches are synchronous, so one open set serves every route on this realm. */
let searchOpenSet: OpenSetMinHeap | undefined;

/** Searches are synchronous; one bounded workspace serves the active grid in each realm. */
function beginPathSearch(cellCount: number): PathSearchWorkspace {
  if (!searchWorkspace || searchWorkspace.scores.length !== cellCount) {
    searchWorkspace = {
      scores: new Float64Array(cellCount),
      parents: new Int32Array(cellCount),
      stamps: new Uint32Array(cellCount),
      generation: 0,
    };
  }
  searchWorkspace.generation = (searchWorkspace.generation + 1) >>> 0;
  if (searchWorkspace.generation === 0) {
    searchWorkspace.stamps.fill(0);
    searchWorkspace.generation = 1;
  }
  return searchWorkspace;
}

const DIR_COUNT = 8;
const DIR_DX = new Int8Array([1, -1, 0, 0, 1, 1, -1, -1]);
const DIR_DY = new Int8Array([0, 0, 1, -1, 1, -1, 1, -1]);

// --- Phase B: one bounded, resumable navigation allowance per simulation tick -----------------
// Route demand inside a tick registers a job here instead of running an unbounded A* burst. The
// tick closes by spending at most NAV_TICK_NODE_ALLOWANCE node expansions, round-robin, so every
// waiting walker or policy request progresses and no single search monopolises the tick.

/** Node expansions one tick may spend on resumable searches. Measured on New Frontier: 24,000
 * prices 2.5x the routes of 12,000 for ~12 ms/tick; 48,000 costs 31 ms more for 1 point of walkers. */
const NAV_TICK_NODE_ALLOWANCE = 24000;
/** Live allowance: the canonical constant, or the value a measurement harness scaled it to. */
let navigationTickNodeAllowance = NAV_TICK_NODE_ALLOWANCE;
/** One round-robin slice, so several waiting requests share the tick allowance. */
const NAV_JOB_SLICE_NODES = 512;
/** Immediate slice a brand-new job may spend, so a cheap route still answers its own tick. */
const NAV_JOB_KICK_NODES = 512;
// Admission limits retain live frontiers and reserve room for movement under policy load.
const NAV_JOB_LIMIT = 256;
const NAV_POLICY_JOB_LIMIT = 200;
const NAV_WALK_JOB_LIMIT = 224;
/** Bounded one-tick demand receipts; no search work or saved state. */
const NAV_DEFERRED_WALK_LIMIT = 4096;
const NAV_OPTIONAL_DETOUR_BACKLOG = 24;
const NAV_IMMEDIATE_ROUTE_TILES = 24;
const NAV_WALK_WORKSPACE_RESERVE = 2;
/** Workspaces kept for running jobs; each costs 16 bytes per grid cell. */
const NAV_ACTIVE_JOB_LIMIT = 6;
/** An untouched job is abandoned after this many simulation ticks. */
const NAV_JOB_IDLE_TICKS = 240;
/** An unstarted walk briefly holds its slot after a walker changes intent. */
const NAV_UNSTARTED_WALK_IDLE_TICKS = 4;
/** Completed movement and blocked-goal routes kept for reuse before re-searching. */
const NAV_COMPLETED_LIMIT = 512;
/**
 * Distinct live start cells that must share one destination before a reverse field replaces their
 * per-start searches. Measured on one destination: 50% of node work saved at 8 walkers, 75% at 16.
 */
const NAV_FIELD_PROMOTE_SUBSCRIBERS = 8;
/** A destination's subscriber counts as live for this many ticks after its last request. */
const NAV_FIELD_DEMAND_TICKS = 32;
/** Destinations whose demand is tracked at once; the stalest is dropped beyond this. */
const NAV_FIELD_DEMAND_LIMIT = 64;
/** Reverse-field window: cells one field may settle, at 13 bytes each plus its heap. */
const NAV_FIELD_MAX_CELLS = 25000;
/** Reverse fields retained at once; the least recently served destination is evicted beyond this. */
const NAV_FIELD_LIMIT = 4;
/** Frontier work one reverse field may charge to a single ledger pass. */
const NAV_FIELD_SLICE_NODES = 512;
/**
 * Shortest trip a shared field may serve. A field settles its whole window, so it only pays where a
 * per-start exact search is expensive; short blocked legs keep their own bounded search.
 */
const NAV_FIELD_MIN_TRIP_TILES = 32;

/** Test seam: shrink the field window on a small fixture without changing the measured limit. */
let fieldCellLimitForTests = 0;

/** One resumable search's private score/parent/stamp arrays and heap. */
interface SearchScratch {
  cellCount: number;
  scores: Float64Array;
  parents: Int32Array;
  stamps: Uint32Array;
  generation: number;
  heap: OpenSetMinHeap;
}

/**
 * Expansions a resumable search has performed, so the ledger charges the work of a search that
 * finishes inside one slice instead of assuming every completion happened at a slice boundary.
 */
interface SearchWork {
  consumed: number;
}

let scratchAllocated = 0;
const scratchPool: SearchScratch[] = [];

function acquireSearchScratch(cellCount: number): SearchScratch | null {
  for (let i = 0; i < scratchPool.length; i++) {
    if (scratchPool[i]!.cellCount === cellCount) return scratchPool.splice(i, 1)[0]!;
  }
  if (scratchAllocated >= NAV_ACTIVE_JOB_LIMIT) {
    // A pooled workspace of another map size must not stall every job on the new map.
    if (scratchPool.length === 0) return null;
    scratchPool.pop();
    scratchAllocated--;
  }
  scratchAllocated++;
  return {
    cellCount,
    scores: new Float64Array(cellCount),
    parents: new Int32Array(cellCount),
    stamps: new Uint32Array(cellCount),
    generation: 1,
    heap: new OpenSetMinHeap(),
  };
}

function releaseSearchScratch(scratch: SearchScratch): void {
  // Stamps stay valid: the next job bumps the generation, so older stamps never match.
  scratch.heap.reset();
  scratchPool.push(scratch);
}

/** Starts a fresh generation on a private scratch: no array clearing, no cross-search bleed. */
function beginScratchSearch(scratch: SearchScratch): {
  scores: Float64Array; parents: Int32Array; stamps: Uint32Array; generation: number;
} {
  scratch.generation = (scratch.generation + 1) >>> 0;
  if (scratch.generation === 0) {
    scratch.stamps.fill(0);
    scratch.generation = 1;
  }
  return scratch;
}

type NavigationPurpose = 'quote' | 'cost' | 'goal';

interface NavigationRequest {
  grid: PathGrid;
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  maxNodes: number;
  exact: boolean;
  keepFullPath: boolean;
  purpose: NavigationPurpose;
  movement?: boolean;
  commute?: boolean;
  /** Blocked-goal requests route to the nearest reachable stand band. */
  goalBlocked?: boolean;
}

interface NavigationJob {
  key: string;
  request: NavigationRequest;
  iterator?: Generator<number, RouteSearchResult, number>;
  scratch?: SearchScratch;
  work?: SearchWork;
  lastTouchedTick: number;
  movement: boolean;
  commute: boolean;
  queuedAtTick: number;
  distance: number;
  done: boolean;
  result?: RouteSearchResult;
}

const navigationGridIds = new WeakMap<PathGrid, number>();
let nextNavigationGridId = 1;
const navigationJobs = new Map<string, NavigationJob>();
const deferredNavigationWalks = new Map<string, { request: NavigationRequest; commute: boolean; lastTouchedTick: number }>();
const completedNavigationRoutes = new Map<string, RouteSearchResult>();
const unresolvedNavigationRoutes = new Set<string>();
let navigationTickActive = false;
let navigationTickNumber = 0;
let navigationPolicyJobs = 0;
let navigationCommuteJobs = 0;
let navigationActivePolicyJobs = 0;
let navigationServiceTurn = 0;
let navigationTickWorkUsed = 0;
/** Ledger wall time this tick, summed across the in-tick kicks and the close-of-tick service. */
let navigationTickWorkMs = 0;

/** One destination's shared reverse field plus the tick it was last served in. */
interface SharedDestinationField {
  readonly key: string;
  readonly field: DestinationField;
  lastTouchedTick: number;
}

/** Live demand for one destination: start cell -> the tick it last asked for that destination. */
interface DestinationDemand {
  readonly starts: Map<number, number>;
  newestTick: number;
}

const destinationDemand = new Map<string, DestinationDemand>();
const destinationFields = new Map<string, SharedDestinationField>();
/** Destinations whose field spent its whole window: their requests stay on the exact route owner. */
const exhaustedDestinationKeys = new Set<string>();

function navigationGridId(grid: PathGrid): number {
  let id = navigationGridIds.get(grid);
  if (id === undefined) {
    id = nextNavigationGridId++;
    navigationGridIds.set(grid, id);
  }
  return id;
}

/** One canonical request identity: grid generation, purpose, directed endpoints and search mode. */
function navigationRequestKey(request: NavigationRequest): string {
  return `${navigationGridId(request.grid)}|${request.purpose}|${request.sx},${request.sy}>${request.tx},${request.ty}|${request.exact ? 1 : 0}${request.keepFullPath ? 1 : 0}`;
}

function acquireCompletedNavigationRoute(key: string): RouteSearchResult | undefined {
  const result = completedNavigationRoutes.get(key);
  if (result) {
    completedNavigationRoutes.delete(key);
    completedNavigationRoutes.set(key, result);
  }
  return result;
}

function rememberCompletedNavigationRoute(key: string, result: RouteSearchResult): void {
  if (completedNavigationRoutes.size >= NAV_COMPLETED_LIMIT) {
    const oldest = completedNavigationRoutes.keys().next().value;
    if (oldest !== undefined) completedNavigationRoutes.delete(oldest);
  }
  completedNavigationRoutes.set(key, result);
}

function dropNavigationJob(job: NavigationJob): void {
  if (job.commute) navigationCommuteJobs--;
  if (!job.movement) {
    navigationPolicyJobs--;
    if (job.scratch) navigationActivePolicyJobs--;
  }
  if (job.scratch) releaseSearchScratch(job.scratch);
  job.scratch = undefined;
  job.iterator = undefined;
  navigationJobs.delete(job.key);
}

function expireNavigationJobs(tick: number): void {
  for (const job of navigationJobs.values()) {
    const idleLimit = job.movement && !job.scratch ? NAV_UNSTARTED_WALK_IDLE_TICKS : NAV_JOB_IDLE_TICKS;
    if (tick - job.lastTouchedTick > idleLimit) dropNavigationJob(job);
  }
}

/** Opens the tick's navigation ledger; a paused tick never calls this. */
export function beginNavigationTick(tick: number): void {
  navigationTickActive = true;
  navigationTickNumber = tick;
  navigationTickWorkUsed = 0;
  navigationTickWorkMs = 0;
  pruneDestinationDemand(tick);
  expireNavigationJobs(tick);
  admitDeferredNavigationWalks();
}

/** Nodes the current tick's ledger has spent so far — diagnostics and tests only. */
export function getNavigationTickWorkUsed(): number {
  return navigationTickWorkUsed;
}

/** Route jobs still waiting for the ledger's allowance — diagnostics and tests only. */
export function getNavigationPendingJobCount(): number {
  return navigationJobs.size;
}

/** Shared destination fields currently retained — diagnostics and tests only. */
export function getDestinationFieldCount(): number {
  return destinationFields.size;
}

/** Closes the ledger. Queued jobs survive and resume on the next tick. */
export function endNavigationTick(): void {
  navigationTickActive = false;
  // One row per running tick, so the section's average is the ledger's cost per tick.
  profileDuration('nav.ledger', navigationTickWorkMs);
  navigationTickWorkMs = 0;
}

export function isNavigationTickActive(): boolean {
  return navigationTickActive;
}

function advanceNavigationJob(job: NavigationJob, slice: number): number {
  if (job.done) return 0;
  if (!job.iterator) {
    if (!job.scratch) {
      if (!job.movement && navigationActivePolicyJobs >= NAV_ACTIVE_JOB_LIMIT - NAV_WALK_WORKSPACE_RESERVE
        && navigationJobs.size > navigationPolicyJobs) return 0;
      const scratch = acquireSearchScratch(job.request.grid.cols * job.request.grid.rows);
      if (!scratch) return 0;
      job.scratch = scratch;
      if (!job.movement) navigationActivePolicyJobs++;
    }
    job.work = { consumed: 0 };
    job.iterator = createNavigationIterator(job.request, job.scratch, slice, job.work);
  }
  const work = job.work;
  if (!work) return 0;
  const before = work.consumed;
  const step = job.iterator.next(slice);
  // The counter, not the yield, is authoritative: a search may complete inside its first slice.
  const consumed = work.consumed - before;
  if (step.done) {
    job.done = true;
    job.result = step.value;
    job.iterator = undefined;
  }
  return consumed;
}

/**
 * The hierarchy activates only on maps larger than any current preset: measured macro work on a
 * 420×420 walled map is ~17× the fine search, so it stays opt-in until a benchmark justifies it.
 */
const PORTAL_MIN_GRID_CELLS = 400000;
const PORTAL_MIN_TRIP_TILES = 96;
/** A corridor's macro search may not expand more portals than a bounded fine search would allow. */
const PORTAL_MAX_EXPANSIONS = 4096;

/** Test seam: force the hierarchy on a small fixture without changing the measured activation. */
let portalRouteForced = false;

export function setPortalRouteForced(forced: boolean): void {
  portalRouteForced = forced;
}

/** Test seam: shrink the shared field's window on a small fixture; 0 restores the measured limit. */
export function setDestinationFieldCellLimitForTests(limit: number): void {
  fieldCellLimitForTests = Math.max(0, Math.floor(limit));
}

/** Measurement seam: scale the per-tick node allowance from a harness; 0 restores the constant. */
export function setNavigationTickNodeAllowanceForTests(nodes: number): void {
  navigationTickNodeAllowance = nodes > 0 ? Math.floor(nodes) : NAV_TICK_NODE_ALLOWANCE;
}

/** True when the portal hierarchy is worth attempting for this request. */
function shouldUsePortalRoute(request: NavigationRequest): boolean {
  if (request.purpose === 'goal') return false;
  const { grid } = request;
  if (!portalRouteForced && grid.cols * grid.rows < PORTAL_MIN_GRID_CELLS) return false;
  if (grid.blocked[request.sy * grid.cols + request.sx] !== 0
    || grid.blocked[request.ty * grid.cols + request.tx] !== 0) return false;
  if (portalRouteForced) return true;
  const adx = Math.abs(request.tx - request.sx);
  const ady = Math.abs(request.ty - request.sy);
  return Math.max(adx, ady) + 0.4142 * Math.min(adx, ady) >= PORTAL_MIN_TRIP_TILES;
}

/** Cells of the corridor's macro cells, so the fine kernel refines only the candidate region. */
function corridorRegion(grid: PathGrid, chunks: readonly number[]): Uint8Array {
  const region = new Uint8Array(grid.cols * grid.rows);
  const chunkCols = Math.ceil(grid.cols / PORTAL_CHUNK_CELLS);
  for (const chunk of chunks) {
    const x0 = (chunk % chunkCols) * PORTAL_CHUNK_CELLS;
    const y0 = Math.floor(chunk / chunkCols) * PORTAL_CHUNK_CELLS;
    const x1 = Math.min(grid.cols, x0 + PORTAL_CHUNK_CELLS);
    const y1 = Math.min(grid.rows, y0 + PORTAL_CHUNK_CELLS);
    for (let y = y0; y < y1; y++) region.fill(1, y * grid.cols + x0, y * grid.cols + x1);
  }
  return region;
}

/**
 * Refines a macro corridor with the one fine kernel. The refined cost is accepted only when it
 * meets the corridor's admissible lower bound (a proven optimum); otherwise the unrestricted exact
 * search finishes the request, so the hierarchy never changes a price or decides reachability.
 */
function* portalRouteSteps(
  request: NavigationRequest,
  scratch: SearchScratch,
  firstSlice: number,
  work: SearchWork,
): Generator<number, RouteSearchResult, number> {
  const graph = getPortalGraph(request.grid, fineEdgeCost(request.grid));
  const corridor = graph.findCorridorSteps(request.sx, request.sy, request.tx, request.ty, {
    maxWork: request.maxNodes,
    maxExpansions: PORTAL_MAX_EXPANSIONS,
    minStepCost: minFineStepCost(request.grid, pricedRoadMask(request.grid)),
    firstSlice,
  });
  // The macro search reports its work through yields, so it is charged on the same counter.
  let budget = firstSlice;
  let step = corridor.next(budget);
  while (!step.done) {
    work.consumed += step.value;
    budget = yield step.value;
    step = corridor.next(budget);
  }
  const outcome = step.value;
  work.consumed += budget - outcome.remainingSlice;
  let nextSlice = outcome.remainingSlice;
  if (outcome.status === 'found') {
    const region = corridorRegion(request.grid, outcome.corridor.chunks);
    const refined = yield* searchRouteSteps(request.grid, request.sx, request.sy, request.tx, request.ty,
      request.maxNodes, request.exact, request.keepFullPath, true, undefined, scratch,
      nextSlice, region, work);
    if (refined.path && refined.cost !== null && refined.cost <= outcome.corridor.lowerBound + 1e-6) {
      recordPortalRoute();
      return refined;
    }
    // Refine may have used its entire allowance; the fallback starts on a new ledger slice.
    nextSlice = yield 0;
  }
  return yield* searchRouteSteps(request.grid, request.sx, request.sy, request.tx, request.ty,
    request.maxNodes, request.exact, request.keepFullPath, true, undefined, scratch, nextSlice,
    undefined, work);
}

function createNavigationIterator(
  request: NavigationRequest,
  scratch: SearchScratch,
  firstSlice: number,
  work: SearchWork,
): Generator<number, RouteSearchResult, number> {
  if (request.purpose === 'goal') {
    return goalRouteSteps(request.grid, request.sx, request.sy, request.tx, request.ty,
      request.goalBlocked === true, request.maxNodes, scratch, firstSlice, work);
  }
  if (shouldUsePortalRoute(request)) {
    return portalRouteSteps(request, scratch, firstSlice, work);
  }
  return searchRouteSteps(request.grid, request.sx, request.sy, request.tx, request.ty,
    request.maxNodes, request.exact, request.keepFullPath, true, undefined, scratch, firstSlice,
    undefined, work);
}

function completeNavigationJob(job: NavigationJob): void {
  const result = job.result!;
  dropNavigationJob(job);
  if (result.hitNodeCap) {
    // A complexity-capped request stays explicitly unresolved, never a false no-route.
    if (unresolvedNavigationRoutes.size >= NAV_COMPLETED_LIMIT) unresolvedNavigationRoutes.clear();
    unresolvedNavigationRoutes.add(job.key);
    recordPathMaxNodesExceeded();
  } else if (job.request.purpose === 'quote') {
    publishNavigationQuote(job.request.grid,
      { x: job.request.sx, y: job.request.sy }, { x: job.request.tx, y: job.request.ty }, result);
  } else {
    rememberCompletedNavigationRoute(job.key, result);
  }
  recordNavigationJobCompleted();
}

/** A shared field answers only exact, long, single-cell destinations on walkable endpoint tiles. */
function destinationFieldKey(request: NavigationRequest): string | null {
  if (request.purpose === 'goal' || !request.exact || request.goalBlocked) return null;
  const { grid, sx, sy, tx, ty } = request;
  if (grid.blocked[sy * grid.cols + sx] !== 0 || grid.blocked[ty * grid.cols + tx] !== 0) return null;
  const adx = Math.abs(tx - sx);
  const ady = Math.abs(ty - sy);
  if (Math.max(adx, ady) + 0.4142 * Math.min(adx, ady) < NAV_FIELD_MIN_TRIP_TILES) return null;
  return `${navigationGridId(grid)}|${tx},${ty}`;
}

/** Makes room for one more destination by dropping the one with the oldest live demand. */
function evictStalestDestinationDemand(): void {
  let stalestKey: string | undefined;
  let stalestTick = Number.POSITIVE_INFINITY;
  for (const [key, demand] of destinationDemand) {
    if (demand.newestTick < stalestTick
      || (demand.newestTick === stalestTick && (stalestKey === undefined || key < stalestKey))) {
      stalestTick = demand.newestTick;
      stalestKey = key;
    }
  }
  if (stalestKey !== undefined) destinationDemand.delete(stalestKey);
}

/** Records this start as a live subscriber; true once the destination has enough distinct demand. */
function destinationDemandReached(key: string, request: NavigationRequest): boolean {
  const tick = navigationTickNumber;
  let demand = destinationDemand.get(key);
  if (!demand) {
    if (destinationDemand.size >= NAV_FIELD_DEMAND_LIMIT) evictStalestDestinationDemand();
    demand = { starts: new Map(), newestTick: tick };
    destinationDemand.set(key, demand);
  }
  demand.starts.set(request.sy * request.grid.cols + request.sx, tick);
  demand.newestTick = tick;
  for (const [cell, seen] of demand.starts) {
    if (tick - seen > NAV_FIELD_DEMAND_TICKS) demand.starts.delete(cell);
  }
  return demand.starts.size >= NAV_FIELD_PROMOTE_SUBSCRIBERS;
}

/** Drops demand no walker refreshed recently, so only a destination with live interest promotes. */
function pruneDestinationDemand(tick: number): void {
  for (const [key, demand] of [...destinationDemand]) {
    if (tick - demand.newestTick > NAV_FIELD_DEMAND_TICKS) destinationDemand.delete(key);
  }
}

/** Drops per-start jobs for this destination: the promoted field is now its sole route owner. */
function dropDestinationJobs(request: NavigationRequest): void {
  for (const job of [...navigationJobs.values()]) {
    const other = job.request;
    if (other.grid === request.grid && other.tx === request.tx && other.ty === request.ty
      && other.purpose !== 'goal') dropNavigationJob(job);
  }
}

/** Evicts the least recently served destination beyond the retained-field limit. */
function evictDestinationFields(): void {
  while (destinationFields.size > NAV_FIELD_LIMIT) {
    let oldest: SharedDestinationField | undefined;
    for (const candidate of destinationFields.values()) {
      if (!oldest || candidate.lastTouchedTick < oldest.lastTouchedTick
        || (candidate.lastTouchedTick === oldest.lastTouchedTick && candidate.key < oldest.key)) {
        oldest = candidate;
      }
    }
    if (!oldest) break;
    destinationFields.delete(oldest.key);
  }
}

/** Promotes one measured repeated destination into a shared reverse field, replacing its jobs. */
function promoteDestinationField(request: NavigationRequest, key: string): SharedDestinationField {
  const field = createDestinationField(request.grid, request.tx, request.ty, fineEdgeCost(request.grid),
    { maxSettledCells: fieldCellLimitForTests || NAV_FIELD_MAX_CELLS });
  const shared: SharedDestinationField = { key, field, lastTouchedTick: navigationTickNumber };
  destinationFields.set(key, shared);
  destinationDemand.delete(key);
  dropDestinationJobs(request);
  evictDestinationFields();
  return shared;
}

/**
 * Answers one request from its shared field: the settled exact route, a definitive unreachable once
 * the field drained, `pending` while it grows, or null when the exact per-start owner must answer.
 */
function serveDestinationField(
  key: string,
  request: NavigationRequest,
): RouteSearchResult | 'pending' | null {
  const shared = destinationFields.get(key);
  if (shared) {
    shared.lastTouchedTick = navigationTickNumber;
    const route = readDestinationFieldRoute(shared.field, request.sx, request.sy, request.keepFullPath);
    if (route) {
      recordDestinationFieldAnswer();
      return { path: route.path, cost: route.cost, hitNodeCap: false };
    }
    // A drained frontier settled every cell that can reach the goal, so this start cannot.
    if (shared.field.exhausted) {
      recordDestinationFieldAnswer();
      return { path: null, cost: null, hitNodeCap: false };
    }
    if (!shared.field.windowReached) return 'pending';
    // The finite window filled before reaching this start: retire it for the exact route owner.
    destinationFields.delete(key);
    exhaustedDestinationKeys.add(key);
    return null;
  }
  if (exhaustedDestinationKeys.has(key)) return null;
  if (!destinationDemandReached(key, request)) return null;
  const promoted = promoteDestinationField(request, key);
  const kick = Math.min(NAV_FIELD_SLICE_NODES,
    Math.max(0, navigationTickNodeAllowance - navigationTickWorkUsed));
  if (kick > 0) spendLedgerNodes(() => advanceDestinationField(promoted.field, kick).consumed);
  const route = readDestinationFieldRoute(promoted.field, request.sx, request.sy, request.keepFullPath);
  if (route) {
    recordDestinationFieldAnswer();
    return { path: route.path, cost: route.cost, hitNodeCap: false };
  }
  if (promoted.field.exhausted) {
    recordDestinationFieldAnswer();
    return { path: null, cost: null, hitNodeCap: false };
  }
  return 'pending';
}

/** Apply the same admission limits to new and deferred requests. */
function admitNavigationJob(key: string, request: NavigationRequest, movement: boolean, commute: boolean): NavigationJob | null {
  if (navigationJobs.size >= NAV_JOB_LIMIT
    || (!commute && navigationJobs.size - navigationCommuteJobs >= NAV_WALK_JOB_LIMIT)
    || (!movement && navigationPolicyJobs >= NAV_POLICY_JOB_LIMIT)) return null;
  const distance = Math.max(Math.abs(request.tx - request.sx), Math.abs(request.ty - request.sy));
  const job: NavigationJob = {
    key, request, lastTouchedTick: navigationTickNumber, movement, commute,
    queuedAtTick: navigationTickNumber, distance, done: false,
  };
  navigationJobs.set(key, job);
  deferredNavigationWalks.delete(key);
  if (!movement) navigationPolicyJobs++;
  if (commute) navigationCommuteJobs++;
  recordNavigationJobCreated();
  return job;
}

/** Older live walks get newly freed slots before actor order can fill them again. */
function admitDeferredNavigationWalks(): void {
  for (const [key, waiting] of deferredNavigationWalks) {
    const { request } = waiting;
    const field = destinationFieldKey(request);
    if (waiting.lastTouchedTick < navigationTickNumber - 1
      || navigationJobs.has(key) || (field && destinationFields.has(field))) {
      deferredNavigationWalks.delete(key);
      continue;
    }
    admitNavigationJob(key, request, true, waiting.commute);
  }
}

/**
 * In-tick route demand: a definitive verdict now, or null while the ledger's job is pending.
 * Call only while a navigation tick is active.
 */
function requestNavigationRoute(request: NavigationRequest): RouteSearchResult | null {
  const key = navigationRequestKey(request);
  if (unresolvedNavigationRoutes.has(key)) {
    recordNavigationPending();
    return null;
  }
  if (request.purpose !== 'quote') {
    const completed = acquireCompletedNavigationRoute(key);
    if (completed) return completed;
  }
  const fieldKey = destinationFieldKey(request);
  if (fieldKey) {
    const fieldAnswer = serveDestinationField(fieldKey, request);
    if (fieldAnswer === 'pending') {
      recordNavigationPending();
      return null;
    }
    if (fieldAnswer) return fieldAnswer;
  }
  const commute = request.commute === true;
  const movement = commute || request.movement === true || request.purpose === 'goal';
  const existing = navigationJobs.get(key);
  if (existing) {
    existing.lastTouchedTick = navigationTickNumber;
    if (commute && !existing.commute) {
      existing.commute = true;
      navigationCommuteJobs++;
    }
    if (movement && !existing.movement) {
      existing.movement = true;
      navigationPolicyJobs--;
      if (existing.scratch) navigationActivePolicyJobs--;
    }
    recordNavigationPending();
    return null;
  }
  const backlog = navigationJobs.size;
  const job = admitNavigationJob(key, request, movement, commute);
  if (!job) {
    if (movement) {
      const waiting = deferredNavigationWalks.get(key);
      if (waiting) {
        waiting.lastTouchedTick = navigationTickNumber;
        waiting.commute ||= commute;
      } else if (deferredNavigationWalks.size < NAV_DEFERRED_WALK_LIMIT) {
        deferredNavigationWalks.set(key, { request, commute, lastTouchedTick: navigationTickNumber });
      }
    }
    recordNavigationPending();
    return null;
  }
  // Kick the new job inside the tick's remaining allowance: a cheap route answers its own tick,
  // and an unfinished one keeps its frontier for the close-of-tick service.
  // Reserve service for older requests under load. A quiet queue can still quote a short trip now.
  const kickAllowance = backlog >= NAV_OPTIONAL_DETOUR_BACKLOG
    ? Math.floor(navigationTickNodeAllowance / 4) : navigationTickNodeAllowance;
  const kick = Math.min(NAV_JOB_KICK_NODES, Math.max(0, kickAllowance - navigationTickWorkUsed));
  if (kick > 0 && job.distance <= NAV_IMMEDIATE_ROUTE_TILES) {
    spendLedgerNodes(() => advanceNavigationJob(job, kick));
    if (job.done) {
      const result = job.result!;
      completeNavigationJob(job);
      return result;
    }
  }
  recordNavigationPending();
  return null;
}

/** Drops every derived job and cached verdict — a new grid generation invalidates them all. */
function clearNavigationState(): void {
  for (const job of navigationJobs.values()) {
    if (job.scratch) releaseSearchScratch(job.scratch);
  }
  navigationJobs.clear();
  deferredNavigationWalks.clear();
  completedNavigationRoutes.clear();
  unresolvedNavigationRoutes.clear();
  destinationDemand.clear();
  destinationFields.clear();
  exhaustedDestinationKeys.clear();
  navigationPolicyJobs = 0;
  navigationCommuteJobs = 0;
  navigationActivePolicyJobs = 0;
  navigationServiceTurn = 0;
}

/** Runs one ledger slice and charges its nodes and wall time to this tick. */
function spendLedgerNodes(run: () => number): number {
  const startedAt = performance.now();
  const consumed = run();
  navigationTickWorkMs += performance.now() - startedAt;
  navigationTickWorkUsed += consumed;
  recordNavigationNodes(consumed);
  return consumed;
}

/** Rotate only serviced jobs; queued jobs that could not get a workspace keep their place. */
function serviceNavigationJob(job: NavigationJob, remaining: number): number {
  const consumed = spendLedgerNodes(() => advanceNavigationJob(job, Math.min(NAV_JOB_SLICE_NODES, remaining)));
  if (job.done) completeNavigationJob(job);
  else if (consumed > 0) {
    navigationJobs.delete(job.key);
    navigationJobs.set(job.key, job);
  }
  return consumed;
}

function queuedMovementScore(job: NavigationJob): number {
  return Math.max(0, job.distance - 2 * (navigationTickNumber - job.queuedAtTick));
}

function compareQueuedMovement(a: NavigationJob, b: NavigationJob): number {
  return Number(!!b.scratch) - Number(!!a.scratch) || queuedMovementScore(a) - queuedMovementScore(b);
}

/** One allowance: shared fields, then a 2:1:1 work commute, other movement, and policy rotation. */
export function advanceNavigationTick(): void {
  if (!navigationTickActive || (navigationJobs.size === 0 && destinationFields.size === 0)) return;
  let remaining = Math.max(0, navigationTickNodeAllowance - navigationTickWorkUsed);
  for (const shared of destinationFields.values()) {
    if (remaining === 0) return;
    if (shared.field.exhausted || shared.field.windowReached) continue;
    remaining -= spendLedgerNodes(() =>
      advanceDestinationField(shared.field, Math.min(NAV_FIELD_SLICE_NODES, remaining)).consumed);
  }
  let progressed = true;
  let firstPass = true;
  while (remaining > 0 && navigationJobs.size > 0 && progressed) {
    progressed = false;
    const commute: NavigationJob[] = [];
    const movement: NavigationJob[] = [];
    const policy: NavigationJob[] = [];
    for (const job of navigationJobs.values()) (job.commute ? commute : job.movement ? movement : policy).push(job);
    if (firstPass) {
      // Finish occupied workspaces first. Then admit short legs, with aging to avoid starving long walks.
      commute.sort(compareQueuedMovement);
      movement.sort(compareQueuedMovement);
      firstPass = false;
    }
    let commuteIndex = 0;
    let walkIndex = 0;
    let policyIndex = 0;
    while (remaining > 0 && (commuteIndex < commute.length || walkIndex < movement.length || policyIndex < policy.length)) {
      const haveCommute = commuteIndex < commute.length;
      const haveWalk = walkIndex < movement.length;
      const havePolicy = policyIndex < policy.length;
      const job = havePolicy && navigationServiceTurn === 3 ? policy[policyIndex++]
        : haveWalk && navigationServiceTurn === 1 ? movement[walkIndex++]
        : haveCommute ? commute[commuteIndex++]
        : haveWalk ? movement[walkIndex++] : policy[policyIndex++];
      const consumed = serviceNavigationJob(job, remaining);
      if (consumed > 0 || job.done) {
        remaining -= consumed;
        progressed = true;
        navigationServiceTurn = (navigationServiceTurn + 1) % 4;
      }
    }
  }
}

/** Blocked-goal routing as a resumable generator: nearest stand band first, then farther ones. */
function* goalRouteSteps(
  grid: PathGrid,
  sx: number,
  sy: number,
  goalX: number,
  goalY: number,
  goalBlocked: boolean,
  maxNodes: number,
  scratch: SearchScratch,
  firstSlice: number,
  work: SearchWork,
): Generator<number, RouteSearchResult, number> {
  if (!goalBlocked) {
    return yield* searchRouteSteps(grid, sx, sy, goalX, goalY, maxNodes, true, false, true, undefined,
      scratch, firstSlice, undefined, work);
  }
  const targets = new Uint8Array(grid.cols * grid.rows);
  let marked: { x: number; y: number }[] = [];
  let slice = firstSlice;
  for (const band of standTilesForWalker(grid, goalX, goalY, sx, sy)) {
    for (const tile of marked) targets[tile.y * grid.cols + tile.x] = 0;
    marked = band;
    for (const tile of band) targets[tile.y * grid.cols + tile.x] = 1;
    const inner = searchRouteSteps(grid, sx, sy, goalX, goalY, maxNodes, false, false, true, targets,
      scratch, slice, undefined, work);
    let step = inner.next();
    while (!step.done) {
      slice = yield step.value;
      step = inner.next(slice);
    }
    const result = step.value;
    if (result.path || result.hitNodeCap) return result;
  }
  return { path: null, cost: null, hitNodeCap: false };
}

/** Resolve a blocked route endpoint through the same nearest-stand-point owner used by restored settlers. */
function findNearestWalkable(grid: PathGrid, x: number, y: number): { x: number; y: number } | null {
  if (!grid.blocked[y * grid.cols + x]) return { x, y };
  return nearestWalkableTile(grid, x, y, (x + 0.5) * PATH_CELL, (y + 0.5) * PATH_CELL);
}

/** A* smoothing uses the same exact tile, corner and cliff traversal as the movement integrator. */
function hasLineOfSight(grid: PathGrid, x0: number, y0: number, x1: number, y1: number): boolean {
  return !segmentCrossesBlocked(grid,
    (x0 + 0.5) * PATH_CELL, (y0 + 0.5) * PATH_CELL,
    (x1 + 0.5) * PATH_CELL, (y1 + 0.5) * PATH_CELL, false, true);
}

/** A route search's verdict; `hitNodeCap` separates a spent node budget from a finished no-route search. */
interface RouteSearchResult {
  path: { x: number; y: number }[] | null;
  cost: number | null;
  hitNodeCap: boolean;
}

/** The road mask that actually grants tile-centre A* discounts. */
function pricedRoadMask(grid: PathGrid): Uint8Array | undefined {
  return grid.roadCost ?? (grid.roadSurfaces ? undefined : grid.road);
}

/** Directed fine step cost from (cx,cy) toward (cx+dx,cy+dy); Infinity when the edge is illegal. */
function walkStepCost(
  grid: PathGrid,
  cx: number,
  cy: number,
  dx: number,
  dy: number,
  pricedRoad: Uint8Array | undefined,
): number {
  const nx = cx + dx;
  const ny = cy + dy;
  if (nx < 0 || ny < 0 || nx >= grid.cols || ny >= grid.rows) return Infinity;
  const nIdx = ny * grid.cols + nx;
  if (grid.blocked[nIdx]) return Infinity;
  let step = dx !== 0 && dy !== 0 ? 1.4142 : 1;
  // A built road is cheaper than open ground, so the route follows the player's own paths.
  if (pricedRoad?.[nIdx]) step *= ROAD_STEP_COST;
  if (grid.elevation) {
    const cur = cy * grid.cols + cx;
    const delta = grid.elevation[nIdx] - grid.elevation[cur];
    // An impassable cliff: a single-tile elevation jump too steep to climb.
    if (Math.abs(delta) > CLIFF_STEP && !grid.bridge?.[cur] && !grid.bridge?.[nIdx]) return Infinity;
    step += delta > 0 ? delta * SLOPE_UP_COST : -delta * SLOPE_DOWN_COST;
  }
  return step;
}

/** Diagonal corner clearance: the same verdict the movement integrator applies to a step. */
function walkDiagonalClear(grid: PathGrid, cx: number, cy: number, dx: number, dy: number): boolean {
  if (dx === 0 || dy === 0) return true;
  let cache = diagonalClearance.get(grid);
  if (cache === null) {
    cache = new Uint8Array(grid.cols * grid.rows);
    diagonalClearance.set(grid, cache);
  }
  // Two bits per directed diagonal: 0 unknown, 1 clear, 2 blocked.
  const index = cy * grid.cols + cx;
  const shift = (Number(dx > 0) + 2 * Number(dy > 0)) * 2;
  const verdict = cache ? (cache[index] >> shift) & 3 : 0;
  if (verdict) return verdict === 1;
  const clear = !segmentCrossesBlocked(grid,
    (cx + 0.5) * PATH_CELL, (cy + 0.5) * PATH_CELL,
    (cx + dx + 0.5) * PATH_CELL, (cy + dy + 0.5) * PATH_CELL, false, true);
  if (cache) cache[index] |= (clear ? 1 : 2) << shift;
  return clear;
}

/**
 * Smallest possible fine step cost, so the hierarchy's lower bound stays admissible when downhill
 * slope discounts (and bridge spans over cliffs) undercut the flat step.
 */
function minFineStepCost(grid: PathGrid, pricedRoad: Uint8Array | undefined): number {
  const base = pricedRoad ? ROAD_STEP_COST : 1;
  return grid.elevation ? Math.max(0, base - 100 * SLOPE_DOWN_COST) : base;
}

/** The one fine edge rule the hierarchy reads, so macro costs cannot drift from A*. */
function fineEdgeCost(grid: PathGrid): PortalEdgeCost {
  const pricedRoad = pricedRoadMask(grid);
  return (x, y, dx, dy) => {
    const step = walkStepCost(grid, x, y, dx, dy, pricedRoad);
    return step === Infinity || !walkDiagonalClear(grid, x, y, dx, dy) ? Infinity : step;
  };
}

/**
 * The A* core as a resumable generator: it yields the nodes it just consumed when its slice is
 * spent, so one search can span several simulation ticks under the shared navigation ledger.
 * A synchronous caller drives it in one unbounded step and gets exactly the previous verdict.
 */
function* searchRouteSteps(
  grid: PathGrid,
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  maxNodes: number,
  scaleHeuristicForRoadCost: boolean,
  keepFullPath: boolean,
  collectMetrics: boolean,
  targets: Uint8Array | undefined,
  scratch: SearchScratch | undefined,
  firstSlice: number,
  region?: Uint8Array,
  work?: SearchWork,
): Generator<number, RouteSearchResult, number> {
  const { cols, rows, elevation } = grid;
  // Generated grids distinguish partial footprint coverage from tile-centre speed
  // eligibility. Older test grids without surface geometry retain their road mask.
  const pricedRoad = pricedRoadMask(grid);
  if (collectMetrics) recordFindPathCall();
  const rejected: RouteSearchResult = { path: null, cost: null, hitNodeCap: false };
  if (![sx, sy, tx, ty].every(Number.isInteger) || !Number.isFinite(maxNodes) || maxNodes < 0
    || sx < 0 || sy < 0 || sx >= cols || sy >= rows) {
    if (collectMetrics) recordPathEarlyReject();
    return rejected;
  }
  if (tx < 0 || ty < 0 || tx >= cols || ty >= rows) {
    if (collectMetrics) recordPathEarlyReject();
    return rejected;
  }

  // Resolve walkable neighbors if either endpoint falls on an obstacle. A target set already holds
  // walkable tiles, so resolving the blocked goal to one nearest tile would reintroduce the
  // distance-only choice this search exists to avoid.
  const startPt = findNearestWalkable(grid, sx, sy);
  const goalPt = targets ? null : findNearestWalkable(grid, tx, ty);
  if (!startPt || (!targets && !goalPt)) {
    if (collectMetrics) recordPathEarlyReject();
    return rejected;
  }

  const actualSx = startPt.x;
  const actualSy = startPt.y;
  const actualTx = goalPt ? goalPt.x : tx;
  const actualTy = goalPt ? goalPt.y : ty;
  const start = actualSy * cols + actualSx;
  const isTarget = targets
    ? (index: number) => targets[index] === 1
    : (index: number) => index === actualTy * cols + actualTx;

  if (isTarget(start)) {
    // A restored walker inside a blocked tile must be able to escape to the
    // neighbouring snapped endpoint, rather than receiving a false no-route.
    const escaped = (sx !== actualSx || sy !== actualSy)
      && !segmentCrossesBlocked(grid,
        (sx + 0.5) * PATH_CELL, (sy + 0.5) * PATH_CELL,
        (actualSx + 0.5) * PATH_CELL, (actualSy + 0.5) * PATH_CELL, true);
    if (!escaped) {
      // Already standing on a stand point of the target set: nothing left to walk.
      if (targets && sx === actualSx && sy === actualSy) {
        return { path: [{ x: actualSx, y: actualSy }], cost: 0, hitNodeCap: false };
      }
      if (collectMetrics) recordPathEarlyReject();
      return rejected;
    }
    return { path: [{ x: sx, y: sy }, { x: actualSx, y: actualSy }],
      cost: Math.hypot(actualSx - sx, actualSy - sy), hitNodeCap: false };
  }

  const { scores, parents, stamps, generation } = scratch
    ? beginScratchSearch(scratch)
    : beginPathSearch(cols * rows);

  // Cost searches need the discounted road heuristic for optimality. Bounded movement searches
  // use the stronger unscaled heuristic to avoid exhausting their node budget on remote roads.
  const cheapestStep = scaleHeuristicForRoadCost && pricedRoad ? ROAD_STEP_COST : 1;
  // A target set lies within GOAL_STAND_RINGS of the blocked goal; subtracting that radius keeps the
  // heuristic admissible for every candidate while still steering the search toward the goal.
  const anchorSlack = targets ? GOAL_STAND_RINGS : 0;
  const h = (x: number, y: number) => {
    const adx = Math.abs(x - actualTx);
    const ady = Math.abs(y - actualTy);
    return Math.max(0, Math.max(adx, ady) + 0.4142 * Math.min(adx, ady) - anchorSlack) * cheapestStep;
  };

  const open = scratch ? scratch.heap : (searchOpenSet ??= new OpenSetMinHeap());
  open.reset();
  scores[start] = 0;
  stamps[start] = generation;
  open.push(start, 0, h(actualSx, actualSy));
  let nodes = 0;
  let hitNodeCap = false;
  let sliceBudget = firstSlice;
  let stepsInSlice = 0;

  while (open.length > 0) {
    if (stepsInSlice >= sliceBudget) {
      sliceBudget = yield stepsInSlice;
      stepsInSlice = 0;
    }
    open.pop();
    const cur = open.lastNode;
    if (cur < 0) break;
    if (open.lastCost !== scores[cur]) continue;
    // A popped goal needs no further expansion even at the node budget.
    if (!isTarget(cur) && nodes >= maxNodes) {
      hitNodeCap = true;
      break;
    }
    nodes++;
    stepsInSlice++;
    if (work) work.consumed++;

    if (isTarget(cur)) {
      const path: { x: number; y: number }[] = [];
      let c = cur;
      while (c !== start && c >= 0) {
        path.push({ x: c % cols, y: (c / cols) | 0 });
        c = parents[c];
      }
      path.push({ x: actualSx, y: actualSy });
      path.reverse();

      // Preserve road tiles: line-of-sight smoothing can erase the faster road detour.
      // Slope-weighted A* costs must not be invalidated by geometrical LOS smoothing.
      if (pricedRoad || keepFullPath || elevation) {
        if (collectMetrics) recordPathNodes(nodes);
        if (collectMetrics) recordPathFound();
        return { path, cost: scores[cur], hitNodeCap: false };
      }
      const simplified: { x: number; y: number }[] = [path[0]];
      for (let i = 1; i < path.length - 1; i++) {
        const last = simplified[simplified.length - 1];
        if (!hasLineOfSight(grid, last.x, last.y, path[i + 1].x, path[i + 1].y)) {
          simplified.push(path[i]);
        }
      }
      simplified.push(path[path.length - 1]);

      if (collectMetrics) recordPathNodes(nodes);
      if (collectMetrics) recordPathFound();
      return { path: simplified, cost: scores[cur], hitNodeCap: false };
    }

    const cx = cur % cols;
    const cy = (cur / cols) | 0;

    for (let dir = 0; dir < DIR_COUNT; dir++) {
      const dx = DIR_DX[dir]!;
      const dy = DIR_DY[dir]!;
      const step = walkStepCost(grid, cx, cy, dx, dy, pricedRoad);
      if (step === Infinity) continue;
      const nx = cx + dx;
      const ny = cy + dy;
      const nIdx = ny * cols + nx;
      if (region && region[nIdx] === 0) continue;
      const ng = scores[cur] + step;
      if (ng < (stamps[nIdx] === generation ? scores[nIdx] : Infinity)) {
        // Only a cost-improving edge can change the route. Keep the same exact
        // diagonal corner, cliff and body-clearance verdict before relaxing it.
        if (!walkDiagonalClear(grid, cx, cy, dx, dy)) continue;
        scores[nIdx] = ng;
        parents[nIdx] = cur;
        stamps[nIdx] = generation;
        open.push(nIdx, ng, ng + h(nx, ny));
      }
    }
  }

  if (collectMetrics) recordPathNodes(nodes);
  if (collectMetrics) recordPathFailed();
  if (hitNodeCap) if (collectMetrics) recordPathMaxNodesExceeded();
  return { path: null, cost: null, hitNodeCap };
}

/** Synchronous A*: one unbounded step of the same resumable kernel. */
function searchRoute(
  grid: PathGrid,
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  maxNodes: number,
  scaleHeuristicForRoadCost: boolean,
  keepFullPath = false,
  collectMetrics = true,
  targets?: Uint8Array,
): RouteSearchResult {
  const pathProfileStart = collectMetrics ? profileStart() : 0;
  try {
    return searchRouteSteps(grid, sx, sy, tx, ty, maxNodes, scaleHeuristicForRoadCost,
      keepFullPath, collectMetrics, targets, undefined,
      Number.POSITIVE_INFINITY).next().value as RouteSearchResult;
  } finally {
    if (collectMetrics) profileEnd('pathfinding.findPath', pathProfileStart);
  }
}

/** Time-aware walking route; bounded recovery remains safe when a distant road expands A*. */
function walkRoute(
  grid: PathGrid,
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  maxNodes: number,
  collectMetrics = true,
  targets?: Uint8Array,
): RouteSearchResult {
  const optimal = searchRoute(grid, sx, sy, tx, ty, maxNodes, true, false, collectMetrics, targets);
  if (optimal.path || !optimal.hitNodeCap || !pricedRoadMask(grid)) return optimal;
  return searchRoute(grid, sx, sy, tx, ty, maxNodes, false, false, collectMetrics, targets);
}

/** A* over the grid — returns tile path (start..goal inclusive) or null. */
export function findPath(
  grid: PathGrid,
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  maxNodes?: number,
): { x: number; y: number }[] | null {
  return walkRoute(grid, sx, sy, tx, ty, maxNodes ?? searchNodeBudget(sx, sy, tx, ty)).path;
}

export type NavigationQuote =
  | { readonly status: 'priced'; readonly costTiles: number;
      readonly tiles: readonly Readonly<{ x: number; y: number }>[] }
  | { readonly status: 'unreachable' }
  | { readonly status: 'pending'; readonly reason: 'search-budget' | 'node-budget' | 'complexity-cap' | 'no-grid' };

interface SharedNavigationCache {
  entries: Map<string, Extract<NavigationQuote, { status: 'priced' | 'unreachable' }>>;
  tileCount: number;
}

const SHARED_ROUTE_CACHE_LIMIT = 1024;
const SHARED_ROUTE_TILE_LIMIT = 131072;
const SHARED_ROUTE_NODE_LIMIT = 131072;
let sharedRouteCaches = new WeakMap<PathGrid, SharedNavigationCache>();

/** Exact-search node ceiling: a consistent heuristic expands each cell at most once, so the cell count lets a wide road-scaled plateau finish instead of stalling forever. */
function exactSearchNodeCap(grid: PathGrid): number {
  return Math.max(SHARED_ROUTE_NODE_LIMIT, grid.cols * grid.rows);
}

const navigationComponents = new WeakMap<PathGrid, Int32Array>();

/**
 * A cheap negative-only connectivity check. It ignores slope, road prices and corner rules:
 * that graph contains every legal edge, so different components can never be joined by A*.
 */
function separatesNavigationEndpoints(grid: PathGrid, sx: number, sy: number, tx: number, ty: number): boolean {
  const { cols, rows, blocked } = grid;
  let labels = navigationComponents.get(grid);
  if (!labels) {
    labels = new Int32Array(cols * rows);
    const queue = new Int32Array(labels.length);
    let nextLabel = 0;
    for (let root = 0; root < labels.length; root++) {
      if (blocked[root] || labels[root]) continue;
      const label = ++nextLabel;
      let head = 0;
      let tail = 1;
      queue[0] = root;
      labels[root] = label;
      while (head < tail) {
        const cell = queue[head++];
        const x = cell % cols;
        const y = Math.floor(cell / cols);
        for (let dy = -1; dy <= 1; dy++) {
          const ny = y + dy;
          if (ny < 0 || ny >= rows) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            if (nx < 0 || nx >= cols) continue;
            const next = ny * cols + nx;
            if (blocked[next] || labels[next]) continue;
            labels[next] = label;
            queue[tail++] = next;
          }
        }
      }
    }
    navigationComponents.set(grid, labels);
  }
  return labels[sy * cols + sx] !== labels[ty * cols + tx];
}

/** One directed, immutable and generation-scoped route quote from the existing A*. */
export function getNavigationQuote(
  grid: PathGrid | null,
  start: Readonly<{ x: number; y: number }>,
  goal: Readonly<{ x: number; y: number }>,
  limits: Readonly<{ maxNodes: number; preview?: boolean; movement?: boolean; commute?: boolean }>,
): NavigationQuote {
  if (!grid) return { status: 'pending', reason: 'no-grid' };
  const { cols, rows, blocked } = grid;
  if (![start.x, start.y, goal.x, goal.y].every(Number.isInteger)
    || start.x < 0 || start.y < 0 || goal.x < 0 || goal.y < 0
    || start.x >= cols || goal.x >= cols || start.y >= rows || goal.y >= rows
    || blocked[start.y * cols + start.x] !== 0
    || blocked[goal.y * cols + goal.x] !== 0) {
    return { status: 'unreachable' };
  }
  let cache = sharedRouteCaches.get(grid);
  if (!cache) {
    cache = { entries: new Map(), tileCount: 0 };
    sharedRouteCaches.set(grid, cache);
  }
  const key = `${start.x},${start.y}>${goal.x},${goal.y}`;
  const existing = cache.entries.get(key);
  if (existing) {
    cache.entries.delete(key);
    cache.entries.set(key, existing);
    return existing;
  }
  if ((start.x !== goal.x || start.y !== goal.y)
    && (!Number.isFinite(limits.maxNodes) || Math.floor(limits.maxNodes) <= 0)) {
    return { status: 'pending', reason: 'search-budget' };
  }

  if (navigationTickActive && !limits.preview) {
    if (grid === currentGrid && separatesNavigationEndpoints(grid, start.x, start.y, goal.x, goal.y)) {
      return publishNavigationQuote(grid, start, goal, { path: null, cost: null, hitNodeCap: false });
    }
    // Inside a tick the ledger's resumable job is the only route owner: no synchronous A* burst.
    const pending = requestNavigationRoute({
      grid, sx: start.x, sy: start.y, tx: goal.x, ty: goal.y,
      maxNodes: exactSearchNodeCap(grid), exact: true, keepFullPath: true, purpose: 'quote', movement: limits.movement, commute: limits.commute,
    });
    if (!pending) return { status: 'pending', reason: 'search-budget' };
    return publishNavigationQuote(grid, start, goal, pending);
  }
  if (start.x === goal.x && start.y === goal.y) {
    return publishNavigationQuote(grid, start, goal,
      { path: [{ x: start.x, y: start.y }], cost: 0, hitNodeCap: false });
  }
  const maxNodes = Math.min(SHARED_ROUTE_NODE_LIMIT, Math.floor(limits.maxNodes));
  const found = searchRoute(grid, start.x, start.y, goal.x, goal.y, maxNodes, true, true);
  if (found.hitNodeCap) {
    return { status: 'pending',
      reason: maxNodes === SHARED_ROUTE_NODE_LIMIT ? 'complexity-cap' : 'node-budget' };
  }
  return publishNavigationQuote(grid, start, goal, found);
}

/** Builds, caches and returns the quote for one completed search verdict. */
function publishNavigationQuote(
  grid: PathGrid,
  start: Readonly<{ x: number; y: number }>,
  goal: Readonly<{ x: number; y: number }>,
  result: RouteSearchResult,
): Extract<NavigationQuote, { status: 'priced' | 'unreachable' }> {
  const quote: Extract<NavigationQuote, { status: 'priced' | 'unreachable' }> =
    result.path && result.cost !== null
      ? Object.freeze({ status: 'priced' as const, costTiles: result.cost,
          tiles: Object.freeze(result.path.map((p) => Object.freeze(p))) })
      : Object.freeze({ status: 'unreachable' as const });
  let cache = sharedRouteCaches.get(grid);
  if (!cache) {
    cache = { entries: new Map(), tileCount: 0 };
    sharedRouteCaches.set(grid, cache);
  }
  const key = `${start.x},${start.y}>${goal.x},${goal.y}`;
  // A job that finished inside its request may already have published this verdict.
  const existing = cache.entries.get(key);
  if (existing) return existing;
  const tiles = quote.status === 'priced' ? quote.tiles.length : 0;
  if (tiles <= SHARED_ROUTE_TILE_LIMIT) {
    while (cache.entries.size >= SHARED_ROUTE_CACHE_LIMIT
      || cache.tileCount + tiles > SHARED_ROUTE_TILE_LIMIT) {
      const oldest = cache.entries.keys().next().value;
      if (oldest === undefined) break;
      const removed = cache.entries.get(oldest)!;
      cache.tileCount -= removed.status === 'priced' ? removed.tiles.length : 0;
      cache.entries.delete(oldest);
    }
    cache.entries.set(key, quote);
    cache.tileCount += tiles;
  }
  return quote;
}

/** The cheapest route's step cost in tile units (roads cheaper, slopes taxed), or null if none. */
export function findRouteCost(
  grid: PathGrid,
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  maxNodes?: number,
): number | null {
  return findRouteCostOutcome(grid, sx, sy, tx, ty, maxNodes).cost;
}

/** The same cost search with its budget verdict, so a caller can tell no-route from a spent budget. */
export function findRouteCostOutcome(
  grid: PathGrid,
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  maxNodes?: number,
  preview = false,
): { cost: number | null; budgetExhausted: boolean } {
  const budget = maxNodes ?? searchNodeBudget(sx, sy, tx, ty);
  const valid = [sx, sy, tx, ty].every(Number.isInteger)
    && sx >= 0 && sy >= 0 && tx >= 0 && ty >= 0
    && sx < grid.cols && tx < grid.cols && sy < grid.rows && ty < grid.rows
    && grid.blocked[sy * grid.cols + sx] === 0 && grid.blocked[ty * grid.cols + tx] === 0;
  if (valid || (sx === tx && sy === ty)) {
    // Identical blocked endpoints cannot be priced by snapping both coordinates to a nearby
    // tile: that would fabricate a positive-cost trip to the same inaccessible location.
    const quote = getNavigationQuote(grid, { x: sx, y: sy }, { x: tx, y: ty },
      { maxNodes: budget, preview });
    return { cost: quote.status === 'priced' ? quote.costTiles : null,
      budgetExhausted: quote.status === 'pending' };
  }
  // A blocked single-tile route has no walkable position to price; endpoint recovery would invent a leg.
  if (sx === tx && sy === ty) return { cost: null, budgetExhausted: false };
  if (navigationTickActive && !preview) {
    const pending = requestNavigationRoute({
      grid, sx, sy, tx, ty, maxNodes: exactSearchNodeCap(grid),
      exact: true, keepFullPath: false, purpose: 'cost',
    });
    if (!pending) return { cost: null, budgetExhausted: true };
    return { cost: pending.cost, budgetExhausted: pending.hitNodeCap };
  }
  const result = searchRoute(grid, sx, sy, tx, ty, budget, true);
  return { cost: result.cost, budgetExhausted: result.hitNodeCap };
}

/** Tile path → world-coordinate waypoints (tile centers). */
export function pathWaypoints(path: readonly Readonly<{ x: number; y: number }>[]): { x: number; y: number }[] {
  const half = PATH_CELL / 2;
  return path.map((p) => ({ x: p.x * PATH_CELL + half, y: p.y * PATH_CELL + half }));
}

/** Keep road turns while merging collinear tiles into safe longer steering legs. */
function collapseStraightWaypoints(points: { x: number; y: number }[]): { x: number; y: number }[] {
  if (points.length < 3) return points;
  const result = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const before = points[i - 1];
    const at = points[i];
    const after = points[i + 1];
    const ax = Math.sign(at.x - before.x);
    const ay = Math.sign(at.y - before.y);
    const bx = Math.sign(after.x - at.x);
    const by = Math.sign(after.y - at.y);
    if (ax !== bx || ay !== by) result.push(at);
  }
  result.push(points[points.length - 1]);
  return result;
}

/** Shortest distance from a point to the rectangle of the cell whose top-left corner is (left, top). */
function distanceToCell(px: number, py: number, left: number, top: number): number {
  const dx = Math.max(left - px, 0, px - (left + PATH_CELL));
  const dy = Math.max(top - py, 0, py - (top + PATH_CELL));
  return Math.hypot(dx, dy);
}

/**
 * Whether a walk segment brings the walker's body closer than its radius to a blocked cell beside
 * `tx,ty`. Cells the walk already starts inside are exempt, so it can always step away from a wall.
 */
function segmentHugsBlockedCell(
  grid: PathGrid, x0: number, y0: number, x1: number, y1: number, tx: number, ty: number,
): boolean {
  const { cols, rows, blocked } = grid;
  const minX = Math.min(x0, x1) - WALKER_BODY_RADIUS_PX;
  const maxX = Math.max(x0, x1) + WALKER_BODY_RADIUS_PX;
  const minY = Math.min(y0, y1) - WALKER_BODY_RADIUS_PX;
  const maxY = Math.max(y0, y1) + WALKER_BODY_RADIUS_PX;
  for (let ny = ty - 1; ny <= ty + 1; ny++) {
    if (ny < 0 || ny >= rows) continue;
    for (let nx = tx - 1; nx <= tx + 1; nx++) {
      if (nx < 0 || nx >= cols || (nx === tx && ny === ty)) continue;
      if (!blocked[ny * cols + nx]) continue;
      const left = nx * PATH_CELL;
      const top = ny * PATH_CELL;
      // The walk starts inside this cell's clearance: moving away from it must stay possible.
      if (distanceToCell(x0, y0, left, top) < WALKER_BODY_RADIUS_PX) continue;
      if (left > maxX || left + PATH_CELL < minX || top > maxY || top + PATH_CELL < minY) continue;
      const nearest = Math.min(
        distanceToCell(x0, y0, left, top),
        distanceToCell(x1, y1, left, top),
        distanceToSegment(left, top, x0, y0, x1, y1),
        distanceToSegment(left + PATH_CELL, top, x0, y0, x1, y1),
        distanceToSegment(left, top + PATH_CELL, x0, y0, x1, y1),
        distanceToSegment(left + PATH_CELL, top + PATH_CELL, x0, y0, x1, y1),
      );
      if (nearest < WALKER_BODY_RADIUS_PX) return true;
    }
  }
  return false;
}

/**
 * The one exact supercover walkability traversal used by direct-line checks, waypoint smoothing
 * and physical walk steps. A blocked origin may be exited by the stepper, never entered later.
 * Route geometry (`keepBodyClear`) also keeps the walker's body radius off every wall; a physical
 * step does not, so a destination that itself sits close to a wall stays reachable.
 */
function segmentCrossesBlocked(
  grid: PathGrid,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  allowBlockedStart: boolean,
  keepBodyClear = false,
  additionalBlocked?: (tx: number, ty: number) => boolean,
): boolean {
  if (!Number.isFinite(x0) || !Number.isFinite(y0)
    || !Number.isFinite(x1) || !Number.isFinite(y1)) return true;

  const { cols, rows, blocked, elevation } = grid;
  let tx = Math.floor(x0 / PATH_CELL);
  let ty = Math.floor(y0 / PATH_CELL);
  const originX = tx;
  const originY = ty;
  const goalX = Math.floor(x1 / PATH_CELL);
  const goalY = Math.floor(y1 / PATH_CELL);
  // Most physical steps and stand checks stay in one cell. No corner or cliff transition
  // is possible there; body-clearance callers still use the full traversal.
  if (!keepBodyClear && tx === goalX && ty === goalY) {
    if (tx < 0 || ty < 0 || tx >= cols || ty >= rows) return true;
    return !allowBlockedStart && (!!blocked[ty * cols + tx] || !!additionalBlocked?.(tx, ty));
  }
  const dx = x1 - x0;
  const dy = y1 - y0;
  const stepX = Math.sign(dx);
  const stepY = Math.sign(dy);
  const deltaX = dx === 0 ? Infinity : PATH_CELL / Math.abs(dx);
  const deltaY = dy === 0 ? Infinity : PATH_CELL / Math.abs(dy);
  let nextX = stepX > 0 ? ((tx + 1) * PATH_CELL - x0) / dx
    : stepX < 0 ? (tx * PATH_CELL - x0) / dx : Infinity;
  let nextY = stepY > 0 ? ((ty + 1) * PATH_CELL - y0) / dy
    : stepY < 0 ? (ty * PATH_CELL - y0) / dy : Infinity;
  let lastElevation: number | null = null;
  let lastBridge = false;

  const isBlocked = (cellX: number, cellY: number, fromElevation: number | null): boolean => {
    if (cellX < 0 || cellY < 0 || cellX >= cols || cellY >= rows) return true;
    const index = cellY * cols + cellX;
    if ((blocked[index] || additionalBlocked?.(cellX, cellY)) && !(allowBlockedStart && cellX === originX && cellY === originY)) return true;
    return !!elevation && fromElevation !== null
      && !lastBridge && !grid.bridge?.[index]
      && Math.abs(elevation[index] - fromElevation) > CLIFF_STEP;
  };

  const maxTransitions = Math.abs(goalX - tx) + Math.abs(goalY - ty);
  for (let crossed = 0; crossed <= maxTransitions; crossed++) {
    if (isBlocked(tx, ty, lastElevation)) return true;
    if (keepBodyClear && segmentHugsBlockedCell(grid, x0, y0, x1, y1, tx, ty)) return true;
    if (elevation && tx >= 0 && ty >= 0 && tx < cols && ty < rows) {
      lastElevation = elevation[ty * cols + tx];
      lastBridge = !!grid.bridge?.[ty * cols + tx];
    }
    if (tx === goalX && ty === goalY) return false;

    if (tx === goalX && ty !== goalY) {
      ty += stepY;
      nextY += deltaY;
    } else if (ty === goalY && tx !== goalX) {
      tx += stepX;
      nextX += deltaX;
    } else if (nextX < nextY) {
      tx += stepX;
      nextX += deltaX;
    } else if (nextY < nextX) {
      ty += stepY;
      nextY += deltaY;
    } else {
      const crossX = tx !== goalX;
      const crossY = ty !== goalY;
      if (crossX && crossY && (isBlocked(tx + stepX, ty, lastElevation)
        || isBlocked(tx, ty + stepY, lastElevation))) return true;
      if (crossX) { tx += stepX; nextX += deltaX; }
      if (crossY) { ty += stepY; nextY += deltaY; }
    }
  }
  return true;
}

/** A direct line is blocked if any crossed tile, diagonal corner or cliff is impassable. */
export function lineCrossesBlocked(
  grid: PathGrid,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): boolean {
  recordLineCheck();
  return segmentCrossesBlocked(grid, x0, y0, x1, y1, false);
}

/** Module-level "current map" for pathing — set once per tick by the sim. */
let currentGrid: PathGrid | null = null;

/** A cached route stays valid while the settler walks it; reuse ends only when the settler leaves
 *  the current segment (interrupted elsewhere), not on ordinary forward progress. */
const PATH_CACHE_OFF_ROUTE_TOLERANCE = PATH_CELL * 2;

/**
 * How close a walker must come to a waypoint before the route advances — half a tile, so a
 * corner is **reached** and not passed at a tile's distance.
 */
const PATH_WAYPOINT_REACHED_PX = PATH_CELL * 0.5;

/** Perpendicular distance from (px,py) to the segment (ax,ay)-(bx,by). */
function distanceToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
  return Math.hypot(px - (ax + abx * t), py - (ay + aby * t));
}

const PATH_CACHE_LIMIT = 4096;

interface CachedPath {
  grid: PathGrid;
  map: WorldMap | null;
  /** The mover that owns this entry, regardless of the activity-specific cache key. */
  walkerId: number;
  targetX: number;
  targetY: number;
  startTileX: number;
  startTileY: number;
  waypoints: { x: number; y: number }[] | null;
  /** A clear walk rejected a road detour; keep direct travel cached across tiles. */
  directDetourRejected?: boolean;
  /** The navigation ledger still owes this leg a route; not a saved waypoint hit. */
  pending?: boolean;
  /** Waypoint the settler is currently walking toward, so progress survives a cache hit. */
  nextIndex: number;
}

const pathCache = new Map<string, CachedPath>();

/** Discard every route for a stuck walker, including leisure and social destinations. */
export function invalidateCommutePathsForWalker(entityId: number): void {
  for (const [key, route] of pathCache) {
    if (route.walkerId === entityId) pathCache.delete(key);
  }
}


let currentPathMap: WorldMap | null = null;

export function setCurrentPathMap(map: WorldMap | null, buildings?: Building[]): void {
  const next = map ? getPathGrid(map, buildings) : null;
  if (next !== currentGrid || map !== currentPathMap) {
    if (map !== currentPathMap) pathCache.clear();
    currentPathMap = map;
    currentGrid = next;
    clearNavigationState();
  }
}

/** The grid the sim last handed the path owner; null before the first tick or in a bare fixture. */
export function getCurrentPathGrid(): PathGrid | null {
  return currentGrid;
}

/**
 * What blocks the straight line for a walk that the path owner has to route around. Terrain wins
 * when both terrain and a structure cross the line, because a bridge/ford is the useful remedy.
 */
export type RouteBlockReason = 'terrain' | 'structure';

export function getRouteBlockReason(
  map: WorldMap | null,
  buildings: Building[] | undefined,
  from: { x: number; y: number },
  to: { x: number; y: number },
): RouteBlockReason | null {
  if (!map) return null;
  const grid = getReadOnlyPathGrid(map, buildings);
  if (!segmentCrossesBlocked(grid, from.x, from.y, to.x, to.y, false)) return null;
  // The terrain layer keeps bridges/roads out of the verdict: if the line still crosses it, the
  // obstacle is water, a rock or other impassable ground rather than a building.
  const terrainOnly = grid.terrainBlocked ? { ...grid, blocked: grid.terrainBlocked } : undefined;
  if (terrainOnly && segmentCrossesBlocked(terrainOnly, from.x, from.y, to.x, to.y, false)) {
    return 'terrain';
  }
  return 'structure';
}

/** What the path owner has to say about one leg of a walk. */
export type RouteObstruction =
  /** The straight line is walkable — the sim steers directly, no route needed. */
  | 'clear'
  /** The line is blocked but a detour exists: the walk follows waypoints around it. */
  | 'rerouting'
  /** The line is blocked, but the bounded search has not proved reachability either way. */
  | 'pending'
  /** The line is blocked and no route exists — the walk stops. */
  | 'blocked';

/**
 * Read-only twin of {@link steerWithPath}: reports what the path owner would do for this leg
 * without writing velocity, position or the steering cache.
 */
export function getRouteObstruction(
  map: WorldMap | null,
  buildings: Building[] | undefined,
  from: { x: number; y: number },
  to: { x: number; y: number },
): RouteObstruction {
  if (!map) return 'clear';
  const grid = getReadOnlyPathGrid(map, buildings);
  if (!segmentCrossesBlocked(grid, from.x, from.y, to.x, to.y, false)) return 'clear';

  const startTx = Math.floor(from.x / PATH_CELL);
  const startTy = Math.floor(from.y / PATH_CELL);
  const goalTx = Math.floor(to.x / PATH_CELL);
  const goalTy = Math.floor(to.y / PATH_CELL);
  // Mirror `steerWithPath`: a destination that cannot be stood on is approached from the walker's side.
  const goalBlocked = tileBlockedForWalker(grid, goalTx, goalTy);
  const result = routeToBlockedGoal(grid, startTx, startTy, goalTx, goalTy, goalBlocked, false,
    SHARED_ROUTE_NODE_LIMIT, true);
  if (result.path && result.path.length > 1) return 'rerouting';
  return result.hitNodeCap ? 'pending' : 'blocked';
}

/** Read the movement owner's definitive failure without launching a second search. */
export function hasUnreachableWalkTarget(entity: Entity, x: number, y: number, cacheKey: string, grid = currentGrid): boolean {
  const cached = pathCache.get(cacheKey);
  return !!cached && cached.grid === grid && cached.walkerId === entity.id
    && cached.targetX === x && cached.targetY === y
    && cached.startTileX === Math.floor(entity.x / PATH_CELL)
    && cached.startTileY === Math.floor(entity.y / PATH_CELL)
    && cached.waypoints === null && !cached.directDetourRejected && !cached.pending;
}

/**
 * Steer an entity toward a target, routing around obstacles when the direct line is blocked.
 * `pending` means the ledger still owes this leg a route: hold position and ask again next tick.
 */
export function steerWithPath(
  entity: Entity,
  targetX: number,
  targetY: number,
  speed: number,
  cacheKey: string,
  grid = currentGrid,
  commute = false,
): 'arrived' | 'path' | 'direct' | 'blocked' | 'pending' {
  const dx = targetX - entity.x;
  const dy = targetY - entity.y;
  const dist = Math.hypot(dx, dy) || 1;
  if (![entity.x, entity.y, targetX, targetY, speed].every(Number.isFinite) || speed < 0) {
    entity.vx = 0;
    entity.vy = 0;
    pathCache.delete(cacheKey);
    return 'blocked';
  }
  if (dist <= PATH_ARRIVAL_DISTANCE_PX) {
    pathCache.delete(cacheKey);
    entity.vx = 0;
    entity.vy = 0;
    return 'arrived';
  }
  if (!grid) return 'direct';

  const acceptedRoute = pathCache.get(cacheKey);
  const continueAcceptedRoute = !!acceptedRoute?.waypoints && acceptedRoute.waypoints.length > 1
    && (acceptedRoute.grid === grid || (grid === currentGrid && currentPathMap !== null && acceptedRoute.map === currentPathMap))
    && acceptedRoute.walkerId === entity.id
    && acceptedRoute.targetX === targetX && acceptedRoute.targetY === targetY;
  // Accepted routes only need their next leg checked; defer the full goal chord until replanning.
  let directBlocked = !continueAcceptedRoute && lineCrossesBlocked(grid, entity.x, entity.y, targetX, targetY);
  const hasPricedRoad = !!pricedRoadMask(grid);
  const considerRoadDetour = !directBlocked && hasPricedRoad
    && (!navigationTickActive || navigationJobs.size < NAV_OPTIONAL_DETOUR_BACKLOG);
  if (directBlocked || considerRoadDetour || continueAcceptedRoute) {
    let cached = acceptedRoute;
    if (cached && ((!continueAcceptedRoute && cached.grid !== grid) || cached.walkerId !== entity.id || cached.targetX !== targetX || cached.targetY !== targetY
      || (cached.directDetourRejected && (directBlocked
        || Math.abs(cached.startTileX - Math.floor(entity.x / PATH_CELL))
          + Math.abs(cached.startTileY - Math.floor(entity.y / PATH_CELL)) >= ROAD_DETOUR_RECHECK_TILES))
      || (cached.waypoints === null && !cached.directDetourRejected && (cached.startTileX !== Math.floor(entity.x / PATH_CELL)
        || cached.startTileY !== Math.floor(entity.y / PATH_CELL))))) {
      cached = undefined;
    }
    // A pending cache entry is not a verdict. Read the shared result now; an unfinished
    // request touches its existing job and does not lose its place.
    if (cached?.pending) cached = undefined;
    // Reuse the route while the settler is still walking it; advance past reached waypoints and
    // recompute only when the settler has left the current segment (interrupted elsewhere).
    if (cached !== undefined && cached.waypoints !== null && cached.waypoints.length > 1) {
      while (
        cached.nextIndex < cached.waypoints.length - 1
        && Math.hypot(
          cached.waypoints[cached.nextIndex].x - entity.x,
          cached.waypoints[cached.nextIndex].y - entity.y,
        ) < PATH_WAYPOINT_REACHED_PX
      ) {
        cached.nextIndex++;
      }
      const prev = cached.waypoints[cached.nextIndex - 1];
      const next = cached.waypoints[cached.nextIndex];
      if (distanceToSegment(entity.x, entity.y, prev.x, prev.y, next.x, next.y) > PATH_CACHE_OFF_ROUTE_TOLERANCE
        || segmentCrossesBlocked(grid, entity.x, entity.y, next.x, next.y, true)) {
        cached = undefined;
      } else {
        cached.grid = grid;
      }
    }
    if (cached === undefined) {
      if (continueAcceptedRoute) directBlocked = lineCrossesBlocked(grid, entity.x, entity.y, targetX, targetY);
      recordPathCacheMiss();
      const startTx = Math.floor(entity.x / PATH_CELL);
      const startTy = Math.floor(entity.y / PATH_CELL);
      const goalTx = Math.floor(targetX / PATH_CELL);
      const goalTy = Math.floor(targetY / PATH_CELL);
      const startBlocked = tileBlockedForWalker(grid, startTx, startTy);
      const goalBlocked = tileBlockedForWalker(grid, goalTx, goalTy);
      // One route authority: a blocked destination uses its stand bands, a clear one the shared
      // quote cache. Inside a tick both are resumable jobs on the shared navigation ledger; outside
      // one (tooling and tests) the same kernel completes synchronously under the complexity cap.
      const searchBudget = SHARED_ROUTE_NODE_LIMIT;
      const shared = startBlocked || goalBlocked ? null : getNavigationQuote(grid,
        { x: startTx, y: startTy }, { x: goalTx, y: goalTy }, { maxNodes: searchBudget, movement: directBlocked, commute: directBlocked && commute });
      const goalRoute = startBlocked || goalBlocked
        ? routeToBlockedGoal(grid, startTx, startTy, goalTx, goalTy, goalBlocked, true, searchBudget, false, commute)
        : null;
      const routeCost = shared?.status === 'priced' ? shared.costTiles : goalRoute?.cost ?? null;
      const routeTiles = shared?.status === 'priced' ? shared.tiles : goalRoute?.path ?? null;
      // Blocked goals skip the shared quote, but an unfinished stand search is pending too.
      const routePending = goalRoute?.hitNodeCap === true
        || (shared?.status === 'pending' && !goalRoute?.path);
      // Compare costs with actual first/last legs, not tile-centre A* against exact world distance.
      const startCentreX = (startTx + 0.5) * PATH_CELL;
      const startCentreY = (startTy + 0.5) * PATH_CELL;
      const goalCentreX = (goalTx + 0.5) * PATH_CELL;
      const goalCentreY = (goalTy + 0.5) * PATH_CELL;
      const routeTravel = routeCost === null ? Infinity : routeCost * PATH_CELL
        + Math.hypot(entity.x - startCentreX, entity.y - startCentreY)
        + Math.hypot(targetX - goalCentreX, targetY - goalCentreY);
      const savesTime = !directBlocked && hasPricedRoad
        && !!routeTiles && routeTiles.length > 1 && routeTravel + 0.000001 < dist;
      let waypoints = routeTiles && (directBlocked || savesTime)
        ? collapseStraightWaypoints(pathWaypoints(routeTiles)) : null;
      // The final A* tile centre is not necessarily the requested destination.
      if (waypoints && !goalBlocked && (waypoints.at(-1)!.x !== targetX || waypoints.at(-1)!.y !== targetY)) {
        waypoints.push({ x: targetX, y: targetY });
      }
      const startIsBlocked = startTx >= 0 && startTy >= 0
        && startTx < grid.cols && startTy < grid.rows
        && grid.blocked[startTy * grid.cols + startTx] === 1;
      if (waypoints && startIsBlocked) {
        waypoints = [{ x: entity.x, y: entity.y }, ...waypoints];
      }
      cached = {
        grid,
        map: grid === currentGrid ? currentPathMap : null,
        walkerId: entity.id,
        waypoints, nextIndex: waypoints && waypoints.length > 1 ? 1 : 0,
        targetX, targetY, startTileX: startTx, startTileY: startTy,
        directDetourRejected: !directBlocked && !savesTime,
        pending: routePending && !waypoints,
      };
      pathCache.delete(cacheKey);
      if (pathCache.size >= PATH_CACHE_LIMIT) {
        const oldestKey = pathCache.keys().next().value;
        if (oldestKey !== undefined) pathCache.delete(oldestKey);
      }
      pathCache.set(cacheKey, cached);
    } else {
      pathCache.delete(cacheKey);
      pathCache.set(cacheKey, cached);
      // A pending null route deliberately throttles retries; it is not a saved waypoint hit.
      if (cached.waypoints !== null || cached.directDetourRejected) recordPathCacheHit();
    }

    const wp = cached.waypoints;
    if (wp && wp.length > 1) {
      const next = wp[cached.nextIndex];
      const ndx = next.x - entity.x;
      const ndy = next.y - entity.y;
      const nd = Math.hypot(ndx, ndy);
      if (nd <= PATH_ARRIVAL_DISTANCE_PX && cached.nextIndex === wp.length - 1
        && isGroundWalkableAt(targetX, targetY, grid) === false) {
        entity.vx = 0;
        entity.vy = 0;
        return 'blocked';
      }
      if (nd === 0) {
        entity.vx = 0;
        entity.vy = 0;
        return 'path';
      }

      // The step integrator applies the road multiplier later: cap the base velocity now.
      // This prevents skipping a corner waypoint while keeping long straight road legs fast.
      // Some travel integrators apply the road boost after steering. Always cap for the
      // maximum possible multiplier, including a move that starts just before a road.
      // Otherwise a fast step crosses a short corner and invalidates its cached route.
      const boundedSpeed = Math.min(speed, nd / ROAD_SPEED_MULT);
      entity.vx = (ndx / nd) * boundedSpeed;
      entity.vy = (ndy / nd) * boundedSpeed;
      faceVelocity(entity);
      return 'path';
    }
    if (cached.pending) {
      // The ledger still owes this leg a route: hold position instead of pressing into the blocker.
      entity.vx = 0;
      entity.vy = 0;
      return directBlocked ? 'pending' : 'direct';
    }
  }
  if (directBlocked) {
    entity.vx = 0;
    entity.vy = 0;
    return 'blocked';
  }
  return 'direct';
}

/**
 * Integrator verdict from the same traversal as A* smoothing and line checks.
 * A walker on blocked ground can leave its start cell, but cannot enter any other blocked cell.
 */
export function isWalkStepAllowed(
  fromX: number, fromY: number, toX: number, toY: number,
  grid: PathGrid | null = currentGrid,
  additionalBlocked?: (tx: number, ty: number) => boolean,
): boolean {
  return !grid || !segmentCrossesBlocked(grid, fromX, fromY, toX, toY, true, false, additionalBlocked);
}

/**
 * Whether a walker may **stand** on the ground at a world point — the grid's verdict with no step
 * exemption, so a stand point can move off water, reserved decor or a wall footprint.
 */
export function isGroundWalkableAt(x: number, y: number, grid: PathGrid | null = currentGrid): boolean {
  // Standing is a zero-length segment without the blocked-start escape rule.
  // Reuse the same owner as every other walking verdict; do not repeat grid indexing.
  return !grid || !segmentCrossesBlocked(grid, x, y, x, y, false);
}

/** Walk-speed ownership uses the same completed-road mask as A* and commute pricing. */
export function isOnWalkableRoadAt(x: number, y: number): boolean {
  const grid = currentGrid;
  if (!grid?.road) return false;
  const tx = Math.floor(x / PATH_CELL);
  const ty = Math.floor(y / PATH_CELL);
  return tx >= 0 && ty >= 0 && tx < grid.cols && ty < grid.rows
    && grid.blocked[ty * grid.cols + tx] === 0
    && grid.road[ty * grid.cols + tx] === 1
    && (grid.roadSurfaces?.get(ty * grid.cols + tx)?.some((b) =>
      isRoadSurfacePoint(b, x, y)) ?? true);
}
