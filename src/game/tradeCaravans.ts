import { findCompletedBuilding } from './buildings';
import { moveResident } from './housingPipeline';
import type { Building, Entity, Resources, TradeRoute, WorldState } from './gameTypes';
import { BuildingType, EntityType, JobType } from './gameTypes';
import { EVENT_INTERVAL, ticksForDays } from './dayCycle';
import { getPlayerSettlerCenter } from './villageAnchor';
import { addFloatingText, addNotification } from './simEffects';
import { getMultiplier } from './simHelpers';
import { addResource } from './resourceUtils';
import { RESOURCE_METAS } from './resourceTypes';
import { spendFood, recordFoodProduced } from './economyLedger';
import { isPlayerHuman } from './playerHuman';
import { isImprisoned } from './housingModel';
import { HUMAN_ADULT_MIN_AGE } from './daycycleconstants';
import { readSkill } from './skillRead';
import { logEvent } from './eventLog';
import { createEntity, finalizeSettlerAge } from './entityFactory';
import { ensureEntityByIdMap, unindexEntityFromState } from './entityIndex';
import { clearWorkerAssignment } from './workforce';
import { pushNewEntity } from './simulation/simulationEntities';
import { buildingAccessPoint } from './buildingAccess';
import { SPECIES_CONFIG } from './speciesConfig';
import type { TickContext } from './simulation/simulationTypes';

/** Long-range trade routes require a completed player Market (EC-4). */
export function hasCompletedMarket(state: WorldState): boolean {
  return findCompletedBuilding(state.buildings, BuildingType.Market) !== undefined;
}

const TRADE_CARAVAN_ARRIVAL_DIST = 28;
function getPartnerWaitTicks(): number {
  return ticksForDays(1);
}
function getFirstCaravanDelay(): number {
  return ticksForDays(2);
}

/** Merchant pace on each leg, as a fraction of a settler's walk speed. */
const CARAVAN_OUTBOUND_SPEED_MULT = 0.48;
const CARAVAN_INBOUND_SPEED_MULT = 0.52;
/** Straight-line travel slack that covers path detours so a legal trip is never cut short. */
const CARAVAN_TRIP_DETOUR_ALLOWANCE = 2.5;
/** Slack after both legs and the partner's unloading wait, in days, before a trip is abandoned. */
const CARAVAN_TRIP_SLACK_DAYS = 3;
/** Partner-side grace after the unloading wait, in days, before a blocked cargo returns home. */
const CARAVAN_CARGO_GRACE_DAYS = 3;

function tradeMultiplier(state: WorldState, hub = getTradeHubCenter(state)): number {
  const market = hub.building;
  const research = getMultiplier(state, 'trade_bonus');
  if (market?.type !== BuildingType.Market || market.occupants.length === 0) return research;
  const byId = ensureEntityByIdMap(state);
  let count = 0;
  let totalSkill = 0;
  for (const id of new Set(market.occupants)) {
    const merchant = byId.get(id);
    if (!merchant?.alive || !isPlayerHuman(merchant) || merchant.age < HUMAN_ADULT_MIN_AGE
      || merchant.isJuvenile || merchant.job !== JobType.Merchant
      || merchant.workerBuildingId !== market.id || isImprisoned(merchant)
      || merchant.raidDeploymentId != null) continue;
    count++;
    totalSkill += readSkill(merchant, JobType.Merchant);
  }
  return count === 0 ? research : research * (1 + Math.min(0.30, count * 0.06 + totalSkill / count * 0.0015));
}

/** The same rounded quantities are used by capacity checks, delivery and the route panel. */
function getTradeRouteReward(route: TradeRoute, multiplier: number): Resources {
  return {
    wood: Math.floor(route.resourcesReceived.wood * multiplier),
    stone: Math.floor(route.resourcesReceived.stone * multiplier),
    food: Math.floor(route.resourcesReceived.food * multiplier),
    gold: Math.floor(route.resourcesReceived.gold * multiplier),
    iron: Math.floor(route.resourcesReceived.iron * multiplier),
  };
}

export function projectTradeRoutes(state: WorldState) {
  const multiplier = tradeMultiplier(state);
  return state.tradeRoutes.map(route => ({
    route,
    eligibility: canEstablishTradeRoute(state, route.id),
    reward: getTradeRouteReward(route, multiplier),
    carrierLeg: route.active && findActiveTradeCarrier(state, route) ? (route.caravanLeg ?? 'outbound') : null,
  }));
}

