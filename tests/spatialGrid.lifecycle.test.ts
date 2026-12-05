/**
 * The one spatial-grid membership contract: every eligible id sits exactly once in its correct
 * bucket, its reverse slot points at that exact object, and a dead, unplaceable or removed entity is
 * never a query result. `tests/adaptiveSpatialQuery.earlyStop.test.ts` covers callback early stop;
 * this file owns lifecycle parity against brute force.
 */
import { describe, expect, it } from 'vitest';
import { EntityType } from '../src/game/gameTypes';
import {
  EntitySpatialGrid,
  GRASS_CELL_SIZE,
  MOBILE_CELL_SIZE,
  SOCIAL_CELL_SIZE,
  TREE_CELL_SIZE,
  isGrassGridEntity,
  isHumanSocialGridEntity,
  isMobileGridEntity,
  isTreeGridEntity,
  syncEntitySpatialGrid,
  syncSpatialGridEntity,
  type SpatialGridEntity,
} from '../src/game/spatialGrid';

const WIDTH = 960;
const HEIGHT = 720;
const CELL = 80;

interface Probe extends SpatialGridEntity {
  tag: number;
}

function probe(id: number, x: number, y: number, type: EntityType = EntityType.Human): Probe {
  return { id, type, alive: true, x, y, vx: 0, vy: 0, tag: id };
}

