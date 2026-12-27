/**
 * Hotel lodging — settlers whose walk home is too long can reserve an overnight bed.
 */
import type { Building, Entity, WorldState } from './gameTypes';
import {
  BuildingType,
  EntityType,
  JobType,
} from './gameTypes';
import {
  getColonyDay,
  getHourOfDay,
  isNightHour,
  isStartOfClockHour,
  nextTickAtClockHour,
  NIGHT_END,
  NIGHT_START,
} from './dayCycle';
import { beginCommuteRoutePass, commuteLeadHoursFor, MAX_ASSIGNABLE_COMMUTE_HOURS, quoteBuildingCommute, straightLineCommuteLowerBoundHours } from './commuteReach';
import { getCurrentPathGrid, isGroundWalkableAt, setCurrentPathMap } from './pathfinding';
import { isAtBuildingReach } from './buildingAccess';
import { commuteDistanceToBuilding } from './simulation/humanMovement';
import { isPlayerHuman } from './playerHuman';
import { getChildCustodian, hasResidenceAssignment } from './housingModel';
import { childSleepPlan } from './humanSchedule';
import { HUMAN_ADULT_MIN_AGE } from './daycycleconstants';
import type { GenealogyRegistry } from './genealogyTypes';
import { SPECIES_CONFIG } from './speciesConfig';
import { addNotification } from './simEffects';
import { logEvent } from './eventLog';
import { isDialogueBusy } from './humanChat';
import { requestDialogue, dialogueHoursFromNominalTicks } from './dialogueTrees';
import { personDayRoll } from './simRng';

/** Max settler beds at one staffed hotel overnight. */
export const HOTEL_GUEST_CAPACITY = 8;

/** Walk-home time, in hours, below which a settler never looks for a hotel bed. */
const LODGING_MIN_COMMUTE_HOURS = 1.5;

/** Colony day whose lodging summary has already been announced, so one night reports once. */
const HOTEL_LODGING_NOTICE_DAY_FLAG = 'hotel_lodging_notice_day';

/** Species walk speed the nightly lodging reach is measured with. */
const HUMAN_WALK_SPEED = SPECIES_CONFIG[EntityType.Human].speed;

function buildingFrom(
  buildings: readonly Building[] | ReadonlyMap<number, Building>,
  id: number,
): Building | undefined {
  return 'get' in buildings
    ? (buildings as ReadonlyMap<number, Building>).get(id)
    : (buildings as readonly Building[]).find((b) => b.id === id);
}

/** Hours left before the settler must be asleep; zero once the night window is open. */
function hoursUntilSleep(hour: number): number {
  return isNightHour(hour) ? 0 : NIGHT_START - hour;
}

/**
 * A settler's walk home is too long for the hours left before their sleep hour.
 */
export function needsHotelBed(
  entity: Entity,
  buildings: readonly Building[] | ReadonlyMap<number, Building>,
  hour: number,
): boolean {
  if (!entity.alive || !isPlayerHuman(entity) || !hasResidenceAssignment(entity)
      || entity.prisonBuildingId != null || entity.raidDeploymentId) return false;
  const home = buildingFrom(buildings, entity.residenceBuildingId!);
  if (!home?.completed) return false;
  const homeHours = commuteLeadHoursFor(commuteDistanceToBuilding(entity, home), HUMAN_WALK_SPEED);
  if (homeHours < LODGING_MIN_COMMUTE_HOURS) return false;
  return hoursUntilSleep(hour) < homeHours;
}

/** Use frontage-to-frontage pricing when a traveller is already indoors. */
function hotelTravelOrigin(entity: Entity, buildings: readonly Building[] | ReadonlyMap<number, Building>): Entity | Building {
  const indoor = entity.indoorBuildingId == null ? undefined : buildingFrom(buildings, entity.indoorBuildingId);
  return indoor?.completed ? indoor : entity;
}

