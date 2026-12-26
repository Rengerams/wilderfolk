import { MISSED_DUTY_LABELS, type DutyObservationDay, type MissedDutyReason } from './workAttendanceHistory';
import type { HiringCandidateEvidence } from './workforceDecisionHistory';
import { getHumanStaminaRatio } from './simulation/humanPhysiology';
/**
 * Dashboard data snapshot — a pure read-only projection of authoritative state for the
 * full-screen dashboard, including the council and staffing explanations.
 */
import type { Building, Entity, Season, WorldState } from './gameTypes';
import type { ExplanationLine } from './explanationLines';
import { BUILDING_JOB_TYPES, BuildingType, EntityType, JOB_LABELS } from './gameTypes';
import { isPlayerHuman } from './playerHuman';
import { countActiveMoonHowlerCurses, isActiveMoonHowler } from './moonHowler';
import { getHourOfDay, TICKS_PER_DAY, TICKS_PER_HOUR } from './dayCycleClock';
import { getHumanActivityProjection } from './humanStatus';
import { resolveShift } from './workDuty';
import { explainHumanMovement } from './movementExplanation';
import { getRepairBuildingEligibilityFor, getRepairStructureEligibility } from './buildingMaintenanceActions';
import { getWorkdayAttendance } from './workAttendance';
import { dailyFoodNeedForSettlers, foodSharePct, summarizeFoodLedger } from './economyLedger';
import { isFoodCritical } from './resourceUtils';
import { getEcosystemHealth } from './dailyEcology';
import { computeVillageStats } from './uiSimSummary';
import {
  buildResidenceOccupancy,
  countHomelessSettlers,
  countResidentsInBuilding,
  getResidenceCapacity,
  isHomelessSettler,
  isResidenceBuildingType,
  isResidenceOccupantEntity,
} from './housingModel';
import { isIdleWorkforceCandidate, staffingCapFor } from './workforce';
import { evaluateWorkerFit } from './careers/workerFit';
import { prisonGuardIds } from './prisonGuardDuty';
import { MAX_ASSIGNABLE_COMMUTE_HOURS, straightLineCommuteLowerBoundHours, quoteBuildingCommute, commuteQuarterHourBand, type CommuteVerdict } from './commuteReach';
import { SPECIES_CONFIG } from './speciesConfig';
import { buildingAccessPoints } from './buildingAccess';
import { getReadOnlyPathGrid } from './pathfinding';
import { buildConstructionCrewIndex, buildWorkplaceIndexes, resolveHumanWorkplace } from './workforceSummary';
import { BUILDING_TYPE_CODES } from './buildings';
import { getBuildingConfig } from './buildingConfig';
import { formatCitizenName, matchesCitizenSearch } from './citizenId';
import type { SettlerWorkReason } from './workAbsence';
import { getSettlerWorkReason } from './workAbsence';
import { buildSchoolRosters, getAssignedSchool, getSchoolRoster, isSchoolTime, schoolCapacity, describeSchoolRoster } from './education';
import { SCHOOL_MIN_AGE } from './gameConstants';
import { HUMAN_ADULT_MIN_AGE } from './daycycleconstants';
import type { WorkerAssignmentRefusal } from './buildingStaffingActions';
import {
  canAssignWorkerToBuilding,
  getWorkerAssignmentRefusal,
} from './buildingStaffingActions';

interface DashboardResource {
  key: 'food' | 'wood' | 'stone' | 'gold' | 'iron';
  label: string;
  amount: number;
  cap: number;
}


interface DashboardSettler {
  id: number;
  name: string;
  role: string;
  juvenile: boolean;
  /** Historical observations are separate from current work status. */
  recordedMiss: boolean;
  /** Colony work-hours logged so far today (0..24). */
  hoursToday: number;
  staminaPct: number;
  /** Adult without an assigned workplace. */
  noWork: boolean;
  /** No residence assigned (homeless). */
  noHome: boolean;
  status: SettlerWorkReason['code'] | 'at school' | 'going to school' | 'school off-hours' | 'no school place' | 'too young for school';
  /** Why this settler is, or is not, at their post — the work-absence owner's verdict. */
  workReason: SettlerWorkReason;
}

/** One village building as the dashboard's table lists it — both identities, level and occupancy. */
interface DashboardBuilding {
  id: number;
  /** The append-only type number (`buildings.BUILDING_TYPE_CODES`). */
  typeCode: number;
  label: string;
  level: number;
  completed: boolean;
  /** Construction progress 0–100, as the building's own field holds it. */
  progressPct: number;
  healthPct: number | null;
  repairNeeded: boolean;
  hasWorkplace: boolean;
  /** Workers against their slots, or residents against beds; null when a building takes neither. */
  slots: { used: number; cap: number } | null;
}

interface HistoryPoint {
  day: number;
  humans: number;
  deer: number;
  rabbits: number;
  wolves: number;
  foxes: number;
  grass: number;
  food?: number;
}

interface FoodSourceToday {
  label: string;
  amount: number;
  /**
   * This source's share of its side of the day's balance (0–100), computed here because
   * panels render numbers, they do not derive them.
   */
  sharePct: number;
}

interface VillageConcern {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  detail: string;
  /** Suggested next step (presentation-only; action links follow in a later slice). */
  hint: string;
}

interface CouncilLine {
  label: string;
  value: string;
  tone: 'good' | 'warn' | 'bad' | 'neutral';
}

export interface DashboardData {
  year: number;
  dayInYear: number;
  season: Season;
  resources: DashboardResource[];
  foodBySourceToday: FoodSourceToday[];
  foodProducedToday: number;
  foodBySourceConsumedToday: FoodSourceToday[];
  foodConsumedToday: number;
  /** Produced − consumed today (negative means the colony ate into stores). */
  netFoodToday: number;
  /** Total food the living settlers need per day at the standard ration. */
  foodNeedPerDay: number;
  /** Days the current store covers at {@link foodNeedPerDay}; null without settlers. */
  foodStoreDays: number | null;
  /** Finished calendar days of food produced and consumed, with production by source (rolling). */
  foodDays: Array<{
    day: number;
    total: number;
    consumed: number;
    net: number;
    bySource: Record<string, number>;
  }>;
  /** Read-only concern list for the operations overview. */
  concerns: VillageConcern[];
  /** Read-only "daily council" summary lines for the last finished/current day. */
  council: CouncilLine[];
  population: { humans: number; ecoHealth: number; pollution: number; biodiversity: number };
  valleyStage: WorldState['valleyStage'];
  settlers: DashboardSettler[];
  /** Every village building, ordered by type number and then by unique building id. */
  buildings: DashboardBuilding[];
  history: HistoryPoint[];
}

const RESOURCE_KEYS: Array<DashboardResource['key']> = ['food', 'wood', 'stone', 'gold', 'iron'];

/** Sum a string-keyed counter record. */
function sumRecord(record: Record<string, number>): number {
  let total = 0;
  for (const key in record) total += record[key] || 0;
  return total;
}

/** Stamina percentage of a settler, 0..100. */
function staminaPct(e: Entity): number {
  return Math.round(getHumanStaminaRatio(e) * 100);
}

/** Format current-day credits from the same attendance owner production uses. */
function hoursToday(e: Entity, buildingById: ReadonlyMap<number, Building>): number {
  return Math.round((getWorkdayAttendance(e, buildingById).ticks / TICKS_PER_HOUR) * 10) / 10;
}

