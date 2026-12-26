import type { WorldState } from './gameTypes';
import { BUILDING_CONFIGS, BuildingType } from './gameTypes';
import { getLocalEmergency } from './worldEvents';
import { REPAIR_COST, getRepairBuildingEligibilityFor } from './buildingMaintenanceActions';
import { countHomelessSettlers, isAssignableHome } from './housingModel';
import { collectFamilyHousingShortages } from './housingPipeline';
import { isFoodCritical } from './resourceUtils';
import { getBuildingCenter } from './placementUtils';
import {
  findCompletedBlacksmith,
  formatForgeInputs,
  getForgeOrder,
  getOutstandingForgeOrder,
  isBlacksmithStaffed,
} from './forge';
import { formatRaidDeadline, getOutgoingRaidStatus } from './frontierCombat';
import {
  canEstablishTradeRoute,
  hasCompletedMarket,
  summarizeTradeRouteBlocks,
} from './tradeCaravans';

export type PriorityAlertSeverity = 'critical' | 'warning' | 'info';
export type PriorityAlertVisibility = 'all' | 'warnings' | 'critical';

/** Critical alerts cannot be hidden by a presentation preference. */
export function filterPriorityAlerts(alerts: readonly PriorityAlert[], visibility: PriorityAlertVisibility): PriorityAlert[] {
  return alerts.filter(alert => alert.severity === 'critical' || visibility === 'all'
    || (visibility === 'warnings' && alert.severity === 'warning'));
}

type PriorityAlertAction =
  | { type: 'tab'; tab: 'village' | 'frontier' | 'nature' | 'progress' | 'log' | 'more'; progressSub?: 'research' | 'trade' | 'goals' }
  | { type: 'build'; building: BuildingType }
  | { type: 'focus_rival'; rivalId: string; x: number; y: number }
  | { type: 'focus_building'; buildingId: number; x: number; y: number };

export interface PriorityAlert {
  id: string;
  severity: PriorityAlertSeverity;
  icon: string;
  title: string;
  detail: string;
  action: PriorityAlertAction;
}

const SEVERITY_RANK: Record<PriorityAlertSeverity, number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

/**
 * Homeless settlers at which the housing nudge escalates from `info` to `warning`, so it does not
 * crowd the strip's warning tier used by raid and diplomacy cards.
 */
const HOMELESS_WARNING_THRESHOLD = 3;

