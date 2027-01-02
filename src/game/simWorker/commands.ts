import { demolishBuildingInPlace, demolishStripBuildingsInPlace, demolishCouncilSelection, MAX_COUNCIL_DEMOLITIONS, toggleWallGate } from '../buildingMaintenanceActions';

import type { WorldState, ForgeOrderId } from '../gameTypes';
import type { BuildingType } from '../gameTypes';
import { isBuildingType, isFiniteNumber, isNonEmptyString } from '../inputGuards';
import type { HuntingSpotPrey } from '../gameTypes';
import { isValidHuntingSpotPrey } from '../huntingSpotPrey';
import type { BuildingRotation } from '../buildingRotation';
import { MINE_ORES, type MineMode } from '../buildings';
import { MAX_STRIP_SEGMENTS, type StripSegment } from '../stripBuild';
import { sendRivalGift, establishRivalTradePact, showStrengthToRival, signPeaceTreaty, respondToDiplomacyEvent } from '../rivalDiplomacy';
import { setWorkSchedule, validateWorkSchedule } from '../workSchedule';
import { isDistrictDraft, saveDistrict, removeDistrict } from '../districts';
import type { DistrictDraft } from '../districtTypes';
import { setVenueSchedule, validateVenueSchedule, type VenueScheduleKind } from '../venueSchedule';
import {
  isWorkforcePreset,
  setWorkforcePolicy,
  isWorkforceOption,
  WORKFORCE_FOCUS_SECTORS,
  setWorkforceFocus,
  type WorkforceFocusSector,
  type WorkforcePreset,
} from '../workforcePolicy';
import { startBuilding, placeStripChain } from '../buildingPlacementActions';
import { assignStaffWorkerToBuilding, removeStaffWorkerFromBuilding, fillBuildingWorkers, autoStaffAllWorkers } from '../buildingStaffingActions';
import { repairBuilding, repairBuildings, upgradeBuilding } from '../buildingMaintenanceActions';
import { setWorkshopRecipe, setHuntingSpotPrey, setMineMode, setBuildingStaffingMode } from '../buildingConfigurationActions';
import { recruitSettler, tameEntity, spawnMoonHowlerDebug } from '../settlerInteractionActions';
import { FORGE_ORDERS, queueForgeOrder } from '../forge';
import { notifyBuildingLocked, startResearch } from '../research';
import { establishTradeRoute } from '../tradeCaravans';
import { respondToOutgoingRaidEvent, resolveRaidVictory, queueRaidDefense, launchRaidOnRival, provokeRival } from '../frontierCombat';
import { respondToStoryEvent } from '../storyEvents';
import { startGuidedCampaign } from '../guidedCampaign';
import { hostTownFestival } from '../townHall';
import { finishSpotlightLore, startSpotlightLoreDebug } from '../spotlightLore';
import {
  extractSimTickDelta,
  createFallbackSimTickDelta,
  type SimTickDelta,
} from '../simBuffers/simDelta';

export const WORKER_CMD_PROTO = 1;

/** A dispatched command with the host's monotonic id, so a fault can replay only unapplied work. */
export type StampedWorkerCommand = WorkerCommand & { commandId?: number };

