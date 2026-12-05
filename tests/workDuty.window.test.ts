/**
 * A1 duty contract: one absolute current window, opt-in upcoming lookahead, no default future scan.
 * The windows come from the existing schedule owners, never from a second scheduler.
 */
import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import SelectedEntityPanel from '../src/components/SelectedEntityPanel';
import type { Building, Entity, WorldState } from '../src/game/gameTypes';
import { BuildingType, EntityType, JobType, Season, WeatherType } from '../src/game/gameTypes';
import { TICKS_PER_DAY, TICKS_PER_HOUR } from '../src/game/dayCycleClock';
import { getHumanActivityProjection } from '../src/game/humanStatus';
import { hospitalDoctorRoster, reconcileHospitalDutyPlan } from '../src/game/hospitalShifts';
import { prisonRoster } from '../src/game/prisonShifts';
import * as prisonGuardDuty from '../src/game/prisonGuardDuty';
import { buildingAccessPoint } from '../src/game/buildingAccess';
import { resolveShift } from '../src/game/workDuty';

function world(tick: number, overrides: Partial<WorldState> = {}): WorldState {
  return {
    tick,
    width: 400,
    height: 300,
    year: 1,
    dayInYear: 0,
    season: Season.Spring,
    weather: WeatherType.Clear,
    entities: [],
    buildings: [],
    eventLog: [],
    notifications: [],
    bigNews: [],
    floatingTexts: [],
    populationHistory: [],
    foodHistory: [],
    tradeRoutes: [],
    unlockedTechs: [],
    resources: { wood: 0, stone: 0, food: 100, gold: 0, iron: 0 },
    storageMax: { wood: 0, stone: 0, food: 500, gold: 0, iron: 0 },
    humanPopulation: 1,
    workSchedule: { startHour: 7, endHour: 16 },
    festival: null,
    electionCeremony: null,
    ...overrides,
  } as unknown as WorldState;
}

function building(id: number, type: BuildingType, overrides: Partial<Building> = {}): Building {
  return {
    id,
    type,
    x: 100,
    y: 100,
    width: 40,
    height: 40,
    occupants: [],
    completed: true,
    constructionProgress: 1,
    health: 100,
    maxHealth: 100,
    level: 1,
    spriteScale: 1,
    buildAnimTimer: 0,
    ...overrides,
  } as unknown as Building;
}

function settler(id: number, overrides: Partial<Entity> = {}): Entity {
  return {
    id,
    type: EntityType.Human,
    alive: true,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    energy: 0,
    maxEnergy: 0,
    needs: { nutrition: 80, rest: 85, stamina: 100 },
    age: 30,
    isJuvenile: false,
    ...overrides,
  } as unknown as Entity;
}

