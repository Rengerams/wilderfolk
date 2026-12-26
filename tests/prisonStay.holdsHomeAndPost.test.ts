/**
 * A prison sentence holds the settler's bed and post: only attendance stops, so the
 * residence link, the home's roster entry and the workplace stay put.
 */
import { describe, expect, it } from 'vitest';
import { createBuilding, initGame } from '../src/game/worldGen';
import { BuildingType, JobType } from '../src/game/gameTypes';
import type { Entity, WorldState } from '../src/game/gameTypes';
import { getResidenceCapacity } from '../src/game/housingModel';
import { assignMissingResidences, restoreCustodyAfterRelease } from '../src/game/housingPipeline';
import { assignMissingWorkers, prepareWorkforce, releasePrisoners, syncJobBuildingOccupants } from '../src/game/workforce';
import { exposeAffair } from '../src/game/simulation/humanRelationships';
import { setSimSeed } from '../src/game/simRng';
import { isPlayerHuman } from '../src/game/playerHuman';
import { finishedBuilding, human } from '../src/test/factories';

const FIXTURE_SEED = 20261023;
const PRISON_ID = 900;
const HOUSE_ID = 901;
const FARM_ID = 902;

function completed(type: BuildingType, x: number, y: number, id: number) {
  const building = createBuilding(type, x, y, id);
  building.completed = true;
  return building;
}

/**
 * The world the affair path needs: a guarded prison and a housed, employed, married
 * pair that is caught; neither spouse is in the world, so no link can change.
 */
function scandalWorld(): { state: WorldState; cheater: Entity; paramour: Entity; house: { occupants: number[] } } {
  const state = initGame({ skipTerrain: true, seed: FIXTURE_SEED });
  const prison = completed(BuildingType.Prison, 400, 400, PRISON_ID);
  const house = completed(BuildingType.House, 100, 100, HOUSE_ID);
  const farm = completed(BuildingType.Farm, 120, 100, FARM_ID);
  const settler = (id: number, spouseId: number) => human(id, {
    job: JobType.Farmer,
    residenceBuildingId: house.id,
    workerBuildingId: farm.id,
    partnerId: spouseId,
    relationshipStatus: 'married',
  });
  const cheater = settler(7001, 7002);
  const paramour = settler(8001, 8002);
  const guard = human(9001, {
    job: JobType.PrisonGuard,
    workerBuildingId: prison.id,
    residenceBuildingId: house.id,
  });
  house.occupants = [cheater.id, paramour.id, guard.id];
  prison.occupants = [guard.id];
  state.buildings = [prison, house, farm];
  state.entities = [cheater, paramour, guard];
  return { state, cheater, paramour, house };
}

describe('a jailed settler keeps a reserved bed', () => {
  it('does not read the reserved bed as a free one for a homeless settler', () => {
    const house = finishedBuilding(HOUSE_ID, BuildingType.House);
    const prison = finishedBuilding(PRISON_ID, BuildingType.Prison);
    const residents = Array.from({ length: getResidenceCapacity(house) }, (_, index) =>
      human(10 + index, { residenceBuildingId: house.id }));
    const jailed = residents[residents.length - 1];
    jailed.prisonBuildingId = prison.id;
    const homeless = human(99, { residenceBuildingId: undefined });
    house.occupants = residents.map((resident) => resident.id);
    prison.occupants = [jailed.id];

    assignMissingResidences([...residents, homeless], [house, prison]);

    expect(homeless.residenceBuildingId).toBeUndefined();
    expect(jailed.residenceBuildingId).toBe(house.id);
  });
});

describe('an arrest leaves both links alone', () => {
  it('keeps the offenders housed and posted for the whole sentence', () => {
    let jailed = 0;

    // The arrest roll is seeded, so the case is searched across seeds rather than stubbed.
    for (let seed = 1; seed <= 25 && jailed === 0; seed++) {
      const { state, cheater, paramour, house } = scandalWorld();
      setSimSeed(seed);

      exposeAffair(
        state,
        cheater,
        paramour,
        'caught',
        new Map(state.entities.map((entity) => [entity.id, entity])),
        state.buildings,
        state.entities.filter(isPlayerHuman),
      );

      for (const offender of [cheater, paramour]) {
        if (offender.prisonBuildingId !== PRISON_ID) continue;
        jailed += 1;
        expect(offender.residenceBuildingId).toBe(HOUSE_ID);
        expect(offender.workerBuildingId).toBe(FARM_ID);
        expect(house.occupants).toContain(offender.id);
      }
    }

    expect(jailed).toBeGreaterThan(0);
  }, 45_000);
});

