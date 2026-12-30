import { describe, expect, it } from 'vitest';
import { BuildingType, EntityType, MapSize } from '../src/game/gameTypes';
import { initGame } from '../src/game/gameEngine';
import { collectHousingDiagnostics, isHousingDiagnosticsHealthy } from '../src/game/housingDiagnostics';
import { building, human } from '../src/test/factories';

function house(id: number, occupants: number[] = []) {
  return {
    id,
    type: BuildingType.House,
    x: 100,
    y: 100,
    width: 80,
    height: 60,
    completed: true,
    constructionProgress: 100,
    occupants,
    level: 1,
  } as never;
}

describe('housing diagnostics', () => {
  it('excludes vacant reserved leader beds when reporting housing pressure', () => {
    const state = initGame({ villageName: 'HousingPressure', size: MapSize.Medium });
    const home = building(1, BuildingType.House);
    const manor = building(2, BuildingType.LeaderHouse);
    const residents = Array.from({ length: 6 }, (_, index) => human(index + 10, { residenceBuildingId: home.id }));
    home.occupants = residents.map((resident) => resident.id);
    state.entities = residents;
    state.buildings = [home, manor];

    const snapshot = collectHousingDiagnostics(state);

    expect(snapshot.openBeds).toBe(0);
    expect(snapshot.housingPressure).toBe('critical');
  });

  it('reports beds, open capacity and healthy references from authoritative state', () => {
    const state = initGame({ villageName: 'HousingVale', size: MapSize.Medium });
    state.buildings = [house(1)];
    const snapshot = collectHousingDiagnostics(state);
    expect(snapshot.residences).toBe(1);
    expect(snapshot.totalBeds).toBeGreaterThan(0);
    expect(snapshot.openBeds).toBe(snapshot.totalBeds);
    expect(snapshot.overCapacityResidences).toBe(0);
    expect(isHousingDiagnosticsHealthy(snapshot)).toBe(true);
  });

  it('flags an occupant list that points at a missing or mismatched human', () => {
    const state = initGame({ villageName: 'HousingVale2', size: MapSize.Medium });
    state.buildings = [house(1, [9999])];
    const snapshot = collectHousingDiagnostics(state);
    expect(snapshot.occupantListMismatches).toBe(1);
    expect(isHousingDiagnosticsHealthy(snapshot)).toBe(false);
  });

  it('separates homeless player humans from residence-reference errors', () => {
    const state = initGame({ villageName: 'HousingVale3', size: MapSize.Medium });
    const human = state.entities.find((entity) => entity.type === EntityType.Human && entity.alive && !entity.isJuvenile);
    expect(human).toBeTruthy();
    human!.residenceBuildingId = undefined;
    state.buildings = [house(1)];
    const snapshot = collectHousingDiagnostics(state);
    // The owner is `housingModel.isHomelessSettler`, which excludes prisoners — the count this
    // field replaced (`unassignedPlayerHumans`) reported jailed settlers as unhoused.
    expect(snapshot.homelessPlayerHumans).toBeGreaterThan(0);
    expect(snapshot.orphanedResidenceReferences).toBe(0);
  });
});
