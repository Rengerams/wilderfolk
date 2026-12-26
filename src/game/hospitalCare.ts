/**
 * Hospital ↔ people: visits, treatments, doctor-on-duty care.
 */
import { personDayRoll } from './simRng';
import type { Building, Entity, WorldState } from './gameTypes';
import { BuildingType, JobType } from './gameTypes';
import { PRODUCTION_INTERVAL, TICKS_PER_DAY } from './dayCycle';
import { getAbsoluteCalendarDay } from './dayCycleClock';
import { addFloatingText } from './simEffects';
import { addReputation } from './simHelpers';
import { isDialogueBusy } from './humanChat';
import { requestDialogue, dialogueHoursFromNominalTicks } from './dialogueTrees';
import { gainSkill } from './skills';
import { careerServiceFactor } from './careers/careerProgression';
import { HUMAN_ADULT_MIN_AGE } from './daycycleconstants';
import { isPlayerHuman } from './playerHuman';
import { spendFood } from './economyLedger';
import { HUMAN_NEEDS, adjustHumanStamina, getHumanStaminaRatio } from './simulation/humanPhysiology';
import { getPregnancyProgressFraction } from './pregnancy';
import { isPregnancyHospitalDue } from './simulation/humanLifecycle';
import { getBuildingCenter } from './buildingGeometry';
import { isAtBuildingReach } from './buildingAccess';
import { isAssignableHome } from './housingModel';

/** Flat reputation a staffed hospital grants on each production interval. */
export const HOSPITAL_REPUTATION_PER_INTERVAL = 2;

/** Most the ward round can add on top of the flat grant (`1 + min(2, treated)`). */
export const HOSPITAL_TREATMENT_REPUTATION_MAX = 3;

/** Days between staffed-hospital grants — `PRODUCTION_INTERVAL.hospital`, for the UI copy. */
export const HOSPITAL_REPUTATION_INTERVAL_DAYS = PRODUCTION_INTERVAL.hospital / TICKS_PER_DAY;

/** Preventive care scales with real living, assigned doctors, not empty hospital buildings.
 * One doctor covers fifty residents; even full coverage only halves sudden-illness mortality.
 * The daily mortality caller samples this once before any deaths or roster changes.
 */
export function getPreventiveCareMortalityMultiplier(
  state: Pick<WorldState, 'humanPopulation'>,
  buildings: readonly Building[],
  entityById: ReadonlyMap<number, Entity>,
): number {
  const doctors = new Set<number>();
  for (const hospital of buildings) {
    if (!hospital.completed || hospital.type !== BuildingType.Hospital) continue;
    for (const id of hospital.occupants) {
      const doctor = entityById.get(id);
      if (doctor?.alive && isPlayerHuman(doctor) && doctor.job === JobType.Doctor
        && doctor.workerBuildingId === hospital.id && doctor.prisonBuildingId == null
        && doctor.raidDeploymentId == null) doctors.add(id);
    }
  }
  return 1 - 0.5 * Math.min(1, doctors.size * 50 / Math.max(1, state.humanPopulation));
}

/** Local observed care demand while ecological illness risk already exists: no new diagnosis or death roll. */
export function getLocalMedicalPressureHome(state: WorldState, homeId?: number): Building | null {
  const entityById = new Map(state.entities.map(entity => [entity.id, entity]));
  if (getPreventiveCareMortalityMultiplier(state, state.buildings, entityById) <= 0.5) return null;
  let best: Building | null = null;
  let bestCount = 1;
  for (const home of state.buildings) {
    if (!isAssignableHome(home) || (homeId != null && home.id !== homeId)) continue;
    let count = 0;
    for (const id of home.occupants) {
      const person = entityById.get(id);
      if (person && isPlayerHuman(person) && person.residenceBuildingId === home.id
        && person.prisonBuildingId == null && needsMedicalCare(person, state.tick)) count++;
    }
    if (count > bestCount || (count === bestCount && best && home.id < best.id)) {
      best = home;
      bestCount = count;
    }
  }
  return best;
}

/** How near the ward a settler must stand for the ward round to reach them, in world px. */
const HOSPITAL_WARD_RADIUS_PX = 70;

/**
 * The hospital's whole reputation grant for one production interval: the flat staffed grant plus
 * the ward round's grant. `dailyBuildingEconomy` only decides when the interval fires.
 */
