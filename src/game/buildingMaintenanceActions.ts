import { getAvailableStorageHeadroom } from './resourceUtils';
import { moveResident } from './housingPipeline';
import { isStripBuildType, MAX_STRIP_SEGMENTS } from './stripBuild';
import type { Building, WorldState } from './gameTypes';
import { BuildingType, LEVEL_BENEFIT_BUILDING_TYPES } from './gameTypes';
import { getBuildingConfig } from './buildingConfig';
import { addResource, computeStorageMax, updateStorageCaps } from './economy';
import { getBuildingCenter } from './buildingGeometry';
import { addFloatingText, addNotification, createDeathParticles, impulseScreenShake } from './simEffects';
import { assignMissingWorkers, removeWorkerTransition, restoreWorkerRosterAfterCustody } from './workforce';
import { unindexAdjacency } from './adjacencyIndex';
import { allPlayerHumans } from './playerHuman';
import { getResidenceCapacity, isResidenceBuildingType } from './housingModel';
import { assignMissingResidences } from './housingPipeline';
import { buildHousingUnits } from './housingPipeline';
import { invalidatePopulationSnapshotCache } from './populationGrowth';

/** The repair owner's materials. Exported so a spender can leave the price of one repair behind. */
export const REPAIR_COST = { wood: 10, stone: 5 } as const;
const BUILDING_REFUND_RATIO = 0.5;
const MAX_DEMOLITION_EFFECTS = 8;
export const MAX_COUNCIL_DEMOLITIONS = 50;
/** Upgrade ceiling: a completed building may reach this level, no further. */
const MAX_BUILDING_LEVEL = 3;

/** Reason returned for a type whose level buys nothing; the UI hides the upgrade button for it. */
const NO_LEVEL_BENEFIT_REASON = 'This building does not have levels';

/**
 * Whether a level of this building type changes anything at all. The whole rule is membership of
 * `LEVEL_BENEFIT_BUILDING_TYPES`, which lists every type whose level some code reads.
 */
export function buildingTypeHasLevelBenefit(type: BuildingType): boolean {
  return LEVEL_BENEFIT_BUILDING_TYPES.has(type);
}

/**
 * Whether `repairBuilding` would actually restore this building: it exists, stands complete,
 * is damaged, and its fixed cost is affordable. Single definition of the repair rule.
 */
export function getRepairBuildingEligibility(
  state: WorldState,
  buildingId: number,
): { ok: boolean; blockReason?: string } {
  return getRepairBuildingEligibilityFor(state, state.buildings.find((candidate) => candidate.id === buildingId));
}

/** Structural eligibility is independent of the current repair budget. */
export function getRepairStructureEligibility(building: Building | undefined): { ok: boolean; blockReason?: string } {
  if (!building) return { ok: false, blockReason: 'No such building' };
  if (!building.completed) return { ok: false, blockReason: 'Still under construction' };
  if (building.health >= building.maxHealth) return { ok: false, blockReason: 'Already at full health' };
  return { ok: true };
}

/** Same repair rule without an O(buildings) ID lookup inside a batch sweep. */
export function getRepairBuildingEligibilityFor(
  state: Pick<WorldState, 'resources'>,
  building: Building | undefined,
): { ok: boolean; blockReason?: string } {
  const structural = getRepairStructureEligibility(building);
  if (!structural.ok) return structural;
  if (state.resources.wood < REPAIR_COST.wood || state.resources.stone < REPAIR_COST.stone) {
    return { ok: false, blockReason: `Need ${REPAIR_COST.wood}w ${REPAIR_COST.stone}s` };
  }
  return { ok: true };
}