describe('a workforce pulse during the sentence', () => {
  it('leaves the jailed settler holding the post and the job', () => {
    const state = initGame({ skipTerrain: true, seed: FIXTURE_SEED });
    const prison = completed(BuildingType.Prison, 400, 400, PRISON_ID);
    const house = completed(BuildingType.House, 100, 100, HOUSE_ID);
    const farm = completed(BuildingType.Farm, 120, 100, FARM_ID);
    const settler = human(7001, {
      job: JobType.Farmer,
      residenceBuildingId: house.id,
      workerBuildingId: farm.id,
    });
    settler.prisonBuildingId = prison.id;
    settler.prisonerUntilTick = state.tick + 100;
    house.occupants = [settler.id];
    prison.occupants = [settler.id];
    farm.occupants = [settler.id];
    state.entities = [settler];
    state.buildings = [prison, house, farm];

    prepareWorkforce(state.entities, state.buildings);
    const available = human(7002, { job: undefined });
    state.entities.push(available);
    assignMissingWorkers(state.entities, state.buildings, state);

    expect(settler.workerBuildingId).toBe(FARM_ID);
    expect(settler.job).toBe(JobType.Farmer);
    expect(settler.residenceBuildingId).toBe(HOUSE_ID);
    expect(prison.occupants).toContain(settler.id);
  });
});

describe('a release is uneventful', () => {
  it('walks out to the same home and post', () => {
    const state = initGame({ skipTerrain: true, seed: FIXTURE_SEED });
    const prison = completed(BuildingType.Prison, 400, 400, PRISON_ID);
    const house = completed(BuildingType.House, 100, 100, HOUSE_ID);
    const farm = completed(BuildingType.Farm, 120, 100, FARM_ID);
    const settler = human(7001, {
      job: JobType.Farmer,
      residenceBuildingId: house.id,
      workerBuildingId: farm.id,
    });
    settler.prisonBuildingId = prison.id;
    settler.prisonerUntilTick = state.tick - 1;
    house.occupants = [settler.id];
    prison.occupants = [settler.id];
    state.entities = [settler];
    state.buildings = [prison, house, farm];
    // The normal sync excludes prisoners from an active job roster, preserving only
    // their reserved workerBuildingId. Release must restore that roster immediately.
    syncJobBuildingOccupants(state.entities, state.buildings);
    expect(farm.occupants).not.toContain(settler.id);

    releasePrisoners(state);

    expect(farm.occupants).toEqual([settler.id]);
    expect(settler.prisonBuildingId).toBeUndefined();
    expect(settler.residenceBuildingId).toBe(HOUSE_ID);
    expect(settler.workerBuildingId).toBe(FARM_ID);
    expect(house.occupants).toContain(settler.id);
    expect(prison.occupants).not.toContain(settler.id);
  });
});

describe('release of a guard imprisoned at their own workplace', () => {
  it('keeps the staff roster entry while clearing the prisoner state', () => {
    const state = initGame({ skipTerrain: true, seed: FIXTURE_SEED });
    const prison = completed(BuildingType.Prison, 400, 400, PRISON_ID);
    const guard = human(7411, {
      job: JobType.PrisonGuard,
      workerBuildingId: prison.id,
      prisonBuildingId: prison.id,
      prisonerUntilTick: state.tick - 1,
    });
    prison.occupants = [guard.id];
    state.entities = [guard];
    state.buildings = [prison];

    releasePrisoners(state);

    expect(guard.prisonBuildingId).toBeUndefined();
    expect(guard.workerBuildingId).toBe(prison.id);
    expect(prison.occupants).toContain(guard.id);
  });
});

