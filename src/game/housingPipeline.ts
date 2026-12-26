import { EntityType, LEADER_OCCUPATION, BuildingType } from './gameTypes';
import type { Building, Entity } from './gameTypes';
import type { GenealogyRegistry } from './genealogyTypes';
import type { ResidenceOccupancy } from './housingModel';
import { findLivingHuman, collectFamilyMembers, collectMinorHousehold, collectOwnHousehold, indexFamilyRelations, isAdultChildAtHome, getChildCustodian, unitIsKinOf, unitKinIndex } from './housingModel';
import { HUMAN_ADULT_MIN_AGE } from './daycycleconstants';
import { isResidenceBuilding, isLeaderHouseResidence, getResidenceCapacity, hasResidenceAssignment, buildResidenceOccupancy, buildPlayerResidenceOccupancy, occupancyMove, isImprisoned, isResidenceOccupantEntity, residenceRoomFor, countResidentsInBuilding, isAssignableHome } from './housingModel';
import { beginCommuteRoutePass, estimatedCommuteHours, isWithinAssignableCommute, quoteBuildingCommute, MAX_ASSIGNABLE_COMMUTE_HOURS, straightLineCommuteLowerBoundHours } from './commuteReach';
import { isPlayerHuman } from './playerHuman';
import { SPECIES_CONFIG } from './speciesConfig';
import { TICKS_PER_DAY } from './dayCycleClock';
import { recordHousingRelocation } from './housingRelocationMonitor';
import { getCurrentPathGrid } from './pathfinding';
import { isMutualMarriage } from './relationships';
import { randomInt, seededStreamForRun } from './simRng';

export type ResidenceMoveReason = 'assignment' | 'family' | 'guardian' | 'commute' | 'leader'
  | 'departure' | 'birth' | 'death' | 'demolition' | 'load' | 'moon-form' | 'divorce' | 'prison' | 'player';

/** Decision order: mandatory corrections before optional improvements; `leader` (the manor hold) first. */
const HOUSING_PHASE_ORDER = ['leader', 'integrity', 'guardianship', 'capacity', 'homeless', 'adult-child', 'commute'] as const;
export type HousingPhase = (typeof HOUSING_PHASE_ORDER)[number];

const MANDATORY_PHASES: ReadonlySet<HousingPhase> = new Set<HousingPhase>([
  'leader', 'integrity', 'guardianship', 'homeless', 'capacity',
]);

type HousingPlacementReason = 'homeless-placement' | 'partially-housed-household' | 'household-reunion' | 'make-room-for-family' | 'home-size-exchange'
  | 'housing-repair' | 'private-home-available' | 'singles-separation' | 'family-reunion' | 'homeless-refill';

type HousingReportPhase = Exclude<HousingPhase, 'homeless'> | 'placement';

/** The legacy internal phase also reallocates housed households; expose its actual scope. */
function housingReportPhase(phase: HousingPhase): HousingReportPhase {
  return phase === 'homeless' ? 'placement' : phase;
}

export interface HousingRelocation {
  phase: HousingReportPhase;
  reason: ResidenceMoveReason | HousingPlacementReason;
  members: number[];
  from?: number;
  to?: number;
}

/** Why a household is being planned; manor seating is event-driven, never a housing-phase need. */
export type RelocationNeed =
  | 'homeless'
  | 'custody'
  | 'custodian'
  | 'capacity'
  | 'surplus'
  | 'leave-home'
  | 'couple'
  | 'commute';

/** The one answer: no move means stay — no write, no report line, no retry. */
export interface RelocationPlan {
  readonly move: boolean;
  /** True when every member is housed and the phase sweep has nothing to do. */
  readonly settled?: boolean;
  /** True when a member is unhoused but the stable-shortage guard suppresses the sweep's split. */
  readonly shortage?: boolean;
  /** Omitted only for `surplus`: there is no bed and the household is unhoused. */
  readonly to?: number;
  readonly reason: ResidenceMoveReason;
  /** The placement predicate's actual trigger, not a residence-writer permission. */
  readonly auditReason?: HousingPlacementReason;
  /** One label for the report: "settled", "homeless placement", "no accepted destination". */
  readonly why: string;
}

/** Run counters: passes over the homeless work list, and plans considered, moved or stayed. */
interface HousingStats {
  passes: number;
  considered: number;
  moved: number;
  stayed: number;
}

export interface HousingReport {
  relocations: HousingRelocation[];
  /** Optional moves withheld because a mandatory phase already decided that household. */
  protectedUnits: number;
  violations: string[];
  stats: HousingStats;
}

/** One run's decisions: which phase settled a household, the homes it already held, and the log. */
export interface HousingLedger {
  settled: Map<number, HousingPhase>;
  visited: Map<number, Set<number>>;
  report: HousingReport;
  /** Residence per settler when the running phase began, so its moves can be logged. */
  before: Map<number, number | undefined>;
  /** Destination a recorded household move already logged, so the phase diff does not repeat it. */
  reported: Map<number, number | undefined>;
}

export function createHousingLedger(): HousingLedger {
  return {
    settled: new Map(),
    visited: new Map(),
    report: {
      relocations: [],
      protectedUnits: 0,
      violations: [],
      stats: { passes: 0, considered: 0, moved: 0, stayed: 0 },
    },
    before: new Map(),
    reported: new Map(),
  };
}

/** Optional decisions cannot override mandatory repairs or an earlier optional phase in this run. */
export function isHousingUnitProtected(ledger: HousingLedger, unit: readonly Entity[], phase: HousingPhase): boolean {
  if (MANDATORY_PHASES.has(phase)) return false;
  const phaseIndex = HOUSING_PHASE_ORDER.indexOf(phase);
  for (const member of unit) {
    const settledBy = ledger.settled.get(member.id);
    if (settledBy !== undefined
      && (MANDATORY_PHASES.has(settledBy) || HOUSING_PHASE_ORDER.indexOf(settledBy) < phaseIndex)) {
      return true;
    }
  }
  return false;
}

/**
 * A move may skip the custodian guard only for the split placement the housing owner planned:
 * an oversized custodian unit whose older children take a bed in a second residence.
 */
interface HouseholdMoveOptions {
  allowCustodianSplit?: boolean;
  auditReason?: HousingPlacementReason;
}

/** Whole-household guard: a minor never lands anywhere their living custodian is not. */
function custodianTravelsAlong(
  unit: readonly Entity[],
  toId: number | undefined,
  humans: Entity[],
  residences: Building[],
  allowCustodianSplit = false,
): boolean {
  for (const member of unit) {
    if (member.age >= HUMAN_ADULT_MIN_AGE || member.partnerId != null) continue;
    // A settler already at the destination is not moving apart, so the guard has nothing to refuse.
    if (member.residenceBuildingId === toId) continue;
    const custodian = getChildCustodian(member, humans);
    if (!custodian || unit.some((other) => other.id === custodian.id)) continue;
    if (custodian.residenceBuildingId === toId) continue;
    const destination = residences.find((building) => building.id === toId);
    const custodianHome = residences.find((building) => building.id === custodian.residenceBuildingId);
    if (destination && custodianHome && isLeaderHouseResidence(destination)
      && isLeaderHouseResidence(custodianHome)) continue;
    if (allowCustodianSplit) continue;
    return false;
  }
  return true;
}

export interface HousingMoveContext {
  alive: Entity[];
  residences: Building[];
  buildings: Building[];
  occupancy: ResidenceOccupancy;
  traits: ResidenceTraitsById;
  ledger: HousingLedger;
  /** Player-human residents, maintained on every move for the outsider check. */
  playerOccupancy?: ResidenceOccupancy;
  /** Called after each residence write, so a pass can tell real progress from a refused assignment. */
  onMove?: () => void;
  /** Commute pricing inputs for optional, already-housed moves. */
  commute?: { cache: Map<string, number>; walkSpeed: number; index: CommuteRelocationIndex };
}

/** Counts residence writes so a pass can tell real progress from a refused assignment. */
function moveCounter(): { onMove: () => void; moves: () => number } {
  let moves = 0;
  return {
    onMove: () => {
      moves++;
    },
    moves: () => moves,
  };
}

/** The context a caller outside the pipeline gets: one run of its own over the inputs it holds. */
export function standaloneMoveContext(
  alive: Entity[],
  residences: Building[],
  occupancy?: ResidenceOccupancy,
  traits?: ResidenceTraitsById,
  ledger: HousingLedger = createHousingLedger(),
  playerOccupancy?: ResidenceOccupancy,
): HousingMoveContext {
  return {
    alive,
    residences,
    buildings: residences,
    occupancy: occupancy ?? buildResidenceOccupancy(alive),
    traits: traits ?? buildResidenceTraits(alive),
    ledger,
    playerOccupancy,
  };
}

const ORDINARY_MOVE_REASONS: ReadonlySet<ResidenceMoveReason> = new Set<ResidenceMoveReason>([
  'assignment', 'family', 'guardian', 'commute', 'player',
]);

/** Reasons allowed into the Leader's House; every other reason is refused there. */
const MANOR_MOVE_REASONS: ReadonlySet<ResidenceMoveReason> = new Set<ResidenceMoveReason>([
  'leader', 'birth', 'moon-form',
]);

/** The residence write's own guard, exposed so a household can be checked member by member. */
function residenceMoveRefused(
  human: Entity,
  toId: number | undefined,
  reason: ResidenceMoveReason,
  buildings?: Building[],
): boolean {
  if (human.residenceBuildingId === toId) return false;
  const previous = buildings?.find((building) => building.id === human.residenceBuildingId);
  const target = buildings?.find((building) => building.id === toId);
  if (previous && isLeaderHouseResidence(previous) && ORDINARY_MOVE_REASONS.has(reason)) return true;
  if (target && !isAssignableHome(target)) return true;
  if (target && isLeaderHouseResidence(target) && !MANOR_MOVE_REASONS.has(reason)) return true;
  return false;
}

/** The joint checks every whole-household relocation passes before any member's residence moves. */
function householdMayMove(
  unit: readonly Entity[],
  toId: number | undefined,
  reason: ResidenceMoveReason,
  context: HousingMoveContext,
  options?: HouseholdMoveOptions,
): boolean {
  if (toId !== undefined) {
    const target = context.residences.find((residence) => residence.id === toId);
    if (!target || !isAssignableHome(target)) return false;
    if (isLeaderHouseResidence(target) && !MANOR_MOVE_REASONS.has(reason)) return false;
    // Staying members do not revisit a home when a new dependent joins them.
    if (unit.some((member) => member.residenceBuildingId !== toId && context.ledger.visited.get(member.id)?.has(toId))) return false;
    // A unit already at the destination writes nothing; its current fit is an audit question.
    const alreadyThere = unit.every((member) => member.residenceBuildingId === toId);
    // The manor hold is unconditional: like the capacity rebalance, it never counts the bed cap.
    const manorHold = reason === 'leader' && isLeaderHouseResidence(target);
    if (!manorHold && !alreadyThere
      && !familyFitsInResidence([...unit], target, context.alive, context.occupancy)) return false;
  }
  return custodianTravelsAlong(unit, toId, context.alive, context.residences, options?.allowCustodianSplit);
}

/** Applies one validated household move through the sole residence write. */
function applyHouseholdMove(
  unit: readonly Entity[],
  toId: number | undefined,
  context: HousingMoveContext,
): void {
  for (const member of unit) {
    writeResidence(member, toId, context);
  }
}

/** A refused household move leaves everyone put. */
export function relocateHousehold(
  unit: readonly Entity[],
  toId: number | undefined,
  phase: HousingPhase,
  reason: ResidenceMoveReason,
  context: HousingMoveContext,
  options?: HouseholdMoveOptions,
): boolean {
  if (unit.length === 0) return false;
  if (isHousingUnitProtected(context.ledger, unit, phase)) {
    context.ledger.report.protectedUnits += 1;
    return false;
  }
  if (!householdMayMove(unit, toId, reason, context, options)) return false;
  // All-or-nothing: one member the write would refuse cancels the move before anyone leaves.
  if (unit.some((member) => residenceMoveRefused(member, toId, reason, context.buildings))) return false;
  return commitHouseholdMoves([{ unit, toId, reason: options?.auditReason ?? reason }], phase, context);
}

interface HouseholdMove {
  unit: readonly Entity[];
  toId: number | undefined;
  reason: HousingRelocation['reason'];
}

/** For an exchange, release departing beds before taking any. Publish moves only after every write succeeds. */
function commitHouseholdMoves(moves: HouseholdMove[], phase: HousingPhase, context: HousingMoveContext): boolean {
  const origins = moves.map(({ unit }) => unit.map((member) => member.residenceBuildingId));
  if (moves.length > 1) {
    for (const { unit, toId } of moves) {
      for (const member of unit) if (member.residenceBuildingId !== toId) writeResidence(member, undefined, context);
    }
  }
  for (const { unit, toId } of moves) {
    applyHouseholdMove(unit, toId, context);
    if (unit.every((member) => member.residenceBuildingId === toId)) continue;
    for (const move of moves) applyHouseholdMove(move.unit, undefined, context);
    moves.forEach((move, i) => move.unit.forEach((member, j) => writeResidence(member, origins[i][j], context)));
    return false;
  }
  moves.forEach((move, i) => recordHouseholdMove(move, origins[i], phase, context.ledger));
  return true;
}

function recordHouseholdMove(
  { unit, toId, reason }: HouseholdMove,
  origins: (number | undefined)[],
  phase: HousingPhase,
  ledger: HousingLedger,
): void {
  const fromId = origins.find((id) => id != null && id !== toId);
  for (const [i, member] of unit.entries()) {
    const visited = ledger.visited.get(member.id) ?? new Set<number>();
    const origin = origins[i];
    if (origin !== undefined && toId !== undefined) visited.add(origin);
    if (toId !== undefined) visited.add(toId);
    ledger.visited.set(member.id, visited);
    ledger.settled.set(member.id, phase);
    ledger.reported.set(member.id, member.residenceBuildingId);
  }
  // A household already at the destination is settled, not relocated: nothing to report.
  if (origins.some((id) => id !== toId)) {
    const relocation: HousingRelocation = { phase: housingReportPhase(phase), reason, members: unit.map((member) => member.id) };
    if (fromId !== undefined) relocation.from = fromId;
    if (toId !== undefined) relocation.to = toId;
    ledger.report.relocations.push(relocation);
    recordHousingRelocation({
      phase: relocation.phase,
      reason: relocation.reason,
      members: unit,
      ...(fromId !== undefined ? { from: fromId } : {}),
      ...(toId !== undefined ? { to: toId } : {}),
    });
  }
}

/** The one decision: does this household move, and where? Planning never writes or counts. */
export function planRelocation(
  unit: readonly Entity[],
  need: RelocationNeed,
  context: HousingMoveContext,
  residences: Building[] = context.residences,
): RelocationPlan {
  switch (need) {
    case 'homeless': return planPlacement(unit, context, 'assignment', 'homeless placement', residences);
    case 'custody': return planPlacement(unit, context, 'guardian', 'custodian placement', residences);
    case 'custodian': return planCustodian(unit, context);
    case 'capacity': return planPlacement(unit, context, 'family', 'capacity placement', residences);
    case 'surplus': return planSurplus(unit, context, residences);
    case 'leave-home': return planLeaveHome(unit, context);
    case 'commute': return planCommutePlacement(unit, context);
    case 'couple': return planPlacement(unit, context, 'family', 'couple placement', residences);
    default: {
      const unreachable: never = need;
      return { move: false, reason: 'assignment', why: `${String(unreachable)} is unknown` };
    }
  }
}

/** Applies a plan through the sole household writer; undefined when it stayed, was refused, or was a no-op. */
export function applyRelocation(
  unit: readonly Entity[],
  plan: RelocationPlan,
  phase: HousingPhase,
  context: HousingMoveContext,
): HousingRelocation | undefined {
  if (!plan.move) return undefined;
  const stats = context.ledger.report.stats;
  const before = context.ledger.report.relocations.length;
  if (!relocateHousehold(unit, plan.to, phase, plan.reason, context, { auditReason: plan.auditReason })) {
    stats.stayed += 1;
    return undefined;
  }
  if (context.ledger.report.relocations.length > before) stats.moved += 1;
  else stats.stayed += 1;
  return context.ledger.report.relocations[before];
}

function hasDependentMinor(unit: readonly Entity[]): boolean {
  return unit.some((member) => member.age < HUMAN_ADULT_MIN_AGE && member.partnerId == null);
}

/** A separated family needs a placement check even outside its optional improvement bucket. */
function needsFamilyReunion(unit: Entity[]): boolean {
  const homeId = unit[0]?.residenceBuildingId;
  return (homeId == null || unit.some((member) => member.residenceBuildingId !== homeId))
    && hasDependentMinor(unit);
}

const REUNION_TWO_SUPPORT_SEARCH_BUDGET = 64;