/**
 * The bulk reason the settlers who hold a post are not at it, or `null` when every one of them is
 * working. Built from the same reasons the per-settler rows carry, so the summary cannot disagree.
 */
function summarizePostAbsences(reasons: readonly SettlerWorkReason[]): string | null {
  const counts = new Map<string, { label: string; count: number }>();
  let away = 0;
  for (const reason of reasons) {
    if (reason.code === 'working') continue;
    away++;
    const row = counts.get(reason.code) ?? { label: reason.label, count: 0 };
    row.count++;
    counts.set(reason.code, row);
  }
  if (away === 0) return null;
  const top = [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 2);
  return `${away} more hold a post but are away — ${top.map((r) => `${r.label} (${r.count})`).join(', ')}.`;
}

/** Read-only concern derivation from authoritative state (no simulation writes). */
function deriveConcerns(state: WorldState, postAbsences: string | null = null): VillageConcern[] {
  const concerns: VillageConcern[] = [];
  const food = state.resources?.food ?? 0;
  // Settler counters come from the labour-statistics owner (`computeVillageStats`); the
  // housing gap from the residence owner (`countHomelessSettlers`). Only the Moon Howler tally is local.
  const village = computeVillageStats(state);
  const humans = village.total;
  const imprisoned = village.imprisoned;
  const idleAdults = village.idle;
  const homeless = countHomelessSettlers(state);
  const howlerCursed = countActiveMoonHowlerCurses(state.entities);
  const howlerTransformed = state.entities.filter(isActiveMoonHowler).length;

  if (food <= 0) {
    concerns.push({
      id: 'famine',
      severity: 'critical',
      title: 'No food',
      detail: 'The stores are empty.',
      hint: 'Staff farms and hunting spots or import food through trade routes before settlers starve.',
    });
  } else if (humans > 0 && isFoodCritical(state)) {
    concerns.push({
      id: 'low_food',
      severity: 'warning',
      title: 'Low food',
      detail: `${food} food for ${humans} settlers.`,
      hint: 'Grow production or ease consumption (work hours / tamed rations).',
    });
  }

  if (homeless > 0) {
    concerns.push({
      id: 'homeless',
      severity: homeless >= humans * 0.5 ? 'critical' : 'warning',
      title: `${homeless} settler${homeless === 1 ? '' : 's'} without a home`,
      detail: 'No completed residence assigned.',
      hint: 'Build and finish Houses (and a Manor for the leader later).',
    });
  }

  if (idleAdults > 0) {
    concerns.push({
      id: 'idle',
      severity: 'info',
      title: `${idleAdults} idle adult${idleAdults === 1 ? '' : 's'}`,
      detail: postAbsences
        ? `Not assigned to a workplace. ${postAbsences}`
        : 'Not assigned to a workplace.',
      hint: 'Staffing is automatic — build more workplaces or check the Village tab.',
    });
  }

  if (imprisoned > 0) {
    concerns.push({
      id: 'prison',
      severity: 'info',
      title: `${imprisoned} prisoner${imprisoned === 1 ? '' : 's'}`,
      detail: 'Held at the Prison.',
      hint: 'Nothing to do — sentences expire on their own.',
    });
  }

  if (howlerCursed > 0) {
    concerns.push({
      id: 'howler',
      severity: 'warning',
      title: howlerTransformed > 0 ? 'Moon Howler transformed — hunting tonight' : 'Moon Howler curse persists — dormant',
      detail: howlerTransformed > 0
        ? `${howlerTransformed} Moon Howler${howlerTransformed === 1 ? '' : 's'} currently transformed; ${howlerCursed} living curse${howlerCursed === 1 ? '' : 's'} remain.`
        : `${howlerCursed} living settler${howlerCursed === 1 ? '' : 's'} cursed; human until the next full-moon night.`,
      hint: 'Staff a Church for full-moon cures; Moon Howlers transform from 22:00 to 06:00.',
    });
  }

  const wolves = state.wildlifeCounts?.wolves ?? 0;
  if (wolves > 8) {
    concerns.push({
      id: 'wolves',
      severity: 'warning',
      title: 'Wolf pressure high',
      detail: `${wolves} wolves in the valley.`,
      hint: 'Barracks soldiers reduce pressure; walls protect the village.',
    });
  }

  const eco = getEcosystemHealth(state);
  if (eco < 40) {
    concerns.push({
      id: 'ecology',
      severity: 'critical',
      title: 'Ecosystem damaged',
      detail: `Health ${eco}/100.`,
      hint: 'Ease hunting/grazing pressure and open the Nature tab for the breakdown.',
    });
  } else if (eco < 70) {
    concerns.push({
      id: 'ecology_soft',
      severity: 'warning',
      title: 'Ecosystem strained',
      detail: `Health ${eco}/100.`,
      hint: 'Balance hunting and farming or the valley stage may drop.',
    });
  }

  if ((state.valleyStage ?? 'stable') !== 'stable') {
    concerns.push({
      id: 'valley',
      severity: 'warning',
      title: `Valley ${state.valleyStage}`,
      detail: 'The valley stage is below stable.',
      hint: 'Restore grass and wildlife balance from the Nature tab.',
    });
  }

  const raids = state.pendingRaidEvents?.length ?? 0;
  const diplomacy = state.pendingDiplomacyEvents?.length ?? 0;
  if (raids > 0) {
    concerns.push({
      id: 'raid',
      severity: 'critical',
      title: `${raids} raid${raids === 1 ? '' : 's'} incoming`,
      detail: 'Rivals are on the way.',
      hint: 'Open the alert and choose a response from the frontier panels.',
    });
  }
  if (diplomacy > 0) {
    concerns.push({
      id: 'diplomacy',
      severity: 'warning',
      title: 'Diplomacy event pending',
      detail: 'A rival envoy awaits a response.',
      hint: 'Answer from the village/frontier overview before it escalates.',
    });
  }

  return concerns;
}

