import { describe, expect, it } from 'vitest';
import { BuildingType, JobType } from '../src/game/gameTypes';
import type { Building } from '../src/game/gameTypes';
import { TICKS_PER_HOUR } from '../src/game/dayCycle';
import {
  getPracticedJobForCompletedDay,
  getWorkdayAttendance,
  recordPresentWorkTick,
  recordScheduleWorkTick,
  settleDailyWorkAttendance,
} from '../src/game/workAttendance';
import { building, human as settler } from '../src/test/factories';

function site(id: number, type: BuildingType): Map<number, Building> {
  return new Map([[id, building(id, type)]]);
}

describe('the one attendance verdict', () => {
  it('credits adult player ticks and nothing for a jailed settler', () => {
    const free = settler(1);
    const jailed = settler(2, { prisonBuildingId: 9, prisonerUntilTick: 500 });

    recordScheduleWorkTick(free, 3);
    recordScheduleWorkTick(jailed, 3);

    expect(free.scheduleWorkedTicksToday).toBe(3);
    expect(jailed.scheduleWorkedTicksToday).toBeUndefined();
  });

  it('pays a fixed post only for the ticks physically witnessed there', () => {
    const worker = settler(1, {
      scheduleWorkedTicksToday: 108,
      scheduleWorkedSiteIdToday: 10,
      scheduleWorkedJobToday: JobType.Farmer,
      schedulePresentTicksToday: 5,
      schedulePresentSiteIdToday: 10,
    });

    expect(getWorkdayAttendance(worker, site(10, BuildingType.Farm))).toEqual({
      ticks: 5,
      siteId: 10,
      practicedJob: JobType.Farmer,
      presentTicks: 5,
      presentSiteId: 10,
    });
  });

  it('pays nothing for a rota credit that was never witnessed at the post', () => {
    const worker = settler(1, {
      scheduleWorkedTicksToday: 108,
      scheduleWorkedSiteIdToday: 10,
      scheduleWorkedJobToday: JobType.Farmer,
    });

    expect(getWorkdayAttendance(worker, site(10, BuildingType.Farm)).ticks).toBe(0);
  });

  it('pays a mobile hunter for the field shift worked at a completed hunting spot', () => {
    const worker = settler(1, {
      scheduleWorkedTicksToday: 108,
      scheduleWorkedSiteIdToday: 10,
      scheduleWorkedJobToday: JobType.Hunter,
    });

    expect(getWorkdayAttendance(worker, site(10, BuildingType.HuntingSpot))).toMatchObject({
      ticks: 108,
      siteId: 10,
      practicedJob: JobType.Hunter,
    });
  });

  it('never pays a deployed worker, even with stale saved counters', () => {
    const worker = settler(1, {
      raidDeploymentId: 'outgoing_test',
      scheduleWorkedTicksToday: 108,
      scheduleWorkedSiteIdToday: 10,
      scheduleWorkedJobToday: JobType.Hunter,
      schedulePresentTicksToday: 108,
      schedulePresentSiteIdToday: 10,
    });

    expect(getWorkdayAttendance(worker, site(10, BuildingType.HuntingSpot)).ticks).toBe(0);
  });

  it('earns nothing from a mixed-site shift rather than guessing a site', () => {
    const worker = settler(1, {
      scheduleWorkedTicksToday: 24,
      scheduleWorkedSiteIdToday: -1,
      scheduleWorkedJobToday: JobType.Farmer,
      schedulePresentTicksToday: 24,
      schedulePresentSiteIdToday: -1,
    });

    expect(getWorkdayAttendance(worker, new Map()).ticks).toBe(0);
  });

  it('resolves the practiced trade only when the witnessed site matches the recorded one', () => {
    const matching = settler(1, {
      scheduleWorkedTicksToday: 12,
      scheduleWorkedSiteIdToday: 10,
      scheduleWorkedJobToday: JobType.Builder,
      schedulePresentTicksToday: 12,
      schedulePresentSiteIdToday: 10,
    });
    const elsewhere = settler(2, {
      scheduleWorkedTicksToday: 12,
      scheduleWorkedSiteIdToday: 11,
      scheduleWorkedJobToday: JobType.Builder,
      schedulePresentTicksToday: 12,
      schedulePresentSiteIdToday: 10,
    });

    expect(getPracticedJobForCompletedDay(matching, new Map())).toBe(JobType.Builder);
    expect(getPracticedJobForCompletedDay(elsewhere, new Map())).toBeUndefined();
  });
});

describe('the one calendar-day attendance settlement', () => {
  it('keeps the day’s witnessed hours as history and clears the counters', () => {
    const worker = settler(1, {
      scheduleWorkedTicksToday: 6 * TICKS_PER_HOUR,
      scheduleWorkedSiteIdToday: 10,
      scheduleWorkedJobToday: JobType.Farmer,
      schedulePresentTicksToday: 6 * TICKS_PER_HOUR,
      schedulePresentSiteIdToday: 10,
    });

    const settled = settleDailyWorkAttendance(worker, site(10, BuildingType.Farm));

    expect(settled).toEqual({
      workedHours: 6,
      attendedTicks: 6 * TICKS_PER_HOUR,
      attendedSiteId: 10,
      practicedJob: JobType.Farmer,
    });
    expect(worker.scheduleLastWorkedHours).toBe(6);
    expect(worker.scheduleLastWorkedSiteId).toBe(10);
    expect(worker.scheduleLastWorkedJob).toBe(JobType.Farmer);
    expect(worker.scheduleWorkedTicksToday).toBe(0);
    expect(worker.scheduleWorkedSiteIdToday).toBeUndefined();
    expect(worker.schedulePresentTicksToday).toBe(0);
    expect(worker.schedulePresentSiteIdToday).toBeUndefined();
  });

  it('records no synthetic history for a day with no witnessed work', () => {
    const worker = settler(1, {
      scheduleWorkedTicksToday: 9 * TICKS_PER_HOUR,
      scheduleWorkedSiteIdToday: 10,
      scheduleWorkedJobToday: JobType.Farmer,
    });

    const settled = settleDailyWorkAttendance(worker, site(10, BuildingType.Farm));

    expect(settled.workedHours).toBe(0);
    expect(worker.scheduleLastWorkedHours).toBe(0);
    expect(worker.scheduleLastWorkedSiteId).toBeUndefined();
    expect(worker.scheduleLastWorkedJob).toBeUndefined();
  });

  it('uses the recorded schedule site only for the mobile hunter whose work is the field', () => {
    const hunter = settler(1, {
      scheduleWorkedTicksToday: 9 * TICKS_PER_HOUR,
      scheduleWorkedSiteIdToday: 10,
      scheduleWorkedJobToday: JobType.Hunter,
    });

    const settled = settleDailyWorkAttendance(hunter, site(10, BuildingType.HuntingSpot));

    expect(settled.workedHours).toBe(9);
    expect(settled.attendedSiteId).toBe(10);
    expect(hunter.scheduleLastWorkedSiteId).toBe(10);
    expect(hunter.scheduleLastWorkedJob).toBe(JobType.Hunter);
  });
});
