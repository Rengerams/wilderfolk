import { needsMedicalCare } from './hospitalCare';
import { getLocalEmergency } from './worldEvents';

import type { Building, HuntingSpotPrey, Resources, WorldState } from './gameTypes';
import { canBuildLeaderHouse } from './leaderHouseExpansion';
import { BUILDING_CONFIGS, BUILDING_JOB_TYPES, BuildingType, EntityType, GRID_SIZE, PATH_CELL } from './gameTypes';
import type { ForgeOrderId } from './gameTypes';
import { WORKER_CMD_PROTO, type WorkerCommand } from './simWorker/commands';
import { buildStripPreview } from './buildingPlacementActions';
import { canPlaceBuilding } from './placementUtils';
import { districtAt, preferredDistrictsForBuilding } from './districts';
import { getBuildingCenter } from './buildingGeometry';
import {
  getBuildingFootprintForType,
  snapBuildingCenter,
  type BuildingRotation,
} from './buildingRotation';
import { canAfford, consumeResources } from './resourceUtils';
import { formatResourceCostNeed } from './resourceCost';
import { isBuildingTechUnlocked } from './placementUtils';
import { PLACEMENT_FAILURE_LABELS, getPlaceBuildingFailureLabel } from './buildingPlacementLabels';
import { countHomelessSettlers, isHomelessSettler, isResidenceBuilding } from './housingModel';
import { collectFamilyHousingShortages } from './housingPipeline';
import { isPlayerHuman, playerHumanCount } from './playerHuman';
import { HUMAN_ADULT_MIN_AGE } from './daycycleconstants';
import { getEcosystemHealth } from './dailyEcology';
import { computeVillageStats } from './uiSimSummary';
import { getPlayerCampCenter, getRaidChoiceEligibility, canLaunchRaidOnRival } from './frontierCombat';
import { HUNTING_SPOT_SEARCH_RADIUS_PX, huntingSpotPreyTypes } from './huntingSpot';
import { getEffectiveBedCapacity, getOpenPlayerBeds, getLivePlayerPopulation } from './populationGrowth';
import { canHostTownFestival } from './townHall';
import { findCompletedBuilding } from './buildings';
import { canStartResearch } from './research';
import { getDiplomacyChoiceEligibility, getPeaceTreatyEligibility, getRivalGiftEligibility, getRivalTradePactEligibility, getShowStrengthEligibility } from './rivalDiplomacy';
import { VirtualPlayer } from './gameConstants';
import { dailyFoodNeedForSettlers, getRecentFoodFlow, isMeasuredFoodDeficit, isProjectedFoodShortfall } from './economyLedger';
import { computeStorageMax, winterHeatingReserve } from './economy';
import { getStoryChoiceEligibility } from './storyEvents';
import type { DiplomacyEvent, RaidEvent, StoryEvent } from './gameTypes';
import {
  buildingTypeHasLevelBenefit,
  getBuildingUpgradeCost,
  getBuildingUpgradeEligibility,
  getRepairBuildingEligibilityFor,
  REPAIR_COST,
} from './buildingMaintenanceActions';
import { collectHousingDiagnostics } from './housingDiagnostics';
import { getForgeBlockReason, getForgeOrder } from './forge';
import { mineOreForMode, type MineMode } from './buildings';
import { getWorkshopRecipe, canAffordWorkshopRecipe, WORKSHOP_RECIPES, type WorkshopRecipe } from './workshops';
import {
  getRecruitSettlerEligibility,
  getTameEntityEligibility,
  getTameFoodCost,
} from './settlerInteractionActions';
import { canEstablishTradeRoute } from './tradeCaravans';
import { getHourOfDay } from './dayCycle';
import {
  DEFAULT_WORK_SCHEDULE,
  getWorkSchedule,
  getWorkScheduleLabel,
  validateWorkSchedule,
} from './workSchedule';
import {
  DEFAULT_HOTEL_SCHEDULE,
  DEFAULT_TAVERN_SCHEDULE,
  getVenueSchedule,
  getVenueScheduleLabel,
  validateVenueSchedule,
  type VenueScheduleKind,
} from './venueSchedule';
import { findPath, getPathGrid, getReadOnlyPathGrid, pathWaypoints, type PathGrid } from './pathfinding';
import { createBuilding } from './worldGen';
import { MAX_ASSIGNABLE_COMMUTE_HOURS, quoteBuildingCommute, straightLineCommuteLowerBoundHours } from './commuteReach';
import { SPECIES_CONFIG } from './speciesConfig';
import { inferStripRotation, type StripSegment } from './stripBuild';

/** One proposed auto-play action plus the short player-facing reason for it. */
export interface VirtualPlayerDecision {
  // Explicit player-action allowlist: no staffing, debugging or internal simulation commands.
  command: Extract<WorkerCommand, { op:
    | 'startBuilding' | 'placeStripChain' | 'repairBuilding' | 'repairBuildings'
    | 'upgradeBuilding' | 'demolishBuilding' | 'setMineMode' | 'setHuntingSpotPrey'
    | 'setWorkshopRecipe' | 'queueForgeOrder' | 'recruitSettler' | 'tameEntity'
    | 'respondToRaidEvent' | 'respondToOutgoingRaidEvent' | 'respondToDiplomacyEvent'
    | 'respondToStoryEvent' | 'startResearch' | 'hostTownFestival'
    | 'setWorkSchedule' | 'setVenueSchedule' | 'sendRivalGift' | 'showStrengthToRival'
    | 'signPeaceTreaty' | 'establishRivalTradePact' | 'establishTradeRoute' | 'launchRaidOnRival'
  }>;
  reason: string;
}

/** Building types the auto-player counts as food producers (see `decideFood`). */
export const FOOD_PRODUCER_TYPES: readonly BuildingType[] = [
  BuildingType.Farm,
  BuildingType.Greenhouse,
  BuildingType.FishingSpot,
  BuildingType.HuntingSpot,
];

/** Card choices all share this shape (raid, diplomacy, story, request). */
interface CardChoice {
  id: string;
  label?: string;
}

const PREFERRED_CHOICE_PATTERN =
  /defend|defence|defense|fight|resist|barricade|stand firm|sign peace|accept|agree|help/i;

function pickChoice(choices: readonly CardChoice[] | undefined): CardChoice | null {
  if (!choices || choices.length === 0) return null;
  for (const choice of choices) {
    if (PREFERRED_CHOICE_PATTERN.test(`${choice.id} ${choice.label ?? ''}`)) return choice;
  }
  return choices[0];
}

/** Prefer a firm answer, but only if the real diplomacy owner would allow it. */
function pickAffordableDiplomacyChoice(
  state: WorldState,
  event: DiplomacyEvent,
): CardChoice | null {
  const choices = event.choices;
  if (!choices || choices.length === 0) return null;

  const preferred = pickChoice(choices);
  if (preferred && getDiplomacyChoiceEligibility(state, event, preferred.id).ok) {
    return preferred;
  }

  for (const choice of choices) {
    if (getDiplomacyChoiceEligibility(state, event, choice.id).ok) return choice;
  }
  return null;
}

function pickEligibleRaidChoice(state: WorldState, event: RaidEvent): CardChoice | null {
  const choices = event.choices;
  if (!choices || choices.length === 0) return null;

  const preferred = pickChoice(choices);
  if (preferred && getRaidChoiceEligibility(state, event, preferred.id).ok) {
    return preferred;
  }

  for (const choice of choices) {
    if (getRaidChoiceEligibility(state, event, choice.id).ok) return choice;
  }
  return null;
}

function pickEligibleStoryChoice(state: WorldState, event: StoryEvent): CardChoice | null {
  const choices = event.choices;
  if (!choices || choices.length === 0) return null;

  const preferred = pickChoice(choices);
  if (preferred && getStoryChoiceEligibility(state, event, preferred.id).ok) {
    return preferred;
  }

  for (const choice of choices) {
    if (getStoryChoiceEligibility(state, event, choice.id).ok) return choice;
  }
  return null;
}


/**
 * True when the larder covers at least `days` of the colony's daily food need: one definition of the
 * bot's "there is food to spare" policy, used by every optional step.
 */
function hasFoodMargin(state: WorldState, days: number): boolean {
  const settlers = playerHumanCount(state.entities);
  if (settlers <= 0) return false;
  return (state.resources.food ?? 0) >= dailyFoodNeedForSettlers(settlers) * days;
}

/** Spare assignable beds the village keeps ahead of need (`VirtualPlayer.SPARE_BED_*`). */
function spareBedReserve(state: WorldState): number {
  return Math.max(
    VirtualPlayer.SPARE_BED_FLOOR,
    Math.ceil(adultSettlerCount(state) * VirtualPlayer.SPARE_BED_RATIO),
  );
}

/** Bootstrap crop-footprint heuristic for colonies without measured food history: not a yield
 * equivalence, and fishing/hunting do not count as crop capacity. Industry uses adult labour.
 */
function wantedBootstrapCropSiteCount(state: WorldState, settlersPerCropSite: number): number {
  return Math.max(1, Math.ceil(playerHumanCount(state.entities) / settlersPerCropSite));
}

/** Industrial production scales with the available adult labor pool. */
function wantedProducerCount(state: WorldState, perProducer: number): number {
  return Math.max(1, Math.ceil(adultSettlerCount(state) / perProducer));
}

/** Completed, player-owned producers of `type`. */
function completedProducerCount(state: WorldState, type: BuildingType): number {
  return state.buildings.filter(
    (building) => building.type === type && building.completed,
  ).length;
}

/**
 * Leave the repair owner's own materials in store, whatever else is spent — the floor under every
 * build the bot proposes.
 */
function canAffordKeepingRepair(state: WorldState, cost: Partial<Resources>): boolean {
  return canAfford(state, {
    ...cost,
    wood: (cost.wood ?? 0) + REPAIR_COST.wood + winterHeatingReserve(state.tick, playerHumanCount(state.entities)),
    stone: (cost.stone ?? 0) + REPAIR_COST.stone,
  });
}

/** Ordinary spending cannot consume the wood needed before the next production day. */
function canAffordKeepingHeating(state: WorldState, cost: Partial<Resources>): boolean {
  if (!canAfford(state, cost)) return false;
  const wood = cost.wood ?? 0;
  return wood <= 0 || state.resources.wood - wood >= winterHeatingReserve(state.tick, playerHumanCount(state.entities));
}

/**
 * The floor every *optional* build leaves behind: the repair owner's materials (`REPAIR_COST`) and
 * the food buffer, so building ahead can never leave a damaged building unrepairable.
 */
function canSpendKeepingReserve(state: WorldState, cost: Partial<Resources>): boolean {
  if (!hasFoodMargin(state, VirtualPlayer.FOOD_BUFFER_DAYS)) return false;
  return canAffordKeepingRepair(state, cost);
}

