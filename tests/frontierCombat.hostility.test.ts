/**
 * Player-initiated hostility (`provokeRival`): a friendly neighbour can be made tense and then
 * raided, so the player-controlled camp never locks itself out of attacking.
 */
import { describe, expect, it } from 'vitest';
import { BuildingType, EntityType, JobType } from '../src/game/gameTypes';
import type { Building, Entity, RaidEvent, RivalSettlement, WorldState } from '../src/game/gameTypes';
import { applyWorkerCommand, WORKER_CMD_PROTO } from '../src/game/simWorker/commands';
import {
  canLaunchRaidOnRival,
  canProvokeRival,
  getCombatPreview,
  getOutgoingRaidStatus,
  getRaidParticipants,
  respondToRaidEvent,
  tickPendingRaidEvents,
  applyTruceToRival,
  cancelPendingOutgoingRaidsForRival,
  resolveRaidVictory,
  getRaidLootScale,
  getRaidGrowthScale,
  RAID_GROWTH_BASE_ADULTS,
  RAID_LOOT_MAX_SCALE,
  provokeRival,
  launchRaidOnRival,
  respondToOutgoingRaidEvent,
  tickPendingOutgoingRaidEvents,
  getOutgoingRaidCasualtyLimit,
  raiseRaidLootToFloor,
  maybeQueueRaid,
} from '../src/game/frontierCombat';
import { tickRivalSettlements } from '../src/game/rivalEvents';
import { createRivalProfile } from '../src/game/rivalProfiles';
import { setSimSeed } from '../src/game/simRng';
import { DAYS_PER_YEAR, TICKS_PER_DAY, TICKS_PER_HOUR } from '../src/game/dayCycle';

const CAMP_X = 600;
const CAMP_Y = 450;

function human(id: number): Entity {
  return {
    id,
    type: EntityType.Human,
    x: CAMP_X,
    y: CAMP_Y,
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
    job: JobType.Soldier,
    name: `Settler${id}`,
    maxAge: 90,
    reproductionCooldown: 0,
  } as Entity;
}

function house(id: number): Building {
  return {
    id,
    type: BuildingType.House,
    x: 200,
    y: 200,
    width: 30,
    height: 30,
    occupants: [],
    level: 1,
    constructionProgress: 100,
    completed: true,
    health: 100,
    maxHealth: 100,
    spriteScale: 1,
    buildAnimTimer: 0,
  } as Building;
}

function rival(overrides: Partial<RivalSettlement> = {}): RivalSettlement {
  return {
    id: 'rival_oakcrossing',
    name: 'OakCrossing',
    campX: 900,
    campY: 700,
    population: 5,
    relationship: 'friendly',
    foundedYear: 1,
    daysUntilAction: 12,
    raidCooldownDays: 0,
    peaceTreatyDays: 0,
    ...overrides,
  };
}

/** Twelve armed adults, a stocked larder and a completed house — nothing but relations blocks the raid. */
function village(rivals: RivalSettlement[] = [rival()]): WorldState {
  return {
    tick: 0,
    width: 1200,
    height: 900,
    entities: Array.from({ length: 12 }, (_, index) => human(index + 1)),
    buildings: [house(1)],
    humanPopulation: 12,
    resources: { wood: 500, stone: 500, food: 500, gold: 500, iron: 30 },
    unlockedTechs: ['defense_2'],
    villageReputation: 40,
    villageName: 'Rivertown',
    rivalSettlements: rivals,
    pendingRaidEvents: [],
    pendingOutgoingRaidEvents: [],
    floatingTexts: [],
    nextFloatingTextId: 1,
    bigNews: [],
    notifications: [],
    dismissedBigNewsIds: [],
    eventLog: [],
    lifetimeStats: { totalResourcesGathered: { food: 0, wood: 0, stone: 0, gold: 0 } },
  } as unknown as WorldState;
}

