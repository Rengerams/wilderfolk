/**
 * `totalResourcesGathered` follows `addResource`'s accepted gain (all five keys), and
 * `mostProductiveYear` is settled at the year boundary.
 */
import { describe, expect, it } from 'vitest';
import { initGame } from '../src/game/worldGen';
import { addResource } from '../src/game/resourceUtils';
import { getLifetimeHumanBirths, reconcileHistoricalEventStatistics, recordBuildingCompletion, recordHumanBirth, recordYearlyStats, updateLifetimeStats } from '../src/game/stats';
import { EntityType } from '../src/game/gameTypes';
import { isPlayerHuman } from '../src/game/playerHuman';
import { recordGenealogyBirth } from '../src/game/genealogyRegistry';
import { logEvent } from '../src/game/eventLog';

const FIXTURE_SEED = 20_260_929;

describe('lifetime gathering is recorded where storage accepts it', () => {
  it('adds each accepted gain to the matching resource', () => {
    const state = initGame({ skipTerrain: true, seed: FIXTURE_SEED });
    expect(state.lifetimeStats.totalResourcesGathered).toEqual({ wood: 0, stone: 0, food: 0, gold: 0, iron: 0 });

    addResource(state, 'wood', 120);
    addResource(state, 'food', 45);
    addResource(state, 'stone', 7);

    expect(state.lifetimeStats.totalResourcesGathered).toEqual({
      wood: 120,
      stone: 7,
      food: 45,
      gold: 0,
      iron: 0,
    });
  });

  it('records the amount storage accepted, not the amount offered', () => {
    const state = initGame({ skipTerrain: true, seed: FIXTURE_SEED });
    // Half of the offered wood fits, so the record must move by exactly the accepted half.
    state.resources.wood = state.storageMax.wood - 50;

    expect(addResource(state, 'wood', 200)).toBe(50);
    expect(state.lifetimeStats.totalResourcesGathered.wood).toBe(50);
  });

  it('leaves the record alone when nothing is accepted, and records accepted iron', () => {
    const state = initGame({ skipTerrain: true, seed: FIXTURE_SEED });
    state.resources.gold = state.storageMax.gold;

    expect(addResource(state, 'gold', 500)).toBe(0);
    addResource(state, 'wood', 0);
    addResource(state, 'wood', -30);
    state.resources.iron = 0;
    const acceptedIron = addResource(state, 'iron', 25);
    expect(acceptedIron).toBeGreaterThan(0);

    expect(state.lifetimeStats.totalResourcesGathered).toEqual({ wood: 0, stone: 0, food: 0, gold: 0, iron: acceptedIron });
  });
});

describe('the most productive year is settled at the year boundary', () => {
  it('takes the year with the most completions, not the latest one', () => {
    const state = initGame({ skipTerrain: true, seed: FIXTURE_SEED });
    state.yearlyStats = [
      { ...recordYearlyStats(state, 0), year: 0, buildings: { completed: 12, constructed: 12, total: 12, upgraded: 0, upgradedTotal: 0 } },
      { ...recordYearlyStats(state, 1), year: 1, buildings: { completed: 52, constructed: 40, total: 52, upgraded: 0, upgradedTotal: 0 } },
      { ...recordYearlyStats(state, 2), year: 2, buildings: { completed: 55, constructed: 3, total: 55, upgraded: 0, upgradedTotal: 0 } },
    ];

    const lifetime = updateLifetimeStats(state, state.lifetimeStats);

    expect(lifetime.mostProductiveYear).toEqual({ year: 1, buildings: 40 });
  });

  it('keeps the empty record when no year completed a building', () => {
    const state = initGame({ skipTerrain: true, seed: FIXTURE_SEED });
    state.yearlyStats = [
      { ...recordYearlyStats(state, 0), year: 0, buildings: { completed: 0, constructed: 0, total: 0, upgraded: 0, upgradedTotal: 0 } },
    ];

    const lifetime = updateLifetimeStats(state, state.lifetimeStats);

    expect(lifetime.mostProductiveYear).toEqual({ year: 0, buildings: 0 });
  });
});

describe('lifetime births and deaths stay monotonic past the 50-year window', () => {
  it('carries the newest year forward instead of re-deriving a shrinking window', () => {
    const state = initGame({ skipTerrain: true, seed: FIXTURE_SEED });
    const yearStat = (year: number) => ({
      ...recordYearlyStats(state, year),
      year,
      births: { humans: 2, animals: 0 },
      deaths: { humans: 1, animals: 0 },
    });
    state.yearlyStats = Array.from({ length: 50 }, (_, year) => yearStat(year));

    const before = updateLifetimeStats(state, state.lifetimeStats);
    expect(before.totalHumansBorn).toBe(100);
    expect(before.totalHumansDied).toBe(50);

    // The year rollover pushes the closing year, then `gameTick` drops the oldest of the 50.
    state.yearlyStats.push(yearStat(50));
    if (state.yearlyStats.length > 50) state.yearlyStats.shift();
    const after = updateLifetimeStats(state, before);

    expect(after.totalHumansBorn).toBe(102);
    expect(after.totalHumansDied).toBe(51);
  });
});