/** Visible residence locations, not predictions of individual staffing. Unhoused adults can walk from their current location. */
function workplaceOrigins(state: WorldState): (Building | { x: number; y: number })[] {
  const occupied = new Set(state.entities.filter(person => person.alive && isPlayerHuman(person)
    && person.age >= HUMAN_ADULT_MIN_AGE).map(person => person.residenceBuildingId));
  return [...state.buildings.filter(home => isResidenceBuilding(home) && occupied.has(home.id)),
    ...state.entities.filter(person => person.alive && isPlayerHuman(person)
      && person.age >= HUMAN_ADULT_MIN_AGE && person.residenceBuildingId == null)];
}

/** A producer is useful only if a real route reaches it within the existing commute policy. */
function hasCommutableOrigin(origins: readonly ({ x: number; y: number } | Building)[], site: Building, grid: PathGrid): boolean {
  const speed = SPECIES_CONFIG[EntityType.Human].speed;
  const candidates = origins.map(origin => ({ origin, bound: straightLineCommuteLowerBoundHours(origin, site, speed) }))
    .filter(({ bound }) => bound <= MAX_ASSIGNABLE_COMMUTE_HOURS)
    .sort((a, b) => a.bound - b.bound);
  return candidates.some(({ origin }) => {
    const quote = quoteBuildingCommute(origin, site, speed, grid);
    return quote.status === 'priced' && quote.leadHours <= MAX_ASSIGNABLE_COMMUTE_HOURS;
  });
}

const MAX_DISTRICT_PRIORITY_CHECKS = 64;

/** Placement owner decides legality; callers may add a prey or route condition. */
function findPlacementSpot(
  state: WorldState,
  type: BuildingType,
  rotation: BuildingRotation,
  accept?: (spot: { x: number; y: number }) => boolean,
): { x: number; y: number } | null {
  const camp = getPlayerCampCenter(state, state.buildings);
  const { width, height } = getBuildingFootprintForType(type, rotation);
  const stepX = width + GRID_SIZE;
  const stepY = height + GRID_SIZE;
  const rings = VirtualPlayer.PLACEMENT_SEARCH_RINGS;
  const needsCommute = FOOD_PRODUCER_TYPES.includes(type) || INDUSTRY_BUILD_ORDER.some(entry => entry.type === type && type !== BuildingType.Store);
  const origins = needsCommute ? workplaceOrigins(state) : [];
  const currentGrid = needsCommute && state.worldMap && origins.length > 0
    ? getPathGrid(state.worldMap, state.buildings) : null;
  const accepts = (spot: { x: number; y: number }): boolean => {
    if (accept && !accept(spot)) return false;
    if (!currentGrid || !state.worldMap) return true;
    const candidate = createBuilding(type, spot.x, spot.y, -1, rotation);
    if (!hasCommutableOrigin(origins, candidate, currentGrid)) return false;
    // Confirm against the finished footprint.
    candidate.completed = true;
    return hasCommutableOrigin(origins, candidate, getReadOnlyPathGrid(state.worldMap, [...state.buildings, candidate]));
  };

  const preferred = preferredDistrictsForBuilding(state, type);
  let fallback: { x: number; y: number } | null = null;
  let priorityChecks = 0;
  // Preserve the first legal fallback.
  const considerSpot = (spot: { x: number; y: number }): boolean => {
    const wanted = preferred.length === 0 || districtAt(preferred, spot.x, spot.y) != null;
    if (fallback && (!wanted || priorityChecks >= MAX_DISTRICT_PRIORITY_CHECKS)) return false;
    if (wanted && preferred.length > 0) priorityChecks++;
    if (!canPlaceBuilding(state, type, spot.x, spot.y, rotation) || !accepts(spot)) return false;
    if (wanted) return true;
    fallback = spot;
    return false;
  };

  // Road frontage precedes camp rings.
  if (type !== BuildingType.Road) {
    const roads = state.buildings.filter((b) => b.type === BuildingType.Road && b.completed)
      .sort((a, b) => {
        const ac = getBuildingCenter(a);
        const bc = getBuildingCenter(b);
        const da = Math.hypot(ac.x - camp.x, ac.y - camp.y);
        const db = Math.hypot(bc.x - camp.x, bc.y - camp.y);
        return da - db || a.id - b.id;
      });
    for (const road of roads) {
      const { x: roadX, y: roadY } = getBuildingCenter(road);
      const horizontal = road.width >= road.height;
      for (const along of [0, -1, 1, -2, 2]) {
        for (const side of [-1, 1]) {
          const x = horizontal ? roadX + along * GRID_SIZE : roadX + side * (road.width / 2 + width / 2 + GRID_SIZE);
          const y = horizontal ? roadY + side * (road.height / 2 + height / 2 + GRID_SIZE) : roadY + along * GRID_SIZE;
          const spot = snapBuildingCenter(type, x, y, rotation);
          if (considerSpot(spot)) return spot;
        }
      }
    }
  }

  // Probe nearby marked district centres within the extra budget.
  const targetDistricts = [...preferred].sort((a, b) => {
    return Math.hypot((a.left + a.right) / 2 - camp.x, (a.top + a.bottom) / 2 - camp.y)
      - Math.hypot((b.left + b.right) / 2 - camp.x, (b.top + b.bottom) / 2 - camp.y) || a.id - b.id;
  }).slice(0, Math.floor(MAX_DISTRICT_PRIORITY_CHECKS / 9));
  for (const district of targetDistricts) {
    for (const dx of [0, -1, 1]) {
      for (const dy of [0, -1, 1]) {
        const spot = snapBuildingCenter(type, (district.left + district.right) / 2 + dx * stepX,
          (district.top + district.bottom) / 2 + dy * stepY, rotation);
        if (!districtAt(preferred, spot.x, spot.y) || priorityChecks >= MAX_DISTRICT_PRIORITY_CHECKS) continue;
        if (considerSpot(spot)) return spot;
      }
    }
  }

  // Ordinary camp-centred fallback.
  for (let ring = 0; ring <= rings; ring++) {
    for (let dx = -ring; dx <= ring; dx++) {
      for (let dy = -ring; dy <= ring; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
        const spot = snapBuildingCenter(type, camp.x + dx * stepX, camp.y + dy * stepY, rotation);
        if (considerSpot(spot)) return spot;
      }
    }
  }
  return fallback;
}

/**
 * Whether a spot could take safe quarry — deer or rabbits, never a wolf: a site that can only reach
 * wolves is one the bot does not raise, per the hunting owner's own prey rule.
 */
function huntingSpotHasSafePrey(state: WorldState, spot: { x: number; y: number }): boolean {
  const safePrey = new Set<EntityType>(
    huntingSpotPreyTypes('auto').filter((type) => type !== EntityType.Wolf),
  );
  return state.entities.some(
    (entity) =>
      entity.alive
      && entity.tamedBy == null
      && safePrey.has(entity.type)
      && Math.hypot(entity.x - spot.x, entity.y - spot.y) < HUNTING_SPOT_SEARCH_RADIUS_PX,
  );
}

/** The extra site condition a type must satisfy beyond the placement owner's own rules. */
function siteCondition(
  state: WorldState,
  type: BuildingType,
): ((spot: { x: number; y: number }) => boolean) | undefined {
  if (type === BuildingType.HuntingSpot) return (spot) => huntingSpotHasSafePrey(state, spot);
  return undefined;
}

function isUnderConstruction(state: WorldState, type: BuildingType): boolean {
  return state.buildings.find((building) => building.type === type && !building.completed) !== undefined;
}

/**
 * True when a food producer is standing with a crew or is going up. An unstaffed building produces
 * nothing, so it does not satisfy the ladder's food step.
 */
export function hasProductiveFoodProducer(state: WorldState): boolean {
  return state.buildings.some(
    (building) =>
      FOOD_PRODUCER_TYPES.includes(building.type)
      && (!building.completed || building.occupants.length > 0),
  );
}

/** 1 — answer the oldest open player card, if any. */
function answerOpenCard(state: WorldState): VirtualPlayerDecision | null {
  const raid = state.pendingRaidEvents?.[0];
  if (raid) {
    const choice = pickEligibleRaidChoice(state, raid);
    if (choice) {
      return {
        command: {
          proto: WORKER_CMD_PROTO,
          op: 'respondToRaidEvent',
          eventId: raid.id,
          choiceId: choice.id,
        },
        reason: `answer the raid — ${raid.rivalName} is on the march`,
      };
    }
  }

  const outgoing = state.pendingOutgoingRaidEvents?.[0];
  if (outgoing) {
    // A war-band report only offers the answer that matches its `rivalResponse`,
    // so the preferred choice is the one the owner accepts.
    const choice = pickChoice(outgoing.choices);
    if (choice) {
      return {
        command: {
          proto: WORKER_CMD_PROTO,
          op: 'respondToOutgoingRaidEvent',
          eventId: outgoing.id,
          choiceId: choice.id,
        },
        reason: `answer the war-band report — ${outgoing.rivalName} replied`,
      };
    }
  }

  const diplomacy = state.pendingDiplomacyEvents?.[0];
  if (diplomacy) {
    const choice = pickAffordableDiplomacyChoice(state, diplomacy);
    if (choice) {
      return {
        command: {
          proto: WORKER_CMD_PROTO,
          op: 'respondToDiplomacyEvent',
          eventId: diplomacy.id,
          choiceId: choice.id,
        },
        reason: `answer ${diplomacy.rivalName} — ${diplomacy.kind.replace(/_/g, ' ')}`,
      };
    }
  }

  const story = state.pendingStoryEvents?.[0];
  if (story) {
    const choice = pickEligibleStoryChoice(state, story);
    if (choice) {
      return {
        command: {
          proto: WORKER_CMD_PROTO,
          op: 'respondToStoryEvent',
          eventId: story.id,
          choiceId: choice.id,
        },
        reason: `answer the story card — ${story.title}`,
      };
    }
  }

  return null;
}

function decideLeaderHouse(state: WorldState): VirtualPlayerDecision | null {
  const type = BuildingType.LeaderHouse;
  if (!canBuildLeaderHouse(state.buildings)) return null;
  if (!canAfford(state, BUILDING_CONFIGS[type].cost)) return null;
  const spot = findPlacementSpot(state, type, 0);
  if (!spot) return null;

  return {
    command: { proto: WORKER_CMD_PROTO, op: 'startBuilding', type, x: spot.x, y: spot.y, rotation: 0 },
    reason: state.buildings.some((b) => b.type === type) ? "build the Leader's House extension — the leader's household exceeds 20" : "build the Leader's House — free, and the office has no residence yet",
  };
}

