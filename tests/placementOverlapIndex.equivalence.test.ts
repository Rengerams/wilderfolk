/**
 * The build-grid overlap index must agree exactly with the linear building scan
 * across candidate placements, including edge and cell-boundary touches.
 */
import { describe, expect, it } from 'vitest';
import {
  BUILDING_CONFIGS,
  BuildingType,
  MapSize,
  TerrainType,
  type Building,
  type WorldState,
} from '../src/game/gameTypes';
import { initGame } from '../src/game/worldGen';
import { buildRenderSnapshot } from '../src/game/renderSnapshot';
import { createInitialView } from '../src/game/viewState';
import {
  canPlaceBuilding,
  isBuildingTechUnlocked,
  isFootprintOnBuildableTerrain,
  isFootprintWithinMapBounds,
  overlapsAnyBuilding,
} from '../src/game/placementUtils';
import { getBuildingFootprintForType } from '../src/game/buildingRotation';
import type { RenderSnapshot } from '../src/game/renderSnapshot';
import { finishedBuilding } from '../src/test/factories';
import { testWorldMap } from '../src/test/worldMapFixtures';
import { applyWorkerCommand } from '../src/game/simWorker/commands';
import type { StripSegment } from '../src/game/stripBuild';

/** A deterministic reference for `canPlaceBuilding` with the overlap check done linearly. */
function canPlaceReference(
  snapshot: RenderSnapshot,
  type: BuildingType,
  x: number,
  y: number,
  rotation: 0 | 90 | 180 | 270 = 0,
): boolean {
  const config = BUILDING_CONFIGS[type];
  const { width, height } = getBuildingFootprintForType(type, rotation);
  if (!isFootprintWithinMapBounds(width, height, x, y, snapshot.width, snapshot.height)) return false;
  if (
    config.unlockRequirement
    && !isBuildingTechUnlocked(config.unlockRequirement, snapshot.unlockedTechs, snapshot.researchNodes)
  ) {
    return false;
  }
  if (config.unique && snapshot.buildings.some((b) => b.type === type)) return false;
  if (!isFootprintOnBuildableTerrain(snapshot, width, height, x, y, type)) return false;
  if (overlapsAnyBuilding(snapshot.buildings, width, height, x, y)) return false;
  return true;
}

/** A village with buildings scattered densely enough to exercise multi-building cells. */
function snapshotWithBuildings(buildings: Building[]): RenderSnapshot {
  const world = initGame({ villageName: 'Index', seed: 20261001 }) as WorldState;
  world.buildings = buildings;
  return buildRenderSnapshot(world, createInitialView(world.width, world.height));
}

describe('the build-grid overlap index agrees with the linear scan (R-7)', () => {
  it('matches across a lattice around a dense village', () => {
    // A 9×9 grid of small buildings (40 wu apart) puts several in a 64 wu occupancy cell, and leaves
    // clear lanes plus tight gaps between them.
    const buildings: Building[] = [];
    let id = 1;
    for (let gx = 0; gx < 9; gx++) {
      for (let gy = 0; gy < 9; gy++) {
        buildings.push(
          finishedBuilding(id++, BuildingType.House, {
            x: 200 + gx * 40,
            y: 200 + gy * 40,
            width: 16,
            height: 16,
          }),
        );
      }
    }
    const snapshot = snapshotWithBuildings(buildings);

    // Sweep candidates at a step that is deliberately not a divisor of the occupancy cell (64), so the
    // query rectangles hit cell interiors and boundaries.
    let comparisons = 0;
    for (let x = 150; x < 620; x += 7) {
      for (let y = 150; y < 620; y += 7) {
        const indexed = canPlaceBuilding(snapshot, BuildingType.Farm, x, y, 0);
        const reference = canPlaceReference(snapshot, BuildingType.Farm, x, y, 0);
        expect(indexed, `index mismatch at (${x}, ${y})`).toBe(reference);
        comparisons++;
      }
    }
    expect(comparisons).toBeGreaterThan(1000);
  });

  it('matches edge-touching placements exactly (strict inequality preserved)', () => {
    const house = finishedBuilding(1, BuildingType.House, { x: 300, y: 300, width: 20, height: 20 });
    const snapshot = snapshotWithBuildings([house]);
    const farm = getBuildingFootprintForType(BuildingType.Farm, 0);

    // A farm whose left edge exactly meets the house's right edge does NOT overlap.
    const touchingX = house.x + house.width / 2 + farm.width / 2;
    expect(canPlaceBuilding(snapshot, BuildingType.Farm, touchingX, house.y, 0)).toBe(
      canPlaceReference(snapshot, BuildingType.Farm, touchingX, house.y, 0),
    );
    // A hair inside does.
    expect(canPlaceBuilding(snapshot, BuildingType.Farm, touchingX - 0.5, house.y, 0)).toBe(
      canPlaceReference(snapshot, BuildingType.Farm, touchingX - 0.5, house.y, 0),
    );
  });

  it('matches for a rotated footprint', () => {
    const buildings = [finishedBuilding(1, BuildingType.Store, { x: 400, y: 400, width: 24, height: 24 })];
    const snapshot = snapshotWithBuildings(buildings);
    for (let x = 340; x < 460; x += 5) {
      for (let y = 340; y < 460; y += 5) {
        // Placement rotation is only 0/90 (`buildingRotation.BuildingRotation`); 180/270 are the
        // strip-corner orientation in `buildings.ts`, a different axis.
        for (const rot of [0, 90] as const) {
          expect(canPlaceBuilding(snapshot, BuildingType.Workshop, x, y, rot)).toBe(
            canPlaceReference(snapshot, BuildingType.Workshop, x, y, rot),
          );
        }
      }
    }
  });
});

