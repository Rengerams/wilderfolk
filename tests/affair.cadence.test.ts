/**
 * Affair cadence: movement and visual feedback cannot advance the relationship.
 * The hourly encounter owner alone progresses and establishes a verified pair.
 */
import { genomeFrom } from './helpers/genome';
import { evaluateAptitudeInfluence } from '../src/game/personality/traitEvaluation';
import { personDayRoll } from '../src/game/simRng';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { BuildingType, EntityType, Season, WeatherType } from '../src/game/gameTypes';
import type { Entity, WorldState } from '../src/game/gameTypes';
import { gameTick } from '../src/game/gameTick';
import { createBuilding } from '../src/game/worldGen';
import { getPendingAffairs, isAffairEncounterTick, selectPendingAffairMeeting, isValidAffairTarget, reconcileAffairPartner, tryHourlyAffairEncounter } from '../src/game/simulation/humanRelationships';

import { TICKS_PER_DAY, TICKS_PER_HOUR } from '../src/game/dayCycleClock';
import { collectSimulationInvariantErrors } from '../src/game/simulation/simulationInvariants';
import {
  flushRelationshipDiagnostics,
  resetRelationshipDiagnostics,
  setRelationshipDiagnosticsEnabled,
} from '../src/game/relationshipDiagnostics';

function human(id: number, overrides: Partial<Entity> = {}): Entity {
  return {
    id,
    type: EntityType.Human,
    x: 10,
    y: 10,
    energy: 0,
    maxEnergy: 0,
    needs: { nutrition: 80, rest: 85, stamina: 100 },
    age: 30,
    birthYear: 0,
    birthMonth: 0,
    birthDay: 0,
    alive: true,
    size: 10,
    speed: 2,
    vx: 0,
    vy: 0,
    flash: 0,
    animFrame: 0,
    spriteAngle: 0,
    childrenIds: [],
    generation: 0,
    isJuvenile: false,
    job: undefined,
    ...overrides,
  } as Entity;
}

function makeState(entities: Entity[], buildings: WorldState['buildings'] = []): WorldState {
  return {
    entities,
    buildings,
    tick: 0,
    paused: false,
    speed: 1,
    width: 400,
    height: 300,
    resources: { wood: 500, stone: 500, food: 500, gold: 500, iron: 0 },
    storageMax: { wood: 1000, stone: 1000, food: 1000, gold: 1000, iron: 300 },
    season: Season.Spring,
    weather: WeatherType.Clear,
    year: 0,
    dayInYear: 0,
    notifications: [],
    bigNews: [],
    floatingTexts: [],
    deathParticles: [],
    nextFloatingTextId: 1,
    nextBuildingId: 100,
    nextEntityId: 100,
    eventLog: [],
    screenShakeImpulse: 0,
    totalBuildingsCompleted: 0,
    humanPopulation: 0,
    maxHumanPopulation: 0,
    workingSettlers: 0,
    idleSettlers: 0,
    villageName: 'Affairville',
    villageReputation: 50,
    challenges: [],
    autoSave: false,
    wildlifeCounts: {
      grass: 0, rabbits: 0, deer: 0, wolves: 0, foxes: 0, werewolves: 0, wildkin: 0, trees: 0,
    },
    foodSpoilageRate: 0,
    biodiversityIndex: 100,
    pollutionLevel: 0,
    disasters: [],
    tradeRoutes: [],
    eventsThisYear: [],
    worldMap: null,
    yearlyStats: [],
    lifetimeStats: {},
    rivalSettlements: [],
    pendingDiplomacyEvents: [],
    pendingRaidEvents: [],
    pendingOutgoingRaidEvents: [],
    ecoHealthYearsAbove80: 0,
    villageLeaderId: null,
    leaderSinceYear: 0,
    lastElectionYear: -1,
    pendingElectionYear: null,
    electionBuildupNotifiedYear: null,
    electionCeremony: null,
    researchNodes: [],
    unlockedTechs: [],
    activeResearch: null,
    researchProgress: 0,
  } as unknown as WorldState;
}