/** Distinguish sufficient lawful housing from isolated free beds the household cannot use. */
function hasUnmetHomelessHousing(state: WorldState, homeless: number, openBeds: number): boolean {
  if (homeless === 0) return false;
  if (homeless > openBeds) return true;
  return collectFamilyHousingShortages(state.entities, state.buildings)
    .some(unit => unit.some(isHomelessSettler));
}

function decideHousing(state: WorldState, homeless: number, openBeds: number, needsBeds: boolean): VirtualPlayerDecision | null {
  if (homeless > 0) {
    if (!needsBeds) return null;
  } else {
    if (openBeds >= spareBedReserve(state)) return null;
    if (collectHousingDiagnostics(state).housingPressure === 'comfortable') return null;
    // Empty beds attract arrivals. Stop speculative housing while residents
    // cannot eat; homeless villagers are still housed by the branch above.
    if (isMeasuredFoodDeficit(state, VirtualPlayer.FOOD_DEFICIT_TOLERANCE_RATIO)
      || isProjectedFoodShortfall(state, dailyFoodNeedForSettlers(playerHumanCount(state.entities)),
        VirtualPlayer.FOOD_DEFICIT_TOLERANCE_RATIO)
      || !hasFoodMargin(state, VirtualPlayer.FOOD_BUFFER_DAYS)) return null;
    // Housing is survival, so the reserve applies to the *ahead-of-need* half only: a homeless
    // village still raises a House on its last 40 wood.
    if (!canSpendKeepingReserve(state, BUILDING_CONFIGS[BuildingType.House].cost)) return null;
  }

  // One residence at a time — a new house only helps once it stands, and a
  // Mansion is a residence too (`housingModel.isResidenceBuildingType`).
  if (
    isUnderConstruction(state, BuildingType.House)
    || isUnderConstruction(state, BuildingType.Mansion)
  ) {
    return null;
  }

  const type = BuildingType.House;
  const spot = findPlacementSpot(state, type, 0);
  if (!spot) {
    if (homeless > 0) {
      // At a housing dead end, clear a redundant outbuilding before expanding an existing home.
      const clearance = decideDemolish(state);
      if (clearance) return clearance;
    }
    for (const building of state.buildings) {
      if (building.type === BuildingType.LeaderHouse) continue;
      if (!isResidenceBuilding(building)) continue;
      if (!getBuildingUpgradeEligibility(state, building.id).ok) continue;
      if (homeless === 0 && !canSpendKeepingReserve(state, getBuildingUpgradeCost(building))) continue;
      return {
        command: { proto: WORKER_CMD_PROTO, op: 'upgradeBuilding', buildingId: building.id },
        reason: `expand the ${BUILDING_CONFIGS[building.type].label} — ${homeless > 0 ? `${homeless} homeless` : `${openBeds} spare beds`} and no room left to build`,
      };
    }
    return null;
  }
  if (!canAfford(state, BUILDING_CONFIGS[type].cost)) return null;

  return {
    command: { proto: WORKER_CMD_PROTO, op: 'startBuilding', type, x: spot.x, y: spot.y, rotation: 0 },
    reason: homeless > 0
      ? `build a House — ${homeless} settler${homeless === 1 ? '' : 's'} homeless`
      : `build a House — ${getLivePlayerPopulation(state)}/${getEffectiveBedCapacity(state)} housed, ${openBeds} spare bed${openBeds === 1 ? '' : 's'} (the reserve target is higher)`,
  };
}



/** Prefer a staffed low-level producer before paying for another inaccessible workplace. */
function pickStaffedProducerUpgrade(state: WorldState, sites: readonly Building[]): Building | undefined {
  return sites.filter(building => building.completed && building.occupants.length > 0
    && getBuildingUpgradeEligibility(state, building.id).ok
    && canAffordKeepingRepair(state, getBuildingUpgradeCost(building)))
    .sort((a, b) => a.level - b.level || b.occupants.length - a.occupants.length || a.id - b.id)[0];
}

function decideFood(state: WorldState): VirtualPlayerDecision | null {
  const settlers = playerHumanCount(state.entities);
  if (settlers <= 0) return null;

  const needPerDay = dailyFoodNeedForSettlers(settlers);
  const food = state.resources.food ?? 0;
  const shortOnFood = food < needPerDay * VirtualPlayer.FOOD_BUFFER_DAYS;
  const built = FOOD_PRODUCER_TYPES.reduce(
    (total, type) => total + completedProducerCount(state, type),
    0,
  );
  // The ledger observes real output, including weather, attendance, hunting success and prey
  // availability: never count a Fishing/Hunting Spot as a Farm-equivalent unit.
  const measuredFlow = getRecentFoodFlow(state);
  const measuredDeficit = isMeasuredFoodDeficit(state, VirtualPlayer.FOOD_DEFICIT_TOLERANCE_RATIO);
  const forecastRisk = isProjectedFoodShortfall(state, needPerDay,
    VirtualPlayer.FOOD_DEFICIT_TOLERANCE_RATIO);
  // No production history yet: use only crop sites for the conservative bootstrap footprint target.
  // Once measured history exists, this guess yields to observed production versus consumption.
  const cropSites = completedProducerCount(state, BuildingType.Farm)
    + completedProducerCount(state, BuildingType.Greenhouse);
  const target = wantedBootstrapCropSiteCount(state, VirtualPlayer.SETTLERS_PER_FOOD_PRODUCER);
  const wantMore = measuredFlow === null && cropSites < target;

  // Raise output from the existing workforce as soon as the forecast warns, not only on a measured
  // deficit: the upgrade command keeps ownership of costs, caps and validation.
  if (measuredDeficit || forecastRisk) {
    const farm = pickStaffedProducerUpgrade(state, state.buildings.filter(building => building.type === BuildingType.Farm));
    if (farm) {
      return {
        command: { proto: WORKER_CMD_PROTO, op: 'upgradeBuilding', buildingId: farm.id },
        reason: measuredDeficit
          ? 'upgrade a staffed Farm — measured food production does not cover consumption'
          : 'upgrade a staffed Farm — projected food demand will exceed production',
      };
    }
  }

  // Fix a structural food deficit with multipliers before adding more workplaces: the Mill is a
  // passive boost to all food producers, and its tech, materials and placement go through the owners.
  if ((measuredDeficit || forecastRisk) && built > 0 && !ownsBuildingOfType(state, BuildingType.Mill)
    && isBuildingTechUnlocked(
      BUILDING_CONFIGS[BuildingType.Mill].unlockRequirement!,
      state.unlockedTechs,
      state.researchNodes,
    )
    && canAffordKeepingRepair(state, BUILDING_CONFIGS[BuildingType.Mill].cost)) {
    const spot = findPlacementSpot(state, BuildingType.Mill, 0);
    if (spot) {
      return {
        command: { proto: WORKER_CMD_PROTO, op: 'startBuilding', type: BuildingType.Mill, x: spot.x, y: spot.y, rotation: 0 },
        reason: 'build a Mill — prevent a food supply gap without needing more farmhands',
      };
    }
  }

  // Near-full reserves do not outweigh ongoing or forecast production losses.
  // At the actual hard cap, additional storage also protects the next harvest.
  // Keep one construction site at a time and leave repair materials available.
  const storageLimits = computeStorageMax(state.buildings);
  if (!shortOnFood
    && ((!measuredDeficit && !forecastRisk) || storageNearlyFull(state, 'food', 1, storageLimits))
    && storageNearlyFull(state, 'food', FOOD_SILO_PRESSURE_RATIO, storageLimits)
    && !isUnderConstruction(state, BuildingType.Silo)
    && canAffordKeepingRepair(state, BUILDING_CONFIGS[BuildingType.Silo].cost)) {
    const spot = findPlacementSpot(state, BuildingType.Silo, 0);
    if (spot) {
      return {
        command: { proto: WORKER_CMD_PROTO, op: 'startBuilding', type: BuildingType.Silo, x: spot.x, y: spot.y, rotation: 0 },
        reason: 'build a Silo — food storage is nearly full',
      };
    }
  }

  // Real harvested output decides whether the colony needs expansion, but forecast growth can request
  // it before today's balance turns negative: a productive Fishery may already cover the forecast.
  if (measuredFlow !== null && !shortOnFood && !measuredDeficit && !forecastRisk) return null;
  if (measuredFlow === null && !shortOnFood && hasProductiveFoodProducer(state) && !wantMore) return null;
  // The bootstrap count is a temporary ceiling, NOT a hard ceiling during a
  // verified deficit. Actual production, not site count, determines shortage.
  if (measuredFlow === null && cropSites >= target && !shortOnFood) return null;
  // One site at a time normally; a measured deficit keeps two going up so capacity grows
  // faster than the mouths, and it never waits for an existing site to be crewing first.
  const goingUp = state.buildings.filter(
    (building) => !building.completed
      && FOOD_PRODUCER_TYPES.includes(building.type),
  ).length;
  if (measuredDeficit ? goingUp >= 2 : goingUp > 0) return null;
  // A normal player can see an empty completed producer, but cannot predict
  // who the workforce might hire or transfer. Wait for existing capacity to
  // become productive during normal expansion, but visible food pressure must
  // permit recovery even if an existing site cannot be staffed.
  if (!shortOnFood && !measuredDeficit && !forecastRisk && state.buildings.some((site) => site.completed
    && FOOD_PRODUCER_TYPES.includes(site.type) && site.occupants.length === 0)) return null;

  const daysLeft = Math.max(0, Math.floor(food / needPerDay));
  // Diversify deficits into available food sites, gated by research, water and safe prey.
  // Farms remain the fallback; no fictitious food or wildlife is created.
  const diversify = measuredDeficit && built > 0;
  const healthyWildlife = getEcosystemHealth(state) >= VirtualPlayer.ECOLOGY_HEALTHY_THRESHOLD;
  const foodCandidates: readonly BuildingType[] = diversify
    ? [
      BuildingType.Greenhouse,
      ...(completedProducerCount(state, BuildingType.FishingSpot) === 0 ? [BuildingType.FishingSpot] : []),
      ...(healthyWildlife && completedProducerCount(state, BuildingType.HuntingSpot) === 0
        ? [BuildingType.HuntingSpot] : []),
      BuildingType.Farm,
      BuildingType.FishingSpot,
      ...(healthyWildlife ? [BuildingType.HuntingSpot] : []),
    ]
    : FOOD_PRODUCER_TYPES;
  for (const type of foodCandidates) {
    const requirement = BUILDING_CONFIGS[type].unlockRequirement;
    if (requirement && !isBuildingTechUnlocked(requirement, state.unlockedTechs, state.researchNodes)) continue;
    if (!shortOnFood && !measuredDeficit && (wantMore || forecastRisk)
      && !canSpendKeepingReserve(state, BUILDING_CONFIGS[type].cost)) continue;
    if (!canAfford(state, BUILDING_CONFIGS[type].cost)) continue;
    const preyCondition = siteCondition(state, type);
    const spot = findPlacementSpot(state, type, 0, preyCondition);
    if (!spot) continue;
    return {
      command: { proto: WORKER_CMD_PROTO, op: 'startBuilding', type, x: spot.x, y: spot.y, rotation: 0 },
      reason: shortOnFood
        ? `build a ${BUILDING_CONFIGS[type].label} — ${daysLeft} day${daysLeft === 1 ? '' : 's'} of food left`
        : !hasProductiveFoodProducer(state)
          ? `build a ${BUILDING_CONFIGS[type].label} — the colony has no food producer`
          : measuredDeficit
            ? `build a ${BUILDING_CONFIGS[type].label} — actual food production trails consumption`
            : forecastRisk
              ? `build a ${BUILDING_CONFIGS[type].label} — projected demand will overtake measured food production`
              : `build a ${BUILDING_CONFIGS[type].label} — ${cropSites} crop producer${cropSites === 1 ? '' : 's'} for ${settlers} settlers`,
    };
  }

  return null;
}


