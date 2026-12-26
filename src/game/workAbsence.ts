import type { MissedDutyReason } from './workAttendanceHistory';
/**
 * Read-only "why is this settler not at their post" reason, for the inspector, a building's worker
 * list and the dashboard. Every rule below is another owner's predicate, composed only.
 */
import type { Building, Entity, WorldState } from './gameTypes';
import { BUILDING_CONFIGS, BuildingType, EntityType, JobType } from './gameTypes';
import { getHourOfDay, isWorkDay } from './dayCycleClock';
import { HUMAN_ADULT_MIN_AGE } from './daycycleconstants';
import {
  EVENING_START,
  isAsleepAtHome,
  isFestivalGatherer,
  prefersHomeTonightFor,
} from './humanSchedule';
import { getWorkSchedule } from './workSchedule';
import { isDutyCommuteDue, resolveShift } from './workDuty';
import { isCeremonyAttendee } from './villageLeadership';
import { isRestingHospitalPatient, medicalCareReason } from './hospitalCare';
import { isPregnancyHospitalPriority, isStaffedHospital } from './humanHospitalBehavior';
import { isSettlerLodgingAtHotel } from './hotelStay';
import { commuteDistanceToBuilding, isCommutingToBuilding, observedBuildingCommute } from './simulation/humanMovement';
import { buildingAccessPoint, isAtBuildingReach } from './buildingAccess';
import { getRouteObstruction } from './pathfinding';
import { commuteLeadHoursFor } from './commuteReach';
import { SPECIES_CONFIG } from './speciesConfig';
import { resolveHumanWorkplace, type WorkplaceResolution } from './workforceSummary';
import { isImprisoned, isNearResidence } from './housingModel';
import { isPlayerHuman, isActiveMoonHowler, HUMAN_HOWLER_FLEE_RADIUS } from './playerHuman';
import { getBuildingConfig } from './buildingConfig';

/** Distance under which a worker counts as standing at their post — the sim's own arrival test. */
export const WORK_ARRIVE_DISTANCE = 24;

type SettlerWorkReasonCode =
  | 'dead'
  | 'working'
  | 'walking-to-work'
  | 'off-shift'
  | 'deployed'
  | 'sleeping'
  | 'eating'
  | 'exhausted'
  | 'grieving'
  | 'going-to-hospital'
  | 'in-hospital'
  | 'unreachable'
  | 'unknown'
  | 'at-home'
  | 'socialising'
  | 'at-festival'
  | 'at-election'
  | 'hunting'
  | 'in-prison'
  | 'no-post'
  | 'post-unstaffed';

/** One reason, ready to print: a stable code for tests and a terse label for the player. */
export interface SettlerWorkReason {
  code: SettlerWorkReasonCode;
  label: string;
}

export type WorkplaceDutyLabel =
  | 'Working'
  | 'Patrolling'
  | 'Walking to work'
  | 'Going to hospital'
  | 'In hospital'
  | 'Absent'
  | 'Off duty';

/** Maps a staff member's work reason to a workplace-only duty label. */
export function workplaceDutyLabel(reason: SettlerWorkReason): WorkplaceDutyLabel {
  if (reason.code === 'working') return reason.label === 'Patrolling' ? 'Patrolling' : 'Working';
  if (reason.code === 'walking-to-work') return 'Walking to work';
  if (reason.code === 'going-to-hospital') return 'Going to hospital';
  if (reason.code === 'in-hospital') return 'In hospital';
  if (reason.code === 'unreachable' || reason.code === 'unknown') return 'Absent';
  return 'Off duty';
}

function clockLabel(hour: number): string {
  const normalized = ((Math.round(hour) % 24) + 24) % 24;
  return `${String(normalized).padStart(2, '0')}:00`;
}

function labelFor(building: Building): string {
  return getBuildingConfig(building.type).label;
}

/** One on-duty presence rule for the tick, the inspector and the building roster.
 * A local soldier starts patrol directly, not by checking in at the barracks.
 * The tick supplies its existing threat/arrival observations; read-only projections can derive them.
 */
export function resolveWorkPresence(
  state: WorldState,
  entity: Entity,
  workplace: Building | undefined,
  shift: ReturnType<typeof resolveShift>,
  observed?: { indoorBuildingId: number | undefined; atPost: boolean; threatened: boolean; goingToHospital: boolean },
): 'post' | 'field' | 'patrol' | undefined {
  if (!shift.onShift || !workplace || !entity.alive || !isPlayerHuman(entity)
    || entity.age < HUMAN_ADULT_MIN_AGE || isImprisoned(entity) || entity.raidDeploymentId != null) return undefined;
  if (shift.patrolAssignment) {
    const indoorId = observed ? observed.indoorBuildingId : entity.indoorBuildingId;
    const ward = indoorId == null ? undefined : state.buildings.find((b) => b.id === indoorId);
    if (isRestingHospitalPatient(entity, ward, state.tick, indoorId)) return undefined;
    const goingToHospital = observed?.goingToHospital
      ?? isPregnancyHospitalPriority(entity, state.buildings.some(isStaffedHospital));
    if (goingToHospital) return undefined;
    const threatened = observed?.threatened ?? state.entities.some((candidate) =>
      isActiveMoonHowler(candidate)
      && (candidate.x - entity.x) ** 2 + (candidate.y - entity.y) ** 2 <= HUMAN_HOWLER_FLEE_RADIUS ** 2);
    return threatened ? undefined : 'patrol';
  }
  if (observed?.goingToHospital) return undefined;
  if ((observed?.atPost ?? isAtBuildingReach(entity, workplace))
    || (observed ? observed.indoorBuildingId : entity.indoorBuildingId) === workplace.id) return 'post';
  return entity.job === JobType.Hunter && entity.huntTargetId != null ? 'field' : undefined;
}