/** A married woman at 95 tryst progress + distant husband + single paramour at her side. */
function affairFixture(): { wife: Entity; husband: Entity; paramour: Entity; state: WorldState } {
  const wife = human(1, {
    gender: 'female',
    relationshipStatus: 'married',
    partnerId: 2,
    affairCandidates: { 3: { progress: 95, lastEncounterDay: 0 } },
    x: 10,
    y: 10,
  });
  const husband = human(2, { gender: 'male', x: 100, y: 100 });
  const paramour = human(3, { gender: 'male', relationshipStatus: 'single', affairCandidates: { 1: { progress: 95, lastEncounterDay: 0 } }, x: 12, y: 10 });
  return { wife, husband, paramour, state: makeState([wife, husband, paramour]) };
}

beforeEach(() => {
  setRelationshipDiagnosticsEnabled(true);
  resetRelationshipDiagnostics();
});

afterAll(() => {
  vi.restoreAllMocks();
});

describe('affair cadence (Objective 9)', () => {
  it.each(['single', 'married'] as const)('continues a first approach between searches (%s)', status => {
    const { wife, husband, paramour, state } = affairFixture();
    wife.relationshipStatus = status;
    if (status === 'single') wife.partnerId = undefined;
    wife.affairCandidates = paramour.affairCandidates = undefined;
    wife.x = 100;
    wife.y = paramour.y = 120;
    paramour.x = 160;
    husband.x = 340;
    state.entities = [paramour, wife, husband];
    state.tick = 14 * TICKS_PER_HOUR - 2;
    gameTick(state);
    expect(wife.romanticApproachId).toBe(paramour.id);
    const firstX = wife.x;
    gameTick(state);
    expect(wife.romanticApproachId).toBe(paramour.id);
    expect(wife.x).toBeGreaterThan(firstX);
    expect(wife.affairCandidates).toBeUndefined();
    expect(wife.courtshipPartnerId).toBeUndefined();
    paramour.prisonBuildingId = 99;
    gameTick(state);
    expect(wife.romanticApproachId).toBeUndefined();
  });

  it('uses bounded romantic temptation at the real hourly encounter without bypassing contact', () => {
    const tempted = genomeFrom({ riskTaking: 98, initiative: 95, discipline: 5, cooperation: 5 });
    const restrained = genomeFrom({ riskTaking: 5, initiative: 5, discipline: 98, cooperation: 95 });
    const low = 0.1 * evaluateAptitudeInfluence({ genomeV2: restrained }, 'romanticTemptation').factor;
    const high = 0.1 * evaluateAptitudeInfluence({ genomeV2: tempted }, 'romanticTemptation').factor;
    expect(high).toBeGreaterThan(low);
    const day = Array.from({ length: 5000 }, (_, d) => d).find(d => {
      const roll = personDayRoll(1, d * TICKS_PER_DAY, 6118);
      return roll >= low && roll < high;
    })!;
    expect(day).toBeDefined();
    for (const [genome, expected] of [[tempted, true], [restrained, false]] as const) {
      const { state, wife, husband, paramour } = affairFixture();
      wife.genomeV2 = paramour.genomeV2 = genome;
      wife.affairCandidates![3].lastEncounterDay = day;
      paramour.affairCandidates![1].lastEncounterDay = day;
      state.tick = day * TICKS_PER_DAY + 19 * TICKS_PER_HOUR - 1;
      tryHourlyAffairEncounter(state, wife, new Map(state.entities.map(p => [p.id, p])), [], new Map(), 0, 18,
        undefined, [husband, paramour], 400, 300);
      expect(wife.affairPartnerId === paramour.id || (wife.affairCandidates?.[3]?.progress ?? 0) > 95).toBe(expected);
    }
  });

  it('can establish at a later off-duty contact in the same day after an earlier blocked opportunity', () => {
    const { state, wife, husband, paramour } = affairFixture();
    const byId = new Map(state.entities.map(person => [person.id, person]));
    let later = 0;
    for (let day = 0; day < 2000 && !later; day++) {
      const tick = day * TICKS_PER_DAY + 19 * TICKS_PER_HOUR + TICKS_PER_HOUR - wife.id;
      if (personDayRoll(wife.id, tick, 6119) < 0.01) later = tick;
    }
    expect(later).toBeGreaterThan(0);
    const day = Math.floor(later / TICKS_PER_DAY);
    wife.affairCandidates![3].lastEncounterDay = day;
    paramour.affairCandidates![1].lastEncounterDay = day;
    state.tick = later - TICKS_PER_HOUR;
    expect(isAffairEncounterTick(wife.id, state.tick)).toBe(true);
    tryHourlyAffairEncounter(state, wife, byId, [], new Map(), 0, 18, undefined,
      [husband, paramour], 400, 300, () => false);
    expect(wife.affairPartnerId).toBeUndefined();
    state.tick = later;
    expect(isAffairEncounterTick(wife.id, state.tick)).toBe(true);
    tryHourlyAffairEncounter(state, wife, byId, [], new Map(), 0, 19, undefined,
      [husband, paramour], 400, 300, () => true);
    expect(wife.affairPartnerId).toBe(paramour.id);
    expect(paramour.affairPartnerId).toBe(wife.id);
  });

  it('realtime pursuit between hourly encounter pulses never advances or establishes a pair', () => {
    const { state, wife, paramour } = affairFixture();
    // Begin immediately after settler 1's staggered pulse; the next is a full hour away.
    state.tick = 19 * TICKS_PER_HOUR - 1;
    paramour.x = 170; // outside the old 75-unit search but within known-candidate pursuit
    const initialWife = structuredClone(wife.affairCandidates);
    const initialParamour = structuredClone(paramour.affairCandidates);
    const byId = new Map(state.entities.map(person => [person.id, person]));
    for (let t = 0; t < 5; t++) {
      expect(selectPendingAffairMeeting(wife, byId, state.tick + t, () => true)).toBe(paramour);
    }
    expect(wife.affairCandidates).toEqual(initialWife);
    expect(paramour.affairCandidates).toEqual(initialParamour);
    let ticked = state;
    for (let t = 1; t < TICKS_PER_HOUR; t++) ticked = gameTick(ticked);

    const wifeAfter = ticked.entities.find((e) => e.id === 1)!;
    const paramourAfter = ticked.entities.find((e) => e.id === 3)!;
    expect(wifeAfter.affairPartnerId).toBeUndefined();
    expect(paramourAfter.affairPartnerId).toBeUndefined();
    expect(wifeAfter.affairCandidates).toEqual(initialWife);
    expect(paramourAfter.affairCandidates).toEqual(initialParamour);
    const snap = flushRelationshipDiagnostics(ticked.tick, 0, 0)!;
    expect(snap.affairChecks).toBe(0);
    expect(snap.affairProgressGains).toBe(0);
    expect(snap.affairsEstablished).toBe(0);
    expect(ticked.entities.some((e) => e.prisonBuildingId != null)).toBe(false);
    expect(ticked.villageReputation).toBe(50);
    expect(ticked.eventLog.some((l) => l.type === 'scandal')).toBe(false);
    expect(collectSimulationInvariantErrors(ticked)).toEqual([]);
  });

  it('establishes from the married participant even if the single paramour has the lower ID', () => {
    const married = human(8, {
      gender: 'female', relationshipStatus: 'married', partnerId: 7,
      affairCandidates: { 2: { progress: 95, lastEncounterDay: 0 } }, x: 10, y: 10,
    });
    const spouse = human(7, { gender: 'male', x: 200, y: 200 });
    const single = human(2, {
      gender: 'male', relationshipStatus: 'single',
      affairCandidates: { 8: { progress: 95, lastEncounterDay: 0 } }, x: 12, y: 10,
    });
    const state = makeState([married, spouse, single]);
    const entityById = new Map(state.entities.map((entity) => [entity.id, entity]));
    let day = 1;
    while (day <= 20_000 && personDayRoll(married.id, day * TICKS_PER_DAY, 6118) >= 0.001) day++;
    expect(day).toBeLessThanOrEqual(20_000);
    state.tick = day * TICKS_PER_DAY + 18 * TICKS_PER_HOUR + (TICKS_PER_HOUR - married.id % TICKS_PER_HOUR) % TICKS_PER_HOUR;
    married.affairCandidates![2].lastEncounterDay = day;
    single.affairCandidates![8].lastEncounterDay = day;

    tryHourlyAffairEncounter(state, married, entityById, state.buildings,
      new Map(), 0, 18, undefined, [spouse, single], 400, 300);

    expect(married.affairPartnerId).toBe(single.id);
    expect(single.affairPartnerId).toBe(married.id);
    expect(married.affairCandidateId).toBeUndefined();
    expect(single.affairCandidateId).toBeUndefined();
  });

  it('hourly owner is the sole establisher (deterministic unit)', () => {
    const { wife, husband, paramour, state } = affairFixture();
    const entityById = new Map([[wife.id, wife], [husband.id, husband], [paramour.id, paramour]]);

    // Pick a deterministic passing roll for the 18:00 encounter hour.
    const tickOnDay = (day: number): number => day * TICKS_PER_DAY + 19 * TICKS_PER_HOUR - 1;
    let day = 1;
    while (day <= 5000 && personDayRoll(wife.id, tickOnDay(day), 6118) >= 0.001) day++;
    state.tick = tickOnDay(day);
    wife.affairCandidates![3].lastEncounterDay = day;
    paramour.affairCandidates![1].lastEncounterDay = day;

    tryHourlyAffairEncounter(
      state,
      wife,
      entityById,
      state.buildings,
      new Map(),
      0, // no church
      18, // social hour
      undefined,
      [husband, paramour],
      400,
      300,
    );
    vi.restoreAllMocks();

    expect(wife.affairCandidateId).toBeUndefined();
    expect(paramour.affairCandidateId).toBeUndefined();
    expect(wife.affairPartnerId).toBe(3);
    expect(paramour.affairPartnerId).toBe(1);
    expect(wife.affairProgress).toBe(100);
    expect(paramour.affairProgress).toBe(100);

    const snap = flushRelationshipDiagnostics(100, 1, 0)!;
    expect(snap.affairsEstablished).toBe(1);
    expect(snap.scandalExposures).toBe(0);
  });
});