/** A confirmed hotel route is required for admission; pending keeps an existing reservation. */
function hotelRouteVerdict(entity: Entity, hotel: Building, buildings: readonly Building[] | ReadonlyMap<number, Building>, maxHours = MAX_ASSIGNABLE_COMMUTE_HOURS): 'reachable' | 'unreachable' | 'pending' {
  if (!hotel.completed || hotel.type !== BuildingType.Hotel) return 'unreachable';
  if (entity.indoorBuildingId === hotel.id) return 'reachable';
  const grid = getCurrentPathGrid();
  if (!grid) return 'pending';
  const origin = hotelTravelOrigin(entity, buildings);
  if (origin === entity && !isGroundWalkableAt(entity.x, entity.y, grid)) return 'pending';
  if (origin === entity && isAtBuildingReach(entity, hotel, grid)) return 'reachable';
  if (straightLineCommuteLowerBoundHours(origin, hotel, HUMAN_WALK_SPEED) > maxHours) return 'unreachable';
  const route = quoteBuildingCommute(origin, hotel, HUMAN_WALK_SPEED);
  if (route.status !== 'priced') return route.status;
  return route.travelHours <= maxHours ? 'reachable' : 'unreachable';
}

/**
 * The one hotel staffing gate: a completed player hotel with a hotelier posted takes guests, so an
 * unstaffed building cannot accept new settler reservations.
 */
export function isStaffedHotel(building: Building): boolean {
  return building.completed
    && building.type === BuildingType.Hotel
    && building.occupants.length > 0;
}

/** Staffed player hotels this settler could reach tonight and that are no further than home, nearest first. */
function lodgingHotelsFor(
  entity: Entity,
  origin: Entity | Building,
  maxHours: number,
  index: HotelLodgingIndex,
): Building[] {
  const hotels = index.hotels.filter((hotel) => isStaffedHotel(hotel)
    && straightLineCommuteLowerBoundHours(origin, hotel, HUMAN_WALK_SPEED) <= maxHours
    && hotelHasVacancy(index.settlerLodgers(hotel.id)));
  hotels.sort((a, b) => commuteDistanceToBuilding(entity, a) - commuteDistanceToBuilding(entity, b));
  return hotels;
}

/** A current reservation pointer, before checking a minor's supervision. */
function hasLiveHotelReservation(entity: Entity, hotelId: number, tick: number): boolean {
  return entity.alive && isPlayerHuman(entity)
    && entity.prisonBuildingId == null && !entity.raidDeploymentId
    && entity.hotelStayBuildingId === hotelId
    && entity.hotelStayUntilTick != null && tick < entity.hotelStayUntilTick;
}

export interface HotelLodgingPeople {
  readonly byId: ReadonlyMap<number, Entity>;
  readonly genealogy?: GenealogyRegistry;
}

/** Build the family lookup only if a minor is actually evaluated. */
export function hotelLodgingPeople(entities: readonly Entity[], genealogy?: GenealogyRegistry): HotelLodgingPeople {
  let byId: ReadonlyMap<number, Entity> | undefined;
  return { get byId() { return byId ??= new Map(entities.map((entity) => [entity.id, entity])); }, genealogy };
}

/** Only an adult parent or the canonical custodian already inside this hotel can accompany a minor. */
function hasHotelGuardian(entity: Entity, hotelId: number, tick: number, people?: HotelLodgingPeople): boolean {
  if (entity.age >= HUMAN_ADULT_MIN_AGE) return true;
  if (!people) return false;
  const { byId, genealogy } = people;
  const custodian = getChildCustodian(entity, [], byId, genealogy);
  for (const id of [entity.motherId, entity.fatherId, entity.adoptiveMotherId, entity.adoptiveFatherId, custodian?.id]) {
    const adult = id == null ? undefined : byId.get(id);
    if (adult && adult.age >= HUMAN_ADULT_MIN_AGE && adult.indoorBuildingId === hotelId
        && hasLiveHotelReservation(adult, hotelId, tick)) return true;
  }
  return false;
}

/** A reservation is valid only while any minor is accompanied. */
export function holdsSettlerHotelBed(entity: Entity, hotelId: number, tick: number, people?: HotelLodgingPeople): boolean {
  return hasLiveHotelReservation(entity, hotelId, tick) && hasHotelGuardian(entity, hotelId, tick, people);
}

/** Reserved settler beds, including guests who have not arrived yet. */
export function countHotelSettlerLodgers(
  hotel: Building, entities: readonly Entity[], tick: number, genealogy?: GenealogyRegistry,
): number {
  const people = hotelLodgingPeople(entities, genealogy);
  let count = 0;
  for (const entity of entities) {
    if (holdsSettlerHotelBed(entity, hotel.id, tick, people)) count++;
  }
  return count;
}

