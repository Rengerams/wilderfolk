import { describe, expect, it } from 'vitest';
import { BuildingType, EntityType, MapSize } from '../src/game/gameTypes';
import { initGame } from '../src/game/gameEngine';
import { collectHousingDiagnostics, isHousingDiagnosticsHealthy } from '../src/game/housingDiagnostics';
import { human } from '../src/test/factories';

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

  it('counts cursed residents while detecting missing, dead and mismatched occupants', () => {
    const state = initGame({ villageName: 'HousingCensus', size: MapSize.Medium });
    const resident = human(10, { residenceBuildingId: 1 });
    const cursed = human(11, { type: EntityType.Werewolf, moonHowlerCursed: true, residenceBuildingId: 1 });
    const dead = human(12, { alive: false, residenceBuildingId: 1 });
    const elsewhere = human(13, { residenceBuildingId: 2 });
    state.entities = [resident, cursed, dead, elsewhere];
    state.buildings = [house(1, [10, 11, 12, 13, 9999]), house(2, [13])];

    const snapshot = collectHousingDiagnostics(state);

    expect(snapshot.occupiedBeds).toBe(3);
    expect(snapshot.occupantListMismatches).toBe(3);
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
