import { findStaffedBuildings } from './buildings';
import type { WorldState, Entity, Building } from './gameTypes';
import { BuildingType, EntityType, JobType, PATH_CELL } from './gameTypes';
import { TICKS_PER_HOUR } from './dayCycle';
import { isWorkDay } from './dayCycleClock';
import { SCHOOL_MIN_AGE, SCHOOL_CHILDREN_PER_TEACHER } from './gameConstants';
import { HUMAN_ADULT_MIN_AGE } from './daycycleconstants';
import { addNotification } from './simEffects';
import { citizenFullName } from './citizenId';
import { logEvent } from './eventLog';
import { isPlayerHuman } from './playerHuman';
import { adjustHumanStamina } from './simulation/humanPhysiology';
import { CAREER_SPECIALIZATION, careerServiceFactor } from './careers/careerProgression';
import { evaluateAptitudeInfluence } from './personality/traitEvaluation';
import { isAtBuildingReach } from './buildingAccess';
import { commuteDistanceFromResidence } from './simulation/humanMovement';
import { getCurrentPathGrid } from './pathfinding';
import { quoteBuildingCommute, commuteLeadHoursFor, MAX_ASSIGNABLE_COMMUTE_HOURS, straightLineCommuteLowerBoundHours, beginCommuteRoutePass } from './commuteReach';
import { SPECIES_CONFIG } from './speciesConfig';

/** School days for basic graduation perks. */
export const SCHOOL_GRADUATION_DAYS = 120;
/** School days for the intermediate education tier. */
export const SCHOOL_EDUCATED_DAYS = 135;
/** School days for full education tier. */
export const SCHOOL_FULL_EDUCATION_DAYS = 150;

/** Hard ceiling on one school's pupils — the two-teacher building's twenty seats. */
export const SCHOOL_MAX_CHILDREN = 20;

export const SCHOOL_START_HOUR = 9;
export const SCHOOL_END_HOUR = 15;
export const SCHOOL_HOURS_PER_DAY = SCHOOL_END_HOUR - SCHOOL_START_HOUR;

export function isSchoolTime(tick: number, hourOfDay: number): boolean {
  return isWorkDay(tick) && hourOfDay >= SCHOOL_START_HOUR && hourOfDay < SCHOOL_END_HOUR;
}

/** The one age-band rule for enrollment and its read-only projections. */
export function isSchoolAge(child: Entity): boolean {
  return child.alive && isPlayerHuman(child)
    && child.age >= SCHOOL_MIN_AGE && child.age < HUMAN_ADULT_MIN_AGE;
}

/** Only an actual persisted seat is a duty destination, not a speculative roster match. */
export function getAssignedSchool(child: Entity, buildings: readonly Building[]): Building | undefined {
  if (!isSchoolAge(child)) return undefined;
  return findStaffedSchools(buildings).find((school) => school.id === child.schoolBuildingId);
}

/** School owns the class and pre-class commute window; movement only executes it. */
export function resolveSchoolSchedule(
  child: Entity,
  school: Building | undefined,
  home: Building | undefined,
  tick: number,
  hourOfDay: number,
  walkSpeed = SPECIES_CONFIG[EntityType.Human].speed,
): { onShift: boolean; commuteDue: boolean } {
  if (!school || !isSchoolAge(child)) return { onShift: false, commuteDue: false };
  const onShift = isSchoolTime(tick, hourOfDay);
  if (!isWorkDay(tick) || hourOfDay >= SCHOOL_START_HOUR
    || hourOfDay < SCHOOL_START_HOUR - MAX_ASSIGNABLE_COMMUTE_HOURS) {
    return { onShift, commuteDue: false };
  }
  const quote = quoteBuildingCommute(home ?? child, school, walkSpeed);
  const leadHours = quote.status === 'priced'
    ? Math.min(MAX_ASSIGNABLE_COMMUTE_HOURS, Math.ceil(quote.leadHours))
    : MAX_ASSIGNABLE_COMMUTE_HOURS;
  return { onShift, commuteDue: hourOfDay >= SCHOOL_START_HOUR - leadHours };
}