describe('custody restoration when a prisoner is released', () => {
  it('does not move children already living with their available mother', () => {
    const state = initGame({ skipTerrain: true, seed: FIXTURE_SEED });
    const prison = completed(BuildingType.Prison, 400, 400, PRISON_ID);
    const motherHome = completed(BuildingType.House, 100, 100, HOUSE_ID);
    const fatherHome = completed(BuildingType.House, 200, 100, 903);
    const mother = human(7101, { gender: 'female', residenceBuildingId: motherHome.id });
    const father = human(7102, { gender: 'male', residenceBuildingId: fatherHome.id });
    const child = human(7103, {
      age: 8, isJuvenile: true, motherId: mother.id, fatherId: father.id,
      residenceBuildingId: motherHome.id,
    });
    father.prisonBuildingId = prison.id;
    father.prisonerUntilTick = state.tick - 1;
    prison.occupants = [father.id];
    motherHome.occupants = [mother.id, child.id];
    fatherHome.occupants = [father.id];
    state.entities = [mother, father, child];
    state.buildings = [prison, motherHome, fatherHome];

    releasePrisoners(state);

    expect(father.prisonBuildingId).toBeUndefined();
    expect(child.residenceBuildingId).toBe(motherHome.id);
    expect(motherHome.occupants).toContain(child.id);
    expect(fatherHome.occupants).not.toContain(child.id);
    expect(restoreCustodyAfterRelease(father, state.entities)).toEqual([]);
  });

  it('returns a divorced child to the released canonical custodian without requiring adoption metadata', () => {
    const state = initGame({ skipTerrain: true, seed: FIXTURE_SEED });
    const prison = completed(BuildingType.Prison, 400, 400, PRISON_ID);
    const motherHome = completed(BuildingType.House, 100, 100, HOUSE_ID);
    const fatherHome = completed(BuildingType.House, 200, 100, 903);
    const mother = human(11, { gender: 'female', residenceBuildingId: motherHome.id, pastPartnerTicks: { 12: 2 } });
    const father = human(12, { gender: 'male', residenceBuildingId: fatherHome.id, pastPartnerTicks: { 11: 2 },
      prisonBuildingId: prison.id, prisonerUntilTick: state.tick - 1 });
    const child = human(13, { age: 8, isJuvenile: true, motherId: mother.id, fatherId: father.id,
      residenceBuildingId: motherHome.id });
    const newSpouse = human(14, { residenceBuildingId: fatherHome.id, partnerId: father.id });
    father.partnerId = newSpouse.id;
    state.entities = [mother, father, child, newSpouse];
    state.buildings = [prison, motherHome, fatherHome];
    motherHome.occupants = [mother.id, child.id];
    fatherHome.occupants = [father.id, newSpouse.id];
    prison.occupants = [father.id];

    releasePrisoners(state);

    expect(child.residenceBuildingId).toBe(fatherHome.id);
    expect(father.residenceBuildingId).toBe(newSpouse.residenceBuildingId);
    expect(mother.residenceBuildingId).toBe(motherHome.id);
    expect(fatherHome.occupants).toContain(child.id);
  });

  it('restores custody when the other natural parent died during imprisonment', () => {
    const released = human(7301, { gender: 'male', residenceBuildingId: HOUSE_ID });
    const deceased = human(7302, { gender: 'female', alive: false });
    const child = human(7303, {
      age: 8, isJuvenile: true, motherId: deceased.id, fatherId: released.id,
      adoptiveMotherId: 7304, residenceBuildingId: 903,
    });

    const returned = restoreCustodyAfterRelease(released, [released, deceased, child]);

    expect(returned).toEqual([child]);
    expect(child.adoptiveMotherId).toBeUndefined();
    expect(child.adoptiveFatherId).toBeUndefined();
  });

  it('clears temporary guardians but leaves the child with an available natural custodian', () => {
    const mother = human(7201, { gender: 'female', residenceBuildingId: HOUSE_ID });
    const father = human(7202, { gender: 'male', residenceBuildingId: 903 });
    const child = human(7203, {
      age: 8, isJuvenile: true, motherId: mother.id, fatherId: father.id,
      adoptiveFatherId: 7299, residenceBuildingId: HOUSE_ID,
    });
    expect(restoreCustodyAfterRelease(father, [mother, father, child])).toEqual([]);
    expect(child.adoptiveFatherId).toBeUndefined();
    expect(child.residenceBuildingId).toBe(HOUSE_ID);
  });
});
