/**
 * A completed trade round trip must credit every resource the route says it receives, including
 * Ironport's iron, which `applyImports` and `canStoreImports` must both carry.
 */
import { describe, expect, it, vi } from 'vitest';
import { initGame } from '../src/game/worldGen';
import { createEntity } from '../src/game/entityFactory';
import { BuildingType, EntityType, JobType } from '../src/game/gameTypes';
import { ensureFullTradeRoutes, initTradeRoutes } from '../src/game/economy';
import { enrichTradeRoute, getCaravanMoveTarget, getTradeHubCenter, projectTradeRoutes, tryAdvanceCaravanLeg } from '../src/game/tradeCaravans';
import { finishedBuilding, human } from '../src/test/factories';
import { invalidateEntityByIdMap, rebuildEntityByIdMap } from '../src/game/entityIndex';
import { assignWorkerTransition, syncJobBuildingOccupants, transferWorkerBetweenBuildings } from '../src/game/workforce';
import { buildingAccessPoint } from '../src/game/buildingAccess';
import { gameTick } from '../src/game/gameTick';
import { applyWorkerCommand } from '../src/game/simWorker/commands';
import { TICKS_PER_DAY } from '../src/game/dayCycleClock';
import type { Building, Entity, TradeRoute, WorldState } from '../src/game/gameTypes';

const FIXTURE_SEED = 20_260_917;

/** `initGame` leaves the route table empty — the app seeds it when the world is created. */
function freshWorld(): WorldState {
  const state = initGame({ villageName: 'Trade', size: 'medium', seed: FIXTURE_SEED });
  state.tradeRoutes = ensureFullTradeRoutes(initTradeRoutes());
  return state;
}

function route(state: WorldState, id: string): TradeRoute {
  const found = (state.tradeRoutes ?? []).find((r) => r.id === id);
  if (!found) throw new Error(`fixture has no route ${id}`);
  return found;
}

/** An active Ironport route with a living carrier on the given leg. */
function caravanOn(state: WorldState, id: string, leg: TradeRoute['caravanLeg']): Entity {
  const r = route(state, id);
  r.active = true;
  r.partnerX = 50;
  r.partnerY = 50;
  // The systems owner performs this normalization before running a live caravan.
  enrichTradeRoute(r, state, state.tradeRoutes.indexOf(r));
  r.caravanLeg = leg;
  r.caravanWaitTicks = 0;
  const carrier = createEntity(EntityType.Human, 50, 50, state.nextEntityId++, 300, false, {
    name: 'Ironport trader',
  });
  carrier.alive = true;
  carrier.faction = 'trade_caravan';
  carrier.groupId = id;
  state.entities.push(carrier);
  r.caravanCarrierId = carrier.id;
  return carrier;
}

