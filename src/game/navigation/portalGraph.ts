/**
 * Hierarchical portal graph over the existing fine walkability grid. Chunks of fine cells are split
 * into their connected components; every legal inter-chunk crossing becomes a directed portal edge,
 * and portals of one component are joined by their octile lower bound. A macro A* over those
 * portals yields a corridor of chunks plus an admissible lower bound on any fine route between the
 * endpoints; the fine kernel then refines that corridor. The graph never moves anything itself.
 */
import { OpenSetMinHeap } from './openSetHeap';
import { recordPortalChunk } from '../pathfindingMetrics';

/** Fine cells per macro cell. 16 keeps each chunk's local scan (256 cells) cheap to resume. */
export const PORTAL_CHUNK_CELLS = 16;
const DIR_DX = new Int8Array([1, -1, 0, 0, 1, 1, -1, -1]);
const DIR_DY = new Int8Array([0, 0, 1, -1, 1, -1, 1, -1]);
const START = -2;
const GOAL = -1;

/** The fine-grid geometry the hierarchy reads; a `PathGrid` satisfies it structurally. */
export interface PortalGridShape {
  readonly cols: number;
  readonly rows: number;
  readonly blocked: Uint8Array;
}

/** Directed fine step cost from (x,y) toward (x+dx,y+dy), or Infinity when that edge is illegal. */
export type PortalEdgeCost = (x: number, y: number, dx: number, dy: number) => number;

export interface PortalCorridor {
  /** Admissible lower bound on the cost of any fine route between the endpoints. */
  readonly lowerBound: number;
  /** Macro cell indices the corridor crosses; the fine search is restricted to these. */
  readonly chunks: readonly number[];
}

export type PortalSearchOutcome =
  | { readonly status: 'found'; readonly corridor: PortalCorridor; readonly remainingSlice: number }
  | { readonly status: 'inconclusive'; readonly remainingSlice: number };

interface PortalChunk {
  readonly originX: number;
  readonly originY: number;
  readonly width: number;
  readonly height: number;
  /** Local cell -> component id, or -1 for a blocked cell. */
  readonly component: Int32Array;
  readonly portalTiles: number[];
  readonly portalCells: number[];
  readonly portalComponent: number[];
  readonly portalIndex: Map<number, number>;
  /** Portal index -> flat [targetTile, cost, ...] for every legal crossing out of the chunk. */
  readonly crossings: number[][];
  /** Component id -> portal indices of that component. */
  readonly componentPortals: number[][];
}

interface SliceState {
  budget: number;
  spent: number;
  total: number;
}

/** Charges one unit of work, yielding the spent slice first when the current slice is used up. */
function* spend(state: SliceState): Generator<number, void, number> {
  if (state.spent >= state.budget) {
    state.budget = yield state.spent;
    state.spent = 0;
  }
  state.spent++;
  state.total++;
}

/** One grid generation's derived portal topology. A replaced fine grid gets a fresh graph. */
export class PortalGraph {
  private readonly cols: number;
  private readonly rows: number;
  private readonly blocked: Uint8Array;
  private readonly edgeCost: PortalEdgeCost;
  private readonly chunkCols: number;
  private readonly chunkRows: number;
  private readonly chunks: (PortalChunk | undefined)[];

  constructor(shape: PortalGridShape, edgeCost: PortalEdgeCost) {
    this.cols = shape.cols;
    this.rows = shape.rows;
    this.blocked = shape.blocked;
    this.edgeCost = edgeCost;
    this.chunkCols = Math.ceil(shape.cols / PORTAL_CHUNK_CELLS);
    this.chunkRows = Math.ceil(shape.rows / PORTAL_CHUNK_CELLS);
    this.chunks = new Array(this.chunkCols * this.chunkRows);
  }