describe('a failed outgoing raid can trigger its promised retaliation', () => {
  it('ignores the resolving raid when checking for another outgoing raid', () => {
    const world = village([rival({
      relationship: 'tense',
      diplomacyMemory: { trust: 0, fear: 0, grievance: 2000 },
    })]);
    world.pendingOutgoingRaidEvents = [{
      id: 'outgoing_resolving', rivalId: 'rival_oakcrossing',
    } as never];
    const alive = world.entities.filter((entity) => entity.alive);

    // The ordinary daily roll stays blocked while that rival has an outgoing raid...
    maybeQueueRaid(world, world.rivalSettlements[0], alive);
    expect(world.pendingRaidEvents).toHaveLength(0);

    // ...but the resolving raid is the caller, so it must not block the retaliation roll.
    maybeQueueRaid(world, world.rivalSettlements[0], alive, 'outgoing_resolving');
    expect(world.pendingRaidEvents).toHaveLength(1);
  });
});

describe('elected leader commands the militia and outgoing war-band', () => {
  it('must include a healthy non-soldier leader in both defense and outgoing raids', () => {
    const world = village([rival({ relationship: 'tense' })]);
    const leader = world.entities[11];
    world.villageLeaderId = leader.id;
    leader.job = JobType.Farmer;
    expect(getRaidParticipants(world, world.entities, 'barricade').map((person) => person.id)).toContain(leader.id);
    expect(getRaidParticipants(world, world.entities, 'militia').map((person) => person.id)).toContain(leader.id);
    expect(getRaidParticipants(world, world.entities, 'outgoing').map((person) => person.id)).toContain(leader.id);

    const dispatched = launchRaidOnRival(world, world.rivalSettlements[0].id);
    const event = dispatched.pendingOutgoingRaidEvents[0];
    expect(event.soldierIds).toContain(leader.id);
    expect(dispatched.entities.find((person) => person.id === leader.id)?.raidDeploymentId).toBe(event.id);
  });

  it('explains a scandal imprisonment using the saved release tick and matches the raid preview', () => {
    const world = village([rival({ relationship: 'tense' })]);
    const leader = world.entities[11];
    world.villageLeaderId = leader.id;
    world.tick = 89601;
    leader.name = 'Shawnta';
    leader.prisonBuildingId = 274;
    leader.prisonSentenceCrime = 'scandal';
    leader.prisonerUntilTick = 89920;

    const gate = canLaunchRaidOnRival(world, world.rivalSettlements[0]);
    expect(gate.ok).toBe(false);
    expect(gate.blockReason).toContain('Shawnta');
    expect(gate.blockReason).toContain('imprisoned for scandal');
    expect(gate.blockReason).toContain('release in 27 game hours');
    const preview = getCombatPreview(world, { rival: world.rivalSettlements[0] });
    expect(preview.canCounterRaid).toBe(false);
    expect(preview.counterRaidBlockReason).toBe(gate.blockReason);
    expect(launchRaidOnRival(world, world.rivalSettlements[0].id).pendingOutgoingRaidEvents).toHaveLength(0);

    // Releasing the leader restores the original eligibility; no alternative commander is needed.
    leader.prisonBuildingId = undefined;
    leader.prisonerUntilTick = undefined;
    leader.prisonSentenceCrime = undefined;
    expect(canLaunchRaidOnRival(world, world.rivalSettlements[0]).ok).toBe(true);
  });

  it('reports the missing weapons rather than blaming a perfectly available leader', () => {
    const world = village([rival({ relationship: 'tense' })]);
    world.villageLeaderId = world.entities[11].id;
    world.unlockedTechs = [];
    const gate = canLaunchRaidOnRival(world, world.rivalSettlements[0]);
    expect(gate.blockReason).toContain('Need weapons');
    expect(gate.blockReason).not.toContain('leader');
  });

  it('a busy or jailed leader cannot send a different army while absent', () => {
    const world = village([rival({ relationship: 'tense' }), rival({ id: 'rival_birch', name: 'Birch' , relationship: 'tense' })]);
    const leader = world.entities[11];
    world.villageLeaderId = leader.id;
    leader.job = JobType.Farmer;
    const first = launchRaidOnRival(world, world.rivalSettlements[0].id);
    expect(first.entities.find((person) => person.id === leader.id)?.raidDeploymentId).toBeTruthy();
    const blocked = canLaunchRaidOnRival(first, first.rivalSettlements[1]);
    expect(blocked.ok).toBe(false);
    expect(blocked.blockReason).toContain('leader');

    leader.prisonBuildingId = 9;
    expect(getRaidParticipants(world, world.entities, 'barricade').some((person) => person.id === leader.id)).toBe(false);
    expect(canLaunchRaidOnRival(world, world.rivalSettlements[0]).ok).toBe(false);
  });
});

