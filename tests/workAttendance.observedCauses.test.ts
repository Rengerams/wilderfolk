import { describe, expect, it } from 'vitest';
import { scenarioSettler, scenarioWorld, scenarioContext } from './helpers/humanScenario';
import { finishedBuilding } from '../src/test/factories';
import { BuildingType, JobType } from '../src/game/gameTypes';
import { tickHumans } from '../src/game/humanTick';
import { TICKS_PER_DAY, TICKS_PER_HOUR, WORKDAY_CLOSE_TICK } from '../src/game/dayCycleClock';
import { settleDailyVillageWorkAttendance } from '../src/game/dailyWorkAttendance';
import { collectCouncilHistory, collectDashboard, explainSettler, filterDashboardSettlers } from '../src/game/dashboardData';
import { extractSimPrep, applySimPrep } from '../src/game/simWorker/simPrep';
import { extractSimTickDelta, applySimTickDelta } from '../src/game/simBuffers/simDelta';
import { buildSaveData, parseSaveJson, loadGameFromParsed } from '../src/game/saveLoad';
import { createInitialView } from '../src/game/viewState';
import { normalizeDutyObservationDay } from '../src/game/workAttendanceHistory';

describe('witnessed duty reason history', () => {
  it('records an actually missing exhausted worker and a present worker, archives on close and survives save and transport', () => {
    const state = scenarioWorld();
    const farm = finishedBuilding(10, BuildingType.Farm, { x: 100, y: 120, occupants: [1, 2] });
    const ill = scenarioSettler(1, { x: 500, y: 500, workerBuildingId: farm.id, job: JobType.Farmer,
      needs: { nutrition: 80, rest: 0, stamina: 0, severeHungerTicks: 0 } });
    const present = scenarioSettler(2, { x: 100, y: 120, workerBuildingId: farm.id, job: JobType.Farmer, indoorBuildingId: farm.id });
    state.buildings = [farm];
    state.entities = [ill, present];
    state.humanPopulation = 2;
    state.tick = TICKS_PER_DAY + 12 * TICKS_PER_HOUR;
    const replica = structuredClone(state);
    tickHumans(state, scenarioContext(state, state.entities));
    expect(ill.dutyObservationToday).toEqual({ day: 1, scheduledTicks: 1, witnessedTicks: 0, missed: { exhausted: 1 } });
    expect(present.dutyObservationToday).toEqual({ day: 1, scheduledTicks: 1, witnessedTicks: 1, missed: {} });
    expect(ill.schedulePresentTicksToday ?? 0).toBe(0);
    expect(present.schedulePresentTicksToday).toBe(1);
    const prep = extractSimPrep(state);
    ill.dutyObservationToday!.missed.exhausted = 50;
    applySimPrep(state, prep);
    const restored = state.entities[0];
    expect(restored.dutyObservationToday?.missed.exhausted).toBe(1);
    // Recovering before the day closes must not replace the earlier witnessed medical reason.
    restored.needs!.stamina = 100;
    restored.needs!.rest = 100;
    state.tick = TICKS_PER_DAY + WORKDAY_CLOSE_TICK;
    settleDailyVillageWorkAttendance(state, state.entities, new Map([[farm.id, farm]]));
    expect(restored.dutyObservationToday).toBeUndefined();
    expect(restored.dutyObservationHistory?.[0].missed.exhausted).toBe(1);
    expect(explainSettler(state, restored.id).find(row => row.label === 'Recorded duty day 1')?.value).toContain('Medical exhaustion');
    const dashboard = collectDashboard(state);
    expect(filterDashboardSettlers(dashboard.settlers, '', 'recorded-miss').map(row => row.id)).toEqual([ill.id]);
    expect(collectCouncilHistory(state, dashboard).find(row => row.day === 1)?.duty).toContain('Medical exhaustion');
    applySimTickDelta(replica, structuredClone(extractSimTickDelta(state, state.entities)), { cloneMode: 'transfer' });
    expect(replica.entities.find(person => person.id === ill.id)?.dutyObservationHistory).toEqual(restored.dutyObservationHistory);
    const save = parseSaveJson(JSON.stringify(buildSaveData(state, createInitialView(state.width, state.height))));
    expect(save.valid).toBe(true);
    if (!save.valid) throw Error('Canonical save did not parse');
    expect(loadGameFromParsed(save.parsed)?.world.entities.find(person => person.id === ill.id)?.dutyObservationHistory).toEqual(restored.dutyObservationHistory);
  });

  it('records an actual on-duty meal away from a post on the same tick', () => {
    const state = scenarioWorld();
    const farm = finishedBuilding(10, BuildingType.Farm, { x: 100, y: 120, occupants: [1] });
    const hungry = scenarioSettler(1, { x: 500, y: 500, workerBuildingId: farm.id, job: JobType.Farmer,
      needs: { nutrition: 30, rest: 100, stamina: 100, severeHungerTicks: 0 } });
    state.buildings = [farm];
    state.entities = [hungry];
    state.humanPopulation = 1;
    state.resources.food = 100;
    state.tick = TICKS_PER_DAY + 12 * TICKS_PER_HOUR;
    tickHumans(state, scenarioContext(state, state.entities));
    expect(hungry.needs?.lastMealTick).toBe(state.tick);
    expect(hungry.dutyObservationToday).toEqual({ day: 1, scheduledTicks: 1, witnessedTicks: 0, missed: { eating: 1 } });
  });

  it('does not turn legacy aggregate work into a cause, and rejects malformed observations', () => {
    const state = scenarioWorld();
    const worker = scenarioSettler(91, { scheduleLastWorkedHours: 0 });
    state.entities = [worker];
    expect(explainSettler(state, worker.id).find(row => row.label === 'Historical reason')?.value).toContain('Not recorded');
    expect(normalizeDutyObservationDay({ day: 1, scheduledTicks: 2, witnessedTicks: 1, missed: { exhausted: 2 } })).toBeUndefined();
    expect(normalizeDutyObservationDay({ day: 1, scheduledTicks: 1, witnessedTicks: 0, missed: { imaginary: 1 } })).toBeUndefined();
  });
});