/** Read-only "daily council" summary — a compact day report for the dashboard. */
function deriveCouncil(state: WorldState, concerns: readonly VillageConcern[]): CouncilLine[] {
  const lines: CouncilLine[] = [];

  const humans = state.humanPopulation ?? 0;
  const pop = state.populationHistory ?? [];
  const cur = pop[pop.length - 1];
  // A real day ago, not whichever 10-tick sample the buffer happens to hold last.
  const prev = cur
    ? [...pop].reverse().find((s) =>
        s !== cur
        && (s.day != null && cur.day != null
          ? s.day < cur.day
          : s.tick <= cur.tick - TICKS_PER_DAY))
    : undefined;
  const delta = prev && cur ? (cur.humans ?? 0) - (prev.humans ?? 0) : 0;
  lines.push({
    label: 'Settlers',
    value: delta === 0 ? `${humans}` : `${humans} (${delta > 0 ? `+${delta}` : delta} vs yesterday)`,
    tone: delta < 0 ? 'bad' : 'good',
  });

  // Today's balance is not a council line: the "Net food flow today" card renders the same
  // numbers from this ledger. Council keeps the last finished day and the stored level.
  const history = state.foodHistory ?? [];
  const lastDay = history[history.length - 1];
  if (lastDay) {
    const lastNet = sumRecord(lastDay.produced) - sumRecord(lastDay.consumed);
    lines.push({
      label: 'Food, last finished day',
      value: `net ${lastNet >= 0 ? `+${lastNet}` : lastNet}`,
      tone: lastNet < 0 ? 'warn' : 'good',
    });
  }

  if (prev && cur) {
    const foodDelta = (cur.food ?? 0) - (prev.food ?? 0);
    if (foodDelta !== 0 || prev.food !== undefined) {
      lines.push({
        label: 'Food stored',
        value: foodDelta === 0 ? 'unchanged' : `${foodDelta > 0 ? `+${foodDelta}` : foodDelta}`,
        tone: foodDelta < 0 ? 'warn' : 'good',
      });
    }
    const wildlifeBits = (['deer', 'rabbits', 'wolves', 'foxes'] as const)
      .map((key) => {
        const d = (cur[key] ?? 0) - (prev[key] ?? 0);
        return d !== 0 ? `${key} ${d > 0 ? `+${d}` : d}` : '';
      })
      .filter(Boolean);
    if (wildlifeBits.length > 0) {
      lines.push({ label: 'Wildlife', value: wildlifeBits.join(' · '), tone: 'neutral' });
    }
  }

  const day = Math.floor(state.tick / TICKS_PER_DAY);
  const prevStart = (day - 1) * TICKS_PER_DAY;
  const counts = { births: 0, conceptions: 0, deaths: 0, marriages: 0, scandals: 0, prisons: 0, combats: 0 };
  const latest: string[] = [];
  for (const e of state.eventLog) {
    if (e.tick < prevStart || e.tick >= day * TICKS_PER_DAY) continue;
    switch (e.type) {
      // A delivery only — expectations are counted separately so the council
      // report cannot claim more births than children were born.
      case 'birth': counts.births++; break;
      case 'conception': counts.conceptions++; break;
      case 'death': counts.deaths++; break;
      case 'marriage': counts.marriages++; break;
      case 'scandal': counts.scandals++; break;
      // Counted separately from `scandal`: an imprisonment is its consequence, not a second scandal.
      case 'prison': counts.prisons++; break;
      case 'combat': counts.combats++; break;
      default: break;
    }
    // `GameEventLog` carries `message` (`eventLog.ts` is the only writer), never `title`.
    if (e.message && latest.length < 3) latest.push(e.message);
  }
  const hasEvents =
    counts.births + counts.conceptions + counts.deaths + counts.marriages
    + counts.scandals + counts.prisons + counts.combats > 0;
  lines.push({
    label: 'Life events',
    value: hasEvents
      ? `Births ${counts.births} · Expecting ${counts.conceptions} · Deaths ${counts.deaths} · Marriages ${counts.marriages} · Scandals ${counts.scandals} · Jailed ${counts.prisons} · Combat ${counts.combats}`
      : 'quiet day',
    tone: counts.deaths > 0 || counts.scandals > 0 || counts.prisons > 0 ? 'warn' : 'neutral',
  });

  const critical = concerns.filter((c) => c.severity === 'critical').length;
  const warnings = concerns.filter((c) => c.severity === 'warning').length;
  lines.push({
    label: 'Open concerns',
    value: `${critical} critical · ${warnings} warnings · ${concerns.length - critical - warnings} info`,
    tone: critical > 0 ? 'bad' : warnings > 0 ? 'warn' : 'good',
  });

  if (latest.length > 0) {
    lines.push({ label: 'Notices', value: latest.join(' · '), tone: 'neutral' });
  }

  return lines;
}

/**
 * Village buildings with both identities — type number and unique building id — in type-then-id order.
 */
function deriveDashboardBuildings(state: WorldState): DashboardBuilding[] {
  const occupancy = buildResidenceOccupancy(state.entities);
  const rows: DashboardBuilding[] = [];
  for (const building of state.buildings) {
    const residence = building.completed && isResidenceBuildingType(building.type);
    // A finished workplace's slot count is the staffing owner's: a Prison's occupants are guards ∪ prisoners.
    const staffing = !residence && building.completed && BUILDING_JOB_TYPES[building.type] !== undefined
      ? staffingCapFor(building, state.entities)
      : null;
    rows.push({
      id: building.id,
      typeCode: BUILDING_TYPE_CODES[building.type],
      label: getBuildingConfig(building.type).label,
      level: building.level,
      completed: building.completed,
      progressPct: Math.round(building.constructionProgress),
      healthPct: building.completed && building.maxHealth > 0
        ? Math.round((100 * building.health) / building.maxHealth) : null,
      repairNeeded: getRepairStructureEligibility(building).ok,
      hasWorkplace: building.completed && BUILDING_JOB_TYPES[building.type] !== undefined,
      slots: residence
        ? { used: countResidentsInBuilding(state.entities, building.id, occupancy), cap: getResidenceCapacity(building) }
        : staffing
          ? { used: staffing.staffed, cap: staffing.cap }
          : null,
    });
  }
  rows.sort((a, b) => a.typeCode - b.typeCode || a.id - b.id);
  return rows;
}