describe('declaring hostility on a friendly rival', () => {
  it('allows raiding a friendly camp as a treaty-breaking attack', () => {
    const world = village();
    const target = world.rivalSettlements[0];

    expect(canLaunchRaidOnRival(world, target).ok).toBe(true);
    expect(canProvokeRival(world, target).ok).toBe(true);
  });

  it('turns relations tense so the raid gate opens, at a reputation cost', () => {
    const world = village();
    const before = world.villageReputation;

    const provoked = provokeRival(world, 'rival_oakcrossing');

    expect(provoked.rivalSettlements[0].relationship).toBe('tense');
    expect(canLaunchRaidOnRival(provoked, provoked.rivalSettlements[0]).ok).toBe(true);
    expect(provoked.villageReputation).toBeLessThan(before);
    // The world it was handed is untouched: the owner clones, like every other frontier action.
    expect(world.rivalSettlements[0].relationship).toBe('friendly');
  });

  it('refuses a rival whose relations are already tense', () => {
    const world = village([rival({ relationship: 'tense' })]);
    const target = world.rivalSettlements[0];

    expect(canProvokeRival(world, target).ok).toBe(true);
    expect(provokeRival(world, target.id).rivalSettlements[0].relationship).toBe('tense');
  });

  it('walks the command path the UI button uses', () => {
    const world = village();
    const provoked = applyWorkerCommand(world, {
      proto: WORKER_CMD_PROTO,
      op: 'provokeRival',
      rivalId: 'rival_oakcrossing',
    });

    expect(provoked.rivalSettlements[0].relationship).toBe('tense');
    expect(canLaunchRaidOnRival(provoked, provoked.rivalSettlements[0]).ok).toBe(true);
  });

  it('reports no such rival rather than opening the raid gate by accident', () => {
    const world = village();
    expect(canProvokeRival(world, { ...rival({ id: 'rival_ghost' }) }).ok).toBe(false);
    expect(provokeRival(world, 'rival_ghost').rivalSettlements[0].relationship).toBe('friendly');
  });
});

describe('proportional raid casualties', () => {
  it('does not scale our deaths with a huge army facing five weak defenders', () => {
    expect(getOutgoingRaidCasualtyLimit(150, 5, 5, 150)).toBeLessThanOrEqual(1);
    expect(getOutgoingRaidCasualtyLimit(1500, 5, 5, 150)).toBeLessThanOrEqual(1);
    expect(getOutgoingRaidCasualtyLimit(150, 0, 0, 150)).toBe(0);
  });

  it('allows more danger in even or losing battles without excessive losses', () => {
    const overwhelming = getOutgoingRaidCasualtyLimit(150, 5, 5, 150);
    const contested = getOutgoingRaidCasualtyLimit(150, 150, 80, 150);
    expect(contested).toBeGreaterThan(overwhelming);
    expect(contested).toBeLessThanOrEqual(150);
  });
});