export function grantHospitalIntervalReputation(
  state: WorldState,
  hospital: Building,
  humans: readonly Entity[],
): void {
  addReputation(state, HOSPITAL_REPUTATION_PER_INTERVAL);
  tickHospitalDailyCare(state, hospital, humans);
}

/**
 * The single player-facing description of the hospital reputation rule, rendered by both the
 * build tooltip and the More-tab guide so the advertised amount cannot drift.
 */
export function describeHospitalReputation(): string {
  return `Staffed: +${HOSPITAL_REPUTATION_PER_INTERVAL} reputation every ${HOSPITAL_REPUTATION_INTERVAL_DAYS} days,`
    + ` up to +${HOSPITAL_TREATMENT_REPUTATION_MAX} more when patients are treated. Admitted patients recover extra stamina while resting. Preventive care reduces sudden illness deaths by up to 50%, with one doctor per 50 residents.`;
}

export function isDoctorAtHospital(
  entity: Entity,
  buildings: readonly Building[],
): Building | undefined {
  if (entity.job !== JobType.Doctor || entity.workerBuildingId == null) return undefined;
  const h = buildings.find((b) => b.id === entity.workerBuildingId);
  if (!h || h.type !== BuildingType.Hospital || !h.completed) return undefined;
  return h;
}

/**
 * Whether this settler should seek medical care. `tick` is required: the grief window is an
 * absolute deadline, not something to compare with `0`.
 */
export function needsMedicalCare(entity: Entity, tick: number): boolean {
  if (!entity.alive || entity.isJuvenile === undefined) return false;
  if (isPregnancyHospitalDue(entity)) return true;
  const stamina = getHumanStaminaRatio(entity);
  // Normal end-of-day fatigue is handled by home sleep and off-duty breaks, not a hospital bed.
  // Use the physiology owner's existing critical exhaustion threshold (15% stamina).
  if (stamina < HUMAN_NEEDS.STAMINA_CRITICAL / 100) return true;
  if ((entity.griefUntilTick ?? 0) > tick && stamina < 0.7) return true;
  return false;
}

/** Admission-derived hospital rest: medical need, a staffed ward, and real indoor presence. */
export function isRestingHospitalPatient(
  patient: Entity,
  hospital: Building | undefined,
  tick: number,
  previousIndoorBuildingId?: number,
): boolean {
  if (!hospital || hospital.type !== BuildingType.Hospital || !hospital.completed
    || hospital.occupants.length === 0
    || previousIndoorBuildingId !== hospital.id || !isPlayerHuman(patient)
    || !needsMedicalCare(patient, tick)) return false;
  // buildingGeometry: x/y are the footprint centre, not the top-left corner.
  const centre = getBuildingCenter(hospital);
  const dx = patient.x - centre.x;
  const dy = patient.y - centre.y;
  return dx * dx + dy * dy <= HOSPITAL_WARD_RADIUS_PX ** 2;
}

/** How urgently this settler should seek the hospital (0–1). */
export function medicalUrgency(entity: Entity, tick: number): number {
  // Triage must never treat fatigue the admission rule considers healthy.
  const reason = medicalCareReason(entity, tick);
  if (reason === 'expecting') return 0.55 + 0.4 * getPregnancyProgressFraction(entity);
  if (reason === 'exhausted') return 0.85;
  if (reason === 'grieving') return 0.3;
  return 0;
}

/** The owner's own reason this settler needs care, or `null` — the roster renders it verbatim. */
export function medicalCareReason(entity: Entity, tick: number): string | null {
  if (!needsMedicalCare(entity, tick)) return null;
  if (isPregnancyHospitalDue(entity)) return 'expecting';
  if (getHumanStaminaRatio(entity) < HUMAN_NEEDS.STAMINA_CRITICAL / 100) return 'exhausted';
  return 'grieving';
}

/** One patient in the ward, with the owner's reason they are there. */
interface HospitalPatientEntry {
  entity: Entity;
  reason: string;
}

/** One hospital's roster — a view for the building inspector, derived like the school's. */
export interface HospitalRosterEntry {
  hospitalId: number;
  patients: HospitalPatientEntry[];
}

