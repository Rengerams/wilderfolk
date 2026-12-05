/**
 * Static grids (grass, trees) are write-through after the A cutover: the realtime layer no longer
 * reconciles them every tick, so the entity lifecycle owner alone must keep membership exact. These
 * cases drive the real writers and prove no dead or missing static entry survives.
 */
import { describe, expect, it } from 'vitest';
import { initGame } from '../src/game/worldGen';
import { BuildingType, EntityType, MapSize } from '../src/game/gameTypes';
import type { Entity, WorldState } from '../src/game/gameTypes';
import {
  GRASS_CELL_SIZE,
  MOBILE_CELL_SIZE,
  TREE_CELL_SIZE,
  isGrassGridEntity,
  isMobileGridEntity,
  isTreeGridEntity,
  syncEntitySpatialGrid,
  type EntitySpatialGrid,
} from '../src/game/spatialGrid';
import { unindexLivingEntity } from '../src/game/entityIndex';
import { getPlaceBuildingFailureReason, startBuilding } from '../src/game/buildingPlacementActions';
import { getBuildingFootprintRect } from '../src/game/buildingGeometry';
import { getBuildingFootprintForType } from '../src/game/buildingRotation';

/** The realtime layer's own sync, with the static grids in their cut-over mode. */
function syncGrids(world: WorldState): void {
  world.grassGrid = syncEntitySpatialGrid(
    world.grassGrid, world.width, world.height, world.entities, GRASS_CELL_SIZE, isGrassGridEntity, 'static',
  );
  world.treeGrid = syncEntitySpatialGrid(
    world.treeGrid, world.width, world.height, world.entities, TREE_CELL_SIZE, isTreeGridEntity, 'static',
  );
  world.mobileGrid = syncEntitySpatialGrid(
    world.mobileGrid, world.width, world.height, world.entities, MOBILE_CELL_SIZE, isMobileGridEntity,
  );
}

function allIds(grid: EntitySpatialGrid<Entity>): number[] {
  const ids: number[] = [];
  grid.forEachInRect(0, 0, Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER, (entity) => { ids.push(entity.id); });
  return ids.sort((a, b) => a - b);
}

function firstOfType(world: WorldState, type: EntityType): Entity {
  const entity = world.entities.find((candidate) => candidate.alive && candidate.type === type);
  if (!entity) throw new Error(`fixture: no living ${type} on the map`);
  return entity;
}

describe('static grid write-through cutover', () => {
  it('the shared retirement removes a dead static entity from its grid and the id map', () => {
    const world = initGame({ size: MapSize.Medium, seed: 4242 });
    syncGrids(world);
    const tree = firstOfType(world, EntityType.Tree);
    const grass = firstOfType(world, EntityType.Grass);
    expect(allIds(world.treeGrid!)).toContain(tree.id);
    expect(allIds(world.grassGrid!)).toContain(grass.id);

    unindexLivingEntity(world, tree);
    unindexLivingEntity(world, grass);

    expect(tree.alive).toBe(false);
    expect(allIds(world.treeGrid!)).not.toContain(tree.id);
    expect(allIds(world.grassGrid!)).not.toContain(grass.id);
    expect(world.entityById?.has(tree.id) ?? false).toBe(false);
    expect(world.treeGrid!.validateInvariant(world.entities, isTreeGridEntity)).toEqual([]);
    expect(world.grassGrid!.validateInvariant(world.entities, isGrassGridEntity)).toEqual([]);
  });

  it('placing a building clears every tree under its footprint out of the tree grid', () => {
    const world = initGame({ size: MapSize.Medium, seed: 4242 });
    world.resources.wood = 500;
    world.resources.stone = 500;
    world.resources.gold = 500;
    syncGrids(world);

    const spot = world.entities.find((entity) =>
      entity.alive
      && entity.type === EntityType.Tree
      && getPlaceBuildingFailureReason(world, BuildingType.Farm, entity.x, entity.y, 0) === null);
    if (!spot) throw new Error('fixture: no tree sits on a legal Farm footprint');
    const { width, height } = getBuildingFootprintForType(BuildingType.Farm, 0);
    const rect = getBuildingFootprintRect({ x: spot.x, y: spot.y, width, height });
    const covered = world.entities.filter((entity) =>
      entity.alive
      && entity.type === EntityType.Tree
      && entity.x >= rect.left && entity.x < rect.right
      && entity.y >= rect.top && entity.y < rect.bottom);
    expect(covered.length).toBeGreaterThan(0);

    const placed = startBuilding(world, BuildingType.Farm, spot.x, spot.y, 0);
    expect(placed.buildings.some((building) => building.type === BuildingType.Farm)).toBe(true);
    const placedById = new Map(placed.entities.map((entity) => [entity.id, entity]));
    for (const tree of covered) expect(placedById.get(tree.id)?.alive).toBe(false);

    // The command's state clone leaves runtime grids as plain objects, so the next realtime sync
    // rebuilds them from the live entity list; no cleared tree may survive that rebuild.
    syncGrids(placed);
    const indexed = new Set(allIds(placed.treeGrid!));
    for (const tree of covered) expect(indexed.has(tree.id)).toBe(false);
    expect(placed.treeGrid!.validateInvariant(placed.entities, isTreeGridEntity)).toEqual([]);
  });

  it('a static re-sync keeps the owner-maintained grid instead of rescanning or resurrecting', () => {
    const world = initGame({ size: MapSize.Medium, seed: 99 });
    syncGrids(world);
    const trees = world.treeGrid!;
    const grass = world.grassGrid!;
    const dead = firstOfType(world, EntityType.Grass);
    unindexLivingEntity(world, dead);
    expect(allIds(grass)).not.toContain(dead.id);

    syncGrids(world);

    // Same layout reuses the instance: static membership is not rebuilt behind the owner's back.
    expect(world.treeGrid).toBe(trees);
    expect(world.grassGrid).toBe(grass);
    expect(allIds(grass)).not.toContain(dead.id);
    expect(grass.validateInvariant(world.entities, isGrassGridEntity)).toEqual([]);
  });
});