describe('mobilized raid lifecycle', () => {
  it('deploys all eligible soldiers and allows recall without instant village defense', () => {
    const world = village([rival({ relationship: 'tense' })]);
    const launched = launchRaidOnRival(world, 'rival_oakcrossing');
    const army = launched.pendingOutgoingRaidEvents[0]!;
    expect(army.phase).toBe('marching');
    expect(army.soldierIds).toHaveLength(12);
    expect(launched.entities.filter((person) => person.raidDeploymentId === army.id)).toHaveLength(12);
    expect(launched.entities.every((person) => person.raidDeploymentId === army.id)).toBe(true);

    const premature = respondToOutgoingRaidEvent(launched, army.id, army.rivalResponse === 'fight' ? 'fight' : 'accept_payoff');
    expect(premature.pendingOutgoingRaidEvents[0]?.phase).toBe('marching');

    launched.tick = army.createdAtTick + Math.floor((army.arrivalAtTick! - army.createdAtTick) / 2);
    const recalled = respondToOutgoingRaidEvent(launched, army.id, 'recall');
    expect(recalled.pendingOutgoingRaidEvents[0]?.phase).toBe('returning');
    expect(recalled.entities.filter((person) => person.raidDeploymentId === army.id)).toHaveLength(12);
    recalled.tick = recalled.pendingOutgoingRaidEvents[0]!.returnAtTick!;
    tickPendingOutgoingRaidEvents(recalled);
    expect(recalled.pendingOutgoingRaidEvents).toHaveLength(0);
    expect(recalled.entities.every((person) => !person.raidDeploymentId)).toBe(true);
  });

  it('reaches the enemy before allowing combat, and then sends survivors home', () => {
    const state = launchRaidOnRival(village([rival({ relationship: 'tense' })]), 'rival_oakcrossing');
    const event = state.pendingOutgoingRaidEvents[0]!;
    state.tick = event.arrivalAtTick!;
    tickPendingOutgoingRaidEvents(state);
    const result = event.rivalResponse === 'fight'
      ? state
      : respondToOutgoingRaidEvent(state, event.id, 'accept_payoff');
    if (event.rivalResponse === 'fight') {
      expect(result.pendingOutgoingRaidEvents[0]?.phase).toBe('fighting');
      expect(result.pendingOutgoingRaidEvents[0]?.battleChronicle?.length).toBeGreaterThan(0);
      result.tick += 6 * TICKS_PER_HOUR;
      tickPendingOutgoingRaidEvents(result);
    }
    expect(result.pendingOutgoingRaidEvents[0]?.phase).toBe('returning');
    const returning = result.pendingOutgoingRaidEvents[0]!;
    const status = getOutgoingRaidStatus({ ...returning, title: 'Battle at OakCrossing', description: 'They chose to fight' }, result.tick);
    expect(status.title).toBe('Returning from OakCrossing');
    expect(status.detail).not.toContain('fight');
    expect(status.summary).toContain('Homeward journey');
    expect(status.returning).toBe(true);
    expect(result.entities.some((person) => person.alive && person.raidDeploymentId === event.id)).toBe(true);
    result.tick = result.pendingOutgoingRaidEvents[0]!.returnAtTick!;
    tickPendingOutgoingRaidEvents(result);
    expect(result.entities.every((person) => !person.raidDeploymentId)).toBe(true);
  });

  it('streams factual text commentary in chronological stages without replaying deaths', () => {
    const world = launchRaidOnRival(village([rival({ relationship: 'tense' })]), 'rival_oakcrossing');
    let raid = world.pendingOutgoingRaidEvents![0]!;
    world.tick = raid.arrivalAtTick!;
    tickPendingOutgoingRaidEvents(world);
    if (raid.rivalResponse !== 'fight') {
      const fighting = respondToOutgoingRaidEvent(world, raid.id, 'decline_payoff');
      Object.assign(world, fighting);
      raid = world.pendingOutgoingRaidEvents[0];
    }

    const started = raid.battleStartedAtTick!;
    expect(raid.battleChronicle).toHaveLength(1);
    world.tick = started + 2 * TICKS_PER_HOUR;
    tickPendingOutgoingRaidEvents(world);
    expect(raid.battleChronicle).toHaveLength(2);
    const halfHour = [...raid.battleChronicle!];
    tickPendingOutgoingRaidEvents(world);
    expect(raid.battleChronicle).toEqual(halfHour);

    world.tick = started + 3 * TICKS_PER_HOUR;
    tickPendingOutgoingRaidEvents(world);
    expect(raid.battleChronicle).toHaveLength(3);
    expect(raid.battleCasualtiesApplied).toBe(true);
    expect(raid.battleChronicle![2]).toMatch(/Fallen in the fighting|no village deaths confirmed/);
    const deadAtMidpoint = world.entities.filter((person) => !person.alive).length;
    tickPendingOutgoingRaidEvents(world);
    expect(world.entities.filter((person) => !person.alive)).toHaveLength(deadAtMidpoint);

    world.tick = started + 5 * TICKS_PER_HOUR;
    tickPendingOutgoingRaidEvents(world);
    expect(raid.battleChronicle).toHaveLength(4);

    world.tick = started + 6 * TICKS_PER_HOUR;
    tickPendingOutgoingRaidEvents(world);
    expect(raid.phase).toBe('returning');
    expect(raid.battleChronicle).toHaveLength(5);
    const graveCount = world.graveRecords?.length ?? 0;
    tickPendingOutgoingRaidEvents(world);
    expect(world.graveRecords?.length ?? 0).toBe(graveCount);
  });

  it('announces one successful surrender and preserves its fate decision across repeated ticks', () => {
    const world = launchRaidOnRival(village([rival({ relationship: 'tense' })]), 'rival_oakcrossing');
    const dispatched = world.pendingOutgoingRaidEvents[0]!;
    dispatched.rivalResponse = 'fight';
    dispatched.attackerStrength = 40;
    dispatched.defenderStrength = 10;
    world.tick = dispatched.arrivalAtTick!;
    tickPendingOutgoingRaidEvents(world);
    const raid = world.pendingOutgoingRaidEvents[0]!;
    expect(raid.phase).toBe('fighting');
    const priorNewsIds = new Set(world.bigNews.map((item) => item.id));

    world.tick = raid.battleStartedAtTick! + 6 * TICKS_PER_HOUR;
    tickPendingOutgoingRaidEvents(world);
    tickPendingOutgoingRaidEvents(world);

    const victoryNews = world.bigNews.filter((item) => !priorNewsIds.has(item.id)
      && /surrendered|victorious/.test(item.title));
    expect(victoryNews).toHaveLength(1);
    expect(victoryNews[0]!.message).toContain('OakCrossing');
    expect(victoryNews[0]!.message).toContain('enemy dead');
    expect(victoryNews[0]!.message).toContain("decide the settlement's fate");
    expect(world.pendingRaidVictories?.filter((item) => item.raidId === raid.id)).toHaveLength(1);
    expect(world.raidBattleReports?.filter((item) => item.raidId === raid.id)).toHaveLength(1);
    expect(raid.phase).toBe('returning');
  });

  it('allows breaking an active treaty, which ends the treaty and declares war', () => {
    const state = village([rival({ relationship: 'neutral', peaceTreatyDays: 14 })]);
    expect(canProvokeRival(state, state.rivalSettlements[0]!).ok).toBe(true);
    const provoked = provokeRival(state, state.rivalSettlements[0]!.id);
    expect(provoked.rivalSettlements[0]!.peaceTreatyDays).toBe(0);
    expect(provoked.rivalSettlements[0]!.atWarWithPlayer).toBe(true);
  });
});