describe('a trade round trip credits everything the route advertises', () => {
  it('dispatches and delivers Ironport exactly once after the real establish command', () => {
    const initial = initGame({ seed: FIXTURE_SEED, skipTerrain: true });
    const market = finishedBuilding(initial.nextEntityId++, BuildingType.Market);
    initial.buildings.push(market);
    initial.tradeRoutes = ensureFullTradeRoutes(initTradeRoutes());
    initial.villageReputation = 50;
    Object.assign(initial.resources, { gold: 10, stone: 30, iron: 0 });
    const ironport = route(initial, 'trade_3');
    const door = buildingAccessPoint(market);
    // Keep a known walkable partner just far enough away to observe genuine movement and docking.
    ironport.partnerX = door.x + 140;
    ironport.partnerY = door.y;

    const state = applyWorkerCommand(initial, { proto: 1, op: 'establishTradeRoute', routeId: ironport.id });
    const active = route(state, ironport.id);
    expect(active.active).toBe(true);
    expect(active.caravanCarrierId).toBeUndefined();
    const seenLegs = new Set<TradeRoute['caravanLeg']>();
    for (let elapsed = 0; elapsed < 4 * TICKS_PER_DAY && active.caravansCompleted !== 1; elapsed++) {
      gameTick(state);
      if (active.caravanLeg) seenLegs.add(active.caravanLeg);
    }

    expect([...seenLegs]).toEqual(['outbound', 'at_partner', 'inbound']);
    expect(active.caravansCompleted).toBe(1);
    expect(active.caravanCarrierId).toBeUndefined();
    expect(state.resources).toMatchObject({ gold: 30, iron: 15, stone: 0 });
    gameTick(state);
    expect(active.caravansCompleted).toBe(1);
    expect(state.resources).toMatchObject({ gold: 30, iron: 15, stone: 0 });
  });

  it('Ironport pays the iron it advertises', () => {
    const state = freshWorld();
    const carrier = caravanOn(state, 'trade_3', 'inbound');

    // Park the carrier on the home hub — the inbound leg measures the distance to it.
    const target = getCaravanMoveTarget(state, carrier);
    expect(target).not.toBeNull();
    carrier.x = target!.x;
    carrier.y = target!.y;

    state.resources.iron = 0;
    state.resources.gold = 0;
    state.storageMax.iron = 500;
    state.storageMax.gold = 500;

    tryAdvanceCaravanLeg(state, carrier);

    expect(route(state, 'trade_3').caravansCompleted).toBe(1);
    // The gold figure also pins this fixture's multiplier at 1 (no trade research, no Town
    // Hall), which is what makes the iron figure below exact rather than "greater than zero".
    expect(state.resources.gold).toBe(30);
    expect(state.resources.iron).toBe(15);
  });

  it('ignores a stale carrier with the same route and credits only the assigned arrival', () => {
    const state = freshWorld();
    const carrier = caravanOn(state, 'trade_3', 'inbound');
    const trade = route(state, 'trade_3');
    const home = getTradeHubCenter(state);
    const stale = human(state.nextEntityId++, { faction: 'trade_caravan', groupId: trade.id, x: home.x, y: home.y });
    state.entities.push(stale);
    Object.assign(state.resources, { gold: 0, iron: 0 });
    Object.assign(state.storageMax, { gold: 500, iron: 500 });

    const staleTarget = getCaravanMoveTarget(state, stale);
    tryAdvanceCaravanLeg(state, stale);
    expect(trade.caravanCarrierId).toBe(carrier.id);
    expect(staleTarget).toBeNull();
    expect(trade.caravanLeg).toBe('inbound');
    expect(state.resources).toMatchObject({ gold: 0, iron: 0 });
    expect(stale.alive).toBe(true);

    Object.assign(carrier, { x: home.x, y: home.y });
    tryAdvanceCaravanLeg(state, carrier);
    tryAdvanceCaravanLeg(state, stale);
    expect(trade.caravansCompleted).toBe(1);
    expect(state.resources).toMatchObject({ gold: 30, iron: 15 });
  });

  it('keeps inbound cargo on the carrier when storage fills during the return trip', () => {
    const state = freshWorld();
    const carrier = caravanOn(state, 'trade_3', 'at_partner');
    const trade = route(state, 'trade_3');

    state.resources.iron = 0;
    state.resources.gold = 0;
    state.storageMax.iron = 500;
    state.storageMax.gold = 500;
    tryAdvanceCaravanLeg(state, carrier); // partner accepts the planned shipment
    expect(trade.caravanLeg).toBe('inbound');

    const home = getCaravanMoveTarget(state, carrier)!;
    carrier.x = home.x;
    carrier.y = home.y;
    state.resources.iron = 500; // iron filled while the carrier was travelling
    tryAdvanceCaravanLeg(state, carrier);
    expect(trade.caravanLeg).toBe('inbound');
    expect(trade.caravansCompleted).toBe(0);
    expect(trade.caravanWaitTicks).toBeGreaterThan(0);
    expect(state.resources.iron).toBe(500);
    expect(state.resources.gold).toBe(0); // neither cargo nor reward is applied partially

    state.resources.iron = 480;
    trade.caravanWaitTicks = 0; // retry after the cooldown
    tryAdvanceCaravanLeg(state, carrier);
    expect(trade.caravansCompleted).toBe(1);
    expect(trade.caravanCarrierId).toBeUndefined();
    expect(state.resources.iron).toBe(495);
    expect(state.resources.gold).toBe(30);
  });

  it('makes the caravan wait when the iron store is full, instead of dropping the cargo', () => {
    const state = freshWorld();
    const carrier = caravanOn(state, 'trade_3', 'at_partner');

    state.storageMax.iron = 100;
    state.resources.iron = 100; // no headroom for the 15 iron
    state.storageMax.gold = 500;
    state.resources.gold = 0;

    tryAdvanceCaravanLeg(state, carrier);

    expect(route(state, 'trade_3').caravanLeg).toBe('at_partner');
    expect(state.resources.iron).toBe(100);
  });
});


