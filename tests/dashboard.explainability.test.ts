import { describe, expect, it, vi } from 'vitest';
import { initGame } from '../src/game/worldGen';
import { BuildingType, JobType, TerrainType, type RaidEvent } from '../src/game/gameTypes';
import { finishedBuilding, human } from '../src/test/factories';
import { collectDashboard, explainDashboardBuilding, explainSettler, filterDashboardBuildings, filterDashboardSettlers, previewVacancyCandidates, previewCommuteWithoutBuilding } from '../src/game/dashboardData';
import { filterPriorityAlerts, getPriorityAlerts } from '../src/game/priorityAlerts';
import { loadPriorityAlertVisibility, savePriorityAlertVisibility } from '../src/game/preferences';
import { previewRepairBuildings, REPAIR_COST } from '../src/game/buildingMaintenanceActions';
import { testWorldMap } from '../src/test/worldMapFixtures';
import { getCurrentPathGrid, resetPathGridCaches, setCurrentPathMap } from '../src/game/pathfinding';
import { applyWorkerCommand, WORKER_CMD_PROTO } from '../src/game/simWorker/commands';

import { DASHBOARD_DECISION_PRESENTATION } from '../src/game/simulation/decisionRegistry';

const seed = 261226;

describe('council decision and history projection', () => {
  it('registers the council presentation as read-only', () => {
    expect(DASHBOARD_DECISION_PRESENTATION.writes).toEqual([]);
  });

  it('filters actual idle and homeless records and distinguishes past attendance from current activity', () => {
    const state = initGame({ seed, skipTerrain: true });
    const farm = finishedBuilding(901, BuildingType.Farm);
    state.buildings = [farm];
    state.entities = [human(91, {
      name: 'Old job', scheduleLastWorkedHours: 7.5, scheduleLastWorkedJob: JobType.Farmer,
      scheduleLastWorkedSiteId: farm.id,
    }), human(92, { name: 'Pupil', age: 8, isJuvenile: true })];
    state.humanPopulation = state.entities.length;
    const before = structuredClone(state);
    const dashboard = collectDashboard(state);
    expect(filterDashboardSettlers(dashboard.settlers, '#91', 'unemployed').map(row => row.id)).toEqual([91]);
    expect(filterDashboardSettlers(dashboard.settlers, 'pupil', 'no-school').map(row => row.id)).toEqual([92]);
    expect(filterDashboardSettlers(dashboard.settlers, '#92', 'unemployed')).toHaveLength(0);
    const lines = explainSettler(state, 91);
    expect(lines.find(line => line.label === 'Latest settled work record')?.value).toContain('7.5h · Farmer · Farm #901');
    expect(lines.find(line => line.label === 'Historical reason')?.value).toContain('Not recorded');
    expect(lines.find(line => line.label === 'Work today')?.value).toBe('no work logged yet');
    expect(explainDashboardBuilding(state, farm.id).some(line => line.label === 'Idle eligible adults')).toBe(true);
    expect(state).toEqual(before);
  });

  it('does not present a vacant construction site as an available workplace', () => {
    const state = initGame({ seed, skipTerrain: true });
    const school = finishedBuilding(902, BuildingType.School, { completed: false, constructionProgress: 50 });
    state.buildings = [school];
    expect(explainDashboardBuilding(state, 902).find(line => line.label === 'Status')?.value).toBe('50% built');
    expect(filterDashboardBuildings(collectDashboard(state).buildings, 'school', 'construction').map(row => row.id)).toEqual([902]);
    expect(filterDashboardBuildings(collectDashboard(state).buildings, '#902', 'damaged')).toEqual([]);
  });
});

