/**
 * `applyWorkerCommand` is the single domain implementation used by both transport paths, so
 * parity is by construction; these cases drive the command surface it serves.
 */
import { describe, expect, it } from 'vitest';
import {
  BuildingType,
  EntityType,
  JobType,
  Season,
  WeatherType,
} from '../src/game/gameTypes';
import type { Building, Entity, WorldState } from '../src/game/gameTypes';
import { applyWorkerCommand, isWorkerCommand, WORKER_CMD_PROTO, type WorkerCommand } from '../src/game/simWorker/commands';
import { getResidenceCapacity } from '../src/game/housingModel';
import { buildingAccessPoints, isAtBuildingReach } from '../src/game/buildingAccess';
import { getBuildingUpgradeEligibility } from '../src/game/buildingMaintenanceActions';
import { collectSimulationInvariantErrors } from '../src/game/simulation/simulationInvariants';
import { testWorldMap } from '../src/test/worldMapFixtures';

function human(id: number, overrides: Partial<Entity> = {}): Entity {
  return {
    id,
    type: EntityType.Human,
    x: 10,
    y: 10,
    energy: 0,
    maxEnergy: 0,
    needs: { nutrition: 80, rest: 85, stamina: 100 },
    age: 30,
    birthYear: 0,
    birthMonth: 0,
    birthDay: 0,
    alive: true,
    size: 10,
    speed: 2,
    vx: 0,
    vy: 0,
    flash: 0,
    animFrame: 0,
    spriteAngle: 0,
    childrenIds: [],
    generation: 0,
    isJuvenile: false,
    job: undefined,
    ...overrides,
  } as Entity;
}

function building(id: number, type: BuildingType, overrides: Partial<Building> = {}): Building {
  return {
    id,
    type,
    x: 0,
    y: 0,
    width: 20,
    height: 20,
    occupants: [],
    level: 1,
    constructionProgress: 1,
    completed: true,
    health: 100,
    maxHealth: 100,
    spriteScale: 1,
    buildAnimTimer: 0,
    ...overrides,
  } as Building;
}

function makeWorld(entities: Entity[], buildings: Building[]): WorldState {
  return {
    entities,
    buildings,
    tick: 0,
    paused: false,
    speed: 1,
    width: 400,
    height: 300,
    resources: { wood: 500, stone: 500, food: 500, gold: 500, iron: 0 },
    storageMax: { wood: 1000, stone: 1000, food: 1000, gold: 1000, iron: 300 },
    season: Season.Spring,
    weather: WeatherType.Clear,
    year: 0,
    dayInYear: 0,
    notifications: [],
    bigNews: [],
    floatingTexts: [],
    deathParticles: [],
    nextFloatingTextId: 1,
    nextBuildingId: 100,
    nextEntityId: 100,
    eventLog: [],
    screenShakeImpulse: 0,
    totalBuildingsCompleted: 0,
    humanPopulation: 0,
    maxHumanPopulation: 0,
    workingSettlers: 0,
    idleSettlers: 0,
    villageName: 'Roundtripville',
    villageReputation: 0,
    challenges: [],
    autoSave: false,
    wildlifeCounts: {
      grass: 0, rabbits: 0, deer: 0, wolves: 0, foxes: 0, werewolves: 0, wildkin: 0, trees: 0,
    },
    worldMap: null,
    yearlyStats: [],
    lifetimeStats: {},
    rivalSettlements: [],
    pendingDiplomacyEvents: [],
    pendingRaidEvents: [],
    pendingOutgoingRaidEvents: [],
    ecoHealthYearsAbove80: 0,
    villageLeaderId: null,
    leaderSinceYear: 0,
    lastElectionYear: -1,
    pendingElectionYear: null,
    electionBuildupNotifiedYear: null,
    electionCeremony: null,
  } as unknown as WorldState;
}

/**
 * A command's fields without `proto`. A plain `Omit` collapses a union to the keys every
 * member shares, so the union has to be distributed by hand for the bodies to survive.
 */
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
type WorkerCommandBody = DistributiveOmit<WorkerCommand, 'proto'>;

/** Wire-format command: the body is checked against the owner's union, `proto` is added here. */
const cmd = (body: WorkerCommandBody): WorkerCommand => ({ proto: WORKER_CMD_PROTO, ...body });

