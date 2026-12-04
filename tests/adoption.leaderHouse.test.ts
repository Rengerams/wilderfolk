import { HUMAN_ADULT_MIN_AGE } from '../src/game/daycycleconstants';
/**
 * An orphan must never end up in the Leader's House: adoption's guardian pool excludes manor
 * residents, and `syncLeaderHouseResidency` must not pull the child in afterwards.
 */
import { describe, expect, it } from 'vitest';
import { createHousingLedger, ensureOrphanAdoption } from '../src/game/housingPipeline';
import { getChildCustodian, getResidenceCapacity } from '../src/game/housingModel';
import { syncLeaderHouseResidency } from '../src/game/leaderHouse';
import { setSimSeed, resetSimRng } from '../src/game/simRng';

import { BuildingType, EntityType, LEADER_OCCUPATION } from '../src/game/gameTypes';
import type { Building, Entity, WorldState } from '../src/game/gameTypes';

const LEADER_ID = 1;
const SPOUSE_ID = 2;
const ORPHAN_ID = 3;
const OTHER_COUPLE_A = 4;
const OTHER_COUPLE_B = 5;
const LEADER_HOUSE_ID = 10;
const HOUSE_ID = 11;
const DEAD_MOTHER_ID = 901;
const DEAD_FATHER_ID = 902;

function human(id: number, overrides: Partial<Entity> = {}): Entity {
  return {
    id,
    type: EntityType.Human,
    name: `Settler${id}`,
    surname: 'Test',
    gender: 'male',
    alive: true,
    age: HUMAN_ADULT_MIN_AGE + 10,
    isJuvenile: false,
    relationshipStatus: 'single',
    childrenIds: [],
    ...overrides,
  } as Entity;
}

function residence(id: number, type: BuildingType): Building {
  return {
    id,
    type,
    completed: true,
    faction: undefined,
    occupants: [],
    x: 0,
    y: 0,
    width: 20,
    height: 20,
  } as unknown as Building;
}

/**
 * A married pair plus a parentless minor. The leader carries `LEADER_OCCUPATION` and starts
 * unhoused, as in a real world before `syncLeaderHouseResidency` moves the couple in.
 */
function village(): { leader: Entity; spouse: Entity; orphan: Entity; humans: Entity[] } {
  const leader = human(LEADER_ID, {
    gender: 'male',
    relationshipStatus: 'married',
    partnerId: SPOUSE_ID,
    occupation: LEADER_OCCUPATION,
  });
  const spouse = human(SPOUSE_ID, {
    gender: 'female',
    relationshipStatus: 'married',
    partnerId: LEADER_ID,
  });
  const orphan = human(ORPHAN_ID, {
    age: 6,
    isJuvenile: true,
    motherId: DEAD_MOTHER_ID,
    fatherId: DEAD_FATHER_ID,
  });
  return { leader, spouse, orphan, humans: [leader, spouse, orphan] };
}

function makeWorld(entities: Entity[], buildings: Building[]): WorldState {
  return {
    entities,
    buildings,
    villageLeaderId: LEADER_ID,
    // `syncLeaderHouseResidency` logs its move-in/evict through `logEvent`, which reads the head of
    // this log — a real world always has it.
    eventLog: [],
    width: 400,
    height: 400,
    tick: 0,
  } as unknown as WorldState;
}