/** Raw reservation identities; supervision is checked against live state on every capacity read. */
function buildHotelSettlerReservations(
  hotels: readonly Building[],
  entities: readonly Entity[],
  tick: number,
): Map<number, Map<number, Entity>> {
  const reservations = new Map<number, Map<number, Entity>>();
  for (const hotel of hotels) reservations.set(hotel.id, new Map());
  for (const entity of entities) {
    const id = entity.hotelStayBuildingId;
    if (id == null || !hasLiveHotelReservation(entity, id, tick)) continue;
    reservations.get(id)?.set(entity.id, entity);
  }
  return reservations;
}

/** Per-tick hotel list and settler-bed counts, so a lodging check never rescans every entity. */
export interface HotelLodgingIndex {
  readonly hotels: readonly Building[];
  readonly buildingsById?: ReadonlyMap<number, Building>;
  settlerLodgers(hotelId: number): number;
  readonly people: HotelLodgingPeople;
  reserve(entity: Entity): void;
  release(entity: Entity): void;
}

/** Build once per tick; the hotel scan and bed counts are derived on first use. */
export function createHotelLodgingIndex(
  buildings: readonly Building[],
  entities: readonly Entity[],
  tick: number,
  buildingsById?: ReadonlyMap<number, Building>,
  people: HotelLodgingPeople = hotelLodgingPeople(entities),
): HotelLodgingIndex {
  beginCommuteRoutePass();
  let hotels: Building[] | null = null;
  const ensureHotels = (): Building[] => {
    if (!hotels) {
      hotels = [];
      for (const b of buildings) {
        if (!b.completed || b.type !== BuildingType.Hotel) continue;
        hotels.push(b);
      }
    }
    return hotels;
  };
  let reservations: Map<number, Map<number, Entity>> | null = null;
  const ensureReservations = (): Map<number, Map<number, Entity>> => {
    reservations ??= buildHotelSettlerReservations(ensureHotels(), entities, tick);
    return reservations;
  };
  return {
    get hotels() {
      return ensureHotels();
    },
    buildingsById,
    people,
    settlerLodgers: (hotelId) => {
      let count = 0;
      for (const entity of ensureReservations().get(hotelId)?.values() ?? []) {
        if (holdsSettlerHotelBed(entity, hotelId, tick, people)) count++;
      }
      return count;
    },
    reserve: (entity) => {
      const hotelId = entity.hotelStayBuildingId;
      if (hotelId != null) ensureReservations().get(hotelId)?.set(entity.id, entity);
    },
    release: (entity) => {
      const id = entity.hotelStayBuildingId;
      if (id != null) reservations?.get(id)?.delete(entity.id);
    },
  };
}

/** True when a settler has arrived at their reserved hotel bed during the night. */
export function isSettlerLodgingAtHotel(
  entity: Entity,
  buildings: readonly Building[] | ReadonlyMap<number, Building>,
  tick: number,
  indoorBuildingId = entity.indoorBuildingId,
  people?: HotelLodgingPeople,
): boolean {
  const hour = getHourOfDay(tick);
  if (!(childSleepPlan(entity, hour)?.sleep ?? isNightHour(hour)) || indoorBuildingId == null ||
      !holdsSettlerHotelBed(entity, indoorBuildingId, tick, people) || !needsHotelBed(entity, buildings, hour)) return false;
  const hotel = buildingFrom(buildings, indoorBuildingId);
  return hotel?.completed === true && hotel.type === BuildingType.Hotel;
}

