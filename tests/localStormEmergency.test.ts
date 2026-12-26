import { describe, expect, it } from 'vitest';
import { BuildingType, MapSize, WeatherType } from '../src/game/gameTypes';
import type { WorldState } from '../src/game/gameTypes';
import { createBuilding, initGame } from '../src/game/worldGen';
import { gameTick } from '../src/game/gameTick';
import { TICKS_PER_DAY } from '../src/game/dayCycleClock';
import { getLocalEmergency, tickLocalEmergency, HOSTILE_WEATHER_ENABLED } from '../src/game/worldEvents';
import { setSimSeed } from '../src/game/simRng';
import { applySimPrep, extractSimPrep } from '../src/game/simWorker/simPrep';
import { applySimTickDelta, simTickDeltaFromWorld } from '../src/game/simBuffers/simDelta';
import { buildSaveData, loadGameFromParsed, parseSaveJson } from '../src/game/saveLoad';
import { createInitialView } from '../src/game/viewState';
import { applyWorkerCommand, WORKER_CMD_PROTO } from '../src/game/simWorker/commands';
import { REPAIR_COST } from '../src/game/buildingMaintenanceActions';
import { getEffectiveWorkforceFocus } from '../src/game/workforcePolicy';
import { isPlayerHuman } from '../src/game/playerHuman';
import { adjustHumanStamina } from '../src/game/simulation/humanPhysiology';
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
    const warning = getLocalEmergency(state);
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
    tickLocalEmergency(state);
    expect(warning.building.health).toBe(before);
    const warningLogs = state.eventLog.filter(entry => entry.message.includes('Storm warning for'));
    expect(warningLogs).toHaveLength(1);
    state.tick += TICKS_PER_DAY;
    const stockBeforeStrike = { ...state.resources };
    tickLocalEmergency(state);
    expect(state.resources).toEqual(stockBeforeStrike);
    expect(warning.building.health).toBe(before - Math.ceil(warning.building.maxHealth * 0.3));
    expect(untouched.health).toBe(untouchedBefore);
    const damaged = warning.building.health;
    expect(getLocalEmergency(state)?.phase).toBe('recovery');
    tickLocalEmergency(state);
    expect(warning.building.health).toBe(damaged);
    state.resources.wood = REPAIR_COST.wood;
    state.resources.stone = REPAIR_COST.stone;
    state = applyWorkerCommand(state, { proto: WORKER_CMD_PROTO, op: 'repairBuilding', buildingId: id });
    expect(state.resources.wood).toBe(0);
    expect(state.resources.stone).toBe(0);
    expect(state.buildings.find(building => building.id === id)?.health).toBe(warning.building.maxHealth);
    expect(getLocalEmergency(state)).toBeNull();
    state.tick += TICKS_PER_DAY;
    tickLocalEmergency(state);
    expect(state.eventLog.some(entry => entry.message.includes('Local storm recovery complete'))).toBe(true);
    expect(getPriorityAlerts(state).find(alert => alert.id === 'local-storm-emergency')).toBeUndefined();
  });

  it('does not reroll a missed warning during the same day and cannot strike after the warned day has expired', () => {
    const state = stormWorld();
    state.tick += 1;
    setSimSeed(2);
    tickLocalEmergency(state);
    expect(state.storyFlags?.local_storm_last_roll_day).toBe(STORM_DAY);
    expect(getLocalEmergency(state)).toBeNull();
    setSimSeed(1);
    tickLocalEmergency(state);
    expect(getLocalEmergency(state)).toBeNull();
    state.tick += TICKS_PER_DAY;
    tickLocalEmergency(state);
    const warning = getLocalEmergency(state)!;
    expect(warning.phase).toBe('warning');
    const before = warning.building.health;
    state.tick += 2 * TICKS_PER_DAY;
    tickLocalEmergency(state);
    expect(warning.building.health).toBe(before);
    expect(getLocalEmergency(state)).toBeNull();
  });

  it('keeps warning receipts through saved worlds, worker delta and prep rollback; expiry never heals damage', () => {
    const state = gameTick(stormWorld());
    const warning = getLocalEmergency(state)!;
    expect(warning.phase).toBe('warning');
    const parsed = parseSaveJson(JSON.stringify(buildSaveData(state, createInitialView(state.width, state.height))));
    expect(parsed.valid).toBe(true);
    if (!parsed.valid) throw new Error('Expected supported save');
    const load = loadGameFromParsed(parsed.parsed);
    if (!load) throw new Error('Expected restored world');
    const world = load.world;
    expect(getLocalEmergency(world)?.building.id).toBe(warning.building.id);
    const replica = structuredClone(world);
    const prep = extractSimPrep(world);
    world.tick += TICKS_PER_DAY;
    tickLocalEmergency(world);
    const struck = getLocalEmergency(world)!;
    expect(struck.phase).toBe('recovery');
    applySimTickDelta(replica, simTickDeltaFromWorld(world));
    expect(getLocalEmergency(replica)?.building.health).toBe(struck.building.health);
    applySimPrep(world, prep);
    expect(getLocalEmergency(world)?.phase).toBe('warning');
    // Recovery priority ends after 14 days; damage stays until ordinary paid repair.
    replica.tick += 14 * TICKS_PER_DAY;
    const hp = replica.buildings.find(building => building.id === struck.building.id)!.health;
    tickLocalEmergency(replica);
    expect(getLocalEmergency(replica)).toBeNull();
    expect(replica.buildings.find(building => building.id === struck.building.id)?.health).toBe(hp);
    expect(replica.eventLog.some(entry => entry.message.includes('emergency priority ended'))).toBe(true);
    const warnedDay = replica.storyFlags?.local_storm_warned_day;
    replica.weather = WeatherType.Storm;
    setSimSeed(1);
    replica.tick += TICKS_PER_DAY;
    tickLocalEmergency(replica);
    expect(replica.storyFlags?.local_storm_warned_day).toBe(warnedDay);
  });
});

