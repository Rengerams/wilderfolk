/**
 * Read-only per-human activity label shown in the selected-entity inspector. It uses the building the
 * human is standing near, so the status reads naturally: "Working at Farm", "Hunting", etc.
 */
import type { Building, Entity, WorldState } from './gameTypes';
import { citizenGivenName } from './citizenId';
import { BuildingType, JobType } from './gameTypes';
import { getAbsoluteCalendarDay, getHourOfDay } from './dayCycleClock';
import { EVENING_START } from './dayCycle';
import { childSleepPlan, isAsleepAtHome, isFestivalGatherer, prefersHomeTonightFor } from './humanSchedule';
import { holdsSettlerHotelBed, hotelLodgingPeople, isSettlerLodgingAtHotel } from './hotelStay';
import { getWorkSchedule, getWorkScheduleLabel } from './workSchedule';
import { getAssignedSchool, isSchoolAge, isAttendingSchool, schoolInstructionStatus,
  isSchoolTime, isChildAtSchool, resolveSchoolSchedule, SCHOOL_START_HOUR, SCHOOL_END_HOUR } from './education';
import { buildingAccessPoint, isAtBuildingReach } from './buildingAccess';
import { isCommutingToBuilding, observedBuildingCommute } from './simulation/humanMovement';
import { BUILDING_CONFIGS } from './gameTypes';
import { WORK_ARRIVE_DISTANCE, getSettlerWorkReason, type SettlerWorkReason } from './workAbsence';
import { resolveShift } from './workDuty';
import { resolveHumanWorkplace, type WorkplaceResolution } from './workforceSummary';

function labelFor(building: Building): string {
  return BUILDING_CONFIGS[building.type]?.label ?? 'Building';
}

/** Present companions must actually be playing in the same outing, not just nearby. */
function isPresentPlaymate(state: WorldState, entity: Entity, candidate: Entity): boolean {
  const day = getAbsoluteCalendarDay(state.tick);
  if (!candidate.alive || !candidate.isJuvenile || candidate.indoorBuildingId != null
    || candidate.childPlaymateDay !== day || candidate.childLeisureActivity !== 'playing'
    || candidate.childLeisureTargetId == null || Math.hypot(candidate.x - entity.x, candidate.y - entity.y) > 28) return false;
  const site = entity.childPlaySite;
  const other = candidate.childPlaySite;
  if (!site) return !other && (candidate.childLeisureTargetId === entity.id
    || !!candidate.childPlayGroupIds?.includes(entity.id));
  return !!other && other.day === day && other.phase === getHourOfDay(state.tick)
    && other.mateId !== candidate.id && other.x === site.x && other.y === site.y
    && Math.hypot(other.x - candidate.x, other.y - candidate.y) <= 14;
}

/** Keep the primary companion visible, and mention additional living playmates. */
function childPlayCompanionLabel(state: WorldState, entity: Entity, companion: Entity, nearbyOnly = false): string {
  const others = (entity.childPlayGroupIds ?? []).filter((id) =>
    id !== entity.id && id !== companion.id
    && state.entities.some((candidate) => candidate.id === id && candidate.alive && candidate.isJuvenile
      && (!nearbyOnly || isPresentPlaymate(state, entity, candidate))),
  ).length;
  const name = citizenGivenName(companion);
  return others ? `${name} + ${others} ${others === 1 ? 'friend' : 'friends'}` : name;
}

export type HumanActivityTarget = {
  kind: 'school' | 'workplace' | 'home' | 'nearby-building' | 'hunt' | 'combat' | 'playmate' | 'guardian' | 'play-site';
  label: string;
  buildingId?: number;
  entityId?: number;
  x: number;
  y: number;
};

type HumanActivityTransition = {
  from: string;
  to: string;
  observedAtTick: number;
};

export type HumanActivityProjection = {
  activity: string;
  schedule: {
    label: string;
    startHour: number | null;
    endHour: number | null;
    onShift: boolean;
  };
  home: { id: number; label: string } | null;
  workplace: { id: number; label: string; apprenticeship?: boolean; patrol?: true } | null;
  target: HumanActivityTarget | null;
  blockedReason: string | null;
  /** Why this settler is, or is not, at their post — the work-absence owner's verdict. */
  workReason: SettlerWorkReason;
  transition: HumanActivityTransition | null;
  observedAtTick: number;
};

