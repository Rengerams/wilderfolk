import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  advanceNavigationTick,
  beginNavigationTick,
  endNavigationTick,
  findRouteCostOutcome,
  getNavigationQuote,
  getNavigationTickWorkUsed,
  resetPathGridCaches,
  type PathGrid,
  setNavigationTickNodeAllowanceForTests,
} from '../src/game/pathfinding';

/** A long non-axis-aligned open trip; any paved tile road-scales the heuristic so the plateau exceeds the old 131,072-node cap (plan §15.2). */
const COLS = 615;
const ROWS = 461;
const START = { x: 30, y: 30 };
const GOAL = { x: 575, y: 421 };
const TICK_ALLOWANCE = 12000;

function openGrid(withRoad: boolean): PathGrid {
  const blocked = new Uint8Array(COLS * ROWS);
  const grid: PathGrid = { cols: COLS, rows: ROWS, blocked };
  if (withRoad) {
    // One paved tile far from the route is enough to make the heuristic road-scaled.
    const road = new Uint8Array(COLS * ROWS);
    road[0] = 1;
    grid.road = road;
  }
  return grid;
}

/** The exact cost the plain open grid prices synchronously: the reference this trip must match. */
function referenceCost(): number {
  const { cost } = findRouteCostOutcome(openGrid(false), START.x, START.y, GOAL.x, GOAL.y, 131072);
  expect(cost).not.toBeNull();
  return cost as number;
}

beforeEach(() => setNavigationTickNodeAllowanceForTests(TICK_ALLOWANCE));
afterEach(() => setNavigationTickNodeAllowanceForTests(0));

describe('a wide equal-cost plateau never stalls a quote', () => {
  it('prices the road-scaled long open trip across ticks at the exact cost', () => {
    resetPathGridCaches();
    const expected = referenceCost();
    const grid = openGrid(true);

    let status = 'pending';
    let cost: number | null = null;
    let maxTickWork = 0;
    let ticks = 0;

    beginNavigationTick(1);
    const first = getNavigationQuote(grid, START, GOAL, { maxNodes: 131072 });
    status = first.status;
    if (first.status === 'priced') cost = first.costTiles;
    endNavigationTick();

    // The plateau exceeds one tick's allowance; it must still finish, not stay pending forever.
    while (status === 'pending' && ticks < 40) {
      beginNavigationTick(ticks + 2);
      advanceNavigationTick();
      const quote = getNavigationQuote(grid, START, GOAL, { maxNodes: 131072 });
      status = quote.status;
      if (quote.status === 'priced') cost = quote.costTiles;
      const work = getNavigationTickWorkUsed();
      if (work > maxTickWork) maxTickWork = work;
      endNavigationTick();
      ticks++;
    }

    expect(status).toBe('priced');
    expect(cost).not.toBeNull();
    expect(Math.abs((cost as number) - expected)).toBeLessThan(1e-6);
    expect(maxTickWork).toBeLessThanOrEqual(TICK_ALLOWANCE);
  });

  it('repeats the same exact price on a fresh run of the identical generation', () => {
    const prices: number[] = [];
    for (let run = 0; run < 2; run++) {
      resetPathGridCaches();
      const grid = openGrid(true);
      let quote = getNavigationQuote(grid, START, GOAL, { maxNodes: 131072 });
      for (let tick = 0; quote.status === 'pending' && tick < 40; tick++) {
        beginNavigationTick(tick + 1);
        advanceNavigationTick();
        quote = getNavigationQuote(grid, START, GOAL, { maxNodes: 131072 });
        endNavigationTick();
      }
      expect(quote.status).toBe('priced');
      prices.push(quote.status === 'priced' ? quote.costTiles : Number.NaN);
    }
    expect(prices[0]).toBeCloseTo(prices[1] as number, 6);
  });
});
