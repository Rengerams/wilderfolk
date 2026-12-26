import { afterEach, describe, expect, it } from 'vitest';
import { BuildingType, JobType, TerrainType } from '../src/game/gameTypes';
import { createBuilding } from '../src/game/worldGen';
import { canPlaceBuilding, getPlaceBuildingFailureReason } from '../src/game/placementUtils';
import { startBuilding } from '../src/game/buildingPlacementActions';
import { getPlaceBuildingFailureLabel } from '../src/game/buildingPlacementLabels';
import { setCurrentPathMap, getPathGrid } from '../src/game/pathfinding';
import { buildingAccessPoints } from '../src/game/buildingAccess';
import { explainBuildingStaffing } from '../src/game/dashboardData';
import { assignMissingWorkers } from '../src/game/workforce';
import { testWorldMap } from '../src/test/worldMapFixtures';
import { scenarioSettler, scenarioWorld } from './helpers/humanScenario';

function shoreWorld() {
  const state = scenarioWorld();
  state.width = 400;
  state.height = 400;
  state.worldMap = testWorldMap({ tilesX: 40, tilesY: 40, tileType: x =>
    x < 20 ? TerrainType.DeepWater : TerrainType.Grassland });
  return state;
}

describe('fishing spots require real shore access', () => {
  afterEach(() => setCurrentPathMap(null));

  it('refuses a wholly offshore dock in preview and the real build command, keeps legal shoreline placement', () => {
    const world = shoreWorld();
    expect(getPlaceBuildingFailureReason(world, BuildingType.FishingSpot, 100, 100)).toBe('access');
    expect(canPlaceBuilding(world, BuildingType.FishingSpot, 100, 100)).toBe(false);
    const refused = startBuilding(world, BuildingType.FishingSpot, 100, 100, 0, true);
    expect(refused.buildings).toHaveLength(0);
    expect(refused.floatingTexts.at(-1)?.text).toBe(getPlaceBuildingFailureLabel(BuildingType.FishingSpot, 'access'));
    expect(canPlaceBuilding(world, BuildingType.FishingSpot, 200, 200)).toBe(true);
    const placed = startBuilding(world, BuildingType.FishingSpot, 200, 200, 0, true);
    expect(placed.buildings).toHaveLength(1);
    placed.buildings[0]!.completed = true;
    expect(buildingAccessPoints(placed.buildings[0]!, getPathGrid(world.worldMap!, placed.buildings)).length).toBeGreaterThan(0);
  });

  it('releases an existing physically inaccessible fisher without deleting the dock or changing a valid incumbent', () => {
    const world = shoreWorld();
    const inaccessible = createBuilding(BuildingType.FishingSpot, 100, 100, 1);
    const reachable = createBuilding(BuildingType.FishingSpot, 200, 200, 2);
    inaccessible.completed = reachable.completed = true;
    inaccessible.occupants = [11];
    reachable.occupants = [12];
    const stranded = scenarioSettler(11, { job: JobType.Fisher, workerBuildingId: 1, x: 250, y: 120,
      skills: { fisher: 42 }, careerHistory: { fisher: { days: 2, lastDay: 0 } } });
    const colleague = scenarioSettler(12, { job: JobType.Fisher, workerBuildingId: 2, x: 260, y: 200 });
    world.buildings = [inaccessible, reachable];
    world.entities = [stranded, colleague];
    setCurrentPathMap(world.worldMap, world.buildings);
    expect(buildingAccessPoints(inaccessible).length).toBe(0);
    expect(buildingAccessPoints(reachable).length).toBeGreaterThan(0);
    assignMissingWorkers(world.entities, world.buildings, world, true);
    expect(inaccessible.occupants).toEqual([]);
    expect(explainBuildingStaffing(world, inaccessible.id).vacancyLines.map(line => line.label)).toEqual(['No shore access']);
    expect(stranded.workerBuildingId).toBe(reachable.id);
    expect(colleague.workerBuildingId).toBe(reachable.id);
    expect(stranded.skills?.fisher).toBe(42);
    expect(stranded.careerHistory?.fisher?.days).toBe(2);
    expect(world.buildings).toHaveLength(2);
    // Unchanged subsequent pulse must not appoint anybody back to the blocked post.
    assignMissingWorkers(world.entities, world.buildings, world);
    expect(inaccessible.occupants).toEqual([]);
  });
  it('retries the preserved dock when topology restores its shoreline access', () => {
    const world = shoreWorld();
    const dock = createBuilding(BuildingType.FishingSpot, 100, 100, 1);
    dock.completed = true;
    dock.occupants = [11];
    const fisher = scenarioSettler(11, { job: JobType.Fisher, workerBuildingId: 1, x: 250, y: 120 });
    world.entities = [fisher];
    world.buildings = [dock];
    setCurrentPathMap(world.worldMap, world.buildings);
    assignMissingWorkers(world.entities, world.buildings, world, true);
    expect(fisher.workerBuildingId).toBeUndefined();
    expect(dock.occupants).toEqual([]);

    world.worldMap = testWorldMap({ tilesX: 40, tilesY: 40, tileType: x =>
      x < 10 ? TerrainType.DeepWater : TerrainType.Grassland });
    setCurrentPathMap(world.worldMap, world.buildings);
    expect(buildingAccessPoints(dock).length).toBeGreaterThan(0);
    assignMissingWorkers(world.entities, world.buildings, world);
    expect(fisher.workerBuildingId).toBe(dock.id);
    expect(dock.occupants).toEqual([fisher.id]);
  });

});