/** Attend at least half of the six-hour classroom day to earn one school day. */
export const SCHOOL_DAY_MIN_HOURS = SCHOOL_HOURS_PER_DAY * 0.5;
/** The same threshold expressed in ticks — the unit `schoolTicksToday` is actually counted in. */
export const SCHOOL_DAY_MIN_TICKS = Math.floor(SCHOOL_DAY_MIN_HOURS * TICKS_PER_HOUR);

/** A school's seats: ten per assigned teacher, never more than the building's ceiling. */
export function schoolCapacity(school: Building): number {
  return Math.min(SCHOOL_MAX_CHILDREN, school.occupants.length * SCHOOL_CHILDREN_PER_TEACHER);
}

export function findStaffedSchools(buildings: readonly Building[]): Building[] {
  return findStaffedBuildings(buildings, BuildingType.School);
}

export function findNearestStaffedSchool(
  child: Entity,
  schools: readonly Building[],
  reserved?: ReadonlyMap<number, number>,
): Building | undefined {
  if (schools.length === 0) return undefined;
  let best: Building | undefined;
  let bestDist = Infinity;
  for (const school of schools) {
    // Skip schools already at capacity (children reserved earlier this pass).
    if ((reserved?.get(school.id) ?? 0) >= schoolCapacity(school)) continue;
    const cx = school.x;
    const cy = school.y;
    const dist = Math.hypot(child.x - cx, child.y - cy);
    if (dist < bestDist) {
      bestDist = dist;
      best = school;
    }
  }
  return best;
}

interface SchoolRouteOption {
  school: Building;
  cost: number;
}

/** Impossible even at the best road speed is a final verdict, not a pending path search. */
function schoolWithinPossibleReach(origin: Entity | Building, school: Building, walkSpeed: number): boolean {
  return straightLineCommuteLowerBoundHours(origin, school, walkSpeed) <= MAX_ASSIGNABLE_COMMUTE_HOURS;
}

/** Price only potentially viable vacancies; preserve the distinction between pending and rejected. */
function priceSchoolRoutes(
  child: Entity,
  home: Building | undefined,
  schools: readonly Building[],
  reserved: ReadonlyMap<number, number> | undefined,
  walkSpeed: number,
): { options: SchoolRouteOption[]; pending: Set<number> } {
  const gridReady = !!getCurrentPathGrid();
  const options: SchoolRouteOption[] = [];
  const pending = new Set<number>();
  for (const school of schools) {
    if ((reserved?.get(school.id) ?? 0) >= schoolCapacity(school)
      || !schoolWithinPossibleReach(home ?? child, school, walkSpeed)) continue;
    const route = gridReady ? quoteBuildingCommute(home ?? child, school, walkSpeed) : null;
    if (route?.status === 'pending') {
      pending.add(school.id);
      continue;
    }
    if (route?.status === 'unreachable') continue;
    const distance = route?.status === 'priced'
      ? route.costTiles * PATH_CELL : commuteDistanceFromResidence(child, home, school);
    const hours = route?.status === 'priced'
      ? route.leadHours : commuteLeadHoursFor(distance, walkSpeed);
    if (hours <= MAX_ASSIGNABLE_COMMUTE_HOURS) options.push({ school, cost: distance });
  }
  options.sort((a, b) => a.cost - b.cost);
  return { options, pending };
}

export function findSchoolForChild(
  child: Entity,
  buildings: readonly Building[],
  reserved?: ReadonlyMap<number, number>,
  reviewTransfer = false,
  walkSpeed = SPECIES_CONFIG[EntityType.Human].speed,
): Building | undefined {
  const schools = findStaffedSchools(buildings);
  const home = buildings.find((b) => b.id === child.residenceBuildingId);
  const current = schools.find((b) => b.id === child.schoolBuildingId);
  if (current && !reviewTransfer && (reserved?.get(current.id) ?? 0) < schoolCapacity(current)
    && schoolWithinPossibleReach(home ?? child, current, walkSpeed)) return current;

  const { options, pending } = priceSchoolRoutes(child, home, schools, reserved, walkSpeed);
  const best = options[0];
  const incumbent = options.find((option) => option.school.id === current?.id);
  if (current && pending.has(current.id)) return current;
  if (!incumbent) return best?.school;
  if (pending.size || !best || current?.id === best.school.id) return incumbent.school;
  if (incumbent.cost - best.cost < 12 || best.cost > incumbent.cost * 0.75) return incumbent.school;
  return best.school;
}