describe('raid decision and return authority', () => {
  it('cannot bypass a six-hour defense through the public immediate responder', () => {
    const world = village([rival({ relationship: 'tense', population: 8 })]);
    const raid: RaidEvent = {
      id: 'incoming_test', rivalId: world.rivalSettlements[0].id, rivalName: 'OakCrossing',
      emoji: '⚔️', title: 'Incoming', description: 'Defend the village',
      choices: [{ id: 'defend', label: 'Defend', hint: 'Fight' }, { id: 'barricade', label: 'Barricade', hint: 'Hold' }],
      createdAtTick: world.tick, expiresAtTick: world.tick + TICKS_PER_DAY * 3,
      marchDistanceTiles: 8, attackerStrength: 1,
      lootFood: 10, lootGold: 1, lootWood: 1, lootStone: 1,
    };
    world.pendingRaidEvents = [raid];

    expect(respondToRaidEvent(world, raid.id, 'defend')).toBe(world);
    expect(respondToRaidEvent(world, raid.id, 'barricade')).toBe(world);
    expect(world.pendingRaidEvents[0].phase).toBeUndefined();

    const started = applyWorkerCommand(world, {
      proto: WORKER_CMD_PROTO, op: 'respondToRaidEvent', eventId: raid.id, choiceId: 'defend',
    });
    expect(started.pendingRaidEvents[0].phase).toBe('fighting');
    expect(started.pendingRaidEvents[0].battleStartedAtTick).toBe(0);
    expect(started.pendingRaidEvents[0].soldierIds).toHaveLength(12);
    started.tick = 2 * TICKS_PER_HOUR;
    tickPendingRaidEvents(started, started.entities);
    expect(started.pendingRaidEvents[0].phase).toBe('fighting');
    started.tick = 6 * TICKS_PER_HOUR;
    tickPendingRaidEvents(started, started.entities);
    expect(started.pendingRaidEvents).toHaveLength(0);
    expect(started.eventLog.some((line) =>
      line.combatKind === 'incoming_raid' && line.combatStage === 'casualties'
      && line.message.includes('OakCrossing lost'))).toBe(true);
  });

  it('recalls a marching army on truce but releases it only at the return tick', () => {
    const state = launchRaidOnRival(village([rival({ relationship: 'tense' })]), 'rival_oakcrossing');
    const raid = state.pendingOutgoingRaidEvents[0]!;
    state.tick = Math.floor((raid.arrivalAtTick! + raid.launchedAtTick!) / 2);
    applyTruceToRival(state, raid.rivalId, 30);

    const returning = state.pendingOutgoingRaidEvents[0]!;
    expect(returning.phase).toBe('returning');
    expect(returning.returnAtTick).toBeGreaterThan(state.tick);
    expect(state.entities.filter((person) => person.raidDeploymentId === raid.id)).toHaveLength(12);
    const eta = returning.returnAtTick;
    expect(cancelPendingOutgoingRaidsForRival(state, raid.rivalId)).toBe(false);
    expect(returning.returnAtTick).toBe(eta);
    state.tick = eta! - 1;
    tickPendingOutgoingRaidEvents(state);
    expect(state.entities.filter((person) => person.raidDeploymentId === raid.id)).toHaveLength(12);
    state.tick = eta!;
    tickPendingOutgoingRaidEvents(state);
    expect(state.pendingOutgoingRaidEvents).toHaveLength(0);
    expect(state.entities.every((person) => person.raidDeploymentId === undefined)).toBe(true);
  });

  it('uses the launch eligibility for previews, including treaty-breaking and busy camps', () => {
    const state = village([rival({ relationship: 'friendly', peaceTreatyDays: 18 })]);
    const camp = state.rivalSettlements[0];
    const allowed = canLaunchRaidOnRival(state, camp);
    const preview = getCombatPreview(state, { rival: camp });
    expect(allowed.ok).toBe(true);
    expect(preview.canCounterRaid).toBe(true);
    expect(preview.counterRaidBlockReason).toBeNull();
    expect(preview.breakdown.join(' ')).toContain('reputation -6');

    const marching = launchRaidOnRival(state, camp.id);
    const blocked = canLaunchRaidOnRival(marching, marching.rivalSettlements[0]);
    const busyPreview = getCombatPreview(marching, { rival: marching.rivalSettlements[0] });
    expect(blocked.ok).toBe(false);
    expect(busyPreview.canCounterRaid).toBe(false);
    expect(busyPreview.counterRaidBlockReason).toBe(blocked.blockReason);
  });

  it('reports actual residents killed on raze instead of a stale battle snapshot', () => {
    const state = village([rival({ relationship: 'tense', population: 7 })]);
    state.pendingRaidVictories = [{
      raidId: 'won_1', rivalId: 'rival_oakcrossing', rivalName: 'OakCrossing',
      playerDead: 0, enemyDead: 3, enemySurvivors: 4, playerCasualties: [],
      enemyCasualties: [], credibleThreat: false,
    }];
    state.raidBattleReports = [{
      raidId: 'won_1', enemyDeaths: 3, refugees: 4,
    } as NonNullable<WorldState['raidBattleReports']>[number]];
    const razed = resolveRaidVictory(state, 'won_1', 'raze');
    expect(razed.raidBattleReports?.[0].enemyDeaths).toBe(10);
    expect(razed.raidBattleReports?.[0].refugees).toBe(0);
    expect(razed.rivalSettlements).toHaveLength(0);
    expect(state.rivalSettlements[0].population).toBe(7);
  });
});

