/**
 * Phase D: one bounded reverse field serves every walker heading to the same destination. These
 * cases prove the field's settled cost is exactly the forward A* price, that its successor chain is
 * a legal loop-free route, that promotion needs real repeated demand, that a finite window or a
 * drained frontier never invents a price, and that a grid generation reset drops every field.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  advanceNavigationTick,
  beginNavigationTick,
  endNavigationTick,
  findRouteCost,
  getDestinationFieldCount,
  getNavigationPendingJobCount,
  getNavigationQuote,
  getNavigationTickWorkUsed,
  resetPathGridCaches,
  setDestinationFieldCellLimitForTests,
  type NavigationQuote,
  type PathGrid,
  setNavigationTickNodeAllowanceForTests,
} from '../src/game/pathfinding';
import {
  advanceDestinationField,
  createDestinationField,
  readDestinationFieldRoute,
} from '../src/game/navigation/destinationField';
import {
  getCurrentPathfinderTickCounters,
  resetPathfinderTickMetrics,
  setPathfindingMetricsEnabled,
} from '../src/game/pathfindingMetrics';

const TICK_ALLOWANCE = 12000;
const MAX_NODES = 131072;
const GOAL = { x: 50, y: 30 };

function gridOf(cols: number, rows: number, blocked: (x: number, y: number) => boolean): PathGrid {
  const cells = new Uint8Array(cols * rows);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) if (blocked(x, y)) cells[y * cols + x] = 1;
  }
  return { cols, rows, blocked: cells };
}

/** A wall down the middle with its only gap in the last row, so every route detours. */
function walledGrid(side: number): PathGrid {
  const wall = Math.floor(side / 2);
  return gridOf(side, side, (x, y) => x === wall && y !== side - 1);
}

/** Distinct start cells spread over the far side of the wall. */
function startsFor(count: number): { x: number; y: number }[] {
  const starts: { x: number; y: number }[] = [];
  for (let y = 2; y <= 11 && starts.length < count; y++) {
    for (let x = 2; x <= 15 && starts.length < count; x++) starts.push({ x, y });
  }
  return starts;
}

/** The fine-grid legality of one settled successor step: no blocked cell and no corner cut. */
function legalStep(grid: PathGrid, from: { x: number; y: number }, to: { x: number; y: number }): boolean {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) !== 1) return false;
  if (grid.blocked[to.y * grid.cols + to.x]) return false;
  if (dx !== 0 && dy !== 0
    && (grid.blocked[from.y * grid.cols + to.x] || grid.blocked[to.y * grid.cols + from.x])) return false;
  return true;
}

interface QuoteRun {
  quotes: Map<string, NavigationQuote>;
  work: number[];
}

/** Asks every start for the goal on each tick and spends the ledger, exactly like the game tick. */
function runQuotes(
  grid: PathGrid,
  starts: readonly { x: number; y: number }[],
  goal: { x: number; y: number },
): QuoteRun {
  const quotes = new Map<string, NavigationQuote>();
  const work: number[] = [];
  const pending = new Map(starts.map((start) => [`${start.x},${start.y}`, start]));
  const ask = (start: { x: number; y: number }) => {
    const key = `${start.x},${start.y}`;
    const quote = getNavigationQuote(grid, start, goal, { maxNodes: MAX_NODES });
    quotes.set(key, quote);
    if (quote.status !== 'pending') pending.delete(key);
  };
  let tick = 1;
  beginNavigationTick(tick);
  try {
    for (const start of pending.values()) ask(start);
    advanceNavigationTick();
    while (pending.size > 0 && tick < 80) {
      work.push(getNavigationTickWorkUsed());
      endNavigationTick();
      tick++;
      beginNavigationTick(tick);
      for (const start of [...pending.values()]) ask(start);
      advanceNavigationTick();
    }
    work.push(getNavigationTickWorkUsed());
  } finally {
    endNavigationTick();
  }
  return { quotes, work };
}

beforeEach(() => setNavigationTickNodeAllowanceForTests(TICK_ALLOWANCE));
afterEach(() => setNavigationTickNodeAllowanceForTests(0));

