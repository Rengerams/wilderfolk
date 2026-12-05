/**
 * Grid pathfinding over the terrain map — bounded A* over the cached walkability grid, with
 * routes cached per walker; no route means stop rather than walk through a barrier.
 */
import type { Building, Entity, WorldMap, WorldState } from './gameTypes';
import { envFlagOn } from './envFlags';
import { BUILDING_CONFIGS, BuildingType, PATH_CELL } from './gameTypes';
import {
  Walkability,
  getTerrainRevision,
  isWalkableTerrainType,
  tileAt,
} from './terrain/terrainGrid';
import { profileStart, profileEnd } from './performanceProfiler';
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
} from './pathfindingMetrics';
import { faceVelocity, ROAD_SPEED_MULT } from './simulation/movementSteering';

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
/** Walker-only recovery above the distance-priced starting budget. No second A* owner. */
const PATH_MAX_WALK_RETRY_NODES = 96000;
const PATH_PENDING_RETRY_DECISIONS = 8;
const PATH_PENDING_CAP_RETRY_DECISIONS = 128;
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
    return readOnlyGridCache;
  }
  readOnlyGridCache = buildPathGrid(map, buildings);
  readOnlyGridCacheSeed = cacheKey;
  readOnlyGridCacheMap = map;
  return readOnlyGridCache;
}

/**
 * Choose the geometrically closest walkable tile centre. Scan Chebyshev rings in order, but
 * keep looking while a future ring can still contain a *closer* centre than the best so far.
 * This shared owner also lets A* recover from a blocked endpoint more than three tiles deep.
 */
/** Resumable nearest-tile ring scan. The synchronous recovery API consumes the same cursor. */
class NearestWalkableSearch {
  private readonly grid: PathGrid;
  private readonly startX: number;
  private readonly startY: number;
  private readonly worldX: number;
  private readonly worldY: number;
  private readonly additionalBlocked?: (tx: number, ty: number) => boolean;
  private readonly maxRadius: number;
  private readonly worldInsideStart: boolean;
  private radius = 1;
  private ringStarted = false;
  private minX = 0;
  private maxX = 0;
  private minY = 0;
  private maxY = 0;
  private tx = 0;
  private ty = 0;
  private best: { x: number; y: number } | null = null;
  private bestDistanceSq = Infinity;
  private done = false;
  private steps = 0;

  constructor(grid: PathGrid, startX: number, startY: number, worldX: number, worldY: number,
    additionalBlocked?: (tx: number, ty: number) => boolean) {
    this.grid = grid;
    this.startX = startX;
    this.startY = startY;
    this.worldX = worldX;
    this.worldY = worldY;
    this.additionalBlocked = additionalBlocked;
    this.maxRadius = Math.max(grid.cols, grid.rows);
    this.worldInsideStart = worldX >= startX * PATH_CELL && worldX < (startX + 1) * PATH_CELL
      && worldY >= startY * PATH_CELL && worldY < (startY + 1) * PATH_CELL;
  }

  get work(): number { return this.steps; }

  get result(): { x: number; y: number } | null { return this.done ? this.best : null; }

  advance(allowance: number): boolean {
    const { cols, rows, blocked } = this.grid;
    while (!this.done && allowance > 0) {
      allowance--;
      this.steps++;
      if (!this.ringStarted) {
        if (this.radius > this.maxRadius) {
          this.done = true;
          break;
        }
        this.minX = Math.max(0, this.startX - this.radius);
        this.maxX = Math.min(cols - 1, this.startX + this.radius);
        this.minY = Math.max(0, this.startY - this.radius);
        this.maxY = Math.min(rows - 1, this.startY + this.radius);
        this.tx = this.minX;
        this.ty = this.minY;
        this.ringStarted = true;
        continue;
      }
      if (this.ty > this.maxY) {
        if (this.best && this.worldInsideStart
          && this.bestDistanceSq <= ((this.radius + 0.5) * PATH_CELL) ** 2) {
          this.done = true;
          break;
        }
        this.radius++;
        this.ringStarted = false;
        continue;
      }
      if (this.tx > this.maxX) {
        this.ty++;
        this.tx = this.minX;
        continue;
      }
      const tx = this.tx;
      const ty = this.ty;
      const onEdgeRow = ty === this.minY || ty === this.maxY;
      this.tx += onEdgeRow ? 1 : Math.max(1, this.maxX - this.minX);
      if (blocked[ty * cols + tx] !== 0 || this.additionalBlocked?.(tx, ty)) continue;
      const dx = (tx + 0.5) * PATH_CELL - this.worldX;
      const dy = (ty + 0.5) * PATH_CELL - this.worldY;
      const distanceSq = dx * dx + dy * dy;
      if (distanceSq >= this.bestDistanceSq) continue;
      this.bestDistanceSq = distanceSq;
      this.best = { x: tx, y: ty };
    }
    return this.done;
  }
}