/** Merge two scattered vacancies with at most two intact supporting moves, without changing travel. */
function consolidateReunionBeds(
  unit: Entity[],
  from: Building,
  alternatives: Building[],
  tenants: ReadonlyMap<number, Entity[][]>,
  projected: HousingMoveContext,
  moved: ReadonlySet<readonly Entity[]>,
  budget: { remaining: number },
): { support: HouseholdMove[]; toId: number } | undefined {
  const preservesTravel = (members: Entity[], origin: Building, target: Building): boolean => {
    const commute = projected.commute;
    return commute ? optionalMoveKeepsCommute(members, origin, target, commute.index, commute.walkSpeed, commute.cache)
      : members.every((member) => member.workerBuildingId == null && member.schoolBuildingId == null && member.apprenticeOfId == null);
  };
  for (const target of alternatives) {
    const deficit = unit.length - (getResidenceCapacity(target) - (projected.occupancy.get(target.id) ?? 0));
    if (deficit <= 0 || !preservesTravel(unit, from, target)) continue;
    for (const support of tenants.get(target.id) ?? []) {
      if (moved.has(support) || support.length < deficit) continue;
      const destination = findAcceptedDestination(support, projected.alive, projected,
        alternatives.filter((other) => other.id !== target.id), 'assignment',
        (other) => preservesTravel(support, target, other));
      if (destination === undefined) continue;
      for (const member of support) occupancyMove(projected.occupancy, member.residenceBuildingId, destination);
      if (!destinationRefusedByWriter(unit, target.id, projected, 'assignment')) {
        return { support: [{ unit: support, toId: destination, reason: 'make-room-for-family' }], toId: target.id };
      }
      for (const member of support) occupancyMove(projected.occupancy, destination, member.residenceBuildingId);
    }
  }
  // Two single vacancies can take two singles from one full home, releasing a donor couple's two beds.
  if (unit.length !== 2 || budget.remaining <= 0) return undefined;
  const vacancies = alternatives.filter((home) => getResidenceCapacity(home) > (projected.occupancy.get(home.id) ?? 0));
  if (vacancies.length !== 2 || vacancies.some((home) => getResidenceCapacity(home) - (projected.occupancy.get(home.id) ?? 0) !== 1)) return undefined;
  vacancies.sort((a, b) => a.id - b.id);
  for (const target of [...projected.residences].sort((a, b) => a.id - b.id)) {
    if (target.id === from.id || isLeaderHouseResidence(target) || !isAssignableHome(target)
      || getResidenceCapacity(target) !== (projected.occupancy.get(target.id) ?? 0)) continue;
    if (budget.remaining-- <= 0) return undefined;
    const singles = (tenants.get(target.id) ?? []).filter((candidate) => candidate.length === 1
      && isLoneSettler(candidate, projected.alive) && !moved.has(candidate));
    if (singles.length < 2 || !preservesTravel(unit, from, target)) continue;
    singles.sort((a, b) => lowestMemberId(a) - lowestMemberId(b));
    for (const first of singles) {
      if (budget.remaining-- <= 0) return undefined;
      if (destinationRefusedByWriter(first, vacancies[0].id, projected, 'assignment')
        || !preservesTravel(first, target, vacancies[0])) continue;
      for (const second of singles) {
        if (first === second) continue;
        if (budget.remaining-- <= 0) return undefined;
        if (destinationRefusedByWriter(second, vacancies[1].id, projected, 'assignment')
          || !preservesTravel(second, target, vacancies[1])) continue;
        const moves: HouseholdMove[] = [
          { unit: first, toId: vacancies[0].id, reason: 'make-room-for-family' },
          { unit: second, toId: vacancies[1].id, reason: 'make-room-for-family' },
        ];
        for (const move of moves) occupancyMove(projected.occupancy, target.id, move.toId);
        if (!destinationRefusedByWriter(unit, target.id, projected, 'assignment')) return { support: moves, toId: target.id };
        for (const move of moves) occupancyMove(projected.occupancy, move.toId, target.id);
      }
    }
  }
  return undefined;
}

/** Try to free one suitable residence. Only intact households with a confirmed destination can give up beds. */
function planFamilyReunion(
  family: Entity[],
  units: Entity[][],
  context: HousingMoveContext,
): HouseholdMove[] | undefined {
  const { alive, occupancy, residences, ledger } = context;
  const homes = evictionTargets(residences);
  if (!homes.some((home) => getResidenceCapacity(home) >= family.length)) return undefined;
  const slots = custodianGroupSlots(family, alive, homes, occupancy);
  let total = 0;
  let largest = 0;
  for (const free of slots.values()) {
    total += free;
    largest = Math.max(largest, free);
  }
  if (total < family.length || largest === 0) return undefined;

  const tenants = new Map<number, Entity[][]>();
  for (const unit of units) {
    const id = unit[0]?.residenceBuildingId;
    if (id == null || unit === family || unit.length > total || !slots.has(id)) continue;
    if (unit.some((member) => member.residenceBuildingId !== id || ledger.settled.has(member.id))) continue;
    const occupants = tenants.get(id) ?? [];
    occupants.push(unit);
    tenants.set(id, occupants);
  }

  const targets = homes.filter((home) => getResidenceCapacity(home) >= family.length && tenants.has(home.id))
    .map((home) => ({ home, needed: family.length - (slots.get(home.id) ?? 0) }))
    .filter(({ needed }) => needed > 0)
    .sort((a, b) => a.needed - b.needed || a.home.id - b.home.id);
  const supportBudget = { remaining: REUNION_TWO_SUPPORT_SEARCH_BUDGET };
  for (const { home, needed } of targets) {
    const movers = tenants.get(home.id);
    if (!movers) continue;
    // Prefer a single household that covers the deficit, then combine smaller ones, largest first.
    movers.sort((a, b) => Number(a.length < needed) - Number(b.length < needed)
      || (a.length < needed ? b.length - a.length : a.length - b.length) || lowestMemberId(a) - lowestMemberId(b));
    const alternatives = homes.filter((other) => other.id !== home.id && (slots.get(other.id) ?? 0) > 0);
    const projected = { ...context, occupancy: new Map(occupancy) };
    for (const member of family) {
      if (member.residenceBuildingId !== home.id) occupancyMove(projected.occupancy, member.residenceBuildingId, undefined);
    }
    const moves: HouseholdMove[] = [];
    const moved = new Set<readonly Entity[]>();
    let consolidated = false;
    for (const unit of movers) {
      let toId = findAcceptedDestination(unit, alive, projected, alternatives, 'assignment');
      if (toId === undefined && !consolidated) {
        const extra = consolidateReunionBeds(unit, home, alternatives, tenants, projected, moved, supportBudget);
        if (extra) {
          consolidated = true;
          moves.push(...extra.support);
          for (const move of extra.support) moved.add(move.unit);
          toId = extra.toId;
        }
      }
      if (toId === undefined) continue;
      moves.push({ unit, toId, reason: 'make-room-for-family' });
      moved.add(unit);
      for (const member of unit) occupancyMove(projected.occupancy, member.residenceBuildingId, toId);
      if (!familyFitsInResidence(family, home, alive, projected.occupancy)) continue;
      if (destinationRefusedByWriter(family, home.id, projected, 'assignment')) break;
      moves.push({ unit: family, toId: home.id, reason: 'household-reunion' });
      return moves;
    }
  }
  return undefined;
}

/** Prefer a direct move, then a whole-household exchange, before the custodian split. */
function placeHomelessUnit(
  unit: Entity[],
  units: Entity[][],
  allHumans: Entity[],
  context: HousingMoveContext,
): void {
  const stats = context.ledger.report.stats;
  stats.considered += 1;

  const plan = planRelocation(unit, 'homeless', context);
  if (plan.move) {
    applyRelocation(unit, plan, 'homeless', context);
    return;
  }
  if (needsFamilyReunion(unit)) {
    const moves = planFamilyReunion(unit, units, context);
    if (moves && commitHouseholdMoves(moves, 'homeless', context)) {
      stats.considered += moves.length - 1;
      stats.moved += moves.length;
      return;
    }
  }
  if (!plan.settled && !plan.shortage) {
    const before = context.ledger.report.relocations.length;
    assignFamilyToResidence(unit, context.alive, context.residences, allHumans, 'homeless', context, plan.auditReason);
    if (context.ledger.report.relocations.length > before) stats.moved += 1;
    else stats.stayed += 1;
  } else {
    stats.stayed += 1;
  }
}

function planPlacement(
  unit: readonly Entity[],
  context: HousingMoveContext,
  reason: ResidenceMoveReason,
  why: string,
  residences: Building[],
): RelocationPlan {
  const members = [...unit];
  if (members.length === 0) return { move: false, settled: true, reason, why: 'empty household' };
  const trigger = unitMoveReason(
    members, context.alive, context.residences, context.occupancy, context.traits, context.playerOccupancy,
  );
  if (!trigger) {
    const fullyHoused = members.every((member) => member.residenceBuildingId != null);
    return fullyHoused
      ? { move: false, settled: true, reason, why: 'settled' }
      : { move: false, shortage: true, reason, why: 'stable shortage' };
  }

  const auditReason = reason === 'assignment' ? trigger : undefined;
  const commute = context.commute;
  const optionalPreference = (trigger === 'family-reunion' || trigger === 'private-home-available'
    || trigger === 'singles-separation') && commute !== undefined;
  const homeId = unitResidenceId(members);
  const home = homeId == null ? undefined : commute?.index.residencesById.get(homeId);
  const picked = findAcceptedDestination(members, context.alive, context, residences, reason,
    optionalPreference && home ? (target) => target.id === home.id
      || optionalMoveKeepsCommute(members, home, target, commute.index, commute.walkSpeed, commute.cache) : undefined);
  return picked === undefined || (optionalPreference && picked === homeId)
    ? { move: false, settled: optionalPreference, reason, why: 'no accepted destination', auditReason }
    : { move: true, to: picked, reason, why: auditReason ?? why, auditReason };
}

/** The next-best home the writer accepts, or undefined when the ranking is exhausted. */
function findAcceptedDestination(
  members: Entity[],
  alive: Entity[],
  context: HousingMoveContext,
  residences: Building[],
  reason: ResidenceMoveReason,
  accepts?: (home: Building) => boolean,
): number | undefined {
  return pickResidenceForFamily(members, alive, residences, context.occupancy, context.traits, undefined,
    (home) => !destinationRefusedByWriter(members, home.id, context, reason) && (!accepts || accepts(home)));
}

/** Unhouse only when no destination exists; a unit that could move is not surplus. */
function planSurplus(
  unit: readonly Entity[],
  context: HousingMoveContext,
  residences: Building[],
): RelocationPlan {
  const members = [...unit];
  if (members.length === 0) return { move: false, settled: true, reason: 'family', why: 'empty household' };
  const current = members.find((member) => member.residenceBuildingId != null)?.residenceBuildingId;
  const pool = current === undefined ? residences : residences.filter((home) => home.id !== current);
  if (findAcceptedDestination(members, context.alive, context, pool, 'family') !== undefined) {
    return { move: false, reason: 'family', why: 'a destination exists' };
  }
  return { move: true, to: undefined, reason: 'family', why: 'surplus leaves the overfull home' };
}

/** Leave-home only targets a completely empty home, never the manor. */
function planLeaveHome(unit: readonly Entity[], context: HousingMoveContext): RelocationPlan {
  const members = [...unit];
  if (members.length === 0) return { move: false, settled: true, reason: 'family', why: 'empty household' };
  const empty = context.residences.filter((home) => !isLeaderHouseResidence(home)
    && countResidentsInBuilding(context.alive, home.id, context.occupancy) === 0);
  const commute = context.commute;
  const homeId = unitResidenceId(members);
  const home = homeId == null ? undefined : commute?.index.residencesById.get(homeId);
  if (commute && (!home || members.some((member) => member.residenceBuildingId !== homeId))) {
    return { move: false, reason: 'family', why: 'household not settled' };
  }
  const picked = findAcceptedDestination(members, context.alive, context, empty, 'family',
    commute && home ? (target) => optionalMoveKeepsCommute(members, home, target, commute.index, commute.walkSpeed, commute.cache) : undefined);
  return picked === undefined
    ? { move: false, reason: 'family', why: 'no empty home' }
    : { move: true, to: picked, reason: 'family', why: 'leave-home placement' };
}

function destinationRefusedByWriter(
  unit: readonly Entity[],
  toId: number,
  context: HousingMoveContext,
  reason: ResidenceMoveReason,
): boolean {
  if (!householdMayMove(unit, toId, reason, context)) return true;
  return unit.some((member) => residenceMoveRefused(member, toId, reason, context.buildings));
}

/** Custody repair: the minor moves to the custodian's bed; not gated on the current fit. */
function planCustodian(unit: readonly Entity[], context: HousingMoveContext): RelocationPlan {
  const members = [...unit];
  const child = members.find((member) => member.age < HUMAN_ADULT_MIN_AGE && member.partnerId == null);
  if (!child) return { move: false, settled: true, reason: 'guardian', why: 'no minor' };
  const homeId = pickResidenceFromChildCustodian(child, context.alive, context.residences, context.occupancy);
  if (homeId === undefined) return { move: false, reason: 'guardian', why: 'no custodian bed' };
  if (child.residenceBuildingId === homeId) return { move: false, settled: true, reason: 'guardian', why: 'already with custodian' };
  if (destinationRefusedByWriter(members, homeId, context, 'guardian')) {
    return { move: false, reason: 'guardian', why: 'custodian home refused' };
  }
  return { move: true, to: homeId, reason: 'guardian', why: 'custodian placement' };
}

/** Commute: move only when the route owner names a cheaper home for the household. */
function planCommutePlacement(unit: readonly Entity[], context: HousingMoveContext): RelocationPlan {
  const commute = context.commute;
  if (!commute) return { move: false, reason: 'commute', why: 'no commute index' };
  const target = pickCommuteRelocation(
    [...unit], context.alive, context.residences, context.buildings, context.occupancy,
    commute.cache, commute.walkSpeed, commute.index,
  );
  return target === undefined
    ? { move: false, reason: 'commute', why: 'no better commute' }
    : { move: true, to: target, reason: 'commute', why: 'commute saving' };
}

function snapshotResidences(alive: readonly Entity[], into: Map<number, number | undefined>): void {
  into.clear();
  for (const settler of alive) into.set(settler.id, settler.residenceBuildingId);
}

/** Opens one phase of the housing pipeline; `endHousingPhase` logs whatever it moved. */
function beginHousingPhase(ledger: HousingLedger, alive: readonly Entity[]): void {
  snapshotResidences(alive, ledger.before);
  ledger.reported.clear();
}

/** Runs one phase through the run's ledger, whether the sweep calls it or an event needs it alone. */
export function runHousingPhase(
  ledger: HousingLedger,
  phase: HousingPhase,
  alive: readonly Entity[],
  run: () => void,
): void {
  beginHousingPhase(ledger, alive);
  run();
  endHousingPhase(ledger, phase, alive);
}

/**
 * Closes a phase: every settler it moved is logged once and marked settled, so a later optional
 * phase cannot undo the decision that placed them.
 */
function endHousingPhase(ledger: HousingLedger, phase: HousingPhase, alive: readonly Entity[]): void {
  const movedByPhase = new Map<string, { from?: number; to?: number; members: number[] }>();
  for (const settler of alive) {
    const from = ledger.before.get(settler.id);
    const to = settler.residenceBuildingId;
    if (from === to) continue;
    // A household decision already logged this settler where they still are.
    if (ledger.reported.get(settler.id) === to) continue;
    const entry = movedByPhase.get(`${from}->${to}`) ?? { members: [] };
    if (from !== undefined) entry.from = from;
    if (to !== undefined) entry.to = to;
    entry.members.push(settler.id);
    movedByPhase.set(`${from}->${to}`, entry);
    const visited = ledger.visited.get(settler.id) ?? new Set<number>();
    if (from !== undefined) visited.add(from);
    if (to !== undefined) visited.add(to);
    ledger.visited.set(settler.id, visited);
    ledger.settled.set(settler.id, phase);
  }
  for (const entry of movedByPhase.values()) {
    const relocation: HousingRelocation = { phase: housingReportPhase(phase), reason: phase === 'commute' ? 'commute' : 'assignment', members: entry.members };
    if (entry.from !== undefined) relocation.from = entry.from;
    if (entry.to !== undefined) relocation.to = entry.to;
    ledger.report.relocations.push(relocation);
  }
}

/**
 * The writer's bed-capacity gate. The manor hold is exempt for the same reason the capacity phase
 * never touches it; a legal custodian split passes because the whole household is checked first.
 */
function residenceCapacityRefused(
  human: Entity,
  toId: number | undefined,
  context: { occupancy?: ResidenceOccupancy; buildings?: Building[] },
): boolean {
  if (toId === undefined || human.residenceBuildingId === toId) return false;
  if (!isResidenceOccupantEntity(human)) return false;
  const target = context.buildings?.find((building) => building.id === toId);
  if (!target || !isResidenceBuilding(target) || isLeaderHouseResidence(target)) return false;
  const residents = context.occupancy ? context.occupancy.get(toId) ?? 0 : target.occupants.length;
  return residents >= getResidenceCapacity(target);
}

/** The one residence write: keeps the occupancy index, traits, occupant rosters and bed cap in step. */
function writeResidence(
  human: Entity,
  toId: number | undefined,
  context: {
    occupancy?: ResidenceOccupancy;
    playerOccupancy?: ResidenceOccupancy;
    traits?: ResidenceTraitsById;
    buildings?: Building[];
    onMove?: () => void;
  } = {},
): void {
  const fromId = human.residenceBuildingId;
  if (fromId === toId) return;
  // Every writer passes the same bed gate, so a caller that forgets its own capacity check cannot
  // seat a settler beyond the home's beds.
  if (residenceCapacityRefused(human, toId, context)) return;
  const previous = context.buildings?.find((building) => building.id === fromId);
  const target = context.buildings?.find((building) => building.id === toId);
  if (context.occupancy) occupancyMove(context.occupancy, fromId, toId);
  if (context.playerOccupancy && human.alive && isPlayerHuman(human)) {
    occupancyMove(context.playerOccupancy, fromId, toId);
  }
  if (context.traits && isResidenceOccupantEntity(human)) residenceTraitMove(context.traits, human, fromId, toId);
  human.residenceBuildingId = toId;
  if (context.buildings) {
    if (previous && isResidenceBuilding(previous)) previous.occupants = previous.occupants.filter((id) => id !== human.id);
    if (target && isResidenceBuilding(target) && isResidenceOccupantEntity(human) && !target.occupants.includes(human.id)) {
      target.occupants.push(human.id);
    }
  }
  context.onMove?.();
}

/** The sole residence write for one settler; refuses what the leader-house, rival and bed-cap rules forbid. */
export function moveResident(
  human: Entity,
  toId: number | undefined,
  reason: ResidenceMoveReason,
  context: {
    occupancy?: ResidenceOccupancy;
    playerOccupancy?: ResidenceOccupancy;
    traits?: ResidenceTraitsById;
    buildings?: Building[];
    onMove?: () => void;
  } = {},
): void {
  if (human.residenceBuildingId === toId) return;
  if (residenceMoveRefused(human, toId, reason, context.buildings)) return;
  writeResidence(human, toId, context);
}