describe('shared reverse destination field', () => {
  it('settles the exact forward cost in resumable slices with a loop-free legal successor chain', () => {
    const grid = gridOf(24, 24, (x, y) => x === 10 && y < 20);
    const goal = { x: 20, y: 4 };
    const edgeCost = (x: number, y: number, dx: number, dy: number): number => {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= grid.cols || ny >= grid.rows) return Infinity;
      if (grid.blocked[ny * grid.cols + nx]) return Infinity;
      if (dx !== 0 && dy !== 0
        && (grid.blocked[y * grid.cols + nx] || grid.blocked[ny * grid.cols + x])) return Infinity;
      return dx !== 0 && dy !== 0 ? 1.4142 : 1;
    };
    const reference = findRouteCost(grid, 2, 2, goal.x, goal.y, MAX_NODES)!;

    const sliced = createDestinationField(grid, goal.x, goal.y, edgeCost, { maxSettledCells: 10000 });
    const whole = createDestinationField(grid, goal.x, goal.y, edgeCost, { maxSettledCells: 10000 });
    let slices = 0;
    while (!sliced.exhausted && slices < 1000) {
      advanceDestinationField(sliced, 7);
      slices++;
    }
    advanceDestinationField(whole, 10000);
    expect(sliced.exhausted).toBe(true);
    expect(sliced.windowReached).toBe(false);
    expect(slices).toBeGreaterThan(20);

    const route = readDestinationFieldRoute(sliced, 2, 2, true)!;
    expect(route.cost).toBeCloseTo(reference, 6);
    expect(route.path![0]).toEqual({ x: 2, y: 2 });
    expect(route.path!.at(-1)).toEqual(goal);
    let chainCost = 0;
    for (let i = 0; i + 1 < route.path!.length; i++) {
      const from = route.path![i]!;
      const to = route.path![i + 1]!;
      expect(legalStep(grid, from, to)).toBe(true);
      const diagonal = to.x !== from.x && to.y !== from.y;
      chainCost += diagonal ? 1.4142 : 1;
    }
    expect(chainCost).toBeCloseTo(route.cost, 6);

    // Every settled cell agrees with the unsliced field, so a slice boundary changes no verdict.
    for (let i = 0; i < sliced.settled.length; i++) {
      if (!sliced.settled[i]) continue;
      expect(sliced.distances[i]).toBe(whole.distances[i]);
    }
  });

  it('fills a finite window without claiming the unknown cells are unreachable', () => {
    const grid = gridOf(40, 40, () => false);
    const edgeCost = (x: number, y: number, dx: number, dy: number): number =>
      x + dx < 0 || y + dy < 0 || x + dx >= grid.cols || y + dy >= grid.rows ? Infinity : 1;
    const field = createDestinationField(grid, 20, 20, edgeCost, { maxSettledCells: 12 });
    advanceDestinationField(field, 500);
    expect(field.windowReached).toBe(true);
    expect(field.exhausted).toBe(false);
    expect(field.settledCount).toBe(12);
    expect(readDestinationFieldRoute(field, 2, 2, false)).toBeNull();
  });

  it('serves 120 walkers heading to one destination from one field at the exact A* price', () => {
    setPathfindingMetricsEnabled(true);
    resetPathfinderTickMetrics();
    resetPathGridCaches();
    setDestinationFieldCellLimitForTests(0);
    try {
      const starts = startsFor(120);
      const reference = new Map<string, number>();
      const referenceGrid = walledGrid(60);
      for (const start of starts) {
        const cost = findRouteCost(referenceGrid, start.x, start.y, GOAL.x, GOAL.y, MAX_NODES);
        expect(cost).not.toBeNull();
        reference.set(`${start.x},${start.y}`, cost!);
      }
      resetPathGridCaches();

      const grid = walledGrid(60);
      const run = runQuotes(grid, starts, GOAL);
      expect(run.quotes.size).toBe(120);
      expect([...run.quotes.values()].every((quote) => quote.status === 'priced')).toBe(true);
      for (const [key, quote] of run.quotes) {
        expect(quote.status).toBe('priced');
        if (quote.status !== 'priced') continue;
        expect(quote.costTiles).toBeCloseTo(reference.get(key)!, 6);
        expect(quote.tiles.at(-1)).toEqual(GOAL);
        for (let i = 0; i + 1 < quote.tiles.length; i++) {
          expect(legalStep(grid, quote.tiles[i]!, quote.tiles[i + 1]!)).toBe(true);
        }
      }
      const counters = getCurrentPathfinderTickCounters();
      expect(counters.destinationFieldAnswers).toBeGreaterThanOrEqual(100);
      expect(getNavigationPendingJobCount()).toBe(0);
      expect(getDestinationFieldCount()).toBeGreaterThanOrEqual(1);
      expect(run.work.every((used) => used <= TICK_ALLOWANCE)).toBe(true);

      // A second identical generation repeats every price and route exactly.
      const firstRun = new Map<string, { cost: number; tiles: readonly Readonly<{ x: number; y: number }>[] }>();
      for (const [key, quote] of run.quotes) {
        if (quote.status === 'priced') firstRun.set(key, { cost: quote.costTiles, tiles: quote.tiles });
      }
      resetPathGridCaches();
      resetPathfinderTickMetrics();
      const second = runQuotes(walledGrid(60), starts, GOAL);
      for (const [key, quote] of second.quotes) {
        expect(quote.status).toBe('priced');
        if (quote.status !== 'priced') continue;
        const first = firstRun.get(key);
        expect(first).toBeDefined();
        if (!first) continue;
        expect(quote.costTiles).toBe(first.cost);
        expect(quote.tiles).toEqual(first.tiles);
      }
    } finally {
      setDestinationFieldCellLimitForTests(0);
      resetPathGridCaches();
    }
  });

  it('keeps small or incompatible demand on the exact per-start owner', () => {
    setPathfindingMetricsEnabled(true);
    resetPathfinderTickMetrics();
    resetPathGridCaches();
    setDestinationFieldCellLimitForTests(0);
    try {
      const grid = walledGrid(60);
      const small = runQuotes(grid, startsFor(5), GOAL);
      expect([...small.quotes.values()].every((quote) => quote.status === 'priced')).toBe(true);
      expect(getCurrentPathfinderTickCounters().destinationFieldAnswers).toBe(0);
      expect(getDestinationFieldCount()).toBe(0);

      resetPathGridCaches();
      resetPathfinderTickMetrics();
      const split = walledGrid(60);
      const starts = startsFor(12);
      const left = runQuotes(split, starts.slice(0, 6), { x: 50, y: 30 });
      const right = runQuotes(split, starts.slice(6), { x: 50, y: 34 });
      expect([...left.quotes.values(), ...right.quotes.values()]
        .every((quote) => quote.status === 'priced')).toBe(true);
      expect(getCurrentPathfinderTickCounters().destinationFieldAnswers).toBe(0);
      expect(getDestinationFieldCount()).toBe(0);
    } finally {
      resetPathGridCaches();
    }
  });

  it('proves unreachable only when the reverse field drains its whole component', () => {
    setPathfindingMetricsEnabled(true);
    resetPathfinderTickMetrics();
    resetPathGridCaches();
    setDestinationFieldCellLimitForTests(0);
    try {
      // A sealed 3x3 room around the goal: its reverse component is that centre cell alone.
      const grid = gridOf(40, 40, (x, y) => x >= 35 && x <= 37 && y >= 35 && y <= 37
        && !(x === 36 && y === 36));
      const starts = startsFor(96);
      const run = runQuotes(grid, starts, { x: 36, y: 36 });
      expect([...run.quotes.values()].every((quote) => quote.status === 'unreachable')).toBe(true);
      expect(getCurrentPathfinderTickCounters().destinationFieldAnswers).toBeGreaterThanOrEqual(90);
      expect(getDestinationFieldCount()).toBe(1);
      expect(run.work.every((used) => used <= TICK_ALLOWANCE)).toBe(true);
    } finally {
      resetPathGridCaches();
    }
  });

  it('retires a window-limited field and falls back to the exact route owner', () => {
    setPathfindingMetricsEnabled(true);
    resetPathfinderTickMetrics();
    resetPathGridCaches();
    setDestinationFieldCellLimitForTests(16);
    try {
      const grid = walledGrid(60);
      const referenceGrid = walledGrid(60);
      const starts = startsFor(96);
      const run = runQuotes(grid, starts, GOAL);
      expect([...run.quotes.values()].every((quote) => quote.status === 'priced')).toBe(true);
      for (const start of starts) {
        const expected = findRouteCost(referenceGrid, start.x, start.y, GOAL.x, GOAL.y, MAX_NODES)!;
        const quote = run.quotes.get(`${start.x},${start.y}`)!;
        expect(quote.status).toBe('priced');
        if (quote.status === 'priced') expect(quote.costTiles).toBeCloseTo(expected, 6);
      }
      // The field spent its window, was retired and is not rebuilt for the same destination.
      expect(getDestinationFieldCount()).toBe(0);
    } finally {
      setDestinationFieldCellLimitForTests(0);
      resetPathGridCaches();
    }
  });

  it('drops every derived field with the grid generation', () => {
    setDestinationFieldCellLimitForTests(0);
    resetPathGridCaches();
    try {
      const grid = walledGrid(60);
      const run = runQuotes(grid, startsFor(96), GOAL);
      expect([...run.quotes.values()].every((quote) => quote.status === 'priced')).toBe(true);
      expect(getDestinationFieldCount()).toBe(1);
      resetPathGridCaches();
      expect(getDestinationFieldCount()).toBe(0);
    } finally {
      resetPathGridCaches();
    }
  });
});