/** A fixed-stock economic policy scenario: one complete future round trip per selected route,
 * sequentially in the selected order. No carrier movement, time passage, research, jobs or food
 * consumption is simulated; the real export and cargo-admission owners decide the scenario gates. */
export function previewTradePolicyRoundTrips(state: WorldState, routeIds: readonly string[]) {
  const stock = { ...state.resources };
  // tradeMultiplier may prime a runtime entity index; use a separate wrapper, not the live world.
  const multiplier = tradeMultiplier({ ...state });
  const keys = Object.keys(RESOURCE_METAS) as (keyof Resources)[];
  const rows = [];
  for (const id of new Set(routeIds)) {
    const route = state.tradeRoutes.find(candidate => candidate.id === id);
    if (!route) continue;
    const reward = getTradeRouteReward(route, multiplier);
    const eligibility = route.active ? { ok: true } : canEstablishTradeRoute(state, id);
    if (!eligibility.ok) { rows.push({ id, name: route.targetName, result: eligibility.blockReason ?? 'Route not available' }); continue; }
    if (!canAffordExports({ resources: stock }, route)) { rows.push({ id, name: route.targetName, result: 'Missing export goods' }); continue; }
    const afterExport = { ...stock };
    for (const key of keys) afterExport[key] -= route.resourcesGiven[key] ?? 0;
    if (!canStoreImports({ resources: afterExport, storageMax: state.storageMax }, reward)) {
      rows.push({ id, name: route.targetName, result: 'Insufficient import storage (cannot complete this round trip)' });
      continue;
    }
    for (const key of keys) stock[key] = afterExport[key] + reward[key];
    rows.push({ id, name: route.targetName, result: 'Round trip fits current resources and storage' });
  }
  const net = { ...stock };
  for (const key of keys) net[key] -= state.resources[key];
  return { observedAtTick: state.tick, stock, rows, net };
}

function getDefaultPartnerPosition(state: WorldState, index: number): { x: number; y: number } {
  const margin = 90;
  const anchors = [
    { x: margin, y: margin },
    { x: state.width - margin, y: margin },
    { x: margin, y: state.height - margin },
    { x: state.width - margin, y: state.height - margin },
    { x: state.width * 0.5, y: margin },
    { x: state.width - margin, y: state.height * 0.5 },
    { x: margin, y: state.height * 0.5 },
  ];
  return anchors[index % anchors.length];
}

export function getTradeHubCenter(state: WorldState): { x: number; y: number; building?: Building } {
  const hubTypes = [BuildingType.Market, BuildingType.Store, BuildingType.TownHall, BuildingType.Workshop];
  for (const type of hubTypes) {
    const building = findCompletedBuilding(state.buildings, type);
    if (building) return { ...buildingAccessPoint(building), building };
  }
  const building = state.buildings.find(b => b.completed);
  return building
    ? { ...buildingAccessPoint(building), building }
    : getPlayerSettlerCenter(state);
}

export function enrichTradeRoute(route: TradeRoute, state: WorldState, index: number): void {
  if (route.partnerX == null || route.partnerY == null) {
    const pos = getDefaultPartnerPosition(state, index);
    route.partnerX = pos.x;
    route.partnerY = pos.y;
  }
  route.caravansCompleted ??= 0;
}

function canAffordExports(state: Pick<WorldState, 'resources'>, route: TradeRoute): boolean {
  return state.resources.wood >= route.resourcesGiven.wood
    && state.resources.stone >= route.resourcesGiven.stone
    && state.resources.food >= route.resourcesGiven.food
    && state.resources.gold >= route.resourcesGiven.gold
    && state.resources.iron >= (route.resourcesGiven.iron ?? 0);
}

function canStoreImports(state: Pick<WorldState, 'resources' | 'storageMax'>, reward: Resources): boolean {
  for (const key of Object.keys(RESOURCE_METAS) as (keyof Resources)[]) {
    const amount = reward[key];
    if (amount > 0 && state.resources[key] + amount > state.storageMax[key]) return false;
  }
  return true;
}

function deductExports(state: WorldState, route: TradeRoute): void {
  state.resources.wood -= route.resourcesGiven.wood;
  state.resources.stone -= route.resourcesGiven.stone;
  spendFood(state, 'trade', route.resourcesGiven.food);
  state.resources.gold -= route.resourcesGiven.gold;
  if ((route.resourcesGiven.iron ?? 0) > 0) {
    state.resources.iron -= route.resourcesGiven.iron;
  }
}