/** Versioned main → worker command channel (Rule 6). */
export type WorkerCommand =
  | { proto: 1; op: 'startBuilding'; type: BuildingType; x: number; y: number; rotation?: BuildingRotation }
  | { proto: 1; op: 'placeStripChain'; type: BuildingType; segments: readonly StripSegment[]; rotation?: BuildingRotation }
  | { proto: 1; op: 'assignWorker'; buildingId: number; humanId?: number }
  | { proto: 1; op: 'autoStaffWorkers' }
  | { proto: 1; op: 'removeWorker'; buildingId: number; humanId: number }
  | { proto: 1; op: 'repairBuilding'; buildingId: number }
  | { proto: 1; op: 'repairBuildings'; buildingIds: number[] }
  | { proto: 1; op: 'upgradeBuilding'; buildingId: number }
  | { proto: 1; op: 'demolishBuilding'; buildingId: number }
  | { proto: 1; op: 'demolishCouncilSelection'; buildingIds: number[] }
  | { proto: 1; op: 'toggleWallGate'; buildingId: number }
  | { proto: 1; op: 'demolishStripBuildings'; buildingIds: number[] }
  | { proto: 1; op: 'setWorkshopRecipe'; buildingId: number; recipeId: string }
  | { proto: 1; op: 'setHuntingSpotPrey'; buildingId: number; prey: HuntingSpotPrey }
  | { proto: 1; op: 'setMineMode'; buildingId: number; mode: MineMode }
  | { proto: 1; op: 'setBuildingStaffingMode'; buildingId: number; mode: 'auto' }
  | { proto: 1; op: 'queueForgeOrder'; buildingId: number; orderId: ForgeOrderId }
  | { proto: 1; op: 'recruitSettler' }
  | { proto: 1; op: 'tameEntity'; entityId: number; humanId: number }
  | { proto: 1; op: 'notifyBuildingLocked'; type: BuildingType }
  | { proto: 1; op: 'respondToRaidEvent'; eventId: string; choiceId: string }
  | { proto: 1; op: 'respondToOutgoingRaidEvent'; eventId: string; choiceId: string }
  | { proto: 1; op: 'resolveRaidVictory'; eventId: string; choiceId: string }
  | { proto: 1; op: 'respondToDiplomacyEvent'; eventId: string; choiceId: string }
  | { proto: 1; op: 'respondToStoryEvent'; eventId: string; choiceId: string }
  | { proto: 1; op: 'startGuidedCampaign' }
  | { proto: 1; op: 'sendRivalGift'; rivalId: string }
  | { proto: 1; op: 'establishRivalTradePact'; rivalId: string }
  | { proto: 1; op: 'showStrengthToRival'; rivalId: string }
  | { proto: 1; op: 'signPeaceTreaty'; rivalId: string }
  | { proto: 1; op: 'launchRaidOnRival'; rivalId: string }
  | { proto: 1; op: 'provokeRival'; rivalId: string }
  | { proto: 1; op: 'startResearch'; researchId: string }
  | { proto: 1; op: 'establishTradeRoute'; routeId: string }
  | { proto: 1; op: 'finishSpotlightLore'; sceneId: string; reason: 'complete' | 'skipped' }
  | { proto: 1; op: 'startSpotlightLoreDebug' }
  | { proto: 1; op: 'hostTownFestival'; buildingId: number }
  | { proto: 1; op: 'spawnMoonHowlerDebug' }
  | { proto: 1; op: 'buildDebug'; type: string; x: number; y: number }
  | { proto: 1; op: 'setWorkSchedule'; startHour: number; endHour: number }
  | { proto: 1; op: 'setVenueSchedule'; venue: VenueScheduleKind; startHour: number; endHour: number }
  | { proto: 1; op: 'setWorkforcePolicy'; preset: WorkforcePreset }
  | { proto: 1; op: 'setWorkforceFocus'; sector: WorkforceFocusSector; enabled: boolean }
  | { proto: 1; op: 'saveDistrict'; district: DistrictDraft; districtId?: number }
  | { proto: 1; op: 'removeDistrict'; districtId: number };

const WORKER_COMMAND_OPS = [
  'startBuilding',
  'placeStripChain',
  'assignWorker',
  'autoStaffWorkers',
  'removeWorker',
  'repairBuilding',
  'repairBuildings',
  'upgradeBuilding',
  'demolishBuilding',
  'demolishCouncilSelection',
  'toggleWallGate',
  'demolishStripBuildings',
  'setWorkshopRecipe',
  'setHuntingSpotPrey',
  'setMineMode',
  'setBuildingStaffingMode',
  'queueForgeOrder',
  'recruitSettler',
  'tameEntity',
  'notifyBuildingLocked',
  'respondToRaidEvent',
  'respondToOutgoingRaidEvent',
  'resolveRaidVictory',
  'respondToDiplomacyEvent',
  'respondToStoryEvent',
  'startGuidedCampaign',
  'sendRivalGift',
  'establishRivalTradePact',
  'showStrengthToRival',
  'signPeaceTreaty',
  'launchRaidOnRival',
  'provokeRival',
  'startResearch',
  'establishTradeRoute',
  'hostTownFestival',
  'finishSpotlightLore',
  'startSpotlightLoreDebug',
  'spawnMoonHowlerDebug',
  'buildDebug',
  'setWorkSchedule',
  'setVenueSchedule',
  'setWorkforcePolicy',
  'setWorkforceFocus',
  'saveDistrict',
  'removeDistrict',
] as const satisfies readonly WorkerCommand['op'][];
type MissingOps = Exclude<WorkerCommand['op'], (typeof WORKER_COMMAND_OPS)[number]>;
const WORKER_COMMAND_OP_SET: [MissingOps] extends [never] ? Set<WorkerCommand['op']> : never =
  new Set<WorkerCommand['op']>(WORKER_COMMAND_OPS);