/** The growth roll the rival day pulse asks — a healthy larder feeds a camp, an empty one does not. */
describe('rival camps grow from their own stores', () => {
  function growWorld(food: number, days: number): WorldState {
    // Strategic population is authoritative; a camp owns no on-map settlers or structures.
    const camp = rival({ foundedYear: 0 });
    const campBuildings = Array.from({ length: 7 }, (_, index) => house(index + 100));
    camp.profile = {
      ...createRivalProfile(3, 'friendly'),
      ledger: { food, wood: 8, gold: 13, morale: 70, recovery: 67 },
    };
    const world = {
      ...village([camp]),
      tick: 0,
      year: 2,
      dayInYear: 0,
      entities: [],
      buildings: campBuildings,
      humanPopulation: 10,
      pendingDiplomacyEvents: [],
      nextEntityId: 500,
      nextBuildingId: 500,
      lifetimeStats: { totalResourcesGathered: { food: 0, wood: 0, stone: 0, gold: 0 } },
    } as unknown as WorldState;
    for (let day = 0; day < days; day++) {
      // The pulse is a *new-calendar-day* hook, so the loop advances whole days, not ticks.
      world.tick += TICKS_PER_DAY;
      world.dayInYear = (world.dayInYear + 1) % DAYS_PER_YEAR;
      tickRivalSettlements(world, world.entities, {
        pushNews: () => {},
        logEvent: () => {},
        tickPendingDiplomacyEvents: () => {},
        queueDiplomacyEvent: () => {},
      });
    }
    return world;
  }

  it('gains settlers on its own cadence when the larder supports them', () => {
    setSimSeed(4242);
    const world = growWorld(90, 240);

    expect(world.rivalSettlements[0].population).toBeGreaterThan(5);
  });

  it('stays put when the larder is empty, however long you wait', () => {
    setSimSeed(4242);
    const world = growWorld(0, 240);

    expect(world.rivalSettlements[0].population).toBe(5);
  });

  it('never grows past the ceiling the rule sets', () => {
    setSimSeed(99);
    const world = growWorld(200, 1200);

    expect(world.rivalSettlements[0].population).toBeLessThanOrEqual(12);
  });
});

