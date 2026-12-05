import { describe, expect, it } from 'vitest';
import { human, building } from '../src/test/factories';
import { BuildingType, JobType } from '../src/game/gameTypes';
import { initGame } from '../src/game/worldGen';
import { TICKS_PER_HOUR, tickAtDailyPhase } from '../src/game/dayCycleClock';
import { settleDailyVillageWorkAttendance } from '../src/game/dailyWorkAttendance';
import { recordScheduleWorkTick, recordPresentWorkTick } from '../src/game/workAttendance';

describe('daily attendance settlement', () => {
  it('preserves the full historical tuple on a weekend with no work', () => {
    const world = initGame({ seed: 1, skipTerrain: true });
    world.tick = tickAtDailyPhase(6, 'workdayClose');
    const worker = human(1, { age: 30, scheduleLastWorkedHours: 9, scheduleLastWorkedSiteId: 10, scheduleLastWorkedJob: JobType.Farmer });
    settleDailyVillageWorkAttendance(world, [worker], new Map());
    expect(worker.scheduleLastWorkedHours).toBe(9);
    expect(worker.scheduleLastWorkedSiteId).toBe(10);
    expect(worker.scheduleLastWorkedJob).toBe(JobType.Farmer);
  });
  it('credits observed hours once for an eligible trade', () => {
    const world = initGame({ seed: 1, skipTerrain: true });
    world.tick = tickAtDailyPhase(3, 'workdayClose');
    const site = building(10, BuildingType.Farm);
    const worker = human(1, { age: 30, workerBuildingId: site.id, job: JobType.Farmer });
    recordScheduleWorkTick(worker, 9 * TICKS_PER_HOUR);
    recordPresentWorkTick(worker, 4 * TICKS_PER_HOUR);
    settleDailyVillageWorkAttendance(world, [worker], new Map([[site.id, site]]));
    expect(worker.scheduleLastWorkedHours).toBe(4);
    expect(worker.careerHistory?.farmer).toEqual({ days: 1, lastDay: 3 });
    settleDailyVillageWorkAttendance(world, [worker], new Map([[site.id, site]]));
    expect(worker.careerHistory?.farmer?.days).toBe(1);
  });
});