describe('worker command round trips (shared worker + fallback implementation)', () => {
  it('legacy assignWorker refuses completed individual job assignment', () => {
    const priest = human(1);
    const church = building(4, BuildingType.Church);
    const world = makeWorld([priest], [church]);
    const next = applyWorkerCommand(world, cmd({ op: 'assignWorker', buildingId: 4, humanId: 1 }));
    expect(next).toBe(world);
    expect(priest.workerBuildingId).toBeUndefined();
    expect(church.occupants).toEqual([]);
  });

  it('legacy removeWorker refuses completed individual job dismissal', () => {
    const priest = human(1, { workerBuildingId: 4, job: JobType.Priest });
    const church = building(4, BuildingType.Church, { occupants: [1], staffingMode: 'manual' });
    const world = makeWorld([priest], [church]);
    const next = applyWorkerCommand(world, cmd({ op: 'removeWorker', buildingId: 4, humanId: 1 }));
    expect(next).toBe(world);
    expect(church.staffingMode).toBe('manual');
    expect(church.occupants).toEqual([1]);
    expect(priest.workerBuildingId).toBe(4);
  });

  it.each(['isolated', 'owned'] as const)('completed homes reject manual assignment and eviction (%s)', (ownership) => {
    const resident = human(1, { residenceBuildingId: 4 });
    const homeless = human(2);
    const home = building(4, BuildingType.House, { occupants: [1] });
    const world = makeWorld([resident, homeless], [home]);
    const before = structuredClone(world);

    expect(applyWorkerCommand(world, cmd({ op: 'assignWorker', buildingId: 4, humanId: 2 }), ownership)).toBe(world);
    expect(applyWorkerCommand(world, cmd({ op: 'assignWorker', buildingId: 4 }), ownership)).toBe(world);
    expect(applyWorkerCommand(world, cmd({ op: 'removeWorker', buildingId: 4, humanId: 1 }), ownership)).toBe(world);
    expect(world).toEqual(before);
    expect(home.occupants).toEqual([1]);
    expect(resident.residenceBuildingId).toBe(4);
    expect(homeless.residenceBuildingId).toBeUndefined();
  });

  it.each(['isolated', 'owned'] as const)('unfinished homes still accept construction crew assignment (%s)', (ownership) => {
    const builder = human(1);
    const site = building(4, BuildingType.House, { completed: false, constructionProgress: 0 });
    const world = makeWorld([builder], [site]);
    const next = applyWorkerCommand(world, cmd({ op: 'assignWorker', buildingId: 4, humanId: 1 }), ownership);

    expect(next.buildings[0].occupants).toEqual([1]);
    expect(next.entities[0].residenceBuildingId).toBeUndefined();
    expect(next.entities[0].workerBuildingId).toBeUndefined();
    if (ownership === 'owned') {
      expect(next).toBe(world);
    } else {
      expect(next).not.toBe(world);
      expect(site.occupants).toEqual([]);
    }
  });

  it('bulk assignment still fills an unfinished home with builders, not residents', () => {
    const world = makeWorld([human(1)], [
      building(4, BuildingType.House, { completed: false, constructionProgress: 0 }),
    ]);
    const next = applyWorkerCommand(world, cmd({ op: 'assignWorker', buildingId: 4 }));

    expect(next.buildings[0].occupants).toEqual([1]);
    expect(next.entities[0].residenceBuildingId).toBeUndefined();
    expect(world.buildings[0].occupants).toEqual([]);
  });

  it('legacy assignWorker cannot transfer employees between job sites', () => {
    const workerA = human(1, { workerBuildingId: 2, job: JobType.Farmer });
    const workerB = human(2, { workerBuildingId: 2, job: JobType.Farmer });
    const farmA = building(2, BuildingType.Farm, { occupants: [1, 2] });
    const lumber = building(3, BuildingType.LumberMill);
    const world = makeWorld([workerA, workerB], [farmA, lumber]);
    const next = applyWorkerCommand(world, cmd({ op: 'assignWorker', buildingId: 3 }));
    expect(next).toBe(world);
    expect(workerA.workerBuildingId).toBe(2);
    expect(workerB.workerBuildingId).toBe(2);
  });

  it('demolishBuilding removes the building once and cleans assignments', () => {
    const worker = human(1, { workerBuildingId: 2, job: JobType.Farmer });
    const farm = building(2, BuildingType.Farm, { occupants: [1] });
    const world = makeWorld([worker], [farm]);

    const next = applyWorkerCommand(world, cmd({ op: 'demolishBuilding', buildingId: 2 }));
    const survivor = next.entities.find((e) => e.id === 1)!;

    expect(next.buildings.some((b) => b.id === 2)).toBe(false);
    expect(survivor.workerBuildingId).toBeUndefined();
    expect(survivor.occupation).toBeUndefined();
    expect(collectSimulationInvariantErrors(next)).toEqual([]);
  });

  it('demolishBuilding is safe when the building is already gone', () => {
    const world = makeWorld([human(1)], []);
    const next = applyWorkerCommand(world, cmd({ op: 'demolishBuilding', buildingId: 2 }));
    expect(next.buildings).toEqual([]);
  });

  it('repairBuilding restores health and deducts resources', () => {
    const farm = building(2, BuildingType.Farm, { health: 40 });
    const world = makeWorld([], [farm]);

    const next = applyWorkerCommand(world, cmd({ op: 'repairBuilding', buildingId: 2 }));

    expect(next.buildings.find((b) => b.id === 2)!.health).toBe(100);
    expect(next.resources.wood).toBe(490);
    expect(next.resources.stone).toBe(495);
  });

  it('upgradeBuilding raises the level and deducts resources', () => {
    const farm = building(2, BuildingType.Farm);
    const world = makeWorld([], [farm]);

    const next = applyWorkerCommand(world, cmd({ op: 'upgradeBuilding', buildingId: 2 }));

    expect(next.buildings.find((b) => b.id === 2)!.level).toBe(2);
    expect(next.resources.wood).toBe(450);
    expect(next.resources.stone).toBe(475);
    expect(next.resources.gold).toBe(450);
  });

  it('worker-owned upgrades mutate only the authoritative building without copying the colony', () => {
    const world = makeWorld([human(1)], [
      building(2, BuildingType.Farm),
      building(3, BuildingType.Quarry),
    ]);
    const unrelated = world.buildings[1];
    const humans = world.entities;

    const result = applyWorkerCommand(world, cmd({ op: 'upgradeBuilding', buildingId: 2 }), 'owned');

    expect(result).toBe(world);
    expect(world.entities).toBe(humans);
    expect(world.buildings[1]).toBe(unrelated);
    expect(world.buildings[0].level).toBe(2);
    expect(world.resources.wood).toBe(450);
    expect(world.resources.stone).toBe(475);
    expect(world.resources.gold).toBe(450);
  });

  it('isolated upgrades preserve the source state and an unavailable upgrade skips cloning', () => {
    const farm = building(2, BuildingType.Farm);
    const world = makeWorld([], [farm]);
    const next = applyWorkerCommand(world, cmd({ op: 'upgradeBuilding', buildingId: 2 }));

    expect(next).not.toBe(world);
    expect(world.buildings[0]).toBe(farm);
    expect(world.buildings[0].level).toBe(1);
    expect(next.buildings[0].level).toBe(2);
    expect(applyWorkerCommand(next, cmd({ op: 'upgradeBuilding', buildingId: 99 }))).toBe(next);
  });

  it("upgradeBuilding refuses the Leader's House, whose 20 beds are fixed", () => {
    const leaderHouse = building(2, BuildingType.LeaderHouse);
    const world = makeWorld([], [leaderHouse]);
    expect(getResidenceCapacity(leaderHouse)).toBe(20);
    // The panel hides its button and the bot skips it on exactly this verdict.
    expect(getBuildingUpgradeEligibility(world, 2).ok).toBe(false);

    const next = applyWorkerCommand(world, cmd({ op: 'upgradeBuilding', buildingId: 2 }));

    const unchanged = next.buildings.find((b) => b.id === 2)!;
    expect(unchanged.level).toBe(1);
    expect(getResidenceCapacity(unchanged)).toBe(20);
    expect(next.resources).toEqual(world.resources);
  });

  it('setMineMode switches the mine ore', () => {
    const mine = building(2, BuildingType.Mine, { mineMode: 'iron' });
    const world = makeWorld([], [mine]);

    const next = applyWorkerCommand(world, cmd({ op: 'setMineMode', buildingId: 2, mode: 'gold' }));

    expect(next.buildings.find((b) => b.id === 2)!.mineMode).toBe('gold');
  });

  it('setWorkshopRecipe switches the workshop recipe', () => {
    const workshop = building(2, BuildingType.Workshop, { workshopRecipeId: 'wooden_goods' });
    const world = makeWorld([], [workshop]);

    const next = applyWorkerCommand(world, cmd({ op: 'setWorkshopRecipe', buildingId: 2, recipeId: 'furniture' }));

    expect(next.buildings.find((b) => b.id === 2)!.workshopRecipeId).toBe('furniture');
  });
});

