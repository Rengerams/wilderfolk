/** District identity and boundaries are player-authored; existing owners retain all simulation rules. */
import type { WorldState } from './gameTypes';
import { BUILDING_JOB_TYPES, BuildingType, EntityType, type Building } from './gameTypes';
import { getBuildingCenter } from './buildingGeometry';
import { buildingAccessPoints } from './buildingAccess';
import { getReadOnlyPathGrid } from './pathfinding';
import { computeVillageHappiness } from './beautyGrid';
import { isAssignableHome, isImprisoned, getResidenceCapacity } from './housingModel';
import { isPlayerHuman } from './playerHuman';
import { HUMAN_ADULT_MIN_AGE } from './daycycleconstants';
import { buildWorkplaceIndexes, resolveHumanWorkplace } from './workforceSummary';
import { findStaffedSchools, isSchoolAge, schoolCapacity } from './education';
import { categoryForBuildingType } from './buildCatalog';
import { getBarracksGuardCount } from './defenseStructures';
import { isPredatorType } from './combat';
import { SPECIES_CONFIG } from './speciesConfig';
import { MAX_ASSIGNABLE_COMMUTE_HOURS, quoteBuildingCommute } from './commuteReach';
import { isStaffedHospital } from './humanHospitalBehavior';
import { isStaffedHotel } from './hotelStay';

export const DISTRICT_KINDS = ['residential', 'farming', 'industrial', 'civic', 'defensive', 'mixed'] as const;
export type DistrictKind = (typeof DISTRICT_KINDS)[number];

export interface DistrictDraft {
  readonly name: string;
  readonly kind: DistrictKind;
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly preferExpansion?: boolean;
}
export interface District extends DistrictDraft { readonly id: number }
export interface DistrictPlan { readonly nextId: number; readonly districts: readonly District[] }
const MAX_DISTRICTS = 64;
const MAX_NAME_LENGTH = 60;

export function isDistrictDraft(value: unknown): value is DistrictDraft {
  if (!value || typeof value !== 'object') return false;
  const draft = value as Partial<DistrictDraft>;
  return typeof draft.name === 'string' && draft.name.trim().length > 0
    && draft.name.trim().length <= MAX_NAME_LENGTH
    && DISTRICT_KINDS.some(kind => kind === draft.kind)
    && (draft.preferExpansion === undefined || typeof draft.preferExpansion === 'boolean')
    && [draft.left, draft.top, draft.right, draft.bottom].every(Number.isSafeInteger);
}

export function validateDistrictDraft(
  world: Pick<WorldState, 'width' | 'height' | 'districtPlan'>,
  draft: DistrictDraft,
  id?: number,
): string | null {
  if (!isDistrictDraft(draft)) return 'Enter a name, district type and whole-number boundaries.';
  if (draft.left < 0 || draft.top < 0 || draft.right > world.width || draft.bottom > world.height
    || draft.right <= draft.left || draft.bottom <= draft.top) return 'Draw a positive area entirely within the map.';
  const districts = world.districtPlan?.districts ?? [];
  if (id == null && (districts.length >= MAX_DISTRICTS || (world.districtPlan?.nextId ?? 1) >= Number.MAX_SAFE_INTEGER)) return 'District limit reached.';
  if (id != null && !districts.some(d => d.id === id)) return 'This district no longer exists.';
  for (const other of districts) {
    if (other.id === id) continue;
    if (other.name.toLowerCase() === draft.name.trim().toLowerCase()) return 'Choose a unique district name.';
    if (draft.left < other.right && draft.right > other.left && draft.top < other.bottom && draft.bottom > other.top) {
      return 'District boundaries cannot overlap.';
    }
  }
  return null;
}