describe('hourly contact and witnessed discovery', () => {
  it('continues a known nearby interest twice on the same day instead of restarting with a closer stranger', () => {
    const { wife, husband, paramour, state } = affairFixture();
    const stranger = human(4, { gender: 'male', relationshipStatus: 'single', x: 11, y: 10 });
    state.entities.push(stranger);
    const byId = new Map(state.entities.map(person => [person.id, person]));
    let day = 1;
    while (day < 10000 && (personDayRoll(wife.id, day * TICKS_PER_DAY, 6118) >= 0.02
      || personDayRoll(wife.id, day * TICKS_PER_DAY, 6119) >= 0.02)) day++;
    expect(day).toBeLessThan(10000);
    wife.affairCandidates![3] = { progress: 10, lastEncounterDay: day };
    paramour.affairCandidates![1] = { progress: 10, lastEncounterDay: day };
    let previous = 10;
    for (const hour of [18, 19]) {
      state.tick = day * TICKS_PER_DAY + (hour + 1) * TICKS_PER_HOUR - 1;
      tryHourlyAffairEncounter(state, wife, byId, [], new Map(), 0, hour, undefined,
        [husband, paramour, stranger], 400, 300);
      const progress = wife.affairCandidates?.[3]?.progress ?? 0;
      expect(progress).toBeGreaterThan(previous);
      expect(paramour.affairCandidates?.[1]?.progress).toBe(progress);
      expect(wife.affairCandidates?.[4]).toBeUndefined();
      previous = progress;
      state.tick++;
      tryHourlyAffairEncounter(state, wife, byId, [], new Map(), 0, hour, undefined,
        [husband, paramour, stranger], 400, 300);
      expect(wife.affairCandidates?.[3]?.progress).toBe(previous);
    }
  });

  it('does not progress a known interest merely because the pair is within the old 95-unit radius', () => {
    const { wife, husband, paramour, state } = affairFixture();
    paramour.x = 65;
    let day = 1;
    while (day < 5000 && personDayRoll(wife.id, day * TICKS_PER_DAY, 6118) >= 0.01) day++;
    expect(day).toBeLessThan(5000);
    wife.affairCandidates![3].lastEncounterDay = day;
    paramour.affairCandidates![1].lastEncounterDay = day;
    state.tick = day * TICKS_PER_DAY + 19 * TICKS_PER_HOUR - 1;
    tryHourlyAffairEncounter(state, wife, new Map(state.entities.map(p => [p.id, p])), [], new Map(), 0, 18,
      undefined, [husband, paramour], 400, 300);
    expect(wife.affairCandidates?.[3]?.progress).toBe(95);
    expect(wife.affairPartnerId).toBeUndefined();
  });

  it('continues pending pursuit when both lovers are near a home but still apart', () => {
    const { wife, husband, paramour, state } = affairFixture();
    const home = createBuilding(BuildingType.House, 100, 100, 10);
    home.completed = true;
    home.width = 12;
    home.height = 12;
    paramour.residenceBuildingId = home.id;
    state.buildings = [home];
    wife.x = 82;
    wife.y = 100;
    paramour.x = 118;
    paramour.y = 100;
    husband.x = 220;
    husband.y = 200;
    state.tick = 14 * TICKS_PER_HOUR + 1;
    const before = wife.x;
    const ticked = gameTick(state);
    const after = ticked.entities.find(p => p.id === wife.id)!;
    expect(after.x).toBeGreaterThan(before);
    expect(after.affairPartnerId).toBeUndefined();
  });

  it.each([true, false])('observes an established overnight tryst without starting pursuit (spouse nearby=%s)', (nearby) => {
    const { wife, husband, paramour, state } = affairFixture();
    const home = createBuilding(BuildingType.House, 100, 100, 10);
    home.completed = true;
    const maritalHome = createBuilding(BuildingType.House, 320, 220, 11);
    maritalHome.completed = true;
    state.buildings = [home, maritalHome];
    husband.relationshipStatus = 'married';
    husband.partnerId = wife.id;
    wife.residenceBuildingId = maritalHome.id;
    husband.residenceBuildingId = maritalHome.id;
    paramour.residenceBuildingId = home.id;
    wife.x = paramour.x = 100;
    wife.y = paramour.y = 120;
    wife.indoorBuildingId = paramour.indoorBuildingId = home.id;
    husband.x = nearby ? 145 : 200;
    husband.y = nearby ? 120 : 200;
    wife.affairPartnerId = paramour.id;
    paramour.affairPartnerId = wife.id;
    wife.affairProgress = paramour.affairProgress = 100;
    state.tick = 23 * TICKS_PER_HOUR + 1;
    const ticked = gameTick(state);
    const wifeAfter = ticked.entities.find(p => p.id === wife.id)!;
    expect(ticked.eventLog.filter(e => e.type === 'scandal' && e.message.includes('was caught with')))
      .toHaveLength(nearby ? 1 : 0);
    expect(ticked.eventLog.filter(e => e.type === 'divorce')).toHaveLength(nearby ? 1 : 0);
    expect(wifeAfter.affairPartnerId).toBe(nearby ? undefined : paramour.id);
  });

  it('a spouse close enough to block pursuit still catches an established pair in a real tick', () => {
    const { wife, husband, paramour, state } = affairFixture();
    husband.relationshipStatus = 'married';
    husband.partnerId = wife.id;
    husband.x = 15;
    husband.y = 10;
    wife.affairPartnerId = paramour.id;
    paramour.affairPartnerId = wife.id;
    wife.affairProgress = 100;
    paramour.affairProgress = 100;
    state.tick = 14 * TICKS_PER_HOUR + 1;
    const ticked = gameTick(state);
    const wifeAfter = ticked.entities.find(p => p.id === wife.id)!;
    const husbandAfter = ticked.entities.find(p => p.id === husband.id)!;
    expect(wifeAfter.partnerId).toBeUndefined();
    expect(husbandAfter.partnerId).toBeUndefined();
    expect(wifeAfter.affairPartnerId).toBeUndefined();
    expect(ticked.eventLog.filter(e => e.type === 'divorce')).toHaveLength(1);
    expect(ticked.eventLog.filter(e => e.type === 'scandal' && e.message.includes('was caught with'))).toHaveLength(1);
  });
});