/** Single-pass read-only snapshot for the dashboard. */
export function collectDashboard(state: WorldState): DashboardData {
  const resources: DashboardResource[] = RESOURCE_KEYS.map((key) => ({
    key,
    label: key === 'iron' ? 'Iron' : key[0].toUpperCase() + key.slice(1),
    amount: state.resources?.[key] ?? 0,
    cap: state.storageMax?.[key] ?? 0,
  }));

  // The day's balance comes from the ledger owner; the view must not do food arithmetic.
  const foodLedger = summarizeFoodLedger(state);
  const foodBySourceToday: FoodSourceToday[] = foodLedger.produced.map((row) => ({
    label: row.source,
    amount: row.amount,
    sharePct: foodSharePct(row.amount, foodLedger.producedTotal),
  }));
  const foodBySourceConsumedToday: FoodSourceToday[] = foodLedger.consumed.map((row) => ({
    label: row.source,
    amount: row.amount,
    sharePct: foodSharePct(row.amount, foodLedger.consumedTotal),
  }));
  const foodProducedToday = foodLedger.producedTotal;
  const foodConsumedToday = foodLedger.consumedTotal;

  // Use the same roster and class-time rules as the school inspector, once per snapshot.
  const schoolRosters = buildSchoolRosters(state.buildings, state.entities, state.tick, getHourOfDay(state.tick));
  const inClassIds = new Set<number>();
  const onWayToSchoolIds = new Set<number>();
  for (const roster of schoolRosters.values()) {
    for (const pupil of roster.inClassNow) inClassIds.add(pupil.id);
    // A reserved seat is not evidence of attendance outside class hours.
    for (const pupil of roster.pupils) onWayToSchoolIds.add(pupil.id);
  }
  const classInSession = schoolRosters.size > 0 && isSchoolTime(state.tick, getHourOfDay(state.tick));
  const indexes = buildWorkplaceIndexes(state.entities, state.buildings);
  const settlers: DashboardSettler[] = [];
  /** Absence reasons of the posted settlers, collected in the same pass that builds the rows. */
  const postedReasons: SettlerWorkReason[] = [];
  for (const e of state.entities) {
    if (!e.alive || e.type !== EntityType.Human || !isPlayerHuman(e)) continue;
    const assignment = resolveHumanWorkplace(e, state.buildings, state.entities, indexes);
    const { workplace, trainingSite } = assignment;
    const role = e.isJuvenile ? 'Child' : trainingSite ? `Apprentice — ${getBuildingConfig(trainingSite.type).label}` :
      e.occupation
        ? e.occupation
        : (workplace && !workplace.completed ? 'Builder' : (e.job ?? 'Unemployed'));
    const workReason = getSettlerWorkReason(state, e, assignment);
    if (e.age >= HUMAN_ADULT_MIN_AGE && e.prisonBuildingId == null && workplace) {
      postedReasons.push(workReason);
    }
    settlers.push({
      id: e.id,
      name: [e.name, e.surname].filter(Boolean).join(' '),
      role,
      juvenile: e.isJuvenile,
      recordedMiss: (e.dutyObservationHistory ?? []).some(row => row.witnessedTicks < row.scheduledTicks),
      hoursToday: hoursToday(e, indexes.buildingById),
      staminaPct: staminaPct(e),
      // The same indexed roster and age rule as the workforce-summary owner.
      noWork: e.age >= HUMAN_ADULT_MIN_AGE && !workplace && e.prisonBuildingId == null,
      // A prisoner is neither homeless nor idle: imprisonment clears residence and workplace by design.
      noHome: isHomelessSettler(e),
      status: e.isJuvenile && classInSession && inClassIds.has(e.id)
        ? 'at school'
        : e.isJuvenile && classInSession && onWayToSchoolIds.has(e.id)
          ? 'going to school'
          : e.isJuvenile && e.age < SCHOOL_MIN_AGE
            ? 'too young for school'
            : e.isJuvenile && !onWayToSchoolIds.has(e.id)
              ? 'no school place'
              : e.isJuvenile
                ? 'school off-hours'
                : workReason.code,
      workReason,
    });
  }
  settlers.sort((a, b) => Number(b.role === 'Unemployed') - Number(a.role === 'Unemployed'));
  const postAbsences = summarizePostAbsences(postedReasons);

  const history: HistoryPoint[] = (state.populationHistory ?? []).slice(-30).map((p) => ({
    day: p.day ?? Math.floor(p.tick / TICKS_PER_DAY),
    humans: p.humans ?? 0,
    deer: p.deer ?? 0,
    rabbits: p.rabbits ?? 0,
    wolves: p.wolves ?? 0,
    foxes: p.foxes ?? 0,
    grass: p.grass ?? 0,
    food: p.food,
  }));

  const foodNeedPerDay = dailyFoodNeedForSettlers(settlers.length);
  const foodStore = state.resources?.food ?? 0;
  const concerns = deriveConcerns(state, postAbsences);

  return {
    year: state.year,
    dayInYear: state.dayInYear,
    season: state.season,
    resources,
    foodBySourceToday,
    foodProducedToday,
    foodBySourceConsumedToday,
    foodConsumedToday,
    netFoodToday: foodLedger.net,
    foodNeedPerDay,
    foodStoreDays: foodNeedPerDay > 0 ? Math.round((foodStore / foodNeedPerDay) * 10) / 10 : null,
    population: {
      humans: state.humanPopulation ?? 0,
      ecoHealth: getEcosystemHealth(state),
      pollution: state.pollutionLevel ?? 0,
      biodiversity: state.biodiversityIndex ?? 0,
    },
    valleyStage: state.valleyStage ?? 'stable',
    foodDays: (state.foodHistory ?? []).map((sample) => {
      const total = Object.values(sample.produced).reduce((sum, amount) => sum + amount, 0);
      const consumed = Object.values(sample.consumed).reduce((sum, amount) => sum + amount, 0);
      return {
        day: sample.day,
        total,
        consumed,
        net: total - consumed,
        bySource: { ...sample.produced },
      };
    }),
    concerns,
    council: deriveCouncil(state, concerns),
    settlers,
    buildings: deriveDashboardBuildings(state),
    history,
  };
}

function formatHiringEvidence(evidence: HiringCandidateEvidence): string {
  return [
    `#${evidence.id}: ${evidence.route === 'bootstrap' ? 'bootstrap estimate (no confirmed route)' : evidence.route}`,
    evidence.routeDetail && evidence.route !== 'bootstrap' ? evidence.routeDetail : '',
    evidence.leadHours != null ? `${evidence.leadHours.toFixed(2)}h lead` : '',
    evidence.band != null ? `band ${evidence.band}` : '',
    evidence.fit != null ? `fit ${evidence.fit.toFixed(2)}` : '',
    evidence.skill != null ? `skill ${evidence.skill.toFixed(1)}` : '',
    evidence.aptitudeFactor != null ? `aptitude ×${evidence.aptitudeFactor.toFixed(2)}` : '',
    evidence.rankHours != null ? `${evidence.rankHours.toFixed(2)}h rank distance` : '',
    evidence.order != null ? `candidate order ${evidence.order + 1}` : '',
    evidence.creditedDays != null ? `${evidence.creditedDays} career days` : '',
  ].filter(Boolean).join(' · ');
}

/** Only evidence observed in the actual automatic staffing pass. Transfers and old saves are not reconstructed. */
function explainHiringReceipt(state: WorldState, settler: Entity): ExplanationLine[] {
  const receipt = settler.hiringDecisionReceipt;
  if (!receipt) return [{ label: 'Recorded idle hiring decision', value: 'No receipt recorded. Existing or transferred jobs do not establish why a past hire occurred.', tone: 'neutral' }];
  const site = state.buildings.find(candidate => candidate.id === receipt.buildingId);
  return [
    { label: 'Recorded idle hiring decision', value: `Tick ${receipt.tick} · ${site ? getBuildingConfig(site.type).label : 'Former site'} #${receipt.buildingId} · ${settler.workerBuildingId === receipt.buildingId ? 'same post' : 'previous post'}`, tone: 'neutral' },
    { label: 'Actual selected candidate', value: formatHiringEvidence(receipt.selected), tone: 'good' },
    { label: 'Actual candidate pool', value: `${receipt.eligible} idle eligible · ${receipt.checked} checked · ${receipt.rejected} did not pass route admission (${receipt.pending} unresolved) · ${receipt.beyondLowerBound} beyond safe lower bound · ${receipt.prunedByBand} pruned by commute band`, tone: 'neutral' },
    { label: 'Selection rule', value: 'Shortest quarter-hour commute band first; within that band, highest fit, credited days, shortest rank distance, then original candidate order. Existing posts retained.', tone: 'neutral' },
    ...receipt.alternatives.map(candidate => ({ label: 'Observed alternative', value: formatHiringEvidence(candidate), tone: 'neutral' as const })),
    { label: 'Evidence scope', value: 'Up to five inspected alternatives retained. Unpriced/pruned applicants were not ranked; this is the latest recorded idle appointment, not later transfers or current availability.', tone: 'neutral' },
  ];
}

function formatObservedDuty(row: DutyObservationDay): string {
  const hours = (ticks: number) => `${Number((ticks / TICKS_PER_HOUR).toFixed(2))}h`;
  const causes = Object.entries(row.missed).sort((a, b) => b[1] - a[1])
    .map(([code, ticks]) => `${MISSED_DUTY_LABELS[code as MissedDutyReason]} ${hours(ticks)}`);
  return `${hours(row.witnessedTicks)} witnessed / ${hours(row.scheduledTicks)} observed duty${causes.length ? ` · ${causes.join(' · ')}` : ' · no observed miss'}`;
}