  /** Macro corridor and its admissible bound, or `inconclusive` (never a false no-route). */
  *findCorridorSteps(
    sx: number,
    sy: number,
    tx: number,
    ty: number,
    options: { maxWork: number; maxExpansions: number; minStepCost: number; firstSlice: number },
  ): Generator<number, PortalSearchOutcome, number> {
    const state: SliceState = { budget: options.firstSlice, spent: 0, total: 0 };
    const remaining = () => Math.max(0, state.budget - state.spent);
    const startChunkIndex = Math.floor(sy / PORTAL_CHUNK_CELLS) * this.chunkCols
      + Math.floor(sx / PORTAL_CHUNK_CELLS);
    const goalChunkIndex = Math.floor(ty / PORTAL_CHUNK_CELLS) * this.chunkCols
      + Math.floor(tx / PORTAL_CHUNK_CELLS);
    const startChunk = yield* this.ensureChunkSteps(startChunkIndex, state);
    const goalChunk = yield* this.ensureChunkSteps(goalChunkIndex, state);
    const startComponent = startChunk.component[this.localCell(startChunk, sx, sy)]!;
    const goalComponent = goalChunk.component[this.localCell(goalChunk, tx, ty)]!;
    if (startComponent < 0 || goalComponent < 0) {
      return { status: 'inconclusive', remainingSlice: remaining() };
    }

    const scores = new Map<number, number>();
    const parents = new Map<number, number>();
    const open = new OpenSetMinHeap();
    let goalCost = Infinity;
    let goalFrom = START;
    const lower = (ax: number, ay: number, bx: number, by: number): number => {
      const adx = Math.abs(ax - bx);
      const ady = Math.abs(ay - by);
      return (Math.max(adx, ady) + 0.4142 * Math.min(adx, ady)) * options.minStepCost;
    };
    const heuristic = (tile: number): number => {
      const x = tile % this.cols;
      const y = (tile / this.cols) | 0;
      const adx = Math.abs(x - tx);
      const ady = Math.abs(y - ty);
      return (Math.max(adx, ady) + 0.4142 * Math.min(adx, ady)) * options.minStepCost;
    };
    const relax = (tile: number, cost: number, from: number): void => {
      if (cost < (scores.get(tile) ?? Infinity)) {
        scores.set(tile, cost);
        parents.set(tile, from);
        open.push(tile, cost, cost + heuristic(tile));
      }
    };
    const relaxGoal = (cost: number, from: number): void => {
      if (cost < goalCost) {
        goalCost = cost;
        goalFrom = from;
        open.push(GOAL, cost, cost);
      }
    };

    // A same-component start/goal pair can also be joined without any portal.
    if (startChunk === goalChunk && startComponent === goalComponent) {
      relaxGoal(lower(sx, sy, tx, ty), START);
    }
    for (const portal of startChunk.componentPortals[startComponent]!) {
      const tile = startChunk.portalTiles[portal]!;
      relax(tile, lower(sx, sy, tile % this.cols, (tile / this.cols) | 0), START);
    }

    let expansions = 0;
    while (open.length > 0) {
      open.pop();
      const current = open.lastNode;
      const cost = open.lastCost;
      if (current === GOAL) {
        if (cost === goalCost) break;
        continue;
      }
      if (current < 0 || cost !== scores.get(current)) continue;
      expansions++;
      if (expansions > options.maxExpansions || state.total > options.maxWork) {
        return { status: 'inconclusive', remainingSlice: remaining() };
      }
      yield* spend(state);
      const chunk = yield* this.ensureChunkSteps(this.chunkIndexOfTile(current), state);
      const portal = chunk.portalIndex.get(current);
      if (portal === undefined) continue;
      const crossings = chunk.crossings[portal]!;
      for (let i = 0; i < crossings.length; i += 2) {
        yield* spend(state);
        relax(crossings[i]!, cost + crossings[i + 1]!, current);
      }
      const cx = current % this.cols;
      const cy = (current / this.cols) | 0;
      for (const other of chunk.componentPortals[chunk.portalComponent[portal]!]!) {
        if (other === portal) continue;
        yield* spend(state);
        const tile = chunk.portalTiles[other]!;
        relax(tile, cost + lower(cx, cy, tile % this.cols, (tile / this.cols) | 0), current);
      }
      if (chunk === goalChunk && chunk.portalComponent[portal] === goalComponent) {
        relaxGoal(cost + lower(cx, cy, tx, ty), current);
      }
    }

    if (!Number.isFinite(goalCost)) return { status: 'inconclusive', remainingSlice: remaining() };
    const chunks = new Set<number>([startChunkIndex, goalChunkIndex]);
    for (let cursor = goalFrom; cursor !== START && cursor >= 0; cursor = parents.get(cursor) ?? START) {
      chunks.add(this.chunkIndexOfTile(cursor));
    }
    return { status: 'found', corridor: { lowerBound: goalCost, chunks: [...chunks] }, remainingSlice: remaining() };
  }

