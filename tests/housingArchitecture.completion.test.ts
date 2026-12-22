import { describe, expect, it } from 'vitest';
import { BuildingType, EntityType, LEADER_OCCUPATION } from '../src/game/gameTypes';
import type { Entity, WorldState } from '../src/game/gameTypes';
import { human, building } from '../src/test/factories';
import { getChildCustodian } from '../src/game/housingModel';
import { collectLeaderHousehold, syncLeaderHouseResidency } from '../src/game/leaderHouse';
import { assignMissingResidences, ensureOrphanAdoption, moveResident, rebalanceOvercrowdedResidences } from '../src/game/housingPipeline';
import { buildCommuteRelocationIndex, buildResidenceTraits, collectFamilyHousingShortages, pickCommuteRelocation } from '../src/game/housingPipeline';
import { buildResidenceOccupancy, countResidentsInBuilding, getResidenceCapacity } from '../src/game/housingModel';
import { getPriorityAlerts } from '../src/game/priorityAlerts';
import { createEntity } from '../src/game/entityFactory';
import { initGame } from '../src/game/worldGen';
import { buildSaveData, loadGameFromParsedOutcome } from '../src/game/saveLoad';
import { createInitialView } from '../src/game/viewState';

function family(children: number, homeId: number, offset = 0): Entity[] {
  const mother = human(offset + 1, { gender: 'female', partnerId: offset + 2, residenceBuildingId: homeId });
  const father = human(offset + 2, { gender: 'male', partnerId: mother.id, residenceBuildingId: homeId });
  const kids = Array.from({ length: children }, (_, index) => human(offset + 10 + index, {
    motherId: mother.id, fatherId: father.id, isJuvenile: true, age: 4, residenceBuildingId: homeId,
  }));
  mother.childrenIds = kids.map((child) => child.id);
  father.childrenIds = [...mother.childrenIds];
  return [mother, father, ...kids];
}