/** Return as much queued cargo as storage accepts, retaining the rest across ticks and saves. */
function settlePendingReturns(state: WorldState, route: TradeRoute): void {
  const pending = route.pendingRefund;
  if (!pending) return;
  let hasRemainder = false;
  for (const key of Object.keys(RESOURCE_METAS) as (keyof Resources)[]) {
    const amount = pending[key] ?? 0;
    if (amount <= 0) continue;
    const accepted = addResource(state, key, amount);
    if (key === 'food' && accepted > 0) recordFoodProduced(state, 'trade_refund', accepted);
    const remainder = amount - accepted;
    if (remainder > 0) {
      pending[key] = remainder;
      hasRemainder = true;
    } else {
      delete pending[key];
    }
  }
  if (!hasRemainder) route.pendingRefund = undefined;
}

/** A cancelled caravan still owns its exports; no over-cap credits and no lost remainder. */
function refundExports(state: WorldState, route: TradeRoute): void {
  const pending = route.pendingRefund ?? {};
  for (const key of Object.keys(RESOURCE_METAS) as (keyof Resources)[]) {
    const amount = route.resourcesGiven[key] ?? 0;
    if (amount > 0) pending[key] = (pending[key] ?? 0) + amount;
  }
  route.pendingRefund = pending;
  settlePendingReturns(state, route);
}

/** How many ticks this trip may take before the route abandons it: both legs plus dock slack. */
function caravanTripDeadlineTicks(state: WorldState, route: TradeRoute): number {
  const hub = getTradeHubCenter(state);
  const distance = Math.hypot(
    (route.partnerX ?? hub.x) - hub.x,
    (route.partnerY ?? hub.y) - hub.y,
  );
  const speed = SPECIES_CONFIG[EntityType.Human].speed * CARAVAN_OUTBOUND_SPEED_MULT;
  const travelTicks = speed > 0 ? distance / speed : 0;
  return Math.ceil(travelTicks * CARAVAN_TRIP_DETOUR_ALLOWANCE) + ticksForDays(CARAVAN_TRIP_SLACK_DAYS);
}

function applyImports(state: WorldState, reward: Resources): number {
  let goldGained = 0;
  for (const key of Object.keys(RESOURCE_METAS) as (keyof Resources)[]) {
    if (reward[key] <= 0) continue;
    const accepted = addResource(state, key, reward[key]);
    if (key === 'food') recordFoodProduced(state, 'trade', accepted);
    if (key === 'gold') goldGained = accepted;
  }
  return goldGained;
}

function removeCarrier(state: WorldState, route: TradeRoute, entity: Entity): void {
  entity.alive = false;
  unindexEntityFromState(state, entity.id);
  moveResident(entity, undefined, 'departure', { buildings: state.buildings });
  clearWorkerAssignment(entity);
  // No manual splice: clearing `alive` is how every other despawn leaves the world, and the tick's
  // `state.entities = allAlive` rebuild is the single writer of membership.
  route.caravanCarrierId = undefined;
  route.caravanLeg = undefined;
  route.caravanWaitTicks = undefined;
}

/**
 * The bounded resolution for a caravan that cannot finish: return its reserved exports, despawn the
 * carrier and put the route back on its normal departure cadence.
 */
function abandonCaravan(state: WorldState, route: TradeRoute, carrier: Entity): void {
  refundExports(state, route);
  const cargoStatus = route.pendingRefund
    ? 'exports queued until storage has room'
    : 'exports returned to storage';
  addFloatingText(
    state,
    carrier.x,
    carrier.y - 20,
    `↩ ${route.targetName} caravan turned back — ${cargoStatus}`,
    '#f59e0b',
  );
  removeCarrier(state, route, carrier);
  scheduleTradeRouteDeparture(state, route);
  logEvent(
    state,
    'trade',
    `Caravan to ${route.targetName} abandoned at its deadline; ${cargoStatus}`,
    route.targetName,
  );
}

export function scheduleTradeRouteDeparture(
  state: WorldState,
  route: TradeRoute,
  delayTicks = EVENT_INTERVAL.tradeRoute,
): void {
  route.nextDepartureTick = state.tick + delayTicks;
}

/**
 * Whether `establishTradeRoute` would actually open this route: it exists, is not already open, a
 * completed player Market stands, and reputation meets the requirement.
 */
/**
 * A route that only buys materials with coin — gold out, materials in, no gold back — and may skip
 * the Market requirement, since a colony needing it cannot afford the Market.
 */