interface SchoolPlacementPupil {
  child: Entity;
  options?: SchoolRouteOption[];
}

/** Find an augmenting vacancy path without discarding any enrolled child's seat. */
function matchSchoolVacancies(
  waiting: readonly SchoolPlacementPupil[],
  assignments: ReadonlyMap<number, Building>,
  children: readonly Entity[],
  optionsFor: (child: Entity) => SchoolRouteOption[],
): Map<number, Building> {
  const matches = new Map<number, Building>();
  const bySchool = new Map<number, SchoolPlacementPupil[]>();
  for (const child of children) {
    const current = assignments.get(child.id);
    if (!current) continue;
    const pupils = bySchool.get(current.id) ?? [];
    pupils.push({ child });
    bySchool.set(current.id, pupils);
  }
  const place = (pupil: SchoolPlacementPupil, visited: Set<number>): boolean => {
    const options = pupil.options ??= optionsFor(pupil.child);
    for (const { school } of options) {
      if (visited.has(school.id)) continue;
      const occupants = bySchool.get(school.id) ?? [];
      if (occupants.length >= schoolCapacity(school)) continue;
      occupants.push(pupil);
      bySchool.set(school.id, occupants);
      matches.set(pupil.child.id, school);
      return true;
    }
    for (const { school } of options) {
      if (visited.has(school.id)) continue;
      visited.add(school.id);
      const occupants = bySchool.get(school.id) ?? [];
      for (let i = 0; i < occupants.length; i++) {
        if (occupants[i].child.indoorBuildingId === school.id || !place(occupants[i], visited)) continue;
        occupants[i] = pupil;
        matches.set(pupil.child.id, school);
        return true;
      }
    }
    return false;
  };
  // Scarce confirmed options first; ties retain the world's existing order.
  for (const pupil of [...waiting].sort((a, b) => a.options!.length - b.options!.length)) {
    if (pupil.options!.length) place(pupil, new Set());
  }
  return matches;
}

/** Keep existing seats first; review closer schools on a new day. */
export function syncSchoolAssignments(
  humans: readonly Entity[],
  buildings: readonly Building[],
  reviewTransfers: boolean,
  walkSpeed: number,
): Map<number, Building> {
  const assignments = new Map<number, Building>();
  const schools = findStaffedSchools(buildings);
  const staffed = new Map(schools.map((school) => [school.id, school]));
  const buildingsById = new Map(buildings.map((building) => [building.id, building]));
  const reserved = new Map<number, number>();
  const children = humans.filter(isSchoolAge);
  // A settler who is no longer a pupil holds no seat: released here, where it is assigned, so no
  // later reader (school rosters, housing commute scoring) walks a graduate to school.
  const pupilIds = new Set(children.map((child) => child.id));
  for (const human of humans) {
    if (!human.alive || !isPlayerHuman(human) || pupilIds.has(human.id)) continue;
    if (human.schoolBuildingId != null) human.schoolBuildingId = undefined;
  }
  for (const child of children) {
    const current = staffed.get(child.schoolBuildingId ?? -1);
    const home = buildingsById.get(child.residenceBuildingId ?? -1);
    if (!current || (reserved.get(current.id) ?? 0) >= schoolCapacity(current)
      || (home != null && !schoolWithinPossibleReach(home, current, walkSpeed))) {
      child.schoolBuildingId = undefined;
      continue;
    }
    assignments.set(child.id, current);
    reserved.set(current.id, (reserved.get(current.id) ?? 0) + 1);
  }
  if (reviewTransfers || assignments.size < children.length) beginCommuteRoutePass();
  if (reviewTransfers) {
    for (const child of children) {
      const current = assignments.get(child.id);
      if (!current) continue;
      reserved.set(current.id, (reserved.get(current.id) ?? 1) - 1);
      const selected = findSchoolForChild(child, buildings, reserved, true, walkSpeed);
      if (selected) {
        assignments.set(child.id, selected);
        reserved.set(selected.id, (reserved.get(selected.id) ?? 0) + 1);
      } else assignments.delete(child.id);
      child.schoolBuildingId = selected?.id;
    }
  }
  const waiting = children.filter((child) => !assignments.has(child.id));
  if (!waiting.length || !schools.some((school) => (reserved.get(school.id) ?? 0) < schoolCapacity(school))) return assignments;
  const optionsFor = (child: Entity): SchoolRouteOption[] =>
    priceSchoolRoutes(child, buildingsById.get(child.residenceBuildingId ?? -1), schools, undefined, walkSpeed).options;
  const candidates = waiting.map((child) => ({ child, options: optionsFor(child) }));
  const matched = matchSchoolVacancies(candidates, assignments, children, optionsFor);
  for (const child of children) {
    const school = matched.get(child.id);
    if (school) {
      child.schoolBuildingId = school.id;
      assignments.set(child.id, school);
    }
  }
  return assignments;
}