describe('actual infrastructure and vacancy route previews', () => {
  it('compares a river crossing with and without its bridge without changing the live grid or town', () => {
    const state = initGame({ seed, skipTerrain: true });
    state.worldMap = testWorldMap({ tilesX: 40, tilesY: 40, tileType: x => x === 20 ? TerrainType.River : undefined });
    const home = finishedBuilding(901, BuildingType.House, { x: 165, y: 205 });
    const farm = finishedBuilding(902, BuildingType.Farm, { x: 245, y: 205 });
    const bridge = finishedBuilding(903, BuildingType.Bridge, { x: 205, y: 205, width: 40, height: 20 });
    const worker = human(91, { name: 'Worker', residenceBuildingId: home.id, workerBuildingId: farm.id, job: JobType.Farmer });
    const idle = human(92, { name: 'Idle', residenceBuildingId: home.id });
    state.buildings = [home, farm, bridge];
    state.entities = [worker, idle];
    state.humanPopulation = 2;
    resetPathGridCaches();
    setCurrentPathMap(state.worldMap, state.buildings);
    const liveGrid = getCurrentPathGrid();
    try {
      const before = structuredClone(state);
      const result = previewCommuteWithoutBuilding(state, worker.id, bridge.id);
      expect(result.find(row => row.label === 'Current route')?.value).toContain('travel');
      expect(result.find(row => row.label === 'After removal')?.value).toBe('No walkable route');
      const candidates = previewVacancyCandidates(state, farm.id, 0);
      expect(candidates?.rows.map(row => row.id)).toEqual([idle.id]);
      expect(candidates?.rows[0].route).toContain('travel');
      expect(state).toEqual(before);
      expect(getCurrentPathGrid()).toBe(liveGrid);
    } finally { setCurrentPathMap(null); resetPathGridCaches(); }
  });

  it('does not convert an unpriced route into a confirmed staffing rejection', () => {
    const state = initGame({ seed, skipTerrain: true });
    const farm = finishedBuilding(905, BuildingType.Farm, { x: 40, y: 40 });
    state.buildings = [farm];
    state.entities = [human(93, { x: 10, y: 10 })];
    state.worldMap = null;
    expect(previewVacancyCandidates(state, farm.id, 0)?.rows[0].route).toBe('Route not priced / pending');
  });
});

describe('actionable alerts', () => {
  it('never truncates the fifth critical alert and cannot filter critical actions', () => {
    const state = initGame({ seed, skipTerrain: true });
    state.pendingRaidEvents = Array.from({ length: 5 }, (_, i): RaidEvent => ({
      id: String(i), rivalId: String(i), rivalName: 'Rival', title: 'Raid', description: 'Raid', emoji: '⚠',
      choices: [], createdAtTick: state.tick, expiresAtTick: state.tick + 100, marchDistanceTiles: 1,
      attackerStrength: 20, lootFood: 10, lootGold: 0, lootWood: 0, lootStone: 0,
    }));
    state.buildings = [];
    const alerts = getPriorityAlerts(state);
    const critical = filterPriorityAlerts(alerts, 'critical');
    expect(critical.map(alert => alert.id)).toEqual(expect.arrayContaining(['raid-0', 'raid-1', 'raid-2', 'raid-3', 'raid-4', 'need-shelter']));
    expect(critical.every(alert => alert.severity === 'critical')).toBe(true);
    expect(filterPriorityAlerts(alerts, 'warnings')).toEqual(alerts.filter(alert => alert.severity !== 'info'));
  });

  it('round-trips the browser visibility preference, defaults safely, and never requires a save', () => {
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    });
    try {
      expect(loadPriorityAlertVisibility()).toBe('all');
      savePriorityAlertVisibility('critical');
      expect(loadPriorityAlertVisibility()).toBe('critical');
      for (const key of storage.keys()) storage.set(key, 'invalid');
      expect(loadPriorityAlertVisibility()).toBe('all');
    } finally { vi.unstubAllGlobals(); }
  });
});

describe('repair selection impact preview and command parity', () => {
  it('respects explicit priority when resources only cover one damaged building and skips stale IDs', () => {
    const state = initGame({ seed, skipTerrain: true });
    state.buildings = [finishedBuilding(11, BuildingType.Farm, { health: 25 }), finishedBuilding(12, BuildingType.House, { health: 50 })];
    Object.assign(state.resources, REPAIR_COST);
    const ids = [12, 999, 11];
    const before = structuredClone(state);
    const plan = previewRepairBuildings(state, ids);
    expect(plan.repairableIds).toEqual([12]);
    expect(plan.blocked.map(row => row.buildingId)).toEqual([999, 11]);
    expect(plan.cost).toEqual(REPAIR_COST);
    expect(plan.remaining).toEqual({ wood: 0, stone: 0 });
    expect(state).toEqual(before);
    const repaired = applyWorkerCommand(state, { proto: WORKER_CMD_PROTO, op: 'repairBuildings', buildingIds: ids });
    expect(repaired.buildings.map(b => b.health)).toEqual([25, 100]);
    expect(repaired.resources).toMatchObject(plan.remaining);
    expect(state).toEqual(before);
    const owned = structuredClone(state);
    expect(applyWorkerCommand(owned, { proto: WORKER_CMD_PROTO, op: 'repairBuildings', buildingIds: ids }, 'owned')).toBe(owned);
    expect(owned.buildings).toEqual(repaired.buildings);
    expect(owned.resources).toEqual(repaired.resources);
  });
});