/** Repair malformed or absent old-save records without inventing territory. */
export function normalizeDistrictPlan(value: unknown, width: number, height: number): DistrictPlan | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const raw = value as Partial<DistrictPlan>;
  if (!Array.isArray(raw.districts)) return undefined;
  const plan = { nextId: 1, districts: [] as District[] };
  for (const record of raw.districts) {
    if (!isDistrictDraft(record) || !('id' in record) || typeof record.id !== 'number'
      || !Number.isSafeInteger(record.id) || record.id < 1 || record.id >= Number.MAX_SAFE_INTEGER
      || plan.districts.some(d => d.id === record.id) || validateDistrictDraft({ width, height, districtPlan: plan }, record)) continue;
    plan.districts.push({ id: record.id, name: record.name.trim(), kind: record.kind,
      left: record.left, top: record.top, right: record.right, bottom: record.bottom,
      ...(record.preferExpansion ? { preferExpansion: true } : {}) });
    plan.nextId = Math.max(plan.nextId, record.id + 1);
  }
  if (typeof raw.nextId === 'number' && Number.isSafeInteger(raw.nextId) && raw.nextId > 0) {
    plan.nextId = Math.max(plan.nextId, raw.nextId);
  }
  return plan;
}

export function saveDistrict(world: WorldState, draft: DistrictDraft, id?: number): WorldState {
  if (validateDistrictDraft(world, draft, id)) return world;
  const plan = world.districtPlan ?? { nextId: 1, districts: [] };
  const record: District = { id: id ?? plan.nextId, name: draft.name.trim(), kind: draft.kind,
    left: draft.left, top: draft.top, right: draft.right, bottom: draft.bottom,
    ...(draft.preferExpansion ? { preferExpansion: true } : {}) };
  return { ...world, districtPlan: {
    nextId: id == null ? plan.nextId + 1 : plan.nextId,
    districts: id == null ? [...plan.districts, record] : plan.districts.map(d => d.id === id ? record : d),
  } };
}

export function removeDistrict(world: WorldState, id: number): WorldState {
  const plan = world.districtPlan;
  if (!plan || !plan.districts.some(d => d.id === id)) return world;
  return { ...world, districtPlan: { ...plan, districts: plan.districts.filter(d => d.id !== id) } };
}

/** Half-open boundaries ensure a building centre on a shared edge belongs to only one district. */
export function districtAt(districts: readonly District[], x: number, y: number): District | undefined {
  return districts.find(d => x >= d.left && x < d.right && y >= d.top && y < d.bottom);
}

const EXPANSION_KIND_BY_CATEGORY: Readonly<Record<string, DistrictKind>> = {
  housing: 'residential', food: 'farming', resources: 'industrial', industry: 'industrial',
  community: 'civic', defense: 'defensive',
};

/** A local preference only; callers still choose need, legality and accessibility. */
export function preferredDistrictsForBuilding(world: Pick<WorldState, 'districtPlan'>, type: BuildingType): District[] {
  const preferredKind = EXPANSION_KIND_BY_CATEGORY[categoryForBuildingType(type)];
  if (!preferredKind) return [];
  return (world.districtPlan?.districts ?? []).filter(d => d.preferExpansion
    && (d.kind === preferredKind || d.kind === 'mixed'));
}

export interface DistrictSummary {
  id: number;
  residents: number;
  adults: number;
  beds: number;
  workingResidents: number;
  idleResidents: number;
  jobs: number;
  incomingWorkers: number;
  outgoingWorkers: number;
  schoolAgeResidents: number;
  pupils: number;
  schoolSeats: number;
  hospitals: number;
  staffedHospitals: number;
  hotels: number;
  staffedHotels: number;
  buildingMix: Record<string, number>;
  underConstruction: number;
  completedBuildings: number;
  damagedBuildings: number;
  walkableSites: number | null;
  approachSites: number;
  defenses: number;
  barracksGuards: number;
  untamedPredators: number;
  happiness: number | null;
}