describe('family shortage, reunion and a single residence writer', () => {
  it.each(['new', 'settled'] as const)('gives a %s small family the house and ten single adults the villa', (start) => {
    const villa = building(0, BuildingType.Villa, { level: 3 });
    const house = building(1, BuildingType.House, { level: 3 });
    const homes = [villa, house];
    const parent = human(1, { residenceBuildingId: start === 'settled' ? villa.id : undefined });
    const child = human(2, { age: 9, motherId: parent.id, isJuvenile: true, residenceBuildingId: parent.residenceBuildingId });
    const singles = Array.from({ length: 10 }, (_, i) =>
      human(10 + i, { residenceBuildingId: start === 'settled' ? house.id : undefined }));
    const settlers = [parent, child, ...singles];

    const report = assignMissingResidences(settlers, homes);

    expect(report.violations).toEqual([]);
    expect(house.occupants).toEqual([parent.id, child.id]);
    expect(villa.occupants).toEqual(singles.map((single) => single.id));
    expect(assignMissingResidences(settlers, homes).relocations).toEqual([]);
  });

  it('fills one roomy singles villa before opening another and reserves smaller vacancies for families', () => {
    const house = building(0, BuildingType.House, { level: 3 });
    const villa = building(1, BuildingType.Villa, { level: 3 });
    const spareVilla = building(2, BuildingType.Villa, { level: 3 });
    const smallFamily = family(1, house.id, 100);
    const singles = Array.from({ length: 10 }, (_, i) => human(200 + i, {
      age: 30, residenceBuildingId: i < 5 ? villa.id : undefined,
    }));
    const settlers = [...smallFamily, ...singles];
    const report = assignMissingResidences(settlers, [house, villa, spareVilla]);
    expect(report.violations).toEqual([]);
    expect(house.occupants).toEqual(smallFamily.map((member) => member.id));
    expect(villa.occupants).toEqual(singles.map((single) => single.id));
    expect(spareVilla.occupants).toEqual([]);
    expect(assignMissingResidences(settlers, [house, villa, spareVilla]).relocations).toEqual([]);
  });

  it('repackages occupied villas and smaller homes without separating families or displacing singles', () => {
    const large = building(0, BuildingType.Villa, { level: 3 });
    const singlesVilla = building(1, BuildingType.Villa, { level: 3 });
    const house = building(2, BuildingType.House, { level: 3 });
    const mansion = building(3, BuildingType.Mansion, { level: 3 });
    const secondHouse = building(4, BuildingType.House, { level: 3 });
    const a = family(1, large.id, 100);
    const b = family(1, large.id, 200);
    const c = family(1, house.id, 300);
    const singles = Array.from({ length: 8 }, (_, i) => human(400 + i, {
      age: 30, residenceBuildingId: i < 2 ? mansion.id : i < 4 ? secondHouse.id : singlesVilla.id,
    }));
    const settlers = [...a, ...b, ...c, ...singles];
    const homes = [large, singlesVilla, house, mansion, secondHouse];
    for (let day = 0; day < 3; day++) {
      const report = assignMissingResidences(settlers, homes);
      expect(report.violations).toEqual([]);
      for (const household of [a, b, c]) {
        expect(new Set(household.map((member) => member.residenceBuildingId)).size).toBe(1);
      }
    }
    expect([...a, ...b, ...c].every((member) => [house.id, mansion.id, secondHouse.id].includes(member.residenceBuildingId!))).toBe(true);
    expect(singles.every((single) => [large.id, singlesVilla.id].includes(single.residenceBuildingId!))).toBe(true);
    expect(assignMissingResidences(settlers, homes).relocations).toEqual([]);
  });

  it('leaves a bonded apprentice near their training site during optional packing', () => {
    const home = building(1, BuildingType.House, { x: 0, level: 3 });
    const farVilla = building(2, BuildingType.Villa, { x: 3000, level: 3 });
    const job = building(3, BuildingType.Farm, { x: 0 });
    const master = human(10, { age: 30, residenceBuildingId: home.id, workerBuildingId: job.id });
    const apprentice = human(11, { age: 19, residenceBuildingId: home.id, apprenticeOfId: master.id });
    const others = [master, apprentice];
    const report = assignMissingResidences(others, [home, farVilla, job]);
    expect(report.violations).toEqual([]);
    expect(apprentice.residenceBuildingId).toBe(home.id);
  });

  it('does not undo a valuable commute with successive smaller homes', () => {
    const villa = building(1, BuildingType.Villa, { x: 0, level: 3 });
    const mansion = building(2, BuildingType.Mansion, { x: 300, level: 3 });
    const house = building(3, BuildingType.House, { x: 360, level: 3 });
    const job = building(4, BuildingType.Farm, { x: 0 });
    const household = family(1, villa.id, 100);
    household[0].workerBuildingId = job.id;
    household[1].workerBuildingId = job.id;
    const homes = [villa, mansion, house, job];
    for (let day = 0; day < 5; day++) {
      const report = assignMissingResidences(household, homes);
      expect(report.violations).toEqual([]);
      expect(household.every((member) => member.residenceBuildingId === villa.id)).toBe(true);
    }
  });

  it('skips all distant villas to find a suitable fourth villa for a worker', () => {
    const house = building(1, BuildingType.House, { x: 0, level: 3 });
    const distant = [2, 3, 4].map((id) => building(id, BuildingType.Villa, { x: 3000, level: 3 }));
    const near = building(5, BuildingType.Villa, { x: 0, level: 3 });
    const job = building(6, BuildingType.Farm, { x: 0 });
    const singles = [10, 11].map((id) => human(id, { age: 30, residenceBuildingId: house.id, workerBuildingId: job.id }));
    const report = assignMissingResidences(singles, [house, ...distant, near, job]);
    expect(report.violations).toEqual([]);
    expect(singles.every((single) => single.residenceBuildingId === near.id)).toBe(true);
  });

  it('keeps a large family intact in a villa when the smaller houses cannot hold it', () => {
    const house = building(0, BuildingType.House, { level: 3 });
    const mansion = building(1, BuildingType.Mansion, { level: 1 });
    const villa = building(2, BuildingType.Villa, { level: 3 });
    const household = family(10, villa.id);
    const report = assignMissingResidences(household, [house, mansion, villa]);
    expect(report.violations).toEqual([]);
    expect(villa.occupants).toEqual(household.map((member) => member.id));
    expect(assignMissingResidences(household, [house, mansion, villa]).relocations).toEqual([]);
  });

  it('reunites a split family by moving another intact family into a shared house on the next pulse', () => {
    const shared = building(0, BuildingType.House);
    const mansion = building(1, BuildingType.Mansion);
    const homes = [shared, mansion];
    const household = family(4, mansion.id);
    household[1].residenceBuildingId = shared.id;
    // The second family can use the father's bed only when he rejoins his household.
    const neighbours = [...family(1, shared.id, 100), ...family(1, mansion.id, 200)];
    const settlers = [...household, ...neighbours];

    const report = assignMissingResidences(settlers, homes, settlers, 36);

    expect(household.every((member) => member.residenceBuildingId === mansion.id)).toBe(true);
    expect(neighbours.every((member) => member.residenceBuildingId === shared.id)).toBe(true);
    expect(shared.occupants).toEqual(neighbours.map((member) => member.id));
    expect(mansion.occupants).toEqual(household.map((member) => member.id));
    expect(collectFamilyHousingShortages(settlers, homes)).toEqual([]);
    expect(report.violations).toEqual([]);
    expect(assignMissingResidences(settlers, homes).relocations).toEqual([]);
  });

  it('accepts a third family in a villa and avoids a build warning while their move is pending', () => {
    const villa = building(0, BuildingType.Villa);
    const household = family(3, villa.id);
    household[1].residenceBuildingId = undefined;
    const residents = [...family(1, villa.id, 100), ...family(1, villa.id, 200)];
    const settlers = [...household, ...residents];

    expect(collectFamilyHousingShortages(settlers, [villa])).toEqual([]);
    expect(household[1].residenceBuildingId).toBeUndefined();
    assignMissingResidences(settlers, [villa], settlers, 36);
    expect(villa.occupants).toEqual(settlers.map((member) => member.id));
    expect(collectFamilyHousingShortages(settlers, [villa])).toEqual([]);
  });

  it('leaves households in place when a reserved bed prevents the exchange', () => {
    const shared = building(0, BuildingType.House);
    const mansion = building(1, BuildingType.Mansion);
    const homes = [shared, mansion, building(2, BuildingType.LeaderHouse), building(3, BuildingType.Villa, { completed: false })];
    const household = family(4, mansion.id);
    household[1].residenceBuildingId = shared.id;
    const prisoner = human(99, { residenceBuildingId: shared.id, prisonBuildingId: 7 });
    const settlers = [...household, ...family(1, shared.id, 100), ...family(1, mansion.id, 200), prisoner];
    const before = settlers.map((member) => member.residenceBuildingId);

    expect(collectFamilyHousingShortages(settlers, homes)).toHaveLength(1);
    const report = assignMissingResidences(settlers, homes);
    expect(report.relocations).toEqual([]);
    expect(settlers.map((member) => member.residenceBuildingId)).toEqual(before);
    expect(collectFamilyHousingShortages(settlers, homes)).toHaveLength(1);
  });

  it('moves an unrelated resident first, preserving the family home', () => {
    const home = building(0, BuildingType.House);
    const spare = building(25, BuildingType.House);
    const household = family(getResidenceCapacity(home) - 2, home.id);
    const outsider = human(99, { residenceBuildingId: home.id });
    rebalanceOvercrowdedResidences([...household, outsider], [home, spare]);
    expect(household.every((member) => member.residenceBuildingId === home.id)).toBe(true);
    expect(outsider.residenceBuildingId).toBe(spare.id);
  });

  it('leaves a prisoner’s reserved bed alone while the family it shares a home with moves', () => {
    const home = building(0, BuildingType.House);
    const spare = building(25, BuildingType.House);
    const household = family(getResidenceCapacity(home) - 2, home.id);
    const prisoner = human(99, { residenceBuildingId: home.id, prisonBuildingId: 77 });

    rebalanceOvercrowdedResidences([...household, prisoner], [home, spare]);

    // The outsider is jailed, so the surplus family carries the move and the reserved bed stays put.
    expect(prisoner.residenceBuildingId).toBe(home.id);
    expect(household.every((member) => member.residenceBuildingId === spare.id)).toBe(true);

    const crowded = family(getResidenceCapacity(home) - 2, home.id);
    const jailed = human(98, { residenceBuildingId: home.id, prisonBuildingId: 77 });
    rebalanceOvercrowdedResidences([...crowded, jailed], [home]);
    expect(jailed.residenceBuildingId).toBe(home.id);
  });

  it('never moves anyone into a home the household cannot occupy', () => {
    const home = building(0, BuildingType.House);
    const manor = building(25, BuildingType.LeaderHouse);
    const unfinished = building(30, BuildingType.House, { completed: false });
    const household = family(getResidenceCapacity(home) - 2, home.id);
    const outsider = human(99, { residenceBuildingId: home.id });

    rebalanceOvercrowdedResidences([...household, outsider], [home, manor, unfinished]);

    // Neither unreachable target may take the household, so the surplus sleeps rough rather than
    // the house staying over its beds or a settler landing in a home they cannot occupy.
    const people = [...household, outsider];
    expect(people.every((member) => [home.id, undefined].includes(member.residenceBuildingId)))
      .toBe(true);
    expect(buildResidenceOccupancy(people).get(home.id)).toBeLessThanOrEqual(getResidenceCapacity(home));
  });

  it('leaves an outsider it has just rehoused in their new home', () => {
    const home = building(0, BuildingType.House);
    const spare = building(25, BuildingType.House);
    const household = family(2, home.id);
    const spareFamily = [
      human(200, { gender: 'female', partnerId: 201, residenceBuildingId: spare.id }),
      human(201, { gender: 'male', partnerId: 200, residenceBuildingId: spare.id }),
      ...Array.from({ length: 3 }, (_, index) => human(210 + index, {
        motherId: 200, fatherId: 201, isJuvenile: true, age: 4, residenceBuildingId: spare.id,
      })),
    ];
    const outsiders = Array.from({ length: 4 }, (_, index) => human(90 + index, { residenceBuildingId: home.id }));

    rebalanceOvercrowdedResidences([...household, ...spareFamily, ...outsiders], [home, spare]);

    // The fallback unhouses the outsiders still sleeping here until the home fits its family; the one
    // it already rehoused keeps the spare bed instead of losing it.
    expect(outsiders.filter((outsider) => outsider.residenceBuildingId === spare.id)).toHaveLength(1);
    expect(buildResidenceOccupancy([...household, ...spareFamily, ...outsiders]).get(home.id))
      .toBeLessThanOrEqual(getResidenceCapacity(home));
    expect(household.every((member) => member.residenceBuildingId === home.id)).toBe(true);
  });

  it('moves the entire growing family before considering separation', () => {
    const home = building(0, BuildingType.House);
    const larger = building(99, BuildingType.Mansion, { level: 3 });
    const household = family(getResidenceCapacity(home) - 1, home.id);
    rebalanceOvercrowdedResidences(household, [home, larger]);
    expect(household.every((member) => member.residenceBuildingId === larger.id)).toBe(true);
  });

  it('keeps children with their mother, warns, stays stable, and reunites when a home opens', () => {
    const home = building(0, BuildingType.House);
    const household = family(getResidenceCapacity(home) - 1, home.id);
    assignMissingResidences(household, [home]);
    expect(household[1].residenceBuildingId).toBeUndefined();
    expect(household.filter((member) => member.id !== 2).every((member) => member.residenceBuildingId === 0)).toBe(true);
    expect(collectFamilyHousingShortages(household, [home])).toHaveLength(1);
    const before = household.map((member) => member.residenceBuildingId);
    assignMissingResidences(household, [home]);
    expect(household.map((member) => member.residenceBuildingId)).toEqual(before);
    const state = initGame({ seed: 4242 });
    state.entities = household;
    state.buildings = [home];
    state.resources.food = 10000;
    state.humanPopulation = household.length;
    expect(getPriorityAlerts(state).some((alert) => alert.id === 'family-housing-shortage')).toBe(true);
    const larger = building(1351, BuildingType.Mansion, { level: 3 });
    assignMissingResidences(household, [home, larger]);
    expect(household.every((member) => member.residenceBuildingId === larger.id)).toBe(true);
    expect(collectFamilyHousingShortages(household, [home, larger])).toEqual([]);
  });

  it('never overfills a home or separates dependents when even the guardian group cannot fit', () => {
    const home = building(0, BuildingType.House);
    const household = family(getResidenceCapacity(home), home.id);
    assignMissingResidences(household, [home]);
    expect(household.filter((member) => member.residenceBuildingId === home.id).length).toBeLessThanOrEqual(getResidenceCapacity(home));
    expect(household.filter((member) => member.id !== 2).every((member) => member.residenceBuildingId === household[0].residenceBuildingId)).toBe(true);
    expect(collectFamilyHousingShortages(household, [home])).toHaveLength(1);
  });

  it('updates reference, count, traits and rosters together, with a no-op on repetition', () => {
    const first = building(0, BuildingType.House, { occupants: [1] });
    const second = building(1351, BuildingType.House);
    const resident = human(1, { residenceBuildingId: 0 });
    const occupancy = buildResidenceOccupancy([resident]);
    const traits = buildResidenceTraits([resident]);
    const context = { occupancy, traits, buildings: [first, second] };
    moveResident(resident, second.id, 'family', context);
    moveResident(resident, second.id, 'family', context);
    expect(resident.residenceBuildingId).toBe(second.id);
    expect(first.occupants).toEqual([]);
    expect(second.occupants).toEqual([1]);
    expect([...occupancy]).toEqual([[second.id, 1]]);
    expect(traits.get(second.id)?.occupants.size).toBe(1);
  });

  it('counts a cursed Moon Howler in the traits exactly as in the beds', () => {
    const home = building(0, BuildingType.House);
    const resident = human(1, { residenceBuildingId: home.id });
    const cursed = createEntity(EntityType.Werewolf, 0, 0, 2, 100);
    cursed.faction = undefined;
    cursed.moonHowlerCursed = true;
    cursed.residenceBuildingId = home.id;
    const occupants = [resident, cursed];

    const traits = buildResidenceTraits(occupants);

    expect(traits.get(home.id)?.occupants.size).toBe(2);
    expect(countResidentsInBuilding(occupants, home.id)).toBe(2);
  });

  it('counts a couple as one pair, not two links', () => {
    const home = building(0, BuildingType.House);
    const first = human(1, { residenceBuildingId: home.id, partnerId: 2 });
    const second = human(2, { residenceBuildingId: home.id, partnerId: 1 });

    const traits = buildResidenceTraits([first, second]);

    expect(traits.get(home.id)?.pairs).toBe(1);
  });
});