export function isChildAtSchool(child: Entity, school: Building): boolean {
  // Inside the footprint counts too: a pupil who walked in is in class between yard slots.
  if (Math.abs(child.x - school.x) <= school.width / 2
    && Math.abs(child.y - school.y) <= school.height / 2) return true;
  return isAtBuildingReach(child, school);
}

/** One classroom staffing observation: physically present, and whether an eligible specialist teaches. */
export function schoolInstructionStatus(
  school: Building,
  entityById: ReadonlyMap<number, Entity>,
): 'absent' | 'present' | 'specialist' {
  let present = false;
  for (const id of school.occupants) {
    const teacher = entityById.get(id);
    if (!teacher?.alive || !isAtBuildingReach(teacher, school)) continue;
    present = true;
    if (teacher.age >= HUMAN_ADULT_MIN_AGE && isPlayerHuman(teacher)
      && teacher.job === JobType.Teacher && teacher.workerBuildingId === school.id
      && teacher.prisonBuildingId == null && teacher.raidDeploymentId == null
      && careerServiceFactor(teacher, JobType.Teacher) > 1) return 'specialist';
  }
  return present ? 'present' : 'absent';
}

/**
 * The schooling owner's reason this settler has no classroom seat, or `null` when the seat rule would
 * take them. Pass the pass's `reserved` tally to ask the same question in the tick's world order.
 */
export function getSchoolingBlockReason(
  child: Entity,
  buildings: readonly Building[],
  reserved?: ReadonlyMap<number, number>,
): string | null {
  if (child.age < SCHOOL_MIN_AGE) return `Too young — school starts at age ${SCHOOL_MIN_AGE}`;
  if (child.age >= HUMAN_ADULT_MIN_AGE) return 'Grown up — past school age';
  const schools = buildings.filter((b) => b.type === BuildingType.School);
  if (schools.length === 0) return 'No school built';
  if (!schools.some((b) => b.completed)) return 'School still under construction';
  const staffed = findStaffedSchools(buildings);
  if (staffed.length === 0) return 'School has no teacher assigned';
  if (findSchoolForChild(child, buildings, reserved)) return 'Awaiting school assignment';
  if (staffed.every((school) => (reserved?.get(school.id) ?? 0) >= schoolCapacity(school))) {
    return 'Every classroom is full';
  }
  return 'No school within two hours of home';
}

export interface SchoolRosterEntry {
  schoolId: number;
  /** Children the tick sends to this school, in world order. */
  pupils: Entity[];
  /** The subset physically inside the classroom during class hours right now. */
  inClassNow: Entity[];
}