export function rebuildChildrenIds(humans: Entity[]): void {
  const childSets = new Map<number, Set<number>>();

  for (const human of humans) {
    if (human.type !== EntityType.Human) continue;
    human.childrenIds = [];
    childSets.set(human.id, new Set());
  }

  for (const child of humans) {
    if (!child.alive || child.type !== EntityType.Human) continue;
    if (child.motherId) childSets.get(child.motherId)?.add(child.id);
    if (child.fatherId) childSets.get(child.fatherId)?.add(child.id);
    if (child.adoptiveMotherId) childSets.get(child.adoptiveMotherId)?.add(child.id);
    if (child.adoptiveFatherId) childSets.get(child.adoptiveFatherId)?.add(child.id);
  }

  for (const human of humans) {
    if (human.type !== EntityType.Human) continue;
    const ids = childSets.get(human.id);
    if (ids && ids.size > 0) human.childrenIds = [...ids];
  }
}
/** Homes an eviction may rehouse a household into — never the manor, a rival camp or an unfinished site. */
function evictionTargets(residences: Building[]): Building[] {
  return listPlayerResidences(residences).filter((home) => !isLeaderHouseResidence(home));
}

/**
 * The members an overfull home can shed safely: adults first, singles before partners, never a
 * minor or the custodian a remaining minor still needs. Undefined when the excess has no safe pick.
 */
function selectSurplusMembers(
  group: readonly Entity[],
  count: number,
  humans: Entity[],
): Entity[] | undefined {
  const custodians = new Set<number>();
  for (const member of group) {
    if (member.age >= HUMAN_ADULT_MIN_AGE || member.partnerId != null) continue;
    const custodian = getChildCustodian(member, humans);
    if (custodian) custodians.add(custodian.id);
  }
  const candidates = group.filter(
    (member) => (member.age >= HUMAN_ADULT_MIN_AGE || member.partnerId != null) && !custodians.has(member.id),
  );
  if (candidates.length < count) return undefined;
  const partnered = new Set<number>();
  for (const member of candidates) {
    if (candidates.some((other) => other.id === member.partnerId)) partnered.add(member.id);
  }
  return [...candidates]
    .sort((a, b) => Number(partnered.has(a.id)) - Number(partnered.has(b.id)) || a.id - b.id)
    .slice(0, count);
}

/** One placement of a custodian group: the home and the members who take its beds. */
interface CustodianGroupPlacement {
  readonly homeId: number;
  readonly members: Entity[];
}

/** One group per custodian in the unit: the custodian and the minors who depend on them. */
function custodianGroupsInUnit(unit: readonly Entity[], humans: Entity[]): Entity[][] {
  const byCustodian = new Map<number, Entity[]>();
  for (const member of unit) {
    if (member.age >= HUMAN_ADULT_MIN_AGE || member.partnerId != null) continue;
    const custodian = getChildCustodian(member, humans);
    if (!custodian || !unit.some((candidate) => candidate.id === custodian.id)) continue;
    const group = byCustodian.get(custodian.id) ?? [custodian];
    group.push(member);
    byCustodian.set(custodian.id, group);
  }
  return [...byCustodian.values()];
}

/** The whole custodial group of one custodian, wherever its members currently live. */
function custodianGroupFor(
  custodian: Entity,
  humans: Entity[],
  byId?: ReadonlyMap<number, Entity>,
): Entity[] {
  const group = [custodian];
  for (const child of humans) {
    if (child.age >= HUMAN_ADULT_MIN_AGE || child.partnerId != null) continue;
    if (getChildCustodian(child, humans, byId)?.id === custodian.id) group.push(child);
  }
  return group;
}

/** In a necessary split the custodian keeps the youngest children; a younger child left out is a violation. */
function custodianSplitKeepsYoungest(group: Entity[], custodian: Entity): boolean {
  const homeId = custodian.residenceBuildingId;
  if (homeId == null) return true;
  const children = group.filter((child) => child.id !== custodian.id)
    .sort((a, b) => a.age - b.age || a.id - b.id);
  if (children.some((child) => child.residenceBuildingId == null)) return true;
  const kept = children.filter((child) => child.residenceBuildingId === homeId).length;
  return kept > 0 && children.every((child, index) => (child.residenceBuildingId === homeId) === (index < kept));
}

/** Bed slots each home offers the group, counting the group's own current beds as freed. */
function custodianGroupSlots(
  group: readonly Entity[],
  humans: Entity[],
  residences: Building[],
  occupancy: ResidenceOccupancy,
): Map<number, number> {
  const slots = new Map<number, number>();
  for (const home of residences) {
    if (!isAssignableHome(home) || isLeaderHouseResidence(home)) continue;
    const count = countResidentsInBuilding(humans, home.id, occupancy);
    let alreadyHere = 0;
    for (const member of group) if (member.residenceBuildingId === home.id) alreadyHere += 1;
    slots.set(home.id, Math.max(0, getResidenceCapacity(home) - (count - alreadyHere)));
  }
  return slots;
}

/** Place the older children a split leaves over; the sibling group shares a home when one fits. */
function placeOverflowChildren(
  children: readonly Entity[],
  candidates: Building[],
  slots: Map<number, number>,
): CustodianGroupPlacement[] | undefined {
  const remaining = [...children];
  if (remaining.length === 0) return [];
  const whole = candidates.find((home) => (slots.get(home.id) ?? 0) >= remaining.length);
  if (whole) {
    slots.set(whole.id, (slots.get(whole.id) ?? 0) - remaining.length);
    return [{ homeId: whole.id, members: remaining }];
  }
  const ordered = [...candidates].sort((a, b) =>
    (slots.get(b.id) ?? 0) - (slots.get(a.id) ?? 0) || a.id - b.id);
  const placements: CustodianGroupPlacement[] = [];
  for (const home of ordered) {
    const free = slots.get(home.id) ?? 0;
    if (free <= 0) continue;
    const chunk = remaining.splice(0, free);
    if (chunk.length === 0) break;
    placements.push({ homeId: home.id, members: chunk });
    slots.set(home.id, free - chunk.length);
    if (remaining.length === 0) return placements;
  }
  return undefined;
}

/**
 * The one split plan for a custodian group no single home can hold: the custodian keeps the
 * youngest children and the older ones take beds in other residences. Undefined when not every
 * member can be seated — a partial split would strand a child, so it is never planned.
 */
function planCustodianGroupPlacement(
  group: readonly Entity[],
  humans: Entity[],
  residences: Building[],
  occupancy: ResidenceOccupancy,
  traits?: ResidenceTraitsById,
): CustodianGroupPlacement[] | undefined {
  const members = [...group];
  if (members.length === 0) return undefined;
  const currentId = members[0].residenceBuildingId;
  const current = currentId == null ? undefined : residences.find((home) => home.id === currentId);
  if (current && isAssignableHome(current) && !isLeaderHouseResidence(current)
    && familyFitsInResidence(members, current, humans, occupancy)) {
    return [{ homeId: current.id, members }];
  }
  const whole = pickResidenceForFamily(members, humans, residences, occupancy, traits);
  if (whole !== undefined) return [{ homeId: whole, members }];

  const children = members.slice(1).sort((a, b) => a.age - b.age || a.id - b.id);
  if (children.length === 0) return undefined;
  const candidates = residences.filter((home) => isAssignableHome(home) && !isLeaderHouseResidence(home));
  const slots = custodianGroupSlots(members, humans, residences, occupancy);
  let best: { preferred: boolean; kept: number; id: number; placements: CustodianGroupPlacement[] } | undefined;
  for (const primary of candidates) {
    const free = slots.get(primary.id) ?? 0;
    const keep = Math.min(children.length, free - 1);
    if (keep < 1) continue;
    const kept = children.slice(0, keep);
    const overflow = children.slice(keep).reverse();
    const rest = placeOverflowChildren(
      overflow,
      candidates.filter((home) => home.id !== primary.id),
      new Map(slots),
    );
    if (!rest) continue;
    const preferred = primary.id === currentId;
    if (!best || (preferred && !best.preferred)
      || (preferred === best.preferred
        && (keep > best.kept || (keep === best.kept && primary.id < best.id)))) {
      best = {
        preferred,
        kept: keep,
        id: primary.id,
        placements: [{ homeId: primary.id, members: [members[0], ...kept] }, ...rest],
      };
    }
  }
  return best?.placements;
}

/** True when every member is seated, the split is necessary, and no member's home is overfull. */
function isCustodianGroupPlaced(
  group: readonly Entity[],
  humans: Entity[],
  residences: Building[],
  occupancy: ResidenceOccupancy,
  traits?: ResidenceTraitsById,
): boolean {
  if (!group.every(hasResidenceAssignment)) return false;
  const members = [...group];
  const together = unitResidenceId(members);
  if (together === undefined) {
    if (pickResidenceForFamily(members, humans, residences, occupancy, traits) !== undefined) return false;
    if (!custodianSplitKeepsYoungest(members, members[0])) return false;
  }
  for (const member of members) {
    const home = residences.find((residence) => residence.id === member.residenceBuildingId);
    if (!home || (occupancy.get(home.id) ?? 0) > getResidenceCapacity(home)) return false;
  }
  return true;
}

/** Cheap necessary condition for a legal split: enough beds exist for every group member. */
function canSeatCustodianGroup(
  group: readonly Entity[],
  humans: Entity[],
  residences: Building[],
  occupancy: ResidenceOccupancy,
): boolean {
  let free = 0;
  for (const slots of custodianGroupSlots(group, humans, residences, occupancy).values()) free += slots;
  return free >= group.length;
}

/**
 * Seats one custodian group through the canonical writer. A group no home can hold is split across
 * residences; when not every member can be seated nobody moves, so the shortage stays visible.
 */
function placeCustodianGroup(
  group: readonly Entity[],
  humans: Entity[],
  residences: Building[],
  phase: HousingPhase,
  context: HousingMoveContext,
  auditReason?: HousingPlacementReason,
): boolean {
  const members = [...group];
  if (members.length === 0) return false;
  if (isCustodianGroupPlaced(members, humans, residences, context.occupancy, context.traits)) return false;
  const placementPlan = planCustodianGroupPlacement(members, humans, residences, context.occupancy, context.traits);
  if (!placementPlan) return false;
  const custodianId = members[0].id;
  const projected = { ...context, occupancy: new Map(context.occupancy) };
  // Each plan owns distinct destinations. Check against occupancy after every departure,
  // then commit all placements together; a full-home sibling exchange cannot strand anyone.
  for (const placement of placementPlan) {
    for (const member of placement.members) {
      if (member.residenceBuildingId !== placement.homeId) occupancyMove(projected.occupancy, member.residenceBuildingId, undefined);
    }
  }
  const moves: HouseholdMove[] = [];
  for (const { homeId, members: seated } of placementPlan) {
    const allowCustodianSplit = !seated.some((member) => member.id === custodianId);
    if (isHousingUnitProtected(context.ledger, seated, phase)
      || !householdMayMove(seated, homeId, 'family', projected, { allowCustodianSplit })
      || seated.some((member) => residenceMoveRefused(member, homeId, 'family', context.buildings))) return false;
    moves.push({ unit: seated, toId: homeId, reason: auditReason ?? 'family' });
  }
  return moves.some(({ unit, toId }) => unit.some((member) => member.residenceBuildingId !== toId))
    && commitHouseholdMoves(moves, phase, context);
}

/** Repair a shortage in order: unrelated residents, whole household, a legal split, then the excess. */
export function rebalanceOvercrowdedResidences(
  humans: Entity[],
  residences: Building[],
  ledger: HousingLedger = createHousingLedger(),
): boolean {
  const occupancy = buildResidenceOccupancy(humans);
  // Classify capacity work before building costly household groups and traits.
  if (!residences.some((home) => !isLeaderHouseResidence(home)
    && (occupancy.get(home.id) ?? 0) > getResidenceCapacity(home))) return false;
  const traits = buildResidenceTraits(humans);
  const context = standaloneMoveContext(humans, residences, occupancy, traits, ledger);
  // A prisoner's bed stays reserved: they count for capacity but never move in the rebalance.
  const movable = humans.filter((human) => !isImprisoned(human));
  const units = buildHousingUnits(movable);
  const targets = evictionTargets(residences);
  let moved = false;
  const movePlanned = (unit: Entity[], need: RelocationNeed, pool: Building[]): boolean => {
    const plan = planRelocation(unit, need, context, pool);
    return plan.move && applyRelocation(unit, plan, 'capacity', context) !== undefined;
  };
  for (const residence of residences) {
    if (!isAssignableHome(residence) || isLeaderHouseResidence(residence)) continue;
    const cap = getResidenceCapacity(residence);
    if ((occupancy.get(residence.id) ?? 0) <= cap) continue;
    const alternatives = targets.filter((home) => home.id !== residence.id);
    const occupants = [...(traits.get(residence.id)?.occupants.values() ?? [])]
      .filter((member) => !isImprisoned(member));
    const dependentUnit = units.filter((unit) => unit.some((member) => member.age < HUMAN_ADULT_MIN_AGE
      && member.partnerId == null && member.residenceBuildingId === residence.id))
      .sort((a, b) => b.length - a.length)[0];
    if (dependentUnit) {
      const familyIds = new Set(dependentUnit.map((member) => member.id));
      for (const outsider of occupants.filter((member) => !familyIds.has(member.id))) {
        if (outsider.residenceBuildingId !== residence.id) continue;
        const unit = units.find((candidate) => candidate.includes(outsider)) ?? [outsider];
        if (movePlanned(unit, 'capacity', alternatives)) moved = true;
        if ((occupancy.get(residence.id) ?? 0) <= cap) break;
      }
      if ((occupancy.get(residence.id) ?? 0) <= cap) continue;
      if (movePlanned(dependentUnit, 'capacity', alternatives)) {
        moved = true;
        continue;
      }
      for (const outsider of occupants.filter((member) => !familyIds.has(member.id))) {
        if (outsider.residenceBuildingId !== residence.id) continue;
        const unit = units.find((candidate) => candidate.includes(outsider)) ?? [outsider];
        const surplus = unit.filter((member) => member.residenceBuildingId === residence.id);
        if (surplus.length === 0) continue;
        const excess = Math.max(1, (occupancy.get(residence.id) ?? 0) - cap);
        const leaving = selectSurplusMembers(surplus, excess, humans) ?? surplus;
        if (movePlanned(leaving, 'capacity', alternatives)
          || movePlanned(leaving, 'surplus', alternatives)) moved = true;
        if ((occupancy.get(residence.id) ?? 0) <= cap) break;
      }
      if ((occupancy.get(residence.id) ?? 0) <= cap) continue;
      // The legal alternative to evicting the group: keep each custodian group together in a home
      // that fits, or split it across homes when no one home can hold it. Never unhouses here.
      const custodianGroups = custodianGroupsInUnit(dependentUnit, humans);
      for (const group of custodianGroups) {
        if (placeCustodianGroup(group, humans, residences, 'capacity', context)) moved = true;
      }
      if ((occupancy.get(residence.id) ?? 0) <= cap) continue;
      // Still short: shed only the excess, adults first, never a minor or the custodian they need.
      const surplusNow = dependentUnit.filter((member) => member.residenceBuildingId === residence.id);
      const excessNow = Math.max(1, (occupancy.get(residence.id) ?? 0) - cap);
      const leavingNow = selectSurplusMembers(surplusNow, excessNow, humans);
      if (leavingNow && (movePlanned(leavingNow, 'capacity', alternatives)
        || movePlanned(leavingNow, 'surplus', alternatives))) moved = true;
      if ((occupancy.get(residence.id) ?? 0) <= cap) continue;
      // No bed exists at all: the dependent household leaves together rather than overfilling the
      // home or leaving one adult alone in a half-empty one.
      const unhouse = dependentUnit.filter((member) => member.residenceBuildingId === residence.id);
      if (unhouse.length === 0) continue;
      if ((occupancy.get(residence.id) ?? 0) - unhouse.length > cap) continue;
      if (relocateHousehold(unhouse, undefined, 'capacity', 'family', context)) moved = true;
      continue;
    }
    const visited = new Set<number>();
    const relations = indexFamilyRelations(occupants);
    const groups = occupants.sort((a, b) => a.id - b.id).flatMap((occupant) => visited.has(occupant.id)
      ? [] : [collectFamilyMembers(occupant, occupants, visited, relations)]).sort((a, b) => b.length - a.length);
    let kept = (occupancy.get(residence.id) ?? 0) - occupants.length;
    for (const group of groups) {
      if (kept + group.length <= cap) { kept += group.length; continue; }
      if (movePlanned(group, 'capacity', alternatives)) { moved = true; continue; }
      // No home fits the whole group: shed only the excess, never the whole household.
      const excess = Math.min(group.length, Math.max(1, kept + group.length - cap));
      const leaving = selectSurplusMembers(group, excess, humans) ?? group;
      if (movePlanned(leaving, 'capacity', alternatives)
        || movePlanned(leaving, 'surplus', alternatives)) {
        moved = true;
        kept += group.length - leaving.length;
      }
    }
  }
  return moved;
}



/**
 * Keep house/mansion occupants in sync with `residenceBuildingId` for the UI: one forward pass over
 * `humans` buckets ids by residence, preserving `humans` order.
 */
export function syncResidenceOccupants(humans: Entity[], buildings: Building[]): void {
  const occupantsByResidenceId = new Map<number, number[]>();
  for (const human of humans) {
    if (!isResidenceOccupantEntity(human)) continue;
    const residenceId = human.residenceBuildingId;
    if (residenceId == null) continue;
    const occupants = occupantsByResidenceId.get(residenceId);
    if (occupants) occupants.push(human.id);
    else occupantsByResidenceId.set(residenceId, [human.id]);
  }

  for (const building of buildings) {
    if (!isAssignableHome(building)) continue;
    building.occupants = occupantsByResidenceId.get(building.id) ?? [];
  }
}