/**
 * True when the settler has reached the projection's target — the owner's own "at the destination"
 * test, shared with {@link getHumanActivityStatus}.
 */
export function isAtActivityTarget(entity: Entity, target: HumanActivityTarget | null): boolean {
  if (!target) return false;
  if (target.buildingId != null && entity.indoorBuildingId === target.buildingId) return true;
  return Math.hypot(target.x - entity.x, target.y - entity.y) <= WORK_ARRIVE_DISTANCE;
}

export function getHumanActivityStatus(
  state: WorldState,
  entity: Entity,
  workReason?: SettlerWorkReason,
  assignment: WorkplaceResolution = resolveHumanWorkplace(entity, state.buildings, state.entities),
  school = getAssignedSchool(entity, state.buildings),
  schoolSchedule = resolveSchoolSchedule(entity, school,
    state.buildings.find((building) => building.id === entity.residenceBuildingId),
    state.tick, getHourOfDay(state.tick)),
): string {
  workReason ??= getSettlerWorkReason(state, entity, assignment);
  if (!entity.alive) return 'Dead';
  if (entity.raidDeploymentId) return 'Away with the war-band';
  // Hospital travel and admission are activities in their own right, not free time.
  if (workReason.code === 'going-to-hospital') return 'Walking to hospital';
  if (workReason.code === 'in-hospital') return 'In hospital';
  if (workReason.code === 'in-prison') return 'In prison';

  const hourOfDay = getHourOfDay(state.tick);
  const festivalActive = state.festival?.active;
  const { workplace, trainingSite } = assignment;
  const shift = resolveShift(state, entity, workplace);
  const onWorkSchedule = !entity.isJuvenile && workplace != null && shift.onShift;
  // The verdict is the simulation owner's, so the label cannot drift from what the settler does.
  if (isFestivalGatherer(hourOfDay, festivalActive, onWorkSchedule || workReason.code === 'walking-to-work' || schoolSchedule.onShift || schoolSchedule.commuteDue || childSleepPlan(entity, hourOfDay)?.headHome === true, entity.job === JobType.Innkeeper)) {
    return 'Gathering at festival';
  }

  if (!entity.isJuvenile && entity.combatTicks != null && entity.combatTicks > 0) return 'In combat';
  if (!entity.isJuvenile && entity.huntTargetId != null) return 'Hunting';

  if (entity.needs?.lastMealTick === state.tick) return 'Eating';
  if (workplace && workReason.code === 'walking-to-work') return trainingSite ? workReason.label : `Commuting to ${labelFor(workplace)}`;
  if (entity.hotelStayBuildingId != null) {
    const people = hotelLodgingPeople(state.entities, state.genealogyRegistry);
    if (isSettlerLodgingAtHotel(entity, state.buildings, state.tick, entity.indoorBuildingId, people)) return 'Sleeping at hotel';
    const hotel = state.buildings.find((building) => building.id === entity.hotelStayBuildingId && building.completed && building.type === BuildingType.Hotel);
    if (hotel && holdsSettlerHotelBed(entity, hotel.id, state.tick, people) && !onWorkSchedule && !schoolSchedule.commuteDue && !schoolSchedule.onShift) {
      const travel = observedBuildingCommute(entity, hotel);
      if (travel === 'route-pending') return 'Waiting for hotel route';
      if (travel === 'route-blocked') return 'Hotel route blocked';
      if (travel === 'commuting') return 'Walking to hotel';
      return 'Hotel bed reserved';
    }
  }
  const home = state.buildings.find((building) => building.id === entity.residenceBuildingId && building.completed);
  if (home && entity.needs && (entity.needs.sleepRecoveryUntilTick ?? 0) > state.tick && !onWorkSchedule) {
    if (entity.indoorBuildingId === home.id) return 'Sleeping (recovering)';
    const travel = observedBuildingCommute(entity, home);
    if (travel === 'route-pending') return 'Waiting for home route to sleep';
    if (travel === 'route-blocked') return 'Home route blocked';
    if (travel === 'commuting') return 'Walking home to sleep';
    return 'Needs sleep — away from home';
  }
  if (home && entity.indoorBuildingId === home.id && isAsleepAtHome(entity, state.buildings, hourOfDay, onWorkSchedule)) return 'Sleeping';

  if (school && (schoolSchedule.onShift || schoolSchedule.commuteDue)) {
    const teacherPresent = schoolInstructionStatus(school, new Map(state.entities.map((person) => [person.id, person]))) !== 'absent';
    if (isAttendingSchool(entity, school, hourOfDay, teacherPresent, state.tick)) return 'Attending school';
    if (isChildAtSchool(entity, school)) return schoolSchedule.onShift ? 'Waiting for teacher' : 'Waiting for class';
    return isCommutingToBuilding(entity, school) ? 'Walking to school' : 'Away from school';
  }
  if (isSchoolAge(entity) && isSchoolTime(state.tick, hourOfDay) && !school) return 'No assigned school seat';

  // The movement owner records both scheduled and leisure homeward journeys.
  const childHome = entity.isJuvenile && entity.residenceBuildingId != null
    ? state.buildings.find((building) =>
      building.id === entity.residenceBuildingId && building.completed)
    : undefined;
  if (childHome && !isAtBuildingReach(entity, childHome) && isCommutingToBuilding(entity, childHome)) {
    return 'Walking home';
  }

  const currentChildLeisure = entity.childPlaymateDay === getAbsoluteCalendarDay(state.tick)
    ? entity.childLeisureActivity : undefined;
  if (entity.isJuvenile && currentChildLeisure === 'playing' && entity.childLeisureTargetId == null) {
    const site = entity.childPlaySite;
    if (site?.day !== getAbsoluteCalendarDay(state.tick) || site.phase !== hourOfDay
      || site.mateId !== entity.id) return 'Free time';
    return Math.hypot(site.x - entity.x, site.y - entity.y) > 14
      ? 'Walking to play area' : 'Playing alone';
  }
  if (entity.isJuvenile && entity.childLeisureTargetId != null && currentChildLeisure) {
    const companion = state.entities.find((candidate) =>
      candidate.id === entity.childLeisureTargetId && candidate.alive);
    if (companion && currentChildLeisure === 'playing') {
      const site = entity.childPlaySite;
      const currentSite = site?.day === getAbsoluteCalendarDay(state.tick) && site.phase === hourOfDay;
      if (currentSite && Math.hypot(site.x - entity.x, site.y - entity.y) > 14) return 'Walking to play area';
      const present = [companion, ...state.entities.filter((candidate) =>
        candidate.id !== companion.id && candidate.id !== entity.id
        && entity.childPlayGroupIds?.includes(candidate.id))]
        .find((candidate) => isPresentPlaymate(state, entity, candidate));
      if (present && (!site || currentSite)) return `Playing with ${childPlayCompanionLabel(state, entity, present, true)}`;
      return currentSite ? 'Waiting for playmates' : 'Free time';
    }
    if (companion && currentChildLeisure === 'following') {
      return `Following ${citizenGivenName(companion)}`;
    }
  }

  // Assigned workplace during the configured work shift. Commuting is reported only on the
  // movement owner's evidence; being far from the post is not travel.
  if (workplace && onWorkSchedule) {
    if (shift.patrolAssignment) return workReason.label;
    const label = labelFor(workplace);
    if (trainingSite) return workReason.code === 'working'
      ? workReason.label : `Away from apprenticeship at ${label}`;
    if (workReason.code === 'working') return workReason.label;
    return `Away from ${label}`;
  }

  // Evening social outings are an intentional free-time state, not a failed home return: surface it
  // before nearby-building inference so the inspector explains why a resident is away.
  const isEveningOuting = !entity.isJuvenile && hourOfDay >= EVENING_START
    && hourOfDay < 23
    && !prefersHomeTonightFor(getWorkSchedule(state), entity.id, state.tick, hourOfDay)
    && !onWorkSchedule;
  if (isEveningOuting) return 'Socialising — evening outing';

  // Home is a real residence assignment, not proximity to a random building.
  if (entity.residenceBuildingId != null) {
    const residence = state.buildings.find((b) => b.id === entity.residenceBuildingId && b.completed);
    if (residence && isAtBuildingReach(entity, residence)) {
      return `At home (${labelFor(residence)})`;
    }
  }

  if (entity.isJuvenile) return 'Free time';

  if (home && !isAtBuildingReach(entity, home)) {
    const travel = observedBuildingCommute(entity, home);
    if (travel === 'commuting') return 'Walking home';
    if (travel === 'route-pending') return 'Waiting for home route';
    if (travel === 'route-blocked') return 'Home route blocked';
    if (Math.hypot(entity.vx, entity.vy) === 0) return 'Idle away from home';
    return 'Free time away from home';
  }

  return entity.isJuvenile ? 'Free time' : 'Idle';
}