/** Read the same persisted school seats as the simulation, without changing them. */
export function buildSchoolRosters(
  buildings: readonly Building[],
  humans: readonly Entity[],
  tick: number,
  hourOfDay: number,
): Map<number, SchoolRosterEntry> {
  const rosters = new Map<number, SchoolRosterEntry>();
  const schools = new Map(findStaffedSchools(buildings).map((school) => [school.id, school]));
  const children = humans.filter(isSchoolAge);
  const reserved = new Map<number, number>();
  const assigned = new Map<number, Building>();
  for (const child of children) {
    const school = schools.get(child.schoolBuildingId ?? -1);
    if (!school || (reserved.get(school.id) ?? 0) >= schoolCapacity(school)) continue;
    assigned.set(child.id, school);
    reserved.set(school.id, (reserved.get(school.id) ?? 0) + 1);
  }
  // This is a read-only roster of actual persisted seats. Enrollment belongs only to
  // syncSchoolAssignments; a hypothetical match must not appear as an enrolled pupil.
  const byId = new Map(humans.map((human) => [human.id, human]));
  const teacherPresent = new Map<number, boolean>();
  for (const [id, school] of schools) teacherPresent.set(id, schoolInstructionStatus(school, byId) !== 'absent');
  for (const child of children) {
    const school = assigned.get(child.id);
    if (!school) continue;
    let entry = rosters.get(school.id);
    if (!entry) {
      entry = { schoolId: school.id, pupils: [], inClassNow: [] };
      rosters.set(school.id, entry);
    }
    entry.pupils.push(child);
    // A class needs its teacher there — the same presence the school-day credit requires.
    if (isAttendingSchool(child, school, hourOfDay, teacherPresent.get(school.id) === true, tick)) {
      entry.inClassNow.push(child);
    }
  }
  return rosters;
}

/** One school's roster — a view over `buildSchoolRosters` for the building inspector. */
export function getSchoolRoster(
  school: Building,
  buildings: readonly Building[],
  humans: readonly Entity[],
  tick: number,
  hourOfDay: number,
): SchoolRosterEntry {
  const entry = buildSchoolRosters(buildings, humans, tick, hourOfDay).get(school.id);
  return entry ?? { schoolId: school.id, pupils: [], inClassNow: [] };
}

/** Player-facing summary of a roster — the inspector renders these strings verbatim. */
export function describeSchoolRoster(
  entry: SchoolRosterEntry,
  hasTeacher: boolean,
  capacity: number,
): { headline: string; emptyHint: string | null; classroomFull: boolean } {
  return {
    headline: `Pupils ${entry.pupils.length}/${capacity}`,
    emptyHint: entry.pupils.length > 0
      ? null
      : hasTeacher
        ? 'No pupils yet — children enroll at an available staffed school.'
        : 'No teacher assigned — children only attend a staffed school.',
    classroomFull: capacity > 0 && entry.pupils.length >= capacity,
  };
}

/** One reason this settler set is out of school, with how many of them it holds. */
interface SchoolingReasonCount {
  /** The owner's own reason, exactly as {@link getSchoolingBlockReason} states it. */
  reason: string;
  count: number;
}

const EDUCATION_TIER_LABELS = ['Uneducated', 'Schooled', 'Educated', 'Scholar'] as const;

/** Village-wide schooling answer: the population, the seats, and why each unseated child is out. */
export interface SchoolingSummary {
  /** Settlers below `SCHOOL_MIN_AGE` — school is not open to them yet. */
  tooYoung: number;
  /** Children in the school-age band the tick enrols (`SCHOOL_MIN_AGE` to graduation). */
  schoolAge: number;
  /** School-age children with an actual, persisted school seat. */
  enrolled: number;
  /** Enrolled children inside a classroom during class hours right now. */
  inClassNow: number;
  /** Whether the clock is in a school shift at all; outside it nobody is in class. */
  classHours: boolean;
  /** Every school-age child without a seat, counted by the owner's reason. */
  outOfSchool: SchoolingReasonCount[];
  /** Mutually exclusive education levels of current living adult player humans. */
  adultEducation: { label: string; count: number }[];
}

/**
 * Every child in the village, seated or not, with the owner's reason for each unseated one — the
 * aggregate a per-school roster cannot give when no school exists.
 */