/** Rank, place, and retry past a refused destination before falling back to the split path. */
function relocateFamily(
  family: Entity[],
  alive: Entity[],
  residences: Building[],
  phase: HousingPhase,
  context: HousingMoveContext,
  auditReason?: HousingPlacementReason,
): boolean {
  const picked = findAcceptedDestination(family, alive, context, residences, 'assignment');
  return picked !== undefined && relocateHousehold(family, picked, phase, 'assignment', context, { auditReason });
}

/**
 * Place a family — keeps children with their custodian, splits an oversized custodian group across
 * homes, and never unhouses anyone: a member with no bed simply stays where they are.
 */
function assignFamilyToResidence(
  family: Entity[],
  alive: Entity[],
  residences: Building[],
  allHumans: Entity[],
  phase: HousingPhase,
  context: HousingMoveContext,
  auditReason?: HousingPlacementReason,
): void {
  const { occupancy, traits } = context;
  if (relocateFamily(family, alive, residences, phase, context, auditReason)) return;

  const dependentGroups = custodianGroupsInUnit(family, allHumans);
  if (dependentGroups.length > 0) {
    const dependentIds = new Set(dependentGroups.flatMap((group) => group.map((member) => member.id)));
    for (const group of dependentGroups) {
      placeCustodianGroup(group, alive, residences, phase, context, auditReason);
    }
    // A dependent household that still has no bed stays one unit; seating another adult alone
    // would split the family across a half-empty home and the street.
    if (dependentGroups.some((group) => group.some((member) => !hasResidenceAssignment(member)))) return;
    for (const adult of family) {
      if ((adult.age < HUMAN_ADULT_MIN_AGE && adult.partnerId == null) || dependentIds.has(adult.id)
        || hasResidenceAssignment(adult)) continue;
      const homeId = pickResidenceForHuman(adult, alive, residences, occupancy, traits);
      if (homeId !== undefined) relocateHousehold([adult], homeId, phase, 'family', context, { auditReason });
    }
    return;
  }
  for (const member of family) {
    // The fallback fills missing beds; moving housed partners between single vacancies cannot reunite them.
    if (hasResidenceAssignment(member)) continue;
    const homeId = pickResidenceForHuman(member, alive, residences, occupancy, traits);
    if (homeId !== undefined) relocateHousehold([member], homeId, phase, 'family', context, { auditReason });
  }
}

function fillHomelessAfterEviction(
  alive: Entity[],
  residences: Building[],
  occupancy: ResidenceOccupancy,
  traits: ResidenceTraitsById,
  ledger: HousingLedger,
): void {
  // Avoid rebuilding household relations when there is nobody left to house.
  if (!alive.some((human) => !hasResidenceAssignment(human))) return;
  const context = standaloneMoveContext(alive, residences, occupancy, traits, ledger);
  const stats = ledger.report.stats;
  for (const unit of buildHousingUnits(alive)) {
    if (unit.every(hasResidenceAssignment)) continue;
    // The repair pass seats any partially housed unit, whatever the phase sweep decided.
    stats.considered += 1;
    const before = ledger.report.relocations.length;
    assignFamilyToResidence(unit, alive, residences, alive, 'homeless', context, 'homeless-refill');
    if (ledger.report.relocations.length > before) stats.moved += 1;
    else stats.stayed += 1;
  }
}

/**
 * Sweep buckets per day — one per assignment pulse, so a day's reassignment work is spread rather
 * than landing on the day boundary. Must equal the assignment layer's pulses per day (test-pinned).
 */
export const RESIDENCE_SWEEP_BUCKETS = 4;

/** The bucket one assignment pulse owns: the day's pulse index. */
function activeSweepBucket(tick: number): number {
  const tickOfDay = ((tick % TICKS_PER_DAY) + TICKS_PER_DAY) % TICKS_PER_DAY;
  return Math.floor((tickOfDay * RESIDENCE_SWEEP_BUCKETS) / TICKS_PER_DAY);
}

/** Seat a newly recruited, unattached adult without running a colony-wide reconciliation. */
export function seatRecruitedSettler(settler: Entity, entities: Entity[], buildings: Building[]): void {
  if (!settler.alive || !isPlayerHuman(settler) || settler.age < HUMAN_ADULT_MIN_AGE
    || isImprisoned(settler) || hasResidenceAssignment(settler)) return;
  const residents = entities.filter(isResidenceOccupantEntity);
  const alive = residents.filter(person => isPlayerHuman(person) && !isImprisoned(person));
  // Existing homeless families retain the scheduled pipeline's placement priority.
  if (alive.some(person => person !== settler && !hasResidenceAssignment(person))) return;
  const residences = listPlayerResidences(buildings);
  const context = standaloneMoveContext(alive, residences, buildResidenceOccupancy(residents),
    buildResidenceTraits(residents, true));
  const unit = [settler];
  const plan = planRelocation(unit, 'homeless', context);
  if (applyRelocation(unit, plan, 'homeless', context)) syncResidenceOccupants(residents, buildings);
}

/**
 * Seat every settler with no residence and repair wrongly placed units; `allHumansForGenealogy` widens
 * the pool and bed count. A `sweepTick` limits the sweep to its bucket; the fill stays global.
 */
export function assignMissingResidences(
  humans: Entity[],
  buildings: Building[],
  allHumansForGenealogy?: Entity[],
  sweepTick?: number,
  genealogy?: GenealogyRegistry,
  leaderPhase?: (ledger: HousingLedger) => void,
  /** Resume with an existing run ledger; production always starts a fresh one. */
  existingLedger?: HousingLedger,
): HousingReport {
  const residences = listPlayerResidences(buildings);
  const ledger = existingLedger ?? createHousingLedger();
  if (residences.length === 0) return ledger.report;

  for (const h of humans) {
    if (!h.alive) moveResident(h, undefined, 'death');
  }

  const alive = humans.filter((h) => h.alive && isPlayerHuman(h) && !isImprisoned(h));
  // A jailed settler keeps a reserved bed, counted here with the residents this call may not move.
  const residents = (allHumansForGenealogy ?? humans).filter(
    (h) => h.alive && isResidenceOccupantEntity(h),
  );
  const genealogyPool = (allHumansForGenealogy ?? humans).filter(
    (h) => h.type === EntityType.Human || isResidenceOccupantEntity(h),
  );

  rebuildChildrenIds(genealogyPool);

  // Phase 1 — leader: the manor hold decides on this sweep's own ledger, before any other phase.
  if (leaderPhase) runHousingPhase(ledger, 'leader', alive, () => leaderPhase(ledger));

  // Phase 2 — integrity: a reference to a home that is gone or was never a home is not an assignment.
  runHousingPhase(ledger, 'integrity', alive, () => {
    const residenceIds = new Set<number>();
    for (const residence of residences) residenceIds.add(residence.id);
    for (const human of alive) {
      const residenceId = human.residenceBuildingId;
      if (residenceId != null && !residenceIds.has(residenceId)) {
        moveResident(human, undefined, 'assignment');
      }
    }
  });

  // Phase 3 — guardianship: a dependent child is placed with a custodian before any optimisation.
  runHousingPhase(ledger, 'guardianship', alive, () => {
    for (const human of alive) {
      if (human.age < HUMAN_ADULT_MIN_AGE && human.partnerId == null) {
        ensureOrphanAdoption(human, genealogyPool, residences, undefined, undefined, genealogy, ledger);
      }
    }
  });

  // Phase 4 — capacity: relieve an over-full home before anyone new is seated in the colony.
  runHousingPhase(ledger, 'capacity', alive, () => {
    rebalanceOvercrowdedResidences(residents, residences, ledger);
  });

  // Family structure is static while we converge on residence slots — build the
  // housing units ONCE instead of every pass (was 24× full rebuilds per call).
  const leaderHouseIds = new Set(residences.filter(isLeaderHouseResidence).map((residence) => residence.id));
  const housingUnitsBase = buildHousingUnits(alive).filter((unit) => !unit.some((member) =>
    member.residenceBuildingId != null && leaderHouseIds.has(member.residenceBuildingId),
  ));

  // Phase 5 — homeless: seat every household the colony has beds for, relieving capacity as it goes.
  beginHousingPhase(ledger, alive);
  const placementCommute = {
    cache: new Map<string, number>(), walkSpeed: SPECIES_CONFIG[EntityType.Human].speed,
    index: buildCommuteRelocationIndex(residences, buildings, buildResidenceOccupancy(residents)),
  };
  beginCommuteRoutePass();
  if (sweepTick === undefined) {
    for (let pass = 0; pass < 24; pass++) {
      ledger.report.stats.passes += 1;
      let reassigned = 0;
      // One occupancy scan per pass — O(H) then O(1) counts — and one trait walk beside it, threaded
      // through every pick below instead of rebuilt per pick.
      const occupancy = buildResidenceOccupancy(residents);
      const playerOccupancy = buildPlayerResidenceOccupancy(alive);
      const traits = buildResidenceTraits(residents, true);
      const context = standaloneMoveContext(alive, residences, occupancy, traits, ledger, playerOccupancy);
      context.commute = placementCommute;
      const moves = moveCounter();
      context.onMove = moves.onMove;
      const housingUnits = sortHousingUnitsForAssignment(
        housingUnitsBase,
        alive,
        residences,
        occupancy,
        traits,
        playerOccupancy,
      );
      for (const unit of housingUnits) {
        const before = moves.moves();
        placeHomelessUnit(unit, housingUnitsBase, genealogyPool, context);
        if (moves.moves() > before) reassigned++;
      }
      const evicted = rebalanceOvercrowdedResidences(residents, residences, ledger);
      if (evicted) {
        // Rebalance clears residences without the maps — rebuild both before fill.
        const afterEvict = buildResidenceOccupancy(residents);
        const traitsAfterEvict = buildResidenceTraits(residents, true);
        fillHomelessAfterEviction(alive, residences, afterEvict, traitsAfterEvict, ledger);
      }
      if (reassigned === 0 && !evicted) break;
    }
  } else {
    // Separated families need the next pulse. Optional improvements still run in quarters.
    const bucket = activeSweepBucket(sweepTick);
    const sweepUnits = housingUnitsBase.filter(
      (unit) => housingUnitBucket(unit, RESIDENCE_SWEEP_BUCKETS) === bucket || needsFamilyReunion(unit),
    );
    for (let pass = 0; pass < 3; pass++) {
      ledger.report.stats.passes += 1;
      const occupancy = buildResidenceOccupancy(residents);
      const playerOccupancy = buildPlayerResidenceOccupancy(alive);
      const traits = buildResidenceTraits(residents, true);
      const context = standaloneMoveContext(alive, residences, occupancy, traits, ledger, playerOccupancy);
      context.commute = placementCommute;
      const moves = moveCounter();
      context.onMove = moves.onMove;
      const orderedUnits = sortHousingUnitsForAssignment(sweepUnits, alive, residences, occupancy, traits, playerOccupancy);
      let moved = false;
      for (const unit of orderedUnits) {
        const before = moves.moves();
        placeHomelessUnit(unit, housingUnitsBase, genealogyPool, context);
        if (moves.moves() > before) moved = true;
      }
      if (!moved) break;
    }
    if (rebalanceOvercrowdedResidences(residents, residences, ledger)) {
      const afterEvict = buildResidenceOccupancy(residents);
      const traitsAfterEvict = buildResidenceTraits(residents, true);
      fillHomelessAfterEviction(alive, residences, afterEvict, traitsAfterEvict, ledger);
    }

    // Earlier buckets can only acquire a house after later buckets release it, so the final daily
    // pulse revisits every unit against the now-current occupancy — no one-day delay.
    if (bucket === RESIDENCE_SWEEP_BUCKETS - 1) {
      ledger.report.stats.passes += 1;
      const occupancy = buildResidenceOccupancy(residents);
      const playerOccupancy = buildPlayerResidenceOccupancy(alive);
      const traits = buildResidenceTraits(residents, true);
      const context = standaloneMoveContext(alive, residences, occupancy, traits, ledger, playerOccupancy);
      context.commute = placementCommute;
      const ordered = sortHousingUnitsForAssignment(housingUnitsBase, alive, residences, occupancy, traits, playerOccupancy);
      for (const unit of ordered) {
        placeHomelessUnit(unit, housingUnitsBase, genealogyPool, context);
      }
    }
  }
  if (sweepTick === undefined || activeSweepBucket(sweepTick) === RESIDENCE_SWEEP_BUCKETS - 1) {
    exchangeHomesBySize(housingUnitsBase, buildings, standaloneMoveContext(
      alive, residences, buildResidenceOccupancy(residents), buildResidenceTraits(residents, true), ledger,
    ));
  }
  endHousingPhase(ledger, 'homeless', alive);

  // Phase 6 — adult-child: an option, never a duty; withheld for a household a mandatory phase settled.
  runHousingPhase(ledger, 'adult-child', alive, () => {
    // Reserved beds count here too: a home a prisoner still holds is not a vacant target.
    rebalanceAdultChildrenFromFamilyHomeWhenEmptyAvailable(
      alive, residences, buildResidenceOccupancy(residents), ledger, placementCommute,
    );
  });

  // Phase 7 — commute: the daily optional improvement, last, thresholded and capped.
  if (sweepTick !== undefined && activeSweepBucket(sweepTick) === RESIDENCE_SWEEP_BUCKETS - 1) {
    runHousingPhase(ledger, 'commute', alive, () => {
      relocateHouseholdsForCommute(
        housingUnitsBase, alive, residences, buildings,
        buildResidenceOccupancy(residents), buildResidenceTraits(residents), ledger,
      );
    });
  }

  fillHomelessAfterEviction(
    alive, residences, buildResidenceOccupancy(residents), buildResidenceTraits(residents), ledger,
  );

  syncResidenceOccupants(
    (allHumansForGenealogy ?? humans).filter(isResidenceOccupantEntity),
    buildings,
  );

  ledger.report.violations = collectHousingInvariantViolations(residents, residences);
  return ledger.report;
}

/** Post-pass invariant audit: what the authoritative boundary promises, checked on its own output. */
function collectHousingInvariantViolations(
  residents: Entity[],
  residences: Building[],
): string[] {
  const violations: string[] = [];
  const residenceById = new Map(residences.map((residence) => [residence.id, residence]));
  const occupancy = buildResidenceOccupancy(residents);
  for (const settler of residents) {
    const homeId = settler.residenceBuildingId;
    if (homeId != null && !residenceById.has(homeId)) violations.push(`settler #${settler.id} references missing home #${homeId}`);
  }
  for (const residence of residences) {
    if (!isAssignableHome(residence) || isLeaderHouseResidence(residence)) continue;
    const count = occupancy.get(residence.id) ?? 0;
    if (count > getResidenceCapacity(residence)) violations.push(`home #${residence.id} holds ${count} over ${getResidenceCapacity(residence)} beds`);
  }
  // Custodians are resolved over every resident: the movable list omits the protected manor
  // household, and a manor family must be audited for separated minors like any other.
  const byId = new Map(residents.map((human) => [human.id, human]));
  const custodianGroups = new Map<number, Entity[]>();
  const groupFor = (custodian: Entity): Entity[] => {
    const cached = custodianGroups.get(custodian.id);
    if (cached) return cached;
    const group = custodianGroupFor(custodian, residents, byId);
    custodianGroups.set(custodian.id, group);
    return group;
  };
  const splitAllowed = new Map<number, boolean>();
  for (const child of residents) {
    if (child.type !== EntityType.Human) continue;
    if (child.age >= HUMAN_ADULT_MIN_AGE || child.partnerId != null || isImprisoned(child)) continue;
    const custodian = getChildCustodian(child, residents, byId);
    // A Moon Howler form is away with its bed cleared, so it is not a separated custodian.
    if (!custodian || custodian.type !== EntityType.Human) continue;
    if (child.residenceBuildingId === custodian.residenceBuildingId) continue;
    // A housed custodian with an unhoused minor is a split, never a legal placement.
    if (child.residenceBuildingId == null) {
      if (custodian.residenceBuildingId != null) {
        violations.push(`child #${child.id} has no home while custodian #${custodian.id} is housed`);
      }
      continue;
    }
    if (residences.some((building) => building.id === custodian.residenceBuildingId && isLeaderHouseResidence(building))
      && residences.some((building) => building.id === child.residenceBuildingId && isLeaderHouseResidence(building))) {
      continue;
    }
    // A child may live apart only when no home can hold the whole custodian group; a split that
    // a larger home would not require is still a violation.
    let allowed = splitAllowed.get(custodian.id);
    if (allowed === undefined) {
      allowed = pickResidenceForFamily(groupFor(custodian), residents, residences, occupancy) === undefined;
      splitAllowed.set(custodian.id, allowed);
    }
    if (!allowed) {
      violations.push(`child #${child.id} lives apart from custodian #${custodian.id}`);
    } else if (!custodianSplitKeepsYoungest(groupFor(custodian), custodian)) {
      violations.push(`child #${child.id} lives apart from custodian #${custodian.id} without the required youngest-child placement`);
    }
  }
  return violations;
}

/** The daily commute sweep; exposed to the existing population benchmark. */
export function relocateHouseholdsForCommute(
  units: Entity[][],
  alive: Entity[],
  residences: Building[],
  buildings: Building[],
  occupancy: ResidenceOccupancy,
  traits: ResidenceTraitsById,
  ledger?: HousingLedger,
): void {
  const decisions = ledger ?? createHousingLedger();
  // Do not build the route index or price a journey when every unit was already settled.
  const eligibleUnits = units.filter((unit) => !isHousingUnitProtected(decisions, unit, 'commute'));
  if (eligibleUnits.length === 0) return;
  const index = buildCommuteRelocationIndex(residences, buildings, occupancy);
  const cache = new Map<string, number>();
  beginCommuteRoutePass();
  const walkSpeed = SPECIES_CONFIG[EntityType.Human].speed;
  const context: HousingMoveContext = {
    alive, residences, buildings, occupancy, traits, ledger: decisions,
    commute: { cache, walkSpeed, index },
  };
  let relocated = 0;
  for (const unit of eligibleUnits) {
    if (relocated >= MAX_RELOCATIONS_PER_DAY) break;
    const plan = planRelocation(unit, 'commute', context);
    if (!plan.move || plan.to === undefined) continue;
    const previousId = unit[0]?.residenceBuildingId;
    if (applyRelocation(unit, plan, 'commute', context) === undefined) continue;
    relocated += 1;
    index.vacant = index.vacant.filter((residence) => residence.id !== plan.to);
    const previous = previousId == null ? undefined : index.residencesById.get(previousId);
    if (previous && (occupancy.get(previous.id) ?? 0) === 0) {
      index.vacant.push(previous);
      index.vacant.sort((a, b) => index.order.get(a.id)! - index.order.get(b.id)!);
    }
  }
  if (relocated < MAX_RELOCATIONS_PER_DAY) {
    relocateCommuteSwaps(
      eligibleUnits, alive, occupancy, cache, walkSpeed, index, context, relocated,
    );
  }
}