function nearestWalkableTile(
  grid: PathGrid, startX: number, startY: number, worldX: number, worldY: number,
  additionalBlocked?: (tx: number, ty: number) => boolean,
): { x: number; y: number } | null {
  const scan = new NearestWalkableSearch(grid, startX, startY, worldX, worldY, additionalBlocked);
  scan.advance(Infinity);
  return scan.result;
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
function* standTargetBands(
  grid: PathGrid, goalX: number, goalY: number, fromX: number, fromY: number,
): Generator<void, Set<number>[]> {
  const bands = new Map<number, Set<number>>();
  let nearest = Infinity;
  let farthest = -Infinity;
  const maxX = Math.min(grid.cols - 1, goalX + GOAL_STAND_RINGS);
  const maxY = Math.min(grid.rows - 1, goalY + GOAL_STAND_RINGS);
  for (let y = Math.max(0, goalY - GOAL_STAND_RINGS); y <= maxY; y++) {
    for (let x = Math.max(0, goalX - GOAL_STAND_RINGS); x <= maxX; x++) {
      const index = y * grid.cols + x;
      if (grid.blocked[index] === 0 && (x !== fromX || y !== fromY)) {
        const distance = Math.round(Math.hypot(x - fromX, y - fromY));
        const targets = bands.get(distance);
        if (targets) targets.add(index);
        else bands.set(distance, new Set([index]));
        nearest = Math.min(nearest, distance);
        farthest = Math.max(farthest, distance);
      }
      yield;
    }
  }
  const ordered: Set<number>[] = [];
  for (let distance = nearest; distance <= farthest; distance++) {
    const targets = bands.get(distance);
    if (targets) ordered.push(targets);
    yield;
  }
  return ordered;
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
  demand?: NavigationDemand,
): RouteSearchResult<readonly Readonly<{ x: number; y: number }>[]> {
  const budget = maxNodes ?? searchNodeBudget(sx, sy, goalX, goalY);
  if (collectMetrics && isScheduledNavigationGrid(grid)) {
    const quote = getNavigationQuote(grid, { x: sx, y: sy }, { x: goalX, y: goalY },
      { maxNodes: budget, demand, endpointPolicy: 'walker' });
    return { path: quote.status === 'priced' ? quote.tiles : null,
      cost: quote.status === 'priced' ? quote.costTiles : null,
      hitNodeCap: quote.status === 'pending' };
  }
  if (!goalBlocked) {
    return walkRoute(grid, sx, sy, goalX, goalY, budget, collectMetrics);
  }
  const scan = standTargetBands(grid, goalX, goalY, sx, sy);
  let step = scan.next();
  while (!step.done) step = scan.next();
  for (const targets of step.value) {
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
  navigationByWorld = new WeakMap();
  activeNavigation = undefined;
  wildlifePathGrids = new WeakMap<PathGrid, PathGrid>();
  pathCache.clear();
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

function allocatePathSearchWorkspace(cellCount: number): PathSearchWorkspace {
  return {
    scores: new Float64Array(cellCount),
    parents: new Int32Array(cellCount),
    stamps: new Uint32Array(cellCount),
    generation: 0,
  };
}

/** Synchronous callers reuse storage; retained frontiers own their allocation. */
function beginPathSearch(cellCount: number): PathSearchWorkspace {
  if (!searchWorkspace || searchWorkspace.scores.length !== cellCount) {
    searchWorkspace = allocatePathSearchWorkspace(cellCount);
  }
  return nextPathSearchGeneration(searchWorkspace);
}

function nextPathSearchGeneration(workspace: PathSearchWorkspace): PathSearchWorkspace {
  workspace.generation = (workspace.generation + 1) >>> 0;
  if (workspace.generation === 0) {
    workspace.stamps.fill(0);
    workspace.generation = 1;
  }
  return workspace;
}

const DIR_COUNT = 8;
const DIR_DX = new Int8Array([1, -1, 0, 0, 1, 1, -1, -1]);
const DIR_DY = new Int8Array([0, 0, 1, -1, 1, -1, 1, -1]);

/** Deterministic binary min-heap in parallel arrays: no object or pair allocation per node. */
class OpenSetMinHeap {
  private nodes: Int32Array;
  private costs: Float64Array;
  private priorities: Float64Array;
  private count = 0;
  private poppedNode = -1;
  private poppedCost = 0;
  private readonly maxCapacity: number;

  constructor(capacity = 1024, maxCapacity = Infinity) {
    this.maxCapacity = maxCapacity;
    this.nodes = new Int32Array(capacity);
    this.costs = new Float64Array(capacity);
    this.priorities = new Float64Array(capacity);
  }

  get length(): number {
    return this.count;
  }

  /** Node index of the entry the last `pop` removed. */
  get lastNode(): number {
    return this.poppedNode;
  }

  /** Path cost of the entry the last `pop` removed. */
  get lastCost(): number {
    return this.poppedCost;
  }

  reset(): void {
    this.count = 0;
    this.poppedNode = -1;
    this.poppedCost = 0;
  }

  push(node: number, g: number, priority: number): boolean {
    if (this.count >= this.maxCapacity) return false;
    if (this.count === this.nodes.length) this.grow();
    let index = this.count++;
    this.nodes[index] = node;
    this.costs[index] = g;
    this.priorities[index] = priority;
    while (index > 0) {
      const parent = (index - 1) >> 1;
      if (!this.isHigherPriority(index, parent)) break;
      this.swap(index, parent);
      index = parent;
    }
    return true;
  }

  pop(): void {
    if (this.count === 0) {
      this.poppedNode = -1;
      this.poppedCost = 0;
      return;
    }
    this.poppedNode = this.nodes[0]!;
    this.poppedCost = this.costs[0]!;
    this.count--;
    if (this.count === 0) return;
    this.nodes[0] = this.nodes[this.count]!;
    this.costs[0] = this.costs[this.count]!;
    this.priorities[0] = this.priorities[this.count]!;
    let index = 0;
    for (;;) {
      const left = index * 2 + 1;
      const right = left + 1;
      let best = index;
      if (left < this.count && this.isHigherPriority(left, best)) best = left;
      if (right < this.count && this.isHigherPriority(right, best)) best = right;
      if (best === index) break;
      this.swap(index, best);
      index = best;
    }
  }

  private isHigherPriority(a: number, b: number): boolean {
    const pa = this.priorities[a]!;
    const pb = this.priorities[b]!;
    return pa < pb || (pa === pb && this.nodes[a]! < this.nodes[b]!);
  }

  private swap(a: number, b: number): void {
    const node = this.nodes[a]!;
    this.nodes[a] = this.nodes[b]!;
    this.nodes[b] = node;
    const cost = this.costs[a]!;
    this.costs[a] = this.costs[b]!;
    this.costs[b] = cost;
    const priority = this.priorities[a]!;
    this.priorities[a] = this.priorities[b]!;
    this.priorities[b] = priority;
  }

  private grow(): void {
    const capacity = Math.min(this.nodes.length * 2, this.maxCapacity);
    const nodes = new Int32Array(capacity);
    nodes.set(this.nodes);
    this.nodes = nodes;
    const costs = new Float64Array(capacity);
    costs.set(this.costs);
    this.costs = costs;
    const priorities = new Float64Array(capacity);
    priorities.set(this.priorities);
    this.priorities = priorities;
  }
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
interface RouteSearchResult<Path extends readonly Readonly<{ x: number; y: number }>[] = { x: number; y: number }[]> {
  path: Path | null;
  cost: number | null;
  hitNodeCap: boolean;
}

/** The road mask that actually grants tile-centre A* discounts. */
function pricedRoadMask(grid: PathGrid): Uint8Array | undefined {
  return grid.roadCost ?? (grid.roadSurfaces ? undefined : grid.road);
}

/** A retained, single-owner frontier. A slice limits heap pops (including stale entries)
 * and may stop before expanding a popped non-goal. That entry remains held, not lost.
 * Each admitted frontier owns its storage; synchronous callers lend their reusable workspace.
 * Endpoint resolution, allocation, reconstruction and heap growth are not yet ledger-metered.
 */
export class RouteSearchFrontier {
  private readonly workspace: PathSearchWorkspace;
  private readonly open: OpenSetMinHeap;
  private readonly start: number;
  private readonly pricedRoad: Uint8Array | undefined;
  private readonly cheapestStep: number;
  private readonly anchorSlack: number;
  private heldNode = -1;
  private goalNode = -1;
  private exhausted = false;
  private complexityLimited = false;
  private expanded = 0;
  private popped = 0;
  private neighbors = 0;
  private relaxed = 0;
  private reconstruction?: { path: { x: number; y: number }[]; cursor: number; left: number;
    phase: 'collect' | 'reverse' | 'ready' };
  private reconstructionSteps = 0;

  private readonly grid: PathGrid;
  private readonly actualSx: number;
  private readonly actualSy: number;
  private readonly actualTx: number;
  private readonly actualTy: number;
  private readonly targets?: ReadonlySet<number>;

  constructor(
    grid: PathGrid,
    actualSx: number,
    actualSy: number,
    actualTx: number,
    actualTy: number,
    scaleHeuristicForRoadCost = true,
    targets?: ReadonlySet<number>,
    workspace?: PathSearchWorkspace,
    open?: OpenSetMinHeap,
  ) {
    this.grid = grid;
    this.actualSx = actualSx;
    this.actualSy = actualSy;
    this.actualTx = actualTx;
    this.actualTy = actualTy;
    this.targets = targets;
    this.workspace = workspace ?? allocatePathSearchWorkspace(grid.cols * grid.rows);
    if (!workspace) this.workspace.generation = 1;
    this.open = open ?? new OpenSetMinHeap();
    this.open.reset();
    this.start = actualSy * grid.cols + actualSx;
    this.pricedRoad = pricedRoadMask(grid);
    this.cheapestStep = scaleHeuristicForRoadCost && this.pricedRoad ? ROAD_STEP_COST : 1;
    this.anchorSlack = targets ? GOAL_STAND_RINGS : 0;
    this.workspace.scores[this.start] = 0;
    this.workspace.stamps[this.start] = this.workspace.generation;
    this.open.push(this.start, 0, this.heuristic(actualSx, actualSy));
  }

  private isTarget(index: number): boolean {
    return this.targets ? this.targets.has(index) : index === this.actualTy * this.grid.cols + this.actualTx;
  }

  private heuristic(x: number, y: number): number {
    const adx = Math.abs(x - this.actualTx);
    const ady = Math.abs(y - this.actualTy);
    return Math.max(0, Math.max(adx, ady) + 0.4142 * Math.min(adx, ady) - this.anchorSlack) * this.cheapestStep;
  }

  get work(): Readonly<{ pops: number; nodes: number; neighbors: number; relaxations: number; reconstruction: number }> {
    return { pops: this.popped, nodes: this.expanded, neighbors: this.neighbors,
      relaxations: this.relaxed, reconstruction: this.reconstructionSteps };
  }

  get hitComplexityLimit(): boolean {
    return this.complexityLimited;
  }

  get hitExpansionLimit(): boolean {
    return this.heldNode >= 0;
  }

  /** maxPops is the additional pop allowance; maxNodes is the historical cumulative expansion cap.
   * Each pop can execute at most eight neighbor probes. A held non-goal is charged to the slice
   * that expands it, even though its actual pop happened in an earlier slice.
   */
  advance(maxPops: number, maxNodes: number): 'found' | 'pending' | 'unreachable' {
    if (this.goalNode >= 0) return 'found';
    if (this.exhausted) return 'unreachable';
    if (maxPops <= 0 || this.complexityLimited) return 'pending';
    const grid = this.grid;
    const { cols, rows, blocked, elevation } = grid;
    const { scores, parents, stamps, generation } = this.workspace;
    const pricedRoad = this.pricedRoad;
    const open = this.open;
    let remaining = maxPops;
    while ((this.heldNode >= 0 || open.length > 0) && remaining > 0) {
      let cur = this.heldNode;
      if (cur >= 0) {
        this.heldNode = -1;
      } else {
        open.pop();
        this.popped++;
        cur = open.lastNode;
        if (cur < 0) break;
        if (open.lastCost !== scores[cur]) {
          remaining--;
          continue;
        }
      }
      remaining--;
      if (!this.isTarget(cur) && this.expanded >= maxNodes) {
        this.heldNode = cur;
        return 'pending';
      }
      this.expanded++;
      if (this.isTarget(cur)) {
        this.goalNode = cur;
        return 'found';
      }
      const cx = cur % cols;
      const cy = (cur / cols) | 0;
      const curElev = elevation ? elevation[cur] : 0;

      for (let dir = 0; dir < DIR_COUNT; dir++) {
        this.neighbors++;
        const dx = DIR_DX[dir]!;
        const dy = DIR_DY[dir]!;
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        const nIdx = ny * cols + nx;
        if (blocked[nIdx]) continue;
        let step = dx !== 0 && dy !== 0 ? 1.4142 : 1;
        // A built road is cheaper than open ground, so the route follows the player's own paths.
        if (pricedRoad?.[nIdx]) step *= ROAD_STEP_COST;
        if (elevation) {
          const nextElev = elevation[nIdx];
          const delta = nextElev - curElev;
          // An impassable cliff: a single-tile elevation jump too steep to climb.
          if (Math.abs(delta) > CLIFF_STEP && !grid.bridge?.[cur] && !grid.bridge?.[nIdx]) continue;
          step += delta > 0 ? delta * SLOPE_UP_COST : -delta * SLOPE_DOWN_COST;
        }

        const ng = scores[cur] + step;
        if (ng < (stamps[nIdx] === generation ? scores[nIdx] : Infinity)) {
          // Only a cost-improving edge can change the route. Keep the same exact
          // diagonal corner, cliff and body-clearance verdict before relaxing it.
          if (dx !== 0 && dy !== 0 && segmentCrossesBlocked(grid,
            (cx + 0.5) * PATH_CELL, (cy + 0.5) * PATH_CELL,
            (nx + 0.5) * PATH_CELL, (ny + 0.5) * PATH_CELL, false, true)) continue;
          if (!open.push(nIdx, ng, ng + this.heuristic(nx, ny))) {
            this.complexityLimited = true;
            return 'pending';
          }
          scores[nIdx] = ng;
          parents[nIdx] = cur;
          stamps[nIdx] = generation;
          this.relaxed++;
        }
      }
    }
    if (this.heldNode >= 0 || open.length > 0) return 'pending';
    this.exhausted = true;
    return 'unreachable';
  }

  /** Collect parent links and reverse their order incrementally. A slice cannot expose a partial path. */
  advanceReconstruction(allowance: number, maxTiles = Infinity): 'ready' | 'pending' | 'complexity-cap' {
    if (this.goalNode < 0) return 'pending';
    const state = this.reconstruction ??= {
      path: [], cursor: this.goalNode, left: 0, phase: 'collect',
    };
    const cols = this.grid.cols;
    while (allowance > 0 && state.phase !== 'ready') {
      allowance--;
      this.reconstructionSteps++;
      if (state.phase === 'collect') {
        if (state.path.length >= maxTiles) return 'complexity-cap';
        const c = state.cursor;
        if (c === this.start || c < 0) {
          state.path.push({ x: this.actualSx, y: this.actualSy });
          state.phase = 'reverse';
        } else {
          state.path.push({ x: c % cols, y: (c / cols) | 0 });
          state.cursor = this.workspace.parents[c];
        }
      } else {
        const right = state.path.length - 1 - state.left;
        if (state.left >= right) {
          state.phase = 'ready';
        } else {
          const point = state.path[state.left];
          state.path[state.left++] = state.path[right];
          state.path[right] = point;
        }
      }
    }
    return state.phase === 'ready' ? 'ready' : 'pending';
  }

  /** Reconstruct the existing exact tile geometry; legacy unweighted callers may smooth. */
  finish(keepFullPath = false): RouteSearchResult {
    if (this.goalNode < 0) return { path: null, cost: null, hitNodeCap: !this.exhausted };
    this.advanceReconstruction(Infinity);
    const path = this.reconstruction!.path;
    const grid = this.grid;
    const { elevation } = grid;
    const pricedRoad = this.pricedRoad;

    // Preserve road tiles: line-of-sight smoothing can erase the faster road detour.
    // Slope-weighted A* costs must not be invalidated by geometrical LOS smoothing.
    if (pricedRoad || keepFullPath || elevation) {
      return { path, cost: this.workspace.scores[this.goalNode], hitNodeCap: false };
    }
    const simplified: { x: number; y: number }[] = [path[0]];
    for (let i = 1; i < path.length - 1; i++) {
      const last = simplified[simplified.length - 1];
      if (!hasLineOfSight(grid, last.x, last.y, path[i + 1].x, path[i + 1].y)) {
        simplified.push(path[i]);
      }
    }
    simplified.push(path[path.length - 1]);
    return { path: simplified, cost: this.workspace.scores[this.goalNode], hitNodeCap: false };
  }
}

/** Special case shared by snapped movement and the synchronous search. */
function snappedEndpointOutcome(grid: PathGrid, sx: number, sy: number,
  actualSx: number, actualSy: number, actualTx: number, actualTy: number,
  targets?: ReadonlySet<number>): RouteSearchResult | undefined {
  const start = actualSy * grid.cols + actualSx;
  if (!(targets ? targets.has(start) : start === actualTy * grid.cols + actualTx)) return undefined;
  const escaped = (sx !== actualSx || sy !== actualSy)
    && !segmentCrossesBlocked(grid,
      (sx + 0.5) * PATH_CELL, (sy + 0.5) * PATH_CELL,
      (actualSx + 0.5) * PATH_CELL, (actualSy + 0.5) * PATH_CELL, true);
  if (!escaped) {
    if (targets && sx === actualSx && sy === actualSy) {
      return { path: [{ x: actualSx, y: actualSy }], cost: 0, hitNodeCap: false };
    }
    return { path: null, cost: null, hitNodeCap: false };
  }
  return { path: [{ x: sx, y: sy }, { x: actualSx, y: actualSy }],
    cost: Math.hypot(actualSx - sx, actualSy - sy), hitNodeCap: false };
}

/** The A* core: the cheapest route's tile path (start..goal inclusive) and its cost, or null. */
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
  targets?: ReadonlySet<number>,
): RouteSearchResult {
  const pathProfileStart = collectMetrics ? profileStart() : 0;
  try {
  const { cols, rows } = grid;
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
  const sameEndpoint = snappedEndpointOutcome(grid, sx, sy, actualSx, actualSy, actualTx, actualTy, targets);
  if (sameEndpoint) {
    if (!sameEndpoint.path && collectMetrics) recordPathEarlyReject();
    return sameEndpoint;
  }

  const frontier = new RouteSearchFrontier(grid, actualSx, actualSy, actualTx, actualTy,
    scaleHeuristicForRoadCost, targets, beginPathSearch(cols * rows), searchOpenSet ??= new OpenSetMinHeap());
  const verdict = frontier.advance(Infinity, maxNodes);
  const result = frontier.finish(keepFullPath);
  if (collectMetrics) {
    recordPathNodes(frontier.work.nodes);
    if (verdict === 'found') recordPathFound();
    else {
      recordPathFailed();
      if (verdict === 'pending') recordPathMaxNodesExceeded();
    }
  }
  return result;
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
  targets?: ReadonlySet<number>,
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

type CompletedNavigationQuote = Extract<NavigationQuote, { status: 'priced' | 'unreachable' }>;

/** Freeze the owned exact route incrementally. Array freeze is atomic but earns one ticket
 * per slot first, and scheduled routes have a hard length cap. No second path copy.
 */
class NavigationQuotePublication {
  private readonly found: RouteSearchResult;
  private index = 0;
  private arrayCredit = 0;
  private completed?: CompletedNavigationQuote;

  constructor(found: RouteSearchResult) {
    this.found = found;
  }

  get value(): CompletedNavigationQuote | undefined { return this.completed; }

  advance(allowance: number): number {
    if (this.completed || allowance <= 0) return 0;
    let consumed = 0;
    const { path, cost } = this.found;
    if (!path || cost === null) {
      this.completed = Object.freeze({ status: 'unreachable' as const });
      return 1;
    }
    while (allowance > 0 && this.index < path.length) {
      Object.freeze(path[this.index++]);
      consumed++;
      allowance--;
    }
    if (this.index < path.length) return consumed;
    const credit = Math.min(allowance, path.length + 1 - this.arrayCredit);
    this.arrayCredit += credit;
    consumed += credit;
    if (this.arrayCredit === path.length + 1) {
      this.completed = Object.freeze({ status: 'priced' as const, costTiles: cost, tiles: Object.freeze(path) });
    }
    return consumed;
  }
}

function completeNavigationQuote(found: RouteSearchResult): CompletedNavigationQuote {
  const publication = new NavigationQuotePublication(found);
  publication.advance(Infinity);
  return publication.value!;
}

/** Cache eviction and insertion share the same operation owner for synchronous and scheduled routes. */
function publishNavigationQuote(cache: SharedNavigationCache, key: string, quote: CompletedNavigationQuote,
  allowance = Infinity): { done: boolean; operations: number } {
  const tiles = quote.status === 'priced' ? quote.tiles.length : 0;
  let operations = 0;
  if (tiles > SHARED_ROUTE_TILE_LIMIT) return { done: true, operations };
  if (cache.entries.has(key)) return { done: true, operations: 1 };
  while (cache.entries.size >= SHARED_ROUTE_CACHE_LIMIT || cache.tileCount + tiles > SHARED_ROUTE_TILE_LIMIT) {
    if (operations >= allowance) return { done: false, operations };
    const oldest = cache.entries.keys().next().value;
    if (oldest === undefined) break;
    const removed = cache.entries.get(oldest)!;
    cache.tileCount -= removed.status === 'priced' ? removed.tiles.length : 0;
    cache.entries.delete(oldest);
    operations++;
  }
  if (operations >= allowance) return { done: false, operations };
  cache.entries.set(key, quote);
  cache.tileCount += tiles;
  return { done: true, operations: operations + 1 };
}

/** Experimental retained exact-route queue. Limits are provisional and only bound the frontier
 * slice, admissions and retained storage. The full navigation-work ledger is not enabled yet.
 */
const SLICED_NAVIGATION = envFlagOn('SLICED_NAVIGATION',
  typeof import.meta !== 'undefined' ? import.meta.env?.VITE_SLICED_NAVIGATION : undefined);
const NAVIGATION_SLICE_TICKETS = 1024;
const NAVIGATION_QUANTUM_TICKETS = 64;
const NAVIGATION_MAX_JOBS = 128;
const NAVIGATION_MAX_SUBSCRIBERS = 512;
const NAVIGATION_WAITERS_PER_LANE = 64;
const NAVIGATION_MAX_CELLS = 1_000_000;
const NAVIGATION_MAX_RESULT_TILES = 4096;
const NAVIGATION_HEAP_ENTRIES = 65_536;
const NAVIGATION_SUBSCRIBER_TTL = 576;

type NavigationLane = 'movement' | 'policy';
type NavigationDemand = { lane: 'movement'; entityId: number } | { lane: 'policy'; subscriber: string };
type RoutePoint = Readonly<{ x: number; y: number }>;
interface NavigationRouteRequest {
  key: string;
  cacheKey: string;
  grid: PathGrid;
  start: RoutePoint;
  goal: RoutePoint;
  lane: NavigationLane;
  createdTick: number;
  endpointPolicy: 'exact' | 'walker';
}
interface QueuedNavigationRoute extends NavigationRouteRequest {
  subscribers: Set<string>;
  actualStart?: RoutePoint;
  startSearch?: NearestWalkableSearch;
  standScan?: ReturnType<typeof standTargetBands>;
  bands?: (ReadonlySet<number> | undefined)[];
  bandIndex: number;
  nodesInPriorBands: number;
  workspace?: PathSearchWorkspace;
  heap?: OpenSetMinHeap;
  frontier?: RouteSearchFrontier;
  reconstructing?: boolean;
  publication?: NavigationQuotePublication;
  complexityLimited: boolean;
}
interface NavigationSubscription {
  jobKey: string;
  seenTick: number;
  entityId?: number;
}
function navigationSubscriberKey(id: number | string): string {
  return typeof id === 'number' ? 'walker:' + id : 'policy:' + id;
}

interface NavigationSliceReport {
  tick: number;
  chargedTickets: number;
  actualPops: number;
  expandedNodes: number;
  neighborChecks: number;
  relaxations: number;
  endpointSteps: number;
  reconstructionSteps: number;
  publicationSteps: number;
  standBands: number;
  admitted: number;
  completed: number;
  backpressure: number;
  waiting: number;
  waitingOverflow: number;
  admissionSteps: number;
  complexityLimited: number;
  maxPendingAge: number;
  queued: number;
  active: number;
}

class WorldNavigationQueue {
  readonly world: WorldState;
  private grid: PathGrid | null = null;
  private readonly jobs = new Map<string, QueuedNavigationRoute>();
  private readonly subscriptions = new Map<string, NavigationSubscription>();
  private readonly ready: Record<NavigationLane, Set<QueuedNavigationRoute>> = {
    movement: new Set(), policy: new Set(),
  };
  private readonly waiting: Record<NavigationLane, Map<string, { route: NavigationRouteRequest; subscription: NavigationSubscription }>> = {
    movement: new Map(), policy: new Map(),
  };
  private nextAdmissionLane: NavigationLane = 'movement';
  private readonly active: Partial<Record<NavigationLane, QueuedNavigationRoute>> = {};
  caches = new WeakMap<PathGrid, SharedNavigationCache>();
  readonly waypoints = new Map<string, CachedPath>();
  private nextLane: NavigationLane = 'movement';
  private tick = 0;
  private report: NavigationSliceReport = {
    tick: 0, chargedTickets: 0, actualPops: 0, expandedNodes: 0, neighborChecks: 0,
    relaxations: 0, endpointSteps: 0, reconstructionSteps: 0, publicationSteps: 0, standBands: 0, admitted: 0, completed: 0, backpressure: 0, waiting: 0, waitingOverflow: 0, admissionSteps: 0, complexityLimited: 0,
    maxPendingAge: 0, queued: 0, active: 0,
  };

  constructor(world: WorldState) {
    this.world = world;
  }

  selectGrid(grid: PathGrid | null): void {
    if (this.grid === grid) return;
    this.grid = grid;
    this.ready.movement.clear();
    this.ready.policy.clear();
    this.waiting.movement.clear();
    this.waiting.policy.clear();
    this.nextAdmissionLane = 'movement';
    this.jobs.clear();
    this.subscriptions.clear();
    delete this.active.movement;
    delete this.active.policy;
    this.caches = new WeakMap();
    this.waypoints.clear();
  }

  owns(grid: PathGrid): boolean {
    return this.grid !== null && (grid === this.grid || wildlifePathGrids.get(this.grid) === grid);
  }

  begin(tick: number): void {
    this.tick = tick;
    this.report = {
      tick, chargedTickets: 0, actualPops: 0, expandedNodes: 0, neighborChecks: 0,
      relaxations: 0, endpointSteps: 0, reconstructionSteps: 0, publicationSteps: 0, standBands: 0, admitted: 0, completed: 0, backpressure: 0, waiting: 0, waitingOverflow: 0, admissionSteps: 0, complexityLimited: 0,
      maxPendingAge: 0, queued: 0, active: 0,
    };
  }

  private removeJob(job: QueuedNavigationRoute): void {
    this.ready[job.lane].delete(job);
    for (const subscriber of job.subscribers) this.subscriptions.delete(subscriber);
    if (this.active[job.lane] === job) delete this.active[job.lane];
    this.jobs.delete(job.key);
  }

  private removeSubscription(subscriber: string): void {
    this.waiting.movement.delete(subscriber);
    this.waiting.policy.delete(subscriber);
    const subscription = this.subscriptions.get(subscriber);
    if (!subscription) return;
    this.subscriptions.delete(subscriber);
    const job = this.jobs.get(subscription.jobKey);
    if (!job) return;
    job.subscribers.delete(subscriber);
    if (job.subscribers.size === 0) this.removeJob(job);
  }

  cancelDemand(id: number | string | undefined): void {
    if (id !== undefined) this.removeSubscription(navigationSubscriberKey(id));
  }

  request(grid: PathGrid, cacheKey: string, start: RoutePoint, goal: RoutePoint,
    demand?: NavigationDemand, endpointPolicy: 'exact' | 'walker' = 'exact'): NavigationQuote {
    const key = (grid === this.grid ? 'human:' : 'wildlife:') + cacheKey;
    const subscriber = navigationSubscriberKey(demand?.lane === 'movement' ? demand.entityId : demand?.subscriber ?? key);
    const lane = demand?.lane ?? 'policy';
    const waiting = this.waiting[lane];
    const previous = this.subscriptions.get(subscriber) ?? waiting.get(subscriber)?.subscription;
    if (previous?.jobKey === key) {
      previous.seenTick = this.tick;
      if (waiting.has(subscriber)) this.report.backpressure++;
      return { status: 'pending', reason: this.jobs.get(key)?.complexityLimited ? 'complexity-cap' : 'search-budget' };
    }
    if (previous) this.removeSubscription(subscriber);
    if (grid.cols * grid.rows > NAVIGATION_MAX_CELLS) {
      this.report.complexityLimited++;
      return { status: 'pending', reason: 'complexity-cap' };
    }
    // Joining an existing job uses no job slot. Leave the last subscriber slot for ordered admission.
    const canJoin = this.jobs.has(key) && this.subscriptions.size < NAVIGATION_MAX_SUBSCRIBERS - 1;
    const hasWaiters = this.waiting.movement.size > 0 || this.waiting.policy.size > 0;
    const mustWait = !this.canSubscribe(key) || (hasWaiters && !canJoin);
    if (mustWait) {
      this.report.backpressure++;
      if (waiting.size >= NAVIGATION_WAITERS_PER_LANE) {
        this.report.waitingOverflow++;
        return { status: 'pending', reason: 'search-budget' };
      }
    }
    const route = { key, cacheKey, grid, start: { ...start }, goal: { ...goal },
      lane, createdTick: this.tick, endpointPolicy };
    const subscription = { jobKey: key, seenTick: this.tick,
      entityId: demand?.lane === 'movement' ? demand.entityId : undefined };
    if (mustWait) waiting.set(subscriber, { route, subscription });
    else this.attach(subscriber, route, subscription);
    return { status: 'pending', reason: this.jobs.get(key)?.complexityLimited ? 'complexity-cap' : 'search-budget' };
  }

  private canSubscribe(key: string): boolean {
    return this.subscriptions.size < NAVIGATION_MAX_SUBSCRIBERS
      && (this.jobs.has(key) || this.jobs.size < NAVIGATION_MAX_JOBS);
  }

  private attach(subscriber: string, route: NavigationRouteRequest, subscription: NavigationSubscription): void {
    let job = this.jobs.get(route.key);
    if (!job) {
      job = { ...route, subscribers: new Set(), bandIndex: 0, nodesInPriorBands: 0, complexityLimited: false };
      this.jobs.set(route.key, job);
      this.ready[route.lane].add(job);
    }
    job.subscribers.add(subscriber);
    this.subscriptions.set(subscriber, subscription);
  }

  private expired(subscription: NavigationSubscription): boolean {
    return this.tick - subscription.seenTick > NAVIGATION_SUBSCRIBER_TTL
      || (subscription.entityId !== undefined && this.world.entityById !== undefined
        && !this.world.entityById.get(subscription.entityId)?.alive);
  }

  private admitWaiting(): void {
    let blockedLanes = 0;
    while (blockedLanes < 2 && this.report.admissionSteps < NAVIGATION_QUANTUM_TICKETS
      && this.report.chargedTickets < NAVIGATION_SLICE_TICKETS) {
      const lane = this.nextAdmissionLane;
      this.nextAdmissionLane = lane === 'movement' ? 'policy' : 'movement';
      const waiting = this.waiting[lane];
      const head = waiting.entries().next().value;
      if (!head) {
        blockedLanes++;
        continue;
      }
      this.report.admissionSteps++;
      this.report.chargedTickets++;
      const [subscriber, { route, subscription }] = head;
      if (!this.expired(subscription) && !this.caches.get(route.grid)?.entries.has(route.cacheKey)) {
        if (!this.canSubscribe(route.key)) {
          blockedLanes++;
          continue;
        }
        this.attach(subscriber, route, subscription);
      }
      waiting.delete(subscriber);
      blockedLanes = 0;
    }
  }

  /** One active frontier per lane. FIFO admission; queued requests retain only endpoint data. */
  private take(lane: NavigationLane): QueuedNavigationRoute | undefined {
    if (this.active[lane]) return this.active[lane];
    if (this.report.admitted >= 2) return undefined;
    const ready = this.ready[lane];
    const job = ready.values().next().value;
    if (!job) return undefined;
    ready.delete(job);
    this.active[lane] = job;
    this.report.admitted++;
    recordFindPathCall();
    return job;
  }

  private stageJobResult(job: QueuedNavigationRoute, result: RouteSearchResult): void {
    if (result.path && result.path.length > NAVIGATION_MAX_RESULT_TILES) {
      this.limitJob(job);
      return;
    }
    job.publication = new NavigationQuotePublication(result);
    job.frontier = undefined;
    job.workspace = undefined;
    job.heap = undefined;
    job.startSearch = undefined;
    job.reconstructing = false;
  }

  private publishJob(job: QueuedNavigationRoute, allowance: number): void {
    const publication = job.publication!;
    if (!publication.value) {
      this.report.publicationSteps += publication.advance(allowance);
      return;
    }
    const cache = this.caches.get(job.grid);
    if (!cache || !this.owns(job.grid)) {
      this.removeJob(job);
      return;
    }
    const quote = publication.value;
    const outcome = publishNavigationQuote(cache, job.cacheKey, quote, allowance);
    this.report.publicationSteps += outcome.operations;
    if (!outcome.done) return;
    if (quote.status === 'priced') recordPathFound();
    else recordPathFailed();
    this.report.completed++;
    this.removeJob(job);
  }

  private limitJob(job: QueuedNavigationRoute): void {
    job.complexityLimited = true;
    job.frontier = undefined;
    job.workspace = undefined;
    job.heap = undefined;
    job.startSearch = undefined;
    job.publication = undefined;
    job.reconstructing = false;
    delete this.active[job.lane];
    this.report.complexityLimited++;
    recordPathMaxNodesExceeded();
  }

  private advanceJob(job: QueuedNavigationRoute, allowance: number): void {
    if (job.publication) {
      this.publishJob(job, allowance);
      return;
    }
    if (job.reconstructing && job.frontier) {
      const frontier = job.frontier;
      const before = frontier.work.reconstruction;
      const status = frontier.advanceReconstruction(allowance, NAVIGATION_MAX_RESULT_TILES);
      this.report.reconstructionSteps += frontier.work.reconstruction - before;
      if (status === 'complexity-cap') this.limitJob(job);
      else if (status === 'ready') this.stageJobResult(job, frontier.finish(true));
      return;
    }
    const grid = job.grid;
    if (!job.actualStart) {
      if (tileBlockedForWalker(grid, job.start.x, job.start.y)) {
        const scan = job.startSearch ??= new NearestWalkableSearch(grid, job.start.x, job.start.y,
          (job.start.x + 0.5) * PATH_CELL, (job.start.y + 0.5) * PATH_CELL);
        const before = scan.work;
        const done = scan.advance(allowance);
        this.report.endpointSteps += scan.work - before;
        if (!done) return;
        if (!scan.result) {
          this.stageJobResult(job, { path: null, cost: null, hitNodeCap: false });
          return;
        }
        job.actualStart = scan.result;
        job.startSearch = undefined;
        return;
      }
      job.actualStart = job.start;
    }
    if (!job.bands) {
      const blockedGoal = job.endpointPolicy === 'walker' && tileBlockedForWalker(grid, job.goal.x, job.goal.y);
      if (blockedGoal) {
        const scan = job.standScan ??= standTargetBands(grid, job.goal.x, job.goal.y, job.start.x, job.start.y);
        for (let step = 0; step < allowance; step++) {
          this.report.endpointSteps++;
          const result = scan.next();
          if (result.done) {
            job.bands = result.value;
            this.report.standBands += job.bands.length;
            job.standScan = undefined;
            break;
          }
        }
        return;
      }
      job.bands = [undefined];
    }
    if (job.bandIndex >= job.bands.length) {
      this.stageJobResult(job, { path: null, cost: null, hitNodeCap: false });
      return;
    }
    const targets = job.bands[job.bandIndex];
    if (!job.frontier) {
      const same = snappedEndpointOutcome(grid, job.start.x, job.start.y,
        job.actualStart.x, job.actualStart.y, job.goal.x, job.goal.y, targets);
      if (same) {
        if (same.path || job.bandIndex + 1 >= job.bands.length) this.stageJobResult(job, same);
        else job.bandIndex++;
        return;
      }
      const workspace = job.workspace ??= allocatePathSearchWorkspace(grid.cols * grid.rows);
      const heap = job.heap ??= new OpenSetMinHeap(NAVIGATION_HEAP_ENTRIES, NAVIGATION_HEAP_ENTRIES);
      job.frontier = new RouteSearchFrontier(grid, job.actualStart.x, job.actualStart.y,
        job.goal.x, job.goal.y, true, targets, nextPathSearchGeneration(workspace), heap);
    }
    const frontier = job.frontier;
    const before = frontier.work;
    const status = frontier.advance(allowance, SHARED_ROUTE_NODE_LIMIT - job.nodesInPriorBands);
    const after = frontier.work;
    this.report.actualPops += after.pops - before.pops;
    this.report.expandedNodes += after.nodes - before.nodes;
    this.report.neighborChecks += after.neighbors - before.neighbors;
    this.report.relaxations += after.relaxations - before.relaxations;
    recordPathNodes(after.nodes - before.nodes);
    if (status === 'pending') {
      if (frontier.hitComplexityLimit || frontier.hitExpansionLimit) this.limitJob(job);
      return;
    }
    if (status === 'unreachable' && job.bandIndex + 1 < job.bands.length) {
      // Only a proved exhausted band permits trying the next closest legal stand.
      job.nodesInPriorBands += after.nodes;
      job.bandIndex++;
      job.frontier = undefined;
      if (job.nodesInPriorBands >= SHARED_ROUTE_NODE_LIMIT) this.limitJob(job);
      return;
    }
    if (status === 'found') job.reconstructing = true;
    else this.stageJobResult(job, frontier.finish(true));
  }

  service(): void {
    for (const [subscriber, subscription] of this.subscriptions) {
      if (this.expired(subscription)) this.removeSubscription(subscriber);
    }
    this.admitWaiting();
    this.report.waiting = this.waiting.movement.size + this.waiting.policy.size;
    while (this.report.chargedTickets < NAVIGATION_SLICE_TICKETS) {
      const lane = this.nextLane;
      this.nextLane = lane === 'movement' ? 'policy' : 'movement';
      const job = this.take(lane) ?? this.take(this.nextLane);
      if (!job) break;
      const allowance = Math.min(NAVIGATION_QUANTUM_TICKETS, NAVIGATION_SLICE_TICKETS - this.report.chargedTickets);
      this.report.chargedTickets += allowance;
      this.advanceJob(job, allowance);
    }
    this.report.queued = this.jobs.size;
    this.report.active = Number(this.active.movement !== undefined) + Number(this.active.policy !== undefined);
    for (const waiting of [this.waiting.movement, this.waiting.policy]) {
      const oldest = waiting.values().next().value;
      if (oldest) this.report.maxPendingAge = Math.max(this.report.maxPendingAge, this.tick - oldest.route.createdTick);
    }
    for (const job of this.jobs.values()) {
      this.report.maxPendingAge = Math.max(this.report.maxPendingAge, this.tick - job.createdTick);
    }
  }

  snapshot(): Readonly<NavigationSliceReport> {
    return { ...this.report };
  }
}

let navigationByWorld = new WeakMap<WorldState, WorldNavigationQueue>();
let activeNavigation: WorldNavigationQueue | undefined;

/** The gameTick owner opens one world-scoped experimental queue before any route consumer. */
export function beginNavigationTick(world: WorldState, enabled = SLICED_NAVIGATION): void {
  if (!enabled) return;
  if (activeNavigation) throw new Error('Navigation tick already active');
  let context = navigationByWorld.get(world);
  if (!context) {
    context = new WorldNavigationQueue(world);
    navigationByWorld.set(world, context);
  }
  activeNavigation = context;
  context.begin(world.tick + 1);
  setCurrentPathMap(world.worldMap ?? null, world.buildings);
  context.selectGrid(currentGrid);
}

/** Fixed service point after demand collection. Refresh geometry before publishing exact results. */
export function serviceNavigationTick(world: WorldState): void {
  if (activeNavigation?.world !== world) return;
  setCurrentPathMap(world.worldMap ?? null, world.buildings);
  activeNavigation.selectGrid(currentGrid);
  activeNavigation.service();
}

export function endNavigationTick(world: WorldState): void {
  if (activeNavigation?.world === world) activeNavigation = undefined;
}

export function resetWorldNavigationContext(world: WorldState): void {
  const context = navigationByWorld.get(world);
  if (currentGrid && context?.owns(currentGrid)) {
    context.waypoints.clear();
    pathCache.clear();
    currentGrid = null;
  }
  if (activeNavigation === context) activeNavigation = undefined;
  navigationByWorld.delete(world);
}

export function isScheduledNavigationGrid(grid: PathGrid): boolean {
  return activeNavigation?.owns(grid) === true;
}

export function getNavigationSliceReport(world: WorldState): Readonly<NavigationSliceReport> | undefined {
  return navigationByWorld.get(world)?.snapshot();
}

/** One directed, immutable and generation-scoped route quote from the existing A*. */
export function getNavigationQuote(
  grid: PathGrid | null,
  start: Readonly<{ x: number; y: number }>,
  goal: Readonly<{ x: number; y: number }>,
  limits: Readonly<{ maxNodes: number; demand?: NavigationDemand; endpointPolicy?: 'exact' | 'walker' }>,
): NavigationQuote {
  if (!grid) return { status: 'pending', reason: 'no-grid' };
  const scheduler = activeNavigation?.owns(grid) ? activeNavigation : undefined;
  const cacheOnly = !Number.isFinite(limits.maxNodes) || Math.floor(limits.maxNodes) <= 0;
  const requester = limits.demand?.lane === 'movement' ? limits.demand.entityId : limits.demand?.subscriber;
  const walker = scheduler !== undefined && limits.endpointPolicy === 'walker';
  const { cols, rows, blocked } = grid;
  if (![start.x, start.y, goal.x, goal.y].every(Number.isInteger)
    || start.x < 0 || start.y < 0 || goal.x < 0 || goal.y < 0
    || start.x >= cols || goal.x >= cols || start.y >= rows || goal.y >= rows
    || (!walker && (blocked[start.y * cols + start.x] !== 0
      || blocked[goal.y * cols + goal.x] !== 0))) {
    if (!cacheOnly) scheduler?.cancelDemand(requester);
    return { status: 'unreachable' };
  }
  const cacheStore = scheduler?.caches ?? sharedRouteCaches;
  let cache = cacheStore.get(grid);
  if (!cache && cacheOnly) {
    return { status: 'pending', reason: 'search-budget' };
  }
  if (!cache) {
    cache = { entries: new Map(), tileCount: 0 };
    cacheStore.set(grid, cache);
  }
  const key = (walker ? 'walker:' : '') + `${start.x},${start.y}>${goal.x},${goal.y}`;
  const existing = cache.entries.get(key);
  if (existing) {
    if (!cacheOnly) {
      scheduler?.cancelDemand(requester);
      cache.entries.delete(key);
      cache.entries.set(key, existing);
    }
    return existing;
  }
  if (cacheOnly) {
    return { status: 'pending', reason: 'search-budget' };
  }

  let quote: Extract<NavigationQuote, { status: 'priced' | 'unreachable' }>;
  if (!walker && start.x === goal.x && start.y === goal.y) {
    scheduler?.cancelDemand(requester);
    quote = Object.freeze({ status: 'priced' as const, costTiles: 0,
      tiles: Object.freeze([Object.freeze({ x: start.x, y: start.y })]) });
  } else {
    if (scheduler) return scheduler.request(grid, key, start, goal, limits.demand, walker ? 'walker' : 'exact');
    const maxNodes = Math.min(SHARED_ROUTE_NODE_LIMIT, Math.floor(limits.maxNodes));
    const found = searchRoute(grid, start.x, start.y, goal.x, goal.y, maxNodes, true, true);
    if (found.hitNodeCap) {
      return { status: 'pending',
        reason: maxNodes === SHARED_ROUTE_NODE_LIMIT ? 'complexity-cap' : 'node-budget' };
    }
    quote = completeNavigationQuote(found);
  }
  publishNavigationQuote(cache, key, quote);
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
): { cost: number | null; budgetExhausted: boolean } {
  const budget = maxNodes ?? searchNodeBudget(sx, sy, tx, ty);
  const valid = [sx, sy, tx, ty].every(Number.isInteger)
    && sx >= 0 && sy >= 0 && tx >= 0 && ty >= 0
    && sx < grid.cols && tx < grid.cols && sy < grid.rows && ty < grid.rows
    && grid.blocked[sy * grid.cols + sx] === 0 && grid.blocked[ty * grid.cols + tx] === 0;
  // No search or cache publication is needed to price a valid zero-distance leg.
  // An identical blocked endpoint is not a walkable position.
  if (sx === tx && sy === ty) return { cost: valid ? 0 : null, budgetExhausted: false };
  if (valid) {
    const quote = getNavigationQuote(grid, { x: sx, y: sy }, { x: tx, y: ty }, { maxNodes: budget });
    return { cost: quote.status === 'priced' ? quote.costTiles : null,
      budgetExhausted: quote.status === 'pending' };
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
  /** The mover that owns this entry, regardless of the activity-specific cache key. */
  walkerId: number;
  targetX: number;
  targetY: number;
  startTileX: number;
  startTileY: number;
  waypoints: { x: number; y: number }[] | null;
  /** A clear walk rejected a road detour; keep direct travel cached across tiles. */
  directDetourRejected?: boolean;
  /** Retry unresolved walking searches after a bounded number of decision pulses. */
  retryAfter?: number;
  /** Next node budget for this walker's pending destination; cache-only, never persisted. */
  nextSearchBudget?: number;
  /** Waypoint the settler is currently walking toward, so progress survives a cache hit. */
  nextIndex: number;
}

const pathCache = new Map<string, CachedPath>();

/** The active world's walker-local cursor is independent of the synchronous/read-only realm. */
function currentWalkerPaths(): Map<string, CachedPath> {
  return activeNavigation?.waypoints ?? pathCache;
}

/** Discard every route for a stuck walker, including leisure and social destinations. */
export function invalidateCommutePathsForWalker(entityId: number): void {
  const paths = currentWalkerPaths();
  for (const [key, route] of paths) {
    if (route.walkerId === entityId) paths.delete(key);
  }
  activeNavigation?.cancelDemand(entityId);
}


export function setCurrentPathMap(map: WorldMap | null, buildings?: Building[]): void {
  const next = map ? getPathGrid(map, buildings) : null;
  if (next !== currentGrid) {
    currentGrid = next;
    pathCache.clear();
    activeNavigation?.selectGrid(next);
  }
}

/** The grid the sim last handed the path owner; null before the first tick or in a bare fixture. */
export function getCurrentPathGrid(): PathGrid | null {
  return currentGrid;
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
  const result = routeToBlockedGoal(grid, startTx, startTy, goalTx, goalTy, goalBlocked, false);
  if (result.path && result.path.length > 1) return 'rerouting';
  return result.hitNodeCap ? 'pending' : 'blocked';
}

/** Read the movement owner's definitive failure without launching a second search. */
export function hasUnreachableWalkTarget(entity: Entity, x: number, y: number, cacheKey: string, grid = currentGrid): boolean {
  const cached = currentWalkerPaths().get(cacheKey);
  return !!cached && cached.grid === grid && cached.walkerId === entity.id
    && cached.targetX === x && cached.targetY === y
    && cached.startTileX === Math.floor(entity.x / PATH_CELL)
    && cached.startTileY === Math.floor(entity.y / PATH_CELL)
    && cached.waypoints === null && !cached.directDetourRejected
    && cached.retryAfter === undefined;
}

/**
 * Steer an entity toward a target, routing around obstacles when the direct line is blocked.
 * Returns how the caller should proceed; the stepper never writes a position.
 */
export function steerWithPath(
  entity: Entity,
  targetX: number,
  targetY: number,
  speed: number,
  cacheKey: string,
  grid = currentGrid,
): 'arrived' | 'path' | 'direct' | 'pending' | 'blocked' {
  const paths = currentWalkerPaths();
  const dx = targetX - entity.x;
  const dy = targetY - entity.y;
  const dist = Math.hypot(dx, dy) || 1;
  if (![entity.x, entity.y, targetX, targetY, speed].every(Number.isFinite) || speed < 0) {
    entity.vx = 0;
    entity.vy = 0;
    paths.delete(cacheKey);
    activeNavigation?.cancelDemand(entity.id);
    return 'blocked';
  }
  if (dist <= PATH_ARRIVAL_DISTANCE_PX) {
    paths.delete(cacheKey);
    activeNavigation?.cancelDemand(entity.id);
    entity.vx = 0;
    entity.vy = 0;
    return 'arrived';
  }
  if (!grid) {
    activeNavigation?.cancelDemand(entity.id);
    return 'direct';
  }

  const acceptedRoute = paths.get(cacheKey);
  const continueAcceptedRoute = !!acceptedRoute?.waypoints && acceptedRoute.waypoints.length > 1
    && acceptedRoute.grid === grid && acceptedRoute.walkerId === entity.id
    && acceptedRoute.targetX === targetX && acceptedRoute.targetY === targetY;
  // Accepted routes only need their next leg checked; defer the full goal chord until replanning.
  let directBlocked = !continueAcceptedRoute && lineCrossesBlocked(grid, entity.x, entity.y, targetX, targetY);
  const hasPricedRoad = !!pricedRoadMask(grid);
  const considerRoadDetour = !directBlocked && hasPricedRoad;
  if (directBlocked || considerRoadDetour || continueAcceptedRoute) {
    let cached = acceptedRoute;
    if (cached && (cached.grid !== grid || cached.walkerId !== entity.id || cached.targetX !== targetX || cached.targetY !== targetY
      || (cached.directDetourRejected && (directBlocked
        || Math.abs(cached.startTileX - Math.floor(entity.x / PATH_CELL))
          + Math.abs(cached.startTileY - Math.floor(entity.y / PATH_CELL)) >= ROAD_DETOUR_RECHECK_TILES))
      || (cached.waypoints === null && !cached.directDetourRejected && (cached.startTileX !== Math.floor(entity.x / PATH_CELL)
        || cached.startTileY !== Math.floor(entity.y / PATH_CELL))))) {
      cached = undefined;
    }
    // Pending is not unreachable. Resume after a bounded number of movement decisions,
    // carrying the larger budget only while this walker still has the same target.
    let pendingRetryBudget: number | undefined;
    if (cached?.retryAfter !== undefined) {
      if (cached.retryAfter <= 1) {
        pendingRetryBudget = cached.nextSearchBudget;
        cached = undefined;
      } else cached.retryAfter--;
    }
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
      // Prefer shared optimal geometry; a remote road may exhaust its discounted A* budget.
      // In that case retry with the existing bounded movement heuristic and preserve its
      // path. Never downgrade a confirmed unreachable quote into an unbounded search.
      const searchBudget = Math.min(PATH_MAX_WALK_RETRY_NODES,
        Math.max(searchNodeBudget(startTx, startTy, goalTx, goalTy), pendingRetryBudget ?? 0));
      const shared = startBlocked || goalBlocked ? null : getNavigationQuote(grid,
        { x: startTx, y: startTy }, { x: goalTx, y: goalTy },
        { maxNodes: searchBudget, demand: { lane: 'movement', entityId: entity.id } });
      const fallback = startBlocked || goalBlocked
        ? routeToBlockedGoal(grid, startTx, startTy, goalTx, goalTy, goalBlocked, true, searchBudget,
          { lane: 'movement', entityId: entity.id })
        : shared?.status === 'pending' && hasPricedRoad && !isScheduledNavigationGrid(grid)
          ? searchRoute(grid, startTx, startTy, goalTx, goalTy, searchBudget, false, true)
          : null;
      const routeCost = shared?.status === 'priced' ? shared.costTiles : fallback?.cost ?? null;
      const routeTiles = shared?.status === 'priced'
        ? shared.tiles : fallback?.path ?? null;
      // Blocked goals skip the shared quote, but exhausting their stand search is pending too.
      const routePending = fallback?.hitNodeCap === true
        || (shared?.status === 'pending' && !fallback?.path);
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
        walkerId: entity.id,
        waypoints, nextIndex: waypoints && waypoints.length > 1 ? 1 : 0,
        targetX, targetY, startTileX: startTx, startTileY: startTy,
        directDetourRejected: !directBlocked && !savesTime,
        retryAfter: routePending && !waypoints
          ? (isScheduledNavigationGrid(grid) ? 1 : searchBudget >= PATH_MAX_WALK_RETRY_NODES
            ? PATH_PENDING_CAP_RETRY_DECISIONS : PATH_PENDING_RETRY_DECISIONS)
          : undefined,
        nextSearchBudget: routePending && !waypoints && !isScheduledNavigationGrid(grid)
          ? Math.min(PATH_MAX_WALK_RETRY_NODES, searchBudget * 2) : undefined,
      };
      paths.delete(cacheKey);
      if (paths.size >= PATH_CACHE_LIMIT) {
        const oldestKey = paths.keys().next().value;
        if (oldestKey !== undefined) paths.delete(oldestKey);
      }
      paths.set(cacheKey, cached);
    } else {
      paths.delete(cacheKey);
      paths.set(cacheKey, cached);
      // A pending null route deliberately throttles retries; it is not a saved waypoint hit.
      if (cached.waypoints !== null || cached.directDetourRejected) recordPathCacheHit();
    }

    const wp = cached.waypoints;
    if (directBlocked && cached.retryAfter !== undefined && !wp) {
      entity.vx = 0;
      entity.vy = 0;
      return 'pending';
    }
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
  }
  if (directBlocked) {
    activeNavigation?.cancelDemand(entity.id);
    entity.vx = 0;
    entity.vy = 0;
    return 'blocked';
  }
  if (!considerRoadDetour) activeNavigation?.cancelDemand(entity.id);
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