describe('authoritative placement on a mutable worker world', () => {
  it.each(['owned', 'isolated'] as const)('rejects repeated Barracks commands without further debits (%s)', (ownership) => {
    let world = initGame({ seed: 163, size: MapSize.Medium, width: 400, height: 400, skipTerrain: true });
    world.worldMap = testWorldMap({ tilesX: 40, tilesY: 40 });
    world.entities = [];
    world.buildings = [finishedBuilding(1, BuildingType.House, { x: 40, y: 40 })];
    world.nextBuildingId = 2;
    world.resources = { ...world.resources, wood: 20000, stone: 20000, gold: 20000 };
    world.unlockedTechs.push('defense_2');
    world.researchNodes.find(node => node.id === 'defense_2')!.researched = true;
    const cmd = { proto: 1 as const, op: 'startBuilding' as const, type: BuildingType.Barracks, x: 200, y: 200 };
    expect(canPlaceBuilding(world, cmd.type, cmd.x, cmd.y)).toBe(true);
    world = applyWorkerCommand(world, cmd, ownership);
    expect(world.buildings.filter(b => b.type === BuildingType.Barracks)).toHaveLength(1);
    const paid = { ...world.resources };
    const nextId = world.nextBuildingId;
    for (let repeat = 0; repeat < 100; repeat++) {
      world = applyWorkerCommand(world, cmd, ownership);
    }
    expect(world.buildings.filter(b => b.type === BuildingType.Barracks)).toHaveLength(1);
    expect(world.resources).toEqual(paid);
    expect(world.nextBuildingId).toBe(nextId);
    expect(canPlaceBuilding(world, cmd.type, cmd.x, cmd.y)).toBe(false);
    // A genuinely separate plot remains buildable after the rejected repeats.
    expect(canPlaceBuilding(world, cmd.type, 300, 300)).toBe(true);
    world = applyWorkerCommand(world, { ...cmd, x: 300, y: 300 }, ownership);
    expect(world.buildings.filter(b => b.type === BuildingType.Barracks)).toHaveLength(2);
  });

  it('rejects repeated strip entries while keeping legal perpendicular junctions', () => {
    const world = initGame({ seed: 163, size: MapSize.Medium, width: 400, height: 400, skipTerrain: true });
    world.worldMap = testWorldMap({ tilesX: 40, tilesY: 40 });
    world.entities = [];
    world.buildings = [finishedBuilding(1, BuildingType.House, { x: 40, y: 40 })];
    world.nextBuildingId = 2;
    world.resources.wood = world.resources.stone = world.resources.gold = 1000;
    const piece: StripSegment = { placeType: BuildingType.Road, x: 200, y: 200, rotation: 0, valid: true };
    const placed = applyWorkerCommand(world, { proto: 1, op: 'placeStripChain', type: BuildingType.Road,
      segments: [piece, { ...piece }, { ...piece, rotation: 90 }, { ...piece, rotation: 90 }] }, 'owned');
    const roads = placed.buildings.filter(b => b.type === BuildingType.Road);
    expect(roads).toHaveLength(2);
    expect(roads.map(b => b.rotation ?? 0)).toEqual([0, 90]);
    expect(placed.resources.wood).toBe(1000 - 2 * BUILDING_CONFIGS[BuildingType.Road].cost.wood);
  });

  it('debug research exemption does not permit a blocked or water footprint', () => {
    const world = initGame({ seed: 163, size: MapSize.Medium, width: 400, height: 400, skipTerrain: true });
    world.worldMap = testWorldMap({ tilesX: 40, tilesY: 40, tileType: x => x >= 28 ? TerrainType.River : undefined });
    world.entities = [];
    world.buildings = [finishedBuilding(1, BuildingType.House, { x: 100, y: 100 })];
    world.nextBuildingId = 2;
    expect(world.unlockedTechs).not.toContain('defense_2');
    const cmd = { proto: 1 as const, op: 'buildDebug' as const, type: BuildingType.Barracks, x: 100, y: 100 };
    const blocked = applyWorkerCommand(world, cmd, 'owned');
    expect(blocked.buildings).toHaveLength(1);
    const water = applyWorkerCommand(blocked, { ...cmd, x: 330, y: 330 }, 'owned');
    expect(water.buildings).toHaveLength(1);
    const valid = applyWorkerCommand(water, { ...cmd, x: 200, y: 200 }, 'owned');
    expect(valid.buildings).toHaveLength(2);
  });
});