describe('grandparents and sibling-set guardianship', () => {
  it.each(['maternal', 'paternal'])('reaches a legitimate orphan’s %s grandfather and keeps siblings together', (side) => {
    const home = building(25, BuildingType.Mansion);
    const grandfather = human(5, { gender: 'male', surname: 'Vale', residenceBuildingId: home.id });
    const mother = human(6, { alive: false, fatherId: side === 'maternal' ? 5 : undefined });
    const father = human(7, { alive: false, fatherId: side === 'paternal' ? 5 : undefined });
    const first = human(10, { motherId: 6, fatherId: 7, isJuvenile: true, age: 4 });
    const second = human(11, { motherId: 6, fatherId: 7, isJuvenile: true, age: 6 });
    const people = [grandfather, mother, father, first, second];
    expect(getChildCustodian(first, people)).toBe(grandfather);
    expect(ensureOrphanAdoption(first, people, [home])).toBe(true);
    expect(first.adoptiveFatherId).toBe(grandfather.id);
    expect(second.adoptiveFatherId).toBe(grandfather.id);
    expect(first.residenceBuildingId).toBe(home.id);
    expect(second.residenceBuildingId).toBe(home.id);
    expect(ensureOrphanAdoption(second, people.filter((person) => person.alive), [home])).toBe(false);
    expect(getChildCustodian(first, people.filter((person) => person.alive))).toBe(grandfather);
  });

  it('recovers grandparent custody from genealogy after both parent entities were pruned', () => {
    const grandfather = human(5, { gender: 'male', residenceBuildingId: 25 });
    const child = human(10, { motherId: 6, fatherId: 7, isJuvenile: true, age: 4 });
    const home = building(25, BuildingType.House);
    const genealogy = { people: { '6': { id: 6, name: 'Mother', birthSurname: '', surname: '', alive: false,
      fatherId: 5, partners: [], childrenIds: [10] } } };
    assignMissingResidences([grandfather, child], [home], undefined, undefined, genealogy);
    expect(child.adoptiveFatherId).toBe(grandfather.id);
    expect(child.residenceBuildingId).toBe(home.id);
  });

  it('chooses one couple with space for both siblings instead of independently random homes', () => {
    const small = building(20, BuildingType.House);
    const large = building(30, BuildingType.Mansion, { level: 3 });
    const firstCouple = family(getResidenceCapacity(small) - 2, small.id);
    const a = human(50, { gender: 'female', relationshipStatus: 'married', partnerId: 51, residenceBuildingId: large.id });
    const b = human(51, { gender: 'male', relationshipStatus: 'married', partnerId: 50, residenceBuildingId: large.id });
    const siblings = [70, 71].map((id) => human(id, { motherId: 80, fatherId: 81, isJuvenile: true, age: 5 }));
    const people = [...firstCouple, a, b, ...siblings];
    ensureOrphanAdoption(siblings[0], people, [small, large]);
    expect(siblings[0].adoptiveMotherId).toBe(a.id);
    expect(siblings[1].adoptiveMotherId).toBe(a.id);
    expect(siblings.every((child) => child.residenceBuildingId === large.id)).toBe(true);
  });
});