/** Who is in the ward: verified admissions only, each with the owner's reason for being there. */
export function getHospitalRoster(
  hospital: Building,
  entities: readonly Entity[],
  tick: number,
): HospitalRosterEntry {
  const patients: HospitalPatientEntry[] = [];
  for (const e of entities) {
    if (!e.alive || !isPlayerHuman(e)) continue;
    // Admission, not proximity: the same verified-ward test that grants hospital rest.
    if (!isRestingHospitalPatient(e, hospital, tick, e.indoorBuildingId)) continue;
    const reason = medicalCareReason(e, tick);
    if (reason) patients.push({ entity: e, reason });
  }
  patients.sort((a, b) => medicalUrgency(b.entity, tick) - medicalUrgency(a.entity, tick));
  return { hospitalId: hospital.id, patients };
}

/** Player-facing summary of a roster — the inspector renders these strings verbatim. */
export function describeHospitalRoster(
  entry: HospitalRosterEntry,
  hasDoctor: boolean,
): { headline: string; emptyHint: string | null } {
  return {
    headline: `In the ward ${entry.patients.length}`,
    emptyHint: entry.patients.length > 0
      ? null
      : hasDoctor
        ? 'Ward empty — settlers receive care for late pregnancy, critical exhaustion or grief.'
        : 'No doctor assigned — only a staffed hospital treats patients.',
  };
}

/** Nearest staffed hospital to walk to (undefined when already there, or none exist). */
export function pickHospitalWalkTarget(
  entity: Pick<Entity, 'x' | 'y'>,
  hospitals: readonly Building[],
): Building | undefined {
  let best: Building | undefined;
  let bestD = Infinity;
  for (const h of hospitals) {
    const centre = getBuildingCenter(h);
    const d = Math.hypot(entity.x - centre.x, entity.y - centre.y);
    if (d < bestD) {
      bestD = d;
      best = h;
    }
  }
  // Already at the ward (a walkable frontage is in reach) or no staffed hospital at all — stay put.
  return best && !isAtBuildingReach(entity, best) ? best : undefined;
}

/**
 * Apply treatment when a patient is at a staffed hospital.
 * Returns true if care was given.
 */
export function treatPatientAtHospital(
  state: WorldState,
  patient: Entity,
  hospital: Building,
  opts?: { doctorPresent?: boolean; doctorId?: number },
): boolean {
  if (!patient.alive || !isPlayerHuman(patient)) return false;
  if (hospital.occupants.length === 0) return false;

  const onSiteDoctors = [...new Set(hospital.occupants)].flatMap((id) => {
    const d = state.entities.find((e) => e.id === id && e.alive);
    return d && isAtBuildingReach(d, hospital) ? [d] : [];
  });
  const doctorOnSite = opts?.doctorPresent ?? onSiteDoctors.length > 0;
  const treatingDoctors = doctorOnSite && hospital.completed && hospital.type === BuildingType.Hospital
    ? onSiteDoctors.filter(d => d.id !== patient.id && isPlayerHuman(d) && d.age >= HUMAN_ADULT_MIN_AGE
      && d.job === JobType.Doctor && d.workerBuildingId === hospital.id && d.prisonBuildingId == null
      && d.raidDeploymentId == null && (opts?.doctorId == null || d.id === opts.doctorId))
    : [];
  const serviceFactor = treatingDoctors.length
    ? treatingDoctors.reduce((sum, d) => sum + careerServiceFactor(d, JobType.Doctor), 0) / treatingDoctors.length
    : 1;

  const strength = 0.55 + hospital.occupants.length * 0.2 + (doctorOnSite ? 0.35 : 0);
  const heal = Math.min(
    100 * (1 - getHumanStaminaRatio(patient)),
    (1.6 + strength * 2.8) * (patient.pregnant ? 0.7 : 1) * serviceFactor,
  );
  if (heal < 0.1) return false;

  // Light medicine cost occasionally — spend through the day ledger so the
  // "why is my food low?" view sees the medicine line like every other meal.
  if (state.resources.food >= 1 && personDayRoll(patient.id, state.tick, 902) < 0.25) {
    spendFood(state, 'medicine', 1);
  }

  // Treatment directly requests native stamina points from physiology.
  adjustHumanStamina(patient, heal);
  // Pregnancy progress is owned only by humanLifecycle.tickPregnancyAndBirth.

  // Only a doctor who actually treated the patient learns medicine; the roster alone is not work.
  for (const doctor of treatingDoctors) {
    gainSkill(state, doctor.id, JobType.Doctor, 0.08);
  }

  if (personDayRoll(patient.id, state.tick, 903) < 0.35) {
    addFloatingText(
      state,
      patient.x,
      patient.y - 16,
      doctorOnSite ? '❤ Treated' : '❤ Resting',
      '#f472b6',
      'brief',
    );
  }
  if (!isDialogueBusy(patient) && personDayRoll(patient.id, state.tick, 904) < 0.2) {
    requestDialogue({ eventKey: patient.pregnant ? 'hospital.patient.pregnant' : 'hospital.patient.other', speaker: patient, tick: state.tick, durationHours: dialogueHoursFromNominalTicks(48), selectionRoll: personDayRoll(patient.id, state.tick, 905) });
  }
  return true;
}

