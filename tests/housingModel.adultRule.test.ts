import { describe, expect, it } from 'vitest';
import { HUMAN_ADULT_MIN_AGE } from '../src/game/daycycleconstants';
import { tryGraduateHumanChild } from '../src/game/dayCycle';
import { collectMinorHousehold, collectOwnHousehold, isAdultChildAtHome, unitIsKinOf, unitKinIndex } from '../src/game/housingModel';
import { human } from '../src/test/factories';

describe('the one adult rule', () => {
  it('graduates on age even when the juvenile flag is stale', () => {
    const almost = human(1, { age: HUMAN_ADULT_MIN_AGE - 1, isJuvenile: false });
    const adult = human(2, { age: HUMAN_ADULT_MIN_AGE, isJuvenile: true });

    expect(tryGraduateHumanChild(almost, 12, 3)).toBe(false);
    expect(tryGraduateHumanChild(adult, 12, 3)).toBe(true);
    expect(adult.isJuvenile).toBe(false);
  });

  it('keeps an unpartnered minor in the parent household', () => {
    const parent = human(1, { childrenIds: [2] });
    const child = human(2, { age: HUMAN_ADULT_MIN_AGE - 1, motherId: 1, isJuvenile: false });

    expect(collectMinorHousehold(parent, [parent, child]).map((member) => member.id)).toEqual([1, 2]);
  });

  it('rooms a partnered minor separately without calling them an adult', () => {
    const parent = human(1, { childrenIds: [2] });
    const partnered = human(2, {
      age: HUMAN_ADULT_MIN_AGE - 1,
      motherId: 1,
      partnerId: 3,
    });

    expect(collectMinorHousehold(parent, [parent, partnered]).map((member) => member.id)).toEqual([1]);
    // The housing exception is not an adulthood: age alone still blocks graduation.
    expect(tryGraduateHumanChild(partnered, 12, 3)).toBe(false);
  });

  it('builds the same household through an explicit id index', () => {
    const partner = human(2);
    const child = human(3, { age: HUMAN_ADULT_MIN_AGE - 1, motherId: 1 });
    const dead = human(4, { alive: false });
    const seed = human(1, { partnerId: 2, childrenIds: [3, 4] });
    const humans = [seed, partner, child, dead];
    const byId = new Map(humans.map((member) => [member.id, member]));

    const indexed = collectOwnHousehold(seed, humans, byId).map((member) => member.id);

    expect(indexed).toEqual([1, 2, 3]);
    expect(indexed).toEqual(collectOwnHousehold(seed, humans).map((member) => member.id));
  });

  it('keeps parent, child and sibling kin lookup in one unit index', () => {
    const member = human(1, { motherId: 10, fatherId: 11 });
    const sibling = human(2, { motherId: 10, fatherId: 21 });
    const parent = human(10);
    const unrelated = human(3, { motherId: 30, fatherId: 31 });
    const index = unitKinIndex([member]);

    expect(unitIsKinOf(index, member)).toBe(true);
    expect(unitIsKinOf(index, parent)).toBe(true);
    expect(unitIsKinOf(index, sibling)).toBe(true);
    expect(unitIsKinOf(index, unrelated)).toBe(false);
    expect(unitIsKinOf(unitKinIndex([parent]), member)).toBe(true);
    expect(unitIsKinOf(unitKinIndex([parent]), unrelated)).toBe(false);
  });

  it('treats an adult with a stale juvenile flag as an adult child at home', () => {
    const parent = human(1, { residenceBuildingId: 5 });
    const adult = human(2, {
      age: HUMAN_ADULT_MIN_AGE,
      isJuvenile: true,
      motherId: 1,
      residenceBuildingId: 5,
    });
    const movedOut = human(3, {
      age: HUMAN_ADULT_MIN_AGE,
      isJuvenile: true,
      motherId: 1,
      residenceBuildingId: 6,
    });

    expect(isAdultChildAtHome(adult, [parent, adult])).toBe(true);
    expect(isAdultChildAtHome(movedOut, [parent, movedOut])).toBe(false);
  });
});