const RESEARCH_NEED_ORDER: readonly BuildingType[] = [
  BuildingType.Blacksmith, // civic, and what makes a researched forge (and iron) usable
  BuildingType.Greenhouse, // food, once the farm stands
  BuildingType.Market, // gold income, and the trade routes
  BuildingType.TownHall, // taxes, elections, festivals
  BuildingType.School,
  BuildingType.Hospital,
  BuildingType.Mansion,
  BuildingType.Prison,
  BuildingType.Barracks,
];

function neededResearch(state: WorldState, medicalOnly = false): { nodeId: string; forType: BuildingType } | null {
  for (const type of medicalOnly ? [BuildingType.Hospital] : RESEARCH_NEED_ORDER) {
    if (state.buildings.some((building) => building.type === type)) {
      continue;
    }
    const requirement = BUILDING_CONFIGS[type].unlockRequirement;
    if (!requirement) continue;
    const node = state.researchNodes.find((candidate) => candidate.id === requirement);
    if (node && !node.researched) return { nodeId: requirement, forType: type };
  }
  return null;
}


function decideResearch(state: WorldState, medicalOnly = false): VirtualPlayerDecision | null {
  if (state.activeResearch || (medicalOnly && getLocalEmergency(state)?.kind !== 'illness')) return null;

  const need = neededResearch(state, medicalOnly);
  if (need && canStartResearch(state, need.nodeId)) {
    const node = state.researchNodes.find((candidate) => candidate.id === need.nodeId)!;
    if (medicalOnly || canAffordKeepingHeating(state, node.cost)) return {
      command: { proto: WORKER_CMD_PROTO, op: 'startResearch', researchId: need.nodeId },
      reason: `research ${node.name} — it unlocks the ${BUILDING_CONFIGS[need.forType].label}${medicalOnly ? ' during local medical pressure' : ''}`,
    };
  }

  if (medicalOnly) return null;
  for (const node of state.researchNodes) {
    if (!canStartResearch(state, node.id) || !canAffordKeepingHeating(state, node.cost)) continue;
    return {
      command: { proto: WORKER_CMD_PROTO, op: 'startResearch', researchId: node.id },
      reason: `research ${node.name} — nothing in progress`,
    };
  }
  return null;
}

/** 8 — a staffed, stocked Town Hall whose festival cooldown has elapsed. */
function decideFestival(state: WorldState): VirtualPlayerDecision | null {
  const hall = findCompletedBuilding(state.buildings, BuildingType.TownHall);
  if (!hall) return null;
  // The festival owner also requires an assigned official, stores, and no
  // running festival; checking first avoids an hourly rejected command.
  if (!canHostTownFestival(state, hall).ok) return null;
  return {
    command: { proto: WORKER_CMD_PROTO, op: 'hostTownFestival', buildingId: hall.id },
    reason: 'host a festival — the town hall is ready',
  };
}


const CIVIC_BUILD_ORDER: readonly BuildingType[] = [
  BuildingType.TownHall,
  BuildingType.Blacksmith,
  BuildingType.School,
  BuildingType.Hospital,
];

function decideCivic(state: WorldState, medicalOnly = false): VirtualPlayerDecision | null {
  if (medicalOnly && getLocalEmergency(state)?.kind !== 'illness') return null;
  if (!medicalOnly && CIVIC_BUILD_ORDER.some((type) => isUnderConstruction(state, type))) return null;

  for (const type of medicalOnly ? [BuildingType.Hospital] : CIVIC_BUILD_ORDER) {
    if (state.buildings.some((building) => building.type === type)) continue;
    const requirement = BUILDING_CONFIGS[type].unlockRequirement;
    if (requirement && !isBuildingTechUnlocked(requirement, state.unlockedTechs, state.researchNodes)) continue;
    if (!canAfford(state, BUILDING_CONFIGS[type].cost)) continue;
    const spot = findPlacementSpot(state, type, 0);
    if (!spot) continue;

    return {
      command: { proto: WORKER_CMD_PROTO, op: 'startBuilding', type, x: spot.x, y: spot.y, rotation: 0 },
      reason: medicalOnly ? 'build a Hospital — local medical pressure and no hospital yet' : `build a ${BUILDING_CONFIGS[type].label} — the colony can afford it`,
    };
  }

  return null;
}

const LOW_WOOD_STOCK = 120;
const LOW_IRON_STOCK = 120;
const LOW_STONE_STOCK = 100;
const INDUSTRY_BUILD_ORDER: readonly {
  type: BuildingType;
  stock: keyof WorldState['resources'];
  minimumStock: number;
}[] = [
  { type: BuildingType.LumberMill, stock: 'wood', minimumStock: LOW_WOOD_STOCK },
  { type: BuildingType.Quarry, stock: 'stone', minimumStock: LOW_STONE_STOCK },
  { type: BuildingType.Mine, stock: 'iron', minimumStock: LOW_IRON_STOCK },
  { type: BuildingType.Store, stock: 'gold', minimumStock: 80 },
];

/** Stores expand wood/stone/iron capacity, never gold. Derive capacities from completed buildings:
 * the once-daily storageMax snapshot can be stale after placing or importing one.
 */
export function needsAdditionalStore(
  state: WorldState, limits = computeStorageMax(state.buildings),
): boolean {
  return (['wood', 'stone', 'iron'] as const).some((resource) =>
    storageNearlyFull(state, resource, VirtualPlayer.INDUSTRY_STORAGE_PRESSURE_RATIO, limits),
  );
}

/** One demand projection for both the industry ladder and its HUD. Shortages precede speculative growth. */
function industryDemands(state: WorldState) {
  const limits = computeStorageMax(state.buildings);
  const wanted = wantedProducerCount(state, VirtualPlayer.SETTLERS_PER_INDUSTRY_PRODUCER);
  const heatingReserve = winterHeatingReserve(state.tick, playerHumanCount(state.entities));
  const demands = INDUSTRY_BUILD_ORDER.map((entry) => {
    const stock = state.resources[entry.stock] ?? 0;
    const store = entry.type === BuildingType.Store;
    const owned = state.buildings.filter(building => building.type === entry.type);
    const built = owned.filter(building => building.completed).length;
    const reserved = entry.stock === 'wood' ? heatingReserve : 0;
    const available = Math.max(0, stock - reserved);
    const short = store ? needsAdditionalStore(state, limits) : available < entry.minimumStock;
    const saturated = storageNearlyFull(state, entry.stock, VirtualPlayer.INDUSTRY_STORAGE_PRESSURE_RATIO, limits);
    const stocked = stock >= wanted * entry.minimumStock * VirtualPlayer.INDUSTRY_AHEAD_STOCK_MULTIPLIER;
    const capacityLimited = reserved > 0 && short && saturated && limits[entry.stock] < reserved + entry.minimumStock;
    const scaling = !store && built >= 1 && built < wanted && (short || (!saturated && !stocked));
    const stockDescription = `${Math.floor(available)} ${entry.stock}${reserved > 0 ? ' outside the heating reserve' : ''}`;
    return { entry, stockDescription, store, owned, built, short, scaling, capacityLimited };
  }).filter(demand => demand.short || demand.scaling);
  const storageRecovery = demands.some(demand => demand.capacityLimited);
  return demands.sort((a, b) => (storageRecovery ? Number(b.store) - Number(a.store) : Number(a.store) - Number(b.store))
    || Number(b.short) - Number(a.short));
}

/** One industry owner, evaluated separately for actual producers and late storage expansion. */
function decideIndustry(state: WorldState, storeOnly = false, allowStorageRecovery = false): VirtualPlayerDecision | null {
  const underConstruction = INDUSTRY_BUILD_ORDER.some((entry) => isUnderConstruction(state, entry.type));
  const demands = industryDemands(state);
  const storageRecovery = demands.some(demand => demand.capacityLimited);
  for (const { entry, stockDescription, store, owned, short, scaling, capacityLimited } of demands) {
    if (capacityLimited || (store !== storeOnly && !(store && allowStorageRecovery && storageRecovery))) continue;
    if (underConstruction && (store || !short)) continue;
    const pending = owned.some(building => !building.completed);
    let mayBuild = !pending;
    if (mayBuild && owned.length > 0 && !store && !scaling) {
      // A depleted shelf may recover with a reachable replacement, but not duplicate a working or reachable site.
      mayBuild = false;
      if (short && state.worldMap && !owned.some(building => building.occupants.length > 0)) {
        const origins = workplaceOrigins(state);
        const grid = getPathGrid(state.worldMap, state.buildings);
        mayBuild = origins.length > 0 && !owned.some(building => hasCommutableOrigin(origins, building, grid));
      }
    }

    const cost = BUILDING_CONFIGS[entry.type].cost;
    const affordable = canAfford(state, cost)
      && (!(store || (scaling && !short)) || canSpendKeepingReserve(state, cost));
    const spot = mayBuild && affordable ? findPlacementSpot(state, entry.type, 0) : null;
    if (!spot) {
      if (!store && short) {
        const upgrade = pickStaffedProducerUpgrade(state, owned);
        if (upgrade) return {
          command: { proto: WORKER_CMD_PROTO, op: 'upgradeBuilding', buildingId: upgrade.id },
          reason: `upgrade a staffed ${BUILDING_CONFIGS[entry.type].label} — only ${stockDescription} left and ${pending ? 'another producer is still going up' : 'no new producer available'}`,
        };
      }
      continue;
    }

    return {
      command: { proto: WORKER_CMD_PROTO, op: 'startBuilding', type: entry.type, x: spot.x, y: spot.y, rotation: 0 },
      reason: store
        ? storageRecovery
          ? 'build a Store — wood storage cannot hold the heating reserve and minimum stock'
          : 'build a Store — wood, stone or iron storage is nearing capacity'
        : short
        ? `build a ${BUILDING_CONFIGS[entry.type].label} — only ${stockDescription} left`
        : `build a ${BUILDING_CONFIGS[entry.type].label} — ${owned.length} for ${adultSettlerCount(state)} adults`,
    };
  }

  return null;
}


