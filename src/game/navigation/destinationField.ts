/**
 * Shared reverse destination field: one bounded reverse Dijkstra from a destination settles the
 * exact forward cost and the legal successor toward the goal for every reachable cell in its window,
 * so many walkers heading to the same place share one search. It moves nothing and owns no walker.
 */
import { OpenSetMinHeap } from './openSetHeap';

const DIR_DX = new Int8Array([1, -1, 0, 0, 1, 1, -1, -1]);
const DIR_DY = new Int8Array([0, 0, 1, -1, 1, -1, 1, -1]);
const DIR_COUNT = 8;

/** The grid geometry the field reads; a `PathGrid` satisfies it structurally. */
export interface DestinationFieldGrid {
  readonly cols: number;
  readonly rows: number;
  readonly blocked: Uint8Array;
}

/** Forward cost of stepping from (x,y) by (dx,dy); Infinity when that directed edge is closed. */
export type DestinationFieldEdgeCost = (x: number, y: number, dx: number, dy: number) => number;

export interface DestinationFieldLimits {
  /** Most cells the reverse search may settle before its finite window is spent. */
  readonly maxSettledCells: number;
}

export interface DestinationField {
  readonly grid: DestinationFieldGrid;
  readonly goalX: number;
  readonly goalY: number;
  readonly goalIndex: number;
  readonly edgeCost: DestinationFieldEdgeCost;
  /** Settled forward cost to the goal per cell; Infinity until settled. */
  readonly distances: Float64Array;
  /** Next cell toward the goal on the settled cheapest route, -1 until settled. */
  readonly successors: Int32Array;
  readonly settled: Uint8Array;
  readonly open: OpenSetMinHeap;
  readonly maxSettledCells: number;
  settledCount: number;
  /** The frontier drained: every cell that can reach the goal is settled. */
  exhausted: boolean;
  /** The window filled before the frontier drained, so farther cells stay unknown. */
  windowReached: boolean;
}

export interface DestinationFieldRoute {
  readonly cost: number;
  /** Freshly allocated start..goal cells when a path was requested, otherwise null. */
  readonly path: { x: number; y: number }[] | null;
}

export interface FieldSlice {
  /** Frontier entries this slice removed — the work it charges to the shared allowance. */
  readonly consumed: number;
  readonly exhausted: boolean;
  readonly windowReached: boolean;
}

/** Starts an unsettled reverse field at the goal; standing on the goal itself costs nothing. */
export function createDestinationField(
  grid: DestinationFieldGrid,
  goalX: number,
  goalY: number,
  edgeCost: DestinationFieldEdgeCost,
  limits: DestinationFieldLimits,
): DestinationField {
  const cellCount = grid.cols * grid.rows;
  const goalIndex = goalY * grid.cols + goalX;
  const field: DestinationField = {
    grid,
    goalX,
    goalY,
    goalIndex,
    edgeCost,
    distances: new Float64Array(cellCount).fill(Number.POSITIVE_INFINITY),
    successors: new Int32Array(cellCount).fill(-1),
    settled: new Uint8Array(cellCount),
    open: new OpenSetMinHeap(),
    maxSettledCells: Math.max(1, Math.floor(limits.maxSettledCells)),
    settledCount: 0,
    exhausted: false,
    windowReached: false,
  };
  if (grid.blocked[goalIndex]) {
    field.exhausted = true;
  } else {
    field.distances[goalIndex] = 0;
    field.open.push(goalIndex, 0, 0);
  }
  return field;
}

/**
 * Settles up to `allowance` frontier entries of the reverse search, keeping its heap for the next
 * slice. Each predecessor relaxes with the *forward* cost of stepping toward the settled cell, so a
 * settled distance is exactly the cost of that cheapest route to the goal.
 */
export function advanceDestinationField(field: DestinationField, allowance: number): FieldSlice {
  const { cols, rows, blocked } = field.grid;
  const { distances, successors, settled, open, edgeCost } = field;
  const budget = Math.max(0, Math.floor(allowance));
  let consumed = 0;
  while (consumed < budget && open.length > 0) {
    if (field.settledCount >= field.maxSettledCells) {
      field.windowReached = true;
      break;
    }
    open.pop();
    const cur = open.lastNode;
    if (cur < 0) break;
    consumed++;
    // A cheaper relaxation may have re-queued the cell, so an older entry is stale work.
    if (settled[cur] || open.lastCost !== distances[cur]) continue;
    settled[cur] = 1;
    field.settledCount++;
    const cx = cur % cols;
    const cy = (cur / cols) | 0;
    for (let dir = 0; dir < DIR_COUNT; dir++) {
      const dx = DIR_DX[dir]!;
      const dy = DIR_DY[dir]!;
      const px = cx - dx;
      const py = cy - dy;
      if (px < 0 || py < 0 || px >= cols || py >= rows) continue;
      const pIdx = py * cols + px;
      if (settled[pIdx] || blocked[pIdx]) continue;
      const step = edgeCost(px, py, dx, dy);
      if (!Number.isFinite(step) || step <= 0) continue;
      const next = distances[cur] + step;
      if (next < distances[pIdx]) {
        distances[pIdx] = next;
        successors[pIdx] = cur;
        open.push(pIdx, next, next);
      }
    }
  }
  if (open.length === 0) field.exhausted = true;
  return { consumed, exhausted: field.exhausted, windowReached: field.windowReached };
}

/** The settled exact route for a start cell, or null while that cell is not settled yet. */
export function readDestinationFieldRoute(
  field: DestinationField,
  startX: number,
  startY: number,
  withPath: boolean,
): DestinationFieldRoute | null {
  const { cols, rows } = field.grid;
  if (startX < 0 || startY < 0 || startX >= cols || startY >= rows) return null;
  const start = startY * cols + startX;
  if (!field.settled[start]) return null;
  const cost = field.distances[start];
  if (!Number.isFinite(cost)) return null;
  if (!withPath) return { cost, path: null };
  const path: { x: number; y: number }[] = [];
  let cur = start;
  // Every settled successor is strictly cheaper toward the goal, so the chain cannot loop.
  while (cur !== field.goalIndex && path.length <= field.settledCount) {
    path.push({ x: cur % cols, y: (cur / cols) | 0 });
    const next = field.successors[cur];
    if (next < 0) return null;
    cur = next;
  }
  if (cur !== field.goalIndex) return null;
  path.push({ x: field.goalX, y: field.goalY });
  return { cost, path };
}