describe('the longest life belongs to a player settler', () => {
  it('never credits a rival human with more years', () => {
    const state = initGame({ skipTerrain: true, seed: FIXTURE_SEED });
    for (const entity of state.entities) {
      if (entity.type === EntityType.Human && isPlayerHuman(entity)) entity.age = 30;
    }
    const player = state.entities.find((entity) => entity.type === EntityType.Human && isPlayerHuman(entity))!;
    player.age = 40;
    player.name = 'Mara';
    player.surname = 'Vale';
    state.entities.push({
      ...player,
      id: state.nextEntityId++,
      age: 99,
      name: 'Rival',
      surname: 'Camp',
      faction: 'rival',
      alive: true,
    });

    const lifetime = updateLifetimeStats(state, state.lifetimeStats);

    expect(lifetime.longestLivingHuman.age).toBe(40);
    expect(lifetime.longestLivingHuman.name).not.toContain('Rival');
  });
});

describe('historical event counts are not standing population or building stock', () => {
  it('retains a live birth even after the child is removed and clears the open-year counters at rollover', () => {
    const state = initGame({ skipTerrain: true, seed: FIXTURE_SEED });
    const child = state.entities.find(isPlayerHuman)!;
    recordHumanBirth(state, child);
    state.entities = state.entities.filter(e => e.id !== child.id);
    recordBuildingCompletion(state);
    recordBuildingCompletion(state);
    state.buildings = [];
    state.totalBuildingsCompleted = 0;
    expect(getLifetimeHumanBirths(state.lifetimeStats)).toBe(1);
    const yearly = recordYearlyStats(state);
    expect(yearly.births.humans).toBe(1);
    expect(yearly.buildings.completed).toBe(0);
    expect(yearly.buildings.constructed).toBe(2);
    state.yearlyStats.push(yearly);
    const lifetime = updateLifetimeStats(state, state.lifetimeStats);
    expect(lifetime.totalHumansBorn).toBe(1);
    expect(getLifetimeHumanBirths(lifetime)).toBe(1);
    expect(lifetime.mostProductiveYear).toEqual({ year: state.year, buildings: 2 });
    expect(lifetime.humanBirthsThisYear).toBe(0);
    expect(lifetime.buildingsConstructedThisYear).toBe(0);
  });
});


describe('legacy event evidence', () => {
  it('recovers a deceased human from genealogy without counting Wildkin, conceptions or a duplicate source', () => {
    const state = initGame({ skipTerrain: true, seed: FIXTURE_SEED });
    state.year = 3;
    delete state.lifetimeStats.humanBirthsThisYear;
    const mother = state.entities.find(isPlayerHuman)!;
    const child = { ...mother, id: state.nextEntityId++, motherId: mother.id, birthYear: 3, age: 0 };
    recordGenealogyBirth(state, child);
    logEvent(state, 'birth', 'A child was born');
    logEvent(state, 'birth', 'A second child was born a bastard');
    logEvent(state, 'birth', 'Wildkin #99 was born to two Wildkin — out in the wilds');
    logEvent(state, 'birth', 'A settler gave birth to Wildkin #100 — half human');
    logEvent(state, 'birth', 'Two settlers are expecting a child');
    const other = { ...child, id: state.nextEntityId++ };
    recordGenealogyBirth(state, other);
    state.entities.push(other);
    const wildkin = { ...child, id: state.nextEntityId++, type: EntityType.Wildkin };
    recordGenealogyBirth(state, wildkin);
    reconcileHistoricalEventStatistics(state);
    expect(state.lifetimeStats.humanBirthsThisYear).toBe(2);
    // Reconciliation is one-shot and must not overwrite live increments.
    recordHumanBirth(state, { ...child, id: state.nextEntityId++ });
    reconcileHistoricalEventStatistics(state);
    expect(state.lifetimeStats.humanBirthsThisYear).toBe(3);
  });

  it('recovers completed construction outside the yearly window without accepting future or invalid counts', () => {
    const state = initGame({ skipTerrain: true, seed: FIXTURE_SEED });
    delete state.lifetimeStats.buildingsConstructedThisYear;
    state.lifetimeStats.mostProductiveYear = { year: 1, buildings: 500 };
    state.year = 1;
    logEvent(state, 'building', 'House completed ×7');
    state.year = 3;
    logEvent(state, 'building', 'Farm completed ×2');
    logEvent(state, 'building', 'Farm completed ×99999999999999999999');
    state.year = 4;
    logEvent(state, 'building', 'Farm completed ×100');
    state.year = 3;
    reconcileHistoricalEventStatistics(state);
    expect(state.lifetimeStats.buildingsConstructedThisYear).toBe(2);
    expect(state.lifetimeStats.mostProductiveYear).toEqual({ year: 1, buildings: 7 });
  });
});
