import { describe, expect, it } from 'vitest';
import { BuildingType, MapSize, WeatherType } from '../src/game/gameTypes';
import type { WorldState } from '../src/game/gameTypes';
import { createBuilding, initGame } from '../src/game/worldGen';
import { gameTick } from '../src/game/gameTick';
import { TICKS_PER_DAY } from '../src/game/dayCycleClock';
import { getLocalStormEmergency, tickLocalStormEmergency, HOSTILE_WEATHER_ENABLED } from '../src/game/worldEvents';
import { setSimSeed } from '../src/game/simRng';
import { applySimPrep, extractSimPrep } from '../src/game/simWorker/simPrep';
import { applySimTickDelta, simTickDeltaFromWorld } from '../src/game/simBuffers/simDelta';
import { buildSaveData, loadGameFromParsed, parseSaveJson } from '../src/game/saveLoad';
import { createInitialView } from '../src/game/viewState';
import { applyWorkerCommand, WORKER_CMD_PROTO } from '../src/game/simWorker/commands';
import { REPAIR_COST } from '../src/game/buildingMaintenanceActions';
import { getPriorityAlerts } from '../src/game/priorityAlerts';

const STORM_DAY = 30;

function stormWorld(): WorldState {
  const world = initGame({ villageName: 'StormVale', size: MapSize.Medium, seed: 1 });
  // Use two real completed structures; exactly one is selected.
  const centre = world.entities.find(entity => entity.alive && entity.x > 0 && entity.y > 0)!;
  world.buildings = [createBuilding(BuildingType.House, centre.x, centre.y, 100),
    createBuilding(BuildingType.House, centre.x + 180, centre.y, 101)];
  for (const building of world.buildings) {
    building.completed = true;
    building.constructionProgress = 100;
    building.health = building.maxHealth;
  }
  world.nextBuildingId = 102;
  world.tick = STORM_DAY * TICKS_PER_DAY - 1;
  world.dayInYear = STORM_DAY - 1;
  world.lastProcessedCalendarDay = STORM_DAY - 1;
  world.weather = WeatherType.Storm;
  // This real run seed's first weather roll retains Storm, and its independent local storm roll warns.
  setSimSeed(1);
  return world;
}

describe('bounded local storm emergency', () => {
  it('warns at the real midnight entry point, strikes only its target tomorrow and restores through paid repair', () => {
    let state = gameTick(stormWorld());
    const warning = getLocalStormEmergency(state);
    expect(HOSTILE_WEATHER_ENABLED).toBe(false);
    expect(warning?.phase).toBe('warning');
    expect(warning?.daysLeft).toBe(1);
    if (!warning) throw new Error('Expected seeded storm warning');
    const id = warning.building.id;
    const untouched = state.buildings.find(building => building.id !== id)!;
    const before = warning.building.health;
    const untouchedBefore = untouched.health;
    expect(getPriorityAlerts(state).find(alert => alert.id === 'local-storm-emergency')?.action).toMatchObject({ type: 'focus_building', buildingId: id });
    // Same-day calls cannot duplicate a warning or damage a building.
    tickLocalStormEmergency(state);
    expect(warning.building.health).toBe(before);
    const warningLogs = state.eventLog.filter(entry => entry.message.includes('Storm warning for'));
    expect(warningLogs).toHaveLength(1);
    state.tick += TICKS_PER_DAY;
    const stockBeforeStrike = { ...state.resources };
    tickLocalStormEmergency(state);
    expect(state.resources).toEqual(stockBeforeStrike);
    expect(warning.building.health).toBe(before - Math.ceil(warning.building.maxHealth * 0.3));
    expect(untouched.health).toBe(untouchedBefore);
    const damaged = warning.building.health;
    expect(getLocalStormEmergency(state)?.phase).toBe('recovery');
    tickLocalStormEmergency(state);
    expect(warning.building.health).toBe(damaged);
    state.resources.wood = REPAIR_COST.wood;
    state.resources.stone = REPAIR_COST.stone;
    state = applyWorkerCommand(state, { proto: WORKER_CMD_PROTO, op: 'repairBuilding', buildingId: id });
    expect(state.resources.wood).toBe(0);
    expect(state.resources.stone).toBe(0);
    expect(state.buildings.find(building => building.id === id)?.health).toBe(warning.building.maxHealth);
    expect(getLocalStormEmergency(state)).toBeNull();
    state.tick += TICKS_PER_DAY;
    tickLocalStormEmergency(state);
    expect(state.eventLog.some(entry => entry.message.includes('Local storm recovery complete'))).toBe(true);
    expect(getPriorityAlerts(state).find(alert => alert.id === 'local-storm-emergency')).toBeUndefined();
  });

  it('does not reroll a missed warning during the same day and cannot strike after the warned day has expired', () => {
    const state = stormWorld();
    state.tick += 1;
    setSimSeed(2);
    tickLocalStormEmergency(state);
    expect(state.storyFlags?.local_storm_last_roll_day).toBe(STORM_DAY);
    expect(getLocalStormEmergency(state)).toBeNull();
    setSimSeed(1);
    tickLocalStormEmergency(state);
    expect(getLocalStormEmergency(state)).toBeNull();
    state.tick += TICKS_PER_DAY;
    tickLocalStormEmergency(state);
    const warning = getLocalStormEmergency(state)!;
    expect(warning.phase).toBe('warning');
    const before = warning.building.health;
    state.tick += 2 * TICKS_PER_DAY;
    tickLocalStormEmergency(state);
    expect(warning.building.health).toBe(before);
    expect(getLocalStormEmergency(state)).toBeNull();
  });

  it('keeps warning receipts through saved worlds, worker delta and prep rollback; expiry never heals damage', () => {
    const state = gameTick(stormWorld());
    const warning = getLocalStormEmergency(state)!;
    expect(warning.phase).toBe('warning');
    const parsed = parseSaveJson(JSON.stringify(buildSaveData(state, createInitialView(state.width, state.height))));
    expect(parsed.valid).toBe(true);
    if (!parsed.valid) throw new Error('Expected supported save');
    const load = loadGameFromParsed(parsed.parsed);
    if (!load) throw new Error('Expected restored world');
    const world = load.world;
    expect(getLocalStormEmergency(world)?.building.id).toBe(warning.building.id);
    const replica = structuredClone(world);
    const prep = extractSimPrep(world);
    world.tick += TICKS_PER_DAY;
    tickLocalStormEmergency(world);
    const struck = getLocalStormEmergency(world)!;
    expect(struck.phase).toBe('recovery');
    applySimTickDelta(replica, simTickDeltaFromWorld(world));
    expect(getLocalStormEmergency(replica)?.building.health).toBe(struck.building.health);
    applySimPrep(world, prep);
    expect(getLocalStormEmergency(world)?.phase).toBe('warning');
    // Recovery priority ends after 14 days; damage stays until ordinary paid repair.
    replica.tick += 14 * TICKS_PER_DAY;
    const hp = replica.buildings.find(building => building.id === struck.building.id)!.health;
    tickLocalStormEmergency(replica);
    expect(getLocalStormEmergency(replica)).toBeNull();
    expect(replica.buildings.find(building => building.id === struck.building.id)?.health).toBe(hp);
    expect(replica.eventLog.some(entry => entry.message.includes('emergency priority ended'))).toBe(true);
    const warnedDay = replica.storyFlags?.local_storm_warned_day;
    replica.weather = WeatherType.Storm;
    setSimSeed(1);
    replica.tick += TICKS_PER_DAY;
    tickLocalStormEmergency(replica);
    expect(replica.storyFlags?.local_storm_warned_day).toBe(warnedDay);
  });
});