/**
 * Structured, read-only projection for the selected-settler inspector: reads authoritative WorldState
 * and never writes simulation state. `transition` stays null until presentation history exists.
 */
export function getHumanActivityProjection(
  state: WorldState,
  entity: Entity,
  previousActivity?: string,
): HumanActivityProjection {
  const hour = getHourOfDay(state.tick);
  const assignment = resolveHumanWorkplace(entity, state.buildings, state.entities);
  const workplace = entity.isJuvenile ? undefined : assignment.workplace;
  const homeBuilding = entity.residenceBuildingId == null
    ? null
    : state.buildings.find((building) => building.id === entity.residenceBuildingId) ?? null;
  const workReason = getSettlerWorkReason(state, entity, assignment);
  const school = getAssignedSchool(entity, state.buildings);
  const schoolSchedule = resolveSchoolSchedule(entity, school, homeBuilding ?? undefined, state.tick, hour);
  const activity = getHumanActivityStatus(state, entity, workReason, assignment, school, schoolSchedule);
  const shift = resolveShift(state, entity, workplace, true);
  const target: HumanActivityTarget | null = (() => {
    // A hospital-bound or admitted settler is not walking a workplace leg, so claim no post target.
    if (workReason.code === 'going-to-hospital' || workReason.code === 'in-hospital' || workReason.code === 'in-prison') return null;
    if (['Walking to hotel', 'Sleeping at hotel', 'Waiting for hotel route', 'Hotel route blocked', 'Hotel bed reserved'].includes(activity)) {
      const hotel = state.buildings.find((building) => building.id === entity.hotelStayBuildingId);
      if (hotel) return { kind: 'nearby-building', label: labelFor(hotel), buildingId: hotel.id, ...buildingAccessPoint(hotel) };
    }
    if (homeBuilding && ['Walking home', 'Walking home to sleep', 'Waiting for home route', 'Waiting for home route to sleep', 'Home route blocked', 'Needs sleep — away from home', 'Sleeping (recovering)'].includes(activity)) {
      return { kind: 'home', label: labelFor(homeBuilding), buildingId: homeBuilding.id, ...buildingAccessPoint(homeBuilding) };
    }
    if (school && (schoolSchedule.onShift || schoolSchedule.commuteDue)
      && ['Attending school', 'Waiting for teacher', 'Waiting for class', 'Walking to school', 'Away from school'].includes(activity)) {
      return { kind: 'school', label: labelFor(school), buildingId: school.id, ...buildingAccessPoint(school) };
    }
    const onWorkSchedule = !entity.isJuvenile && workplace != null && shift.onShift;
    if (workplace && !shift.patrolAssignment && (onWorkSchedule || workReason.code === 'walking-to-work')) {
      const point = buildingAccessPoint(workplace);
      return { kind: 'workplace', label: labelFor(workplace), buildingId: workplace.id, ...point };
    }
    const eveningOuting = !entity.isJuvenile && hour >= EVENING_START
      && hour < 23
      && !prefersHomeTonightFor(getWorkSchedule(state), entity.id, state.tick, hour)
      && !onWorkSchedule;
    if (eveningOuting) {
      return { kind: 'nearby-building', label: 'Evening outing', x: entity.x, y: entity.y };
    }
    if (entity.isJuvenile && (activity === 'Playing alone' || activity === 'Walking to play area')
      && entity.childPlaySite?.mateId === entity.id) {
      return { kind: 'play-site', label: 'Play area', x: entity.childPlaySite.x, y: entity.childPlaySite.y };
    }
    if (entity.isJuvenile && entity.childLeisureTargetId != null
      && (activity.startsWith('Playing with ') || activity.startsWith('Following ')
        || activity === 'Walking to play area' || activity === 'Waiting for playmates')) {
      const companion = state.entities.find((candidate) =>
        candidate.id === entity.childLeisureTargetId && candidate.alive);
      if (companion) {
        const playSite = entity.childPlaySite;
        if (entity.childLeisureActivity === 'playing'
          && playSite?.day === getAbsoluteCalendarDay(state.tick)
          && playSite.phase === hour
          && playSite.mateId === companion.id) {
          return {
            kind: 'play-site',
            label: `Play area with ${childPlayCompanionLabel(state, entity, companion)}`,
            entityId: companion.id, x: playSite.x, y: playSite.y,
          };
        }
        return {
          kind: entity.childLeisureActivity === 'playing' ? 'playmate' : 'guardian',
          label: citizenGivenName(companion),
          entityId: companion.id,
          x: companion.x, y: companion.y,
        };
      }
    }
    if (!entity.isJuvenile && entity.huntTargetId != null) {
      const huntTarget = state.entities.find((candidate) => candidate.id === entity.huntTargetId && candidate.alive);
      if (huntTarget) {
        return { kind: 'hunt', label: huntTarget.name || huntTarget.type, entityId: huntTarget.id, x: huntTarget.x, y: huntTarget.y };
      }
    }
    if (!entity.isJuvenile && entity.combatTicks != null && entity.combatTicks > 0) {
      return { kind: 'combat', label: 'Combat', x: entity.x, y: entity.y };
    }
    return null;
  })();

  let blockedReason: string | null = null;
  const assignedWorkplace = entity.workerBuildingId == null
    ? null
    : state.buildings.find((building) => building.id === entity.workerBuildingId) ?? null;
  const isAssignedConstruction = Boolean(workplace && !workplace.completed && workplace.occupants.includes(entity.id));
  if (entity.residenceBuildingId != null && !homeBuilding) blockedReason = 'Assigned home is unavailable';
  else if (entity.workerBuildingId != null && !assignedWorkplace && !isAssignedConstruction) blockedReason = 'Assigned workplace is unavailable';
  else if (workplace && !workplace.completed && !isAssignedConstruction) blockedReason = 'Construction site is unavailable';

  // Show the actual duty interval the policy owner produced, never the ordinary window in its place.
  const dutyWindow = shift.current ?? shift.upcoming ?? null;
  const dutyStartHour = dutyWindow ? getHourOfDay(dutyWindow.startTick) : null;
  const dutyEndHour = dutyWindow ? getHourOfDay(dutyWindow.endTick) : null;
  const dutyKindLabel = dutyWindow?.kind === 'venue' ? 'Individual venue shift'
    : dutyWindow?.kind === 'hospital' ? 'Hospital shift'
      : dutyWindow?.kind === 'prison' ? 'Prison watch'
        : null;
  const dutyRange = dutyStartHour !== null && dutyEndHour !== null
    ? getWorkScheduleLabel({ startHour: dutyStartHour, endHour: dutyEndHour })
    : null;
  const dutyLabel = dutyRange === null ? 'No assigned duty'
    : dutyKindLabel === null ? dutyRange : `${dutyKindLabel} · ${dutyRange}`;

  return {
    activity,
    schedule: isSchoolAge(entity) ? {
      label: 'School — weekdays 09:00–15:00',
      startHour: SCHOOL_START_HOUR,
      endHour: SCHOOL_END_HOUR,
      onShift: isSchoolTime(state.tick, hour),
    } : {
      label: entity.isJuvenile ? 'Child — no work schedule' : dutyLabel,
      startHour: dutyStartHour,
      endHour: dutyEndHour,
      onShift: !entity.isJuvenile && shift.onShift,
    },
    home: homeBuilding ? { id: homeBuilding.id, label: labelFor(homeBuilding) } : null,
    workplace: workplace ? { id: workplace.id, label: labelFor(workplace), ...(assignment.trainingSite ? { apprenticeship: true } : {}), ...(shift.patrolAssignment ? { patrol: true as const } : {}) } : null,
    target,
    blockedReason,
    workReason,
    transition: previousActivity && previousActivity !== activity
      ? { from: previousActivity, to: activity, observedAtTick: state.tick }
      : null,
    observedAtTick: state.tick,
  };
}