/** Cross-system historical view is opt-in. Combine canonical ledgers, not causal guesses. */
export function collectCouncilHistory(state: WorldState, data: Pick<DashboardData, 'foodDays'>) {
  const work = new Map<number, DutyObservationDay & { people: number }>();
  for (const person of state.entities) {
    for (const row of person.dutyObservationHistory ?? []) {
      let summary = work.get(row.day);
      if (!summary) {
        summary = { day: row.day, scheduledTicks: 0, witnessedTicks: 0, missed: {}, people: 0 };
        work.set(row.day, summary);
      }
      summary.people++;
      summary.scheduledTicks += row.scheduledTicks;
      summary.witnessedTicks += row.witnessedTicks;
      for (const [code, ticks] of Object.entries(row.missed)) {
        const reason = code as MissedDutyReason;
        summary.missed[reason] = (summary.missed[reason] ?? 0) + ticks;
      }
    }
  }
  const food = new Map(data.foodDays.map(row => [row.day, row]));
  const eventsByDay = new Map<number, typeof state.eventLog>();
  for (const event of state.eventLog ?? []) {
    const day = Math.floor(event.tick / TICKS_PER_DAY);
    const events = eventsByDay.get(day) ?? [];
    if (events.length === 0) eventsByDay.set(day, events);
    events.push(event);
  }
  const days = [...new Set([...work.keys(), ...food.keys(), ...eventsByDay.keys()])].sort((a, b) => b - a).slice(0, 7);
  return days.map(day => {
    const observation = work.get(day);
    const balance = food.get(day);
    const events = eventsByDay.get(day) ?? [];
    return { day, duty: observation ? formatObservedDuty(observation) : 'No duty observations recorded', people: observation?.people ?? 0,
      food: balance ? `${balance.total} produced · ${balance.consumed} consumed · net ${balance.net >= 0 ? '+' : ''}${balance.net}` : 'No finished-day food ledger',
      eventCount: events.length, events: events.slice(0, 5).map(event => ({ id: event.id, text: event.message, type: event.type })) };
  });
}

/**
 * Read-only "why is this settler where/what they are" explanation. Uses only
 * authoritative WorldState — no writes, no commands.
 */
export function explainSettler(state: WorldState, id: number): ExplanationLine[] {
  const lines: ExplanationLine[] = [];
  const settler = state.entities.find((e) => e.id === id && e.alive && isPlayerHuman(e));
  if (!settler) {
    return [{ label: 'Settler', value: 'Not found or no longer alive.', tone: 'warn' }];
  }

  const current = getHumanActivityProjection(state, settler);
  lines.push({ label: 'Schedule', value: current.schedule.label, tone: 'neutral' });

  const indexes = buildWorkplaceIndexes(state.entities, state.buildings);
  const { workplace, trainingSite } = resolveHumanWorkplace(settler, state.buildings, state.entities, indexes);
  const residence = settler.residenceBuildingId != null
    ? state.buildings.find((b) => b.id === settler.residenceBuildingId)
    : undefined;

  if (settler.prisonBuildingId != null) {
    const prison = state.buildings.find((b) => b.id === settler.prisonBuildingId);
    lines.push({
      label: 'Prison',
      value: `Detained at ${prison?.type ?? 'the Prison'}${settler.prisonerUntilTick != null ? ` until tick ${settler.prisonerUntilTick}` : ''}.`,
      tone: 'warn',
    });
  } else if (settler.isJuvenile) {
    lines.push({
      label: 'Stage',
      value: 'Child.',
      tone: 'neutral',
    });
    const school = getAssignedSchool(settler, state.buildings);
    if (settler.age >= SCHOOL_MIN_AGE) {
      lines.push({ label: 'School seat', value: school
        ? `${getBuildingConfig(school.type).label} #${school.id}`
        : 'No staffed school seat recorded. See Schooling in the village overview.', tone: school ? 'good' : 'warn' });
    }
  } else if (workplace) {
    lines.push({
      label: 'Workplace',
      value: trainingSite ? `Apprenticeship at ${getBuildingConfig(trainingSite.type).label}` : workplace.completed
        ? `${workplace.type}${workplace.occupants.length > 1 ? ` with ${workplace.occupants.length} occupants` : ''}`
        : `${workplace.type} (still under construction)`,
      tone: workplace.completed ? 'good' : 'warn',
    });
  } else {
    lines.push({
      label: 'Workplace',
      value: 'Not assigned to a workplace.',
      tone: (state.resources?.food ?? 0) <= 0 ? 'warn' : 'neutral',
    });
  }

  lines.push({
    label: 'Home',
    value: residence ? `Lives at ${getBuildingConfig(residence.type).label} #${residence.id}.` : 'No home assigned.',
    tone: residence ? 'good' : 'warn',
  });

  const workedToday = hoursToday(settler, indexes.buildingById);
  lines.push({
    label: 'Work today',
    value: workedToday > 0 ? `${workedToday}h logged` : 'no work logged yet',
    tone: workedToday > 0 ? 'good' : 'neutral',
  });

  lines.push({
    label: 'Stamina',
    value: `${staminaPct(settler)}%`,
    tone: staminaPct(settler) < 30 ? 'warn' : 'neutral',
  });

  lines.push({ label: 'Current activity', value: settler.isJuvenile ? current.activity : current.workReason.label, tone: 'neutral' });
  if (current.blockedReason) lines.push({ label: 'Activity blocked', value: current.blockedReason, tone: 'warn' });
  for (const line of explainHumanMovement(state, id).lines) {
    if (line.label !== 'Activity') lines.push(line);
  }

  if (!settler.isJuvenile) {
    const previous = settler.scheduleLastWorkedHours;
    const job = settler.scheduleLastWorkedJob;
    const site = settler.scheduleLastWorkedSiteId;
    const building = site != null && site !== -1 ? indexes.buildingById.get(site) : undefined;
    const record = typeof previous === 'number' && Number.isFinite(previous) && previous >= 0
      ? `${Math.round(previous * 10) / 10}h${previous > 0 && job ? ` · ${JOB_LABELS[job]}` : ''}${
        previous > 0 && building ? ` · ${getBuildingConfig(building.type).label} #${building.id}`
          : previous > 0 && site === -1 ? ' · multiple/unknown sites' : previous > 0 && site != null ? ` · former site #${site}` : ''}`
      : 'No recorded work history';
    lines.push({ label: 'Latest settled work record', value: record, tone: 'neutral' });
    const observations = settler.dutyObservationHistory ?? [];
    if (observations.length === 0) lines.push({ label: 'Historical reason', value: 'Not recorded. Current activity is not evidence of why a past shift was missed.', tone: 'neutral' });
    if (settler.dutyObservationToday) lines.push({ label: 'Observed duty today', value: formatObservedDuty(settler.dutyObservationToday), tone: 'neutral' });
    for (const row of observations.slice().reverse()) lines.push({
      label: `Recorded duty day ${row.day}`, value: formatObservedDuty(row), tone: row.witnessedTicks < row.scheduledTicks ? 'warn' : 'good',
    });
    if (observations.length || settler.dutyObservationToday) lines.push({ label: 'Evidence scope', value: 'Actual sampled on-duty ticks, not predicted attendance or proven counterfactual causes. Legacy and unobserved ticks are not inferred.', tone: 'neutral' });
    lines.push(...explainHiringReceipt(state, settler));
  }

  if (!workplace && !settler.isJuvenile && settler.prisonBuildingId == null) {
    lines.push({
      // A distinct label from the housing suggestion: a jobless and homeless settler can
      // receive both rows, and duplicate keys would drop one.
      label: 'Suggested workplace',
      value: 'Employment is automatic — provide a reachable vacant workplace or review workforce priorities.',
      tone: 'warn',
    });
  }
  // As the workplace suggestion above: an arrest clears both links, so a prisoner's missing
  // residence is by design and this advice cannot be followed while the sentence runs.
  if (!residence && settler.prisonBuildingId == null) {
    lines.push({
      label: 'Suggested home',
      value: 'Build and finish a House so they have somewhere to sleep.',
      tone: 'warn',
    });
  }

  return lines;
}

/**
 * Player-facing wording for the staffing owner's refusal vocabulary.
 * The key type derives from `getWorkerAssignmentRefusal`, so a new gate is a compile error here.
 */
const STAFFING_REFUSAL_LABELS: Record<WorkerAssignmentRefusal, string> = {
  'unknown-building': 'That building no longer exists.',
  'unknown-settler': 'That settler is no longer in the valley.',
  'residence-building': 'Homes fill themselves — build a House and people move in.',
  'building-full': 'Every slot here is taken.',
  'building-has-no-job': 'This building takes no workers.',
  'automatic-job': 'Employment is automatic; individual worker selection is unavailable.',
  'not-a-settler': 'Only your own settlers take a job here.',
  'settler-dead': 'They are dead.',
  juvenile: 'Children do not take jobs.',
  'already-assigned': 'Already working elsewhere — free them from that post first.',
  imprisoned: 'In prison — the post opens when the sentence ends.',
  apprentice: 'An apprentice stays with their mentor until training ends.',
  'on-another-crew': 'Already on another construction crew.',
};

/** One settler the staffing owner refuses, with the owner's own reason and its player-facing label. */
interface StaffingRefusal {
  settlerId: number;
  name: string;
  /** The owner's answer, verbatim — never re-derived by the projection or the view. */
  reason: WorkerAssignmentRefusal;
  label: string;
}

/** Read-only staffing answer for the selected building (`Roadmap_V0_6.4.1.MD` line 25). */
export interface BuildingStaffingExplanation {
  /** Every workplace is automatically staffed; the field is retained for UI consumers. */
  mode: 'auto';
  /** Worker/resident slots the cap applies to — the same number the staffing command checks. */
  capacity: number;
  workerCount: number;
  /** True when the staffing owner would accept somebody (`canAssignWorkerToBuilding`). */
  acceptsWorker: boolean;
  /** One entry per requested settler the owner refuses. */
  refusals: StaffingRefusal[];
  lines: ExplanationLine[];
  /** Aggregate vacancy context, not individual manual-assignment refusals. */
  vacancyLines: ExplanationLine[];
}

/** The settler ids holding this building's slots, in roster order. */
function buildingWorkerIds(state: WorldState, building: Building): number[] {
  if (building.completed && isResidenceBuildingType(building.type)) {
    return state.entities
      .filter((entity) => isResidenceOccupantEntity(entity) && entity.residenceBuildingId === building.id)
      .map((entity) => entity.id);
  }
  return building.completed && building.type === BuildingType.Prison ? prisonGuardIds(state, building) : building.occupants;
}

function settlerName(state: WorldState, id: number): string {
  const entity = state.entities.find((candidate) => candidate.id === id);
  return entity ? formatCitizenName(entity) : `#${id}`;
}