/** Keep or reserve a free bed before the settler starts walking; otherwise walk home. */
export function lodgingHotelFor(
  entity: Entity,
  buildings: readonly Building[],
  entities: readonly Entity[],
  tick: number,
  index?: HotelLodgingIndex,
  people: HotelLodgingPeople = index?.people ?? hotelLodgingPeople(entities),
): Building | undefined {
  const hour = getHourOfDay(tick);
  const lodgingIndex = index ?? createHotelLodgingIndex(buildings, entities, tick, undefined, people);
  const buildingsForHome = lodgingIndex.buildingsById ?? buildings;
  const previousHotelId = entity.hotelStayBuildingId;
  if (!needsHotelBed(entity, buildingsForHome, hour)) {
    if (previousHotelId != null) {
      checkoutHotelLodger(entity, index);
    }
    return undefined;
  }

  // A settler already holding a valid bed keeps it without scanning the hotel list every tick.
  if (previousHotelId != null && holdsSettlerHotelBed(entity, previousHotelId, tick, people)) {
    const reserved = index?.buildingsById?.get(previousHotelId)
      ?? buildings.find((b) => b.id === previousHotelId);
    if (reserved && hotelRouteVerdict(entity, reserved, buildingsForHome) !== 'unreachable') {
      return reserved;
    }
  }

  const home = buildingFrom(buildingsForHome, entity.residenceBuildingId!);
  const maxHours = Math.min(MAX_ASSIGNABLE_COMMUTE_HOURS, home ? commuteLeadHoursFor(commuteDistanceToBuilding(entity, home), HUMAN_WALK_SPEED) : 0);
  checkoutHotelLodger(entity, lodgingIndex);
  for (const hotel of lodgingHotelsFor(entity, hotelTravelOrigin(entity, buildingsForHome), maxHours, lodgingIndex)) {
    if (!hasHotelGuardian(entity, hotel.id, tick, people)) continue;
    if (hotelRouteVerdict(entity, hotel, buildingsForHome, maxHours) !== 'reachable') continue;
    entity.hotelStayBuildingId = hotel.id;
    entity.hotelStayUntilTick = hotelCheckoutTick(tick);
    lodgingIndex.reserve(entity);
    return hotel;
  }
  return undefined;
}

export function isHotelierAtHotel(
  entity: Entity,
  buildings: readonly Building[] | ReadonlyMap<number, Building>,
): Building | undefined {
  if (entity.job !== JobType.Hotelier || entity.workerBuildingId == null) return undefined;
  const id = entity.workerBuildingId;
  const h = 'get' in buildings
    ? (buildings as ReadonlyMap<number, Building>).get(id)
    : (buildings as readonly Building[]).find((b) => b.id === id);
  if (!h || h.type !== BuildingType.Hotel || !h.completed) return undefined;
  return h;
}

/** Free-bed decision shared by direct and indexed reservation callers. */
function hotelHasVacancy(settlerLodgers: number): boolean {
  return settlerLodgers < HOTEL_GUEST_CAPACITY;
}

/**
 * Checkout at next morning ({@link NIGHT_END}:00), not a full calendar day later.
 * Uses {@link nextTickAtClockHour} so day-length constants stay in dayCycle only.
 */
export function hotelCheckoutTick(fromTick: number): number {
  return nextTickAtClockHour(fromTick, NIGHT_END);
}

export function checkoutHotelLodger(entity: Entity, index?: HotelLodgingIndex): void {
  index?.release(entity);
  entity.hotelStayBuildingId = undefined;
  entity.hotelStayUntilTick = undefined;
}