describe('Market-owned trade rewards and hub', () => {
  it('uses the first Market door and only unique eligible merchants on its roster', () => {
    const state = freshWorld();
    const makeSite = (id: number, type: BuildingType, x: number): Building => ({
      id, type, x, y: 120, width: 40, height: 40, completed: true, occupants: [],
      level: 1, constructionProgress: 100, health: 100, maxHealth: 100, spriteScale: 1, buildAnimTimer: 0,
    });
    const store = makeSite(901, BuildingType.Store, 100);
    const home = makeSite(902, BuildingType.Market, 200);
    const other = makeSite(903, BuildingType.Market, 300);
    const hall = makeSite(904, BuildingType.TownHall, 400);
    state.buildings = [store, hall, home, other];
    const hire = (site: Building, job: JobType, skill: number): Entity => {
      const worker = createEntity(EntityType.Human, 200, 200, state.nextEntityId++, 100, false, { name: 'Worker' });
      Object.assign(worker, { age: 30, alive: true, isJuvenile: false, job, workerBuildingId: site.id, skills: { [job]: skill } });
      state.entities.push(worker);
      site.occupants.push(worker.id);
      return worker;
    };
    hire(hall, JobType.Official, 100);
    hire(other, JobType.Merchant, 100);
    hire(store, JobType.Merchant, 100);
    const carrier = caravanOn(state, 'trade_3', 'inbound');
    const eligible = hire(home, JobType.Merchant, 100);
    home.occupants.push(eligible.id);
    hire(home, JobType.Official, 100);
    hire(home, JobType.Merchant, 100).raidDeploymentId = 'outgoing_test';
    rebuildEntityByIdMap(state);
    const hub = getTradeHubCenter(state);
    expect(hub.building?.id).toBe(home.id);
    const { x, y } = buildingAccessPoint(home);
    expect({ x: hub.x, y: hub.y }).toEqual({ x, y });
    const reward = projectTradeRoutes(state).find(entry => entry.route.id === 'trade_3')!.reward;
    expect(reward.gold).toBe(36);
    expect(reward.iron).toBe(18);
    carrier.x = hub.x;
    carrier.y = hub.y;
    state.resources.gold = 0;
    state.resources.iron = 0;
    state.storageMax.gold = 500;
    state.storageMax.iron = 500;
    eligible.workerBuildingId = other.id;
    tryAdvanceCaravanLeg(state, carrier);
    expect(state.resources.gold).toBe(30);
    expect(state.resources.iron).toBe(15);
  });
});

