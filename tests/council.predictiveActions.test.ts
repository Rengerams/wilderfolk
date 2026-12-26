import { describe, expect, it } from 'vitest';
import { initGame } from '../src/game/worldGen';
import { BuildingType, JobType, TerrainType } from '../src/game/gameTypes';
import { human, finishedBuilding } from '../src/test/factories';
import { previewCouncilDemolition, MAX_COUNCIL_DEMOLITIONS } from '../src/game/buildingMaintenanceActions';
import { previewCommutesWithoutBuildings } from '../src/game/dashboardData';
import { applyWorkerCommand, isWorkerCommand, WORKER_CMD_PROTO, extractCommandDelta } from '../src/game/simWorker/commands';
import { applySimTickDelta } from '../src/game/simBuffers/simDelta';
import { testWorldMap } from '../src/test/worldMapFixtures';
import { getCurrentPathGrid, resetPathGridCaches, setCurrentPathMap } from '../src/game/pathfinding';
import { previewTradePolicyRoundTrips } from '../src/game/tradeCaravans';
import { updateStorageCaps } from '../src/game/economy';

describe('council batch infrastructure policy', () => {
  it('previews direct storage and link impact, uses actual before/after roads, and commits atomically through the worker', () => {
    const world = initGame({ seed: 904, width: 400, height: 400, skipTerrain: true });
    world.worldMap = testWorldMap({ tilesX: 40, tilesY: 40, tileType: x => x === 20 ? TerrainType.River : undefined });
    const house = finishedBuilding(901, BuildingType.House, { x: 165, y: 205 });
    const farm = finishedBuilding(902, BuildingType.Farm, { x: 245, y: 205, occupants: [91] });
    const bridge = finishedBuilding(903, BuildingType.Bridge, { x: 205, y: 205, width: 40, height: 20 });
    const store = finishedBuilding(904, BuildingType.Store, { x: 30, y: 30 });
    world.buildings = [house, farm, bridge, store];
    world.entities = [human(91, { residenceBuildingId: house.id, workerBuildingId: farm.id, job: JobType.Farmer })];
    world.humanPopulation = world.entities.length;
    updateStorageCaps(world);
    world.resources.wood = 100;
    world.resources.stone = 100;
    resetPathGridCaches();
    setCurrentPathMap(world.worldMap, world.buildings);
    try {
      const before = structuredClone(world);
      const liveGrid = getCurrentPathGrid();
      const preview = previewCouncilDemolition(world, [bridge.id, store.id])!;
      expect(preview.capacity.wood).toBeLessThan(world.storageMax.wood);
      expect(preview.sites.map(site => site.id)).toEqual([bridge.id, store.id]);
      const full = { ...world, resources: { ...world.resources, wood: world.storageMax.wood } };
      expect(previewCouncilDemolition(full, [store.id])?.overCapacity.wood).toBeGreaterThan(0);
      expect(preview.affected).toEqual({ home: 0, job: 0, school: 0, custody: 0 });
      expect(previewCouncilDemolition(world, [house.id, farm.id])?.affected).toEqual({ home: 1, job: 1, school: 0, custody: 0 });
      const routes = previewCommutesWithoutBuildings(world, [bridge.id, store.id], 0);
      expect(routes.total).toBe(1);
      expect(routes.rows[0].before).toContain('travel');
      expect(routes.rows[0].after).toBe('No walkable route');
      expect(world).toEqual(before);
      expect(getCurrentPathGrid()).toBe(liveGrid);
      const cmd = { proto: WORKER_CMD_PROTO, op: 'demolishCouncilSelection', buildingIds: [bridge.id, store.id] } as const;
      expect(isWorkerCommand(cmd)).toBe(true);
      expect(isWorkerCommand({ ...cmd, buildingIds: [bridge.id, bridge.id] })).toBe(false);
      expect(isWorkerCommand({ ...cmd, buildingIds: Array.from({ length: MAX_COUNCIL_DEMOLITIONS + 1 }, (_, i) => i + 1) })).toBe(false);
      applyWorkerCommand(world, { ...cmd, buildingIds: [bridge.id, 99999] });
      expect(world.buildings).toHaveLength(4);
      const replica = structuredClone(world);
      const updated = applyWorkerCommand(world, { ...cmd, buildingIds: [bridge.id, store.id] });
      expect(updated.buildings.map(site => site.id)).toEqual([house.id, farm.id]);
      expect(updated.resources.wood - before.resources.wood).toBe(preview.refund.wood);
      expect(updated.resources.stone - before.resources.stone).toBe(preview.refund.stone);
      expect(updated.storageMax).toEqual(preview.capacity);
      applySimTickDelta(replica, structuredClone(extractCommandDelta(updated)), { cloneMode: 'transfer' });
      expect(replica.buildings.map(site => site.id)).toEqual(updated.buildings.map(site => site.id));
    } finally { setCurrentPathMap(null); resetPathGridCaches(); }
  });

  it('uses the real market/reputation, export and cargo storage rules for a read-only trade scenario', () => {
    const world = initGame({ seed: 905, skipTerrain: true });
    world.buildings = [];
    world.entities = [];
    world.resources = { wood: 30, stone: 20, food: 20, gold: 100, iron: 10 };
    world.storageMax = { wood: 100, stone: 100, food: 100, gold: 200, iron: 100 };
    world.villageReputation = 1;
    world.tradeRoutes = [
      { id: 'buy', targetName: 'Buy wood', resourcesGiven: { wood: 0, stone: 0, food: 0, gold: 80, iron: 0 }, resourcesReceived: { wood: 20, stone: 0, food: 0, gold: 0, iron: 0 }, reputationRequired: 0, active: false },
      { id: 'next', targetName: 'Buy food', resourcesGiven: { wood: 0, stone: 0, food: 0, gold: 80, iron: 0 }, resourcesReceived: { wood: 0, stone: 0, food: 20, gold: 0, iron: 0 }, reputationRequired: 0, active: false },
      { id: 'blocked', targetName: 'Too much cargo', resourcesGiven: { wood: 0, stone: 0, food: 0, gold: 1, iron: 0 }, resourcesReceived: { wood: 100, stone: 0, food: 0, gold: 0, iron: 0 }, reputationRequired: 0, active: false },
      { id: 'reputation', targetName: 'Reputation lock', resourcesGiven: { wood: 0, stone: 0, food: 0, gold: 1, iron: 0 }, resourcesReceived: { wood: 1, stone: 0, food: 0, gold: 0, iron: 0 }, reputationRequired: 100, active: false },
    ];
    const before = structuredClone(world);
    const estimate = previewTradePolicyRoundTrips(world, ['buy', 'next', 'blocked', 'reputation']);
    expect(estimate.rows.map(row => row.result)).toEqual(['Round trip fits current resources and storage', 'Missing export goods', 'Insufficient import storage (cannot complete this round trip)', 'Need 100 reputation']);
    expect(estimate.net.gold).toBe(-80);
    expect(estimate.net.wood).toBe(20);
    expect(world).toEqual(before);
  });
});