/** One idle roster and home-origin projection for the vacancy summary and detailed route quotes. */
function collectVacancyCandidates(state: WorldState, building: Building) {
  const crews = new Set(buildConstructionCrewIndex(state.buildings).keys());
  const byId = new Map(state.buildings.map(site => [site.id, site]));
  const speed = SPECIES_CONFIG[EntityType.Human].speed;
  return state.entities.filter(entity => isIdleWorkforceCandidate(entity, crews)).map(person => {
    const origin = byId.get(person.residenceBuildingId ?? -1) ?? person;
    return { person, origin, lowerBound: straightLineCommuteLowerBoundHours(origin, building, speed) };
  });
}

/**
 * Read-only staffing explanation for one building: automatic mode, capacity, current workers,
 * and the owner's refusal reason per named settler; the panel only renders {@link lines}.
 */
export function explainBuildingStaffing(
  state: WorldState,
  buildingId: number,
  settlerIds: readonly number[] = [],
): BuildingStaffingExplanation {
  const building = state.buildings.find((candidate) => candidate.id === buildingId);
  if (!building) {
    return {
      mode: 'auto',
      capacity: 0,
      workerCount: 0,
      acceptsWorker: false,
      refusals: [],
      vacancyLines: [],
      lines: [{ label: 'Staffing', value: 'That building no longer exists.', tone: 'warn' }],
    };
  }

  const isResidence = building.completed && isResidenceBuildingType(building.type);
  const takesStaff = !building.completed || BUILDING_JOB_TYPES[building.type] !== undefined;
  /**
   * A finished workplace's cap and count come from the staffing owner: a Prison's occupant list is
   * guards ∪ prisoners, so that list against the config cap counts cells as guard posts.
   */
  const staffing = !isResidence && building.completed ? staffingCapFor(building, state.entities) : null;
  const capacity = staffing?.cap
    ?? (isResidence ? getResidenceCapacity(building) : getBuildingConfig(building.type).maxOccupants);
  const workerIds = buildingWorkerIds(state, building);
  const workerCount = staffing?.staffed
    ?? (isResidence ? countResidentsInBuilding(state.entities, building.id) : workerIds.length);

  const refusals: StaffingRefusal[] = [];
  for (const settlerId of settlerIds) {
    const reason = getWorkerAssignmentRefusal(state, buildingId, settlerId);
    if (!reason) continue;
    refusals.push({
      settlerId,
      name: settlerName(state, settlerId),
      reason,
      label: STAFFING_REFUSAL_LABELS[reason],
    });
  }

  const slotWord = isResidence ? 'residents' : building.completed ? 'workers' : 'builders';
  const lines: ExplanationLine[] = [];
  lines.push({
    label: 'Mode',
    value: isResidence
      ? 'Auto — residents move in on their own.'
      : 'Auto — jobs persist and vacant posts are filled automatically.',
    tone: 'neutral',
  });
  lines.push({
    label: 'Capacity',
    value: `${workerCount} / ${capacity} ${slotWord}`,
    tone: workerCount >= capacity && capacity > 0 ? 'warn' : 'neutral',
  });
  lines.push({
    label: isResidence ? 'Assigned' : 'Roster (including reserved posts)',
    value: workerIds.length > 0
      ? workerIds.map((id) => settlerName(state, id)).join(' · ')
      : 'Nobody assigned yet.',
    tone: workerCount > 0 ? 'good' : 'neutral',
  });
  for (const refusal of refusals) {
    lines.push({ label: `Cannot assign ${refusal.name}`, value: refusal.label, tone: 'warn' });
  }
  // The owner's "nobody can be taken" verdict, in the owner's terms: the building wants staff and has
  // an open slot, yet no settler is free for it.
  const acceptsWorker = canAssignWorkerToBuilding(state, buildingId);
  if (takesStaff && !building.completed && !isResidence && workerCount < capacity && !acceptsWorker) {
    lines.push({
      label: 'Cannot add workers',
      value: 'No settler is free to take this post — recruit, or free someone from another job.',
      tone: 'warn',
    });
  }

  const vacancyLines: ExplanationLine[] = [];
  if (building.completed && building.type === BuildingType.FishingSpot && state.worldMap
    && buildingAccessPoints(building, getReadOnlyPathGrid(state.worldMap, state.buildings)).length === 0) {
    vacancyLines.push({ label: 'No shore access', value: 'No walkable approach to this Fishing Spot. Restore access or rebuild on the shore; automatic staffing releases unusable posts.', tone: 'warn' });
  } else if (takesStaff && !isResidence && workerCount < capacity) {
    const idle = collectVacancyCandidates(state, building);
    vacancyLines.push({ label: 'Idle eligible adults', value: String(idle.length), tone: idle.length ? 'neutral' : 'warn' });
    if (idle.length === 0) {
      vacancyLines.push({ label: 'Vacancy', value: 'No unassigned eligible adults. Recruit settlers; automatic transfers may also free a worker.', tone: 'warn' });
    } else if (building.completed) {
      const nearby = idle.filter(candidate => candidate.lowerBound <= MAX_ASSIGNABLE_COMMUTE_HOURS).length;
      vacancyLines.push({ label: 'Potentially within commute range', value: String(nearby), tone: nearby ? 'neutral' : 'warn' });
      vacancyLines.push({
        label: 'Vacancy',
        value: nearby
          ? 'Automatic staffing checks actual routes and competing vacancies; the nearby count is an upper bound.'
          : 'No idle adults could reach this post within the commute limit from their home or current location. Closer housing may help.',
        tone: nearby ? 'neutral' : 'warn',
      });
    } else {
      vacancyLines.push({ label: 'Vacancy', value: 'Free builders exist; automatic staffing also prioritizes completed workplaces.', tone: 'neutral' });
    }
  }

  return { mode: 'auto', capacity, workerCount, acceptsWorker, refusals, lines, vacancyLines };
}