describe('B-market-bonus — eligibility, research and live cargo', () => {
  it('excludes dead, foreign, juvenile, jailed, deployed, unrostered and stale-assignment merchants', () => {
    const state = freshWorld();
    const market = finishedBuilding(901, BuildingType.Market);
    const other = finishedBuilding(902, BuildingType.Market);
    const worker = human(9001, { job: JobType.Merchant, workerBuildingId: market.id, skills: { [JobType.Merchant]: 100 } });
    const invalid = [
      human(9002, { ...worker, id: 9002, alive: false }),
      human(9003, { ...worker, id: 9003, faction: 'trade_caravan' }),
      human(9004, { ...worker, id: 9004, age: 10, isJuvenile: true }),
      human(9005, { ...worker, id: 9005, prisonBuildingId: 7 }),
      human(9006, { ...worker, id: 9006, raidDeploymentId: 'raid-test' }),
      human(9007, { ...worker, id: 9007, workerBuildingId: other.id }),
      human(9008, { ...worker, id: 9008, job: JobType.Official }),
      human(9009, { ...worker, id: 9009 }),
    ];
    state.entities = [worker, ...invalid];
    state.buildings = [market, other];
    market.occupants = [worker.id, worker.id, ...invalid.slice(0, -1).map(e => e.id), 999999];
    rebuildEntityByIdMap(state);
    expect(projectTradeRoutes(state).find(e => e.route.id === 'trade_3')!.reward).toMatchObject({ gold: 36, iron: 18 });
    market.occupants = market.occupants.filter(id => id !== worker.id);
    expect(projectTradeRoutes(state).find(e => e.route.id === 'trade_3')!.reward).toMatchObject({ gold: 30, iron: 15 });
  });

  it('caps three skilled merchants at thirty percent and multiplies existing trade research', () => {
    const state = freshWorld();
    const market = finishedBuilding(901, BuildingType.Market);
    state.buildings = [market];
    state.entities = [1, 2, 3].map(id => human(id, { job: JobType.Merchant, workerBuildingId: market.id, skills: { [JobType.Merchant]: 80 } }));
    market.occupants = state.entities.map(e => e.id);
    rebuildEntityByIdMap(state);
    expect(projectTradeRoutes(state).find(e => e.route.id === 'trade_3')!.reward).toMatchObject({ gold: 39, iron: 19 });
    for (const worker of state.entities) worker.skills![JobType.Merchant] = 100;
    expect(projectTradeRoutes(state).find(e => e.route.id === 'trade_3')!.reward).toMatchObject({ gold: 39, iron: 19 });
    const research = state.researchNodes.find(node => node.id === 'trade_2')!;
    expect(research.effects).toContainEqual({ target: 'trade_bonus', multiplier: 1.5 });
    research.researched = true;
    expect(projectTradeRoutes(state).find(e => e.route.id === 'trade_3')!.reward).toMatchObject({ gold: 58, iron: 29 });
    market.completed = false;
    expect(projectTradeRoutes(state).find(e => e.route.id === 'trade_3')!.reward).toMatchObject({ gold: 45, iron: 22 });
  });

  it('uses the warm entity index instead of scanning the population for every reward projection', () => {
    const state = freshWorld();
    const market = finishedBuilding(901, BuildingType.Market);
    const worker = human(9001, { job: JobType.Merchant, workerBuildingId: market.id });
    state.buildings = [market];
    state.entities = [worker, ...Array.from({ length: 200 }, (_, i) => human(10000 + i))];
    market.occupants = [worker.id];
    const index = rebuildEntityByIdMap(state);
    const lookup = vi.spyOn(index, 'get');
    let reads = 0;
    state.entities = new Proxy(state.entities, {
      get(target, prop, receiver) {
        if (typeof prop === 'string' && /^\d+$/.test(prop)) reads++;
        return Reflect.get(target, prop, receiver);
      },
    });
    try {
      projectTradeRoutes(state);
      projectTradeRoutes(state);
      expect(lookup).toHaveBeenCalledTimes(2);
      expect(reads).toBe(0);
    } finally { lookup.mockRestore(); }
  });

  it('rebuilds the cold index once and keeps the following reward read indexed', () => {
    const state = freshWorld();
    const market = finishedBuilding(901, BuildingType.Market);
    const worker = human(9001, { job: JobType.Merchant, workerBuildingId: market.id, skills: { [JobType.Merchant]: 100 } });
    const entities = [worker, ...Array.from({ length: 200 }, (_, i) => human(10000 + i))];
    state.buildings = [market];
    market.occupants = [worker.id];
    let reads = 0;
    state.entities = new Proxy(entities, {
      get(target, prop, receiver) {
        if (typeof prop === 'string' && /^\d+$/.test(prop)) reads++;
        return Reflect.get(target, prop, receiver);
      },
    });
    invalidateEntityByIdMap(state);
    expect(projectTradeRoutes(state).find(e => e.route.id === 'trade_3')!.reward).toMatchObject({ gold: 36, iron: 18 });
    expect(reads).toBe(entities.length);
    expect(projectTradeRoutes(state).find(e => e.route.id === 'trade_3')!.reward).toMatchObject({ gold: 36, iron: 18 });
    expect(reads).toBe(entities.length);
  });

  it('reprices the home crew after a real transfer and roster rebuild', () => {
    const state = freshWorld();
    const home = finishedBuilding(901, BuildingType.Market);
    const other = finishedBuilding(902, BuildingType.Market);
    const worker = human(9001, { skills: { [JobType.Merchant]: 100 } });
    state.buildings = [home, other];
    state.entities = [worker];
    rebuildEntityByIdMap(state);
    expect(assignWorkerTransition(worker, home)).toBe(true);
    expect(projectTradeRoutes(state).find(e => e.route.id === 'trade_3')!.reward).toMatchObject({ gold: 36, iron: 18 });
    transferWorkerBetweenBuildings(worker, home, other);
    syncJobBuildingOccupants(state.entities, state.buildings);
    expect(home.occupants).toEqual([]);
    expect(other.occupants).toEqual([worker.id]);
    expect(projectTradeRoutes(state).find(e => e.route.id === 'trade_3')!.reward).toMatchObject({ gold: 30, iron: 15 });
  });

  it('reads the Market crew only at cargo decisions, not during travel or waits', () => {
    const state = freshWorld();
    const market = finishedBuilding(901, BuildingType.Market, { x: 200, y: 120 });
    state.buildings = [market];
    const carrier = caravanOn(state, 'trade_3', 'outbound');
    const trade = route(state, 'trade_3');
    const merchant = human(9001, { job: JobType.Merchant, workerBuildingId: market.id, skills: { [JobType.Merchant]: 100 } });
    market.occupants = [merchant.id];
    state.entities.push(merchant);
    const lookup = vi.spyOn(rebuildEntityByIdMap(state), 'get');
    Object.assign(state.resources, { gold: 0, iron: 0 });
    Object.assign(state.storageMax, { gold: 500, iron: 500 });
    try {
      Object.assign(carrier, { x: 0, y: 0 });
      tryAdvanceCaravanLeg(state, carrier);
      expect(trade.caravanLeg).toBe('outbound');
      Object.assign(carrier, { x: trade.partnerX, y: trade.partnerY });
      tryAdvanceCaravanLeg(state, carrier);
      expect(trade.caravanLeg).toBe('at_partner');
      tryAdvanceCaravanLeg(state, carrier);
      expect(lookup).not.toHaveBeenCalledWith(merchant.id);

      const beforeCargo = lookup.mock.calls.length;
      trade.caravanWaitTicks = 0;
      tryAdvanceCaravanLeg(state, carrier);
      expect(trade.caravanLeg).toBe('inbound');
      expect(lookup.mock.calls.slice(beforeCargo).filter(([id]) => id === merchant.id)).toHaveLength(1);

      lookup.mockClear();
      tryAdvanceCaravanLeg(state, carrier);
      const home = getCaravanMoveTarget(state, carrier)!;
      Object.assign(carrier, { x: home.x, y: home.y });
      trade.caravanWaitTicks = 1;
      tryAdvanceCaravanLeg(state, carrier);
      expect(lookup).not.toHaveBeenCalledWith(merchant.id);
      expect(state.resources.iron).toBe(0);

      trade.caravanWaitTicks = 0;
      tryAdvanceCaravanLeg(state, carrier);
      expect(lookup.mock.calls.filter(([id]) => id === merchant.id)).toHaveLength(1);
      expect(state.resources).toMatchObject({ gold: 36, iron: 18 });
      expect(trade.caravansCompleted).toBe(1);
    } finally { lookup.mockRestore(); }
  });

  it('rechecks the live merchant bonus and storage at home after a crew change in transit', () => {
    const state = freshWorld();
    const market = finishedBuilding(901, BuildingType.Market, { x: 200, y: 120 });
    state.buildings = [market];
    const carrier = caravanOn(state, 'trade_3', 'at_partner');
    const merchant = human(9001, { job: JobType.Merchant, workerBuildingId: market.id, skills: { [JobType.Merchant]: 100 } });
    state.entities.push(merchant);
    rebuildEntityByIdMap(state);
    state.resources.gold = 0;
    state.resources.iron = 0;
    state.storageMax.gold = 500;
    state.storageMax.iron = 16;
    tryAdvanceCaravanLeg(state, carrier);
    const trade = route(state, 'trade_3');
    expect(trade.caravanLeg).toBe('inbound');
    market.occupants = [merchant.id];
    const home = getCaravanMoveTarget(state, carrier)!;
    Object.assign(carrier, { x: home.x, y: home.y });
    tryAdvanceCaravanLeg(state, carrier);
    expect(trade.caravansCompleted).toBe(0);
    expect(state.resources.gold).toBe(0);
    expect(state.resources.iron).toBe(0);
    expect(trade.caravanLeg).toBe('inbound');
    state.storageMax.iron = 18;
    trade.caravanWaitTicks = 0;
    tryAdvanceCaravanLeg(state, carrier);
    expect(trade.caravansCompleted).toBe(1);
    expect(state.resources.gold).toBe(36);
    expect(state.resources.iron).toBe(18);
  });
});
