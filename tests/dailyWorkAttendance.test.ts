/**
 * The one daily attendance settlement: only witnessed current-day work earns a career day, and the
 * counters are cleared after every completed-day reader has consumed them.
 */
import { describe, expect, it } from 'vitest';
import type { Entity, WorldState } from '../src/game/gameTypes';
import { BuildingType, JobType } from '../src/game/gameTypes';
import { building, human } from '../src/test/factories';
import { TICKS_PER_DAY, TICKS_PER_HOUR } from '../src/game/dayCycleClock';
import { settleDailyVillageWorkAttendance } from '../src/game/dailyWorkAttendance';
import { recordPresentWorkTick, recordScheduleWorkTick } from '../src/game/workAttendance';
import { transformToWerewolfForm } from '../src/game/moonHowler';

/** The final tick of day 1: the calendar-day close that settles the completed day itself. */
const DAY_CLOSE_OF_DAY_1 = TICKS_PER_DAY * 2 - 1;

function stateAt(tick: number): WorldState {
  return { tick, entities: [], buildings: [], eventLog: [] } as unknown as WorldState;
}

const farm = building(10, BuildingType.Farm, { occupants: [1] });

function farmer(): Entity {
  return human(1, { workerBuildingId: farm.id, job: JobType.Farmer });
}

describe('daily work attendance settlement', () => {
  it('credits a witnessed day, then clears both counters', () => {
    const state = stateAt(DAY_CLOSE_OF_DAY_1);
    const worker = farmer();
    state.entities = [worker];
    recordScheduleWorkTick(worker, 6 * TICKS_PER_HOUR, farm.id, JobType.Farmer);
    recordPresentWorkTick(worker, 6 * TICKS_PER_HOUR, farm.id);

    settleDailyVillageWorkAttendance(state, [worker], new Map([[farm.id, farm]]));

    expect(worker.careerHistory?.farmer).toEqual({ days: 1, lastDay: 1 });
    expect(worker.scheduleLastWorkedHours).toBe(6);
    expect(worker.scheduleLastWorkedSiteId).toBe(farm.id);
    expect(worker.scheduleLastWorkedJob).toBe(JobType.Farmer);
    expect(worker.scheduleWorkedTicksToday).toBe(0);
    expect(worker.schedulePresentTicksToday).toBe(0);
  });

  it('pays nothing for a scheduled but absent worker', () => {
    const state = stateAt(DAY_CLOSE_OF_DAY_1);
    const worker = farmer();
    state.entities = [worker];
    // The rota credits the shift; nobody witnessed the settler at the post.
    recordScheduleWorkTick(worker, 6 * TICKS_PER_HOUR, farm.id, JobType.Farmer);

    settleDailyVillageWorkAttendance(state, [worker], new Map([[farm.id, farm]]));

    expect(worker.careerHistory).toBeUndefined();
    expect(worker.scheduleLastWorkedHours).toBeUndefined();
    expect(worker.schedulePresentTicksToday).toBe(0);
  });

  it('keeps the last worked tuple across a non-work day', () => {
    const state = stateAt(DAY_CLOSE_OF_DAY_1);
    const worker = farmer();
    state.entities = [worker];
    worker.scheduleLastWorkedHours = 9;
    worker.scheduleLastWorkedSiteId = farm.id;
    worker.scheduleLastWorkedJob = JobType.Farmer;

    settleDailyVillageWorkAttendance(state, [worker], new Map([[farm.id, farm]]));

    expect(worker.scheduleLastWorkedHours).toBe(9);
    expect(worker.scheduleLastWorkedSiteId).toBe(farm.id);
    expect(worker.scheduleLastWorkedJob).toBe(JobType.Farmer);
    expect(worker.careerHistory).toBeUndefined();
  });

  it('settles a transformed Moon Howler through the same owner', () => {
    const state = stateAt(DAY_CLOSE_OF_DAY_1);
    const worker = farmer();
    worker.moonHowlerCursed = true;
    state.entities = [worker];
    recordScheduleWorkTick(worker, 6 * TICKS_PER_HOUR, farm.id, JobType.Farmer);
    recordPresentWorkTick(worker, 6 * TICKS_PER_HOUR, farm.id);
    transformToWerewolfForm(worker, [farm]);

    settleDailyVillageWorkAttendance(state, [], new Map([[farm.id, farm]]), [worker]);

    expect(worker.careerHistory?.farmer).toEqual({ days: 1, lastDay: 1 });
    expect(worker.scheduleWorkedTicksToday).toBe(0);
  });

  it('credits no attendance to a jailed settler', () => {
    const jailed = human(2, { prisonBuildingId: 9, prisonerUntilTick: 500 });

    recordScheduleWorkTick(jailed, 3);
    recordPresentWorkTick(jailed, 3);

    expect(jailed.scheduleWorkedTicksToday).toBeUndefined();
    expect(jailed.schedulePresentTicksToday).toBeUndefined();
  });
});
