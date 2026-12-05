import { describe, expect, it } from 'vitest';
import { human, building } from '../src/test/factories';
import { BuildingType, JobType } from '../src/game/gameTypes';
import { recordScheduleWorkTick, recordPresentWorkTick, getWorkdayAttendance, settleDailyWorkAttendance } from '../src/game/workAttendance';
import { TICKS_PER_HOUR } from '../src/game/dayCycleClock';

describe('current-day attendance', () => {
  const site = building(10, BuildingType.Farm);
  const sites = new Map([[site.id, site]]);
  it('pays witnessed hours rather than scheduled hours or yesterday’s work', () => {
    const worker = human(1, { age: 30, job: JobType.Farmer, workerBuildingId: site.id, scheduleLastWorkedHours: 9 });
    recordScheduleWorkTick(worker, 9 * TICKS_PER_HOUR);
    recordPresentWorkTick(worker, 4 * TICKS_PER_HOUR);
    expect(getWorkdayAttendance(worker, sites).ticks).toBe(4 * TICKS_PER_HOUR);
    expect(settleDailyWorkAttendance(worker, sites).workedHours).toBe(4);
    expect(getWorkdayAttendance(worker, sites).ticks).toBe(0);
    expect(worker.scheduleLastWorkedHours).toBe(4);
  });
  it('rejects jailed work and never recycles historical credit', () => {
    const worker = human(1, { age: 30, job: JobType.Farmer, workerBuildingId: site.id, prisonBuildingId: 99, scheduleLastWorkedHours: 9 });
    recordScheduleWorkTick(worker, 3);
    recordPresentWorkTick(worker, 3);
    expect(worker.scheduleWorkedTicksToday).toBeUndefined();
    expect(worker.schedulePresentTicksToday).toBeUndefined();
    expect(worker.scheduleWorkSegmentsToday).toBeUndefined();
    expect(getWorkdayAttendance(worker, sites).ticks).toBe(0);
  });
});
