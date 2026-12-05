/**
 * A prisoner is neither homeless nor idle — an arrest clears both placements — and "vs yesterday"
 * compares a day-old sample, not the previous `populationHistory` entry.
 */
import { describe, expect, it } from 'vitest';
import { createBuilding, initGame } from '../src/game/worldGen';
import { collectDashboard, explainSettler } from '../src/game/dashboardData';
import { BuildingType, EntityType, JobType } from '../src/game/gameTypes';
import { createEntity } from '../src/game/entityFactory';
import { TICKS_PER_DAY, TICKS_PER_HOUR } from '../src/game/dayCycleClock';
import { recordPresentWorkTick, recordScheduleWorkTick } from '../src/game/workAttendance';
import { isPlayerHuman } from '../src/game/playerHuman';
import type { Entity, PopulationHistoryEntry, WorldState } from '../src/game/gameTypes';

const FIXTURE_SEED = 20_260_917;

function freshWorld(): WorldState {
  return initGame({ villageName: 'Jail', size: 'medium', seed: FIXTURE_SEED });
}

function firstAdultSettler(state: WorldState): Entity {
  const settler = state.entities.find(
    (e) => e.type === EntityType.Human && e.alive && !e.isJuvenile && isPlayerHuman(e),
  );
  if (!settler) throw new Error('fixture has no adult player settler');
  return settler;
}

/** The state an arrest leaves behind — exactly what the imprisonment path writes. */
function imprison(state: WorldState, settler: Entity): void {
  settler.workerBuildingId = undefined;
  settler.residenceBuildingId = undefined;
  settler.prisonBuildingId = state.buildings[0]?.id ?? 1;
}

/** The count a concern's own title reports ("3 settlers without a home" → 3). */
function concernCount(state: WorldState, id: string): number {
  const concern = collectDashboard(state).concerns.find((c) => c.id === id);
  return concern ? Number(/^(\d+)/.exec(concern.title)?.[1] ?? 0) : 0;
}

const SAMPLE_KEYS = {
  year: 5,
  grass: 0,
  rabbits: 0,
  deer: 0,
  wolves: 0,
  foxes: 0,
  werewolves: 0,
  wildkin: 0,
  buildings: 0,
} as const;

function sample(tick: number, day: number, humans: number): PopulationHistoryEntry {
  return { ...SAMPLE_KEYS, tick, day, humans, food: 100 };
}

describe('a prisoner is neither homeless nor idle', () => {
  it('does not flag the settler row as idle or homeless', () => {
    const state = freshWorld();
    const settler = firstAdultSettler(state);
    imprison(state, settler);

    const data = collectDashboard(state);
    const row = data.settlers.find((s) => s.id === settler.id);
    expect(row).toBeDefined();
    expect(row?.noHome).toBe(false);
    expect(row?.noWork).toBe(false);
    expect(row?.status).toBe('in-prison');
    // The imprisonment is still reported — prisoners must not vanish from the panel.
    expect(data.concerns.some((c) => c.id === 'prison')).toBe(true);
  });

  it('removes the settler from the homeless and idle council counts', () => {
    const state = freshWorld();
    const settler = firstAdultSettler(state);
    // Make them count as both *before* the arrest, so the assertions are about the jail, not housing.
    settler.residenceBuildingId = undefined;
    settler.workerBuildingId = undefined;

    const homelessBefore = concernCount(state, 'homeless');
    const idleBefore = concernCount(state, 'idle');
    expect(homelessBefore).toBeGreaterThan(0);
    expect(idleBefore).toBeGreaterThan(0);

    imprison(state, settler);

    expect(concernCount(state, 'homeless')).toBe(homelessBefore - 1);
    expect(concernCount(state, 'idle')).toBe(idleBefore - 1);
  });

  it('does not tell a prisoner to build a House', () => {
    const state = freshWorld();
    const settler = firstAdultSettler(state);
    imprison(state, settler);

    const lines = explainSettler(state, settler.id);
    expect(lines.some((l) => l.label === 'Prison')).toBe(true);
    expect(lines.some((l) => l.label === 'Suggested home' && /House/.test(l.value))).toBe(false);
  });
});

