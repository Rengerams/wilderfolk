/**
 * Phase B/C acceptance: the long-detour burst. 200 walkers ask for a route in the same tick on a
 * 420×420 map whose only crossing is a 420-tile detour. Every expansion is charged, so the ledger
 * must answer the cheap requests within a few ticks while the long detours are still pending,
 * service every long request without stalling, never exceed one tick's allowance, and never change
 * a price: every burst verdict equals the synchronous fine reference.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  advanceNavigationTick,
  beginNavigationTick,
  endNavigationTick,
  findRouteCost,
  getNavigationPendingJobCount,
  getNavigationQuote,
  getNavigationTickWorkUsed,
  isNavigationTickActive,
  resetPathGridCaches,
  type PathGrid,
  setNavigationTickNodeAllowanceForTests,
} from '../src/game/pathfinding';

const SIDE = 420;
const WALL = SIDE >> 1;
/** The ledger's per-tick node allowance; a burst may not spend more in any tick. */
const TICK_ALLOWANCE = 12000;
const MAX_NODES = 4_000_000;
/** Measured on this fixture: every long detour is priced by tick 64, so 96 is the acceptance bound. */
const LONG_DETOUR_TICK_LIMIT = 96;

function burstGridOf(cols: number, rows: number, blocked: (x: number, y: number) => boolean): PathGrid {
  const cells = new Uint8Array(cols * rows);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) if (blocked(x, y)) cells[y * cols + x] = 1;
  }
  return { cols, rows, blocked: cells };
}

/** Wall down the middle with its only gap in the last row: every crossing is a long detour. */
function burstWalledGrid(): PathGrid {
  return burstGridOf(SIDE, SIDE, (x, y) => x === WALL && y !== SIDE - 1);
}

interface BurstRequest { sx: number; sy: number; tx: number; ty: number; long: boolean }

/** Deterministic mixed demand: cheap neighbourhood trips plus long trips across the wall. */
function burstRequests(): BurstRequest[] {
  let seed = 12345;
  const next = (): number => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const requests: BurstRequest[] = [];
  for (let i = 0; i < 180; i++) {
    const sy = 2 + Math.floor(next() * (SIDE - 4));
    requests.push({
      sx: 2 + Math.floor(next() * 40),
      sy,
      tx: 60 + Math.floor(next() * 60),
      ty: Math.max(2, Math.min(SIDE - 3, sy + Math.floor((next() - 0.5) * 30))),
      long: false,
    });
  }
  for (let i = 0; i < 20; i++) {
    requests.push({
      sx: 2 + Math.floor(next() * 20),
      sy: 2 + Math.floor(next() * (SIDE - 4)),
      tx: SIDE - 3 - Math.floor(next() * 20),
      ty: SIDE - 3,
      long: true,
    });
  }
  return requests;
}

beforeEach(() => setNavigationTickNodeAllowanceForTests(TICK_ALLOWANCE));
afterEach(() => setNavigationTickNodeAllowanceForTests(0));

describe('long-detour navigation burst', () => {
  it('services 200 simultaneous requests within one allowance per tick and at the exact reference price', () => {
    const requests = burstRequests();
    // References come from a separate grid object so the burst grid starts with cold caches.
    const referenceGrid = burstWalledGrid();
    const reference = requests.map((r) => findRouteCost(referenceGrid, r.sx, r.sy, r.tx, r.ty, MAX_NODES));
    resetPathGridCaches();
    const grid = burstWalledGrid();
    const priced: (number | null)[] = requests.map(() => null);
    const servedAt: number[] = requests.map(() => -1);
    let maxWork = 0;
    let maxPending = 0;
    let tick = 0;
    try {
      for (; tick < 400; tick++) {
        beginNavigationTick(tick);
        // Every walker re-asks each tick, exactly as steerWithPath does.
        for (let i = 0; i < requests.length; i++) {
          if (priced[i] !== null) continue;
          const r = requests[i]!;
          const quote = getNavigationQuote(grid, { x: r.sx, y: r.sy }, { x: r.tx, y: r.ty },
            { maxNodes: MAX_NODES });
          if (quote.status === 'priced') {
            priced[i] = quote.costTiles;
            servedAt[i] = tick;
          } else if (quote.status === 'unreachable') {
            priced[i] = Number.NaN;
            servedAt[i] = tick;
          }
        }
        advanceNavigationTick();
        maxWork = Math.max(maxWork, getNavigationTickWorkUsed());
        maxPending = Math.max(maxPending, getNavigationPendingJobCount());
        endNavigationTick();
        if (priced.every((price) => price !== null)) break;
      }
    } finally {
      if (isNavigationTickActive()) endNavigationTick();
      resetPathGridCaches();
    }

    // Every request is serviced: nothing is left pending or wrongly unreachable.
    expect(priced.every((price) => price !== null)).toBe(true);
    for (let i = 0; i < requests.length; i++) {
      const expected = reference[i]!;
      expect(expected).not.toBeNull();
      expect(priced[i]!).toBeCloseTo(expected, 6);
    }
    // Cheap neighbourhood demand is not queued behind the long detours: with every expansion
    // charged, 180 cheap trips need a few ticks of allowance but never wait on a 40+ tick detour.
    const cheap = requests.map((r, i) => (r.long ? -1 : servedAt[i]!)).filter((at) => at >= 0);
    const cheapSorted = [...cheap].sort((a, b) => a - b);
    expect(cheapSorted[Math.floor(cheapSorted.length * 0.95)]).toBeLessThanOrEqual(3);
    expect(Math.max(...cheap)).toBeLessThanOrEqual(4);
    // Long detours are serviced without stalling the colony.
    const long = requests.map((r, i) => (r.long ? servedAt[i]! : -1)).filter((at) => at >= 0);
    expect(long.length).toBe(20);
    expect(Math.max(...long)).toBeLessThanOrEqual(LONG_DETOUR_TICK_LIMIT);
    // One allowance per tick is a hard cap, and the burst really did queue behind it.
    expect(maxWork).toBeLessThanOrEqual(TICK_ALLOWANCE);
    expect(maxPending).toBeGreaterThan(0);
  });
});