describe('affair progress belongs to a verified pair', () => {
  it('clears legacy unbound progress instead of transferring 100% to a new lover', () => {
    const single = human(3, {
      gender: 'female', relationshipStatus: 'single',
      affairProgress: 100, courtshipPartnerId: 4, courtshipProgress: 47,
    });
    const married = human(1, {
      gender: 'male', relationshipStatus: 'married', partnerId: 2,
      affairProgress: 100,
    });
    // The unrelated courtship must actually exist on both sides; a missing settler is a stale focus.
    const suitor = human(4, {
      gender: 'male', relationshipStatus: 'single',
      courtshipPartnerId: single.id, courtshipProgress: 47,
    });
    const people = new Map([[single.id, single], [married.id, married], [suitor.id, suitor]]);
    reconcileAffairPartner(single, people);
    reconcileAffairPartner(married, people);
    reconcileAffairPartner(suitor, people);
    expect(single.affairPartnerId).toBeUndefined();
    expect(single.affairProgress).toBe(0);
    expect(single.courtshipPartnerId).toBe(4);
    expect(single.courtshipProgress).toBe(47);
    expect(suitor.courtshipPartnerId).toBe(single.id);
    expect(suitor.courtshipProgress).toBe(47);
    expect(married.affairProgress).toBe(0);
    expect(single.affairCandidates).toEqual({ 4: { progress: 47, lastEncounterDay: 0 } });
    expect(suitor.affairCandidates).toEqual({ 3: { progress: 47, lastEncounterDay: 0 } });
    expect(married.affairCandidates).toBeUndefined();
  });

  it('removes a legacy courtship focus whose partner is missing without transferring unbound progress', () => {
    const single = human(3, {
      gender: 'female', relationshipStatus: 'single',
      affairProgress: 100, courtshipPartnerId: 4, courtshipProgress: 47,
    });
    const people = new Map([[single.id, single]]);
    reconcileAffairPartner(single, people);
    expect(single.affairProgress).toBe(0);
    expect(single.affairPartnerId).toBeUndefined();
    expect(single.affairCandidates).toBeUndefined();
    expect(single.courtshipPartnerId).toBeUndefined();
    expect(single.courtshipProgress).toBe(0);
  });

  it('keeps a mutual romantic candidate even when the single has another courtship focus', () => {
    const married = human(8, {
      gender: 'female', relationshipStatus: 'married', partnerId: 6,
      affairCandidateId: 2, affairProgress: 32,
    });
    const single = human(2, {
      gender: 'male', relationshipStatus: 'single',
      affairCandidateId: 8, affairProgress: 32,
    });
    const people = new Map([[married.id, married], [single.id, single]]);
    reconcileAffairPartner(married, people);
    reconcileAffairPartner(single, people);
    expect(married.affairCandidates?.[2]?.progress).toBe(32);
    expect(single.affairCandidates?.[8]?.progress).toBe(32);
    expect(married.affairCandidateId).toBeUndefined();
    expect(single.affairCandidateId).toBeUndefined();
    expect(isValidAffairTarget(married, single, 0)).toBe(true);
    single.courtshipPartnerId = 9;
    expect(isValidAffairTarget(married, single, 0)).toBe(true);
    reconcileAffairPartner(single, people);
    reconcileAffairPartner(married, people);
    expect(single.affairCandidates?.[8]?.progress).toBe(32);
    expect(married.affairCandidates?.[2]?.progress).toBe(32);
  });

  it.each([false, true])('consumes both legacy sides on the first call and is idempotent (reverse=%s)', (reverse) => {
    const married = human(8, { gender: 'female', relationshipStatus: 'married', partnerId: 6,
      affairCandidateId: 2, affairProgress: 32 });
    const single = human(2, { gender: 'male', relationshipStatus: 'single',
      affairCandidateId: 8, affairProgress: 47 });
    const people = new Map([[married.id, married], [single.id, single]]);
    const order = reverse ? [single, married] : [married, single];
    reconcileAffairPartner(order[0], people, 3 * TICKS_PER_DAY);
    const entry = { progress: 32, lastEncounterDay: 3 };
    expect(married.affairCandidates).toEqual({ 2: entry });
    expect(single.affairCandidates).toEqual({ 8: entry });
    for (const person of order) {
      expect(person.affairCandidateId).toBeUndefined();
      expect(person.affairProgress).toBe(0);
    }
    const snapshot = structuredClone(order);
    for (let round = 0; round < 3; round++) {
      for (const person of [...order].reverse()) reconcileAffairPartner(person, people, (4 + round) * TICKS_PER_DAY);
      expect(order).toEqual(snapshot);
    }
  });

  it.each([false, true])('discards one-sided legacy progress regardless of reconciliation order (reverse=%s)', (reverse) => {
    const married = human(8, { gender: 'female', relationshipStatus: 'married', partnerId: 6,
      affairCandidateId: 2, affairProgress: 99 });
    const single = human(2, { gender: 'male', relationshipStatus: 'single', affairProgress: 100 });
    const people = new Map([[married.id, married], [single.id, single]]);
    const order = reverse ? [single, married] : [married, single];
    for (const person of order) reconcileAffairPartner(person, people);
    for (const person of order) {
      expect(person.affairCandidateId).toBeUndefined();
      expect(person.affairCandidates).toBeUndefined();
      expect(person.affairProgress).toBe(0);
      expect(person.affairPartnerId).toBeUndefined();
    }
  });

  it('discards both invalid reciprocal legacy links immediately, preserving any established scalar', () => {
    const married = human(8, { gender: 'female', relationshipStatus: 'married', partnerId: 6,
      affairCandidateId: 2, affairProgress: 99 });
    const single = human(2, { gender: 'male', relationshipStatus: 'single',
      affairCandidateId: 8, affairPartnerId: 4, affairProgress: 100 });
    const lover = human(4, { gender: 'female', relationshipStatus: 'married', affairPartnerId: 2, affairProgress: 100 });
    const people = new Map([[married.id, married], [single.id, single], [lover.id, lover]]);
    reconcileAffairPartner(married, people);
    expect(married.affairCandidateId).toBeUndefined();
    expect(married.affairProgress).toBe(0);
    expect(married.affairCandidates).toBeUndefined();
    expect(single.affairCandidateId).toBeUndefined();
    expect(single.affairPartnerId).toBe(4);
    expect(single.affairProgress).toBe(100);
    expect(single.affairCandidates).toBeUndefined();
  });

  it('does not refresh or overwrite an already migrated reciprocal map with stale legacy scalars', () => {
    const { wife, paramour, state } = affairFixture();
    wife.affairCandidateId = paramour.id;
    paramour.affairCandidateId = wife.id;
    wife.affairProgress = 100;
    paramour.affairProgress = 100;
    const byId = new Map(state.entities.map(person => [person.id, person]));
    reconcileAffairPartner(paramour, byId, 5 * TICKS_PER_DAY);
    expect(wife.affairCandidates).toEqual({ 3: { progress: 95, lastEncounterDay: 0 } });
    expect(paramour.affairCandidates).toEqual({ 1: { progress: 95, lastEncounterDay: 0 } });
    expect(wife.affairCandidateId).toBeUndefined();
    expect(paramour.affairCandidateId).toBeUndefined();
    expect(wife.affairProgress).toBe(0);
    expect(paramour.affairProgress).toBe(0);
  });

  it('retires pending progress when the candidates become spouses', () => {
    const married = human(8, {
      gender: 'female', relationshipStatus: 'married', partnerId: 2,
      affairCandidateId: 2, affairProgress: 99,
    });
    const former = human(2, {
      gender: 'male', relationshipStatus: 'married', partnerId: 8,
      affairCandidateId: 8, affairProgress: 99,
    });
    const people = new Map([[married.id, married], [former.id, former]]);
    reconcileAffairPartner(married, people);
    reconcileAffairPartner(former, people);
    expect(married.affairCandidateId).toBeUndefined();
    expect(former.affairCandidateId).toBeUndefined();
    expect(married.affairProgress).toBe(0);
    expect(former.affairProgress).toBe(0);
  });

  it('does not assign a completed affair to the wrong candidate when one person changes partners', () => {
    const married = human(8, {
      gender: 'female', relationshipStatus: 'married', partnerId: 6,
      affairCandidateId: 2, affairProgress: 99,
    });
    const former = human(2, { gender: 'male', relationshipStatus: 'single', affairCandidateId: 8, affairProgress: 99 });
    const next = human(3, { gender: 'male', relationshipStatus: 'single' });
    const people = new Map([[married.id, married], [former.id, former], [next.id, next]]);
    // Pending interest is not an exclusive established affair.
    expect(isValidAffairTarget(married, next, 0)).toBe(true);
    former.affairCandidateId = undefined;
    reconcileAffairPartner(married, people);
    expect(married.affairCandidateId).toBeUndefined();
    expect(married.affairProgress).toBe(0);
    expect(isValidAffairTarget(married, next, 0)).toBe(true);
  });
});


