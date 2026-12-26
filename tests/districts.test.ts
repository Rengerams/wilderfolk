import { describe, expect, it } from 'vitest';
import { BuildingType, JobType, MapSize } from '../src/game/gameTypes';
import { districtAt, normalizeDistrictPlan, summarizeDistricts, type DistrictDraft } from '../src/game/districts';
import { initGame } from '../src/game/worldGen';
import { applyWorkerCommand, extractCommandDelta, isWorkerCommand } from '../src/game/simWorker/commands';
import { applySimTickDelta } from '../src/game/simBuffers/simDelta';
import { extractSimPrep, applySimPrep } from '../src/game/simWorker/simPrep';
import { buildSaveData, loadGameFromParsed, parseSaveJson } from '../src/game/saveLoad';
import { createInitialView } from '../src/game/viewState';
import { building, human } from '../src/test/factories';

const WEST: DistrictDraft = { name: 'West', kind: 'residential', left: 0, top: 0, right: 100, bottom: 200 };
const EAST: DistrictDraft = { name: 'East', kind: 'industrial', left: 100, top: 0, right: 200, bottom: 200 };
const command = (district: DistrictDraft, districtId?: number) => ({ proto: 1 as const, op: 'saveDistrict' as const, district, districtId });

describe('district command, map and inspector', () => {
  it('creates, edits and removes districts through the same bounded command on worker/fallback', () => {
    const original = initGame({ seed: 163, size: MapSize.Medium, width: 320, height: 320, skipTerrain: true });
    expect(isWorkerCommand(command(WEST))).toBe(true);
    expect(isWorkerCommand(command({ ...WEST, left: NaN }))).toBe(false);
    const first = applyWorkerCommand(original, command(WEST));
    expect(original.districtPlan).toBeUndefined();
    expect(first.districtPlan?.districts[0]).toEqual({ ...WEST, id: 1 });
    expect(applyWorkerCommand(first, command({ ...EAST, left: 99 }))).toBe(first);
    expect(applyWorkerCommand(first, command({ ...EAST, name: ' west ' }))).toBe(first);
    expect(applyWorkerCommand(first, command({ ...EAST, right: original.width + 1 }))).toBe(first);
    const second = applyWorkerCommand(first, command(EAST), 'owned');
    expect(districtAt(second.districtPlan!.districts, 100, 50)?.name).toBe('East');
    const changed = applyWorkerCommand(second, command({ ...WEST, name: 'Garden quarter' }, 1));
    expect(changed.districtPlan?.districts[0]?.name).toBe('Garden quarter');
    expect(changed.buildings).toBe(original.buildings);
    const deleted = applyWorkerCommand(changed, { proto: 1, op: 'removeDistrict', districtId: 2 });
    const newEast = applyWorkerCommand(deleted, command(EAST));
    expect(newEast.districtPlan?.districts.map(d => d.id)).toEqual([1, 3]);
    expect(newEast.entities).toBe(original.entities);
  });

  it('round-trips saved, acknowledged and rollback state without mutating unrelated state', () => {
    const original = initGame({ seed: 163, size: MapSize.Medium, width: 320, height: 320, skipTerrain: true });
    const world = applyWorkerCommand(original, command({ ...WEST, preferExpansion: true }), 'owned');
    expect(world.districtPlan?.districts[0]?.preferExpansion).toBe(true);
    const display = structuredClone(original);
    applySimTickDelta(display, structuredClone(extractCommandDelta(world)), { cloneMode: 'transfer' });
    expect(display.districtPlan).toEqual(world.districtPlan);
    const snapshot = extractSimPrep(world);
    const removed = applyWorkerCommand(world, { proto: 1, op: 'removeDistrict', districtId: 1 });
    applySimPrep(removed, snapshot);
    expect(removed.districtPlan).toEqual(world.districtPlan);
    const parsed = parseSaveJson(JSON.stringify(buildSaveData(world, createInitialView(world.width, world.height))));
    expect(parsed.valid).toBe(true);
    if (!parsed.valid) return;
    expect(loadGameFromParsed(parsed.parsed)?.world.districtPlan).toEqual(world.districtPlan);
    const old = parseSaveJson(JSON.stringify(buildSaveData(original, createInitialView(original.width, original.height))));
    expect(old.valid).toBe(true);
    if (old.valid) expect(loadGameFromParsed(old.parsed)?.world.districtPlan).toBeUndefined();
    expect(normalizeDistrictPlan({ nextId: 1, districts: [{ id: 1, ...WEST }, { id: 2, ...EAST, left: 50 }] }, 320, 320))
      .toEqual({ nextId: 2, districts: [{ ...WEST, id: 1 }] });
  });

  it('attributes residents and workplaces by their own building centre, including cross-district jobs', () => {
    const initial = initGame({ seed: 163, size: MapSize.Medium, width: 320, height: 320, skipTerrain: true });
    const world = applyWorkerCommand(applyWorkerCommand(initial, command(WEST)), command(EAST));
    world.buildings = [
      building(1, BuildingType.House, { x: 40, y: 40 }),
      building(2, BuildingType.Mine, { x: 150, y: 80, occupants: [1], health: 50 }),
      building(3, BuildingType.Watchtower, { x: 150, y: 150 }),
    ];
    world.entities = [
      human(1, { residenceBuildingId: 1, workerBuildingId: 2, job: JobType.Miner, x: 150, y: 80 }),
      human(2, { residenceBuildingId: 1, age: 7 }),
      human(3, { residenceBuildingId: 1 }),
      human(4, { residenceBuildingId: 1, alive: false }),
      human(5, { residenceBuildingId: 1, faction: 'visitor' }),
    ];
    const [west, east] = summarizeDistricts(world);
    expect(west).toMatchObject({ residents: 3, adults: 2, workingResidents: 1, idleResidents: 1, jobs: 0, outgoingWorkers: 1, completedBuildings: 1 });
    expect(east).toMatchObject({ residents: 0, jobs: 1, incomingWorkers: 1, defenses: 1, damagedBuildings: 1, completedBuildings: 2 });
    expect(world.entities[0].workerBuildingId).toBe(2);
  });
});