/** Repair a completed damaged building for the established fixed resource cost. */
export function repairBuilding(
  originalState: WorldState,
  buildingId: number,
  ownership: 'isolated' | 'owned' = 'isolated',
): WorldState {
  const state = ownership === 'owned' ? originalState : structuredClone(originalState);
  const building = state.buildings.find((candidate) => candidate.id === buildingId);
  if (!building) return state;

  const eligibility = getRepairBuildingEligibility(originalState, buildingId);
  if (!eligibility.ok) {
    // An unfinished or already whole building stays silent (the UI never
    // offers the button); a real repair the colony cannot pay for shows the cost.
    const structural = getRepairStructureEligibility(building);
    if (structural.ok) {
      const centre = getBuildingCenter(building);
      addFloatingText(
        state,
        centre.x,
        centre.y,
        eligibility.blockReason ?? 'Cannot repair',
        '#ef4444',
      );
    }
    return state;
  }

  state.resources.wood -= REPAIR_COST.wood;
  state.resources.stone -= REPAIR_COST.stone;
  building.health = building.maxHealth;
  createDeathParticles(state, building.x, building.y, '#22c55e', 10, 'sparkle');
  addFloatingText(state, building.x, building.y - 10, 'Repaired!', '#22c55e');
  return state;
}

/** Preview a repair batch in requested priority order using the same gate as the command. */
export function previewRepairBuildings(state: Pick<WorldState, 'buildings' | 'resources'>, buildingIds: readonly number[]) {
  const buildings = new Map(state.buildings.map(building => [building.id, building]));
  const resources = { ...state.resources };
  const repairableIds: number[] = [];
  const blocked: { buildingId: number; reason: string }[] = [];
  for (const id of new Set(buildingIds)) {
    const eligibility = getRepairBuildingEligibilityFor({ resources }, buildings.get(id));
    if (!eligibility.ok) {
      blocked.push({ buildingId: id, reason: eligibility.blockReason ?? 'Cannot repair' });
      continue;
    }
    repairableIds.push(id);
    resources.wood -= REPAIR_COST.wood;
    resources.stone -= REPAIR_COST.stone;
  }
  return {
    repairableIds,
    blocked,
    cost: { wood: repairableIds.length * REPAIR_COST.wood, stone: repairableIds.length * REPAIR_COST.stone },
    remaining: { wood: resources.wood, stone: resources.stone },
  };
}

/** Repair several structures in requested priority order, repricing against the live stock. */
export function repairBuildings(
  originalState: WorldState,
  buildingIds: readonly number[],
  ownership: 'isolated' | 'owned' = 'isolated',
): WorldState {
  if (buildingIds.length === 0) return originalState;
  const state = ownership === 'owned' ? originalState : structuredClone(originalState);
  const plan = previewRepairBuildings(state, buildingIds);
  const repairable = new Set(plan.repairableIds);
  let first: Building | undefined;
  for (const building of state.buildings) {
    if (!repairable.has(building.id)) continue;
    building.health = building.maxHealth;
    first ??= building;
  }
  state.resources.wood -= plan.cost.wood;
  state.resources.stone -= plan.cost.stone;
  if (first) {
    // One brief effect per batch, not hundreds of notifications or particles.
    addFloatingText(state, first.x, first.y - 10, `Repaired ${plan.repairableIds.length} structures`, '#22c55e');
  }
  return state;
}

export function getBuildingUpgradeCost(building: Building): { wood: number; stone: number; gold: number } {
  return {
    wood: 50 * building.level,
    stone: 25 * building.level,
    gold: 50 * building.level,
  };
}

/**
 * The upgrade owner's structural gate, independent of price: complete, below the ceiling and a type
 * whose level is read. UI surfaces ask this instead of probing the price gate with fake resources.
 */
export function canUpgradeBuildingStructurally(
  building: Building,
): { ok: boolean; blockReason?: string } {
  if (!building.completed) return { ok: false, blockReason: 'Still under construction' };
  if (building.level >= MAX_BUILDING_LEVEL) {
    return { ok: false, blockReason: `Already level ${MAX_BUILDING_LEVEL}` };
  }
  if (!buildingTypeHasLevelBenefit(building.type)) {
    return { ok: false, blockReason: NO_LEVEL_BENEFIT_REASON };
  }
  return { ok: true };
}

/**
 * Whether `upgradeBuilding` would actually raise this building a level: it exists, stands complete,
 * is below the ceiling, has a level benefit, and its cost is affordable.
 */