describe('nonexclusive pending affairs', () => {
  it('keeps independent reciprocal candidates and expires only the stale pair', () => {
    const married = human(1, { gender: 'female', relationshipStatus: 'married', partnerId: 9,
      affairCandidates: { 2: { progress: 10, lastEncounterDay: 0 }, 3: { progress: 70, lastEncounterDay: 20 } } });
    const first = human(2, { gender: 'male', relationshipStatus: 'single',
      affairCandidates: { 1: { progress: 10, lastEncounterDay: 0 } } });
    const second = human(3, { gender: 'male', relationshipStatus: 'single',
      affairCandidates: { 1: { progress: 70, lastEncounterDay: 20 } } });
    const people = [married, first, second];
    const byId = new Map(people.map(person => [person.id, person]));
    expect(getPendingAffairs(married, people, 0).map(p => p.person.id)).toEqual([3, 2]);
    expect(selectPendingAffairMeeting(married, byId, 0, person => person.id === 3)).toBe(second);
    reconcileAffairPartner(married, byId, 20 * TICKS_PER_DAY);
    expect(first.affairCandidates).toBeUndefined();
    expect(married.affairCandidates?.[first.id]).toBeUndefined();
    expect(married.affairCandidates).toEqual({ 3: { progress: 70, lastEncounterDay: 20 } });
    expect(second.affairCandidates).toEqual({ 1: { progress: 70, lastEncounterDay: 20 } });
    expect(getPendingAffairs(married, people, 20 * TICKS_PER_DAY).map(p => p.progress)).toEqual([70]);
  });

  it('a real successful encounter with a different candidate keeps the first pair intact', () => {
    const { wife, husband, paramour, state } = affairFixture();
    const next = human(4, { gender: 'male', relationshipStatus: 'single', x: 11, y: 10 });
    let day = 1;
    while (day <= 20_000 && personDayRoll(wife.id, day * TICKS_PER_DAY, 6118) >= 0.001) day++;
    expect(day).toBeLessThanOrEqual(20_000);
    wife.affairCandidates![3].lastEncounterDay = day;
    paramour.affairCandidates![1].lastEncounterDay = day;
    state.tick = day * TICKS_PER_DAY + 19 * TICKS_PER_HOUR - 1;
    state.entities.push(next);
    const byId = new Map(state.entities.map(person => [person.id, person]));
    tryHourlyAffairEncounter(state, wife, byId, [], new Map(), 0, 18, undefined,
      [husband, paramour, next], 400, 300, person => person.id === next.id);
    expect(wife.affairCandidates?.[3]?.progress).toBe(95);
    expect(wife.affairCandidates?.[4]?.progress).toBeGreaterThan(0);
    expect(wife.affairCandidates?.[4]).toEqual(next.affairCandidates?.[1]);
    expect(wife.affairPartnerId).toBeUndefined();
  });
});