function decideRepairs(state: WorldState, emergencyOnly = false): VirtualPlayerDecision | null {
  const emergency = emergencyOnly ? getLocalEmergency(state) : null;
  if (emergencyOnly && emergency?.phase !== 'recovery' && !emergency?.preventiveRepair) return null;
  // A long road consists of individual buildings, so repairing one per in-game hour starves both the
  // road and the rest of the ladder. The worker accepts one batch command and clones the world once.
  const affordable = Math.min(
    Math.floor((state.resources.wood - (emergencyOnly ? 0 : winterHeatingReserve(state.tick, playerHumanCount(state.entities)))) / REPAIR_COST.wood),
    Math.floor(state.resources.stone / REPAIR_COST.stone),
  );
  if (affordable < 1) return null;

  const damaged = (emergency ? [emergency.building] : state.buildings)
    .filter((building) =>
      building.completed
      && building.maxHealth > 0
      && (emergencyOnly || building.health / building.maxHealth < VirtualPlayer.REPAIR_HEALTH_RATIO)
      && getRepairBuildingEligibilityFor(state, building).ok,
    )
    .sort((a, b) =>
      a.health / a.maxHealth - b.health / b.maxHealth || a.id - b.id,
    );
  if (damaged.length === 0) return null;

  // Existing repair prices and available resources are the batch limit. This avoids
  // introducing an arbitrary segment count or flooding the command queue.
  const targets = damaged.slice(0, affordable);
  if (targets.length === 1) {
    const building = targets[0];
    const damagePercent = Math.round((1 - building.health / building.maxHealth) * 100);
    return {
      command: { proto: WORKER_CMD_PROTO, op: 'repairBuilding', buildingId: building.id },
      reason: emergency ? `${emergency.preventiveRepair ? 'prevent fire at' : 'restore'} the ${BUILDING_CONFIGS[building.type].label}${emergency.preventiveRepair ? ' before midnight' : ' after the local ' + emergency.kind}`
        : `repair the ${BUILDING_CONFIGS[building.type].label} — ${damagePercent}% damaged`,
    };
  }
  const roads = targets.filter((building) => building.type === BuildingType.Road).length;
  return {
    command: { proto: WORKER_CMD_PROTO, op: 'repairBuildings', buildingIds: targets.map((building) => building.id) },
    reason: `repair ${targets.length} damaged structures${roads ? ` including ${roads} road segments` : ''}`,
  };
}

/**
 * Bot policy: the forge orders the bot will spend iron on, in preference order. Straight combat and
 * quarry gear first — the tier-5 orders need their own research and an earlier order anyway.
 */
const FORGE_ORDER_PRIORITY: readonly ForgeOrderId[] = ['iron_spears', 'iron_shields', 'iron_pickaxes'];

/**
 * 11 — queue the most valuable forge order a staffed Blacksmith can start. `getForgeBlockReason` is the
 * whole eligibility test, so the bot cannot disagree with the panel.
 */
function decideForgeOrders(state: WorldState): VirtualPlayerDecision | null {
  if (state.villageForge?.activeOrder) return null;

  const smith = state.buildings.find(
    (building) =>
      building.completed && building.type === BuildingType.Blacksmith,
  );
  if (!smith) return null;

  for (const orderId of FORGE_ORDER_PRIORITY) {
    if (getForgeBlockReason(state, orderId) !== null) continue;
    const order = getForgeOrder(orderId);
    return {
      command: { proto: WORKER_CMD_PROTO, op: 'queueForgeOrder', buildingId: smith.id, orderId },
      reason: `forge ${order?.label ?? orderId} — the smith can start the work`,
    };
  }

  return null;
}

/** The prey a Hunting Spot should target: `auto`, unless food is genuinely short. */
function huntingSpotPreyFor(state: WorldState): HuntingSpotPrey {
  const settlers = playerHumanCount(state.entities);
  if (settlers > 0 && !hasFoodMargin(state, VirtualPlayer.FOOD_BUFFER_DAYS)) return 'deer';
  return 'auto';
}

/** The workshop recipe worth the most gold among those the colony can supply. */
function bestAffordableWorkshopRecipe(state: WorldState): WorkshopRecipe | null {
  let best: WorkshopRecipe | null = null;
  for (const recipe of WORKSHOP_RECIPES) {
    if (!canAffordWorkshopRecipe(state.resources, recipe)) continue;
    if (!best || recipe.baseGold > best.baseGold) best = recipe;
  }
  return best;
}

/**
 * 12 — building tuning: what the Mine digs, what the Hunting Spot hunts, which recipe the Workshop runs.
 * Each change is proposed only when it differs from the current setting; the owners validate.
 */
function decideBuildingTuning(state: WorldState): VirtualPlayerDecision | null {
  for (const building of state.buildings) {
    if (!building.completed) continue;

    if (building.type === BuildingType.Mine) {
      const iron = state.resources.iron ?? 0;
      const gold = state.resources.gold ?? 0;
      // A treasury shortage must not be indefinitely shadowed by an empty iron shelf.
      // Mine gold until the treasury reserve is restored, then meet iron demand.
      let desired: MineMode;
      let reason: string;
      if (gold < VirtualPlayer.MINE_GOLD_TREASURY_GOLD) {
        desired = 'gold';
        reason = `mine gold — only ${Math.floor(gold)} gold in the treasury`;
      } else if (iron < LOW_IRON_STOCK) {
        desired = 'iron';
        reason = `mine iron — only ${Math.floor(iron)} iron in store`;
      } else {
        desired = 'iron';
        reason = 'mine iron — the treasury can spare the gold seam';
      }
      if (mineOreForMode(building.mineMode) === desired) continue;
      return {
        command: { proto: WORKER_CMD_PROTO, op: 'setMineMode', buildingId: building.id, mode: desired },
        reason,
      };
    }

    if (building.type === BuildingType.HuntingSpot) {
      const desired = huntingSpotPreyFor(state);
      if ((building.huntingSpotPrey ?? 'auto') === desired) continue;
      return {
        command: { proto: WORKER_CMD_PROTO, op: 'setHuntingSpotPrey', buildingId: building.id, prey: desired },
        reason: desired === 'deer'
          ? 'hunt deer — food stores are running low'
          : 'hunt on auto — food stores recovered',
      };
    }

    if (building.type === BuildingType.Workshop) {
      const recipe = bestAffordableWorkshopRecipe(state);
      if (!recipe) continue;
      if (getWorkshopRecipe(building.workshopRecipeId).id === recipe.id) continue;
      return {
        command: { proto: WORKER_CMD_PROTO, op: 'setWorkshopRecipe', buildingId: building.id, recipeId: recipe.id },
        reason: `make ${recipe.label} — the best goods the colony can supply`,
      };
    }
  }

  return null;
}


function decideRecruitment(state: WorldState): VirtualPlayerDecision | null {
  if (getHourOfDay(state.tick) !== VirtualPlayer.RECRUIT_SETTLER_HOUR) return null;
  if (playerHumanCount(state.entities) <= 0) return null;
  if (countHomelessSettlers(state) > 0) return null;
  if (!hasFoodMargin(state, VirtualPlayer.RECRUIT_FOOD_RESERVE_DAYS)) return null;
  // A stocked larder is not proof of self-sufficiency. Do not grow voluntary
  // demand while a continuous series of real harvests fails to feed the village.
  if (isMeasuredFoodDeficit(state, VirtualPlayer.FOOD_DEFICIT_TOLERANCE_RATIO)
    || isProjectedFoodShortfall(state,
      dailyFoodNeedForSettlers(playerHumanCount(state.entities)),
      VirtualPlayer.FOOD_DEFICIT_TOLERANCE_RATIO)) return null;

  const openBeds = getOpenPlayerBeds(state);
  if (openBeds < VirtualPlayer.RECRUIT_MIN_OPEN_BEDS) return null;
  if (!getRecruitSettlerEligibility(state).ok) return null;

  return {
    command: { proto: WORKER_CMD_PROTO, op: 'recruitSettler' },
    reason: `recruit a settler — ${openBeds} spare beds and a deep larder`,
  };
}

/**
 * 17 — keep the colony work day on the owner's standard window. `getWorkSchedule` falls back to
 * `DEFAULT_WORK_SCHEDULE` (07:00–16:00), so this fires only when the schedule differs from it.
 */
function decideWorkSchedule(state: WorldState): VirtualPlayerDecision | null {
  const current = getWorkSchedule(state);
  if (
    current.startHour === DEFAULT_WORK_SCHEDULE.startHour
    && current.endHour === DEFAULT_WORK_SCHEDULE.endHour
  ) {
    return null;
  }
  if (!validateWorkSchedule(DEFAULT_WORK_SCHEDULE.startHour, DEFAULT_WORK_SCHEDULE.endHour, current).ok) {
    return null;
  }
  return {
    command: {
      proto: WORKER_CMD_PROTO,
      op: 'setWorkSchedule',
      startHour: DEFAULT_WORK_SCHEDULE.startHour,
      endHour: DEFAULT_WORK_SCHEDULE.endHour,
    },
    reason: `set the work day to ${getWorkScheduleLabel(DEFAULT_WORK_SCHEDULE)} — the colony standard`,
  };
}

/**
 * 18 — venues keep the owner's default service windows (tavern in the evening, hotel through the day),
 * and only a venue that actually stands is scheduled, so a fresh game already matches.
 */
const VENUE_SCHEDULE_ORDER: readonly {
  kind: VenueScheduleKind;
  type: BuildingType;
  schedule: { startHour: number; endHour: number };
}[] = [
  { kind: 'tavern', type: BuildingType.Tavern, schedule: DEFAULT_TAVERN_SCHEDULE },
  { kind: 'hotel', type: BuildingType.Hotel, schedule: DEFAULT_HOTEL_SCHEDULE },
];