/** Active and reserved workers on a completed post; their saved idle receipts may predate a transfer. */
export function collectBuildingHiringRoster(state: WorldState, buildingId: number) {
  return state.entities.filter(person => person.alive && isPlayerHuman(person) && person.workerBuildingId === buildingId)
    .map(person => ({ id: person.id, name: [person.name, person.surname].filter(Boolean).join(' '),
      receipt: person.hiringDecisionReceipt?.buildingId === buildingId ? person.hiringDecisionReceipt : undefined }));
}

/** One read-only building explanation using the staffing, schooling and repair owners. */
export function explainDashboardBuilding(state: WorldState, buildingId: number): ExplanationLine[] {
  const building = state.buildings.find(candidate => candidate.id === buildingId);
  if (!building) return [{ label: 'Building', value: 'No longer exists.', tone: 'warn' }];
  const lines: ExplanationLine[] = [
    { label: 'Building', value: `${getBuildingConfig(building.type).label} #${building.id}`, tone: 'neutral' },
    { label: 'Status', value: building.completed ? 'Completed' : `${Math.round(building.constructionProgress)}% built`, tone: building.completed ? 'good' : 'warn' },
  ];
  if (!building.completed || isResidenceBuildingType(building.type) || BUILDING_JOB_TYPES[building.type] !== undefined) {
    const staffing = explainBuildingStaffing(state, buildingId);
    lines.push(...staffing.lines, ...staffing.vacancyLines);
  }
  if (building.completed && BUILDING_JOB_TYPES[building.type] !== undefined) {
    const roster = collectBuildingHiringRoster(state, building.id);
    const withReceipt = roster.filter(person => person.receipt !== undefined);
    lines.push({ label: 'Recorded hiring receipts', value: `${withReceipt.length}/${roster.length} current roster members have an idle-selection receipt for this post. Inspect their settler history for the actual candidate factors and alternatives. Other appointments or transfers have no recorded idle decision.`, tone: 'neutral' });
    for (const person of withReceipt) {
      lines.push({ label: `Hire ${settlerName(state, person.id)}`, value: formatHiringEvidence(person.receipt!.selected), tone: 'neutral' });
    }
  }
  if (building.type === BuildingType.School) {
    const roster = getSchoolRoster(building, state.buildings, state.entities, state.tick, getHourOfDay(state.tick));
    const school = describeSchoolRoster(roster, schoolCapacity(building) > 0, schoolCapacity(building));
    lines.push({ label: 'Classroom', value: school.headline, tone: 'neutral' });
    if (school.emptyHint) lines.push({ label: 'School access', value: school.emptyHint, tone: 'warn' });
    lines.push({ label: 'In class now', value: String(roster.inClassNow.length), tone: 'neutral' });
  }
  if (building.completed) {
    const repair = getRepairBuildingEligibilityFor(state, building);
    if (building.maxHealth > 0) lines.push({ label: 'Condition', value: `${Math.round(building.health * 100 / building.maxHealth)}%`, tone: repair.ok ? 'warn' : 'neutral' });
    lines.push({ label: 'Repair', value: repair.ok ? 'Ready to repair' : repair.blockReason ?? 'Unavailable', tone: repair.ok ? 'good' : 'neutral' });
  }
  return lines;
}

export type DashboardSettlerFilter = 'all' | 'unemployed' | 'homeless' | 'no-school' | 'working' | 'unreachable' | 'recorded-miss';
export type DashboardBuildingFilter = 'all' | 'damaged' | 'construction' | 'vacant';

export function filterDashboardSettlers(rows: readonly DashboardSettler[], query: string, filter: DashboardSettlerFilter) {
  return rows.filter(row => matchesCitizenSearch(row, query)
    && (filter === 'all' || (filter === 'unemployed' && row.noWork)
      || (filter === 'homeless' && row.noHome) || (filter === 'no-school' && row.status === 'no school place')
      || (filter === 'recorded-miss' && row.recordedMiss)
      || (filter === 'working' && !row.juvenile && row.status === 'working') || (filter === 'unreachable' && row.status === 'unreachable')));
}

export function filterDashboardBuildings(rows: readonly DashboardBuilding[], query: string, filter: DashboardBuildingFilter) {
  const term = query.trim().toLowerCase();
  return rows.filter(row => (!term || `#${row.id}` === term || String(row.id) === term || row.label.toLowerCase().includes(term))
    && (filter === 'all' || (filter === 'damaged' && row.repairNeeded)
      || (filter === 'construction' && !row.completed) || (filter === 'vacant' && row.slots != null && row.slots.used < row.slots.cap)));
}

const VACANCY_QUOTE_PAGE = 8;