describe("orphans are not adopted into the Leader's House", () => {
  it('control: a village couple still adopts a parentless minor, and the child takes their name', () => {
    // Guards against over-fixing — the ordinary adoption path must keep working.
    const guardianA = human(OTHER_COUPLE_A, {
      surname: 'Adoptive',
      relationshipStatus: 'married',
      partnerId: OTHER_COUPLE_B,
    });
    const guardianB = human(OTHER_COUPLE_B, {
      gender: 'female',
      surname: 'Adoptive',
      relationshipStatus: 'married',
      partnerId: OTHER_COUPLE_A,
    });
    const orphan = human(ORPHAN_ID, {
      surname: 'Birthname',
      age: 6,
      isJuvenile: true,
      motherId: DEAD_MOTHER_ID,
      fatherId: DEAD_FATHER_ID,
    });

    expect(ensureOrphanAdoption(orphan, [guardianA, guardianB, orphan], [residence(HOUSE_ID, BuildingType.House)])).toBe(true);
    expect(orphan.adoptiveFatherId).toBe(OTHER_COUPLE_A);
    expect(orphan.adoptiveMotherId).toBe(OTHER_COUPLE_B);
    // An adopted child is part of the family in name as well as in the tree: the family tree and
    // the Families browser group by surname, so a birth surname here reads as a guest at home.
    expect(orphan.surname).toBe('Adoptive');
  });

  it('gives an orphan a single guardian’s surname too', () => {
    const guardian = human(OTHER_COUPLE_A, { surname: 'Solo', age: HUMAN_ADULT_MIN_AGE });
    const orphan = human(ORPHAN_ID, {
      surname: 'Birthname',
      age: 6,
      isJuvenile: true,
      motherId: DEAD_MOTHER_ID,
      fatherId: DEAD_FATHER_ID,
    });

    expect(ensureOrphanAdoption(orphan, [guardian, orphan], [residence(HOUSE_ID, BuildingType.House)])).toBe(true);
    expect(orphan.adoptiveFatherId).toBe(OTHER_COUPLE_A);
    expect(orphan.surname).toBe('Solo');
  });

  it("does not offer the leader's couple as an adoptive home", () => {
    const { orphan, humans } = village();
    const residences = [residence(LEADER_HOUSE_ID, BuildingType.LeaderHouse), residence(HOUSE_ID, BuildingType.House)];

    ensureOrphanAdoption(orphan, humans, residences);

    expect(orphan.adoptiveFatherId).toBeUndefined();
    expect(orphan.adoptiveMotherId).toBeUndefined();
  });

  it("never moves an orphan into the Leader's House", () => {
    const { leader, spouse, orphan, humans } = village();
    const leaderHouse = residence(LEADER_HOUSE_ID, BuildingType.LeaderHouse);
    const world = makeWorld([leader, spouse, orphan], [leaderHouse, residence(HOUSE_ID, BuildingType.House)]);

    ensureOrphanAdoption(orphan, humans, world.buildings);
    syncLeaderHouseResidency(world);

    expect(orphan.residenceBuildingId).not.toBe(LEADER_HOUSE_ID);
  });

  it('gives an orphan to a village couple before any single', () => {
    const coupleA = human(OTHER_COUPLE_A, {
      surname: 'Adoptive',
      relationshipStatus: 'married',
      partnerId: OTHER_COUPLE_B,
    });
    const coupleB = human(OTHER_COUPLE_B, {
      gender: 'female',
      surname: 'Adoptive',
      relationshipStatus: 'married',
      partnerId: OTHER_COUPLE_A,
    });
    const single = human(6, { surname: 'Solo', age: HUMAN_ADULT_MIN_AGE });
    const orphan = human(ORPHAN_ID, {
      surname: 'Birthname',
      age: 6,
      isJuvenile: true,
      motherId: DEAD_MOTHER_ID,
      fatherId: DEAD_FATHER_ID,
    });

    expect(ensureOrphanAdoption(
      orphan,
      [coupleA, coupleB, single, orphan],
      [residence(HOUSE_ID, BuildingType.House)],
    )).toBe(true);
    expect(orphan.adoptiveFatherId).toBe(OTHER_COUPLE_A);
    expect(orphan.adoptiveMotherId).toBe(OTHER_COUPLE_B);
    expect(orphan.surname).toBe('Adoptive');
  });

  it("does not offer an unmarried leader as a single guardian", () => {
    const leader = human(LEADER_ID, {
      occupation: LEADER_OCCUPATION,
      relationshipStatus: 'single',
    });
    const orphan = human(ORPHAN_ID, {
      age: 6,
      isJuvenile: true,
      motherId: DEAD_MOTHER_ID,
      fatherId: DEAD_FATHER_ID,
    });
    const residences = [residence(LEADER_HOUSE_ID, BuildingType.LeaderHouse), residence(HOUSE_ID, BuildingType.House)];

    ensureOrphanAdoption(orphan, [leader, orphan], residences);

    expect(orphan.adoptiveFatherId).toBeUndefined();
    expect(orphan.adoptiveMotherId).toBeUndefined();
    expect(orphan.residenceBuildingId).toBe(HOUSE_ID);
  });

  it('still houses the orphan somewhere — adoption is refused, not the bed', () => {
    // The rule is "not the manor", not "no housing": an unadopted orphan still needs a bed.
    const { orphan, humans } = village();
    const residences = [residence(LEADER_HOUSE_ID, BuildingType.LeaderHouse), residence(HOUSE_ID, BuildingType.House)];

    ensureOrphanAdoption(orphan, humans, residences);

    expect(orphan.residenceBuildingId).toBe(HOUSE_ID);
  });
});