export function isMaterialPurchaseRoute(route: TradeRoute): boolean {
  const givesGoldOnly =
    route.resourcesGiven.gold > 0
    && route.resourcesGiven.wood === 0
    && route.resourcesGiven.stone === 0
    && route.resourcesGiven.food === 0
    && route.resourcesGiven.iron === 0;
  const receivesMaterials =
    route.resourcesReceived.wood > 0
    || route.resourcesReceived.stone > 0
    || route.resourcesReceived.food > 0
    || route.resourcesReceived.iron > 0;
  return givesGoldOnly && receivesMaterials && route.resourcesReceived.gold === 0;
}

export function canEstablishTradeRoute(
  state: WorldState,
  routeId: string,
): { ok: boolean; blockReason?: string } {
  const route = (state.tradeRoutes ?? []).find((r) => r.id === routeId);
  if (!route) return { ok: false, blockReason: 'No such trade route' };
  if (route.active) return { ok: false, blockReason: 'Route already established' };
  if (!hasCompletedMarket(state) && !isMaterialPurchaseRoute(route)) {
    return { ok: false, blockReason: 'Build a Market before establishing trade routes' };
  }
  if (state.villageReputation < route.reputationRequired) {
    return { ok: false, blockReason: `Need ${route.reputationRequired} reputation` };
  }
  return { ok: true };
}

/**
 * Village-level trade answer: the inactive routes that are ready, and the ones the owner refuses
 * counted under its own reason — the total a single per-route line cannot give.
 */
export function summarizeTradeRouteBlocks(
  state: WorldState,
): { ready: number; blocked: Array<{ reason: string; count: number }> } {
  const counts = new Map<string, number>();
  let ready = 0;
  for (const route of state.tradeRoutes ?? []) {
    if (route.active) continue;
    const eligibility = canEstablishTradeRoute(state, route.id);
    if (eligibility.ok) {
      ready++;
      continue;
    }
    const reason = eligibility.blockReason ?? 'Unavailable';
    counts.set(reason, (counts.get(reason) ?? 0) + 1);
  }
  const blocked = [...counts].map(([reason, count]) => ({ reason, count }));
  blocked.sort((a, b) => b.count - a.count);
  return { ready, blocked };
}

export function establishTradeRoute(
  state: WorldState,
  routeId: string,
  ownership: 'isolated' | 'owned' = 'isolated',
): WorldState {
  const s = ownership === 'owned' ? state : structuredClone(state);
  const route = s.tradeRoutes.find(r => r.id === routeId);
  if (!route || route.active) return s;

  const eligibility = canEstablishTradeRoute(state, routeId);
  if (!eligibility.ok) {
    addNotification(s, 'Trade Failed', eligibility.blockReason ?? 'Cannot establish this route', 'warning');
    return s;
  }

  route.active = true;
  s.lifetimeStats = {
    ...s.lifetimeStats,
    tradeRoutesEstablished: s.lifetimeStats.tradeRoutesEstablished + 1,
  };
  onTradeRouteEstablished(s, routeId);
  addNotification(s, 'Trade Route Established', `Merchants will walk to ${route.targetName} and back!`, 'success');
  return s;
}

function onTradeRouteEstablished(state: WorldState, routeId: string): void {
  const route = state.tradeRoutes.find((r) => r.id === routeId);
  if (!route) return;
  const idx = state.tradeRoutes.findIndex((r) => r.id === routeId);
  enrichTradeRoute(route, state, idx);
  scheduleTradeRouteDeparture(state, route, getFirstCaravanDelay());
  logEvent(
    state,
    'trade',
    `Caravans will walk to ${route.targetName} and back — first merchant departs soon`,
    route.targetName,
  );
}