/** When settlers partner up, move them into a couple's home (empty house preferred). */
export function syncPartnerResidence(
  human: Entity,
  partner: Entity,
  residences: Building[],
  humans: Entity[],
): void {
  if (residences.length === 0) return;

  // Custody, not the reverse genealogy projection, determines which minors travel with the couple.
  const dependents = indexMinorCustody(humans.filter((member) => member.alive && isPlayerHuman(member)), humans);
  const household = [human, partner, ...(dependents.get(human.id) ?? []), ...(dependents.get(partner.id) ?? [])];

  const context = standaloneMoveContext(humans, residences);
  const familyPlan = planRelocation(household, 'couple', context);
  if (familyPlan.move && applyRelocation(household, familyPlan, 'homeless', context)) return;

  // No home fits the whole family, so only the couple moves — one mover may already live there.
  const couplePlan = planRelocation([human, partner], 'couple', context);
  if (!couplePlan.move || couplePlan.to === undefined) return;
  if (applyRelocation([human, partner], couplePlan, 'homeless', context) === undefined) return;
  const coupleHome = couplePlan.to;

  // A minor child then follows into a home that has room for them, by the child-custodian rule.
  for (const member of household) {
    if (member.residenceBuildingId === coupleHome) continue;
    if (pickResidenceFromChildCustodian(member, humans, residences) !== coupleHome) continue;
    const childPlan = planRelocation([member], 'custodian', context);
    if (childPlan.move) applyRelocation([member], childPlan, 'guardianship', context);
  }
}

/** A jailed parent is away, not gone: custody is borrowed until the sentence ends. */
function freeParent(humans: Entity[], id: number | undefined): Entity | undefined {
  const parent = findLivingHuman(humans, id);
  return parent && !isImprisoned(parent) ? parent : undefined;
}

/** A jail sentence borrows custody: on release the parent takes their minors back. */
export function restoreCustodyAfterRelease(parent: Entity, humans: Entity[]): Entity[] {
  if (parent.prisonBuildingId != null) return [];
  const returned: Entity[] = [];
  for (const child of humans) {
    if (!child.alive || child.age >= HUMAN_ADULT_MIN_AGE || child.partnerId != null) continue;
    if (child.motherId !== parent.id && child.fatherId !== parent.id) continue;
    child.adoptiveMotherId = undefined;
    child.adoptiveFatherId = undefined;
    // The released parent can regain custody even without a temporary adoption record.
    if (getChildCustodian(child, humans)?.id !== parent.id) continue;
    if (parent.residenceBuildingId != null && parent.residenceBuildingId === child.residenceBuildingId) continue;
    returned.push(child);
  }
  return returned;
}

function livingAdoptiveCustodian(child: Entity, humans: Entity[]): Entity | undefined {
  return [child.adoptiveMotherId, child.adoptiveFatherId].map((id) => findLivingHuman(humans, id))
    .find((guardian) => guardian && isResidenceOccupantEntity(guardian) && !isImprisoned(guardian));
}

/** Ordinary couples eligible to adopt; the sitting leader's couple is never a candidate. */
function listVillageCouples(humans: Entity[]): Array<{ mother?: Entity; father?: Entity; partnerA: Entity; partnerB: Entity }> {
  const alive = humans.filter((h) => h.alive && isPlayerHuman(h) && !isImprisoned(h) && h.age >= HUMAN_ADULT_MIN_AGE);
  const byId = new Map(alive.map((human) => [human.id, human]));
  const couples: Array<{ mother?: Entity; father?: Entity; partnerA: Entity; partnerB: Entity }> = [];
  const seen = new Set<number>();

  for (const human of alive.sort((a, b) => a.id - b.id)) {
    if (seen.has(human.id)) continue;
    const partner = findLivingHuman(alive, human.partnerId, byId);
    if (!isMutualMarriage(human, partner)) continue;
    seen.add(human.id);
    seen.add(partner.id);

    if (human.occupation === LEADER_OCCUPATION || partner.occupation === LEADER_OCCUPATION) continue;

    const mother = human.gender === 'female' ? human : partner.gender === 'female' ? partner : undefined;
    const father = human.gender === 'male' ? human : partner.gender === 'male' ? partner : undefined;
    couples.push({ mother, father, partnerA: human, partnerB: partner });
  }

  return couples;
}

function listVillageSingleAdults(humans: Entity[]): Entity[] {
  const candidates = humans.filter(
    (h) =>
      h.alive
      && isPlayerHuman(h)
      && h.age >= HUMAN_ADULT_MIN_AGE
      && !isImprisoned(h)
      && h.occupation !== LEADER_OCCUPATION,
  );
  // Partner lookup includes the leader, so their spouse cannot appear as a single guardian.
  const byId = new Map(humans.map((human) => [human.id, human]));
  return candidates.filter((h) => !findLivingHuman(humans, h.partnerId, byId));
}

export function placeOrphanInHouse(
  child: Entity,
  humans: Entity[],
  residences: Building[],
  occupancy?: ResidenceOccupancy,
  traits?: ResidenceTraitsById,
): boolean {
  const alive = humans.filter((h) => h.alive && isPlayerHuman(h));
  if (hasResidenceAssignment(child)) {
    const current = residences.find((b) => b.id === child.residenceBuildingId);
    if (current && !isLeaderHouseResidence(current) && residenceRoomFor(child, current, alive, occupancy)) return true;
  }

  const context = standaloneMoveContext(alive, residences, occupancy, traits);
  const plan = planRelocation([child], 'custody', context);
  if (!plan.move) return false;
  return applyRelocation([child], plan, 'guardianship', context) !== undefined;
}

/** After a death, a minor follows the custodian that now holds a bed for them. */
export function relocateChildToCustodian(
  child: Entity,
  humans: Entity[],
  residences: Building[],
): boolean {
  const alive = humans.filter((h) => h.alive && isPlayerHuman(h));
  const context = standaloneMoveContext(alive, residences);
  const plan = planRelocation([child], 'custodian', context);
  if (!plan.move) return false;
  return applyRelocation([child], plan, 'guardianship', context) !== undefined;
}

/** Resolve custody once for a sibling set; the housing owner places its complete guardian household. */
export function ensureOrphanAdoption(
  child: Entity,
  humans: Entity[],
  residences: Building[],
  occupancy?: ResidenceOccupancy,
  traits?: ResidenceTraitsById,
  genealogy?: GenealogyRegistry,
  ledger?: HousingLedger,
): boolean {
  if (!child.alive || child.faction || child.age >= HUMAN_ADULT_MIN_AGE || child.partnerId != null) return false;
  const parent = [child.motherId, child.fatherId].map((id) => freeParent(humans, id)).find(Boolean);
  if (parent) {
    child.adoptiveMotherId = undefined;
    child.adoptiveFatherId = undefined;
    return false;
  }
  if (livingAdoptiveCustodian(child, humans)) return false;
  const siblings = humans.filter((sibling) => sibling.alive && isPlayerHuman(sibling)
    && sibling.age < HUMAN_ADULT_MIN_AGE && sibling.partnerId == null
    && (sibling.id === child.id || (child.motherId != null && sibling.motherId === child.motherId)
      || (child.fatherId != null && sibling.fatherId === child.fatherId))
    && ![sibling.motherId, sibling.fatherId].some((id) => freeParent(humans, id)))
    .sort((a, b) => a.id - b.id);
  const alive = humans.filter((human) => isResidenceOccupantEntity(human) && !isImprisoned(human));
  const residents = humans.filter((human) => isResidenceOccupantEntity(human));
  // Build custody once from authoritative parent links, not the reverse genealogy projection.
  const byId = new Map(humans.map((human) => [human.id, human]));
  const childrenByCustodian = indexMinorCustody(alive, humans, byId, genealogy);
  const manorIds = new Set(residences.filter(isLeaderHouseResidence).map((home) => home.id));
  const eligibleAdult = (human: Entity): boolean => isResidenceOccupantEntity(human)
    && !isImprisoned(human) && human.age >= HUMAN_ADULT_MIN_AGE
    && human.occupation !== LEADER_OCCUPATION
    && (human.residenceBuildingId == null || !manorIds.has(human.residenceBuildingId));
  const eligibleGuardian = (guardian: Entity): boolean => {
    if (!eligibleAdult(guardian)) return false;
    const partner = findLivingHuman(humans, guardian.partnerId, byId);
    return !partner || eligibleAdult(partner);
  };
  const guardianPool = humans.filter((human) =>
    human.residenceBuildingId == null || !manorIds.has(human.residenceBuildingId));
  const relative = getChildCustodian(child, guardianPool, undefined, genealogy);
  const existing = siblings.map((sibling) => livingAdoptiveCustodian(sibling, humans)).find(Boolean);
  // A sibling with an existing living guardian keeps that custody and is included only through
  // the actual custodian household. Do not move or rewrite them on a failed sibling placement.
  const pending = siblings.filter((sibling) => !livingAdoptiveCustodian(sibling, humans));
  const context = standaloneMoveContext(residents, residences, occupancy, traits, ledger);
  const homesById = new Map(residences.map((home) => [home.id, home]));
  const candidateCache = new Map<number, { guardian: Entity; guardians: Entity[]; household: Entity[] }>();
  const candidateFor = (guardian: Entity) => {
    const cached = candidateCache.get(guardian.id);
    if (cached) return cached;
    const partner = findLivingHuman(humans, guardian.partnerId, byId);
    const guardians = partner ? [guardian, partner] : [guardian];
    const dependents = [...new Map(guardians.flatMap((adult) =>
      childrenByCustodian.get(adult.id) ?? []).map((member) => [member.id, member])).values()];
    const household = [...new Map([...guardians, ...dependents, ...pending]
      .map((member) => [member.id, member])).values()];
    const candidate = { guardian, guardians, household };
    candidateCache.set(guardian.id, candidate);
    return candidate;
  };
  // Stable input order is for replay only; draw each eligible household once without replacement.
  const rng = seededStreamForRun(`housing-adoption:${pending.map((member) => member.id).join(',')}`);
  const randomizeCandidates = (guardians: Entity[]) => {
    const candidates = guardians.filter(eligibleGuardian).sort((a, b) => a.id - b.id).map(candidateFor);
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = randomInt(rng, 0, i);
      [candidates[i], candidates[j]] = [candidates[j]!, candidates[i]!];
    }
    return candidates;
  };
  const couples = randomizeCandidates(listVillageCouples(humans).map((couple) => couple.partnerA));
  const singles = randomizeCandidates(listVillageSingleAdults(humans));
  const priority = [relative, existing].filter((guardian): guardian is Entity =>
    !!guardian && eligibleGuardian(guardian)).map(candidateFor);
  const previous = pending.map((sibling) => ({
    sibling,
    motherId: sibling.adoptiveMotherId,
    fatherId: sibling.adoptiveFatherId,
    surname: sibling.surname,
  }));
  const tryCandidate = (candidate: ReturnType<typeof candidateFor>, currentOnly: boolean): boolean => {
    const { guardian, guardians, household } = candidate;
    const current = guardian.residenceBuildingId == null ? undefined : homesById.get(guardian.residenceBuildingId);
    if (currentOnly && !current) return false;
    // The existing planner, including the writer's custody and ledger guards, is the eligibility gate.
    const plan = planRelocation(household, 'custody', context, currentOnly && current ? [current] : residences);
    if (!plan.move && !plan.settled) return false;
    const home = plan.settled ? current : plan.to == null ? undefined : homesById.get(plan.to);
    // A settled shortage or a manor hold is not a suitable adoptive home.
    if (!home || !isAssignableHome(home) || isLeaderHouseResidence(home)
      || !familyFitsInResidence(household, home, residents, context.occupancy)
      || (plan.settled && !household.every((member) => member.residenceBuildingId === home.id))) return false;
    const childrenBefore = guardians.map((adult) => ({ adult, ids: adult.childrenIds?.slice() }));
    for (const sibling of pending) {
      sibling.adoptiveMotherId = guardians.find((human) => human.gender === 'female')?.id;
      sibling.adoptiveFatherId = guardians.find((human) => human.gender === 'male')?.id;
      if (guardian.surname) sibling.surname = guardian.surname;
      for (const adult of guardians) {
        adult.childrenIds ??= [];
        if (!adult.childrenIds.includes(sibling.id)) adult.childrenIds.push(sibling.id);
      }
    }
    if (plan.settled || household.every((member) => member.residenceBuildingId === home.id)
      || applyRelocation(household, plan, 'guardianship', context)) return true;
    // Failed writes are transactional; the next candidate gets the original genealogy.
    for (const entry of previous) {
      entry.sibling.adoptiveMotherId = entry.motherId;
      entry.sibling.adoptiveFatherId = entry.fatherId;
      entry.sibling.surname = entry.surname;
    }
    for (const entry of childrenBefore) entry.adult.childrenIds = entry.ids;
    return false;
  };
  if (priority.some((candidate) => tryCandidate(candidate, false))
    || couples.some((candidate) => tryCandidate(candidate, true))
    || couples.some((candidate) => tryCandidate(candidate, false))
    || singles.some((candidate) => tryCandidate(candidate, true))
    || singles.some((candidate) => tryCandidate(candidate, false))) return true;

  // No accepted guardian: still try to provide beds, without recording an unsupported adoption.
  const plan = planRelocation(pending, 'custody', context);
  if (plan.settled) return true;
  if (!plan.move) return false;
  return applyRelocation(pending, plan, 'guardianship', context) !== undefined;
}

export function tryMoveOutOfFamilyHome(
  human: Entity,
  humans: Entity[],
  residences: Building[],
  occupancy?: ResidenceOccupancy,
  ledger?: HousingLedger,
  commute?: HousingMoveContext['commute'],
): boolean {
  if (!isAdultChildAtHome(human, humans)) return false;

  const household = collectMinorHousehold(human, humans);
  const context = standaloneMoveContext(humans, residences, occupancy, undefined, ledger);
  context.commute = commute;
  const plan = planRelocation(household, 'leave-home', context);
  if (!plan.move) return false;
  return applyRelocation(household, plan, 'adult-child', context) !== undefined;
}

function rebalanceAdultChildrenFromFamilyHomeWhenEmptyAvailable(
  humans: Entity[],
  residences: Building[],
  occupancy?: ResidenceOccupancy,
  ledger?: HousingLedger,
  commute?: HousingMoveContext['commute'],
): void {
  const listEmptyHomeIds = (): number[] => residences
    .filter((r) => !isLeaderHouseResidence(r) && isAssignableHome(r)
      && countResidentsInBuilding(humans, r.id, occupancy) === 0)
    .map((r) => r.id);
  let emptyHomeIds = listEmptyHomeIds();
  if (emptyHomeIds.length === 0) return;

  const leaderHouseIds = new Set(residences.filter(isLeaderHouseResidence).map((r) => r.id));
  // Reuse parent lookups across the adult-child candidate filter.
  const humansById = new Map<number, Entity>();
  for (let i = 0; i < humans.length; i++) humansById.set(humans[i].id, humans[i]);
  const candidates = humans
    .filter(
      (h) =>
        (!ledger || !ledger.settled.has(h.id)) &&
        isAdultChildAtHome(h, humans, humansById) &&
        (h.residenceBuildingId == null || !leaderHouseIds.has(h.residenceBuildingId)),
    )
    .sort((a, b) => b.age - a.age || a.id - b.id);

  const moved = new Set<number>();
  for (const adult of candidates) {
    if (moved.has(adult.id)) continue;
    if (emptyHomeIds.length === 0) return;

    const household = collectMinorHousehold(adult, humans);
    if (household.some((m) => moved.has(m.id))) continue;
    if (ledger && isHousingUnitProtected(ledger, household, 'adult-child')) continue;
    if (!tryMoveOutOfFamilyHome(adult, humans, residences, occupancy, ledger, commute)) continue;

    emptyHomeIds = listEmptyHomeIds();
    for (const member of household) moved.add(member.id);
  }
}


