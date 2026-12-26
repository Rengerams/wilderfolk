/** §12 commute trade: only a meaningful whole-household travel saving moves anyone, and only into a vacant home. */
import { describe, expect, it } from 'vitest';
import { BuildingType, EntityType } from '../src/game/gameTypes';
import type { Building, Entity } from '../src/game/gameTypes';
import { createBuilding } from '../src/game/worldGen';
import { createEntity } from '../src/game/entityFactory';
import { assignMissingResidences, createJobSeekerRelocationSearch, relocateJobSeekerForVacancy } from '../src/game/housingPipeline';
import { pickCommuteRelocation, RELOCATION_MIN_SAVED_HOURS, RELOCATION_MIN_IMPROVEMENT_RATIO } from '../src/game/housingPipeline';
import { commuteLeadHoursFor, MAX_ASSIGNABLE_COMMUTE_HOURS } from '../src/game/commuteReach';
import { TICKS_PER_DAY } from '../src/game/dayCycle';
import { LAYER_ASSIGN_INTERVAL, LAYER_ASSIGN_PHASE_TICK } from '../src/game/tickLayerAssign';

/** Human walk speed the movement owner uses; kept in step with the pickers' default. */
const WALK_SPEED = 6.4;

/** The day's final assignment pulse — the only pulse whose sweep bucket runs the daily commute move. */
const FINAL_DAILY_ASSIGN_PULSE = TICKS_PER_DAY - LAYER_ASSIGN_INTERVAL + LAYER_ASSIGN_PHASE_TICK;
/** Far home: a ~10 h walk to the job placed beside the near home, whose own trip is the one-hour floor. */
const FAR_X = 0;
const NEAR_X = 600;

function house(id: number, x: number, y = 200): Building {
  const building = createBuilding(BuildingType.House, x, y, id);
  building.completed = true;
  return building;
}

function workplace(id: number, x: number, y = 200): Building {
  const building = createBuilding(BuildingType.Farm, x, y, id);
  building.completed = true;
  building.occupants = [1, 2];
  return building;
}

function worker(id: number, homeId: number, workId: number): Entity {
  const human = createEntity(EntityType.Human, 0, 200, id, 200);
  human.alive = true;
  human.isJuvenile = false;
  human.age = 30;
  human.faction = undefined;
  human.childrenIds = [];
  human.residenceBuildingId = homeId;
  human.workerBuildingId = workId;
  return human;
}

function pupil(id: number, homeId: number, schoolId: number): Entity {
  const human = createEntity(EntityType.Human, 0, 200, id, 200);
  human.alive = true;
  human.isJuvenile = true;
  human.age = 8;
  human.faction = undefined;
  human.childrenIds = [];
  human.residenceBuildingId = homeId;
  human.schoolBuildingId = schoolId;
  return human;
}