export function getBuildingUpgradeEligibility(
  state: WorldState,
  buildingId: number,
): { ok: boolean; blockReason?: string } {
  const building = state.buildings.find((candidate) => candidate.id === buildingId);
  if (!building) return { ok: false, blockReason: 'No such building' };
  const structural = canUpgradeBuildingStructurally(building);
  if (!structural.ok) return structural;

  const { wood: costWood, stone: costStone, gold: costGold } = getBuildingUpgradeCost(building);
  if (state.resources.wood < costWood || state.resources.stone < costStone || state.resources.gold < costGold) {
    return { ok: false, blockReason: `Need ${costWood}w ${costStone}s ${costGold}g` };
  }
  return { ok: true };
}

export function upgradeBuilding(
  originalState: WorldState,
  buildingId: number,
  ownership: 'isolated' | 'owned' = 'isolated',
): WorldState {
  const originalBuilding = originalState.buildings.find((candidate) => candidate.id === buildingId);
  if (!originalBuilding) return originalState;

  const eligibility = getBuildingUpgradeEligibility(originalState, buildingId);
  const structural = !originalBuilding.completed
    || originalBuilding.level >= MAX_BUILDING_LEVEL
    || !buildingTypeHasLevelBenefit(originalBuilding.type);
  if (!eligibility.ok && structural) return originalState;

  // The worker already owns its state. Isolated callers retain their copy-on-write contract.
  const state = ownership === 'owned' ? originalState : structuredClone(originalState);
  const building = state.buildings.find((candidate) => candidate.id === buildingId)!;
  if (!eligibility.ok) {
    const centre = getBuildingCenter(building);
    addFloatingText(
      state,
      centre.x,
      centre.y,
      eligibility.blockReason ?? 'Cannot upgrade',
      '#ef4444',
    );
    return state;
  }

  const { wood: costWood, stone: costStone, gold: costGold } = getBuildingUpgradeCost(building);
  state.resources.wood -= costWood;
  state.resources.stone -= costStone;
  state.resources.gold -= costGold;
  building.level += 1;
  if (building.type === BuildingType.Silo || building.type === BuildingType.WoodStorehouse) {
    updateStorageCaps(state);
  }
  // Bed capacity is level-dependent, and the population snapshot cache would keep reporting the
  // pre-upgrade count until the next tick.
  invalidatePopulationSnapshotCache(state);

  if (isResidenceBuildingType(building.type)) {
    const capacity = getResidenceCapacity(building);
    assignMissingResidences(allPlayerHumans(state.entities), state.buildings, state.entities);
    addFloatingText(state, building.x, building.y - 15, `Expanded! Fits ${capacity} residents`, '#3b82f6');
    addNotification(
      state,
      'Home expanded',
      `${getBuildingConfig(building.type).label} now holds ${capacity} family members.`,
      'success',
    );
  } else {
    addFloatingText(state, building.x, building.y - 15, `Upgraded to Lv.${building.level}!`, '#3b82f6');
  }

  createDeathParticles(state, building.x, building.y, '#3b82f6', 15, 'star');
  impulseScreenShake(state, 3);
  return state;
}

/** Clear every assignment which references a building before it leaves authoritative state. */
function clearAssignmentsForDemolishedBuilding(
  state: WorldState,
  buildingIds: ReadonlySet<number>,
): { residents: Set<number>; workforce: boolean } {
  const affected = { residents: new Set<number>(), workforce: false };
  for (const entity of state.entities) {
    if (entity.workerBuildingId != null && buildingIds.has(entity.workerBuildingId)) {
      removeWorkerTransition(entity, state.buildings);
      affected.workforce = true;
    }
    if (entity.residenceBuildingId != null && buildingIds.has(entity.residenceBuildingId)) {
      moveResident(entity, undefined, 'demolition', { buildings: state.buildings });
      affected.residents.add(entity.id);
    }
    if (entity.prisonBuildingId != null && buildingIds.has(entity.prisonBuildingId)) {
      entity.prisonBuildingId = undefined;
      entity.prisonerUntilTick = undefined;
      entity.prisonSentenceCrime = undefined;
      // The post may have been backfilled while jailed; never leave an over-cap pointer behind.
      restoreWorkerRosterAfterCustody(entity, state.buildings);
      affected.residents.add(entity.id);
      affected.workforce = true;
    }
  }
  return affected;
}