  /** Builds one chunk's components and portals on demand; a built chunk costs nothing to revisit. */
  private* ensureChunkSteps(
    chunkIndex: number,
    state: SliceState,
  ): Generator<number, PortalChunk, number> {
    const existing = this.chunks[chunkIndex];
    if (existing) return existing;
    const cx = chunkIndex % this.chunkCols;
    const cy = Math.floor(chunkIndex / this.chunkCols);
    const originX = cx * PORTAL_CHUNK_CELLS;
    const originY = cy * PORTAL_CHUNK_CELLS;
    const width = Math.min(PORTAL_CHUNK_CELLS, this.cols - originX);
    const height = Math.min(PORTAL_CHUNK_CELLS, this.rows - originY);
    const area = width * height;
    const component = new Int32Array(area).fill(-1);
    const stack: number[] = [];
    let componentCount = 0;
    for (let start = 0; start < area; start++) {
      yield* spend(state);
      if (component[start] !== -1) continue;
      const sx = originX + (start % width);
      const sy = originY + Math.floor(start / width);
      if (this.blocked[sy * this.cols + sx]) continue;
      const id = componentCount++;
      component[start] = id;
      stack.push(start);
      while (stack.length > 0) {
        const cell = stack.pop()!;
        yield* spend(state);
        const lx = cell % width;
        const ly = Math.floor(cell / width);
        for (let dir = 0; dir < 8; dir++) {
          const nx = lx + DIR_DX[dir]!;
          const ny = ly + DIR_DY[dir]!;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const neighbour = ny * width + nx;
          if (component[neighbour] !== -1) continue;
          if (!Number.isFinite(this.edgeCost(originX + lx, originY + ly, DIR_DX[dir]!, DIR_DY[dir]!))) continue;
          component[neighbour] = id;
          stack.push(neighbour);
        }
      }
    }

    const portalTiles: number[] = [];
    const portalCells: number[] = [];
    const portalComponent: number[] = [];
    const crossings: number[][] = [];
    const portalIndex = new Map<number, number>();
    for (let cell = 0; cell < area; cell++) {
      yield* spend(state);
      if (component[cell]! < 0) continue;
      const lx = cell % width;
      const ly = Math.floor(cell / width);
      if (lx > 0 && ly > 0 && lx < width - 1 && ly < height - 1) continue;
      const gx = originX + lx;
      const gy = originY + ly;
      const outgoing: number[] = [];
      for (let dir = 0; dir < 8; dir++) {
        const nx = lx + DIR_DX[dir]!;
        const ny = ly + DIR_DY[dir]!;
        if (nx >= 0 && ny >= 0 && nx < width && ny < height) continue;
        const step = this.edgeCost(gx, gy, DIR_DX[dir]!, DIR_DY[dir]!);
        if (!Number.isFinite(step)) continue;
        outgoing.push((gy + DIR_DY[dir]!) * this.cols + (gx + DIR_DX[dir]!), step);
      }
      if (outgoing.length === 0) continue;
      const portal = portalTiles.length;
      portalTiles.push(gy * this.cols + gx);
      portalCells.push(cell);
      portalComponent.push(component[cell]!);
      crossings.push(outgoing);
      portalIndex.set(gy * this.cols + gx, portal);
    }

    const componentPortals: number[][] = Array.from({ length: componentCount }, () => []);
    for (let portal = 0; portal < portalTiles.length; portal++) {
      componentPortals[portalComponent[portal]!]!.push(portal);
    }
    const chunk: PortalChunk = {
      originX, originY, width, height, component,
      portalTiles, portalCells, portalComponent, portalIndex, crossings, componentPortals,
    };
    this.chunks[chunkIndex] = chunk;
    recordPortalChunk();
    return chunk;
  }

  private chunkIndexOfTile(tile: number): number {
    return Math.floor(Math.floor(tile / this.cols) / PORTAL_CHUNK_CELLS) * this.chunkCols
      + Math.floor((tile % this.cols) / PORTAL_CHUNK_CELLS);
  }

  private localCell(chunk: PortalChunk, x: number, y: number): number {
    return (y - chunk.originY) * chunk.width + (x - chunk.originX);
  }
}

const portalGraphs = new WeakMap<PortalGridShape, PortalGraph>();

/** The hierarchy for one fine grid generation; a replaced grid gets a fresh, empty graph. */
export function getPortalGraph(shape: PortalGridShape, edgeCost: PortalEdgeCost): PortalGraph {
  let graph = portalGraphs.get(shape);
  if (!graph) {
    graph = new PortalGraph(shape, edgeCost);
    portalGraphs.set(shape, graph);
  }
  return graph;
}