export function summarizeSchooling(
  state: WorldState,
  tick: number,
  hourOfDay: number,
): SchoolingSummary {
  const children = state.entities.filter(
    (e) => e.alive && e.type === EntityType.Human && e.age < HUMAN_ADULT_MIN_AGE && isPlayerHuman(e),
  );
  const adultCounts = [0, 0, 0, 0];
  for (const person of state.entities) {
    if (!person.alive || !isPlayerHuman(person) || person.age < HUMAN_ADULT_MIN_AGE || person.isJuvenile) continue;
    adultCounts[getCompletedEducationTier(person)]++;
  }
  const adultEducation = EDUCATION_TIER_LABELS.map((label, tier) => ({ label, count: adultCounts[tier] }));
  const classHours = isSchoolTime(tick, hourOfDay);
  // Pass every settler: the roster reads teacher presence from the same list it seats children in.
  const rosters = buildSchoolRosters(state.buildings, state.entities, tick, hourOfDay);
  const enrolledIds = new Set<number>();
  const reserved = new Map<number, number>();
  let inClassNow = 0;
  for (const [schoolId, entry] of rosters) {
    reserved.set(schoolId, entry.pupils.length);
    for (const child of entry.pupils) enrolledIds.add(child.id);
    inClassNow += entry.inClassNow.length;
  }
  const buckets = new Map<string, number>();
  let tooYoung = 0;
  let schoolAge = 0;
  for (const child of children) {
    if (child.age < SCHOOL_MIN_AGE) {
      tooYoung++;
      continue;
    }
    schoolAge++;
    if (enrolledIds.has(child.id)) continue;
    const reason = getSchoolingBlockReason(child, state.buildings, reserved);
    if (reason) buckets.set(reason, (buckets.get(reason) ?? 0) + 1);
  }
  const outOfSchool = [...buckets].map(([reason, count]) => ({ reason, count }));
  outOfSchool.sort((a, b) => b.count - a.count);
  return { tooYoung, schoolAge, enrolled: enrolledIds.size, inClassNow, classHours, outOfSchool, adultEducation };
}

/** Player-facing schooling breakdown — the panel prints these strings verbatim. */
export function describeSchoolingSummary(
  summary: SchoolingSummary,
): { headline: string; lines: string[]; notes: string[] } {
  const lines = summary.outOfSchool.map(
    ({ reason, count }) => `${count} ${count === 1 ? 'child' : 'children'} — ${reason}`,
  );
  const notes: string[] = [];
  if (summary.tooYoung > 0) {
    notes.push(`${summary.tooYoung} younger than ${SCHOOL_MIN_AGE} — not school age yet.`);
  }
  if (summary.schoolAge > 0 && !summary.classHours) {
    notes.push('Outside school hours — classes run weekdays from 09:00 to 15:00.');
  } else if (summary.classHours && summary.enrolled > summary.inClassNow) {
    notes.push(`${summary.enrolled - summary.inClassNow} enrolled children not in class right now — still walking or busy.`);
  }
  const headline = summary.schoolAge === 0
    ? 'No children of school age in the village.'
    : `${summary.enrolled} of ${summary.schoolAge} school-age children have a seat`
      + (summary.classHours ? ` · ${summary.inClassNow} in class now.` : '.');
  return { headline, lines, notes };
}

export function creditChildSchoolDay(child: Entity): void {
  const ticks = child.schoolTicksToday ?? 0;
  // The catalog's learning activity sets how much class time this pupil needs for one school day.
  const requiredTicks = SCHOOL_DAY_MIN_TICKS / evaluateAptitudeInfluence(child, 'learning').factor;
  // Only actual specialist-taught ticks contribute extra learning; raw attendance stays unchanged.
  const specialistTicks = Math.min(ticks, Math.max(0, child.schoolSpecialistTicksToday ?? 0));
  const instructionalTicks = ticks + specialistTicks * (CAREER_SPECIALIZATION.serviceFactor - 1);
  if (instructionalTicks >= requiredTicks) {
    child.schoolDays = (child.schoolDays ?? 0) + 1;
  }
  child.schoolTicksToday = 0;
  child.schoolSpecialistTicksToday = undefined;
}