describe('repeated orphan adoption', () => {
  it('draws from all eligible married couples without preferring lower IDs or childless households', () => {
    const selected = new Set<number>();
    try {
      for (let seed = 1; seed <= 64; seed++) {
        setSimSeed(seed);
        const a = human(10, { relationshipStatus: 'married', partnerId: 11, residenceBuildingId: 30 });
        const b = human(11, { relationshipStatus: 'married', gender: 'female', partnerId: 10, residenceBuildingId: 30 });
        const c = human(20, { relationshipStatus: 'married', partnerId: 21, residenceBuildingId: 31 });
        const d = human(21, { relationshipStatus: 'married', gender: 'female', partnerId: 20, residenceBuildingId: 31 });
        const dependent = human(50, { age: 6, fatherId: 10, motherId: 11, residenceBuildingId: 30 });
        const grown = human(51, { age: HUMAN_ADULT_MIN_AGE, adoptiveFatherId: 10, residenceBuildingId: 32 });
        const orphan = human(40, { age: 7, motherId: 900, fatherId: 901 });
        const people = [a, b, c, d, dependent, grown, orphan];
        const homes = [30, 31, 32].map((id) => residence(id, BuildingType.Mansion));
        expect(ensureOrphanAdoption(orphan, people, homes)).toBe(true);
        expect([10, 20]).toContain(orphan.adoptiveFatherId);
        selected.add(orphan.adoptiveFatherId!);
        expect(dependent.residenceBuildingId).toBe(30);
        expect(grown.adoptiveFatherId).toBe(10);
        expect(grown.residenceBuildingId).toBe(32);
      }
      expect([...selected].sort((a, b) => a - b)).toEqual([10, 20]);
    } finally {
      resetSimRng();
    }
  });

  it('excludes nonmarried linked pairs when a married couple is available', () => {
    const a = human(10, { partnerId: 11, residenceBuildingId: 30 });
    const b = human(11, { gender: 'female', partnerId: 10, residenceBuildingId: 30 });
    const c = human(20, { relationshipStatus: 'married', partnerId: 21, residenceBuildingId: 31 });
    const d = human(21, { relationshipStatus: 'married', gender: 'female', partnerId: 20, residenceBuildingId: 31 });
    const orphan = human(40, { age: 7 });
    expect(ensureOrphanAdoption(orphan, [a, b, c, d, orphan],
      [30, 31].map((id) => residence(id, BuildingType.House)))).toBe(true);
    expect(orphan.adoptiveFatherId).toBe(20);
    expect(orphan.adoptiveMotherId).toBe(21);
  });
});