/** On-demand projection: assigned residents and effective jobs are attributed by building centre. */
export function summarizeDistricts(world: WorldState): DistrictSummary[] {
  const districts = world.districtPlan?.districts ?? [];
  if (!districts.length) return [];
  const grid = world.worldMap ? getReadOnlyPathGrid(world.worldMap, world.buildings) : null;
  const summaries = new Map<number, DistrictSummary>();
  const homes = new Map<number, { x: number; y: number }[]>();
  const buildingDistrict = new Map<number, DistrictSummary>();
  const barracks = new Map<number, Building[]>();
  const staffedSchools = new Map(findStaffedSchools(world.buildings).map(school => [school.id, school]));
  for (const district of districts) {
    summaries.set(district.id, { id: district.id, residents: 0, adults: 0, beds: 0, workingResidents: 0,
      idleResidents: 0, jobs: 0, incomingWorkers: 0, outgoingWorkers: 0, schoolAgeResidents: 0, pupils: 0,
      schoolSeats: 0, hospitals: 0, staffedHospitals: 0, hotels: 0, staffedHotels: 0,
      buildingMix: {}, underConstruction: 0,
      completedBuildings: 0, damagedBuildings: 0, walkableSites: grid ? 0 : null, approachSites: 0,
      defenses: 0, barracksGuards: 0, untamedPredators: 0, happiness: null });
    homes.set(district.id, []);
    barracks.set(district.id, []);
  }
  for (const building of world.buildings) {
    const { x, y } = getBuildingCenter(building);
    const district = districtAt(districts, x, y);
    const summary = district && summaries.get(district.id);
    if (!summary) continue;
    buildingDistrict.set(building.id, summary);
    if (!building.completed) { summary.underConstruction++; continue; }
    summary.completedBuildings++;
    const category = categoryForBuildingType(building.type);
    summary.buildingMix[category] = (summary.buildingMix[category] ?? 0) + 1;
    if (staffedSchools.has(building.id)) summary.schoolSeats += schoolCapacity(building);
    if (building.type === BuildingType.Hospital) {
      summary.hospitals++;
      if (isStaffedHospital(building)) summary.staffedHospitals++;
    }
    if (building.type === BuildingType.Hotel) {
      summary.hotels++;
      if (isStaffedHotel(building)) summary.staffedHotels++;
    }
    if (building.type === BuildingType.Barracks) barracks.get(summary.id)?.push(building);
    if (building.health < building.maxHealth) summary.damagedBuildings++;
    if (isAssignableHome(building)) summary.beds += getResidenceCapacity(building);
    if (isAssignableHome(building) || BUILDING_JOB_TYPES[building.type]) {
      summary.approachSites++;
      if (summary.walkableSites != null && grid && buildingAccessPoints(building, grid).length > 0) summary.walkableSites++;
    }
    if (building.type === BuildingType.Wall || building.type === BuildingType.WallGate
      || building.type === BuildingType.Watchtower || building.type === BuildingType.Barracks) summary.defenses++;
  }
  const indexes = buildWorkplaceIndexes(world.entities, world.buildings);
  for (const human of world.entities) {
    if (!human.alive) continue;
    if (isPredatorType(human.type) && human.tamedBy == null) {
      const area = districtAt(districts, human.x, human.y);
      const local = area && summaries.get(area.id);
      if (local) local.untamedPredators++;
    }
    if (!isPlayerHuman(human)) continue;
    const home = human.residenceBuildingId == null ? undefined : indexes.buildingById.get(human.residenceBuildingId);
    const resident = home && isAssignableHome(home) ? buildingDistrict.get(home.id) : undefined;
    if (resident && home) {
      resident.residents++;
      homes.get(resident.id)?.push(getBuildingCenter(home));
      if (human.age >= HUMAN_ADULT_MIN_AGE) resident.adults++;
      if (isSchoolAge(human)) {
        resident.schoolAgeResidents++;
        if (human.schoolBuildingId != null && staffedSchools.has(human.schoolBuildingId)) resident.pupils++;
      }
    }
    if (human.age < HUMAN_ADULT_MIN_AGE || isImprisoned(human)) continue;
    const workplace = resolveHumanWorkplace(human, world.buildings, world.entities, indexes).workplace;
    const job = workplace && buildingDistrict.get(workplace.id);
    if (resident) {
      if (workplace) {
        resident.workingResidents++;
        if (job?.id !== resident.id) resident.outgoingWorkers++;
      } else resident.idleResidents++;
    }
    if (job) {
      job.jobs++;
      if (resident?.id !== job.id) job.incomingWorkers++;
    }
  }
  for (const summary of summaries.values()) {
    summary.barracksGuards = getBarracksGuardCount(world, barracks.get(summary.id) ?? [], indexes.entityById);
    const positions = homes.get(summary.id);
    if (world.beautyGrid && positions?.length) summary.happiness = computeVillageHappiness(world.beautyGrid, positions);
  }
  return [...summaries.values()];
}