describe('pickCommuteRelocation', () => {
  it('moves a household to a vacant home that shortens its commute', () => {
    const farHome = house(1, FAR_X);
    const nearHome = house(2, NEAR_X);
    const job = workplace(3, NEAR_X);
    const unit = [worker(20, farHome.id, job.id), worker(21, farHome.id, job.id)];

    const target = pickCommuteRelocation(
      unit,
      unit,
      [farHome, nearHome],
      [farHome, nearHome, job],
      undefined,
      new Map(),
      WALK_SPEED,
    );

    expect(target).toBe(nearHome.id);
  });

  it('protects a bonded apprentice when the spouse has a shorter commute elsewhere', () => {
    const home = house(1, FAR_X);
    const vacant = house(2, 3000);
    const spouseJob = workplace(3, 3000);
    const trainingSite = workplace(4, FAR_X);
    const spouse = worker(20, home.id, spouseJob.id);
    const apprentice = worker(21, home.id, trainingSite.id);
    const master = worker(22, home.id, trainingSite.id);
    apprentice.workerBuildingId = undefined;
    apprentice.apprenticeOfId = master.id;
    spouse.partnerId = apprentice.id;
    apprentice.partnerId = spouse.id;
    master.apprenticeId = apprentice.id;
    master.job = 'farmer';
    master.skills = { farmer: 50 };
    trainingSite.occupants = [master.id];
    const humans = [spouse, apprentice, master];
    const buildings = [home, vacant, spouseJob, trainingSite];

    expect(pickCommuteRelocation([spouse, apprentice], humans, [home, vacant], buildings,
      undefined, new Map(), WALK_SPEED)).toBeUndefined();
  });

  it('refuses a home that would leave a pupil beyond the school reach bound', () => {
    const home = house(1, 0);
    const vacant = house(2, 946);
    const job = workplace(3, 946);
    const school = createBuilding(BuildingType.School, 426, 200, 4);
    school.completed = true;
    const parent = worker(20, home.id, job.id);
    const child = pupil(21, home.id, school.id);

    // Every other guard favours the move: only the child's 520 px school trip holds the household,
    // because it lands past the reach rule the school assignment itself uses.
    const oldTotal = commuteLeadHoursFor(946, WALK_SPEED) + commuteLeadHoursFor(426, WALK_SPEED);
    const newTotal = commuteLeadHoursFor(0, WALK_SPEED) + commuteLeadHoursFor(520, WALK_SPEED);
    expect(commuteLeadHoursFor(520, WALK_SPEED)).toBeGreaterThan(MAX_ASSIGNABLE_COMMUTE_HOURS);
    expect(oldTotal - newTotal).toBeGreaterThan(RELOCATION_MIN_SAVED_HOURS);
    expect(newTotal).toBeLessThan(oldTotal * (1 - RELOCATION_MIN_IMPROVEMENT_RATIO));

    const target = pickCommuteRelocation(
      [parent, child],
      [parent, child],
      [home, vacant],
      [home, vacant, job, school],
      undefined,
      new Map(),
      WALK_SPEED,
    );

    expect(target).toBeUndefined();
  });

  it('stays put when the only vacant home is farther from work', () => {
    const home = house(1, FAR_X);
    const vacant = house(2, NEAR_X);
    const job = workplace(3, FAR_X);
    const unit = [worker(20, home.id, job.id)];

    const target = pickCommuteRelocation(
      unit,
      unit,
      [home, vacant],
      [home, vacant, job],
      undefined,
      new Map(),
      WALK_SPEED,
    );

    expect(target).toBeUndefined();
  });

  it('ignores a trivial improvement so near-equal homes never trade the household', () => {
    const home = house(1, 0);
    const barelyCloser = house(2, 106);
    const job = workplace(3, 402);
    const unit = [worker(20, home.id, job.id)];

    // The 106 px gain saves less than the meaningful threshold while still clearing the ratio guard,
    // so the absolute hours rule is the one that must hold the household in place.
    const homeHours = commuteLeadHoursFor(402, WALK_SPEED);
    const candidateHours = commuteLeadHoursFor(296, WALK_SPEED);
    expect(homeHours - candidateHours).toBeLessThan(RELOCATION_MIN_SAVED_HOURS);
    expect(candidateHours).toBeLessThanOrEqual(homeHours * (1 - RELOCATION_MIN_IMPROVEMENT_RATIO));

    const target = pickCommuteRelocation(
      unit,
      unit,
      [home, barelyCloser],
      [home, barelyCloser, job],
      undefined,
      new Map(),
      WALK_SPEED,
    );

    expect(target).toBeUndefined();
  });

  it('never targets the Leader\u2019s House as a replacement home', () => {
    const home = house(1, FAR_X);
    const manor = createBuilding(BuildingType.LeaderHouse, NEAR_X, 200, 2);
    manor.completed = true;
    const job = workplace(3, NEAR_X);
    const unit = [worker(20, home.id, job.id)];

    const target = pickCommuteRelocation(
      unit,
      unit,
      [home, manor],
      [home, manor, job],
      undefined,
      new Map(),
      WALK_SPEED,
    );

    expect(target).toBeUndefined();
  });
});