// Lazy resolver to avoid eagerly evaluating command-related module dependencies.
let forgeOrderIdsSet: Set<string> | null = null;
function getForgeOrderIds(): Set<string> {
  if (!forgeOrderIdsSet) {
    forgeOrderIdsSet = new Set<string>(
      Array.isArray(FORGE_ORDERS) ? FORGE_ORDERS.map((o) => o.id) : [],
    );
  }
  return forgeOrderIdsSet;
}

function isBuildingRotation(value: unknown): value is BuildingRotation {
  return value === 0 || value === 90 || value === 180 || value === 270;
}

function isStripSegment(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  const seg = value as { x?: unknown; y?: unknown };
  return isFiniteNumber(seg.x) && isFiniteNumber(seg.y);
}

/** Validate main → worker command shape before dispatch. */
function validateWorkerCommandShape(cmd: { op: WorkerCommand['op'] } & Record<string, unknown>): boolean {
  switch (cmd.op) {
    case 'startBuilding':
      return (
        isBuildingType(cmd.type) &&
        isFiniteNumber(cmd.x) &&
        isFiniteNumber(cmd.y) &&
        (cmd.rotation === undefined || isBuildingRotation(cmd.rotation))
      );
    case 'placeStripChain':
      return (
        isBuildingType(cmd.type) &&
        Array.isArray(cmd.segments) &&
        cmd.segments.length > 0 &&
        cmd.segments.every(isStripSegment) &&
        (cmd.rotation === undefined || isBuildingRotation(cmd.rotation))
      );
    case 'assignWorker':
      return isFiniteNumber(cmd.buildingId) && (cmd.humanId === undefined || isFiniteNumber(cmd.humanId));
    case 'removeWorker':
      return isFiniteNumber(cmd.buildingId) && isFiniteNumber(cmd.humanId);
    case 'repairBuildings':
      return Array.isArray(cmd.buildingIds)
        && cmd.buildingIds.length > 0
        && cmd.buildingIds.every((id: unknown) => Number.isSafeInteger(id) && (id as number) > 0)
        && new Set(cmd.buildingIds).size === cmd.buildingIds.length;
    case 'demolishCouncilSelection':
    case 'demolishStripBuildings':
      return Array.isArray(cmd.buildingIds)
        && cmd.buildingIds.length > 0
        && cmd.buildingIds.length <= (cmd.op === 'demolishStripBuildings' ? MAX_STRIP_SEGMENTS : MAX_COUNCIL_DEMOLITIONS)
        && cmd.buildingIds.every((id: unknown) => Number.isSafeInteger(id) && (id as number) > 0)
        && new Set(cmd.buildingIds).size === cmd.buildingIds.length;
    case 'repairBuilding':
    case 'upgradeBuilding':
    case 'demolishBuilding':
    case 'hostTownFestival':
      return isFiniteNumber(cmd.buildingId);
    case 'toggleWallGate':
      return Number.isSafeInteger(cmd.buildingId) && (cmd.buildingId as number) > 0;
    case 'setWorkshopRecipe':
      return isFiniteNumber(cmd.buildingId) && isNonEmptyString(cmd.recipeId);
    case 'setHuntingSpotPrey':
      return isFiniteNumber(cmd.buildingId) && isValidHuntingSpotPrey(cmd.prey);
    case 'setMineMode':
      return (
        isFiniteNumber(cmd.buildingId) &&
        typeof cmd.mode === 'string' &&
        (MINE_ORES as readonly string[]).includes(cmd.mode)
      );
    case 'setBuildingStaffingMode':
      return isFiniteNumber(cmd.buildingId) && cmd.mode === 'auto';
    case 'queueForgeOrder':
      return isFiniteNumber(cmd.buildingId) && typeof cmd.orderId === 'string' && getForgeOrderIds().has(cmd.orderId);
    case 'recruitSettler':
    case 'autoStaffWorkers':
    case 'spawnMoonHowlerDebug':
      return true;
    case 'buildDebug':
      return isBuildingType(cmd.type) && isFiniteNumber(cmd.x) && isFiniteNumber(cmd.y);
    case 'setWorkSchedule':
      return validateWorkSchedule(cmd.startHour, cmd.endHour).ok;
    case 'setVenueSchedule':
      return (cmd.venue === 'tavern' || cmd.venue === 'hotel') && validateVenueSchedule(cmd.startHour, cmd.endHour).ok;
    case 'saveDistrict':
      return isDistrictDraft(cmd.district) && (cmd.districtId === undefined
        || (typeof cmd.districtId === 'number' && Number.isSafeInteger(cmd.districtId) && cmd.districtId > 0));
    case 'removeDistrict':
      return typeof cmd.districtId === 'number' && Number.isSafeInteger(cmd.districtId) && cmd.districtId > 0;
    case 'setWorkforcePolicy':
      return isWorkforcePreset(cmd.preset);
    case 'setWorkforceFocus':
      return isWorkforceOption(cmd.sector, WORKFORCE_FOCUS_SECTORS) && typeof cmd.enabled === 'boolean';
    case 'tameEntity':
      return isFiniteNumber(cmd.entityId) && isFiniteNumber(cmd.humanId);
    case 'notifyBuildingLocked':
      return isBuildingType(cmd.type);
    case 'respondToRaidEvent':
    case 'respondToOutgoingRaidEvent':
    case 'resolveRaidVictory':
    case 'respondToDiplomacyEvent':
    case 'respondToStoryEvent':
      return isNonEmptyString(cmd.eventId) && isNonEmptyString(cmd.choiceId);
    case 'finishSpotlightLore':
      return isNonEmptyString(cmd.sceneId) && (cmd.reason === 'complete' || cmd.reason === 'skipped');
    case 'startSpotlightLoreDebug':
      return true;
    case 'startGuidedCampaign':
      return true;
    case 'sendRivalGift':
    case 'establishRivalTradePact':
    case 'showStrengthToRival':
    case 'signPeaceTreaty':
    case 'launchRaidOnRival':
    case 'provokeRival':
      return isNonEmptyString(cmd.rivalId);
    case 'startResearch':
      return isNonEmptyString(cmd.researchId);
    case 'establishTradeRoute':
      return isNonEmptyString(cmd.routeId);
    default:
      return false;
  }
}