describe('manor entitlement and succession at an arbitrary building id', () => {
  it('keeps dependent minors with their parent through vacancy and succession', () => {
    const leader = human(1, { occupation: LEADER_OCCUPATION, partnerId: 3, childrenIds: [2] });
    const child = human(2, { motherId: 3, fatherId: 1, age: 8, isJuvenile: true });
    const spouse = human(3, { partnerId: 1, childrenIds: [2] });
    const stranger = human(4);
    const manor = building(1351, BuildingType.LeaderHouse);
    const ordinary = building(0, BuildingType.Mansion, { level: 3 });
    const state = { entities: [leader, child, spouse, stranger], buildings: [ordinary, manor],
      villageLeaderId: 1, tick: 0, eventLog: [] } as unknown as WorldState;
    expect(collectLeaderHousehold(state).map((member) => member.id).sort((a, b) => a - b)).toEqual([1, 2, 3]);
    syncLeaderHouseResidency(state);
    expect([...manor.occupants].sort((a, b) => a - b)).toEqual([1, 2, 3]);
    leader.alive = false;
    state.villageLeaderId = null;
    state.pendingLeaderHouseResidentIds = [2, 3];
    syncLeaderHouseResidency(state);
    expect(child.residenceBuildingId).toBe(manor.id);
    expect(spouse.residenceBuildingId).toBe(manor.id);
    state.villageLeaderId = stranger.id;
    syncLeaderHouseResidency(state);
    expect(stranger.residenceBuildingId).toBe(manor.id);
    expect(child.residenceBuildingId).toBe(ordinary.id);
    expect(spouse.residenceBuildingId).toBe(ordinary.id);
    const events = state.eventLog.length;
    syncLeaderHouseResidency(state);
    expect(state.eventLog).toHaveLength(events);
  });
});

