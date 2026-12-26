import { describe, expect, it } from 'vitest';
import { initGame } from '../src/game/worldGen';
import { BuildingType, JobType, TerrainType } from '../src/game/gameTypes';
import { human, finishedBuilding } from '../src/test/factories';
import { testWorldMap } from '../src/test/worldMapFixtures';
import { resetPathGridCaches, setCurrentPathMap } from '../src/game/pathfinding';
import { beginCommuteRoutePass } from '../src/game/commuteReach';
import { assignWorkerInPlace } from '../src/game/workforce';
import { normalizeHiringDecisionReceipt } from '../src/game/workforceDecisionHistory';
import { explainSettler, explainDashboardBuilding } from '../src/game/dashboardData';
import { buildSaveData, loadGameFromParsed, parseSaveJson } from '../src/game/saveLoad';
import { createInitialView } from '../src/game/viewState';
import { applySimTickDelta, extractSimTickDelta, stripUnchangedProfile } from '../src/game/simBuffers/simDelta';
import { extractSimPrep, applySimPrep } from '../src/game/simWorker/simPrep';
import { revisionOf, PROFILE_REVISION } from '../src/game/entityRevision';

describe('recorded automatic idle hiring decision', () => {
  it('records the real admitted and rejected alternatives and preserves the witness through save and worker boundaries', () => {
    const world = initGame({ seed: 903, width: 400, height: 400, skipTerrain: true });
    world.worldMap = testWorldMap({ tilesX: 40, tilesY: 40, tileType: x => x === 20 ? TerrainType.River : undefined });
    const farm = finishedBuilding(10, BuildingType.Farm, { x: 100, y: 120 });
    const lowFit = human(1, { x: 80, y: 130, skills: { [JobType.Farmer]: 1 } });
    const highFit = human(2, { x: 80, y: 130, skills: { [JobType.Farmer]: 80 } });
    const blocked = human(3, { x: 215, y: 130 });
    const far = human(4, { x: 3000, y: 3000 });
    world.entities = [blocked, lowFit, highFit, far];
    world.buildings = [farm];
    world.humanPopulation = world.entities.length;
    world.tick = 144;
    resetPathGridCaches();
    setCurrentPathMap(world.worldMap, world.buildings);
    try {
      beginCommuteRoutePass();
      const replica = structuredClone(world);
      expect(assignWorkerInPlace(farm, world.entities, world.buildings, undefined, undefined, undefined, world.tick)).toBe(true);
      expect(highFit.workerBuildingId).toBe(farm.id);
      const receipt = highFit.hiringDecisionReceipt!;
      expect(receipt.selected.id).toBe(highFit.id);
      expect(receipt.selected.route).toBe('reachable');
      expect(receipt.eligible).toBe(4);
      expect(receipt.beyondLowerBound).toBeGreaterThan(0);
      expect(receipt.alternatives.find(row => row.id === blocked.id)?.route).toBe('unreachable');
      expect(receipt.alternatives.find(row => row.id === lowFit.id)?.fit).toBeLessThan(receipt.selected.fit!);
      expect(normalizeHiringDecisionReceipt(receipt)).toEqual(receipt);
      expect(explainSettler(world, highFit.id).find(row => row.label === 'Actual selected candidate')?.value).toContain('#2: reachable');
      expect(explainDashboardBuilding(world, farm.id).find(row => row.label === 'Recorded hiring receipts')?.value).toContain('1/1');
      expect(revisionOf(highFit, PROFILE_REVISION)).toBeGreaterThan(0);
      const delta = extractSimTickDelta(world, world.entities);
      const sent = new Map<number, { revision: number; tick: number }>();
      stripUnchangedProfile(delta, new Map([[highFit.id, revisionOf(highFit, PROFILE_REVISION)]]), sent, world.tick);
      applySimTickDelta(replica, structuredClone(delta), { cloneMode: 'transfer' });
      expect(replica.entities.find(person => person.id === highFit.id)?.hiringDecisionReceipt).toEqual(receipt);
      const prep = extractSimPrep(world);
      highFit.hiringDecisionReceipt = undefined;
      applySimPrep(world, prep);
      expect(world.entities.find(person => person.id === highFit.id)?.hiringDecisionReceipt).toEqual(receipt);
      // A later position need not match the hiring-time applicant origin.
      const farLater = world.entities.find(person => person.id === far.id)!;
      farLater.x = 350; farLater.y = 350;
      const save = parseSaveJson(JSON.stringify(buildSaveData(world, createInitialView(world.width, world.height))));
      expect(save.valid).toBe(true);
      if (!save.valid) throw Error('Canonical save did not parse');
      expect(loadGameFromParsed(save.parsed)?.world.entities.find(person => person.id === highFit.id)?.hiringDecisionReceipt).toEqual(receipt);
      expect(normalizeHiringDecisionReceipt({ ...receipt, alternatives: new Array(10).fill(receipt.selected) })).toBeUndefined();
    } finally { setCurrentPathMap(null); resetPathGridCaches(); }
  });
});