function fireWorld(): WorldState {
  const state = stormWorld();
  const target = state.buildings[0];
  target.health = 80;
  state.weather = WeatherType.Drought;
  setSimSeed(12);
  return state;
}

describe('preventable local fire', () => {
  it('warns during a real midnight drought, lets paid maintenance prevent fire, and shares the cooldown with storms', () => {
    let state = gameTick(fireWorld());
    const warning = getLocalEmergency(state);
    expect(warning).toMatchObject({ kind: 'fire', phase: 'warning', preventiveRepair: true, building: { id: 100 } });
    expect(getPriorityAlerts(state).find(alert => alert.id === 'local-fire-emergency')?.detail).toContain('repair before midnight');
    state.resources.wood = REPAIR_COST.wood;
    state.resources.stone = REPAIR_COST.stone;
    state = applyWorkerCommand(state, { proto: WORKER_CMD_PROTO, op: 'repairBuilding', buildingId: 100 });
    expect(state.resources.wood).toBe(0);
    expect(state.resources.stone).toBe(0);
    expect(getLocalEmergency(state)).toBeNull();
    state.tick += TICKS_PER_DAY;
    tickLocalEmergency(state);
    expect(state.buildings.find(building => building.id === 100)?.health).toBe(100);
    expect(state.eventLog.some(entry => entry.message.includes('local fire warning closed without new building damage'))).toBe(true);
    state.tick += TICKS_PER_DAY;
    state.weather = WeatherType.Storm;
    setSimSeed(1);
    tickLocalEmergency(state);
    expect(state.storyFlags?.local_storm_warned_day).toBeUndefined();
  });

  it('persists fire warnings and strikes only the deteriorated target, once, without changing stocks', () => {
    const state = gameTick(fireWorld());
    const parsed = parseSaveJson(JSON.stringify(buildSaveData(state, createInitialView(state.width, state.height))));
    if (!parsed.valid) throw new Error('Expected supported save');
    const load = loadGameFromParsed(parsed.parsed);
    if (!load) throw new Error('Expected restored world');
    const world = load.world;
    expect(getLocalEmergency(world)).toMatchObject({ kind: 'fire', phase: 'warning', building: { id: 100 } });
    const replica = structuredClone(world);
    const stockBefore = { ...world.resources };
    world.tick += TICKS_PER_DAY;
    tickLocalEmergency(world);
    expect(world.resources).toEqual(stockBefore);
    expect(getLocalEmergency(world)).toMatchObject({ kind: 'fire', phase: 'recovery', building: { id: 100, health: 40 } });
    expect(world.buildings.find(building => building.id === 101)?.health).toBe(100);
    tickLocalEmergency(world);
    applySimTickDelta(replica, simTickDeltaFromWorld(world));
    expect(getLocalEmergency(replica)).toMatchObject({ kind: 'fire', phase: 'recovery', building: { id: 100, health: 40 } });
  });

  it('allows a road to receive the same bounded storm damage without demolition', () => {
    const state = stormWorld();
    const road = createBuilding(BuildingType.Road, state.buildings[0].x, state.buildings[0].y, 100);
    road.completed = true;
    road.constructionProgress = 100;
    state.buildings = [road];
    const warned = gameTick(state);
    expect(getLocalEmergency(warned)).toMatchObject({ kind: 'storm', building: { id: 100, type: BuildingType.Road } });
    warned.tick += TICKS_PER_DAY;
    tickLocalEmergency(warned);
    expect(getLocalEmergency(warned)).toMatchObject({ phase: 'recovery', building: { id: 100, health: 70, completed: true } });
  });
});