export function reassignDivorcedResidences(
  a: Entity,
  b: Entity,
  buildings: Building[],
  villagers: Entity[],
  preferredCustodian?: Entity,
): void {
  const residences = buildings.filter(isResidenceBuilding);
  const context = standaloneMoveContext(villagers, residences);
  const sharedManor = a.residenceBuildingId != null
    && a.residenceBuildingId === b.residenceBuildingId
    && buildings.some((home) => home.id === a.residenceBuildingId
      && home.type === BuildingType.LeaderHouse && home.completed);
  const leader = sharedManor
    ? [a, b].find((person) => person.occupation === LEADER_OCCUPATION)
    : undefined;
  const wife = a.gender === 'female' ? a : b.gender === 'female' ? b : undefined;
  // The betrayed spouse is passed as the preferred custodian: the cheater leaves.
  const keeper = leader ?? preferredCustodian ?? wife ?? a;
  const leaver = keeper.id === a.id ? b : a;
  const formerHome = keeper.residenceBuildingId == null
    ? undefined : residences.find((home) => home.id === keeper.residenceBuildingId);
  // A betrayed keeper keeps the children; an amicable split follows the custody hash.
  const dependentChildren = villagers.filter((child) => child.alive
    && child.age < HUMAN_ADULT_MIN_AGE && child.partnerId == null
    && getChildCustodian(child, villagers)?.id === leaver.id
    && [child.motherId, child.fatherId, child.adoptiveMotherId, child.adoptiveFatherId].includes(leaver.id));
  const leavingUnit = preferredCustodian ? [leaver] : [leaver, ...dependentChildren];
  const keeperChildren = villagers.filter((child) =>
    child.alive && child.age < HUMAN_ADULT_MIN_AGE && child.partnerId == null
    && getChildCustodian(child, villagers)?.id === keeper.id
    && [child.motherId, child.fatherId, child.adoptiveMotherId, child.adoptiveFatherId].includes(keeper.id),
  );
  // Retaining parent's dependent unit must get first access to scarce family-sized housing.
  if (!isImprisoned(keeper) && !hasResidenceAssignment(keeper)) {
    const target = pickResidenceForFamily([keeper, ...keeperChildren], villagers, residences,
      context.occupancy, context.traits);
    if (target != null) relocateHousehold([keeper, ...keeperChildren], target, 'homeless', 'divorce', context);
  }
  const blockedIds = new Set([a.residenceBuildingId, b.residenceBuildingId].filter(
    (id): id is number => id != null,
  ));
  const candidates = residences.filter((home) =>
    isAssignableHome(home)
    && !isLeaderHouseResidence(home) && !blockedIds.has(home.id)
    && countResidentsInBuilding(villagers, home.id, context.occupancy) === 0
    && familyFitsInResidence(leavingUnit, home, villagers, context.occupancy),
  );
  const sharedCandidates = residences.filter((home) =>
    isAssignableHome(home)
    && !isLeaderHouseResidence(home) && !blockedIds.has(home.id)
    && countResidentsInBuilding(villagers, home.id, context.occupancy) > 0
    && familyFitsInResidence(leavingUnit, home, villagers, context.occupancy),
  );
  candidates.push(...sharedCandidates);
  candidates.sort((left, right) => {
    const leftVacant = countResidentsInBuilding(villagers, left.id, context.occupancy) === 0;
    const rightVacant = countResidentsInBuilding(villagers, right.id, context.occupancy) === 0;
    if (leftVacant !== rightVacant) return leftVacant ? -1 : 1;
    const leftDistance = formerHome
      ? (left.x - formerHome.x) ** 2 + (left.y - formerHome.y) ** 2 : 0;
    const rightDistance = formerHome
      ? (right.x - formerHome.x) ** 2 + (right.y - formerHome.y) ** 2 : 0;
    return rightDistance - leftDistance || left.id - right.id;
  });

  // The release pass needs the ex id because a jailed cheater keeps no bed and would
  // otherwise be seated in the shared home again by generic homeless placement.
  leaver.formerSpouseId = keeper.id;
  if (!isImprisoned(leaver)) {
    for (const home of candidates) {
      if (relocateHousehold(leavingUnit, home.id, 'homeless', 'divorce', context)) break;
    }
  }
  for (const child of keeperChildren) {
    if (child.residenceBuildingId !== keeper.residenceBuildingId) {
      relocateChildToCustodian(child, villagers, residences);
    }
  }
  syncResidenceOccupants(villagers, buildings);
}

// ——— Ranking, traits and commute selection ———

const HOUSING_SCORES = {
  COUPLE_HOST_PENALTY: 100,
  OUTSIDER_MULTIPLIER_NORMAL: 1000,
  OUTSIDER_MULTIPLIER_SHORTAGE: 10,
  MINOR_IN_SINGLES_PENALTY: 10_000,
  /** Between two otherwise equal homes, a couple never picks the one holding another couple. */
  OTHER_COUPLE_PENALTY: 20,
} as const;

interface PickResidenceOptions {
  forbidSinglesOnly?: boolean;
}

export function listPlayerResidences(buildings: Building[]): Building[] {
  return buildings.filter(isAssignableHome);
}

/** The one least-crowded-residence rule; every couple pick asks this owner for its verdict. */
export function pickLeastCrowdedResidence(
  humans: Entity[],
  residences: Building[],
  extraSlots = 1,
  options: PickResidenceOptions = {},
  occupancy?: ResidenceOccupancy,
  /**
   * Movers already counted as residents: moving together into a home one of them lives in counts
   * them once, not twice.
   */
  movingTogether: readonly Entity[] = [],
  traits?: ResidenceTraitsById,
): number | undefined {
  let best: Building | undefined;
  let bestCount = Infinity;
  for (const residence of residences) {
    if (!isAssignableHome(residence) || isLeaderHouseResidence(residence)) continue;
    if (options.forbidSinglesOnly && residenceHostsOnlySingles(residence.id, humans, traits)) continue;
    const cap = getResidenceCapacity(residence);
    const residents = countResidentsInBuilding(humans, residence.id, occupancy);
    let alreadyHere = 0;
    for (const mover of movingTogether) {
      if (mover.residenceBuildingId === residence.id) alreadyHere++;
    }
    // The home holds its current residents plus every mover that is not one of them — a mover
    // already living there is discounted once, from the count or from the slots, never both.
    if (residents + extraSlots - alreadyHere > cap) continue;
    const count = residents - alreadyHere;
    if (count < bestCount || (count === bestCount && residence.id < (best?.id ?? Infinity))) {
      bestCount = count;
      best = residence;
    }
  }
  return best?.id;
}

function pickResidenceFromChildCustodian(
  child: Entity,
  humans: Entity[],
  residences: Building[],
  occupancy?: ResidenceOccupancy,
): number | undefined {
  const custodian = getChildCustodian(child, humans);
  if (!custodian || !hasResidenceAssignment(custodian)) return undefined;
  const residence = residences.find((b) => b.id === custodian.residenceBuildingId);
  if (!residence || !residenceRoomFor(child, residence, humans, occupancy)) return undefined;
  return custodian.residenceBuildingId;
}

/** Shared live dependent index for housing units and adoption; custody is not genealogy. */
function indexMinorCustody(
  dependents: Entity[],
  humans: Entity[],
  byId: ReadonlyMap<number, Entity> = new Map(humans.map((human) => [human.id, human])),
  genealogy?: GenealogyRegistry,
): Map<number, Entity[]> {
  const childrenByCustodian = new Map<number, Entity[]>();
  for (const child of dependents) {
    if (child.age >= HUMAN_ADULT_MIN_AGE || child.partnerId != null) continue;
    const custodian = getChildCustodian(child, humans, byId, genealogy);
    if (!custodian) continue;
    const bucket = childrenByCustodian.get(custodian.id) ?? [];
    bucket.push(child);
    childrenByCustodian.set(custodian.id, bucket);
  }
  return childrenByCustodian;
}

export function buildHousingUnits(humans: Entity[]): Entity[][] {
  const alive = humans.filter((h) => h.alive && isPlayerHuman(h));
  const visited = new Set<number>();
  const units: Entity[][] = [];
  const humansById = new Map(humans.map((human) => [human.id, human]));
  const aliveById = new Map(alive.map((human) => [human.id, human]));
  const childrenByCustodian = indexMinorCustody(alive, humans, humansById);

  // A settler may appear in exactly one unit: a custodian can also be the partner or member of another
  // bucket, which would produce two units claiming one person. `unitByMember` enforces one home.
  const unitByMember = new Map<number, Entity[]>();
  const claim = (unit: Entity[], member: Entity) => {
    unit.push(member);
    visited.add(member.id);
    unitByMember.set(member.id, unit);
  };

  for (const [custodianId, children] of childrenByCustodian) {
    const custodian = aliveById.get(custodianId);
    if (!custodian) continue;

    // Reuse the unit that already holds this custodian (if any) so their children join
    // their parent's household instead of forming a competing unit — or being dropped.
    let unit = unitByMember.get(custodian.id);
    if (!unit) {
      unit = [];
      claim(unit, custodian);
      const partner = findLivingHuman(alive, custodian.partnerId, aliveById);
      if (partner && !visited.has(partner.id)) claim(unit, partner);
      units.push(unit);
    }
    for (const child of children.sort((a, b) => a.id - b.id)) {
      if (!visited.has(child.id)) claim(unit, child);
    }
  }

  for (const human of alive.sort((a, b) => a.id - b.id)) {
    if (visited.has(human.id)) continue;
    // The fallback unit is the settler, a living partner and their *minor* children: `collectOwnHousehold`
    // has no age filter, so a unit spanning two houses would undo the adult-child move-out every pass.
    const unit = collectMinorHousehold(human, alive, aliveById).filter((member) => !visited.has(member.id));
    if (unit.length === 0) continue;
    for (const member of unit) visited.add(member.id);
    units.push(unit);
  }

  return units;
}

function familyAlreadyInResidence(family: Entity[], residenceId: number): number {
  return family.filter((m) => m.residenceBuildingId === residenceId).length;
}

export function familyFitsInResidence(
  family: Entity[],
  residence: Building,
  humans: Entity[],
  occupancy?: ResidenceOccupancy,
): boolean {
  const cap = getResidenceCapacity(residence);
  const count = countResidentsInBuilding(humans, residence.id, occupancy);
  const alreadyHere = familyAlreadyInResidence(family, residence.id);
  const outsiders = count - alreadyHere;
  return outsiders + family.length <= cap;
}

function isLoneSettler(family: Entity[], humans: Entity[]): boolean {
  if (family.length !== 1) return false;
  if (family[0].age < HUMAN_ADULT_MIN_AGE) return false;
  return !findLivingHuman(humans, family[0].partnerId);
}

function unitResidenceId(unit: Entity[]): number | undefined {
  const ids = new Set(
    unit.map((m) => m.residenceBuildingId).filter((id): id is number => id != null),
  );
  if (ids.size !== 1) return undefined;
  return [...ids][0];
}

function unitSharesResidenceWithOutsiders(
  unit: Entity[],
  humans: Entity[],
  residenceId: number,
  playerOccupancy?: ResidenceOccupancy,
): boolean {
  if (playerOccupancy) {
    const residents = playerOccupancy.get(residenceId) ?? 0;
    if (residents === 0) return false;
    let here = 0;
    for (const member of unit) if (member.residenceBuildingId === residenceId) here++;
    return residents - here > 0;
  }
  const unitIds = new Set(unit.map((m) => m.id));
  return humans.some(
    (h) => h.alive && isPlayerHuman(h) && h.residenceBuildingId === residenceId && !unitIds.has(h.id),
  );
}

function hasEmptyResidenceForUnit(
  unit: Entity[],
  humans: Entity[],
  residences: Building[],
  occupancy?: ResidenceOccupancy,
): boolean {
  return residences.some(
    (r) =>
      !isLeaderHouseResidence(r) &&
      countResidentsInBuilding(humans, r.id, occupancy) === 0 &&
      familyFitsInResidence(unit, r, humans, occupancy),
  );
}

function hasSinglesOnlyResidenceWithRoom(
  unit: Entity[],
  humans: Entity[],
  residences: Building[],
  excludeResidenceId?: number,
  occupancy?: ResidenceOccupancy,
  traitsIn?: ResidenceTraitsById,
): boolean {
  const traits = traitsFor(humans, traitsIn);
  return residences.some((r) => {
    if (isLeaderHouseResidence(r)) return false;
    if (excludeResidenceId != null && r.id === excludeResidenceId) return false;
    if (!familyFitsInResidence(unit, r, humans, occupancy)) return false;
    const count = countResidentsInBuilding(humans, r.id, occupancy);
    if (count === 0) return true;
    return residenceHostsOnlySingles(r.id, humans, traits);
  });
}

/** Lowest current member ID: deterministic regardless of input order, but not persistent across deaths or household splits. */
function lowestMemberId(unit: readonly Entity[]): number {
  let lowest = Infinity;
  for (const member of unit) if (member.id < lowest) lowest = member.id;
  return Number.isFinite(lowest) ? lowest : 0;
}

/**
 * Deterministic CURRENT sweep bucket, not a persisted household identity: a unit can move bucket when
 * its lowest-ID member leaves, which the day's four pulses and the final revisit cover.
 */
export function housingUnitBucket(unit: Entity[], buckets: number): number {
  return lowestMemberId(unit) % buckets;
}

/** Determines if a unit should vacate its current residence in favour of a better option. */
function unitMoveReason(
  unit: Entity[],
  alive: Entity[],
  residences: Building[],
  occupancy?: ResidenceOccupancy,
  traits?: ResidenceTraitsById,
  playerOccupancy?: ResidenceOccupancy,
): HousingPlacementReason | undefined {
  const homeId = unitResidenceId(unit);
  const home = residences.find((residence) => residence.id === homeId);
  if (home && isLeaderHouseResidence(home) && unit.every((member) => member.residenceBuildingId === homeId)) return undefined;
  if (!isFamilyHousingValid(unit, residences, alive, occupancy)) {
    const housed = unit.filter(hasResidenceAssignment).length;
    const repairReason: HousingPlacementReason = housed === 0 ? 'homeless-placement'
      : housed < unit.length ? 'partially-housed-household'
        : homeId == null ? 'household-reunion' : 'housing-repair';
    // A single home can still reunite the whole unit.
    if (pickResidenceForFamily(unit, alive, residences, occupancy, traits) !== undefined) return repairReason;
    const groups = custodianGroupsInUnit(unit, alive);
    if (groups.length === 0) return housed < unit.length ? repairReason : undefined;
    const currentOccupancy = occupancy ?? buildResidenceOccupancy(alive);
    // A shortage with no beds stays named instead of being retried as if a destination existed.
    return groups.some((group) => !isCustodianGroupPlaced(group, alive, residences, currentOccupancy, traits)
      && canSeatCustodianGroup(group, alive, residences, currentOccupancy)) ? repairReason : undefined;
  }
  if (homeId == null) return 'household-reunion';
  if (countResidentsInBuilding(alive, homeId, occupancy) === unit.length) return undefined;

  if (isLoneSettler(unit, alive)) {
    if (!unitSharesResidenceWithOutsiders(unit, alive, homeId, playerOccupancy)
      || residenceHostsOnlySingles(homeId, alive, traits)) return undefined;
    if (hasEmptyResidenceForUnit(unit, alive, residences, occupancy)) return 'private-home-available';
    if (
      residenceHostsCouple(homeId, alive, traits) &&
      hasSinglesOnlyResidenceWithRoom(unit, alive, residences, homeId, occupancy, traits)
    ) {
      return 'singles-separation';
    }
    return undefined;
  }

  // A couple sharing with an unrelated couple moves in with its own family, empty house or not.
  if (residenceHostsUnrelatedCouple(unit, homeId, alive, traits)) {
    const kinHome = pickResidenceForFamily(unit, alive, residences, occupancy, traits);
    const kinFacts = kinHome === undefined ? undefined : residenceKinFacts(unit, kinHome, alive, traits);
    if (kinHome !== undefined && kinHome !== homeId && kinFacts?.hostsKin && !kinFacts.hostsUnrelatedCouple) {
      return 'family-reunion';
    }
  }

  if (!hasEmptyResidenceForUnit(unit, alive, residences, occupancy)) return undefined;
  return unitSharesResidenceWithOutsiders(unit, alive, homeId, playerOccupancy) ? 'private-home-available' : undefined;
}

/** A family waiting for an available placement does not need the player to build more housing. */
export function collectFamilyHousingShortages(humans: Entity[], buildings: Building[]): Entity[][] {
  const alive = humans.filter((human) => human.alive && isPlayerHuman(human) && !isImprisoned(human));
  const residences = listPlayerResidences(buildings);
  const occupancy = buildResidenceOccupancy(humans);
  const manorIds = new Set(residences.filter(isLeaderHouseResidence).map((home) => home.id));
  const units = buildHousingUnits(alive);
  let context: HousingMoveContext | undefined;
  return units.filter((unit) => {
    if (!hasDependentMinor(unit) || isFamilyHousingValid(unit, residences, alive, occupancy) || unit.some((member) =>
      member.residenceBuildingId != null && manorIds.has(member.residenceBuildingId))) return false;
    context ??= standaloneMoveContext(alive, residences, occupancy, buildResidenceTraits(humans));
    return findAcceptedDestination(unit, alive, context, residences, 'assignment') === undefined
      && !planFamilyReunion(unit, units, context);
  });
}

function isUnnecessarilySharingHousing(
  unit: Entity[],
  humans: Entity[],
  residences: Building[],
  occupancy?: ResidenceOccupancy,
  traits?: ResidenceTraitsById,
): boolean {
  return unitMoveReason(unit, humans, residences, occupancy, traits) !== undefined;
}

export function auditHousingSharingIssues(humans: Entity[], buildings: Building[]): string[] {
  const alive = humans.filter((h) => h.alive && isPlayerHuman(h));
  // Player housing only, and never the Leader's House: rival-camp houses count 0 *player* residents
  // and the manor is never a placement target.
  const residences = buildings.filter(
    (b) => isAssignableHome(b) && !isLeaderHouseResidence(b),
  );
  const emptyCount = residences.filter((r) => countResidentsInBuilding(alive, r.id) === 0).length;

  const issues: string[] = [];
  const traits = buildResidenceTraits(alive);
  for (const unit of buildHousingUnits(alive)) {
    if (!isUnnecessarilySharingHousing(unit, alive, residences)) continue;
    const homeId = unitResidenceId(unit);
    if (homeId == null) continue;
    const label = unit.map((m) => m.name ?? `settler#${m.id}`).join(', ');
    if (emptyCount > 0) {
      issues.push(
        `${label} share house #${homeId} while ${emptyCount} empty house(s) are available`,
      );
      continue;
    }
    if (residenceHostsUnrelatedCouple(unit, homeId, alive, traits)) {
      issues.push(`${label} share house #${homeId} with an unrelated couple`);
      continue;
    }
    issues.push(
      `${label} bunk with a family in house #${homeId} while a singles-only house has open beds`,
    );
  }
  return issues;
}