/** Release expired or invalid reservations and report citywide bed occupancy. */
export function tickHotelLodging(state: WorldState): void {
  const hour = getHourOfDay(state.tick);
  setCurrentPathMap(state.worldMap, state.buildings);
  beginCommuteRoutePass();
  const hotels = state.buildings.filter(
    (b) => b.completed && b.type === BuildingType.Hotel,
  );
  const byId = new Map(state.buildings.map((b) => [b.id, b]));
  const people = hotelLodgingPeople(state.entities, state.genealogyRegistry);
  // Check guardian departures before their dependents, regardless of entity order.
  const minors: Entity[] = [];
  const clearInvalid = (entity: Entity): void => {
    const hotel = byId.get(entity.hotelStayBuildingId!);
    if (!hotel?.completed || hotel.type !== BuildingType.Hotel
      || !holdsSettlerHotelBed(entity, hotel.id, state.tick, people) || !needsHotelBed(entity, byId, hour)
      || hotelRouteVerdict(entity, hotel, byId) === 'unreachable') {
      checkoutHotelLodger(entity);
    }
  };
  for (const entity of state.entities) {
    if (entity.hotelStayBuildingId == null) continue;
    if (entity.age < HUMAN_ADULT_MIN_AGE) minors.push(entity);
    else clearInvalid(entity);
  }
  for (const minor of minors) clearInvalid(minor);
  const index = createHotelLodgingIndex(state.buildings, state.entities, state.tick, byId, people);

  // A hotel holding every bed, counting the settlers asleep in it, is the threshold; the day stamp
  // makes that one summary per night rather than one per tick.
  const colonyDay = getColonyDay(state);
  const fullHotel = hotels.find(
    (h) =>
      index.settlerLodgers(h.id) >= HOTEL_GUEST_CAPACITY,
  );
  if (fullHotel && (state.storyFlags?.[HOTEL_LODGING_NOTICE_DAY_FLAG] ?? -1) !== colonyDay) {
    state.storyFlags = { ...state.storyFlags, [HOTEL_LODGING_NOTICE_DAY_FLAG]: colonyDay };
    const staffed = hotels.filter(isStaffedHotel);
    const staffedReserved = staffed.reduce((total, hotel) => total + index.settlerLodgers(hotel.id), 0);
    const reserved = hotels.reduce((total, hotel) => total + index.settlerLodgers(hotel.id), 0);
    const arrived = state.entities.filter((entity) => entity.indoorBuildingId != null
      && holdsSettlerHotelBed(entity, entity.indoorBuildingId, state.tick, people)).length;
    const fullHotels = staffed.filter((hotel) => index.settlerLodgers(hotel.id) >= HOTEL_GUEST_CAPACITY).length;
    const unstaffedReserved = reserved - staffedReserved;
    const summary = `${staffedReserved}/${staffed.length * HOTEL_GUEST_CAPACITY} staffed beds reserved across ${staffed.length} hotel${staffed.length === 1 ? '' : 's'} (${fullHotels} full); ${arrived} arrived`
      + (unstaffedReserved ? `; ${unstaffedReserved} additional reservations in unstaffed hotels` : '');
    addNotification(
      state,
      'Hotel lodging occupancy',
      summary,
      'success',
      { x: fullHotel.x, y: fullHotel.y },
    );
    logEvent(state, 'trade', `Hotel lodging: ${summary}`);
  }
}

/** Day-shift hotelier banter when guests are present. */
export function hotelierGreetGuests(
  state: WorldState,
  hotelier: Entity,
  hotel: Building,
): void {
  if (isDialogueBusy(hotelier)) return;
  // Once per clock hour — not every sub-hour tick.
  if (!isStartOfClockHour(state.tick)) return;
  const guests = getHotelRoster(hotel, state.entities, state.tick, state.genealogyRegistry).lodgers
    .filter((e) => e.indoorBuildingId === hotel.id).length;
  if (guests <= 0) return;
  if (personDayRoll(hotelier.id, state.tick, 913 + getHourOfDay(state.tick)) > 0.35) return;
  requestDialogue({ eventKey: guests >= 3 ? 'hotel.service.busy' : 'hotel.service.welcome', speaker: hotelier, tick: state.tick, durationHours: dialogueHoursFromNominalTicks(44) });
}

/** One hotel's roster — a view for the building inspector, derived like the school's. */
export interface HotelRosterEntry {
  hotelId: number;
  /** Settlers with a reserved bed, including those still walking here. */
  lodgers: Entity[];
}

/** Bed holders at this hotel, including reserved settlers still on their way. */
export function getHotelRoster(
  hotel: Building,
  entities: readonly Entity[],
  tick: number,
  genealogy?: GenealogyRegistry,
): HotelRosterEntry {
  const people = hotelLodgingPeople(entities, genealogy);
  const lodgers = entities.filter((e) => holdsSettlerHotelBed(e, hotel.id, tick, people));
  return { hotelId: hotel.id, lodgers };
}

/** Player-facing summary of a roster — the inspector renders these strings verbatim. */
export function describeHotelRoster(
  entry: HotelRosterEntry,
  hasHotelier: boolean,
): { headline: string; emptyHint: string | null; full: boolean } {
  const beds = entry.lodgers.length;
  return {
    headline: `Reserved ${beds}/${HOTEL_GUEST_CAPACITY} beds · ${entry.lodgers.filter((entity) => entity.indoorBuildingId === entry.hotelId).length} arrived`,
    emptyHint: beds > 0
      ? null
      : hasHotelier
        ? 'Empty tonight — settlers whose walk home outlasts the night sleep free.'
        : 'No hotelier assigned — only a staffed hotel takes guests.',
    full: beds >= HOTEL_GUEST_CAPACITY,
  };
}