/** The one owner of "a building leaves authoritative state": the completed-building counter, the
 *  adjacency index, its `state.adjacency` shadow and the road cache. Callers own why + assignments. */
export function removeBuildingFromState(state: WorldState, building: Building): void {
  removeBuildingsFromState(state, [building]);
}

/** Remove a batch through the same topology and completed-building counter owner. */
function removeBuildingsFromState(state: WorldState, buildings: readonly Building[]): void {
  const removedIds = new Set<number>();
  let completed = 0;
  for (const building of buildings) {
    removedIds.add(building.id);
    unindexAdjacency(state, building.id);
    if (building.type === BuildingType.Road) {
      state.roadAvoidance = undefined;
      state.roadAvoidanceStamp = undefined;
    }
    if (building.completed) completed++;
  }
  state.adjacency = undefined;
  state.buildings = state.buildings.filter((candidate) => !removedIds.has(candidate.id));
  state.totalBuildingsCompleted = Math.max(0, state.totalBuildingsCompleted - completed);
}

/**
 * Half a removed building's build cost, credited through `addResource` (storage-cap owner) so the
 * refund clamps. One owner for the refund rule; returns what was actually accepted.
 */
function buildingRefundOffer(type: BuildingType): { wood: number; stone: number; gold: number } {
  const { cost } = getBuildingConfig(type);
  return { wood: Math.floor(cost.wood * BUILDING_REFUND_RATIO), stone: Math.floor(cost.stone * BUILDING_REFUND_RATIO), gold: Math.floor(cost.gold * BUILDING_REFUND_RATIO) };
}

export function refundBuildingCost(state: WorldState, type: BuildingType): { wood: number; stone: number; gold: number } {
  const offer = buildingRefundOffer(type);
  return { wood: addResource(state, 'wood', offer.wood), stone: addResource(state, 'stone', offer.stone), gold: addResource(state, 'gold', offer.gold) };
}

/** A confirmed council selection cannot silently become a partial removal. */
function councilDemolitionSites(state: WorldState, ids: readonly number[]) {
  if (!ids.length || ids.length > MAX_COUNCIL_DEMOLITIONS || new Set(ids).size !== ids.length) return null;
  const selected = new Set(ids);
  const sites = state.buildings.filter(building => selected.has(building.id));
  return sites.length === ids.length ? sites : null;
}

/** Direct impact only; existing housing/workforce owners reconcile affected assignments after removal. */
export function previewCouncilDemolition(state: WorldState, ids: readonly number[]) {
  const sites = councilDemolitionSites(state, ids);
  if (!sites) return null;
  const selected = new Set(sites.map(site => site.id));
  const remaining = state.buildings.filter(site => !selected.has(site.id));
  const offered = { wood: 0, stone: 0, gold: 0 };
  for (const site of sites) {
    const offer = buildingRefundOffer(site.type);
    for (const key of ['wood', 'stone', 'gold'] as const) offered[key] += offer[key];
  }
  // The actual owner credits refund before updating capacity; over-cap stores are not destroyed.
  const refund = { wood: 0, stone: 0, gold: 0 };
  for (const key of ['wood', 'stone', 'gold'] as const) refund[key] = Math.min(offered[key], getAvailableStorageHeadroom(state, key));
  const capacity = computeStorageMax(remaining);
  const overCapacity = { wood: 0, stone: 0, gold: 0, food: 0, iron: 0 };
  for (const key of ['wood', 'stone', 'gold', 'food', 'iron'] as const) {
    const returned = key === 'food' || key === 'iron' ? 0 : refund[key];
    overCapacity[key] = Math.max(0, state.resources[key] + returned - capacity[key]);
  }
  const affected = { home: 0, job: 0, school: 0, custody: 0 };
  for (const person of state.entities) {
    if (!person.alive) continue;
    if (selected.has(person.residenceBuildingId ?? -1)) affected.home++;
    if (selected.has(person.workerBuildingId ?? -1)) affected.job++;
    if (selected.has(person.schoolBuildingId ?? -1)) affected.school++;
    if (selected.has(person.prisonBuildingId ?? -1)) affected.custody++;
  }
  return { ids: sites.map(site => site.id), sites: sites.map(site => ({ id: site.id, label: getBuildingConfig(site.type).label })), offered, refund, capacity, overCapacity, affected,
    displacedCrewSlots: sites.reduce((count, site) => count + (!site.completed ? site.occupants.length : 0), 0) };
}