/**
 * Raid pressure and prize. The measured complaint: a 1 663-settler colony was raided at 54 strength,
 * a 523:1 ratio, for 43 food out of ~14 800 — nothing at stake in either direction.
 */
describe('raid prize scales with what is at stake', () => {
  it('keeps the colony-side raid multiple linear, so a big village is never a walkover', () => {
    const base = RAID_GROWTH_BASE_ADULTS;

    expect(getRaidGrowthScale(base)).toBe(1);
    // `frontierCombat.raidGold.test.ts` pins this contract: militia grows with the same adults, so
    // the ratio is flat by design. Escalation is the camp's own growth, not this multiplier.
    expect(getRaidGrowthScale(base * 16)).toBe(16);
    expect(getRaidGrowthScale(Number.NaN)).toBe(1);
  });

  it('carries the prize with the raid but never past its own ceiling', () => {
    expect(getRaidLootScale(1)).toBe(1);
    expect(getRaidLootScale(2.5)).toBe(2.5);
    expect(getRaidLootScale(50)).toBe(RAID_LOOT_MAX_SCALE);
    expect(getRaidLootScale(Number.NaN)).toBe(1);
  });

  it('never lets a small camp take more than the stores are holding', () => {
    const lean = { ...village(), resources: { wood: 100, stone: 50, food: 40, gold: 10, iron: 0 } } as WorldState;
    const floor = raiseRaidLootToFloor({ food: 500, wood: 500, stone: 500, gold: 500 }, lean);

    expect(floor).toEqual({ food: 40, wood: 100, stone: 50, gold: 10 });
  });

  it('raises a rolled prize to the floor but never lowers it', () => {
    const rich = { ...village(), resources: { wood: 20_000, stone: 10_000, food: 14_800, gold: 20_000, iron: 0 } } as WorldState;

    const raised = raiseRaidLootToFloor({ food: 43, wood: 50, stone: 27, gold: 6 }, rich);
    expect(raised.food).toBe(74);
    expect(raised.wood).toBe(100);
    expect(raised.stone).toBe(50);
    expect(raised.gold).toBe(400);

    const already = raiseRaidLootToFloor({ food: 900, wood: 900, stone: 900, gold: 900 }, rich);
    expect(already).toEqual({ food: 900, wood: 900, stone: 900, gold: 900 });
  });
});