function decideVenueSchedules(state: WorldState): VirtualPlayerDecision | null {
  for (const entry of VENUE_SCHEDULE_ORDER) {
    const stands = state.buildings.some(
      (building) => building.completed && building.type === entry.type,
    );
    if (!stands) continue;

    const current = getVenueSchedule(state, entry.kind);
    if (current.startHour === entry.schedule.startHour && current.endHour === entry.schedule.endHour) continue;
    if (!validateVenueSchedule(entry.schedule.startHour, entry.schedule.endHour).ok) continue;

    return {
      command: {
        proto: WORKER_CMD_PROTO,
        op: 'setVenueSchedule',
        venue: entry.kind,
        startHour: entry.schedule.startHour,
        endHour: entry.schedule.endHour,
      },
      reason: `open the ${entry.kind} ${getVenueScheduleLabel(entry.schedule)} — the owner's standard hours`,
    };
  }

  return null;
}

/** True when a road already serves this building. */
function hasRoadNearby(state: WorldState, building: Building): boolean {
  const cx = building.x + building.width / 2;
  const cy = building.y + building.height / 2;
  return state.buildings.some((other) => {
    if (other.type !== BuildingType.Road) return false;
    return Math.hypot(other.x + other.width / 2 - cx, other.y + other.height / 2 - cy)
      <= VirtualPlayer.ROAD_LINK_MAX_DISTANCE;
  });
}

/**
 * The production building that most deserves a road: the nearest one that stands
 * a real walk from the village centre and has no road serving it yet.
 */
function findRoadTarget(state: WorldState, camp: { x: number; y: number }): Building | null {
  let best: Building | null = null;
  let bestDistance = Infinity;

  for (const building of state.buildings) {
    if (!building.completed) continue;
    if (!BUILDING_JOB_TYPES[building.type]) continue;
    if (hasRoadNearby(state, building)) continue;

    const distance = Math.hypot(
      building.x + building.width / 2 - camp.x,
      building.y + building.height / 2 - camp.y,
    );
    if (distance < VirtualPlayer.ROAD_MIN_LINK_DISTANCE) continue;
    if (distance >= bestDistance) continue;
    best = building;
    bestDistance = distance;
  }

  return best;
}

/** Tile coords → world coords, for the road corridor's corners. */
function corridorCorners(path: readonly { x: number; y: number }[]): { x: number; y: number }[] {
  const corners: { x: number; y: number }[] = [];
  for (let i = 0; i < path.length; i++) {
    if (i === 0 || i === path.length - 1) {
      corners.push(path[i]);
      continue;
    }
    const previous = path[i - 1];
    const current = path[i];
    const next = path[i + 1];
    const turned =
      Math.sign(current.x - previous.x) !== Math.sign(next.x - current.x)
      || Math.sign(current.y - previous.y) !== Math.sign(next.y - current.y);
    if (turned) corners.push(current);
  }
  return corners;
}

/**
 * Walk the corridor from the camp to the target with the game's own pathfinding (which already treats
 * buildings as blocked), then let the placement owner build and validate each straight leg of the route.
 */
function buildRoadChain(
  state: WorldState,
  camp: { x: number; y: number },
  target: Building,
): StripSegment[] {
  if (!state.worldMap) return [];

  const path = findPath(
    getPathGrid(state.worldMap, state.buildings),
    Math.floor(camp.x / PATH_CELL),
    Math.floor(camp.y / PATH_CELL),
    Math.floor((target.x + target.width / 2) / PATH_CELL),
    Math.floor((target.y + target.height / 2) / PATH_CELL),
    VirtualPlayer.ROAD_PATH_MAX_NODES,
  );
  if (!path) return [];

  const corners = pathWaypoints(corridorCorners(path));
  const segments: StripSegment[] = [];
  const budget = { ...state, resources: { ...state.resources } };
  for (let i = 0; i + 1 < corners.length; i++) {
    const from = corners[i];
    const to = corners[i + 1];
    const preview = buildStripPreview(
      budget,
      BuildingType.Road,
      from.x,
      from.y,
      to.x,
      to.y,
      inferStripRotation(from.x, from.y, to.x, to.y),
    );
    for (const segment of preview.segments) {
      if (!segment.valid) continue;
      if (!consumeResources(budget, BUILDING_CONFIGS[segment.placeType].cost)) return segments;
      segments.push(segment);
      if (segments.length >= VirtualPlayer.ROAD_MAX_SEGMENTS_PER_ACT) return segments;
    }
  }

  return segments;
}

/**
 * 20 — lay one short road chain from the village centre to a production building that stands a real walk
 * away and has no road yet. The route is the game's own A* corridor and the placement owner validates tiles.
 */
function decideRoads(state: WorldState): VirtualPlayerDecision | null {
  if (!hasFoodMargin(state, VirtualPlayer.FOOD_BUFFER_DAYS)) return null;
  if ((state.resources.wood ?? 0) < VirtualPlayer.ROAD_MIN_WOOD) return null;

  const camp = getPlayerCampCenter(state, state.buildings);
  const target = findRoadTarget(state, camp);
  if (!target) return null;

  const segments = buildRoadChain(state, camp, target);
  if (segments.length === 0) return null;

  return {
    command: { proto: WORKER_CMD_PROTO, op: 'placeStripChain', type: BuildingType.Road, segments, rotation: 0 },
    reason: `lay a road to the ${BUILDING_CONFIGS[target.type].label} — nothing links it to the village yet`,
  };
}

/**
 * 22 — upkeep and agency, only where the owner accepts and the gain is real: `upgradeBuilding` only as a
 * last resort for homeless settlers, and `tameEntity` only from a deep larder. Housing is fully automatic.
 */
function decideUpkeep(state: WorldState): VirtualPlayerDecision | null {
  // Taming is discretionary: a stocked larder alone is not a food surplus, and a sustained production
  // deficit forbids spending down the initial reserve.
  if (!isMeasuredFoodDeficit(state, VirtualPlayer.FOOD_DEFICIT_TOLERANCE_RATIO)
    && (state.ecosystemHealth == null
      || getEcosystemHealth(state) >= VirtualPlayer.ECOLOGY_HEALTHY_THRESHOLD)
    && hasFoodMargin(state, VirtualPlayer.TAME_FOOD_RESERVE_DAYS)) {
    const humans = state.entities.filter(isPlayerHuman);
    const tamer = humans.find((human) => human.age >= HUMAN_ADULT_MIN_AGE);
    if (tamer) {
      for (const entity of state.entities) {
        if (!getTameEntityEligibility(state, entity.id, tamer.id).ok) continue;
        const price = getTameFoodCost(entity.type);
        if (price == null ||
          (state.resources.food ?? 0) - price <
          dailyFoodNeedForSettlers(playerHumanCount(state.entities)) * VirtualPlayer.TAME_FOOD_RESERVE_DAYS) continue;
        return {
          command: { proto: WORKER_CMD_PROTO, op: 'tameEntity', entityId: entity.id, humanId: tamer.id },
          reason: `tame the ${entity.type} — a Taming Post is in reach and the larder is deep`,
        };
      }
    }
  }

  // A general upgrade is not proposed here: like a community building it is the most postponable spend,
  // so it lives at the end of the ladder where it cannot shadow defence, diplomacy or expansion.
  return null;
}

/**
 * 25 — the last hour of the ladder: raise a completed building a level. The whole test is the owner's
 * plus the reserve policy, and `buildingTypeHasLevelBenefit` keeps it off types whose level nothing reads.
 */
function decideUpgrades(state: WorldState): VirtualPlayerDecision | null {
  // An idle settler is work the colony has not placed yet, and placing one is worth more than a
  // level — so while anybody is idle, the ladder's other steps get the hour.
  if (computeVillageStats(state).idle > 0) return null;

  for (const building of state.buildings) {
    if (!building.completed) continue;
    if (BUILDING_CONFIGS[building.type].decor) continue;
    if (!buildingTypeHasLevelBenefit(building.type)) continue;
    if (!getBuildingUpgradeEligibility(state, building.id).ok) continue;
    if (!canAffordUpgradeWithReserve(state, building)) continue;
    return {
      command: { proto: WORKER_CMD_PROTO, op: 'upgradeBuilding', buildingId: building.id },
      reason: `upgrade the ${BUILDING_CONFIGS[building.type].label} — the stores can spare it`,
    };
  }

  return null;
}

/** Clearance is safe only for surplus producers whose removal actually opens a lawful home plot. */
function findRedundantOutbuilding(state: WorldState): Building | null {
  const capacity = computeStorageMax(state.buildings);
  const materialsNeeded = new Set(industryDemands(state).filter(demand => !demand.store)
    .map(demand => demand.entry.type));
  const foodNeeded = getRecentFoodFlow(state) === null
    || !hasFoodMargin(state, VirtualPlayer.FOOD_BUFFER_DAYS)
    || isMeasuredFoodDeficit(state, VirtualPlayer.FOOD_DEFICIT_TOLERANCE_RATIO)
    || isProjectedFoodShortfall(state, dailyFoodNeedForSettlers(playerHumanCount(state.entities)),
      VirtualPlayer.FOOD_DEFICIT_TOLERANCE_RATIO);
  const copies = new Map<BuildingType, number>();
  for (const building of state.buildings) {
    if (building.completed) copies.set(building.type, (copies.get(building.type) ?? 0) + 1);
  }
  for (const building of state.buildings) {
    if (!building.completed || building.occupants.length > 0) continue;
    const type = building.type;
    const foodProducer = FOOD_PRODUCER_TYPES.includes(type);
    if (!foodProducer && !INDUSTRY_BUILD_ORDER.some(entry => entry.type === type)) continue;
    if (BUILDING_CONFIGS[type].unique || (copies.get(type) ?? 0) < 2) continue;
    if (materialsNeeded.has(type) || (foodProducer && foodNeeded)) continue;
    const buildings = state.buildings.filter(site => site.id !== building.id);
    const remaining = computeStorageMax(buildings);
    if ((Object.keys(capacity) as (keyof typeof capacity)[]).some(key => remaining[key] < capacity[key])) continue;
    if (findPlacementSpot({ ...state, buildings }, BuildingType.House, 0)) return building;
  }
  return null;
}

/** Called only by the unmet-housing, no-plot branch after excluding pending home construction. */
function decideDemolish(state: WorldState): VirtualPlayerDecision | null {
  const redundant = findRedundantOutbuilding(state);
  if (!redundant) return null;
  return {
    command: { proto: WORKER_CMD_PROTO, op: 'demolishBuilding', buildingId: redundant.id },
    reason: `clear the empty ${BUILDING_CONFIGS[redundant.type].label} — the village has no room left to build`,
  };
}

/**
 * One community building the bot will raise, with the condition that makes it worth its hour. `needed`
 * is a want only: `canPlaceBuilding` still decides whether the colony may actually build it.
 */
interface ServiceBuildOption {
  type: BuildingType;
  needed: (state: WorldState) => boolean;
  /** Days of food need this entry must leave in the larder; defaults to the community reserve. */
  foodReserveDays?: number;
}