export function demolishCouncilSelection(state: WorldState, ids: readonly number[]): WorldState {
  const sites = councilDemolitionSites(state, ids);
  return sites ? demolishBuildingsInPlace(state, sites.map(site => site.id)) : state;
}

/** A completed player gate toggles between an open passage and a solid obstacle. */
export function toggleWallGate(
  originalState: WorldState,
  buildingId: number,
  ownership: 'isolated' | 'owned' = 'isolated',
): WorldState {
  const gate = originalState.buildings.find((building) => building.id === buildingId);
  if (!gate || gate.type !== BuildingType.WallGate || !gate.completed) {
    return originalState;
  }
  const state = ownership === 'owned' ? originalState : structuredClone(originalState);
  const replacement = state.buildings.find((building) => building.id === buildingId)!;
  replacement.gateClosed = replacement.gateClosed !== true;
  return state;
}

export function demolishBuildingInPlace(state: WorldState, buildingId: number, cause: 'demolition' | 'raid' = 'demolition'): WorldState {
  return demolishBuildingsInPlace(state, [buildingId], cause);
}

/** Batch destruction clears assignments once and reconciles only after every structure is gone. */
export function demolishBuildingsInPlace(state: WorldState, buildingIds: readonly number[], cause: 'demolition' | 'raid' = 'demolition'): WorldState {
  if (buildingIds.length === 0) return state;
  const requested = new Set(buildingIds);
  const buildings = state.buildings.filter(
    (building) => requested.has(building.id),
  );
  if (buildings.length === 0) return state;
  const affected = clearAssignmentsForDemolishedBuilding(state, new Set(buildings.map((building) => building.id)));
  for (const [index, building] of buildings.entries()) {
    if (!building.completed && building.occupants.length > 0) affected.workforce = true;
    const refund = cause === 'raid' ? { wood: 0, stone: 0 } : refundBuildingCost(state, building.type);
    if (index >= MAX_DEMOLITION_EFFECTS) continue;
    createDeathParticles(state, building.x, building.y, '#71717a', 25, 'smoke');
    addFloatingText(state, building.x, building.y - 10, cause === 'raid' ? 'Destroyed in battle'
      : `Refunded: ${refund.wood}w ${refund.stone}s`, '#eab308');
  }
  impulseScreenShake(state, 4);
  removeBuildingsFromState(state, buildings);
  updateStorageCaps(state);
  invalidatePopulationSnapshotCache(state);
  if (affected.residents.size > 0 || affected.workforce) {
    const humans = allPlayerHumans(state.entities);
    if (affected.residents.size > 0) {
      const displacedHouseholds = buildHousingUnits(humans)
        .filter((unit) => unit.some((human) => affected.residents.has(human.id)))
        .flat();
      if (displacedHouseholds.length > 0) {
        assignMissingResidences(displacedHouseholds, state.buildings, state.entities, state.tick);
      }
    }
    if (affected.workforce) assignMissingWorkers(humans, state.buildings, state);
  }
  return state;
}

/** Strip selection delegates demolition, assignment cleanup, and refunds to the shared batch owner. */
export function demolishStripBuildingsInPlace(state: WorldState, buildingIds: readonly number[]): WorldState {
  if (buildingIds.length === 0 || buildingIds.length > MAX_STRIP_SEGMENTS) return state;
  const wanted = new Set(buildingIds);
  if (wanted.size !== buildingIds.length) return state;
  const selected = state.buildings.filter((building) => wanted.has(building.id)
    && isStripBuildType(building.type));
  return demolishBuildingsInPlace(state, selected.map((building) => building.id));
}