describe('"vs yesterday" compares a real previous day', () => {
  it('ignores the previous 10-tick sample in favour of yesterday', () => {
    const state = freshWorld();
    state.humanPopulation = 20;
    state.populationHistory = [
      sample(4 * TICKS_PER_DAY + 60, 4, 18), // yesterday's last sample
      sample(5 * TICKS_PER_DAY - 10, 5, 30), // ten ticks ago, same day — the old baseline
      sample(5 * TICKS_PER_DAY, 5, 20), // the newest sample
    ];

    const line = collectDashboard(state).council.find((l) => l.label === 'Settlers');
    // 20 − 18 = +2 against yesterday. The ten-tick baseline is +10 different and would print −10.
    expect(line?.value).toContain('+2 vs yesterday');
  });
});

describe('child school statuses in the dashboard', () => {
  it('never labels children as idle or credits stale work attendance', () => {
    const state = freshWorld();
    const child = createEntity(EntityType.Human, 100, 100, 99991, 100, true, { name: 'Pupil', ageYears: 10 });
    Object.assign(child, { alive: true, age: 10, isJuvenile: true, scheduleWorkedTicksToday: 27 });
    state.entities.unshift(child);
    const row = collectDashboard(state).settlers.find((entry) => entry.id === child.id);
    expect(row?.status).toBe('no school place');
    expect(row?.hoursToday).toBe(0);
    expect(row?.role).toBe('Child');
  });

  it('distinguishes children too young for school', () => {
    const state = freshWorld();
    const child = createEntity(EntityType.Human, 100, 100, 99992, 100, true, { name: 'Toddler', ageYears: 2 });
    Object.assign(child, { alive: true, age: 2, isJuvenile: true });
    state.entities.unshift(child);
    expect(collectDashboard(state).settlers.find((entry) => entry.id === child.id)?.status).toBe('too young for school');
  });
});

describe('current work status is independent of historical attendance', () => {
  it('does not report a past shift as present work', () => {
    const state = freshWorld();
    const settler = firstAdultSettler(state);
    settler.workerBuildingId = undefined;
    for (const building of state.buildings) building.occupants = building.occupants.filter(id => id !== settler.id);
    const farm = createBuilding(BuildingType.Farm, 100, 100, 90001);
    farm.completed = true;
    state.buildings.push(farm);
    recordScheduleWorkTick(settler, TICKS_PER_HOUR, farm.id, JobType.Farmer);
    recordPresentWorkTick(settler, TICKS_PER_HOUR, farm.id);
    const row = collectDashboard(state).settlers.find(s => s.id === settler.id)!;
    expect(row.hoursToday).toBeGreaterThan(0);
    expect(row.status).toBe(row.workReason.code);
    expect(row.status).not.toBe('working');
    expect(explainSettler(state, settler.id).find(line => line.label === 'Stamina')?.value).toBe(`${row.staminaPct}%`);
  });
});

describe('dashboard witnessed attendance', () => {
  it('shows only credited work in both the settler table and its explanation', () => {
    const state = freshWorld();
    const settler = firstAdultSettler(state);
    const farm = createBuilding(BuildingType.Farm, 100, 100, 90002);
    farm.completed = true;
    state.buildings.push(farm);
    settler.scheduleLastWorkedHours = 9;
    recordScheduleWorkTick(settler, 3 * TICKS_PER_HOUR, farm.id, JobType.Farmer);

    expect(collectDashboard(state).settlers.find(row => row.id === settler.id)?.hoursToday).toBe(0);
    expect(explainSettler(state, settler.id).find(line => line.label === 'Work today')?.value).toBe('no work logged yet');

    recordPresentWorkTick(settler, TICKS_PER_HOUR, farm.id);
    expect(collectDashboard(state).settlers.find(row => row.id === settler.id)?.hoursToday).toBe(1);
    expect(explainSettler(state, settler.id).find(line => line.label === 'Work today')?.value).toBe('1h logged');
  });
});