/** Validate main → worker command shape before dispatch. */
export function isWorkerCommand(cmd: unknown): cmd is WorkerCommand {
  if (!cmd || typeof cmd !== 'object') return false;
  const c = cmd as { proto?: unknown; op?: unknown };
  if (c.proto !== WORKER_CMD_PROTO) return false;
  if (typeof c.op !== 'string' || !WORKER_COMMAND_OP_SET.has(c.op as WorkerCommand['op'])) {
    return false;
  }
  return validateWorkerCommandShape(c as { op: WorkerCommand['op'] } & Record<string, unknown>);
}

/** Commands that change only top-level policy fields, never entities or buildings. */
export function isLightweightWorkerCommand(cmd: WorkerCommand): boolean {
  return cmd.op === 'setWorkSchedule' || cmd.op === 'setVenueSchedule' || cmd.op === 'setWorkforcePolicy'
    || cmd.op === 'saveDistrict' || cmd.op === 'removeDistrict';
}

/** Apply a versioned command on the worker-authoritative world. */
export function applyWorkerCommand(world: WorldState, cmd: WorkerCommand, ownership: 'isolated' | 'owned' = 'isolated'): WorldState {
  if (world.raidRecovery?.status === 'destroyed') return world;
  if (!isWorkerCommand(cmd)) {
    console.warn('[WorkerCommand] Invalid command', (cmd as { op?: string })?.op ?? '?');
    return world;
  }

  switch (cmd.op) {
    case 'startBuilding':
      return startBuilding(world, cmd.type, cmd.x, cmd.y, cmd.rotation ?? 0, false, ownership);
    case 'placeStripChain':
      return placeStripChain(world, cmd.type, cmd.segments, cmd.rotation ?? 0, ownership);
    case 'assignWorker':
      return cmd.humanId != null
        ? assignStaffWorkerToBuilding(world, cmd.buildingId, cmd.humanId, ownership)
        : fillBuildingWorkers(world, cmd.buildingId, undefined, ownership);
    case 'autoStaffWorkers':
      return autoStaffAllWorkers(world, ownership);
    case 'removeWorker':
      return removeStaffWorkerFromBuilding(world, cmd.buildingId, cmd.humanId, ownership);
    case 'repairBuilding':
      return repairBuilding(world, cmd.buildingId, ownership);
    case 'repairBuildings':
      return repairBuildings(world, cmd.buildingIds, ownership);
    case 'upgradeBuilding':
      return upgradeBuilding(world, cmd.buildingId, ownership);
    case 'demolishCouncilSelection':
      return demolishCouncilSelection(world, cmd.buildingIds);
    case 'demolishBuilding':
      return demolishBuildingInPlace(world, cmd.buildingId);
    case 'toggleWallGate':
      return toggleWallGate(world, cmd.buildingId, ownership);
    case 'demolishStripBuildings':
      return demolishStripBuildingsInPlace(world, cmd.buildingIds);
    case 'setWorkshopRecipe':
      return setWorkshopRecipe(world, cmd.buildingId, cmd.recipeId);
    case 'setHuntingSpotPrey':
      return setHuntingSpotPrey(world, cmd.buildingId, cmd.prey);
    case 'setMineMode':
      return setMineMode(world, cmd.buildingId, cmd.mode);
    case 'setBuildingStaffingMode':
      return setBuildingStaffingMode(world, cmd.buildingId, cmd.mode);
    case 'queueForgeOrder':
      return queueForgeOrder(world, cmd.buildingId, cmd.orderId, ownership);
    case 'recruitSettler':
      return recruitSettler(world, ownership);
    case 'tameEntity':
      return tameEntity(world, cmd.entityId, cmd.humanId, ownership);
    case 'notifyBuildingLocked':
      return notifyBuildingLocked(world, cmd.type);
    case 'respondToRaidEvent':
      return queueRaidDefense(world, cmd.eventId, cmd.choiceId, ownership);
    case 'respondToOutgoingRaidEvent':
      return respondToOutgoingRaidEvent(world, cmd.eventId, cmd.choiceId);
    case 'resolveRaidVictory':
      return resolveRaidVictory(world, cmd.eventId, cmd.choiceId, ownership);
    case 'respondToStoryEvent':
      return respondToStoryEvent(world, cmd.eventId, cmd.choiceId, ownership);
    case 'startGuidedCampaign':
      startGuidedCampaign(world);
      return world;
    case 'respondToDiplomacyEvent':
      return respondToDiplomacyEvent(world, cmd.eventId, cmd.choiceId, ownership);
    case 'sendRivalGift':
      return sendRivalGift(world, cmd.rivalId, ownership);
    case 'establishRivalTradePact':
      return establishRivalTradePact(world, cmd.rivalId, ownership);
    case 'showStrengthToRival':
      return showStrengthToRival(world, cmd.rivalId, ownership);
    case 'signPeaceTreaty':
      return signPeaceTreaty(world, cmd.rivalId, ownership);
    case 'launchRaidOnRival':
      return launchRaidOnRival(world, cmd.rivalId, ownership);
    case 'provokeRival':
      return provokeRival(world, cmd.rivalId, ownership);
    case 'startResearch':
      return startResearch(world, cmd.researchId);
    case 'establishTradeRoute':
      return establishTradeRoute(world, cmd.routeId, ownership);
    case 'finishSpotlightLore':
      finishSpotlightLore(world, cmd.sceneId, cmd.reason);
      return world;
    case 'startSpotlightLoreDebug':
      startSpotlightLoreDebug(world);
      return world;
    case 'hostTownFestival':
      return hostTownFestival(world, cmd.buildingId, ownership);
    case 'spawnMoonHowlerDebug':
      return spawnMoonHowlerDebug(world, ownership);
    case 'buildDebug':
      // Debug/testing only: raises any building for free, so a test run does not have to play 200
      // days to afford a Church. Placement validity is still enforced inside `startBuilding`.
      return startBuilding(world, cmd.type as BuildingType, cmd.x, cmd.y, 0, true, ownership);
    case 'setWorkSchedule':
      return setWorkSchedule(world, cmd.startHour, cmd.endHour);
    case 'setVenueSchedule':
      return setVenueSchedule(world, cmd.venue, cmd.startHour, cmd.endHour);
    case 'saveDistrict':
      return saveDistrict(world, cmd.district, cmd.districtId);
    case 'removeDistrict':
      return removeDistrict(world, cmd.districtId);
    case 'setWorkforcePolicy':
      return setWorkforcePolicy(world, cmd.preset);
    case 'setWorkforceFocus': {
      const updated = setWorkforceFocus(world, cmd.sector, cmd.enabled);
      return updated === world ? world : autoStaffAllWorkers(updated, ownership, false);
    }
    default: {
      const unknown = cmd as { op?: string };
      console.warn('[WorkerCommand] Unknown op', unknown.op ?? '?');
      return world;
    }
  }
}

/** Extract a SimTickDelta from the world diff for a command. */
export function extractCommandDelta(world: WorldState): SimTickDelta {
  const entities = world.entities ?? [];
  const aliveNow = entities.filter((e) => e.alive);
  return extractSimTickDelta(world, aliveNow, {
    cloneMode: 'transfer',
  });
}

/** Best-effort command delta — falls back cleanly to a baseline delta on error. */
export function safeExtractCommandDelta(world: WorldState): SimTickDelta {
  try {
    return extractCommandDelta(world);
  } catch (err) {
    console.warn('[WorkerCommand] Delta extract failed after command error', err);
    return createFallbackSimTickDelta(world);
  }
}