describe('bounded command copies', () => {
  it('isolates a changed mine without copying unrelated state and skips repeated settings', () => {
    const mine = building(2, BuildingType.Mine, { mineMode: 'iron' });
    const other = building(3, BuildingType.Workshop);
    const world = makeWorld([human(1)], [mine, other]);
    const command = cmd({ op: 'setMineMode', buildingId: 2, mode: 'gold' });
    const next = applyWorkerCommand(world, command);
    expect(mine.mineMode).toBe('iron');
    expect(next.buildings[0]).not.toBe(mine);
    expect(next.buildings[1]).toBe(other);
    expect(next.entities).toBe(world.entities);
    expect(applyWorkerCommand(next, command)).toBe(next);
  });

  it('owned Auto-fill updates the worker world in place with isolated-command parity', () => {
    const original = makeWorld(
      [human(1), human(2)],
      [building(2, BuildingType.Farm, { staffingMode: 'manual' })],
    );
    const command = cmd({ op: 'autoStaffWorkers' });
    const isolated = applyWorkerCommand(original, command);
    const authoritative = structuredClone(original);
    const result = applyWorkerCommand(authoritative, command, 'owned');

    expect(result).toBe(authoritative);
    expect(authoritative.buildings[0].staffingMode).toBe('auto');
    expect(authoritative.entities).toEqual(isolated.entities);
    expect(authoritative.buildings).toEqual(isolated.buildings);
    expect(original.buildings[0].staffingMode).toBe('manual');
    expect(original.entities.every((person) => person.workerBuildingId == null)).toBe(true);
  });

  it('owned assignment matches isolated assignment without touching the authoritative preview source', () => {
    const world = makeWorld([human(1)], [building(2, BuildingType.Workshop)]);
    const command = cmd({ op: 'assignWorker', buildingId: 2, humanId: 1 });
    const expected = applyWorkerCommand(world, command);
    const display = structuredClone(world);
    const actual = applyWorkerCommand(display, command, 'owned');
    expect(actual).toBe(display);
    expect(actual.entities).toEqual(expected.entities);
    expect(actual.buildings).toEqual(expected.buildings);
    expect(world.entities[0].workerBuildingId).toBeUndefined();
  });

  it('owned recruitment mutates the worker world in place and seats the newcomer', () => {
    const world = makeWorld([], [building(2, BuildingType.House)]);
    world.maxHumanPopulation = 10;
    const entities = world.entities;

    const result = applyWorkerCommand(world, cmd({ op: 'recruitSettler' }), 'owned');

    expect(result).toBe(world);
    expect(world.entities).toBe(entities);
    expect(world.entities).toHaveLength(1);
    expect(world.entities[0].residenceBuildingId).toBe(2);
    expect(world.resources.food).toBe(470);
    expect(world.resources.gold).toBe(480);
  });

  it('seats only the newcomer without rerunning the town-wide evening housing and staffing sweep', () => {
    const existing = human(1, { residenceBuildingId: 2 });
    const home = building(2, BuildingType.House, { occupants: [1] });
    const villa = building(3, BuildingType.Villa, { x: 320, y: 200 });
    const workplace = building(4, BuildingType.Farm);
    const world = makeWorld([existing], [home, villa, workplace]);
    world.maxHumanPopulation = 10;
    world.tick = 21 * 12;
    applyWorkerCommand(world, cmd({ op: 'recruitSettler' }), 'owned');
    const recruit = world.entities[1];
    expect(recruit.residenceBuildingId).toBe(3);
    expect(buildingAccessPoints(villa, null)).toContainEqual(expect.objectContaining({ x: recruit.x, y: recruit.y }));
    expect(isAtBuildingReach(recruit, villa, null)).toBe(true);
    expect(isAtBuildingReach(recruit, home, null)).toBe(false);
    expect(existing.residenceBuildingId).toBe(2);
    expect(existing.workerBuildingId).toBeUndefined();
    expect(recruit.workerBuildingId).toBeUndefined();
    expect(home.occupants).toEqual([1]);
    expect(villa.occupants).toEqual([recruit.id]);
    expect(workplace.occupants).toEqual([]);
  });

  it('does not jump the existing homeless queue with a newly purchased settler', () => {
    const existing = human(1);
    const world = makeWorld([existing], [building(2, BuildingType.House)]);
    world.maxHumanPopulation = 10;
    applyWorkerCommand(world, cmd({ op: 'recruitSettler' }), 'owned');
    expect(existing.residenceBuildingId).toBeUndefined();
    expect(world.entities[1].residenceBuildingId).toBeUndefined();
  });

  it('isolated recruitment keeps the source colony unchanged', () => {
    const world = makeWorld([], [building(2, BuildingType.House)]);
    world.maxHumanPopulation = 10;
    const entities = world.entities;

    const next = applyWorkerCommand(world, cmd({ op: 'recruitSettler' }));

    expect(next).not.toBe(world);
    expect(world.entities).toBe(entities);
    expect(world.entities).toHaveLength(0);
    expect(next.entities).toHaveLength(1);
  });

  it.each([
    {
      name: 'repairBuilding',
      make: () => makeWorld([], [building(2, BuildingType.Farm, { health: 40 })]),
      command: cmd({ op: 'repairBuilding', buildingId: 2 }),
      assertChanged: (world: WorldState) => expect(world.buildings[0].health).toBe(100),
    },
    {
      name: 'repairBuildings',
      make: () => makeWorld([], [
        building(2, BuildingType.Farm, { health: 40 }),
        building(3, BuildingType.Quarry, { health: 40 }),
      ]),
      command: cmd({ op: 'repairBuildings', buildingIds: [2, 3] }),
      assertChanged: (world: WorldState) => expect(world.buildings.map((site) => site.health)).toEqual([100, 100]),
    },
    {
      name: 'toggleWallGate',
      make: () => makeWorld([], [building(2, BuildingType.WallGate, { gateClosed: false })]),
      command: cmd({ op: 'toggleWallGate', buildingId: 2 }),
      assertChanged: (world: WorldState) => expect(world.buildings[0].gateClosed).toBe(true),
    },
    {
      name: 'fillBuildingWorkers',
      make: () => makeWorld([human(1)], [
        building(4, BuildingType.House, { completed: false, constructionProgress: 0 }),
      ]),
      command: cmd({ op: 'assignWorker', buildingId: 4 }),
      assertChanged: (world: WorldState) => expect(world.buildings[0].occupants).toEqual([1]),
    },
    {
      name: 'removeStaffWorkerFromBuilding',
      make: () => makeWorld([human(1, { age: 5, isJuvenile: true })], [
        building(4, BuildingType.House, { completed: false, constructionProgress: 0, occupants: [1] }),
      ]),
      command: cmd({ op: 'removeWorker', buildingId: 4, humanId: 1 }),
      assertChanged: (world: WorldState) => expect(world.buildings[0].occupants).toEqual([]),
    },
    {
      name: 'startBuilding',
      make: () => {
        const world = makeWorld([], []);
        world.worldMap = testWorldMap({ tilesX: 40, tilesY: 30, seed: 7 });
        return world;
      },
      command: cmd({ op: 'startBuilding', type: BuildingType.House, x: 100, y: 100 }),
      assertChanged: (world: WorldState) => expect(world.buildings).toHaveLength(1),
    },
  ])('worker-owned $name mutates in place with isolated parity', ({ make, command, assertChanged }) => {
    const original = make();
    const source = structuredClone(original);
    const expected = applyWorkerCommand(structuredClone(original), command);
    const authoritative = structuredClone(original);

    const result = applyWorkerCommand(authoritative, command, 'owned');

    expect(result).toBe(authoritative);
    expect(authoritative.resources).toEqual(expected.resources);
    expect(authoritative.buildings).toEqual(expected.buildings);
    expect(authoritative.entities).toEqual(expected.entities);
    expect(original).toEqual(source);
    assertChanged(authoritative);
  });
});

describe('batch repair command transport', () => {
  it('accepts distinct valid building IDs', () => {
    expect(isWorkerCommand({
      proto: WORKER_CMD_PROTO, op: 'repairBuildings', buildingIds: [2, 4, 6],
    })).toBe(true);
  });

  it('rejects empty, duplicate, malformed, negative or noninteger IDs', () => {
    for (const buildingIds of [[], [1, 1], [-1], [0], [1.5], ['1'], [NaN]]) {
      expect(isWorkerCommand({ proto: WORKER_CMD_PROTO, op: 'repairBuildings', buildingIds })).toBe(false);
    }
  });
});