describe('explicit legacy identity policy', () => {
  it('refuses unknown retirement history without modifying the input or pretending to infer it', () => {
    const world = initGame({ seed: 4242 });
    const payload = buildSaveData(world, createInitialView(world.width, world.height));
    delete payload.nextBuildingId;
    const before = structuredClone(payload);
    const outcome = loadGameFromParsedOutcome(payload);
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) expect(outcome.detail).toContain('retired building identities');
    expect(payload).toEqual(before);
  });
});

describe('indexed daily commute selection', () => {
  it('matches the unindexed selection with work and school trips and ordered vacant homes', () => {
    const home = building(0, BuildingType.House, { x: 0 });
    const near = building(20, BuildingType.House, { x: 600 });
    const far = building(30, BuildingType.House, { x: 800 });
    const job = building(40, BuildingType.Farm, { x: 600 });
    const school = building(50, BuildingType.School, { x: 600 });
    const unit = family(1, home.id);
    unit[0].workerBuildingId = job.id;
    unit[1].workerBuildingId = job.id;
    unit[2].schoolBuildingId = school.id;
    const residences = [home, near, far];
    const buildings = [...residences, job, school];
    const occupancy = buildResidenceOccupancy(unit);
    const plain = pickCommuteRelocation(unit, unit, residences, buildings, occupancy, new Map(), 6.4);
    const indexed = pickCommuteRelocation(unit, unit, residences, buildings, occupancy, new Map(), 6.4,
      buildCommuteRelocationIndex(residences, buildings, occupancy));
    expect(indexed).toBe(near.id);
    expect(indexed).toBe(plain);
  });
});