describe('A1 canonical duty windows', () => {
  it('resolves special duty without reading the ordinary work schedule or scanning the buildings', () => {
    const hospital = building(1, BuildingType.Hospital, { occupants: [11] });
    const prison = building(2, BuildingType.Prison, { occupants: [12] });
    const tavern = building(3, BuildingType.Tavern, { occupants: [13] });
    const doctor = settler(11, { job: JobType.Doctor, workerBuildingId: hospital.id });
    const guard = settler(12, { job: JobType.PrisonGuard, workerBuildingId: prison.id });
    const innkeeper = settler(13, { job: JobType.Innkeeper, workerBuildingId: tavern.id });
    const state = world(TICKS_PER_DAY, { entities: [doctor, guard, innkeeper], buildings: [hospital, prison, tavern] });
    Object.defineProperty(state, 'workSchedule', { get: () => { throw new Error('ordinary schedule accessed'); } });
    Object.defineProperty(state, 'buildings', { get: () => { throw new Error('building list scanned'); } });

    expect(resolveShift(state, doctor, hospital).current?.kind).toBe('hospital');
    state.tick += 7 * TICKS_PER_HOUR;
    expect(resolveShift(state, guard, prison).current?.kind).toBe('prison');
    state.tick += 12 * TICKS_PER_HOUR;
    expect(resolveShift(state, innkeeper, tavern).current?.kind).toBe('venue');
  });

  it('uses the post roster without constructing the full crew on the duty path', () => {
    const prison = building(2, BuildingType.Prison, { occupants: [11, 12, 13, 14, 15, 16, 999] });
    const guards = [11, 12, 13, 14, 15, 16].map((id, i) => settler(id, {
      x: 120 - i * 5, y: 120, job: JobType.PrisonGuard, workerBuildingId: prison.id,
      alive: id !== 16,
    }));
    const state = world(7 * TICKS_PER_DAY, { entities: guards, buildings: [prison] });
    // The full roster is the reference for a legacy overfull post.
    const crew = prisonGuardDuty.prisonGuardIds(state, prison);
    expect(crew).toEqual([11, 12, 13]);
    const fullRoster = vi.spyOn(prisonGuardDuty, 'prisonGuardIds').mockImplementation(() => {
      throw new Error('duty query constructed a full crew');
    });
    try {
      expect(resolveShift(state, guards[2], prison)).toMatchObject({
        onShift: true, current: { startTick: state.tick - TICKS_PER_HOUR, kind: 'prison' },
      });
      expect(resolveShift(state, guards[4], prison, true)).toEqual({
        onShift: false, current: null, upcoming: null,
      });
      guards[2].alive = false;
      expect(resolveShift(state, guards[2], prison)).toEqual({ onShift: false, current: null });
      expect(fullRoster).not.toHaveBeenCalled();
    } finally {
      fullRoster.mockRestore();
    }
  });

  it('does not invent a future shift for an unassigned worker', () => {
    const worker = settler(1, { job: JobType.Farmer });
    const state = world(6 * TICKS_PER_HOUR, { entities: [worker] });
    expect(resolveShift(state, worker, undefined)).toEqual({ onShift: false, current: null });
    expect(resolveShift(state, worker, undefined, true)).toEqual({ onShift: false, current: null, upcoming: null });
  });

  it('keeps ordinary next-shift lookahead player-only without changing current ordinary duty', () => {
    const farm = building(1, BuildingType.Farm, { occupants: [11, 12] });
    const visitingWorker = settler(11, { faction: 'visitor', job: JobType.Farmer, workerBuildingId: farm.id });
    const resident = settler(12, { job: JobType.Farmer, workerBuildingId: farm.id });
    const state = world(10 * TICKS_PER_HOUR, { entities: [visitingWorker, resident], buildings: [farm] });
    const visitingDuty = resolveShift(state, visitingWorker, farm, true);
    expect(visitingDuty.onShift).toBe(true);
    expect(visitingDuty.current).toEqual(resolveShift(state, resident, farm).current);
    expect(visitingDuty.upcoming).toBeNull();
    expect(resolveShift(state, resident, farm, true).upcoming?.startTick).toBe(TICKS_PER_DAY + 7 * TICKS_PER_HOUR);
  });

  it('does not advertise a venue shift with no eligible clock hour', () => {
    const tavern = building(1, BuildingType.Tavern, { occupants: [11, 12] });
    const first = settler(11, { job: JobType.Innkeeper, workerBuildingId: tavern.id });
    const second = settler(12, { job: JobType.Innkeeper, workerBuildingId: tavern.id });
    const state = world(16 * TICKS_PER_HOUR, {
      buildings: [tavern], entities: [first, second], tavernSchedule: { startHour: 17, endHour: 18 },
    });

    expect(resolveShift(state, second, tavern, true)).toEqual({ onShift: false, current: null, upcoming: null });
    expect(resolveShift(state, first, tavern, true).upcoming).toEqual({
      startTick: 17 * TICKS_PER_HOUR, endTick: 18 * TICKS_PER_HOUR, kind: 'venue',
    });
  });

  it('returns the exact ordinary current window and no lookahead unless requested', () => {
    const farm = building(1, BuildingType.Farm, { occupants: [1] });
    const worker = settler(1, { job: JobType.Farmer, workerBuildingId: farm.id });
    const state = world(10 * TICKS_PER_HOUR, { entities: [worker], buildings: [farm] });

    const currentOnly = resolveShift(state, worker, farm);
    expect(currentOnly.onShift).toBe(true);
    expect(currentOnly.current).toEqual({
      startTick: 7 * TICKS_PER_HOUR,
      endTick: 16 * TICKS_PER_HOUR,
      kind: 'day',
    });
    // Current-only queries never search a future calendar.
    expect(currentOnly.upcoming).toBeUndefined();

    const withLookahead = resolveShift(state, worker, farm, true);
    expect(withLookahead.upcoming).toEqual({
      startTick: TICKS_PER_DAY + 7 * TICKS_PER_HOUR,
      endTick: TICKS_PER_DAY + 16 * TICKS_PER_HOUR,
      kind: 'day',
    });
  });

  it('reports an absent shift before the window opens and the next workday after it closes', () => {
    const farm = building(1, BuildingType.Farm, { occupants: [1] });
    const worker = settler(1, { job: JobType.Farmer, workerBuildingId: farm.id });
    const before = world(6 * TICKS_PER_HOUR, { entities: [worker], buildings: [farm] });
    expect(resolveShift(before, worker, farm).current).toBeNull();
    expect(resolveShift(before, worker, farm, true).upcoming?.startTick).toBe(7 * TICKS_PER_HOUR);

    // Day 5 is a Saturday: no current window, and lookahead reaches Monday 07:00.
    const weekend = world(5 * TICKS_PER_DAY + 10 * TICKS_PER_HOUR, { entities: [worker], buildings: [farm] });
    const weekendDuty = resolveShift(weekend, worker, farm, true);
    expect(weekendDuty.onShift).toBe(false);
    expect(weekendDuty.current).toBeNull();
    expect(weekendDuty.upcoming?.kind).toBe('day');
    expect((weekendDuty.upcoming!.startTick % TICKS_PER_DAY) / TICKS_PER_HOUR).toBe(7);
  });

  it('forecasts the actual Moon Howler night before the next ordinary priest shift', () => {
    const church = building(31, BuildingType.Church, { occupants: [8] });
    const priest = settler(8, { job: JobType.Priest, workerBuildingId: church.id });
    const day = 14 * TICKS_PER_DAY;
    const state = world(day + 21 * TICKS_PER_HOUR, { entities: [priest], buildings: [church] });
    const night = { startTick: day + 22 * TICKS_PER_HOUR, endTick: day + 30 * TICKS_PER_HOUR, kind: 'day' };
    expect(resolveShift(state, priest, church)).toEqual({ onShift: false, current: null });
    expect(resolveShift(state, priest, church, true).upcoming).toEqual(night);
    state.tick = night.startTick;
    const atStart = resolveShift(state, priest, church, true);
    expect(atStart).toMatchObject({ onShift: true, moonPriestDuty: true, current: night });
    expect(atStart.upcoming?.startTick).toBeGreaterThan(night.startTick);
    state.tick = day + 26 * TICKS_PER_HOUR;
    expect(resolveShift(state, priest, church).current).toEqual(night);
    state.tick = night.endTick;
    expect(resolveShift(state, priest, church).current).toBeNull();
  });

  it.each([
    { kind: 'tavern', type: BuildingType.Tavern, job: JobType.Innkeeper, postedHour: 20 },
    { kind: 'hotel', type: BuildingType.Hotel, job: JobType.Hotelier, postedHour: 10 },
  ])('does not turn $kind opening hours into an unrostered worker shift', ({ type, job, postedHour }) => {
    const venue = building(31, type, { occupants: [8] });
    const worker = settler(9, { job, workerBuildingId: venue.id });
    const state = world(20 * TICKS_PER_HOUR, { entities: [worker], buildings: [venue] });
    expect(resolveShift(state, worker, venue)).toEqual({ onShift: false, current: null });
    expect(resolveShift(state, worker, venue, true)).toEqual({ onShift: false, current: null, upcoming: null });
    venue.occupants = [worker.id];
    state.tick = postedHour * TICKS_PER_HOUR;
    expect(resolveShift(state, worker, venue).current?.kind).toBe('venue');
  });

  it('keeps whole-hour venue eligibility for fractional crew windows', () => {
    const tavern = building(1, BuildingType.Tavern, { occupants: [1, 2, 3, 4] });
    const innkeeper = settler(2, { job: JobType.Innkeeper, workerBuildingId: tavern.id });
    // A 17:00–23:00 tavern split across four workers gives this one 18:30–20:00.
    const early = world(18 * TICKS_PER_HOUR, { entities: [innkeeper], buildings: [tavern] });
    const before = resolveShift(early, innkeeper, tavern, true);
    expect(before.onShift).toBe(false);
    expect(before.current).toBeNull();
    expect(before.upcoming).toEqual({ startTick: 19 * TICKS_PER_HOUR, endTick: 20 * TICKS_PER_HOUR, kind: 'venue' });

    const inside = world(19 * TICKS_PER_HOUR, { entities: [innkeeper], buildings: [tavern] });
    expect(getHumanActivityProjection(inside, innkeeper).schedule.label).toBe('Individual venue shift · 19:00–20:00');
    expect(resolveShift(inside, innkeeper, tavern).current).toEqual({
      startTick: 19 * TICKS_PER_HOUR,
      endTick: 20 * TICKS_PER_HOUR,
      kind: 'venue',
    });
  });

  it('gives a doctor the actual hospital window and the next midnight shift, not ordinary hours', () => {
    const ward = building(42, BuildingType.Hospital, { occupants: [1, 2, 3, 4, 5] });
    const doctors = [1, 2, 3, 4, 5].map((id) => settler(id, {
      job: JobType.Doctor,
      workerBuildingId: ward.id,
    }));
    const nightDoctorId = hospitalDoctorRoster(world(TICKS_PER_DAY, { entities: doctors, buildings: [ward] }), ward)[0].doctorId;
    const doctor = doctors.find((settlerEntity) => settlerEntity.id === nightDoctorId)!;

    const beforeMidnight = world(23 * TICKS_PER_HOUR, { entities: doctors, buildings: [ward] });
    const before = resolveShift(beforeMidnight, doctor, ward, true);
    expect(before.current).toBeNull();
    expect(before.upcoming).toEqual({
      startTick: TICKS_PER_DAY,
      endTick: TICKS_PER_DAY + 8 * TICKS_PER_HOUR,
      kind: 'hospital',
    });

    const midnight = world(TICKS_PER_DAY, { entities: doctors, buildings: [ward] });
    const active = resolveShift(midnight, doctor, ward);
    expect(active.current).toEqual({
      startTick: TICKS_PER_DAY,
      endTick: TICKS_PER_DAY + 8 * TICKS_PER_HOUR,
      kind: 'hospital',
    });
  });

  it('keeps the prior-night prison watch current across the weekly midnight rotation', () => {
    const crew = [11, 22, 33];
    const prison = building(7, BuildingType.Prison, { occupants: crew });
    const guards = crew.map((id) => settler(id, { job: JobType.PrisonGuard, workerBuildingId: prison.id }));
    const nightGuardId = prisonRoster(crew, 6 * TICKS_PER_DAY).find((entry) => entry.shift.key === 'night')!.guardId!;
    const nightGuard = guards.find((guard) => guard.id === nightGuardId)!;

    const sundayNight = world(6 * TICKS_PER_DAY + 23 * TICKS_PER_HOUR, { entities: guards, buildings: [prison] });
    const first = resolveShift(sundayNight, nightGuard, prison);
    expect(first.current).toEqual({
      startTick: 6 * TICKS_PER_DAY + 23 * TICKS_PER_HOUR,
      endTick: 7 * TICKS_PER_DAY + 8 * TICKS_PER_HOUR,
      kind: 'prison',
    });

    const mondayMidnight = world(7 * TICKS_PER_DAY, { entities: guards, buildings: [prison] });
    expect(resolveShift(mondayMidnight, nightGuard, prison).current).toEqual(first.current);
    expect(getHumanActivityProjection(mondayMidnight, nightGuard).schedule.label).toBe('Prison watch · 23:00–08:00');
  });

  it('shows the actual duty interval in the inspector instead of the ordinary schedule', () => {
    const ward = building(42, BuildingType.Hospital, { occupants: [1, 2, 3, 4, 5] });
    const house = building(43, BuildingType.House);
    const access = buildingAccessPoint(ward);
    const doctors = [1, 2, 3, 4, 5].map((id) => settler(id, {
      job: JobType.Doctor,
      workerBuildingId: ward.id,
      residenceBuildingId: house.id,
      indoorBuildingId: ward.id,
      x: access.x,
      y: access.y,
    }));
    const midnight = world(TICKS_PER_DAY, { entities: doctors, buildings: [ward, house] });
    reconcileHospitalDutyPlan(midnight, ward);
    const dayDoctorId = hospitalDoctorRoster(midnight, ward)[1].doctorId;
    const doctor = doctors.find((settlerEntity) => settlerEntity.id === dayDoctorId)!;
    const state = world(TICKS_PER_DAY + 10 * TICKS_PER_HOUR, { entities: doctors, buildings: [ward, house] });

    const projection = getHumanActivityProjection(state, doctor);
    expect(projection.schedule).toMatchObject({
      label: 'Hospital shift · 08:00–16:00',
      startHour: 8,
      endHour: 16,
      onShift: true,
    });
    const inspector = renderToStaticMarkup(createElement(SelectedEntityPanel, { entity: doctor, allEntities: doctors, state }));
    expect(inspector).toContain('Hospital shift · 08:00–16:00 · on shift');
  });
});