interface RouteAuditCounts {
  withinLimit: number;
  overLimit: number;
  unreachable: number;
  unresolved: number;
}
interface DistrictRouteAudit {
  tick: number;
  districtName: string;
  work: RouteAuditCounts;
  school: RouteAuditCounts;
}

/** Explicit on-demand snapshot. Bound expensive unique pairs and count unpriced legs separately. */
export function auditDistrictRoutes(world: WorldState, districtId: number): DistrictRouteAudit | null {
  const district = world.districtPlan?.districts.find(d => d.id === districtId);
  if (!district) return null;
  const empty = { withinLimit: 0, overLimit: 0, unreachable: 0, unresolved: 0 };
  const audit = { tick: world.tick, districtName: district.name, work: { ...empty }, school: { ...empty } };
  const grid = world.worldMap ? getReadOnlyPathGrid(world.worldMap, world.buildings) : null;
  const indexes = buildWorkplaceIndexes(world.entities, world.buildings);
  const localHomes = new Set(world.buildings.filter(b => {
    const center = getBuildingCenter(b);
    return isAssignableHome(b) && districtAt([district], center.x, center.y);
  }).map(b => b.id));
  const staffedSchools = new Map(findStaffedSchools(world.buildings).map(school => [school.id, school]));
  const results = new Map<string, keyof RouteAuditCounts>();
  const maxUniquePairs = 32;
  for (const person of world.entities) {
    if (!person.alive || !isPlayerHuman(person) || person.residenceBuildingId == null
      || !localHomes.has(person.residenceBuildingId) || isImprisoned(person)) continue;
    const home = indexes.buildingById.get(person.residenceBuildingId);
    if (!home) continue;
    const pupil = isSchoolAge(person);
    const destination = pupil && person.schoolBuildingId != null ? staffedSchools.get(person.schoolBuildingId)
      : person.age >= HUMAN_ADULT_MIN_AGE ? resolveHumanWorkplace(person, world.buildings, world.entities, indexes).workplace : undefined;
    if (!destination) continue;
    const key = home.id + ':' + destination.id;
    let verdict = results.get(key);
    if (!verdict && grid && results.size < maxUniquePairs) {
      const quote = quoteBuildingCommute(home, destination, SPECIES_CONFIG[EntityType.Human].speed, grid);
      verdict = quote.status === 'priced' ? (quote.leadHours <= MAX_ASSIGNABLE_COMMUTE_HOURS ? 'withinLimit' : 'overLimit')
        : quote.status === 'unreachable' ? 'unreachable' : 'unresolved';
      results.set(key, verdict);
    }
    (pupil ? audit.school : audit.work)[verdict ?? 'unresolved']++;
  }
  return audit;
}

/** Preview uses the same validated metadata update, with no simulation or command side effects. */
export function previewDistrictBoundary(world: WorldState, draft: DistrictDraft, id?: number): DistrictSummary | null {
  const preview = saveDistrict(world, draft, id);
  if (preview === world) return null;
  return summarizeDistricts(preview).find(summary => summary.id === (id ?? world.districtPlan?.nextId ?? 1)) ?? null;
}