/** On-demand bounded quotes, in lower-bound order rather than a speculative hiring decision. */
export function previewVacancyCandidates(state: WorldState, buildingId: number, requestedPage: number) {
  const building = state.buildings.find(site => site.id === buildingId);
  const job = building?.completed ? BUILDING_JOB_TYPES[building.type] : undefined;
  if (!building || !job) return null;
  const candidates = collectVacancyCandidates(state, building).sort((a, b) => a.lowerBound - b.lowerBound);
  const page = Math.max(0, Math.min(Math.floor(requestedPage), Math.ceil(candidates.length / VACANCY_QUOTE_PAGE) - 1));
  const grid = state.worldMap ? getReadOnlyPathGrid(state.worldMap, state.buildings) : null;
  const rows = candidates.slice(page * VACANCY_QUOTE_PAGE, (page + 1) * VACANCY_QUOTE_PAGE).map(({ person, origin, lowerBound }) => {
    const quote = lowerBound <= MAX_ASSIGNABLE_COMMUTE_HOURS && grid
      ? quoteBuildingCommute(origin, building, SPECIES_CONFIG[EntityType.Human].speed, grid) : null;
    return {
      id: person.id,
      name: formatCitizenName(person),
      route: lowerBound > MAX_ASSIGNABLE_COMMUTE_HOURS
        ? `Over limit (at least ${lowerBound.toFixed(2)}h)` : formatDashboardCommute(quote),
      band: quote?.status === 'priced' ? commuteQuarterHourBand(quote.travelHours) : null,
      fit: evaluateWorkerFit(person, job),
    };
  });
  return { buildingId, job: JOB_LABELS[job], observedAtTick: state.tick, total: candidates.length, page,
    hasNext: (page + 1) * VACANCY_QUOTE_PAGE < candidates.length, rows };
}

/** Present actual quote status without making pending search a definitive rejection. */
function formatDashboardCommute(quote: CommuteVerdict | null): string {
  if (!quote || quote.status === 'pending') return 'Route not priced / pending';
  if (quote.status === 'unreachable') return 'No walkable route';
  return `${quote.travelHours.toFixed(2)}h travel · ${quote.leadHours.toFixed(2)}h lead${quote.leadHours > MAX_ASSIGNABLE_COMMUTE_HOURS ? ' · over assignment limit' : ' · within assignment limit'}`;
}

const INFRASTRUCTURE_QUOTE_PAGE = 8;

/** Every currently assigned ordinary route is eligible for a page of actual before/after quotes.
 * Geography is fixed for the scenario; care, re-housing and staffing consequences are not simulated. */
export function previewCommutesWithoutBuildings(state: WorldState, buildingIds: readonly number[], requestedPage: number) {
  const removed = new Set(buildingIds);
  const indexes = buildWorkplaceIndexes(state.entities, state.buildings);
  const journeys = state.entities.flatMap(person => {
    if (!person.alive || !isPlayerHuman(person) || person.prisonBuildingId != null || person.raidDeploymentId != null) return [];
    const home = indexes.buildingById.get(person.residenceBuildingId ?? -1);
    const school = indexes.buildingById.get(person.schoolBuildingId ?? -1);
    const destination = person.isJuvenile ? (school ? getAssignedSchool(person, [school]) : undefined)
      : resolveHumanWorkplace(person, state.buildings, state.entities, indexes).workplace;
    if (!destination || (!person.isJuvenile && resolveShift(state, person, destination).patrolAssignment)) return [];
    return [{ person, home, destination }];
  });
  const page = Math.max(0, Math.min(Math.floor(requestedPage), Math.ceil(journeys.length / INFRASTRUCTURE_QUOTE_PAGE) - 1));
  const beforeGrid = state.worldMap ? getReadOnlyPathGrid(state.worldMap, state.buildings) : null;
  const afterGrid = state.worldMap ? getReadOnlyPathGrid(state.worldMap, state.buildings.filter(site => !removed.has(site.id))) : null;
  const speed = SPECIES_CONFIG[EntityType.Human].speed;
  const rows = journeys.slice(page * INFRASTRUCTURE_QUOTE_PAGE, (page + 1) * INFRASTRUCTURE_QUOTE_PAGE).map(({ person, home, destination }) => {
    const lostEndpoint = removed.has(home?.id ?? -1) || removed.has(destination.id);
    const before = beforeGrid ? quoteBuildingCommute(home ?? person, destination, speed, beforeGrid) : null;
    const after = afterGrid && !lostEndpoint ? quoteBuildingCommute(home ?? person, destination, speed, afterGrid) : null;
    return { id: person.id, name: formatCitizenName(person), destination: `${getBuildingConfig(destination.type).label} #${destination.id}`,
      before: formatDashboardCommute(before), after: lostEndpoint ? 'Endpoint removed — assignment needs reconciliation' : formatDashboardCommute(after) };
  });
  return { rows, page, total: journeys.length, observedAtTick: state.tick, hasNext: (page + 1) * INFRASTRUCTURE_QUOTE_PAGE < journeys.length };
}

/** Compare one fixed home-to-school/job journey against a hypothetical structure removal. */
export function previewCommuteWithoutBuilding(state: WorldState, settlerId: number, buildingId: number): ExplanationLine[] {
  const building = state.buildings.find(site => site.id === buildingId);
  const settler = state.entities.find(person => person.id === settlerId && person.alive && isPlayerHuman(person));
  if (!building || !settler) return [{ label: 'Preview', value: 'Select an existing building and living settler.', tone: 'warn' }];
  const indexes = buildWorkplaceIndexes(state.entities, state.buildings);
  const home = indexes.buildingById.get(settler.residenceBuildingId ?? -1);
  const destination = settler.isJuvenile ? getAssignedSchool(settler, state.buildings)
    : resolveHumanWorkplace(settler, state.buildings, state.entities, indexes).workplace;
  if (!destination || (!settler.isJuvenile && resolveShift(state, settler, destination).patrolAssignment)
    || settler.prisonBuildingId != null || settler.raidDeploymentId != null) {
    return [{ label: 'Preview', value: 'No ordinary assigned home-to-post or school route to compare.', tone: 'neutral' }];
  }
  const lines: ExplanationLine[] = [
    { label: 'Settler', value: formatCitizenName(settler), tone: 'neutral' },
    { label: 'Journey', value: `${home ? getBuildingConfig(home.type).label + ' #' + home.id : 'Current location'} → ${getBuildingConfig(destination.type).label} #${destination.id}`, tone: 'neutral' },
    { label: 'Proposed removal', value: `${getBuildingConfig(building.type).label} #${building.id}`, tone: 'neutral' },
  ];
  if (state.worldMap) {
    const speed = SPECIES_CONFIG[EntityType.Human].speed;
    const before = quoteBuildingCommute(home ?? settler, destination, speed, getReadOnlyPathGrid(state.worldMap, state.buildings));
    lines.push({ label: 'Current route', value: formatDashboardCommute(before), tone: 'neutral' });
    if (home?.id === buildingId || destination.id === buildingId) {
      lines.push({ label: 'After removal', value: 'This journey loses an endpoint; the simulation must reconcile assignments.', tone: 'warn' });
    } else {
      const after = quoteBuildingCommute(home ?? settler, destination, speed,
        getReadOnlyPathGrid(state.worldMap, state.buildings.filter(site => site.id !== buildingId)));
      lines.push({ label: 'After removal', value: formatDashboardCommute(after),
        tone: after.status === 'unreachable' || (after.status === 'priced' && after.leadHours > MAX_ASSIGNABLE_COMMUTE_HOURS) ? 'warn' : 'neutral' });
    }
  } else {
    lines.push({ label: 'Preview', value: 'No map available to quote a confirmed route.', tone: 'warn' });
  }
  lines.push({ label: 'Scope', value: 'One fixed journey only. Does not forecast future housing, jobs or the entire town.', tone: 'neutral' });
  return lines;
}