/** All active actionable alerts, ordered by severity. The strip owns optional disclosure. */
export function getPriorityAlerts(state: WorldState): PriorityAlert[] {
  const alerts: PriorityAlert[] = [];
  const humans = state.humanPopulation;
  // The residence owner decides what counts as a home; House/Mansion alone missed Villas and the
  // Leader's House, which produced a false critical "build shelter" alert for a housed colony.
  const houses = state.buildings.filter(isAssignableHome).length;

  for (const evt of state.pendingRaidEvents ?? []) {
    const rival = state.rivalSettlements.find((r) => r.id === evt.rivalId);
    alerts.push({
      id: `raid-${evt.id}`,
      severity: 'critical',
      icon: '⚔️',
      title: 'Raid incoming',
      detail: `${evt.rivalName} — ${formatRaidDeadline(evt, state.tick)} · ${evt.lootFood}🍖 at risk`,
      action: rival
        ? { type: 'focus_rival', rivalId: rival.id, x: rival.campX, y: rival.campY }
        : { type: 'tab', tab: 'frontier' },
    });
  }

  for (const evt of state.pendingOutgoingRaidEvents ?? []) {
    const rival = state.rivalSettlements.find((r) => r.id === evt.rivalId);
    const status = getOutgoingRaidStatus(evt, state.tick);
    alerts.push({
      id: `outgoing-${evt.id}`,
      severity: status.returning ? 'info' : 'warning',
      icon: '🏹',
      title: status.title,
      detail: status.summary ? `${status.detail} ${status.summary}` : status.detail,
      action: rival && !status.returning
        ? { type: 'focus_rival', rivalId: rival.id, x: rival.campX, y: rival.campY }
        : { type: 'tab', tab: 'frontier' },
    });
  }

  for (const evt of state.pendingDiplomacyEvents ?? []) {
    const rival = state.rivalSettlements.find((r) => r.id === evt.rivalId);
    alerts.push({
      id: `diplo-${evt.id}`,
      severity: 'warning',
      icon: '📜',
      title: 'Diplomacy needs response',
      detail: evt.title,
      action: rival
        ? { type: 'focus_rival', rivalId: rival.id, x: rival.campX, y: rival.campY }
        : { type: 'tab', tab: 'frontier' },
    });
  }

  const emergency = getLocalEmergency(state);
  if (emergency?.kind === 'illness') {
    alerts.push({
      id: 'local-illness-emergency', severity: 'warning', icon: '⚕️', title: 'Local medical-pressure advisory',
      detail: `${BUILDING_CONFIGS[emergency.building.type].label} #${emergency.building.id} — ecological illness risk and existing care needs; healthcare staffing prioritised when food is secure for up to ${emergency.daysLeft} more days`,
      action: { type: 'focus_building', buildingId: emergency.building.id, ...getBuildingCenter(emergency.building) },
    });
  } else if (emergency) {
    const building = emergency.building;
    const label = BUILDING_CONFIGS[building.type].label;
    const repair = getRepairBuildingEligibilityFor(state, building);
    alerts.push({
      id: `local-${emergency.kind}-emergency`, severity: 'warning', icon: emergency.kind === 'fire' ? '🔥' : '⛈️',
      title: emergency.phase === 'warning' ? `Local ${emergency.kind} warning` : `${emergency.label} repair needed`,
      detail: emergency.phase === 'warning'
        ? emergency.preventiveRepair ? `${label} #${building.id} — ${repair.ok ? 'repair before midnight to prevent fire' : repair.blockReason}`
          : `${label} #${building.id} at risk overnight — reserve ${REPAIR_COST.wood} wood and ${REPAIR_COST.stone} stone`
        : `${label} #${building.id} — ${repair.ok ? 'select and repair' : repair.blockReason}`,
      action: { type: 'focus_building', buildingId: building.id, ...getBuildingCenter(building) },
    });
  }

  if (isFoodCritical(state)) {
    alerts.push({
      id: 'low-food',
      severity: state.resources.food < humans ? 'critical' : 'warning',
      icon: '🍖',
      title: 'Food running low',
      detail: `${Math.floor(state.resources.food)}🍖 stored · assign farms or hunt`,
      action: { type: 'build', building: BuildingType.Farm },
    });
  }

  if (humans > 0 && houses === 0) {
    alerts.push({
      id: 'need-shelter',
      severity: 'critical',
      icon: '🏠',
      title: 'Build shelter',
      detail: 'Settlers need a house before night',
      action: { type: 'build', building: BuildingType.House },
    });
  }

  // Homelessness with a house standing: count from the residence owner (prisoners excluded) and
  // warn, since a bedless settler never gets the home-rest saving.
  const homeless = countHomelessSettlers(state);
  if (houses > 0 && homeless > 0) {
    alerts.push({
      id: 'housing-short',
      severity: homeless >= HOMELESS_WARNING_THRESHOLD ? 'warning' : 'info',
      icon: '🏠',
      title: 'Build more housing',
      detail: `${homeless} settler${homeless === 1 ? '' : 's'} without a bed — place another House`,
      action: { type: 'build', building: BuildingType.House },
    });
  }

  const separatedFamilies = collectFamilyHousingShortages(state.entities, state.buildings).length;
  if (separatedFamilies > 0) {
    alerts.push({
      id: 'family-housing-shortage', severity: 'warning', icon: '🏠', title: 'Families need more space',
      detail: `${separatedFamilies} household${separatedFamilies === 1 ? '' : 's'} cannot fit together — children stay with their guardian; build or expand a home to reunite the family`,
      action: { type: 'build', building: BuildingType.House },
    });
  }

  const blacksmith = findCompletedBlacksmith(state);
  const forge = state.villageForge;
  if (forge?.activeOrder && blacksmith && !isBlacksmithStaffed(state)) {
    const order = getForgeOrder(forge.activeOrder);
    alerts.push({
      id: 'forge-unstaffed',
      severity: 'warning',
      icon: '🔨',
      title: 'Forge paused',
      detail: `${order?.label ?? 'Iron gear'} at ${Math.round(forge.progress)}% — staff the Blacksmith`,
      action: {
        type: 'focus_building',
        buildingId: blacksmith.id,
        ...getBuildingCenter(blacksmith),
      },
    });
  }

  const outstandingForge = getOutstandingForgeOrder(state);
  if (outstandingForge) {
    const order = getForgeOrder(outstandingForge);
    if (order && blacksmith) {
      alerts.push({
        id: `forge-queue-${outstandingForge}`,
        severity: 'warning',
        icon: order.emoji,
        title: `Queue ${order.label}`,
        detail: `Forge at Blacksmith · ${formatForgeInputs(order.inputs)} · ~6 staffed days`,
        action: {
          type: 'focus_building',
          buildingId: blacksmith.id,
          ...getBuildingCenter(blacksmith),
        },
      });
    } else if (order) {
      alerts.push({
        id: `forge-need-smith-${outstandingForge}`,
        severity: 'warning',
        icon: '🔨',
        title: 'Build Blacksmith',
        detail: `${order.label} researched — complete a Blacksmith, then queue the forge`,
        action: { type: 'build', building: BuildingType.Blacksmith },
      });
    }
  }

  // Trade readiness is the trade owner's aggregate: it knows the Market exemption for coin→material
  // rescue routes and every per-route reputation gate. This surface only chooses the copy.
  const tradeBlocks = summarizeTradeRouteBlocks(state);
  const marketBlocked = !hasCompletedMarket(state)
    && tradeBlocks.blocked.some((entry) => entry.reason === 'Build a Market before establishing trade routes');
  if (marketBlocked) {
    alerts.push({
      id: 'trade-need-market',
      severity: 'info',
      icon: '🏛️',
      title: 'Market required for trade',
      detail: 'Build a Market before establishing long-range routes',
      action: { type: 'build', building: BuildingType.Market },
    });
  } else if (tradeBlocks.ready > 0) {
    const readyRoute = state.tradeRoutes.find(
      (route) => !route.active && canEstablishTradeRoute(state, route.id).ok,
    );
    if (readyRoute) {
      alerts.push({
        id: `trade-${readyRoute.id}`,
        severity: 'info',
        icon: '🤝',
        title: 'Trade route ready',
        detail: `Establish ${readyRoute.targetName}`,
        action: { type: 'tab', tab: 'progress', progressSub: 'trade' },
      });
    }
  }

  const activeChallenge = state.challenges.find((c) => !c.completed);
  if (activeChallenge) {
    alerts.push({
      id: `challenge-${activeChallenge.id}`,
      severity: 'info',
      icon: '🎯',
      title: activeChallenge.title,
      detail: activeChallenge.description.slice(0, 72),
      action: { type: 'tab', tab: 'progress', progressSub: 'goals' },
    });
  }

  alerts.sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);
  return alerts;
}