function spawnCaravan(state: WorldState, route: TradeRoute, ctx: TickContext): boolean {
  if (!canAffordExports(state, route)) {
    addFloatingText(
      state,
      state.width / 2,
      state.height / 2,
      `Caravan to ${route.targetName} waiting — missing export goods`,
      '#ef4444',
    );
    scheduleTradeRouteDeparture(state, route, EVENT_INTERVAL.tradeRoute / 2);
    return false;
  }

  // Reserve the exports at departure: the caravan physically loads them, so there is no
  // double-spend window and a carrier that dies en route costs the goods.
  deductExports(state, route);

  const hub = getTradeHubCenter(state);
  const carrier = createEntity(EntityType.Human, hub.x, hub.y, state.nextEntityId++, 300, false, {
    name: `${route.targetName} trader`,
    gender: 'male',
    faction: 'trade_caravan',
  });
  finalizeSettlerAge(carrier, state);
  carrier.job = JobType.Merchant;
  carrier.groupId = route.id;
  carrier.occupation = 'merchant';
  moveResident(carrier, undefined, 'departure');
  carrier.relationshipStatus = 'single';
  carrier.reproductionCooldown = 9999;
  // The carrier must go through the tick's canonical spawn path, or `gameTick`'s entity rebuild
  // drops it in the same tick; `pushNewEntity` also indexes it and adds it to the spatial grid.
  pushNewEntity(state, ctx, carrier);
  route.caravanCarrierId = carrier.id;
  route.caravanLeg = 'outbound';
  route.caravanWaitTicks = 0;
  // The route timer bounds this trip: a carrier that cannot reach the partner (or unload) resolves at
  // the deadline, returning its reserved exports rather than holding them.
  route.nextDepartureTick = state.tick + caravanTripDeadlineTicks(state, route);
  addFloatingText(state, hub.x, hub.y - 24, `🚚 → ${route.targetName}`, '#fbbf24');
  logEvent(state, 'trade', `Caravan departed for ${route.targetName}`, carrier.name);
  return true;
}

/** Route identity belongs to its current live carrier, not any entity with a matching group. */
function isTradeCarrierForRoute(route: TradeRoute, carrier: Entity): boolean {
  return carrier.alive && carrier.faction === 'trade_caravan'
    && carrier.groupId === route.id && carrier.id === route.caravanCarrierId;
}

function findActiveTradeCarrier(state: WorldState, route: TradeRoute): Entity | undefined {
  const carrierId = route.caravanCarrierId;
  if (carrierId == null) return undefined;
  const indexed = ensureEntityByIdMap(state).get(carrierId);
  if (indexed) return isTradeCarrierForRoute(route, indexed) ? indexed : undefined;
  return state.entities.find(entity => isTradeCarrierForRoute(route, entity));
}

/**
 * Age a docked caravan's wait by `step` ticks, owned by the systems layer because the countdown is
 * measured in ticks while the per-human throttle only reaches an off-screen caravan every 24.
 */
function countDownCaravanWait(state: WorldState, route: TradeRoute, carrier: Entity, step: number): void {
  const wasWaiting = (route.caravanWaitTicks ?? 0) > 0;
  if (wasWaiting) {
    route.caravanWaitTicks = Math.max(0, (route.caravanWaitTicks ?? 0) - step);
  }
  if ((route.caravanWaitTicks ?? 0) > 0) return;
  const leg = route.caravanLeg ?? 'outbound';
  // Partner unloads once its wait expires; at home, retry only after a full-store cooldown.
  if (leg !== 'at_partner' && !(leg === 'inbound' && wasWaiting)) return;

  tryAdvanceCaravanLeg(state, carrier);
}

export function tickTradeCaravans(
  state: WorldState,
  ctx: TickContext,
  /** Ticks advanced per call — the cadence of the layer that calls this. */
  step: number,
): void {
  for (let i = 0; i < state.tradeRoutes.length; i++) {
    const route = state.tradeRoutes[i];
    // Pending exports belong to this route even if it is later deactivated.
    settlePendingReturns(state, route);
    if (!route.active) continue;
    enrichTradeRoute(route, state, i);

    const carrier = findActiveTradeCarrier(state, route);
    if (!carrier) {
      // A carrier that vanished mid-trip must not keep the trip deadline as its departure gate.
      if (route.caravanCarrierId != null) route.nextDepartureTick = undefined;
      route.caravanCarrierId = undefined;
      route.caravanLeg = undefined;
      route.caravanWaitTicks = undefined;
      if (route.nextDepartureTick == null) {
        scheduleTradeRouteDeparture(state, route);
      }
      if (!route.pendingRefund && state.tick >= (route.nextDepartureTick ?? 0)) {
        spawnCaravan(state, route, ctx);
      }
      continue;
    }

    // Bounded resolution: a trip past its deadline returns the reserved exports and frees the route.
    route.nextDepartureTick ??= state.tick + caravanTripDeadlineTicks(state, route);
    if (state.tick >= route.nextDepartureTick) {
      abandonCaravan(state, route, carrier);
      continue;
    }

    countDownCaravanWait(state, route, carrier, step);
  }
}