describe('adoption custody and accepted placement', () => {
  it('counts only the actual custodian, even with reverse parent links on both ex-partners', () => {
    const a = human(10, { residenceBuildingId: 30, childrenIds: [50] });
    const b = human(20, { gender: 'female', residenceBuildingId: 31, childrenIds: [50] });
    const child = human(50, { age: 6, motherId: 20, fatherId: 10, residenceBuildingId: 31 });
    const orphan = human(40, { age: 7, motherId: 900, fatherId: 901 });
    const people = [a, b, child, orphan];
    const homes = [30, 31].map((id) => residence(id, BuildingType.House));
    expect(getChildCustodian(child, people)?.id).toBe(b.id);
    expect(ensureOrphanAdoption(orphan, people, homes)).toBe(true);
    expect(orphan.adoptiveFatherId === a.id || orphan.adoptiveMotherId === b.id).toBe(true);
    expect(child.residenceBuildingId).toBe(31);
  });

  it('counts forward adoptive links even when childrenIds is stale', () => {
    const a = human(10, { residenceBuildingId: 30 });
    const b = human(20, { residenceBuildingId: 31 });
    const child = human(50, { age: 6, adoptiveFatherId: 10, residenceBuildingId: 30 });
    const orphan = human(40, { age: 7, motherId: 900, fatherId: 901 });
    expect(ensureOrphanAdoption(orphan, [a, b, child, orphan],
      [30, 31].map((id) => residence(id, BuildingType.House)))).toBe(true);
    expect([a.id, b.id]).toContain(orphan.adoptiveFatherId);
    expect(child.adoptiveFatherId).toBe(a.id);
    expect(child.residenceBuildingId).toBe(30);
  });

  it('tries another candidate when the first home is refused by the ledger', () => {
    const a = human(10, { residenceBuildingId: 30 });
    const b = human(20, { residenceBuildingId: 31 });
    const orphan = human(40, { age: 6, motherId: 900, fatherId: 901 });
    const ledger = createHousingLedger();
    ledger.visited.set(orphan.id, new Set([30]));
    expect(ensureOrphanAdoption(orphan, [a, b, orphan],
      [30, 31].map((id) => residence(id, BuildingType.House)), undefined, undefined, undefined, ledger)).toBe(true);
    expect(orphan.adoptiveFatherId).toBe(b.id);
    expect(orphan.residenceBuildingId).toBe(31);
    expect(a.childrenIds).toEqual([]);
  });

  it('does not record adoption when no household fits', () => {
    const home = residence(30, BuildingType.House);
    const adults = Array.from({ length: getResidenceCapacity(home) }, (_, index) =>
      human(10 + index, { residenceBuildingId: home.id }));
    const orphan = human(40, { age: 6, motherId: 900, fatherId: 901, surname: 'Birth' });
    expect(ensureOrphanAdoption(orphan, [...adults, orphan], [home])).toBe(false);
    expect(orphan.adoptiveFatherId).toBeUndefined();
    expect(orphan.adoptiveMotherId).toBeUndefined();
    expect(orphan.surname).toBe('Birth');
    expect(adults.every((adult) => adult.childrenIds?.length === 0)).toBe(true);
  });

  it('places siblings together under one guardian', () => {
    const guardian = human(10, { residenceBuildingId: 30 });
    const a = human(40, { age: 6, motherId: 900, fatherId: 901 });
    const b = human(41, { age: 7, motherId: 900, fatherId: 901 });
    const home = residence(30, BuildingType.House);
    expect(ensureOrphanAdoption(a, [guardian, a, b], [home])).toBe(true);
    expect([a.adoptiveFatherId, b.adoptiveFatherId]).toEqual([10, 10]);
    expect([a.residenceBuildingId, b.residenceBuildingId]).toEqual([30, 30]);
    expect(ensureOrphanAdoption(b, [guardian, a, b], [home])).toBe(false);
  });

  it('does not select a partnered minor as a guardian or an adult with a minor partner', () => {
    const a = human(10, { age: HUMAN_ADULT_MIN_AGE - 1, partnerId: 11, residenceBuildingId: 30 });
    const b = human(11, { gender: 'female', partnerId: 10, residenceBuildingId: 30 });
    const adult = human(20, { residenceBuildingId: 31 });
    const orphan = human(40, { age: 6, motherId: 900, fatherId: 901 });
    expect(ensureOrphanAdoption(orphan, [a, b, adult, orphan],
      [30, 31].map((id) => residence(id, BuildingType.House)))).toBe(true);
    expect(orphan.adoptiveFatherId).toBe(adult.id);
    expect(orphan.adoptiveMotherId).toBeUndefined();
  });

  it('allows another dependent to join a stationary guardian in the same ledger', () => {
    const guardian = human(10, { residenceBuildingId: 30 });
    const a = human(40, { age: 6, motherId: 900, fatherId: 901 });
    const b = human(41, { age: 7, motherId: 902, fatherId: 903 });
    const people = [guardian, a, b];
    const home = residence(30, BuildingType.House);
    const ledger = createHousingLedger();
    expect(ensureOrphanAdoption(a, people, [home], undefined, undefined, undefined, ledger)).toBe(true);
    expect(ensureOrphanAdoption(b, people, [home], undefined, undefined, undefined, ledger)).toBe(true);
    expect(b.adoptiveFatherId).toBe(guardian.id);
    expect(b.residenceBuildingId).toBe(30);
  });

  it('replays the same eligible selection with reversed population order in a colony of 1000 adults', () => {
    try {
      const selections: number[] = [];
      for (const reverse of [false, true]) {
        setSimSeed(42);
        const adults = Array.from({ length: 1000 }, (_, i) =>
          human(100 + i, { residenceBuildingId: i < 2 ? 30 + i : undefined }));
        const orphan = human(40, { age: 6, motherId: 9000, fatherId: 9001 });
        const people = [...adults, orphan];
        const homes = [30, 31].map((id) => residence(id, BuildingType.House));
        expect(ensureOrphanAdoption(orphan, reverse ? people.reverse() : people, homes)).toBe(true);
        expect([100, 101]).toContain(orphan.adoptiveFatherId);
        selections.push(orphan.adoptiveFatherId!);
      }
      expect(selections[0]).toBe(selections[1]);
    } finally {
      resetSimRng();
    }
  });
});
