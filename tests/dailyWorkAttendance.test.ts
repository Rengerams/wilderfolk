import { describe, expect, it } from 'vitest';
import { BuildingType, EntityType, JobType } from '../src/game/gameTypes';
import type { Entity, WorldState } from '../src/game/gameTypes';
import { DAY_CLOSE_TICK_OF_DAY, TICKS_PER_DAY, TICKS_PER_HOUR } from '../src/game/dayCycleClock';
import { settleDailyVillageWorkAttendance } from '../src/game/dailyWorkAttendance';
import { building, human } from '../src/test/factories';

function state(day: number): WorldState {
  return { tick: day * TICKS_PER_DAY + DAY_CLOSE_TICK_OF_DAY } as WorldState;
}

/** A witnessed farmer: the rota recorded the trade and the post saw the ticks. */
function witnessedFarmer(siteId: number): Entity {
  return human(1, {
    job: JobType.Farmer,
    workerBuildingId: siteId,
    scheduleWorkedTicksToday: 9 * TICKS_PER_HOUR,
    scheduleWorkedSiteIdToday: siteId,
    scheduleWorkedJobToday: JobType.Farmer,
    schedulePresentTicksToday: 9 * TICKS_PER_HOUR,
    schedulePresentSiteIdToday: siteId,
  });
}

describe('the daily village attendance settlement', () => {
  it('credits one career day from the witnessed hours and then clears the counters', () => {
    const world = state(1);
    const farm = building(10, BuildingType.Farm, { occupants: [1] });
    const farmer = witnessedFarmer(farm.id);

    settleDailyVillageWorkAttendance(world, [farmer], new Map([[farm.id, farm]]));

    expect(farmer.careerHistory?.farmer).toEqual({ days: 1, lastDay: 1 });
    expect(farmer.scheduleLastWorkedHours).toBe(9);
    expect(farmer.schedulePresentTicksToday).toBe(0);
    expect(farmer.scheduleWorkedTicksToday).toBe(0);
  });

  it('credits nothing for a scheduled shift nobody witnessed', () => {
    const world = state(1);
    const farm = building(10, BuildingType.Farm, { occupants: [1] });
    const absent = human(1, {
      job: JobType.Farmer,
      workerBuildingId: farm.id,
      scheduleWorkedTicksToday: 9 * TICKS_PER_HOUR,
      scheduleWorkedSiteIdToday: farm.id,
      scheduleWorkedJobToday: JobType.Farmer,
    });

    settleDailyVillageWorkAttendance(world, [absent], new Map([[farm.id, farm]]));

    expect(absent.careerHistory).toBeUndefined();
    expect(absent.scheduleLastWorkedHours).toBe(0);
  });

  it('settles a Moon Howler’s previous human shift through the same owner', () => {
    const world = state(1);
    const farm = building(10, BuildingType.Farm, { occupants: [1] });
    const howler = human(1, {
      type: EntityType.Werewolf,
      moonHowlerCursed: true,
      moonHowlerSaved: { speed: 2, size: 10 },
      scheduleWorkedTicksToday: 6 * TICKS_PER_HOUR,
      scheduleWorkedSiteIdToday: farm.id,
      scheduleWorkedJobToday: JobType.Farmer,
      schedulePresentTicksToday: 6 * TICKS_PER_HOUR,
      schedulePresentSiteIdToday: farm.id,
    });

    settleDailyVillageWorkAttendance(world, [], new Map([[farm.id, farm]]), [howler]);

    expect(howler.careerHistory?.farmer).toEqual({ days: 1, lastDay: 1 });
    expect(howler.scheduleLastWorkedJob).toBe(JobType.Farmer);
    expect(howler.schedulePresentTicksToday).toBe(0);
  });
});
