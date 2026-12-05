/**
 * S-01 regression: the 23:55 production pass is the forge's only clock. A queued order advances on
 * forge production days (every FORGE_PACE_INTERVAL_TICKS), never at the midnight day boundary, and
 * finishes at the pace its own constants declare.
 */
import { describe, expect, it } from 'vitest';
import { gameTick, initGame } from '../src/game/gameEngine';
import { createBuilding } from '../src/game/worldGen';
import { BuildingType, EntityType, JobType, MapSize } from '../src/game/gameTypes';
import { COMBAT_TECH } from '../src/game/combatTech';
import { TICKS_PER_DAY, TICKS_PER_HOUR, tickAtDailyPhase } from '../src/game/dayCycleClock';
import { FORGE_PACE_INTERVAL_TICKS, getForgeOrder, queueForgeOrder } from '../src/game/forge';

import { recordPresentWorkTick, recordScheduleWorkTick } from '../src/game/workAttendance';
import { rebuildEntityByIdMap } from '../src/game/entityIndex';

const SEED = 20261111;
const SMITH_ID = 900;

describe('village forge cadence', () => {
  it('advances once per forge production day and never at midnight', () => {
    const world = initGame({ skipTerrain: true, size: MapSize.Medium, seed: SEED });
    const smithWorker = world.entities.find((entity) => entity.id === world.villageLeaderId);
    expect(smithWorker, 'the founding leader is the Blacksmith').toBeDefined();
    if (!smithWorker) return;
    // One settler keeps the crew factor at 1, so every pass must deliver exactly the declared pace.
    world.entities = [smithWorker];
    const smith = createBuilding(BuildingType.Blacksmith, world.width / 2, world.height / 2, SMITH_ID);
    smith.completed = true;
    smith.constructionProgress = 100;
    smith.occupants = [smithWorker.id];
    smithWorker.workerBuildingId = smith.id;
    smithWorker.job = JobType.Blacksmith;
    world.buildings = [smith];
    world.unlockedTechs = [...world.unlockedTechs, COMBAT_TECH.ironSpears];
    world.resources = { ...world.resources, wood: 500, stone: 500, gold: 500, iron: 500 };

    const order = getForgeOrder('iron_spears');
    expect(order, 'Iron Spears is a real order').toBeDefined();
    if (!order) return;

    // Queue through the owner: the inputs are paid now, not while the order advances.
    const queued = queueForgeOrder(world, SMITH_ID, 'iron_spears');
    expect(queued.villageForge?.activeOrder).toBe('iron_spears');
    expect(queued.villageForge?.progress).toBe(0);
    expect(queued.resources.wood).toBe(500 - (order.inputs.wood ?? 0));
    expect(queued.resources.iron).toBe(500 - (order.inputs.iron ?? 0));

    const worker = queued.entities[0];
    rebuildEntityByIdMap(queued);
    const intervalDays = FORGE_PACE_INTERVAL_TICKS / TICKS_PER_DAY;
    const firstDay = 8;
    expect(intervalDays).toBe(2);
    // isProductionTick anchors the forge interval to absolute calendar days.
    expect(firstDay % intervalDays).toBe(0);

    // Day 0 shares the canonical startup guard: its anchor is tick 0, which isProductionTick rejects,
    // so the first forge tick is the first even production day — the same rule every producer has.
    recordScheduleWorkTick(worker, 9 * TICKS_PER_HOUR);
    recordPresentWorkTick(worker, 9 * TICKS_PER_HOUR);
    queued.productionDeferred = true;
    queued.tick = tickAtDailyPhase(0, 'production') - 1;
    gameTick(queued);
    expect(queued.villageForge?.progress).toBe(0);

    // Day 8, midnight: the day-boundary pass must not move the order.
    queued.tick = tickAtDailyPhase(firstDay, 'midnight') - 1;
    gameTick(queued);
    expect(queued.villageForge?.progress).toBe(0);

    // Day 8, 23:55: the production pass delivers exactly one declared pace.
    recordScheduleWorkTick(worker, 9 * TICKS_PER_HOUR);
    recordPresentWorkTick(worker, 9 * TICKS_PER_HOUR);
    queued.productionDeferred = true;
    queued.tick = tickAtDailyPhase(firstDay, 'production') - 1;
    gameTick(queued);
    expect(queued.villageForge?.progress).toBe(order.progressPerTick);

    // Day 9 is off the forge interval: neither its midnight nor its 23:55 pass adds progress.
    queued.tick = tickAtDailyPhase(firstDay + 1, 'midnight') - 1;
    gameTick(queued);
    expect(queued.villageForge?.progress).toBe(order.progressPerTick);
    recordScheduleWorkTick(worker, 9 * TICKS_PER_HOUR);
    recordPresentWorkTick(worker, 9 * TICKS_PER_HOUR);
    queued.productionDeferred = true;
    queued.tick = tickAtDailyPhase(firstDay + 1, 'production') - 1;
    gameTick(queued);
    expect(queued.villageForge?.progress).toBe(order.progressPerTick);

    // Day 10, midnight: still no progress; the day-close pass delivers the second pace.
    queued.tick = tickAtDailyPhase(firstDay + intervalDays, 'midnight') - 1;
    gameTick(queued);
    expect(queued.villageForge?.progress).toBe(order.progressPerTick);
    recordScheduleWorkTick(worker, 9 * TICKS_PER_HOUR);
    recordPresentWorkTick(worker, 9 * TICKS_PER_HOUR);
    queued.productionDeferred = true;
    queued.tick = tickAtDailyPhase(firstDay + intervalDays, 'production') - 1;
    gameTick(queued);
    expect(queued.villageForge?.progress).toBe(2 * order.progressPerTick);

    // Two paces in, the order is not yet finished.
    expect(queued.villageForge?.activeOrder).toBe('iron_spears');
    expect(queued.villageForge?.completed.iron_spears).toBeUndefined();

    // Day 11 is off the interval again.
    queued.tick = tickAtDailyPhase(firstDay + intervalDays + 1, 'midnight') - 1;
    gameTick(queued);
    expect(queued.villageForge?.progress).toBe(2 * order.progressPerTick);

    // Day 12, midnight: the boundary still does nothing; the third day-close pass completes the order.
    queued.tick = tickAtDailyPhase(firstDay + intervalDays * 2, 'midnight') - 1;
    gameTick(queued);
    expect(queued.villageForge?.progress).toBe(2 * order.progressPerTick);
    recordScheduleWorkTick(worker, 9 * TICKS_PER_HOUR);
    recordPresentWorkTick(worker, 9 * TICKS_PER_HOUR);
    queued.productionDeferred = true;
    queued.tick = tickAtDailyPhase(firstDay + intervalDays * 2, 'production') - 1;
    gameTick(queued);
    expect(queued.villageForge?.progress).toBe(0);
    expect(queued.villageForge?.activeOrder).toBeNull();
    expect(queued.villageForge?.completed.iron_spears).toBe(true);
  });

  it.each([
    { hours: 0, detainedAtClose: false },
    { hours: 4.5, detainedAtClose: false },
    { hours: 4.5, detainedAtClose: true },
    { hours: 9, detainedAtClose: false },
  ])('pays $hours witnessed smith hours once at day close (detainedAtClose=$detainedAtClose)', ({ hours, detainedAtClose }) => {
    const world = initGame({ skipTerrain: true, seed: SEED });
    const worker = world.entities.find(entity => entity.id === world.villageLeaderId)!;
    const smith = createBuilding(BuildingType.Blacksmith, 100, 100, SMITH_ID);
    Object.assign(smith, { completed: true, constructionProgress: 100, occupants: [worker.id] });
    Object.assign(worker, { workerBuildingId: smith.id, job: JobType.Blacksmith, scheduleLastWorkedHours: 9 });
    world.entities = [worker];
    world.buildings = [smith];
    world.villageForge = { activeOrder: 'iron_spears', progress: 0, completed: {} };
    rebuildEntityByIdMap(world);

    recordScheduleWorkTick(worker, 9 * TICKS_PER_HOUR);
    if (hours > 0) recordPresentWorkTick(worker, hours * TICKS_PER_HOUR);
    if (detainedAtClose) {
      const jail = createBuilding(BuildingType.Prison, 150, 150, world.nextEntityId++);
      Object.assign(jail, { completed: true, occupants: [worker.id] });
      world.buildings.push(jail);
      worker.prisonBuildingId = jail.id;
      worker.prisonerUntilTick = 10 * TICKS_PER_DAY;
      smith.occupants = [];
      recordPresentWorkTick(worker, TICKS_PER_HOUR);
    }
    const day = 8;
    world.tick = tickAtDailyPhase(day, 'evening') - 1;
    gameTick(world);
    expect(world.villageForge?.progress).toBe(0);
    world.tick = tickAtDailyPhase(day, 'production') - 1;
    gameTick(world);
    const expected = getForgeOrder('iron_spears')!.progressPerTick * hours / 9;
    expect(world.villageForge?.progress).toBe(expected);
    expect(worker.schedulePresentTicksToday).toBe(0);
    gameTick(world);
    expect(world.villageForge?.progress).toBe(expected);
  });

  it('uses the same earned smith hours for the lumber bonus as for forge progress', () => {
    const world = initGame({ skipTerrain: true, seed: SEED });
    const [smithWorker, lumberjack] = world.entities.filter(e => e.id === world.villageLeaderId || (e.type === EntityType.Human && e.age >= 18))
      .slice(0, 2);
    const smith = createBuilding(BuildingType.Blacksmith, 100, 100, SMITH_ID);
    const mill = createBuilding(BuildingType.LumberMill, 180, 100, SMITH_ID + 1);
    Object.assign(smith, { completed: true, constructionProgress: 100, occupants: [smithWorker.id] });
    Object.assign(mill, { completed: true, constructionProgress: 100, occupants: [lumberjack.id] });
    Object.assign(smithWorker, { workerBuildingId: smith.id, job: JobType.Blacksmith });
    Object.assign(lumberjack, { workerBuildingId: mill.id, job: JobType.Lumberjack });
    world.entities = [smithWorker, lumberjack];
    world.buildings = [smith, mill];
    world.resources.wood = 0;
    world.tick = tickAtDailyPhase(8, 'production') - 1;
    world.productionDeferred = true;
    world.villageForge = { activeOrder: 'iron_spears', progress: 0, completed: {} };

    const outputs = [0, 4.5, 9].map(hours => {
      const fixture = structuredClone(world);
      const [smithHand, woodHand] = fixture.entities;
      recordScheduleWorkTick(woodHand, 9 * TICKS_PER_HOUR);
      recordPresentWorkTick(woodHand, 9 * TICKS_PER_HOUR);
      recordScheduleWorkTick(smithHand, 9 * TICKS_PER_HOUR);
      if (hours > 0) recordPresentWorkTick(smithHand, hours * TICKS_PER_HOUR);
      gameTick(fixture);
      return { wood: fixture.resources.wood, progress: fixture.villageForge?.progress };
    });
    expect(outputs.map(output => output.progress)).toEqual([0, 17, 34]);
    expect(outputs[0].wood).toBeGreaterThan(0);
    expect(outputs[1].wood).toBeGreaterThan(outputs[0].wood);
    expect(outputs[2].wood).toBeGreaterThan(outputs[1].wood);
  });
});