export function findTradeRouteForCarrier(state: WorldState, carrier: Entity): TradeRoute | undefined {
  return state.tradeRoutes.find(route => route.active && isTradeCarrierForRoute(route, carrier));
}

export function getCaravanMoveTarget(
  state: WorldState,
  entity: Entity,
): { x: number; y: number; speedMult: number } | null {
  const route = findTradeRouteForCarrier(state, entity);
  if (!route || route.partnerX == null || route.partnerY == null) return null;

  const leg = route.caravanLeg ?? 'outbound';
  if (leg === 'outbound' || leg === 'at_partner') {
    return { x: route.partnerX, y: route.partnerY, speedMult: CARAVAN_OUTBOUND_SPEED_MULT };
  }
  const hub = getTradeHubCenter(state);
  return { x: hub.x, y: hub.y, speedMult: CARAVAN_INBOUND_SPEED_MULT };
}

export function tryAdvanceCaravanLeg(state: WorldState, entity: Entity): void {
  const route = findTradeRouteForCarrier(state, entity);
  if (!route || route.partnerX == null || route.partnerY == null) return;

  const leg = route.caravanLeg ?? 'outbound';

  if (leg === 'outbound') {
    const dist = Math.hypot(route.partnerX - entity.x, route.partnerY - entity.y);
    if (dist > TRADE_CARAVAN_ARRIVAL_DIST) return;
    route.caravanLeg = 'at_partner';
    route.caravanWaitTicks = getPartnerWaitTicks();
    // Docked: the cargo decision gets the unload wait plus a short grace, never the whole trip budget.
    route.nextDepartureTick = Math.min(
      route.nextDepartureTick ?? Infinity,
      state.tick + getPartnerWaitTicks() + ticksForDays(CARAVAN_CARGO_GRACE_DAYS),
    );
    addFloatingText(state, entity.x, entity.y - 20, `📦 At ${route.targetName}`, '#fbbf24');
    return;
  }

  if (leg === 'at_partner') {
    if ((route.caravanWaitTicks ?? 0) > 0) return;

    // ER-12: exports were already reserved at departure — only imports need room.
    const reward = getTradeRouteReward(route, tradeMultiplier(state));
    if (!canStoreImports(state, reward)) {
      addFloatingText(state, entity.x, entity.y - 16, 'Partner holding cargo — storage full', '#ef4444');
      route.caravanWaitTicks = EVENT_INTERVAL.tradeRoute / 4;
      return;
    }

    route.caravanLeg = 'inbound';
    route.caravanWaitTicks = 0;
    // The return leg gets its own bounded window instead of inheriting the dock's cargo deadline.
    route.nextDepartureTick = state.tick + caravanTripDeadlineTicks(state, route);
    addFloatingText(state, entity.x, entity.y - 20, '🚚 Returning home…', '#a3e635');
    return;
  }

  if (leg === 'inbound') {
    if ((route.caravanWaitTicks ?? 0) > 0) return;
    const hub = getTradeHubCenter(state);
    const dist = Math.hypot(hub.x - entity.x, hub.y - entity.y);
    if (dist > TRADE_CARAVAN_ARRIVAL_DIST) return;
    const reward = getTradeRouteReward(route, tradeMultiplier(state, hub));
    // Partner-side capacity was only a forecast: production can fill the store on the way home.
    // Never mark delivery complete while addResource would clamp any of the cargo away.
    if (!canStoreImports(state, reward)) {
      route.caravanWaitTicks = EVENT_INTERVAL.tradeRoute / 4;
      addFloatingText(state, entity.x, entity.y - 16, 'Home storage full — caravan waiting', '#ef4444');
      return;
    }

    const goldGained = applyImports(state, reward);
    route.caravansCompleted = (route.caravansCompleted ?? 0) + 1;
    state.lifetimeStats = {
      ...state.lifetimeStats,
      tradeCaravansCompleted: state.lifetimeStats.tradeCaravansCompleted + 1,
      goldFromTradeRoutes: state.lifetimeStats.goldFromTradeRoutes + goldGained,
    };

    addNotification(
      state,
      'Caravan returned',
      `${route.targetName} — round trip complete (+${goldGained > 0 ? `${goldGained}g` : 'goods'})`,
      'success',
    );
    logEvent(state, 'trade', `Caravan returned from ${route.targetName} (trip #${route.caravansCompleted})`, entity.name);
    removeCarrier(state, route, entity);
    scheduleTradeRouteDeparture(state, route);
  }
}