/** The colony already has this type, built or on the way — `decideCivic`'s own rule. */
function ownsBuildingOfType(state: WorldState, type: BuildingType): boolean {
  return state.buildings.some((building) => building.type === type);
}

/** Adult settlers — the population a service has to be worth building for. */
function adultSettlerCount(state: WorldState): number {
  let adults = 0;
  for (const entity of state.entities) {
    if (!entity.alive || !isPlayerHuman(entity) || entity.age < HUMAN_ADULT_MIN_AGE) continue;
    adults++;
  }
  return adults;
}

function hasJuvenileSettler(state: WorldState): boolean {
  return state.entities.some((entity) => entity.alive && isPlayerHuman(entity) && entity.age < HUMAN_ADULT_MIN_AGE);
}

/** The `state.resources.storageMax` key a storage building extends. */
type StorageResourceKey = 'wood' | 'stone' | 'iron' | 'gold' | 'food';

/** Two thirds full: the general shelf is nearly full, so extra capacity can help. */
const STORAGE_PRESSURE_RATIO = 2 / 3;
/** Expand Silo storage at 90% capacity without requiring a production deficit. */
const FOOD_SILO_PRESSURE_RATIO = 0.9;

function storageNearlyFull(
  state: WorldState, key: StorageResourceKey, ratio = STORAGE_PRESSURE_RATIO, limits = computeStorageMax(state.buildings),
): boolean {
  const cap = limits[key];
  if (!cap || cap <= 0) return false;
  return (state.resources[key] ?? 0) >= cap * ratio;
}

/**
 * 22 — the community services: the buildings a settlement raises once it is a settlement, in order of
 * need. Each `needed` is grounded in the mechanic that building owns; `canPlaceBuilding` decides placement.
 */
function decideCommunity(state: WorldState): VirtualPlayerDecision | null {
  if (adultSettlerCount(state) < VirtualPlayer.COMMUNITY_MIN_SETTLERS) return null;

  for (const { type, needed, foodReserveDays } of COMMUNITY_BUILD_ORDER) {
    // The reserve is per entry: a comfort building waits for the strict community reserve, while a
    // storehouse for a shelf that is already full only clears the general food buffer.
    if (BUILDING_CONFIGS[type].decor) continue; // The bot never spends resources or plots on decoration.
    if (!hasFoodMargin(state, foodReserveDays ?? VirtualPlayer.COMMUNITY_FOOD_RESERVE_DAYS)) continue;
    if (needed(state) && canAfford(state, BUILDING_CONFIGS[type].cost)) {
      const spot = findPlacementSpot(state, type, 0);
      if (spot) {
        return {
          command: { proto: WORKER_CMD_PROTO, op: 'startBuilding', type, x: spot.x, y: spot.y, rotation: 0 },
          reason: `build a ${BUILDING_CONFIGS[type].label} — the settlement is big enough to need one`,
        };
      }
    }
  }

  return null;
}

/**
 * The community buildings, in the order the bot wants them, with the condition that justifies each.
 * Repair and expansion live in `decideRepairs` and the upgrade half of `decideUpkeep`.
 */
const COMMUNITY_BUILD_ORDER: readonly ServiceBuildOption[] = [
  {
    type: BuildingType.Well,
    needed: (state) => !ownsBuildingOfType(state, BuildingType.Well),
  },
  {
    type: BuildingType.Tavern,
    needed: (state) => !ownsBuildingOfType(state, BuildingType.Tavern),
  },
  {
    type: BuildingType.Workshop,
    needed: (state) =>
      !ownsBuildingOfType(state, BuildingType.Workshop)
      && !!findCompletedBuilding(state.buildings, BuildingType.Blacksmith),
  },
  {
    type: BuildingType.School,
    needed: (state) => !ownsBuildingOfType(state, BuildingType.School) && hasJuvenileSettler(state),
  },
  {
    type: BuildingType.Church,
    needed: (state) => !ownsBuildingOfType(state, BuildingType.Church),
  },
  {
    type: BuildingType.Barn,
    needed: (state) =>
      !ownsBuildingOfType(state, BuildingType.Barn)
      && storageNearlyFull(state, 'wood'),
    // A full shelf is production going to waste, not a comfort spend, so storage only has to clear
    // the general food buffer instead of the stricter community reserve.
    foodReserveDays: VirtualPlayer.FOOD_BUFFER_DAYS,
  },
  {
    type: BuildingType.WoodStorehouse,
    needed: (state) =>
      !ownsBuildingOfType(state, BuildingType.WoodStorehouse)
      && (storageNearlyFull(state, 'wood') || storageNearlyFull(state, 'stone')
        || storageNearlyFull(state, 'iron') || storageNearlyFull(state, 'gold')),
    foodReserveDays: VirtualPlayer.FOOD_BUFFER_DAYS,
  },
  {
    type: BuildingType.Mill,
    needed: (state) => !ownsBuildingOfType(state, BuildingType.Mill),
  },
  {
    type: BuildingType.TamingPost,
    needed: (state) => !ownsBuildingOfType(state, BuildingType.TamingPost),
  },
  {
    type: BuildingType.WildlifePreserve,
    needed: (state) =>
      !ownsBuildingOfType(state, BuildingType.WildlifePreserve)
      && getEcosystemHealth(state) < VirtualPlayer.ECOLOGY_HEALTHY_THRESHOLD,
  },
  // Functional settlement services, not decoration. Each is priced and gated by its owner.
  {
    type: BuildingType.Market,
    needed: (state) => !ownsBuildingOfType(state, BuildingType.Market),
    foodReserveDays: VirtualPlayer.FOOD_BUFFER_DAYS,
  },
  {
    type: BuildingType.Hospital,
    needed: (state) => !ownsBuildingOfType(state, BuildingType.Hospital),
    foodReserveDays: VirtualPlayer.FOOD_BUFFER_DAYS,
  },
  {
    type: BuildingType.Prison,
    needed: (state) => !ownsBuildingOfType(state, BuildingType.Prison),
    foodReserveDays: VirtualPlayer.FOOD_BUFFER_DAYS,
  },
  {
    type: BuildingType.Mansion,
    needed: (state) => !ownsBuildingOfType(state, BuildingType.Mansion),
  },
];

/**
 * Whether the colony can pay an upgrade and keep an upgrade's worth in reserve: food clears the shared
 * reserve policy and materials clear `UPGRADE_COST_RESERVE_MULT` times their own price.
 */
function canAffordUpgradeWithReserve(state: WorldState, building: Building): boolean {
  if (!hasFoodMargin(state, VirtualPlayer.UPGRADE_FOOD_RESERVE_DAYS)) return false;
  const cost = getBuildingUpgradeCost(building);
  const reserve = VirtualPlayer.UPGRADE_COST_RESERVE_MULT;
  return (
    state.resources.wood >= cost.wood * reserve + winterHeatingReserve(state.tick, playerHumanCount(state.entities))
    && state.resources.stone >= cost.stone * reserve
    && state.resources.gold >= cost.gold * reserve
  );
}

/**
 * 23 — rival relations, peaceful first: a gift to a tense neighbour, a show of strength when there is
 * nothing to give, a truce, a trade pact, a route, and only then a raid against an already-tense rival.
 */
function decideRivalRelations(state: WorldState): VirtualPlayerDecision | null {
  const rivals = state.rivalSettlements ?? [];

  for (const rival of rivals) {
    if (rival.relationship !== 'tense') continue;
    if (!hasFoodMargin(state, VirtualPlayer.RIVAL_FOOD_RESERVE_DAYS)) continue;
    if (!getRivalGiftEligibility(state, rival.id).ok) continue;
    return {
      command: { proto: WORKER_CMD_PROTO, op: 'sendRivalGift', rivalId: rival.id },
      reason: `send food to ${rival.name} — tense neighbours and a full larder`,
    };
  }

  // Nothing to give, but spears and settlers to show: a parade cools a tense
  // neighbour a step (at a small reputation cost) when a gift cannot be afforded.
  for (const rival of rivals) {
    if (rival.relationship !== 'tense') continue;
    if (getRivalGiftEligibility(state, rival.id).ok) continue;
    if (!getShowStrengthEligibility(state, rival.id).ok) continue;
    return {
      command: { proto: WORKER_CMD_PROTO, op: 'showStrengthToRival', rivalId: rival.id },
      reason: `parade the militia past ${rival.name} — no food to spare, but spears to show`,
    };
  }

  for (const rival of rivals) {
    if (!hasFoodMargin(state, VirtualPlayer.RIVAL_FOOD_RESERVE_DAYS)) continue;
    if (!getPeaceTreatyEligibility(state, rival.id).ok) continue;
    return {
      command: { proto: WORKER_CMD_PROTO, op: 'signPeaceTreaty', rivalId: rival.id },
      reason: `sign peace with ${rival.name} — a truce is affordable`,
    };
  }

  // A pact turns a wary neighbour friendly for good — the durable answer to a
  // competitive one, once the treasury can carry the gift.
  for (const rival of rivals) {
    if (!getRivalTradePactEligibility(state, rival.id).ok) continue;
    return {
      command: { proto: WORKER_CMD_PROTO, op: 'establishRivalTradePact', rivalId: rival.id },
      reason: `sign a trade pact with ${rival.name} — gold buys lasting friendship`,
    };
  }

  for (const route of state.tradeRoutes ?? []) {
    if (!canEstablishTradeRoute(state, route.id).ok) continue;
    return {
      command: { proto: WORKER_CMD_PROTO, op: 'establishTradeRoute', routeId: route.id },
      reason: `open the ${route.targetName} trade route — the market is ready`,
    };
  }

  for (const rival of rivals) {
    if (rival.relationship !== 'tense') continue;
    const raid = canLaunchRaidOnRival(state, rival);
    if (!raid.ok) continue;
    if ((state.resources.food ?? 0) < raid.foodCost * VirtualPlayer.RAID_FOOD_SURPLUS_MULT) continue;
    return {
      command: { proto: WORKER_CMD_PROTO, op: 'launchRaidOnRival', rivalId: rival.id },
      reason: `raid ${rival.name} — tense relations and provisions to spare`,
    };
  }

  return null;
}

/**
 * 26 — the defence a village raises once words have failed: a watchtower, a barracks, then a wall
 * and its gate. Decorative fences are player-only; walls/gates use the owner preview.
 */
const DEFENCE_BUILD_ORDER: readonly BuildingType[] = [
  BuildingType.Watchtower,
  BuildingType.Barracks,
];

const PERIMETER_ORDER: readonly BuildingType[] = [
  BuildingType.Wall,
  BuildingType.WallGate,
];