function sortHousingUnitsForAssignment(
  units: Entity[][],
  alive: Entity[],
  residences: Building[],
  occupancy?: ResidenceOccupancy,
  traits?: ResidenceTraitsById,
  playerOccupancy?: ResidenceOccupancy,
): Entity[][] {
  const needReassign = units.map((u) =>
    needsFamilyReunion(u) || unitMoveReason(u, alive, residences, occupancy, traits, playerOccupancy) !== undefined,
  );
  return units
    .map((unit, i) => ({ unit, need: needReassign[i] ? 0 : 1, len: unit.length, key: lowestMemberId(unit) }))
    .sort((a, b) => a.need - b.need || b.len - a.len || a.key - b.key)
    .map((x) => x.unit);
}

/** A commute move must save the household this many hours a day before it is worth making. */
export const RELOCATION_MIN_SAVED_HOURS = 0.5;
/** …and beat the current home by this fraction, so two near-equal homes never trade the household. */
export const RELOCATION_MIN_IMPROVEMENT_RATIO = 0.25;
/** No member's own daily travel may worsen by more than this, whatever the household total does. */
const RELOCATION_MAX_MEMBER_REGRESSION_HOURS = 0.25;
/** Most household moves a colony makes in one day, so a new row of houses cannot reshuffle it at once. */
export const MAX_RELOCATIONS_PER_DAY = 8;

/** Per-sweep lookups and vacant candidates; the reconciliation owner updates vacancies after each move. */
export interface CommuteRelocationIndex {
  buildingsById: ReadonlyMap<number, Building>;
  residencesById: ReadonlyMap<number, Building>;
  order: ReadonlyMap<number, number>;
  vacant: Building[];
  roads: readonly Building[];
}

export function buildCommuteRelocationIndex(
  residences: Building[],
  buildings: readonly Building[],
  occupancy: ResidenceOccupancy,
): CommuteRelocationIndex {
  return {
    buildingsById: new Map(buildings.map((building) => [building.id, building])),
    residencesById: new Map(residences.map((residence) => [residence.id, residence])),
    order: new Map(residences.map((residence, index) => [residence.id, index])),
    roads: buildings.filter((building) => building.type === BuildingType.Road || building.type === BuildingType.Bridge),
    vacant: residences.filter((residence) => !isLeaderHouseResidence(residence)
      && isAssignableHome(residence) && (occupancy.get(residence.id) ?? 0) === 0),
  };
}

/** One member's daily travel: the trip to work plus the trip to school. */
function memberCommuteHours(
  member: Entity,
  home: Building,
  buildings: readonly Building[],
  walkSpeed: number,
  cache: Map<string, number>,
  buildingsById?: ReadonlyMap<number, Building>,
): number {
  let total = 0;
  if (member.workerBuildingId != null) {
    total += cachedCommuteHours(home, member.workerBuildingId, buildings, walkSpeed, cache, buildingsById);
  }
  if (member.schoolBuildingId != null) {
    total += cachedCommuteHours(home, member.schoolBuildingId, buildings, walkSpeed, cache, buildingsById);
  }
  return total;
}

/** One home's daily travel burden: every worker's trip to work plus every pupil's trip to school. */
function householdCommuteHours(
  unit: Entity[],
  home: Building,
  buildings: readonly Building[],
  walkSpeed: number,
  cache: Map<string, number>,
  buildingsById?: ReadonlyMap<number, Building>,
): number {
  let total = 0;
  for (const member of unit) {
    total += memberCommuteHours(member, home, buildings, walkSpeed, cache, buildingsById);
  }
  return total;
}

/** Cheap floor used before any route search: never higher than the real home→work/school time. */
function householdCommuteLowerBound(
  unit: Entity[],
  home: Building,
  walkSpeed: number,
  buildingsById?: ReadonlyMap<number, Building>,
): number {
  if (!buildingsById) return 0;
  let total = 0;
  for (const member of unit) {
    for (const destinationId of [member.workerBuildingId, member.schoolBuildingId]) {
      if (destinationId == null) continue;
      const destination = buildingsById.get(destinationId);
      if (!destination) return 0;
      total += straightLineCommuteLowerBoundHours(home, destination, walkSpeed);
    }
  }
  return total;
}

/** Per-pass travel time for one home→destination leg, keyed so a sweep prices each leg once. */
function cachedCommuteHours(
  home: Building,
  destinationId: number,
  buildings: readonly Building[],
  walkSpeed: number,
  cache: Map<string, number>,
  buildingsById?: ReadonlyMap<number, Building>,
): number {
  const destination = buildingsById ? buildingsById.get(destinationId) : buildings.find((b) => b.id === destinationId);
  if (!destination) return 0;
  const key = `${home.id}:${destination.id}`;
  const cached = cache.get(key);
  if (cached !== undefined) return cached;
  // Bare fixture/bootstrap calls have no current map: the legacy centre estimate is their
  // deterministic policy, indexed or not. A live grid requires priced route evidence instead.
  const grid = getCurrentPathGrid();
  const quote = grid ? quoteBuildingCommute(home, destination, walkSpeed) : null;
  const hours = !quote ? estimatedCommuteHours(home, destination, buildings, walkSpeed)
    : quote.status === 'priced' ? quote.leadHours
      : quote.status === 'unreachable' ? Infinity : NaN;
  cache.set(key, hours);
  return hours;
}

/** Whether every pupil in the unit still reaches their school from `home` inside the reach rule. */
function pupilsKeepSchoolReach(
  unit: Entity[],
  home: Building,
  buildings: readonly Building[],
  walkSpeed: number,
  cache: Map<string, number>,
  buildingsById?: ReadonlyMap<number, Building>,
): boolean {
  for (const member of unit) {
    if (member.schoolBuildingId == null) continue;
    const hours = cachedCommuteHours(home, member.schoolBuildingId, buildings, walkSpeed, cache, buildingsById);
    if (!Number.isFinite(hours) || hours > MAX_ASSIGNABLE_COMMUTE_HOURS) return false;
  }
  return true;
}

interface JobSeekerRelocationSearch {
  context: HousingMoveContext;
  units: Entity[][];
  buildingById: ReadonlyMap<number, Building>;
  schoolQuotes: Map<string, number>;
}

/** One staffing prepass may reuse this snapshot until the first successful move. */
export function createJobSeekerRelocationSearch(alive: Entity[], buildings: Building[]): JobSeekerRelocationSearch {
  const residences = listPlayerResidences(buildings);
  return {
    context: standaloneMoveContext(alive, residences),
    units: buildHousingUnits(alive),
    buildingById: new Map(buildings.map((site) => [site.id, site])),
    schoolQuotes: new Map<string, number>(),
  };
}

/**
 * Housing owner's job-seeker handoff. The workforce can request one eligible
 * unemployed household near a completed vacant post; this owner alone decides
 * whether a real, legal home move exists and writes it through relocateHousehold.
 *
 * The normal workforce selector/assignment remains the only job decision.
 * Relocation is attempted only after no worker can commute from their current home.
 */
export function relocateJobSeekerForVacancy(
  eligibleAdults: readonly Entity[],
  alive: Entity[],
  buildings: Building[],
  workplace: Building,
  search?: ReturnType<typeof createJobSeekerRelocationSearch>,
): boolean {
  if (eligibleAdults.length === 0 || !workplace.completed) return false;
  const { context, units: allUnits, buildingById, schoolQuotes } = search ?? createJobSeekerRelocationSearch(alive, buildings);
  const { residences, occupancy } = context;
  const walkSpeed = SPECIES_CONFIG[EntityType.Human].speed;
  const homes = residences.filter((home) => !isLeaderHouseResidence(home)
    && (occupancy.get(home.id) ?? 0) < getResidenceCapacity(home)
    && straightLineCommuteLowerBoundHours(home, workplace, walkSpeed) <= MAX_ASSIGNABLE_COMMUTE_HOURS
  ).sort((a, b) => {
    const da = Math.hypot(a.x - workplace.x, a.y - workplace.y);
    const db = Math.hypot(b.x - workplace.x, b.y - workplace.y);
    return da - db || a.id - b.id;
  });
  if (!homes.length) return false;
  const eligibleIds = new Set(eligibleAdults.map((worker) => worker.id));
  const units = allUnits.filter((unit) =>
    unit.some((member) => eligibleIds.has(member.id))
    && unit.every((member) => member.workerBuildingId == null && member.apprenticeOfId == null && !isImprisoned(member))
    && unit.every((member) => member.residenceBuildingId === unit[0].residenceBuildingId)
  );
  if (units.length === 0) return false;
  const commuteProbe = eligibleAdults[0];
  for (const home of homes) {
    // Don't spend a routed-commute search on a full home or an already housed unit.
    const fitting = units.filter((unit) => unit[0].residenceBuildingId !== home.id
      && familyFitsInResidence(unit, home, alive, context.occupancy));
    if (fitting.length === 0) continue;
    // All candidates for this home share the exact same home-to-post route.
    // A geometrically nearby but disconnected home is never proof of a commute.
    if (!isWithinAssignableCommute(
      { ...commuteProbe, residenceBuildingId: home.id },
      workplace, buildings, walkSpeed, buildingById,
    )) continue;
    for (const unit of fitting) {
      if (!pupilsKeepSchoolReach(unit, home, buildings, walkSpeed, schoolQuotes, buildingById)) continue;
      if (relocateHousehold(unit, home.id, 'commute', 'commute', context)) return true;
    }
  }
  return false;
}

/** §12 commute move: the vacant home that most shortens the household's daily travel, and never back. */
export function pickCommuteRelocation(
  unit: Entity[],
  alive: Entity[],
  residences: Building[],
  buildings: readonly Building[],
  occupancy: ResidenceOccupancy | undefined,
  cache: Map<string, number>,
  walkSpeed: number,
  index?: CommuteRelocationIndex,
): number | undefined {
  if (unit.some((member) => member.apprenticeOfId != null)) return undefined;
  const homeId = unitResidenceId(unit);
  if (homeId == null) return undefined;
  const candidates = index?.vacant ?? residences;
  if (candidates.length === 0) return undefined;
  const buildingsById = index?.buildingsById;
  const commuteBuildings = index?.roads ?? buildings;
  const home = index ? index.residencesById.get(homeId) : residences.find((r) => r.id === homeId);
  if (!home || isLeaderHouseResidence(home)) return undefined;

  const current = householdCommuteHours(unit, home, commuteBuildings, walkSpeed, cache, buildingsById);
  // NaN means an unpriced route, but Infinity is a proven disconnection we must repair.
  if (Number.isNaN(current) || current <= 0) return undefined;

  // A household total can improve while one member's own day worsens; no candidate may do that.
  const before = unit.map((member) => memberCommuteHours(member, home, commuteBuildings, walkSpeed, cache, buildingsById));
  if (before.some((hours) => Number.isNaN(hours))) return undefined;
  let best: Building | undefined;
  let bestHours = current;
  for (const residence of candidates) {
    if (residence.id === homeId || !isAssignableHome(residence) || isLeaderHouseResidence(residence)) continue;
    if (countResidentsInBuilding(alive, residence.id, occupancy) !== 0) continue;
    if (!familyFitsInResidence(unit, residence, alive, occupancy)) continue;
    if (householdCommuteLowerBound(unit, residence, walkSpeed, buildingsById) >= bestHours) continue;
    if (!pupilsKeepSchoolReach(unit, residence, commuteBuildings, walkSpeed, cache, buildingsById)) continue;
    const hours = householdCommuteHours(unit, residence, commuteBuildings, walkSpeed, cache, buildingsById);
    if (!Number.isFinite(hours) || hours > bestHours
      || (hours === bestHours && (best === undefined || residence.id >= best.id))) continue;
    const after = unit.map((member) => memberCommuteHours(member, residence, commuteBuildings, walkSpeed, cache, buildingsById));
    if (after.some((memberHours, index) => !Number.isFinite(memberHours)
      || memberHours - before[index] > RELOCATION_MAX_MEMBER_REGRESSION_HOURS)) continue;
    bestHours = hours;
    best = residence;
  }
  if (!best) return undefined;
  if (current - bestHours < RELOCATION_MIN_SAVED_HOURS) return undefined;
  if (bestHours > current * (1 - RELOCATION_MIN_IMPROVEMENT_RATIO)) return undefined;
  return best.id;
}

/** A mutual home swap: both households must already be the sole occupants of their homes. */
function commuteSwapIsWorthwhile(
  a: Entity[],
  b: Entity[],
  homeA: Building,
  homeB: Building,
  alive: Entity[],
  occupancy: ResidenceOccupancy,
  cache: Map<string, number>,
  walkSpeed: number,
  index: CommuteRelocationIndex,
): boolean {
  if (getResidenceCapacity(homeA) < b.length || getResidenceCapacity(homeB) < a.length) return false;
  if (countResidentsInBuilding(alive, homeA.id, occupancy) !== a.length) return false;
  if (countResidentsInBuilding(alive, homeB.id, occupancy) !== b.length) return false;

  const commuteBuildings = index.roads;
  const beforeA = householdCommuteHours(a, homeA, commuteBuildings, walkSpeed, cache, index.buildingsById);
  const beforeB = householdCommuteHours(b, homeB, commuteBuildings, walkSpeed, cache, index.buildingsById);
  if (Number.isNaN(beforeA) || Number.isNaN(beforeB) || beforeA <= 0 || beforeB <= 0) return false;
  if (householdCommuteLowerBound(a, homeB, walkSpeed, index.buildingsById) >= beforeA) return false;
  if (householdCommuteLowerBound(b, homeA, walkSpeed, index.buildingsById) >= beforeB) return false;
  if (!pupilsKeepSchoolReach(a, homeB, commuteBuildings, walkSpeed, cache, index.buildingsById)) return false;
  if (!pupilsKeepSchoolReach(b, homeA, commuteBuildings, walkSpeed, cache, index.buildingsById)) return false;

  const afterA = householdCommuteHours(a, homeB, commuteBuildings, walkSpeed, cache, index.buildingsById);
  const afterB = householdCommuteHours(b, homeA, commuteBuildings, walkSpeed, cache, index.buildingsById);
  if (!Number.isFinite(afterA) || !Number.isFinite(afterB)
    || afterA >= beforeA || afterB >= beforeB) return false;
  const totalBefore = beforeA + beforeB;
  const totalSaved = totalBefore - afterA - afterB;
  if (totalSaved < RELOCATION_MIN_SAVED_HOURS) return false;
  if (totalBefore - totalSaved > totalBefore * (1 - RELOCATION_MIN_IMPROVEMENT_RATIO)) return false;

  const beforeMembers = [
    ...a.map((member) => memberCommuteHours(member, homeA, commuteBuildings, walkSpeed, cache, index.buildingsById)),
    ...b.map((member) => memberCommuteHours(member, homeB, commuteBuildings, walkSpeed, cache, index.buildingsById)),
  ];
  const afterMembers = [
    ...a.map((member) => memberCommuteHours(member, homeB, commuteBuildings, walkSpeed, cache, index.buildingsById)),
    ...b.map((member) => memberCommuteHours(member, homeA, commuteBuildings, walkSpeed, cache, index.buildingsById)),
  ];
  return beforeMembers.every((hours) => !Number.isNaN(hours))
    && afterMembers.every((hours, i) => Number.isFinite(hours)
      && hours - beforeMembers[i] <= RELOCATION_MAX_MEMBER_REGRESSION_HOURS);
}

/** Give a smaller private home to a family when its larger home can take the entire group of singles. */
function exchangeHomesBySize(units: Entity[][], buildings: Building[], context: HousingMoveContext): void {
  const { alive, occupancy, residences, ledger } = context;
  const singles = new Map<number, Entity[]>();
  const families: Entity[][] = [];
  for (const unit of units) {
    const id = unit[0]?.residenceBuildingId;
    if (id == null || unit.some((member) => member.residenceBuildingId !== id || ledger.settled.has(member.id))) continue;
    if (isLoneSettler(unit, alive)) {
      const group = singles.get(id) ?? [];
      group.push(unit[0]);
      singles.set(id, group);
    } else if (unit.length > 1 && occupancy.get(id) === unit.length) {
      families.push(unit);
    }
  }
  // An absent or protected resident still owns a bed, so only consider fully accounted-for homes.
  const shared = residences.filter((home) => singles.get(home.id)?.length === getResidenceCapacity(home)
    && occupancy.get(home.id) === getResidenceCapacity(home));
  if (!shared.length || !families.length) {
    packHomesBySize(units, buildings, context);
    return;
  }
  const index = buildCommuteRelocationIndex(residences, buildings, occupancy);
  const cache = new Map<string, number>();
  const speed = SPECIES_CONFIG[EntityType.Human].speed;
  beginCommuteRoutePass();
  families.sort((a, b) => a.length - b.length || lowestMemberId(a) - lowestMemberId(b));
  for (const family of families) {
    const id = family[0].residenceBuildingId;
    const large = id == null ? undefined : index.residencesById.get(id);
    if (!large) continue;
    const candidates = shared.filter((home) => (singles.get(home.id)?.length ?? 0) > family.length
      && getResidenceCapacity(home) < getResidenceCapacity(large));
    candidates.sort((a, b) => Math.hypot(a.x - large.x, a.y - large.y) - Math.hypot(b.x - large.x, b.y - large.y)
      || a.id - b.id);
    for (const small of candidates) {
      const group = singles.get(small.id);
      if (!group) continue;
      if (!optionalMoveKeepsCommute(family, large, small, index, speed, cache)
        || !optionalMoveKeepsCommute(group, small, large, index, speed, cache)) continue;
      const projected = { ...context, occupancy: new Map(occupancy).set(small.id, 0).set(large.id, 0) };
      if (destinationRefusedByWriter(family, small.id, projected, 'assignment')
        || destinationRefusedByWriter(group, large.id, projected, 'assignment')) continue;
      const moves: HouseholdMove[] = [{ unit: family, toId: small.id, reason: 'home-size-exchange' }];
      for (const single of group) moves.push({ unit: [single], toId: large.id, reason: 'home-size-exchange' });
      if (!commitHouseholdMoves(moves, 'homeless', context)) continue;
      ledger.report.stats.considered += moves.length;
      ledger.report.stats.moved += moves.length;
      singles.delete(small.id);
      break;
    }
  }
  packHomesBySize(units, buildings, context);
}