describe('local medical pressure from actual care demand', () => {
  it('warns at midnight with elevated ecology illness risk, persists a care priority and closes when needs recover', () => {
    const state = stormWorld();
    state.weather = WeatherType.Clear;
    state.valleyStage = 'damaged';
    const home = state.buildings[0];
    const patients = state.entities.filter(person => isPlayerHuman(person) && person.alive).slice(0, 2);
    expect(patients).toHaveLength(2);
    for (const person of patients) {
      person.residenceBuildingId = home.id;
      person.x = home.x;
      person.y = home.y;
      adjustHumanStamina(person, -95);
    }
    home.occupants = patients.map(person => person.id);
    setSimSeed(4);
    const warned = gameTick(state);
    expect(getLocalEmergency(warned)).toMatchObject({ kind: 'illness', building: { id: home.id }, daysLeft: 7 });
    expect(getEffectiveWorkforceFocus(warned)).toContain('healthcare');
    expect(getPriorityAlerts(warned).find(alert => alert.id === 'local-illness-emergency')?.detail).toContain('existing care needs');
    expect(warned.workforceFocus ?? []).not.toContain('healthcare');
    const parsed = parseSaveJson(JSON.stringify(buildSaveData(warned, createInitialView(warned.width, warned.height))));
    if (!parsed.valid) throw new Error('Expected supported save');
    const restored = loadGameFromParsed(parsed.parsed)?.world;
    if (!restored) throw new Error('Expected restored world');
    expect(getEffectiveWorkforceFocus(restored)).toContain('healthcare');
    const replica = structuredClone(restored);
    for (const person of restored.entities.filter(entity => patients.some(patient => patient.id === entity.id))) {
      adjustHumanStamina(person, 100);
    }
    restored.tick += TICKS_PER_DAY;
    tickLocalEmergency(restored);
    expect(getLocalEmergency(restored)).toBeNull();
    expect(getEffectiveWorkforceFocus(restored)).not.toContain('healthcare');
    applySimTickDelta(replica, simTickDeltaFromWorld(restored));
    expect(getEffectiveWorkforceFocus(replica)).not.toContain('healthcare');
    expect(restored.eventLog.some(entry => entry.message.includes('Local medical-pressure priority ended'))).toBe(true);
    restored.weather = WeatherType.Storm;
    restored.tick += TICKS_PER_DAY;
    setSimSeed(1);
    tickLocalEmergency(restored);
    expect(restored.storyFlags?.local_storm_warned_day).toBeUndefined();
  });
});