/** Tiles one perimeter act may lay, so a wall appears a piece at a time. */
const PERIMETER_RUN_SEGMENTS = 4;

/** One short run of a strip type out of the village centre, or none when no tile is legal. */
function buildPerimeterRun(state: WorldState, type: BuildingType): StripSegment[] {
  const camp = getPlayerCampCenter(state, state.buildings);
  const reach = PATH_CELL * PERIMETER_RUN_SEGMENTS;
  const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;

  for (const [dx, dy] of directions) {
    const to = { x: camp.x + dx * reach, y: camp.y + dy * reach };
    const preview = buildStripPreview(
      state,
      type,
      camp.x,
      camp.y,
      to.x,
      to.y,
      inferStripRotation(camp.x, camp.y, to.x, to.y),
    );
    if (preview.segments.some((segment) => segment.valid)) return [...preview.segments];
  }
  return [];
}

function decidePerimeter(state: WorldState): VirtualPlayerDecision | null {
  if (adultSettlerCount(state) < VirtualPlayer.COMMUNITY_MIN_SETTLERS) return null;
  const hostile = (state.rivalSettlements ?? []).filter(
    (rival) => rival.relationship === 'tense' || rival.relationship === 'competitive',
  );
  // Only a neighbour the colony has already paid and who is still hostile is worth a wall.
  if (!hostile.some((rival) => (rival.giftsGiven ?? 0) > 0)) return null;

  for (const type of DEFENCE_BUILD_ORDER) {
    if (ownsBuildingOfType(state, type)) continue;
    // Wood and stone, so the materials floor applies and the larder is not defence's business.
    if (!canAffordKeepingRepair(state, BUILDING_CONFIGS[type].cost)) continue;
    const spot = findPlacementSpot(state, type, 0);
    if (!spot) continue;
    return {
      command: { proto: WORKER_CMD_PROTO, op: 'startBuilding', type, x: spot.x, y: spot.y, rotation: 0 },
      reason: `raise a ${BUILDING_CONFIGS[type].label} — a neighbour took the gift and stayed hostile`,
    };
  }

  for (const type of PERIMETER_ORDER) {
    if (BUILDING_CONFIGS[type].decor || ownsBuildingOfType(state, type)) continue;
    // A gate joins a wall; it is not the first thing a colony puts up.
    if (type === BuildingType.WallGate && !ownsBuildingOfType(state, BuildingType.Wall)) continue;
    if (!canAffordKeepingRepair(state, BUILDING_CONFIGS[type].cost)) continue;
    const segments = buildPerimeterRun(state, type);
    if (segments.length === 0) continue;

    return {
      command: { proto: WORKER_CMD_PROTO, op: 'placeStripChain', type, segments, rotation: 0 },
      reason: `raise a ${BUILDING_CONFIGS[type].label} run — a neighbour took the gift and stayed hostile`,
    };
  }

  return null;
}

/**
 * Decides at most ONE action for the given world, or `null` when the colony
 * needs nothing the bot knows how to fix. Pure: it never writes to `state`.
 */
export function decideVirtualPlayerAction(state: WorldState): VirtualPlayerDecision | null {
  // Zero (or too few) spare beds is housing pressure even before someone is homeless.
  // Essential production and civic decisions remain available; optional spending must wait.
  const homeless = countHomelessSettlers(state);
  const openBeds = getOpenPlayerBeds(state);
  const needsBeds = hasUnmetHomelessHousing(state, homeless, openBeds);
  const housingReserveShortage = needsBeds || openBeds < spareBedReserve(state);
  return (
    answerOpenCard(state)
    ?? decideLeaderHouse(state)
    ?? decideHousing(state, homeless, openBeds, needsBeds)
    ?? decideFood(state)
    ?? decideRepairs(state, true)
    ?? decideCivic(state, true)
    ?? decideResearch(state, true)
    ?? decideIndustry(state, false, !housingReserveShortage)
    ?? decideCivic(state)
    ?? decideResearch(state)
    ?? decideFestival(state)
    ?? decideRepairs(state)
    ?? decideForgeOrders(state)
    ?? decideBuildingTuning(state)
    ?? decideRecruitment(state)
    ?? decideWorkSchedule(state)
    ?? decideVenueSchedules(state)
    ?? decideRoads(state)
    ?? decideUpkeep(state)
    // Defence of the village outranks one more gift: fortifying waits until gifting has failed.
    ?? (housingReserveShortage ? null : decidePerimeter(state))
    ?? decideRivalRelations(state)
    // Last two on purpose: a community building and a building upgrade are the only proposals
    // that may spend an hour nothing else wanted, so neither can shadow defence or diplomacy.
    ?? (housingReserveShortage ? null : decideCommunity(state))
    // Storage growth is desirable, but cannot starve research, repairs or recruiting.
    ?? (housingReserveShortage ? null : decideIndustry(state, true))
    ?? (housingReserveShortage ? null : decideUpgrades(state))
  );
}

/**
 * The owner's own wording for a building the colony wants and cannot raise yet: the research it waits
 * on, the price it has not saved, or the plot the placement owner refuses.
 */
function buildingBlockReason(state: WorldState, type: BuildingType, withReserve = false): string {
  const label = BUILDING_CONFIGS[type].label;
  const requirement = BUILDING_CONFIGS[type].unlockRequirement;
  if (requirement && !isBuildingTechUnlocked(requirement, state.unlockedTechs, state.researchNodes)) {
    return `${getPlaceBuildingFailureLabel(type, 'research', state.researchNodes)} for a ${label}`;
  }
  const affordable = withReserve
    ? canSpendKeepingReserve(state, BUILDING_CONFIGS[type].cost)
    : canAfford(state, BUILDING_CONFIGS[type].cost);
  if (!affordable) {
    return `${formatResourceCostNeed(BUILDING_CONFIGS[type].cost)} for a ${label}`;
  }
  return `${PLACEMENT_FAILURE_LABELS.blocked} for a ${label}`;
}

/**
 * Why the ladder stopped: the larder, the beds or the shelf it cannot serve yet, said with the owners'
 * own reasons. `null` only when every need the ladder acts on is met. Pure and read-only like the ladder.
 */
export function virtualPlayerWaitingReason(state: WorldState): string | null {
  const settlers = playerHumanCount(state.entities);
  if (settlers > 0) {
    const food = Math.floor(state.resources.food ?? 0);
    if (food < dailyFoodNeedForSettlers(settlers) * VirtualPlayer.FOOD_BUFFER_DAYS) {
      const goingUp = FOOD_PRODUCER_TYPES.find((type) => isUnderConstruction(state, type));
      if (goingUp) {
        return `the larder is short — ${food} food left and the ${BUILDING_CONFIGS[goingUp].label} is still going up`;
      }
      const placeable = FOOD_PRODUCER_TYPES.find(
        (type) => canAfford(state, BUILDING_CONFIGS[type].cost) && findPlacementSpot(state, type, 0),
      );
      if (!placeable) {
        return `the larder is short — ${food} food left, ${buildingBlockReason(state, FOOD_PRODUCER_TYPES[0])}`;
      }
    }
  }

  const homeless = countHomelessSettlers(state);
  const openBeds = getOpenPlayerBeds(state);
  if (hasUnmetHomelessHousing(state, homeless, openBeds)) {
    return `${homeless} settler${homeless === 1 ? '' : 's'} homeless — ${buildingBlockReason(state, BuildingType.House)}`;
  }
  if (homeless === 0 && openBeds < spareBedReserve(state)) {
    if (isUnderConstruction(state, BuildingType.House) || isUnderConstruction(state, BuildingType.Mansion)) {
      return `${openBeds} spare bed${openBeds === 1 ? '' : 's'} left — the next House is still going up`;
    }
    return `${getLivePlayerPopulation(state)}/${getEffectiveBedCapacity(state)} housed · ${openBeds} spare bed${openBeds === 1 ? '' : 's'} available — ${buildingBlockReason(state, BuildingType.House)}`;
  }

  const buildingNow = INDUSTRY_BUILD_ORDER
    .map((entry) => entry.type)
    .find((type) => isUnderConstruction(state, type));
  const demands = industryDemands(state);
  const capacityLimited = demands.find(demand => demand.capacityLimited);
  if (capacityLimited) {
    return `${capacityLimited.stockDescription} left — wood storage cannot hold the heating reserve and minimum stock; ${buildingNow ? `${BUILDING_CONFIGS[buildingNow].label} is still going up` : buildingBlockReason(state, BuildingType.Store, true)}`;
  }

  // An unmanned producer is a concrete blocker; the ladder cannot crew it itself.
  for (const { entry, stockDescription, store, short, owned } of demands) {
    if (store || !short) continue;
    if (owned.some(building => building.completed && building.occupants.length === 0)) {
      return `${BUILDING_CONFIGS[entry.type].label} stands unmanned — ${stockDescription} left and no workers assigned`;
    }
  }

  for (const { entry, stockDescription, store, short, built, owned } of demands) {
    const label = BUILDING_CONFIGS[entry.type].label;
    if (owned.some((building) => !building.completed)) {
      return store
        ? `${label} is still going up — material storage is nearing capacity`
        : `${label} is still going up — ${stockDescription} left`;
    }
    if (owned.some((building) => building.completed)) {
      if (store) return `Storage is nearing capacity — ${buildingBlockReason(state, entry.type, true)}`;
      if (short) return `${stockDescription} left — the ${label} cannot keep up`;
      return `${built} producer${built === 1 ? '' : 's'} for ${adultSettlerCount(state)} adults — ${buildingBlockReason(state, entry.type, true)}`;
    }
    if (buildingNow && (store || !short)) {
      return `${BUILDING_CONFIGS[buildingNow].label} is still going up — a ${label} waits its turn`;
    }
    return store
      ? `Material storage is nearing capacity — ${buildingBlockReason(state, entry.type, true)}`
      : `${stockDescription} left — ${buildingBlockReason(state, entry.type)}`;
  }

  return null;
}

/** Read-only patient observation for the opt-in browser harness. */
export function observeIndoorPatients(state: WorldState): {
  tick: number;
  patients: { id: number; indoorBuildingId: number | null; hospitalId: number | null }[];
} {
  const hospitals = state.buildings.filter((entry) => entry.completed && entry.type === BuildingType.Hospital);
  return {
    tick: state.tick,
    patients: state.entities.filter((person) => person.alive && isPlayerHuman(person)
      && needsMedicalCare(person, state.tick)).map((person) => ({
      id: person.id,
      indoorBuildingId: person.indoorBuildingId ?? null,
      hospitalId: hospitals.find((hospital) => hospital.id === person.indoorBuildingId)?.id ?? null,
    })),
  };
}