/** Deterministic test-local generator: parity must not depend on the simulation RNG. */
function lcg(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function isIndexable(entity: Probe): boolean {
  return entity.alive && Number.isFinite(entity.x) && Number.isFinite(entity.y);
}

function sorted(values: number[]): number[] {
  return values.slice().sort((a, b) => a - b);
}

function rectIds(grid: EntitySpatialGrid<Probe>, minX: number, minY: number, maxX: number, maxY: number): number[] {
  const found: number[] = [];
  grid.forEachInRect(minX, minY, maxX, maxY, (entity) => { found.push(entity.id); });
  return sorted(found);
}

function radiusIds(grid: EntitySpatialGrid<Probe>, x: number, y: number, radius: number): number[] {
  const found: number[] = [];
  grid.forEachInRadius(x, y, radius, (entity) => { found.push(entity.id); });
  return sorted(found);
}

function bruteRect(entities: Probe[], minX: number, minY: number, maxX: number, maxY: number): number[] {
  return sorted(entities
    .filter((e) => isIndexable(e) && e.x >= minX && e.x <= maxX && e.y >= minY && e.y <= maxY)
    .map((e) => e.id));
}

function bruteRadius(entities: Probe[], x: number, y: number, radius: number): number[] {
  const radiusSq = radius * radius;
  return sorted(entities
    .filter((e) => {
      if (!isIndexable(e)) return false;
      const dx = e.x - x;
      const dy = e.y - y;
      return dx * dx + dy * dy <= radiusSq;
    })
    .map((e) => e.id));
}

describe('spatial grid membership lifecycle', () => {
  it('matches brute force rect and radius queries through moves, deaths and replacements', () => {
    const random = lcg(20261205);
    const entities: Probe[] = [];
    const removed = new Set<number>();
    const grid = new EntitySpatialGrid<Probe>(WIDTH, HEIGHT, CELL);

    for (let id = 1; id <= 400; id++) {
      entities.push(probe(id, random() * WIDTH, random() * HEIGHT));
    }
    grid.rebuild(entities);

    for (let step = 0; step < 600; step++) {
      // A removed entity is gone from the simulation: only live ones keep moving or changing.
      const candidates = entities.filter((e) => !removed.has(e.id));
      if (candidates.length === 0) break;
      const target = candidates[Math.floor(random() * candidates.length)]!;
      const action = random();

      if (action < 0.55) {
        target.x = random() * WIDTH;
        target.y = random() * HEIGHT;
        grid.update(target);
      } else if (action < 0.75) {
        // A replacement object with the same id, as a worker delta or rollback can produce.
        const replacement = probe(target.id, random() * WIDTH, random() * HEIGHT, target.type);
        entities[entities.indexOf(target)] = replacement;
        grid.update(replacement);
      } else if (action < 0.9) {
        target.alive = false;
        grid.update(target);
        removed.add(target.id);
      } else {
        grid.remove(target);
        removed.add(target.id);
      }

      if (step % 25 !== 0) continue;

      const live = entities.filter((e) => !removed.has(e.id));
      const x = random() * WIDTH;
      const y = random() * HEIGHT;
      expect(rectIds(grid, x - 150, y - 90, x + 220, y + 160)).toEqual(bruteRect(live, x - 150, y - 90, x + 220, y + 160));
      expect(radiusIds(grid, x, y, 140)).toEqual(bruteRadius(live, x, y, 140));
      expect(grid.validateInvariant(live.filter(isIndexable), () => true)).toEqual([]);
    }
  });

  it('drains a dense bucket in any removal order without ghosts or duplicates', () => {
    const random = lcg(7);
    const entities: Probe[] = [];
    for (let id = 1; id <= 500; id++) entities.push(probe(id, 40, 40));

    const grid = new EntitySpatialGrid<Probe>(WIDTH, HEIGHT, CELL);
    grid.rebuild(entities);
    expect(radiusIds(grid, 40, 40, 10)).toHaveLength(500);

    const order = entities.map((entity) => entity);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [order[i], order[j]] = [order[j]!, order[i]!];
    }

    const remaining = new Set(entities.map((entity) => entity.id));
    for (const entity of order) {
      grid.remove(entity);
      remaining.delete(entity.id);
      // A repeated removal must stay a no-op rather than corrupting the bucket.
      grid.remove(entity);
      expect(radiusIds(grid, 40, 40, 10)).toHaveLength(remaining.size);
    }

    expect(radiusIds(grid, 40, 40, 10)).toEqual([]);
    expect(grid.validateInvariant([], () => true)).toEqual([]);
  });

  it('keeps exactly one entry when the same id is replaced inside one cell or across cells', () => {
    const grid = new EntitySpatialGrid<Probe>(WIDTH, HEIGHT, CELL);
    const first = probe(11, 10, 10);
    grid.rebuild([first]);

    const sameCell = probe(11, 20, 20);
    grid.update(sameCell);
    let hits: Probe[] = [];
    grid.forEachInRect(0, 0, CELL - 1, CELL - 1, (entity) => { hits.push(entity); });
    expect(hits).toHaveLength(1);
    expect(hits[0]).toBe(sameCell);

    const otherCell = probe(11, 300, 300);
    grid.update(otherCell);
    hits = [];
    grid.forEachInRect(0, 0, CELL - 1, CELL - 1, (entity) => { hits.push(entity); });
    expect(hits).toEqual([]);
    expect(rectIds(grid, 300, 300, 300, 300)).toEqual([11]);
    expect(grid.validateInvariant([otherCell], () => true)).toEqual([]);
  });

  it('drops dead and non-finite entities out of every query', () => {
    const grid = new EntitySpatialGrid<Probe>(WIDTH, HEIGHT, CELL);
    const dead = probe(21, 100, 100);
    const nan = probe(22, 120, 120);
    const healthy = probe(23, 140, 140);
    grid.rebuild([dead, nan, healthy]);

    dead.alive = false;
    grid.update(dead);
    nan.x = Number.NaN;
    grid.update(nan);

    expect(radiusIds(grid, 120, 120, 200)).toEqual([23]);
    expect(rectIds(grid, 0, 0, WIDTH, HEIGHT)).toEqual([23]);
    expect(grid.validateInvariant([healthy], () => true)).toEqual([]);
  });

  it('clear() and rebuild() reset both membership maps', () => {
    const grid = new EntitySpatialGrid<Probe>(WIDTH, HEIGHT, CELL);
    const entities = [probe(31, 100, 100), probe(32, 700, 500)];
    grid.rebuild(entities);
    grid.clear();
    expect(rectIds(grid, 0, 0, WIDTH, HEIGHT)).toEqual([]);
    expect(grid.validateInvariant([], () => true)).toEqual([]);

    grid.rebuild(entities);
    expect(rectIds(grid, 0, 0, WIDTH, HEIGHT)).toEqual([31, 32]);
  });

  it('indexes each production grid with only its own entity type and follows mid-run spawns', () => {
    const entities: Probe[] = [
      probe(1, 100, 100, EntityType.Human),
      probe(2, 130, 120, EntityType.Human),
      probe(3, 400, 300, EntityType.Wolf),
      probe(4, 410, 320, EntityType.Deer),
      probe(5, 600, 500, EntityType.Grass),
      probe(6, 610, 505, EntityType.Grass),
      probe(7, 200, 600, EntityType.Tree),
      probe(8, 220, 620, EntityType.Tree),
      { ...probe(9, 105, 105, EntityType.Human), alive: false },
    ];

    let mobile = syncEntitySpatialGrid(undefined, WIDTH, HEIGHT, entities, MOBILE_CELL_SIZE, isMobileGridEntity);
    let social = syncEntitySpatialGrid(undefined, WIDTH, HEIGHT, entities, SOCIAL_CELL_SIZE, isHumanSocialGridEntity);
    let grass = syncEntitySpatialGrid(undefined, WIDTH, HEIGHT, entities, GRASS_CELL_SIZE, isGrassGridEntity);
    let trees = syncEntitySpatialGrid(undefined, WIDTH, HEIGHT, entities, TREE_CELL_SIZE, isTreeGridEntity);

    expect(rectIds(mobile!, 0, 0, WIDTH, HEIGHT)).toEqual([1, 2, 3, 4]);
    expect(rectIds(social!, 0, 0, WIDTH, HEIGHT)).toEqual([1, 2]);
    expect(rectIds(grass!, 0, 0, WIDTH, HEIGHT)).toEqual([5, 6]);
    expect(rectIds(trees!, 0, 0, WIDTH, HEIGHT)).toEqual([7, 8]);

    // Same-tick spawn through the production hook, then a death and a re-sync on the reused grids.
    const spawnedTree = probe(10, 240, 640, EntityType.Tree);
    const spawnedHuman = probe(11, 150, 140, EntityType.Human);
    entities.push(spawnedTree, spawnedHuman);
    syncSpatialGridEntity(spawnedTree, grass!, mobile!, trees!);
    syncSpatialGridEntity(spawnedHuman, grass!, mobile!, trees!);
    expect(rectIds(trees!, 0, 0, WIDTH, HEIGHT)).toEqual([7, 8, 10]);
    expect(rectIds(social!, 0, 0, WIDTH, HEIGHT)).toEqual([1, 2]);

    entities[0]!.alive = false;
    mobile = syncEntitySpatialGrid(mobile, WIDTH, HEIGHT, entities, MOBILE_CELL_SIZE, isMobileGridEntity);
    social = syncEntitySpatialGrid(social, WIDTH, HEIGHT, entities, SOCIAL_CELL_SIZE, isHumanSocialGridEntity);
    grass = syncEntitySpatialGrid(grass, WIDTH, HEIGHT, entities, GRASS_CELL_SIZE, isGrassGridEntity);
    trees = syncEntitySpatialGrid(trees, WIDTH, HEIGHT, entities, TREE_CELL_SIZE, isTreeGridEntity);

    expect(rectIds(mobile!, 0, 0, WIDTH, HEIGHT)).toEqual([2, 3, 4, 11]);
    expect(rectIds(social!, 0, 0, WIDTH, HEIGHT)).toEqual([2, 11]);
    expect(mobile!.validateInvariant(entities, isMobileGridEntity)).toEqual([]);
    expect(social!.validateInvariant(entities, isHumanSocialGridEntity)).toEqual([]);
    expect(grass!.validateInvariant(entities, isGrassGridEntity)).toEqual([]);
    expect(trees!.validateInvariant(entities, isTreeGridEntity)).toEqual([]);
  });
});