/** Classify a witnessed duty miss using facts already available at the simulation tick. A nearby
 * threat or a clinical condition is reported as an observation, not an asserted counterfactual cause. */
export function observeMissedDutyReason(entity: Entity, workplace: Building, tick: number, observed: {
  indoorBuilding: Building | undefined; goingToHospital: boolean; threatened: boolean;
}): MissedDutyReason {
  if (observed.goingToHospital) return 'hospital-travel';
  if (isRestingHospitalPatient(entity, observed.indoorBuilding, tick, observed.indoorBuilding?.id)) return 'hospital-patient';
  const care = medicalCareReason(entity, tick);
  if (care === 'exhausted' || care === 'grieving') return care;
  if (observed.threatened) return 'threat-nearby';
  if (entity.needs?.lastMealTick === tick) return 'eating';
  return observedBuildingCommute(entity, workplace) ?? 'unknown';
}

/**
 * Why this settler is not at their post right now. Reads stored state and the owners' predicates;
 * it invents no hours, distances or thresholds of its own.
 */
export function getSettlerWorkReason(
  state: WorldState,
  entity: Entity,
  assignment: WorkplaceResolution = resolveHumanWorkplace(entity, state.buildings, state.entities),
): SettlerWorkReason {
  if (!entity.alive) return { code: 'dead', label: 'Dead' };
  if (isImprisoned(entity)) return { code: 'in-prison', label: 'In prison' };
  if (entity.raidDeploymentId) return { code: 'deployed', label: 'Away with the war-band' };
  if (entity.age < HUMAN_ADULT_MIN_AGE) return { code: 'no-post', label: 'Child — too young for a post' };

  const hour = getHourOfDay(state.tick);
  const buildings = state.buildings;
  const { workplace, trainingSite } = assignment;
  const commutingToWork = workplace != null && isCommutingToBuilding(entity, workplace);
  const shift = resolveShift(state, entity, workplace);
  const isHospitalDoctor = entity.job === JobType.Doctor
    && workplace?.type === BuildingType.Hospital && workplace.completed;
  // Pregnancy travel outranks every ordinary activity once the lifecycle threshold and a ward hold.
  const hospitalPriority = isPregnancyHospitalPriority(entity, buildings.some(isStaffedHospital));
  const ward = entity.indoorBuildingId == null
    ? undefined
    : buildings.find((building) => building.id === entity.indoorBuildingId);
  // A doctor on their own ward's shift is serving unless the pregnancy rule has made them a patient.
  const servingOwnWard = !hospitalPriority
    && ward != null
    && ward.id === workplace?.id
    && entity.job === JobType.Doctor
    && shift.onShift;
  if (ward && !servingOwnWard && isRestingHospitalPatient(entity, ward, state.tick, entity.indoorBuildingId)) {
    return { code: 'in-hospital', label: `In hospital — ${labelFor(ward)}` };
  }
  if (hospitalPriority) return { code: 'going-to-hospital', label: 'Going to hospital' };

  // Report an observed meal, not eligibility to eat at a future scheduler pulse.
  if (entity.needs?.lastMealTick === state.tick) return { code: 'eating', label: 'Eating' };
  const upcomingHospitalDuty = isHospitalDoctor && !shift.onShift && !commutingToWork
    ? resolveShift(state, entity, workplace, true) : undefined;
  const doctorCommuteDue = isHospitalDoctor && (shift.onShift || (upcomingHospitalDuty != null
    && isDutyCommuteDue(upcomingHospitalDuty, state.tick,
      commuteLeadHoursFor(commuteDistanceToBuilding(entity, workplace), SPECIES_CONFIG[EntityType.Human].speed))));
  // The hospital roster owns commute duty, including the hour before midnight.
  if (!doctorCommuteDue && !commutingToWork && (isAsleepAtHome(entity, buildings, hour)
      || isSettlerLodgingAtHotel(entity, buildings, state.tick))) {
    return { code: 'sleeping', label: 'Sleeping' };
  }

  const { onShift } = shift;
  const presence = resolveWorkPresence(state, entity, workplace, shift);
  const atWork = presence != null;

  // The hospital owner's own word for why this settler needs care, verbatim. Pregnancy alone is
  // not an absence: `expecting` is a clinical reason, not evidence that no work happened. Visible
  // attendance outranks it, or a worker at their post would read absent while the shift is credited.
  const care = medicalCareReason(entity, state.tick);
  if (care && care !== 'expecting' && !(onShift && atWork)) {
    if (care === 'exhausted') return { code: 'exhausted', label: 'Exhausted' };
    if (care === 'grieving') return { code: 'grieving', label: 'Grieving' };
  }

  // `humanTick` holds a ceremony's attendees before its festival gatherers; keep that order.
  if (state.electionCeremony != null && isPlayerHuman(entity) && isCeremonyAttendee(state, entity.id)) {
    return { code: 'at-election', label: 'At the election' };
  }
  const isInnkeeper = entity.job === JobType.Innkeeper && workplace?.type === BuildingType.Tavern;
  if (isFestivalGatherer(hour, state.festival?.active, onShift || commutingToWork, isInnkeeper)) {
    return { code: 'at-festival', label: 'At the festival' };
  }

  if (!workplace) {
    return entity.age < HUMAN_ADULT_MIN_AGE
      ? { code: 'no-post', label: 'Child — too young for a post' }
      : { code: 'no-post', label: 'No post assigned' };
  }
  if (workplace.completed && !trainingSite && !workplace.occupants.includes(entity.id)) {
    return { code: 'post-unstaffed', label: `Post has no roster — ${labelFor(workplace)}` };
  }

  const label = labelFor(workplace);
  if (onShift && atWork) return { code: 'working', label: presence === 'patrol' ? 'Patrolling' : trainingSite ? `Apprenticing at ${label}` : `Working at ${label}` };
  if (onShift && shift.patrolAssignment) return { code: 'unknown', label: 'Patrol interrupted' };
  // The hospital roster owns its own commute window, which opens before the ward duty does.
  if (doctorCommuteDue || commutingToWork) {
    return { code: 'walking-to-work', label: trainingSite ? `Walking to apprenticeship at ${label}` : `Walking to work — ${label}` };
  }
  if (onShift) {

    const obstruction = getRouteObstruction(state.worldMap, state.buildings, entity, buildingAccessPoint(workplace));
    if (obstruction === 'blocked') {
      return { code: 'unreachable', label: `Route failure — cannot reach ${label}` };
    }
    return { code: 'unknown', label: `Unexplained absence — ${label}` };
  }

  if (entity.huntTargetId != null) return { code: 'hunting', label: 'Hunting' };

  const homeTonight = prefersHomeTonightFor(getWorkSchedule(state), entity.id, state.tick, hour);
  if (homeTonight && isNearResidence(entity, buildings)) return { code: 'at-home', label: 'At home' };
  if (hour >= EVENING_START && hour < 23 && !homeTonight) {
    return { code: 'socialising', label: 'Socialising — evening outing' };
  }
  if (isNearResidence(entity, buildings)) return { code: 'at-home', label: 'At home' };

  const nextWindow = (upcomingHospitalDuty ?? resolveShift(state, entity, workplace, true)).upcoming ?? null;
  const nextKind = nextWindow?.kind;
  if (nextKind === 'day' && !isWorkDay(state.tick)) {
    return { code: 'off-shift', label: 'Off shift — not a work day' };
  }
  if (nextKind === 'prison') return { code: 'off-shift', label: 'Off duty today' };
  if (nextKind === 'hospital') return { code: 'off-shift', label: 'Off duty — hospital roster' };
  if (nextWindow) {
    return { code: 'off-shift', label: `Off shift until ${clockLabel(getHourOfDay(nextWindow.startTick))}` };
  }
  return { code: 'off-shift', label: 'Off shift' };
}

/** One worker on a building's roster with the reason they are, or are not, at their post. */
export interface WorkplaceWorkerReason {
  settlerId: number;
  reason: SettlerWorkReason;
}

/** Every settler on this building's roster, each with their own absence reason. */
export function getWorkplaceRosterReasons(
  state: WorldState,
  building: Building,
): WorkplaceWorkerReason[] {
  const out: WorkplaceWorkerReason[] = [];
  for (const id of building.occupants) {
    const settler = state.entities.find((candidate) => candidate.id === id);
    if (!settler || !settler.alive || !isPlayerHuman(settler)) continue;
    out.push({ settlerId: id, reason: getSettlerWorkReason(state, settler) });
  }
  return out;
}

/**
 * Why a finished, hand-staffed workplace has nobody on its roster — the one empty case the
 * building panel cannot explain from the roster itself, or `null` for every other building.
 */
export function getUnstaffedPostNote(building: Building): string | null {
  if (!building.completed || building.occupants.length > 0) return null;
  if (BUILDING_CONFIGS[building.type].maxOccupants <= 0) return null;
  return 'No workers assigned yet — workforce staffing will fill available posts.';
}