/** Doctor on shift: treat the neediest patient near the ward. */
export function doctorTreatNearby(
  state: WorldState,
  doctor: Entity,
  hospital: Building,
  patients: readonly Entity[],
): boolean {
  const centre = getBuildingCenter(hospital);
  // Doctor on site: at a reachable frontage of this ward, never a shifted footprint point.
  if (!isAtBuildingReach(doctor, hospital)) return false;

  let best: Entity | null = null;
  let bestU = 0;
  for (const p of patients) {
    if (p.id === doctor.id || !p.alive || !isPlayerHuman(p)) continue;
    const near = isAtBuildingReach(p, hospital)
      || Math.hypot(p.x - centre.x, p.y - centre.y) < HOSPITAL_WARD_RADIUS_PX;
    if (!near) continue;
    const u = medicalUrgency(p, state.tick);
    if (u > bestU) {
      bestU = u;
      best = p;
    }
  }
  if (!best || bestU < 0.2) return false;
  if (personDayRoll(doctor.id, state.tick, 901 + best.id) > 0.35) return false;

  const ok = treatPatientAtHospital(state, best, hospital, { doctorPresent: true, doctorId: doctor.id });
  if (ok && !isDialogueBusy(doctor) && personDayRoll(doctor.id, state.tick, 906) < 0.3) {
    requestDialogue({ eventKey: 'hospital.doctor', speaker: doctor, tick: state.tick, durationHours: dialogueHoursFromNominalTicks(44), selectionRoll: personDayRoll(doctor.id, state.tick, 907) });
  }
  return ok;
}

/**
 * Daily ward rounds — heal a few of the sickest settlers if they are near the hospital
 * or randomly "admit" urgent cases (teleport-free: only those already close).
 */
export function tickHospitalDailyCare(
  state: WorldState,
  hospital: Building,
  humans: readonly Entity[],
): void {
  if (!hospital.completed || hospital.occupants.length === 0) return;

  const centre = getBuildingCenter(hospital);
  const patients = humans
    .filter((h) => h.alive && isPlayerHuman(h) && needsMedicalCare(h, state.tick))
    .sort((a, b) => medicalUrgency(b, state.tick) - medicalUrgency(a, state.tick));

  let treated = 0;
  for (const p of patients) {
    if (treated >= 2 + hospital.occupants.length) break;
    const near = isAtBuildingReach(p, hospital)
      || Math.hypot(p.x - centre.x, p.y - centre.y) < HOSPITAL_WARD_RADIUS_PX;
    // The ward only treats patients who are actually at it; no remote/teleport-free contradiction.
    if (!near) continue;
    // Doctor presence is the ward's own occupant scan — a patient standing near the
    // building is not evidence that a doctor is on site.
    if (treatPatientAtHospital(state, p, hospital)) {
      treated++;
    }
  }

  if (treated > 0) {
    addReputation(state, 1 + Math.min(2, treated));
    logWardNote(state, hospital, treated);
  }
}

function logWardNote(state: WorldState, hospital: Building, n: number): void {
  // The daily ward pass runs at 18:00, so a `tick % 864` test could never be true; key the note to
  // the colony day instead, once every third day.
  if (getAbsoluteCalendarDay(state.tick) % 3 !== 0) return;
  const centre = getBuildingCenter(hospital);
  addFloatingText(
    state,
    centre.x,
    centre.y - 14,
    `🏥 ${n} treated`,
    '#f9a8d4',
    'brief',
  );
}
