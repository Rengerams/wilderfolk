import { describe, expect, it } from 'vitest';
import { EntityType } from '../src/game/gameTypes';
import {
  EntitySpatialGrid, GRASS_CELL_SIZE, MOBILE_CELL_SIZE, SOCIAL_CELL_SIZE, TREE_CELL_SIZE,
  isGrassGridEntity, isMobileGridEntity, isHumanSocialGridEntity, isTreeGridEntity,
  type SpatialGridEntity,
} from '../src/game/spatialGrid';

describe('spatial grid membership and slot lifecycle', () => {
  it('only accepts exact membership, including the current reference and cell', () => {
    const grid = new EntitySpatialGrid(320, 320, MOBILE_CELL_SIZE);
    const entity: SpatialGridEntity = { id: 1, type: EntityType.Tree, alive: true, x: 20, y: 20, vx: 0, vy: 0 };
    grid.update(entity);
    expect(grid.memberCount).toBe(1);
    expect(grid.hasCurrentMember(entity)).toBe(true);
    expect(grid.hasCurrentMember({ ...entity })).toBe(false);
    entity.x = 100;
    expect(grid.hasCurrentMember(entity)).toBe(false);
    grid.update(entity);
    expect(grid.hasCurrentMember(entity)).toBe(true);
    entity.x = NaN;
    expect(grid.hasCurrentMember(entity)).toBe(false);
    grid.update(entity);
    expect(grid.memberCount).toBe(0);
  });

  it('keeps rectangle corner inclusion and radius distance/early-stop contracts distinct', () => {
    const grid = new EntitySpatialGrid(320, 320, MOBILE_CELL_SIZE);
    const entities: SpatialGridEntity[] = [
      { id: 1, type: EntityType.Human, alive: true, x: 100, y: 100, vx: 0, vy: 0 },
      { id: 2, type: EntityType.Human, alive: true, x: 103, y: 104, vx: 0, vy: 0 },
      { id: 3, type: EntityType.Human, alive: true, x: 105, y: 105, vx: 0, vy: 0 },
    ];
    grid.rebuild(entities);
    const rectangle: number[] = [];
    const radius: Array<[number, number]> = [];
    grid.forEachInRect(95, 95, 105, 105, (entity) => { rectangle.push(entity.id); });
    grid.forEachInRadius(100, 100, 5, (entity, distanceSq) => { radius.push([entity.id, distanceSq]); });
    expect(rectangle).toEqual([1, 2, 3]);
    expect(radius).toEqual([[1, 0], [2, 25]]);
    const stopped: number[] = [];
    grid.forEachInRadius(100, 100, 5, (entity) => { stopped.push(entity.id); return false; });
    expect(stopped).toEqual([1]);
  });

  it('preserves swap/pop ordering, replaces current objects and transfers dense buckets without rebuilding', () => {
    const grid = new EntitySpatialGrid(320, 320, MOBILE_CELL_SIZE);
    const entities: SpatialGridEntity[] = Array.from({ length: 1000 }, (_, i) => ({
      id: i + 1, type: EntityType.Human, alive: true, x: 20, y: 20, vx: 0, vy: 0,
    }));
    grid.rebuild(entities);
    grid.remove(entities[0]);
    const replacement = { ...entities[999] };
    grid.update(replacement);
    const visited: SpatialGridEntity[] = [];
    grid.forEachInRadius(20, 20, 1, (e) => { visited.push(e); });
    expect(visited[0]).toBe(replacement);
    expect(visited).toHaveLength(999);
    const remaining = entities.slice(1, -1).concat(replacement);
    for (let i = 0; i < remaining.length; i++) {
      if (i % 2 === 0) {
        remaining[i] = { ...remaining[i], x: 100 };
        grid.update(remaining[i]);
      }
    }
    expect(grid.validateInvariant(remaining, isMobileGridEntity)).toEqual([]);
    for (const entity of remaining) grid.remove(entity);
    expect(grid.validateInvariant([], isMobileGridEntity)).toEqual([]);
    grid.clear();
    grid.rebuild(remaining);
    expect(grid.validateInvariant(remaining, isMobileGridEntity)).toEqual([]);
  });

  it.each([
    { type: EntityType.Human, cell: MOBILE_CELL_SIZE, filter: isMobileGridEntity },
    { type: EntityType.Human, cell: SOCIAL_CELL_SIZE, filter: isHumanSocialGridEntity },
    { type: EntityType.Grass, cell: GRASS_CELL_SIZE, filter: isGrassGridEntity },
    { type: EntityType.Tree, cell: TREE_CELL_SIZE, filter: isTreeGridEntity },
  ])('removes invalid, dead and ineligible membership for $type at $cell', ({ type, cell, filter }) => {
    const grid = new EntitySpatialGrid(320, 320, cell);
    const first = { id: 1, type, alive: true, x: 20, y: 20, vx: 0, vy: 0 };
    grid.update(first);
    first.x = NaN;
    const visited: number[] = [];
    grid.forEachInRect(0, 0, 60, 60, (e) => { visited.push(e.id); });
    grid.forEachInRadius(20, 20, 50, (e) => { visited.push(e.id); });
    expect(visited).toEqual([]);
    grid.update(first);
    expect(grid.validateInvariant([first], filter)).toEqual([]);
    const recovered = { ...first, x: 20 };
    grid.update(recovered);
    const invalidReplacement = { ...recovered, y: Infinity };
    grid.reconcile([invalidReplacement], filter);
    expect(grid.validateInvariant([invalidReplacement], filter)).toEqual([]);
    grid.forEachInRadius(20, 20, 50, (e) => { visited.push(e.id); });
    expect(visited).toEqual([]);
    grid.update(recovered);
    grid.update({ ...recovered, alive: false });
    expect(grid.validateInvariant([], filter)).toEqual([]);
    grid.update(recovered);
    const ineligible = { ...recovered, type: type === EntityType.Tree ? EntityType.Grass : EntityType.Tree };
    grid.reconcile([ineligible], filter);
    expect(grid.validateInvariant([ineligible], filter)).toEqual([]);
  });

  it('matches brute-force rectangle and radius membership across deterministic movement and replacement', () => {
    const grid = new EntitySpatialGrid(640, 480, MOBILE_CELL_SIZE);
    let entities: SpatialGridEntity[] = Array.from({ length: 256 }, (_, i) => ({
      id: i + 1, type: EntityType.Human, alive: true, x: (i * 73) % 640, y: (i * 127) % 480, vx: 0, vy: 0,
    }));
    grid.rebuild(entities);
    for (let step = 0; step < 64; step++) {
      entities = entities.map((e, i) => i % 7 === step % 7
        ? { ...e, x: (e.x + 113) % 640, y: (e.y + 71) % 480, alive: (i + step) % 11 !== 0 }
        : e);
      grid.reconcile(entities, isMobileGridEntity);
      const x = step * 43 % 640;
      const y = step * 71 % 480;
      const radius = 97;
      const rect: number[] = [];
      const radial: number[] = [];
      grid.forEachInRect(x - radius, y - radius, x + radius, y + radius, (e) => { rect.push(e.id); });
      grid.forEachInRadius(x, y, radius, (e) => { radial.push(e.id); });
      expect(rect.sort((a, b) => a - b)).toEqual(entities.filter(e => e.alive
        && Math.abs(e.x - x) <= radius && Math.abs(e.y - y) <= radius).map(e => e.id));
      expect(radial.sort((a, b) => a - b)).toEqual(entities.filter(e => e.alive
        && (e.x - x) ** 2 + (e.y - y) ** 2 <= radius ** 2).map(e => e.id));
      expect(grid.validateInvariant(entities, isMobileGridEntity)).toEqual([]);
    }
  });
});