/** One witnessed classroom attendance rule for credit, schoolyard events and projections. */
export function isAttendingSchool(
  child: Entity,
  school: Building | undefined,
  hourOfDay: number,
  teacherPresent: boolean,
  tick: number,
): boolean {
  return school != null && isSchoolAge(child) && child.schoolBuildingId === school.id
    && teacherPresent && isSchoolTime(tick, hourOfDay) && isChildAtSchool(child, school);
}

export function recordChildSchoolTick(
  child: Entity,
  school: Building | undefined,
  hourOfDay: number,
  teacherPresent: boolean,
  tick: number,
  specialistPresent = false,
): void {
  if (!isAttendingSchool(child, school, hourOfDay, teacherPresent, tick)) return;
  child.schoolTicksToday = (child.schoolTicksToday ?? 0) + 1;
  if (specialistPresent) child.schoolSpecialistTicksToday = (child.schoolSpecialistTicksToday ?? 0) + 1;
}

export function getEducationTier(schoolDays: number): 0 | 1 | 2 | 3 {
  if (schoolDays < SCHOOL_GRADUATION_DAYS) return 0;
  if (schoolDays < SCHOOL_EDUCATED_DAYS) return 1;
  if (schoolDays < SCHOOL_FULL_EDUCATION_DAYS) return 2;
  return 3;
}

/** One qualification projection for the citizen label and the adult education census. */
function getCompletedEducationTier(entity: Pick<Entity, 'schoolDays' | 'educated'>): 0 | 1 | 2 | 3 {
  if (!entity.educated) return 0;
  const tier = getEducationTier(entity.schoolDays ?? 0);
  return tier === 0 ? 1 : tier; // legacy educated settlers may have no recorded school days
}

export function formatEducationLabel(entity: Pick<Entity, 'isJuvenile' | 'schoolDays' | 'educated'>): string | null {
  if (entity.isJuvenile) {
    const days = entity.schoolDays ?? 0;
    if (days <= 0) return null;
    return `📚 ${days} school day${days === 1 ? '' : 's'}`;
  }
  const tier = getCompletedEducationTier(entity);
  if (tier === 0) return null;
  const icon = tier === 3 ? '🎓' : tier === 2 ? '📖' : '📘';
  return `${icon} ${EDUCATION_TIER_LABELS[tier]}`;
}

export function applyEducationGraduation(state: WorldState, entity: Entity): void {
  // Schooling may accrue throughout ages 6–17, but graduation is adulthood-only.
  if (entity.age < HUMAN_ADULT_MIN_AGE) return;
  const days = entity.schoolDays ?? 0;
  const tier = getEducationTier(days);
  if (tier === 0) return;
  if (entity.educated) return;

  entity.educated = true;
  // Graduation does not change the fixed 0–100 physiological capacity.
  const staminaBonus = tier === 3 ? 1 : tier === 2 ? 0.6 : 0.4;
  adjustHumanStamina(entity, staminaBonus);

  const label = citizenFullName(entity);
  const detail =
    tier === 3
      ? `${label} graduated with honors — eligible for grandmaster apprenticeship`
      : tier === 2
        ? `${label} graduated — eligible for apprenticeship training`
        : `${label} finished basic schooling — ready to work`;

  addNotification(state, 'Graduation', detail, 'success');
  logEvent(state, 'event', detail, entity.name);
}

/**
 * Up to +15% research speed when most adults attended school, priced once by the collective DNA.
 * The education share is this owner's baseline; the catalog's research factor multiplies it.
 */
export function getEducationResearchMultiplier(humans: Entity[]): number {
  const adults = humans.filter((h) => h.alive && isPlayerHuman(h) && h.age >= HUMAN_ADULT_MIN_AGE);
  if (adults.length === 0) return 1;
  const educated = adults.filter((h) => h.educated).length;
  let dnaFactorSum = 0;
  for (const adult of adults) dnaFactorSum += evaluateAptitudeInfluence(adult, 'research').factor;
  return (1 + (educated / adults.length) * 0.15) * (dnaFactorSum / adults.length);
}