describe('assignMissingResidences — the daily commute move', () => {
  it('relocates the whole household once a day and does not trade it back', () => {
    const farHome = house(1, FAR_X);
    const nearHome = house(2, NEAR_X);
    const job = workplace(3, NEAR_X);
    const father = worker(20, farHome.id, job.id);
    const mother = worker(21, farHome.id, job.id);
    father.partnerId = mother.id;
    mother.partnerId = father.id;
    const humans = [father, mother];
    const buildings = [farHome, nearHome, job];

    // The day's final assignment pulse is the only pulse whose bucket relocates.
    assignMissingResidences(humans, buildings, humans, FINAL_DAILY_ASSIGN_PULSE);

    expect(father.residenceBuildingId).toBe(nearHome.id);
    expect(mother.residenceBuildingId).toBe(nearHome.id);

    // A second daily sweep must not trade the household back to the empty far home.
    assignMissingResidences(humans, buildings, humans, FINAL_DAILY_ASSIGN_PULSE);
    expect(father.residenceBuildingId).toBe(nearHome.id);
    expect(mother.residenceBuildingId).toBe(nearHome.id);
  });

  it('preserves established routes while offering private homes and singles separation', () => {
    const nearHome = house(1, NEAR_X);
    const farHome = house(2, 3000);
    const job = workplace(3, NEAR_X);
    const partnerA = worker(20, nearHome.id, job.id);
    const partnerB = worker(21, nearHome.id, job.id);
    partnerA.partnerId = partnerB.id;
    partnerB.partnerId = partnerA.id;
    const single = worker(22, nearHome.id, job.id);
    const people = [partnerA, partnerB, single];
    const buildings = [nearHome, farHome, job];

    for (let day = 0; day < 3; day++) {
      const report = assignMissingResidences(people, buildings, people,
        FINAL_DAILY_ASSIGN_PULSE + day * TICKS_PER_DAY);
      expect(report.violations).toEqual([]);
      expect(people.every((member) => member.residenceBuildingId === nearHome.id)).toBe(true);
      expect(report.relocations).toEqual([]);
    }

    // The preference remains live when the private home becomes practically reachable.
    farHome.x = NEAR_X;
    const report = assignMissingResidences(people, buildings, people);
    expect(report.relocations.some((move) => move.reason === 'private-home-available')).toBe(true);
    expect(people.some((member) => member.residenceBuildingId === farHome.id)).toBe(true);
  });

  it('does not undo a viable commute just to share with extended family', () => {
    const nearHome = house(1, NEAR_X);
    const kinHome = house(2, FAR_X);
    const job = workplace(3, NEAR_X);
    const workerA = worker(20, nearHome.id, job.id);
    const workerB = worker(21, nearHome.id, job.id);
    workerA.partnerId = workerB.id;
    workerB.partnerId = workerA.id;
    const unrelatedA = worker(30, nearHome.id, job.id);
    const unrelatedB = worker(31, nearHome.id, job.id);
    unrelatedA.partnerId = unrelatedB.id;
    unrelatedB.partnerId = unrelatedA.id;
    const parent = worker(40, kinHome.id, job.id);
    parent.age = 65;
    parent.workerBuildingId = undefined;
    workerA.motherId = parent.id;
    const humans = [workerA, workerB, unrelatedA, unrelatedB, parent];
    const buildings = [nearHome, kinHome, job];

    for (let day = 0; day < 3; day++) {
      const report = assignMissingResidences(humans, buildings, humans,
        FINAL_DAILY_ASSIGN_PULSE + day * TICKS_PER_DAY);
      expect(report.violations).toEqual([]);
      expect(workerA.residenceBuildingId).toBe(nearHome.id);
      expect(workerB.residenceBuildingId).toBe(nearHome.id);
    }

    // A changed commute can make the same kin reunion viable; do not ban reunion entirely.
    job.x = FAR_X;
    const report = assignMissingResidences(humans, buildings, humans,
      FINAL_DAILY_ASSIGN_PULSE + 3 * TICKS_PER_DAY);
    expect(workerA.residenceBuildingId).toBe(kinHome.id);
    expect(workerB.residenceBuildingId).toBe(kinHome.id);
    expect(report.relocations.some(move => move.reason === 'family-reunion')).toBe(true);
  });

  it('reuses a vacancy search without treating a newly employed spouse as idle', () => {
    const farHome = house(1, FAR_X);
    const nearHome = house(2, NEAR_X);
    const nearJob = workplace(3, NEAR_X);
    const unreachableJob = workplace(4, 4000);
    const adultA = worker(20, farHome.id, nearJob.id);
    const adultB = worker(21, farHome.id, nearJob.id);
    adultA.workerBuildingId = undefined;
    adultB.workerBuildingId = undefined;
    adultA.partnerId = adultB.id;
    adultB.partnerId = adultA.id;
    const humans = [adultA, adultB];
    const buildings = [farHome, nearHome, nearJob, unreachableJob];
    const search = createJobSeekerRelocationSearch(humans, buildings);
    expect(relocateJobSeekerForVacancy(humans, humans, buildings, unreachableJob, search)).toBe(false);
    adultB.workerBuildingId = nearJob.id;
    expect(relocateJobSeekerForVacancy([adultA], humans, buildings, nearJob, search)).toBe(false);
    expect(adultA.residenceBuildingId).toBe(farHome.id);
    adultB.workerBuildingId = undefined;
    expect(relocateJobSeekerForVacancy(humans, humans, buildings, nearJob, search)).toBe(true);
    expect(humans.map(member => member.residenceBuildingId)).toEqual([nearHome.id, nearHome.id]);
  });

  it('does not sacrifice an apprentice’s training commute in an occupied-home swap', () => {
    const westHome = house(1, FAR_X);
    const eastHome = house(2, 3000);
    const mentorHome = house(3, FAR_X);
    const eastJob = workplace(4, 3000);
    const westJob = workplace(5, FAR_X);
    const spouse = worker(20, westHome.id, eastJob.id);
    const apprentice = worker(21, westHome.id, westJob.id);
    const mentor = worker(22, mentorHome.id, westJob.id);
    const eastWorker = worker(23, eastHome.id, westJob.id);
    spouse.partnerId = apprentice.id;
    apprentice.partnerId = spouse.id;
    apprentice.workerBuildingId = undefined;
    apprentice.apprenticeOfId = mentor.id;
    mentor.apprenticeId = apprentice.id;
    mentor.job = 'farmer';
    mentor.skills = { farmer: 50 };
    westJob.occupants = [mentor.id, eastWorker.id];
    const tenants = Array.from({ length: 5 }, (_, i) => worker(30 + i, mentorHome.id, westJob.id));
    const people = [spouse, apprentice, mentor, eastWorker, ...tenants];
    const buildings = [westHome, eastHome, mentorHome, eastJob, westJob];

    const report = assignMissingResidences(people, buildings, people, FINAL_DAILY_ASSIGN_PULSE);
    expect(report.violations).toEqual([]);
    expect(spouse.residenceBuildingId).toBe(westHome.id);
    expect(apprentice.residenceBuildingId).toBe(westHome.id);
    expect(eastWorker.residenceBuildingId).toBe(eastHome.id);
  });

  it('swaps two occupied homes when both workers end up closer to their jobs', () => {
    const westHome = house(1, FAR_X);
    const eastHome = house(2, NEAR_X);
    const eastJob = workplace(3, NEAR_X);
    const westJob = workplace(4, FAR_X);
    const westWorker = worker(20, westHome.id, eastJob.id);
    const eastWorker = worker(21, eastHome.id, westJob.id);
    const humans = [westWorker, eastWorker];
    const buildings = [westHome, eastHome, eastJob, westJob];

    assignMissingResidences(humans, buildings, humans, FINAL_DAILY_ASSIGN_PULSE);

    expect(westWorker.residenceBuildingId).toBe(eastHome.id);
    expect(eastWorker.residenceBuildingId).toBe(westHome.id);
  });
});