/** Voluntary packing or kin sharing must not undo existing work and school travel. */
function optionalMoveKeepsCommute(
  unit: Entity[], home: Building, target: Building, index: CommuteRelocationIndex,
  speed: number, cache: Map<string, number>,
): boolean {
  for (const member of unit) {
    // A bonded apprentice has an effective training site but no normal work assignment.
    if (member.apprenticeOfId != null) return false;
    if (member.workerBuildingId == null && member.schoolBuildingId == null) continue;
    const before = memberCommuteHours(member, home, index.roads, speed, cache, index.buildingsById);
    const after = memberCommuteHours(member, target, index.roads, speed, cache, index.buildingsById);
    if (Number.isNaN(before) || !Number.isFinite(after)
      || after > before) return false;
  }
  return pupilsKeepSchoolReach(unit, target, index.roads, speed, cache, index.buildingsById);
}

/** A bounded daily packing pass moves intact units only to a strictly better size allocation. */
function packHomesBySize(units: Entity[][], buildings: Building[], context: HousingMoveContext): void {
  const { alive, occupancy, residences, traits, ledger } = context;
  const homes = residences.filter((home) => !isLeaderHouseResidence(home) && isAssignableHome(home));
  const index = buildCommuteRelocationIndex(homes, buildings, occupancy);
  const cache = new Map<string, number>();
  const speed = SPECIES_CONFIG[EntityType.Human].speed;
  beginCommuteRoutePass();
  // Free large beds for singles first by moving smaller families; then fill singles homes.
  const ordered = units.map((unit) => ({ unit, single: isLoneSettler(unit, alive) }))
    .sort((a, b) => Number(a.single) - Number(b.single) || a.unit.length - b.unit.length
      || lowestMemberId(a.unit) - lowestMemberId(b.unit));
  let moved = 0;
  for (const { unit, single } of ordered) {
    if (moved >= MAX_RELOCATIONS_PER_DAY * 2) break;
    const id = unitResidenceId(unit);
    const home = id == null ? undefined : index.residencesById.get(id);
    if (!home || unit.some((member) => member.residenceBuildingId !== id || ledger.settled.has(member.id))) continue;
    const cap = getResidenceCapacity(home);
    const count = occupancy.get(home.id) ?? 0;
    const currentSinglesOnly = residenceHostsOnlySingles(home.id, alive, traits);
    // Alone children and other incomplete households must be left to the mandatory custody repair.
    if ((!single && unit.length === 1) || unit.some((member) => member.apprenticeOfId != null)) continue;
    const currentCommute = householdCommuteHours(unit, home, index.roads, speed, cache, index.buildingsById);
    if (Number.isNaN(currentCommute)) continue;
    const candidates = homes.filter((target) => {
      if (target.id === home.id) return true;
      if (!familyFitsInResidence(unit, target, alive, occupancy)) return false;
      if (householdCommuteLowerBound(unit, target, speed, index.buildingsById) > currentCommute) return false;
      const targetCapacity = getResidenceCapacity(target);
      const targetCount = occupancy.get(target.id) ?? 0;
      if (!single) return targetCapacity < cap;
      if (targetCount > 0 && !residenceHostsOnlySingles(target.id, alive, traits)) return false;
      return !currentSinglesOnly || targetCapacity > cap
        || (targetCapacity === cap && targetCount >= count);
    });
    if (candidates.length <= 1) continue;
    const picked = pickResidenceForFamily(unit, alive, candidates, occupancy, traits, undefined,
      (target) => target.id === home.id || (optionalMoveKeepsCommute(unit, home, target, index, speed, cache)
        && !destinationRefusedByWriter(unit, target.id, context, 'assignment')));
    if (picked == null || picked === home.id) continue;
    if (!relocateHousehold(unit, picked, 'homeless', 'assignment', context, { auditReason: 'home-size-exchange' })) continue;
    moved++;
    ledger.report.stats.considered++;
    ledger.report.stats.moved++;
  }
}

/** The full-village half of the commute phase: exchange two occupied homes when both improve. */
function relocateCommuteSwaps(
  units: Entity[][],
  alive: Entity[],
  occupancy: ResidenceOccupancy,
  cache: Map<string, number>,
  walkSpeed: number,
  index: CommuteRelocationIndex,
  context: HousingMoveContext,
  alreadyMoved: number,
): number {
  const candidates: Array<{ unit: Entity[]; home: Building }> = [];
  for (const unit of units) {
    if (isHousingUnitProtected(context.ledger, unit, 'commute')
      || unit.some((member) => member.apprenticeOfId != null)) continue;
    const homeId = unitResidenceId(unit);
    const home = homeId == null ? undefined : index.residencesById.get(homeId);
    if (!home || !isAssignableHome(home) || isLeaderHouseResidence(home)) continue;
    if (countResidentsInBuilding(alive, home.id, occupancy) !== unit.length) continue;
    candidates.push({ unit, home });
  }

  const used = new Set<number>();
  let moved = 0;
  for (let i = 0; i < candidates.length; i++) {
    if (alreadyMoved + moved + 2 > MAX_RELOCATIONS_PER_DAY) break;
    const a = candidates[i];
    if (used.has(a.unit[0].id)) continue;
    for (let j = i + 1; j < candidates.length; j++) {
      const b = candidates[j];
      if (used.has(b.unit[0].id)) continue;
      if (!commuteSwapIsWorthwhile(a.unit, b.unit, a.home, b.home, alive, occupancy, cache, walkSpeed, index)) continue;
      if (!commitHouseholdMoves([
        { unit: a.unit, toId: b.home.id, reason: 'commute' },
        { unit: b.unit, toId: a.home.id, reason: 'commute' },
      ], 'commute', context)) continue;
      context.ledger.report.stats.considered += 2;
      context.ledger.report.stats.moved += 2;
      used.add(a.unit[0].id);
      used.add(b.unit[0].id);
      moved += 2;
      break;
    }
  }
  return moved;
}

/**
 * Per-residence facts the pickers ask about, built in one walk and kept current by `residenceTraitMove`
 * beside every occupancy move, which makes a pick O(residences) rather than O(residences × humans).
 */
interface ResidenceTraits {
  adults: number;
  minors: number;
  /** Occupants whose partner is a housemate; above zero is the "hosts a couple" predicate. */
  pairs: number;
  occupants: Map<number, Entity>;
  /** Multiplicity of the canonical kin keys across all occupants. */
  kinCounts?: Map<number, number>;
}
export type ResidenceTraitsById = Map<number, ResidenceTraits> & { kinIndexed?: boolean };

function adjustResidenceKinCounts(entry: ResidenceTraits, human: Entity, delta: 1 | -1): void {
  const counts = entry.kinCounts;
  if (!counts) return;
  for (const id of unitKinIndex([human]).kin) {
    const count = (counts.get(id) ?? 0) + delta;
    if (count > 0) counts.set(id, count);
    else counts.delete(id);
  }
}

function addResidenceOccupant(traits: ResidenceTraitsById, residenceId: number, human: Entity): void {
  let entry = traits.get(residenceId);
  if (!entry) {
    entry = { adults: 0, minors: 0, pairs: 0, occupants: new Map(), kinCounts: traits.kinIndexed ? new Map() : undefined };
    traits.set(residenceId, entry);
  }
  entry.occupants.set(human.id, human);
  adjustResidenceKinCounts(entry, human, 1);
  if (human.age >= HUMAN_ADULT_MIN_AGE) entry.adults += 1;
  if (human.age < HUMAN_ADULT_MIN_AGE && human.partnerId == null) entry.minors += 1;
  if (human.partnerId != null && entry.occupants.has(human.partnerId)) entry.pairs += 1;
}

function removeResidenceOccupant(traits: ResidenceTraitsById, residenceId: number, human: Entity): void {
  const entry = traits.get(residenceId);
  if (!entry) return;
  entry.occupants.delete(human.id);
  adjustResidenceKinCounts(entry, human, -1);
  if (human.age >= HUMAN_ADULT_MIN_AGE) entry.adults -= 1;
  if (human.age < HUMAN_ADULT_MIN_AGE && human.partnerId == null) entry.minors -= 1;
  if (human.partnerId != null && entry.occupants.has(human.partnerId)) entry.pairs -= 1;
  if (entry.occupants.size === 0) traits.delete(residenceId);
}

/** One walk over the colony; a house with no occupant gets no entry. */
export function buildResidenceTraits(humans: readonly Entity[], indexKin = false): ResidenceTraitsById {
  const traits: ResidenceTraitsById = new Map();
  traits.kinIndexed = indexKin;
  for (const human of humans) {
    if (!human.alive || !isResidenceOccupantEntity(human)) continue;
    const residenceId = human.residenceBuildingId;
    if (residenceId == null) continue;
    addResidenceOccupant(traits, residenceId, human);
  }
  return traits;
}

/**
 * Applies one move to a threaded trait map, exactly as a fresh `buildResidenceTraits` would read it.
 * Every residence write in an assignment pass must call this beside `occupancyMove`.
 */
function residenceTraitMove(
  traits: ResidenceTraitsById,
  human: Entity,
  fromId: number | undefined,
  toId: number | undefined,
): void {
  if (fromId === toId) return;
  if (fromId != null) removeResidenceOccupant(traits, fromId, human);
  if (toId != null) addResidenceOccupant(traits, toId, human);
}

function traitsFor(humans: Entity[], traits?: ResidenceTraitsById): ResidenceTraitsById {
  return traits ?? buildResidenceTraits(humans);
}

function residenceHostsCouple(
  residenceId: number,
  humans: Entity[],
  traits?: ResidenceTraitsById,
): boolean {
  return (traitsFor(humans, traits).get(residenceId)?.pairs ?? 0) > 0;
}

function residenceHostsOnlySingles(
  residenceId: number,
  humans: Entity[],
  traits?: ResidenceTraitsById,
): boolean {
  const entry = traitsFor(humans, traits).get(residenceId);
  if (!entry || entry.minors > 0 || entry.pairs > 0) return false;
  return entry.adults > 0;
}

/** One pass over a residence's non-member occupants answers both kin questions. */
function residenceKinFacts(
  unit: Entity[],
  residenceId: number,
  humans: Entity[],
  traits: ResidenceTraitsById | undefined,
): { hostsKin: boolean; hostsUnrelatedCouple: boolean } {
  const entry = traitsFor(humans, traits).get(residenceId);
  if (!entry) return { hostsKin: false, hostsUnrelatedCouple: false };
  const kin = unitKinIndex(unit);
  const counts = entry.kinCounts;
  let sharesKinKey = !counts;
  if (counts) {
    for (const key of kin.kin) {
      if (!counts.has(key)) continue;
      sharesKinKey = true;
      break;
    }
  }
  if (!sharesKinKey) {
    // Without a shared kin key every pair of housemates is unrelated to the moving unit.
    for (const occupant of entry.occupants.values()) {
      if (occupant.partnerId != null && entry.occupants.has(occupant.partnerId)) {
        return { hostsKin: false, hostsUnrelatedCouple: true };
      }
    }
    return { hostsKin: false, hostsUnrelatedCouple: false };
  }
  let hostsKin = false;
  let hostsUnrelatedCouple = false;
  for (const occupant of entry.occupants.values()) {
    if (kin.ids.has(occupant.id)) continue;
    const occupantIsKin = unitIsKinOf(kin, occupant);
    if (occupantIsKin) hostsKin = true;
    if (!hostsUnrelatedCouple) {
      const partner = occupant.partnerId == null ? undefined : entry.occupants.get(occupant.partnerId);
      if (partner && !kin.ids.has(partner.id) && !occupantIsKin && !unitIsKinOf(kin, partner)) {
        hostsUnrelatedCouple = true;
      }
    }
    if (hostsKin && hostsUnrelatedCouple) break;
  }
  return { hostsKin, hostsUnrelatedCouple };
}

/** A couple in the residence that no member of the unit is related to. */
function residenceHostsUnrelatedCouple(
  unit: Entity[],
  residenceId: number,
  humans: Entity[],
  traits?: ResidenceTraitsById,
): boolean {
  return residenceKinFacts(unit, residenceId, humans, traits).hostsUnrelatedCouple;
}

/** A household's own home first, then its own family, then whoever else will take it in. */
function residencePreferenceTier(
  residenceId: number,
  outsiders: number,
  hasMinor: boolean,
  humans: Entity[],
  traits: ResidenceTraitsById | undefined,
  hostsKin: boolean,
): number {
  if (outsiders === 0) return 0;
  if (!hostsKin) return 2;
  if (hasMinor && residenceHostsOnlySingles(residenceId, humans, traits)) return 2;
  return 1;
}

export function pickResidenceForFamily(
  family: Entity[],
  humans: Entity[],
  residences: Building[],
  occupancy?: ResidenceOccupancy,
  traitsIn?: ResidenceTraitsById,
  excluded?: ReadonlySet<number>,
  accepts?: (home: Building) => boolean,
): number | undefined {
  if (residences.length === 0 || family.length === 0) return undefined;

  const loneSingle = isLoneSettler(family, humans);
  const hasMinor = hasDependentMinor(family);
  
  // A threaded map is the pass's own; without one, one walk over the colony answers every
  // per-residence question below by lookup.
  const traits = traitsFor(humans, traitsIn);
  const counts = occupancy ?? buildResidenceOccupancy(humans);
  const ranked: { residence: Building; tier: number; score: number }[] = [];

  let best: Building | undefined;
  let bestScore = Infinity;
  let bestTier = Infinity;

  for (const residence of residences) {
    if (!isAssignableHome(residence) || isLeaderHouseResidence(residence)) continue;
    if (excluded?.has(residence.id)) continue;
    const count = counts.get(residence.id) ?? 0;
    const alreadyHere = familyAlreadyInResidence(family, residence.id);
    const outsiders = count - alreadyHere;
    const cap = getResidenceCapacity(residence);
    if (outsiders + family.length > cap) continue;
    let score: number;
    let tier = 0;
    if (loneSingle) {
      // A shared singles home and an empty home have equal priority: use the largest
      // suitable one and fill it before opening another of the same size.
      const singlesFriendly = outsiders === 0 || residenceHostsOnlySingles(residence.id, humans, traits);
      tier = singlesFriendly ? 0 : 1;
      score = singlesFriendly ? -cap * 100 - outsiders : outsiders * HOUSING_SCORES.OUTSIDER_MULTIPLIER_NORMAL + count;
      if (!singlesFriendly && residenceHostsCouple(residence.id, humans, traits)) {
        score += HOUSING_SCORES.COUPLE_HOST_PENALTY;
      }
    } else {
      // Keep privacy/kin priority, then choose the smallest capacity that fits the
      // whole unit. At equal capacity, fewer unrelated occupants are preferable.
      score = cap * 100 + outsiders * HOUSING_SCORES.OUTSIDER_MULTIPLIER_SHORTAGE;
      if (outsiders > 0) {
        if (!accepts && bestTier === 0) continue;
        const kinFacts = residenceKinFacts(family, residence.id, humans, traits);
        if (kinFacts.hostsUnrelatedCouple) score += HOUSING_SCORES.OTHER_COUPLE_PENALTY;
        tier = residencePreferenceTier(residence.id, outsiders, hasMinor, humans, traits, kinFacts.hostsKin);
      }
      if (hasMinor && residenceHostsOnlySingles(residence.id, humans, traits)) {
        score += HOUSING_SCORES.MINOR_IN_SINGLES_PENALTY;
      }
    }

    if (accepts) {
      ranked.push({ residence, tier, score });
      continue;
    }
    if (tier < bestTier || (tier === bestTier
      && (score < bestScore || (score === bestScore && residence.id < (best?.id ?? Infinity))))) {
      bestTier = tier;
      bestScore = score;
      best = residence;
    }
  }

  if (accepts) {
    ranked.sort((a, b) => a.tier - b.tier || a.score - b.score || a.residence.id - b.residence.id);
    return ranked.find(({ residence }) => accepts(residence))?.residence.id;
  }
  return best?.id;
}

function isFamilyHousingValid(
  family: Entity[],
  residences: Building[],
  humans: Entity[],
  occupancy?: ResidenceOccupancy,
): boolean {
  const assigned = family.filter((m) => m.residenceBuildingId !== undefined);
  if (assigned.length === 0 || assigned.length !== family.length) return false;

  const houseId = assigned[0].residenceBuildingId!;
  if (!assigned.every((m) => m.residenceBuildingId === houseId)) return false;

  const residence = residences.find((b) => b.id === houseId);
  if (!residence) return false;

  return familyFitsInResidence(family, residence, humans, occupancy);
}

export function pickResidenceForHuman(
  human: Entity,
  humans: Entity[],
  residences: Building[],
  occupancy?: ResidenceOccupancy,
  traits?: ResidenceTraitsById,
): number | undefined {
  if (residences.length === 0) return undefined;

  // Housing policy, not age: a partnered minor rooms alone but is still a minor everywhere else.
  const dependentMinor = human.age < HUMAN_ADULT_MIN_AGE && human.partnerId == null;
  const household = dependentMinor ? [human] : collectOwnHousehold(human, humans);
  const familyHouse = pickResidenceForFamily(household, humans, residences, occupancy, traits);
  if (familyHouse !== undefined) return familyHouse;

  if (human.partnerId) {
    const partner = findLivingHuman(humans, human.partnerId);
    if (partner && hasResidenceAssignment(partner)) {
      const partnerResidence = residences.find((b) => b.id === partner.residenceBuildingId);
      if (partnerResidence && residenceRoomFor(human, partnerResidence, humans, occupancy)) {
        return partner.residenceBuildingId;
      }
    }
  }

  if (dependentMinor) {
    const custodianHome = pickResidenceFromChildCustodian(human, humans, residences, occupancy);
    if (custodianHome !== undefined) return custodianHome;
  }

  const crowdOpts: PickResidenceOptions = dependentMinor ? { forbidSinglesOnly: true } : {};
  return pickLeastCrowdedResidence(humans, residences, 1, crowdOpts, occupancy, [], traits);
}
