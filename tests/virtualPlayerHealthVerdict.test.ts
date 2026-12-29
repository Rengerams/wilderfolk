/**
 * The auto-play verdict must agree with the HUD: these guards drive the real action ladder
 * (`decideVirtualPlayerAction`) and the real status projection on the owner's numbers.
 */
import { testWorldMap, blockedColumn } from '../src/test/worldMapFixtures';
import { getReadOnlyPathGrid } from '../src/game/pathfinding';
import { quoteBuildingCommute, MAX_ASSIGNABLE_COMMUTE_HOURS } from '../src/game/commuteReach';
import { SPECIES_CONFIG } from '../src/game/speciesConfig';
import { describe, expect, it } from 'vitest';
import { BuildingType, BUILDING_CONFIGS, EntityType, MapPreset, MapSize, ResearchType, Season, WeatherType } from '../src/game/gameTypes';
import type {
  Building,
  Entity,
  ResearchNode,
  RivalSettlement,
  WorldMap,
  WorldState,
} from '../src/game/gameTypes';
import { decideVirtualPlayerAction, virtualPlayerWaitingReason } from '../src/game/virtualPlayer';
import { VIRTUAL_PLAYER_IDLE_STATUS, virtualPlayerStatusText } from '../src/hooks/useVirtualPlayer';
import { applyWorkerCommand } from '../src/game/simWorker/commands';
import { canAfford, isFoodAlert } from '../src/game/resourceUtils';
import { TICKS_PER_DAY } from '../src/game/dayCycleClock';
import { formatResourceCostNeed } from '../src/game/resourceCost';
import { getOpenPlayerBeds } from '../src/game/populationGrowth';
import { countHomelessSettlers } from '../src/game/housingModel';
import { collectHousingDiagnostics } from '../src/game/housingDiagnostics';
import { REPAIR_COST } from '../src/game/buildingMaintenanceActions';
import { assignMissingWorkers, canAutoChangeWorkplace } from '../src/game/workforce';

const MAP_WIDTH = 1200;
const MAP_HEIGHT = 900;
const CAMP_X = 600;
const CAMP_Y = 450;

function human(id: number, overrides: Partial<Entity> = {}): Entity {
  return {
    id, type: EntityType.Human, x: CAMP_X, y: CAMP_Y, energy: 0, maxEnergy: 0,
    needs: { nutrition: 80, rest: 85, stamina: 100 },
    age: 30, birthYear: 0, birthMonth: 0, birthDay: 0, alive: true, size: 10, speed: 2,
    vx: 0, vy: 0, flash: 0, animFrame: 0, spriteAngle: 0, childrenIds: [], generation: 0,
    isJuvenile: false, job: undefined, name: `Settler${id}`, ...overrides,
  } as Entity;
}

function building(id: number, type: BuildingType, overrides: Partial<Building> = {}): Building {
  const config = BUILDING_CONFIGS[type];
  return {
    id, type, x: 200, y: 200, width: config.width, height: config.height, occupants: [],
    level: 1, constructionProgress: 100, completed: true, health: 100, maxHealth: 100,
    spriteScale: 1, buildAnimTimer: 0, ...overrides,
  } as Building;
}

/** All-grassland map, so placement depends only on the rules under test. */
function buildableWorldMap(): WorldMap {
  const cols = Math.ceil(MAP_WIDTH / 64);
  const rows = Math.ceil(MAP_HEIGHT / 64);
  return {
    width: Math.ceil(MAP_WIDTH / 10), height: Math.ceil(MAP_HEIGHT / 10), seed: 1, rivers: [],
    preset: MapPreset.Continental, size: MapSize.Medium, cols, rows,
    elevation: new Float32Array(cols * rows).fill(0.3),
    moisture: new Float32Array(cols * rows).fill(0.5),
    temperature: new Float32Array(cols * rows).fill(0.5),
    terrain: new Uint8Array(cols * rows),
    riverDist: new Float32Array(cols * rows),
  };
}

/** A research node as the ladder reads it: `researched` is what unlocks a locked building. */
function researchNode(overrides: Partial<ResearchNode> = {}): ResearchNode {
  return {
    id: 'agriculture_1', type: ResearchType.Agriculture, name: 'Crop Rotation', description: '',
    cost: { wood: 10, stone: 0, food: 0, gold: 0, iron: 0 }, unlocked: true, researched: false,
    prerequisites: [], effects: [], icon: '', tier: 1, ...overrides,
  };
}

/** A rival camp next to the village. */
function rival(overrides: Partial<RivalSettlement> = {}): RivalSettlement {
  return {
    id: 'rival_ravenhold', name: 'Ravenhold', campX: CAMP_X, campY: CAMP_Y, population: 6,
    relationship: 'tense', foundedYear: 0, daysUntilAction: 10,
    raidCooldownDays: 0, peaceTreatyDays: 0, ...overrides,
  };
}

/** All-water map: no building can legally be placed anywhere inside the search. */
function unbuildableWorldMap(): WorldMap {
  const map = buildableWorldMap();
  // Sea level defaults to 0.24, so elevation 0 everywhere classifies to DeepWater.
  return { ...map, elevation: new Float32Array(map.cols! * map.rows!) };
}

function makeWorld(
  entities: Entity[],
  buildings: Building[],
  overrides: Partial<WorldState> = {},
): WorldState {
  return {
    entities, buildings, tick: 0, paused: false, speed: 1, width: MAP_WIDTH, height: MAP_HEIGHT,
    resources: { wood: 500, stone: 500, food: 500, gold: 500, iron: 30 },
    storageMax: { wood: 1000, stone: 1000, food: 1000, gold: 1000, iron: 300 },
    season: Season.Spring, weather: WeatherType.Clear, year: 0, dayInYear: 0,
    notifications: [], bigNews: [], floatingTexts: [], deathParticles: [],
    nextFloatingTextId: 1, nextBuildingId: 900, nextEntityId: 900, eventLog: [],
    screenShakeImpulse: 0, totalBuildingsCompleted: 0, humanPopulation: entities.length,
    maxHumanPopulation: 80, workingSettlers: 0, idleSettlers: 0, villageName: 'Botville',
    villageReputation: 62, challenges: [], autoSave: false,
    wildlifeCounts: { grass: 0, rabbits: 0, deer: 0, wolves: 0, foxes: 0, werewolves: 0, wildkin: 0, trees: 0 },
    worldMap: buildableWorldMap(), yearlyStats: [], lifetimeStats: {},
    rivalSettlements: [], pendingDiplomacyEvents: [], pendingRaidEvents: [],
    pendingOutgoingRaidEvents: [], ecoHealthYearsAbove80: 0,
    villageLeaderId: null, leaderSinceYear: 0, lastElectionYear: -1, pendingElectionYear: null,
    electionBuildupNotifiedYear: null, electionCeremony: null, researchNodes: [],
    unlockedTechs: [], activeResearch: null, researchProgress: 0, festival: null,
    ...overrides,
  } as unknown as WorldState;
}

/**
 * The owner's reporting numbers: `count` adults, all housed and all at a post, on the stated
 * stores; producers are crewed to their 3-post cap over real 6-bed Houses.
 */
function ownerColony(
  count: number,
  overrides: Partial<WorldState> = {},
  options: {
    mills?: number;
    farms?: number;
    foodProducer?: 'staffed' | 'building' | 'none';
    spareHouses?: number;
    extraBuildings?: Building[];
    leaderHouse?: boolean;
  } = {},
): WorldState {
  const {
    mills = 1, farms = 1, foodProducer = 'staffed',
    spareHouses = 2, extraBuildings = [], leaderHouse = true,
  } = options;
  const ids = Array.from({ length: count }, (_, index) => index + 1);
  const posts: Array<{ id: number; type: BuildingType }> = [];
  if (foodProducer !== 'none') {
    for (let index = 0; index < (foodProducer === 'building' ? 0 : farms); index++) {
      posts.push({ id: 300 + index, type: BuildingType.Farm });
    }
  }
  for (let index = 0; index < mills; index++) posts.push({ id: 200 + index, type: BuildingType.LumberMill });
  const houseCount = Math.ceil(count / 6) + spareHouses;
  const houseIds = Array.from({ length: houseCount }, (_, index) => 100 + index);
  const homeOf = new Map<number, number>();
  const crewOf = new Map<number, number[]>();
  let next = 0;
  for (const post of posts) {
    // Each post takes only its own crew cap (a Farm holds 2, a Mill 3): a fixture crew over its cap
    // is exactly what the surplus step would trim instead of the step under test.
    const crew = ids.slice(next, next + BUILDING_CONFIGS[post.type].maxOccupants);
    next += crew.length;
    crewOf.set(post.id, crew);
    crew.forEach((id) => homeOf.set(id, post.id));
  }

  for (const extra of extraBuildings) {
    if (!extra.completed) continue;
    for (const id of extra.occupants) {
      if (!homeOf.has(id)) homeOf.set(id, extra.id);
    }
  }

  const entities = ids.map((id) => human(id, {
    residenceBuildingId: houseIds[Math.floor((id - 1) / 6)],
    ...(homeOf.has(id) ? { workerBuildingId: homeOf.get(id) } : {}),
  }));
  const buildings: Building[] = [
    ...(leaderHouse ? [building(90, BuildingType.LeaderHouse, { x: 60, y: 60 })] : []),
    ...houseIds.map((id, index) => building(id, BuildingType.House, {
      x: 260 + index * 70, y: 300,
      occupants: ids.filter((other) => Math.floor((other - 1) / 6) === index),
    })),
    ...posts.map((post, index) => building(post.id, post.type, {
      // Close enough to the village centre that the road step has no target here (its
      // `ROAD_MIN_LINK_DISTANCE` is 260), so a fixture about storage is not paved instead.
      x: 380 + index * 14, y: 360,
      occupants: crewOf.get(post.id) ?? [],
    })),
    ...(foodProducer === 'building'
      ? [building(40, BuildingType.Farm, { x: 460, y: 380, completed: false, constructionProgress: 20 })]
      : []),
    ...extraBuildings,
  ];
  return makeWorld(entities, buildings, overrides);
}

/** What the header beside the toggle would actually read. */
function hudStatus(world: WorldState): string | null {
  return virtualPlayerStatusText(true, virtualPlayerWaitingReason(world) ?? VIRTUAL_PLAYER_IDLE_STATUS, false);
}

describe('the health verdict at the owner numbers', () => {
  it.each([
    [4, 'comfortable', false],
    [5, 'tight', true],
    [6, 'critical', true],
  ] as const)('uses assignable beds with %i ordinary residents and a reserved manor', (ordinary, pressure, shouldBuild) => {
    const world = ownerColony(ordinary + 1, {}, { mills: 1, farms: 2, spareHouses: 0 });
    world.buildings = world.buildings.filter(site => site.type !== BuildingType.House || site.id === 100);
    const home = world.buildings.find(site => site.id === 100)!;
    const manor = world.buildings.find(site => site.id === 90)!;
    home.occupants = world.entities.slice(0, ordinary).map(settler => settler.id);
    const leader = world.entities[ordinary];
    leader.residenceBuildingId = manor.id;
    manor.occupants = [leader.id];
    world.villageLeaderId = leader.id;
    const snapshot = collectHousingDiagnostics(world);
    expect(snapshot.occupiedBeds).toBe(ordinary + 1);
    expect(snapshot.totalBeds).toBeGreaterThan(7);
    expect(snapshot.openBeds).toBe(6 - ordinary);
    expect(snapshot.homelessPlayerHumans).toBe(0);
    expect(snapshot.housingPressure).toBe(pressure);
    const command = decideVirtualPlayerAction(world)?.command;
    if (shouldBuild) expect(command).toMatchObject({ op: 'startBuilding', type: BuildingType.House });
    else expect(command).not.toMatchObject({ op: 'startBuilding', type: BuildingType.House });
  });

  it('never calls a near-empty larder healthy, and names the food need it waits on', () => {
    // Owner report 2: 36 settlers, food 8 painted red, stone already recovered.
    const famine = ownerColony(36, {
      resources: { food: 8, wood: 584, stone: 288, gold: 391, iron: 130 },
    }, { foodProducer: 'building', mills: 12 });

    // The fixture really is the header's red chip, read from the header's own owner.
    expect(isFoodAlert(famine)).toBe(true);
    // Every food producer is already going up, so the ladder is right to wait — but the wait must
    // be stated, and never as "colony looks healthy".
    expect(decideVirtualPlayerAction(famine)).toBeNull();
    const reason = virtualPlayerWaitingReason(famine);
    expect(reason).not.toBeNull();
    expect(reason).toContain('larder');
    expect(hudStatus(famine)).not.toBe(VIRTUAL_PLAYER_IDLE_STATUS);
  });

  it('builds food rather than idling when the larder is short and a producer is placeable', () => {
    const famine = ownerColony(36, {
      resources: { food: 8, wood: 584, stone: 288, gold: 391, iron: 130 },
    }, { mills: 10 });

    const decision = decideVirtualPlayerAction(famine);

    expect(decision).not.toBeNull();
    expect(decision!.command).toMatchObject({ op: 'startBuilding' });
    expect(decision!.reason).toContain('food');
  });

  it('builds food capacity before a deficit when observed demand growth will overtake output', () => {
    const colony = ownerColony(20, {
      tick: 8 * TICKS_PER_DAY,
      resources: { food: 500, wood: 500, stone: 500, gold: 500, iron: 30 },
      foodHistory: Array.from({ length: 7 }, (_, index) => ({
        day: index + 1,
        produced: { farms: 80 },
        consumed: { meals: 40 + index * 5 },
      })),
    }, { mills: 0, farms: 4 });

    expect(colony.resources.food).toBeGreaterThan(20 * 3 * 2);
    const decision = decideVirtualPlayerAction(colony);
    // Upgrade real, already employed farmhands before needing another crew.
    expect(decision?.command).toMatchObject({ op: 'upgradeBuilding', buildingId: 300 });
    expect(decision?.reason).toContain('projected');
  });

  it('plans food expansion from visible demand even when every adult already works', () => {
    const world = ownerColony(5, {
      tick: 8 * TICKS_PER_DAY,
      workforcePolicy: 'survival',
      resources: { food: 500, wood: 500, stone: 500, gold: 0, iron: 30 },
      foodHistory: Array.from({ length: 7 }, (_, index) => ({
        day: index + 1,
        produced: { farms: 80 }, consumed: { meals: 40 + index * 5 },
      })),
    }, { farms: 1, mills: 1 });
    world.entities.forEach((human) => { human.lastAutoJobTransferTick = world.tick; });
    expect(world.entities.every((human) => human.workerBuildingId != null)).toBe(true);
    const action = decideVirtualPlayerAction(world);
    expect(action?.command).toMatchObject({ op: 'startBuilding', type: BuildingType.Farm });
    expect(action?.reason).toContain('projected');
  });

  it('does not use private transfer eligibility to plan food expansion', () => {
    const world = ownerColony(4, {
      tick: 8 * TICKS_PER_DAY,
      workforcePolicy: 'survival',
      resources: { food: 500, wood: 500, stone: 500, gold: 0, iron: 30 },
      foodHistory: Array.from({ length: 7 }, (_, index) => ({
        day: index + 1,
        produced: { farms: 80 }, consumed: { meals: 40 + index * 5 },
      })),
    }, { farms: 2, mills: 0 });
    expect(world.entities.every((human) => human.workerBuildingId != null)).toBe(true);
    const before = decideVirtualPlayerAction(world);
    // Private employment history is not available in a normal player construction decision.
    world.entities.forEach((human) => { human.lastAutoJobTransferTick = undefined; });
    expect(decideVirtualPlayerAction(world)).toEqual(before);
  });

  it('transfers an excess lumber worker to a waiting Farm before food runs short', () => {
    const world = ownerColony(5, {
      tick: 8 * TICKS_PER_DAY,
      workforcePolicy: 'survival',
      resources: { food: 500, wood: 500, stone: 500, gold: 0, iron: 30 },
      foodHistory: Array.from({ length: 7 }, (_, index) => ({
        day: index + 1,
        produced: { farms: 80 }, consumed: { meals: 40 + index * 5 },
      })),
    }, { farms: 1, mills: 1,
      extraBuildings: [building(77, BuildingType.Farm, { x: 340, y: 330 })] });
    world.entities.forEach((human) => { human.lastAutoJobTransferTick = world.tick; });
    const action = decideVirtualPlayerAction(world);
    expect(action?.command.op).not.toBe('autoStaffWorkers');
    assignMissingWorkers(world.entities, world.buildings, world, true);
    const after = world;
    expect(after.entities.filter((person) => person.workerBuildingId === 77)).toHaveLength(2);
    expect(after.entities.filter((person) => person.workerBuildingId === 200)).toHaveLength(1);
  });

  it('plans farms for all mouths, not just adults who can staff them', () => {
    // Working-age people and children both eat, though only adults can take a Farm
    // assignment, so the plan counts all mouths rather than adult workers.
    const colony = ownerColony(30, {}, { mills: 0, farms: 3 });
    for (const person of colony.entities.slice(18)) {
      person.age = 8;
      person.isJuvenile = true;
    }

    const decision = decideVirtualPlayerAction(colony);
    expect(decision?.command).toMatchObject({ op: 'startBuilding', type: BuildingType.Farm });
    expect(decision?.reason).toContain('3 crop producers for 30 settlers');
  });

  it('builds a second Farm before the nominal two-worker Farm is asked to feed seven settlers', () => {
    const colony = ownerColony(7, {}, { mills: 0, farms: 1 });
    const decision = decideVirtualPlayerAction(colony);
    expect(decision?.command).toMatchObject({ op: 'startBuilding', type: BuildingType.Farm });
    expect(decision?.reason).toContain('producer');
  });

  it('uses the protected workforce pipeline to crew an empty Farm under a sustained shortage', () => {
    const world = ownerColony(5, {
      tick: 4 * TICKS_PER_DAY,
      resources: { food: 8, wood: 500, stone: 200, gold: 500, iron: 150 },
      foodHistory: [1, 2, 3].map((day) => ({
        day, produced: { farms: 8 }, consumed: { meals: 18 },
      })),
    }, {
      mills: 0, farms: 1,
      extraBuildings: [
        building(77, BuildingType.Farm, { x: 340, y: 330 }),
        building(78, BuildingType.LumberMill, { x: 700, y: 420, occupants: [3, 4] }),
        building(79, BuildingType.Quarry, { x: 770, y: 420, occupants: [5] }),
      ],
    });
    const decision = decideVirtualPlayerAction(world);
    expect(decision?.command.op).not.toBe('autoStaffWorkers');
    assignMissingWorkers(world.entities, world.buildings, world, true);
    const applied = world;
    expect(applied.entities.filter((entity) => entity.workerBuildingId === 77)).toHaveLength(1);
    expect(applied.entities.filter((entity) => entity.workerBuildingId === 78)).toHaveLength(1);
    expect(applied.entities.find((entity) => entity.id === 5)?.workerBuildingId).toBe(79);
  });

  it('prevents a food shortage: a well-stocked survival colony staffs the Farm before new housing', () => {
    const world = ownerColony(3, {
      tick: 4 * TICKS_PER_DAY,
      workforcePolicy: 'survival',
      resources: { food: 500, wood: 500, stone: 200, gold: 300, iron: 150 },
    }, {
      mills: 0,
      farms: 1,
      extraBuildings: [
        building(77, BuildingType.Farm, { x: 380, y: 360 }),
        building(78, BuildingType.House, { x: 500, y: 460, completed: false, constructionProgress: 20 }),
      ],
    });
    expect(world.entities.find((person) => person.id === 3)?.workerBuildingId).toBeUndefined();

    assignMissingWorkers(world.entities, world.buildings, world, true);

    expect(world.entities.find((person) => person.id === 3)?.workerBuildingId).toBe(77);
    expect(world.buildings.find((site) => site.id === 78)?.occupants).not.toContain(3);
  });

  it('seeds an empty job building before construction for the growth preset', () => {
    const world = ownerColony(3, {
      tick: 4 * TICKS_PER_DAY,
      workforcePolicy: 'growth',
      resources: { food: 500, wood: 500, stone: 200, gold: 300, iron: 150 },
    }, {
      mills: 0,
      farms: 1,
      extraBuildings: [
        building(77, BuildingType.Farm, { x: 380, y: 360 }),
        building(78, BuildingType.House, { x: 500, y: 460, completed: false, constructionProgress: 20 }),
      ],
    });

    assignMissingWorkers(world.entities, world.buildings, world, true);

    // Finding 10: a non-survival preset seeds every empty job building with one hand before the
    // construction crew, so a builder cannot consume the only available worker.
    expect(world.buildings.find((site) => site.id === 77)?.occupants).toContain(3);
    expect(world.entities.find((person) => person.id === 3)?.workerBuildingId).toBe(77);
  });

  it('bypasses only the cooldown for an acute, measured food staffing emergency', () => {
    const world = ownerColony(4, {
      tick: 4 * TICKS_PER_DAY,
      workforcePolicy: 'survival',
      resources: { food: 8, wood: 500, stone: 200, gold: 500, iron: 150 },
      foodHistory: [1, 2, 3].map((day) => ({
        day, produced: { farms: 7 }, consumed: { meals: 20 },
      })),
    }, {
      mills: 1, farms: 1,
      extraBuildings: [building(77, BuildingType.Farm, { x: 340, y: 330 })],
    });
    world.entities.forEach((entity) => { entity.lastAutoJobTransferTick = world.tick; });
    expect(world.entities.every((entity) => !canAutoChangeWorkplace(entity, world.tick))).toBe(true);
    const decision = decideVirtualPlayerAction(world);
    expect(decision?.command.op).not.toBe('autoStaffWorkers');
    assignMissingWorkers(world.entities, world.buildings, world, true);
    const after = world;
    expect(after.entities.filter((entity) => entity.workerBuildingId === 77)).toHaveLength(1);
    expect(after.entities.filter((entity) => entity.workerBuildingId === 200)).toHaveLength(1);
    expect(after.entities.filter((entity) => entity.workerBuildingId === 300)).toHaveLength(2);
    expect(after.entities.find((entity) => entity.workerBuildingId === 77)?.lastAutoJobTransferTick)
      .toBe(world.tick);
  });

  it('preserves the player workforce preset during a food crisis', () => {
    const world = ownerColony(4, {
      tick: 4 * TICKS_PER_DAY,
      workforcePolicy: 'growth',
      resources: { food: 8, wood: 500, stone: 500, gold: 500, iron: 150 },
      foodHistory: [1, 2, 3].map((day) => ({
        day, produced: { farms: 8 }, consumed: { meals: 18 },
      })),
    }, {
      mills: 0, farms: 1,
      extraBuildings: [building(77, BuildingType.Farm, { x: 700, y: 350 })],
    });
    const decision = decideVirtualPlayerAction(world);
    expect(decision?.command.op).not.toBe('setWorkforcePolicy');
    assignMissingWorkers(world.entities, world.buildings, world, true);
    expect(world.workforcePolicy).toBe('growth');
  });

  it('preserves a separate worker while normalizing an old manual workplace during food rebalancing', () => {
    const world = ownerColony(6, {
      tick: 4 * TICKS_PER_DAY,
      resources: { food: 8, wood: 500, stone: 500, gold: 500, iron: 150 },
      foodHistory: [1, 2, 3].map((day) => ({
        day, produced: { farms: 8 }, consumed: { meals: 24 },
      })),
    }, {
      mills: 1, farms: 1,
      extraBuildings: [
        building(77, BuildingType.Farm, { x: 340, y: 330 }),
        building(79, BuildingType.Quarry, { x: 770, y: 420, occupants: [6], staffingMode: 'manual' }),
      ],
    });
    const decision = decideVirtualPlayerAction(world);
    expect(decision?.command.op).not.toBe('autoStaffWorkers');
    assignMissingWorkers(world.entities, world.buildings, world, true);
    const applied = world;
    expect(applied.buildings.find((building) => building.id === 79)?.staffingMode).toBe('auto');
    expect(applied.entities.find((entity) => entity.id === 6)?.workerBuildingId).toBe(79);
    expect(applied.entities.filter((entity) => entity.workerBuildingId === 77).length).toBeGreaterThan(0);
  });

  it('protects the last essential industry worker during famine and normalizes legacy manual staffing', () => {
    const world = ownerColony(3, {
      tick: 4 * TICKS_PER_DAY,
      resources: { food: 8, wood: 500, stone: 200, gold: 500, iron: 150 },
      foodHistory: [1, 2, 3].map((day) => ({
        day, produced: { farms: 5 }, consumed: { meals: 14 },
      })),
    }, {
      mills: 0, farms: 1,
      extraBuildings: [
        building(77, BuildingType.Farm, { x: 700, y: 350 }),
        building(78, BuildingType.LumberMill, { x: 770, y: 420, occupants: [3], staffingMode: 'manual' }),
      ],
    });
    assignMissingWorkers(world.entities, world.buildings, world, true);
    expect(world.entities.find((entity) => entity.id === 3)?.workerBuildingId).toBe(78);
    expect(world.buildings.find((building) => building.id === 78)?.staffingMode).toBe('auto');
    // The mill's last hand is protected, but a full food site seeds the empty second farm: two
    // half-crewed farms out-produce one full farm beside an idle one.
    expect(world.entities.filter((entity) => entity.workerBuildingId === 77)).toHaveLength(1);
    expect(world.entities.filter((entity) => entity.workerBuildingId === 300)).toHaveLength(1);
  });

  it('upgrades staffed farm production instead of constructing unstaffable farms when food flow is negative', () => {
    const colony = ownerColony(12, {
      tick: 4 * TICKS_PER_DAY,
      foodHistory: [1, 2, 3].map((day) => ({
        day, produced: { farms: 25 }, consumed: { meals: 90 },
      })),
    }, { mills: 0, farms: 2 });

    const decision = decideVirtualPlayerAction(colony);
    expect(decision?.command).toMatchObject({ op: 'upgradeBuilding', buildingId: 300 });
    expect(decision?.reason).toContain('food production');
  });

  it('keeps a second food site going up while a measured deficit is running', () => {
    // The deficit is real but the plan still wants capacity (8 mouths / 4 = 2 sites, one built), so the
    // existing unfinished Farm must not stop the next one being raised while the stores fall.
    const world = ownerColony(8, {
      tick: 4 * TICKS_PER_DAY,
      resources: { food: 300, wood: 500, stone: 500, gold: 0, iron: 150 },
      foodHistory: [1, 2, 3].map((day) => ({
        day, produced: { farms: 8 }, consumed: { meals: 40 },
      })),
    }, {
      mills: 1, farms: 1,
      extraBuildings: [
        building(77, BuildingType.Farm, { x: 700, y: 350, completed: false, constructionProgress: 20 }),
      ],
    });

    expect(decideVirtualPlayerAction(world)?.command).toMatchObject({
      op: 'startBuilding', type: BuildingType.Farm,
    });
  });

  it('never puts a third food site up while two already stand unfinished', () => {
    const world = ownerColony(8, {
      tick: 4 * TICKS_PER_DAY,
      resources: { food: 300, wood: 500, stone: 500, gold: 0, iron: 150 },
      foodHistory: [1, 2, 3].map((day) => ({
        day, produced: { farms: 8 }, consumed: { meals: 40 },
      })),
    }, {
      mills: 1, farms: 1,
      extraBuildings: [
        building(77, BuildingType.Farm, { x: 700, y: 350, completed: false, constructionProgress: 20 }),
        building(78, BuildingType.Farm, { x: 780, y: 350, completed: false, constructionProgress: 20 }),
      ],
    });

    expect(decideVirtualPlayerAction(world)?.command ?? null)
      .not.toMatchObject({ op: 'startBuilding', type: BuildingType.Farm });
  });

  it('does not let an old nominal producer ceiling conceal a sustained measured food deficit', () => {
    // Four mouths once planned one site, but actual 3-day food losses take precedence.
    const world = ownerColony(7, {
      tick: 4 * TICKS_PER_DAY,
      resources: { food: 300, wood: 500, stone: 500, gold: 0, iron: 150 },
      foodHistory: [1, 2, 3].map((day) => ({
        day, produced: { farms: 8 }, consumed: { meals: 18 },
      })),
    }, { mills: 0, farms: 3 });

    expect(decideVirtualPlayerAction(world)?.command)
      .toMatchObject({ op: 'startBuilding', type: BuildingType.Farm });
  });

  it('allows recovery across repeated measured deficit days despite a visible empty food site', () => {
    const world = ownerColony(3, {
      tick: 8 * TICKS_PER_DAY,
      resources: { food: 300, wood: 500, stone: 200, gold: 0, iron: 150 },
    }, {
      mills: 1, farms: 1,
      extraBuildings: [building(80, BuildingType.Mill), building(81, BuildingType.Farm)],
    });
    // A visible empty Farm must not veto recovery from a measured deficit.
    const farm = world.buildings.find((site) => site.type === BuildingType.Farm)!;
    farm.level = 3;
    for (let day = 8; day <= 14; day++) {
      world.tick = day * TICKS_PER_DAY;
      world.foodHistory = Array.from({ length: 7 }, (_, index) => ({
        day: day - 7 + index, produced: { farms: 3 }, consumed: { meals: 9 },
      }));
      const action = decideVirtualPlayerAction(world)?.command;
      expect(action?.op).toBe('startBuilding');
      if (action?.op === 'startBuilding') {
        expect([
          BuildingType.Farm, BuildingType.Greenhouse, BuildingType.FishingSpot, BuildingType.HuntingSpot,
        ]).toContain(action.type);
      }
    }
  });

  it('still raises one food site at a time outside a measured deficit', () => {
    // No food history means no measured deficit: the one-site-at-a-time rule stays as it was.
    const world = ownerColony(10, {
      tick: 4 * TICKS_PER_DAY,
      resources: { food: 500, wood: 500, stone: 500, gold: 500, iron: 150 },
    }, {
      mills: 1, farms: 1,
      extraBuildings: [
        building(77, BuildingType.Farm, { x: 700, y: 350, completed: false, constructionProgress: 20 }),
      ],
    });

    expect(decideVirtualPlayerAction(world)?.command ?? null)
      .not.toMatchObject({ op: 'startBuilding', type: BuildingType.Farm });
  });

  it('does not change the workforce preset even when every food site is crewed', () => {
    const world = ownerColony(4, {
      tick: 4 * TICKS_PER_DAY,
      workforcePolicy: 'growth',
      resources: { food: 30, wood: 500, stone: 500, gold: 500, iron: 150 },
      foodHistory: [1, 2, 3].map((day) => ({
        day, produced: { farms: 14 }, consumed: { meals: 40 },
      })),
    }, { mills: 0, farms: 1 });

    expect(decideVirtualPlayerAction(world)?.command.op).not.toBe('setWorkforcePolicy');
    assignMissingWorkers(world.entities, world.buildings, world, true);
    expect(world.workforcePolicy).toBe('growth');
  });

  it('never calls a zero-stone colony healthy, and staffs the Quarry nobody works', () => {
    // Owner report 1: ~18 settlers, 0 stone, wood and gold in store, beds free.
    const unmanned = ownerColony(18, {
      resources: { food: 489, wood: 115, stone: 0, gold: 275, iron: 30 },
    }, {
      mills: 5, farms: 2,
      // The Quarry stands complete with nobody assigned to it, and the Mills are the over-crewed
      // donors the auto-staff owner rebalances out of (`rankOverstaffedDonorBuildings`).
      extraBuildings: [building(12, BuildingType.Quarry, { x: 700, y: 380 })],
    });

    const decision = decideVirtualPlayerAction(unmanned);

    expect(decision?.command.op).not.toBe('autoStaffWorkers');
    // The automatic workforce owner, not the bot, supplies the vacant Quarry.
    assignMissingWorkers(unmanned.entities, unmanned.buildings, unmanned, true);
    const applied = unmanned;
    const quarry = applied.buildings.find((candidate) => candidate.type === BuildingType.Quarry)!;
    expect(quarry.occupants.length).toBeGreaterThan(0);
    expect(decideVirtualPlayerAction(applied)?.command.op).not.toBe('autoStaffWorkers');
  });

  it('says which producer is short when no settler can be spared for it', () => {
    // One settler with no spare hand: the ladder cannot act, so the status line must name
    // the short producer rather than reporting the colony healthy.
    const alone = makeWorld(
      [human(1, { residenceBuildingId: 1, workerBuildingId: 2 })],
      [
        building(90, BuildingType.LeaderHouse, { x: 60, y: 60 }),
        building(1, BuildingType.House, { x: 300, y: 300, occupants: [1], level: 3 }),
        building(2, BuildingType.LumberMill, { x: 400, y: 300, occupants: [1], level: 3 }),
        building(3, BuildingType.Farm, { x: 500, y: 300, occupants: [1], level: 3 }),
        building(4, BuildingType.Quarry, { x: 600, y: 300, level: 3 }),
      ],
      { resources: { food: 489, wood: 150, stone: 0, gold: 275, iron: 30 } },
    );

    expect(decideVirtualPlayerAction(alone)).toBeNull();
    expect(virtualPlayerWaitingReason(alone)).not.toBe('Quarry');
    expect(hudStatus(alone)).not.toBe(VIRTUAL_PLAYER_IDLE_STATUS);
  });

  it('still reports healthy for a colony that really has everything', () => {
    const stocked = ownerColony(9, {
      // Stone without extra storage is capped at 300; 500 would be a real storage alert.
      resources: { food: 500, wood: 500, stone: 200, gold: 500, iron: 150 },
    }, {
      extraBuildings: [
        building(12, BuildingType.Quarry, { x: 700, y: 380, occupants: [7] }),
        building(13, BuildingType.Mine, { x: 760, y: 380, occupants: [8] }),
      ],
    });
    expect(countHomelessSettlers(stocked)).toBe(0);
    expect(getOpenPlayerBeds(stocked)).toBeGreaterThanOrEqual(3);

    expect(virtualPlayerWaitingReason(stocked)).toBeNull();
    expect(hudStatus(stocked)).toBe(VIRTUAL_PLAYER_IDLE_STATUS);
  });
});

describe('the ladder builds ahead of need, bounded by the owners', () => {
  it('raises a House while every settler is still housed', () => {
    // 48 settlers fill eight 6-bed Houses with no spare bed: the housing owner calls that
    // pressure `tight`, and the ladder builds ahead of it.
    const crowded = ownerColony(48, {}, {
      mills: 16,
      spareHouses: 0,
      leaderHouse: false,
      extraBuildings: [building(91, BuildingType.LeaderHouse, { x: 60, y: 60, completed: false, constructionProgress: 10 })],
    });
    expect(countHomelessSettlers(crowded)).toBe(0);
    expect(getOpenPlayerBeds(crowded)).toBe(0);

    const decision = decideVirtualPlayerAction(crowded);

    expect(decision).not.toBeNull();
    expect(decision!.command).toMatchObject({ op: 'startBuilding', type: BuildingType.House });
  });

  it('upgrades an occupied Farm first when measured food losses persist', () => {
    const world = ownerColony(24, {
      tick: 4 * TICKS_PER_DAY,
      resources: { food: 500, wood: 500, stone: 500, gold: 500, iron: 30 },
      foodHistory: [1, 2, 3].map((day) => ({
        day, produced: { farms: 40 }, consumed: { meals: 66, spoilage: 4 },
      })),
    }, { mills: 1, farms: 4 });

    // The deficit response must improve a staffed producer before creating an idle site.
    const decision = decideVirtualPlayerAction(world);
    expect(decision?.command.op).toBe('upgradeBuilding');
    if (!decision || decision.command.op !== 'upgradeBuilding') throw new Error('expected a farm upgrade');
    const upgradedBuildingId = decision.command.buildingId;
    const target = world.buildings.find((site) => site.id === upgradedBuildingId);
    expect(target?.type).toBe(BuildingType.Farm);
    expect(target?.occupants.length).toBeGreaterThan(0);
    expect(decision.reason).toContain('measured food production does not cover consumption');
  });

  it('staffs an idle Farm before ordering another during a measured deficit', () => {
    const world = ownerColony(12, {
      tick: 4 * TICKS_PER_DAY,
      resources: { food: 150, wood: 500, stone: 500, gold: 500, iron: 30 },
      foodHistory: [1, 2, 3].map((day) => ({
        day, produced: { farms: 20 }, consumed: { meals: 40 },
      })),
    }, {
      mills: 3, farms: 1,
      extraBuildings: [building(77, BuildingType.Farm, { x: 700, y: 350 })],
    });

    const decision = decideVirtualPlayerAction(world);
    expect(decision?.command.op).not.toBe('autoStaffWorkers');
    assignMissingWorkers(world.entities, world.buildings, world, true);
    const staffed = world;
    expect(staffed.entities.filter((entity) => entity.workerBuildingId === 77).length).toBeGreaterThan(0);
  });

  it('allows low-stock food recovery independently of private transfer history but bounds pending construction', () => {
    const world = ownerColony(2, {
      tick: 4 * TICKS_PER_DAY,
      resources: { food: 0, wood: 500, stone: 500, gold: 500, iron: 30 },
    }, {
      mills: 0, farms: 1,
      extraBuildings: [building(77, BuildingType.Farm, { x: 700, y: 350 })],
    });
    for (const entity of world.entities) entity.lastAutoJobTransferTick = world.tick;
    const recovery = decideVirtualPlayerAction(world);
    expect(recovery?.command).toMatchObject({ op: 'startBuilding', type: BuildingType.Farm });
    for (const entity of world.entities) entity.lastAutoJobTransferTick = undefined;
    expect(decideVirtualPlayerAction(world)).toEqual(recovery);

    // Low stock alone permits one pending food site, not another every hour.
    world.buildings.push(building(78, BuildingType.Farm, {
      x: 780, y: 350, completed: false, constructionProgress: 20,
    }));
    expect(decideVirtualPlayerAction(world)?.command)
      .not.toMatchObject({ op: 'startBuilding', type: BuildingType.Farm });
  });

  it('uses measured fish and hunting yield instead of counting them as Farm-equivalent sites', () => {
    const producers = [
      building(411, BuildingType.FishingSpot, { x: 700, y: 400 }),
      building(412, BuildingType.HuntingSpot, { x: 800, y: 400 }),
    ];
    // These sites out-produced resident consumption for three consecutive days, so no
    // artificial Farm target is needed; all actual yield enters the ledger.
    const healthy = ownerColony(24, {
      tick: 4 * TICKS_PER_DAY,
      resources: { food: 500, wood: 500, stone: 500, gold: 500, iron: 150 },
      foodHistory: [1, 2, 3].map((day) => ({
        day, produced: { fishing: 60, hunting: 30 }, consumed: { meals: 70 },
      })),
    }, { mills: 12, farms: 0, extraBuildings: producers });
    const decision = decideVirtualPlayerAction(healthy);
    expect(decision?.command).not.toMatchObject({ op: 'startBuilding', type: BuildingType.Farm });
    expect(decision?.command).not.toMatchObject({ op: 'startBuilding', type: BuildingType.Greenhouse });
  });

  it.each([5, 17])('recovers depleted material supply with a commutable site for %i adults despite an inaccessible producer', (adults) => {
    const worldMap = testWorldMap({ tilesX: 120, tilesY: 90, tileType: blockedColumn(52) });
    const world = ownerColony(adults, {
      worldMap, width: 1200, height: 900,
      resources: { food: 500, wood: 500, stone: 0, gold: 500, iron: 300 },
    }, { farms: Math.ceil(adults / 5), extraBuildings: [building(550, BuildingType.Quarry, { x: 700, y: 300 })] });
    const decision = decideVirtualPlayerAction(world);
    expect(decision?.command).toMatchObject({ op: 'startBuilding', type: BuildingType.Quarry });
    if (decision?.command.op !== 'startBuilding') throw new Error('expected producer');
    const site = building(551, BuildingType.Quarry, decision.command);
    const grid = getReadOnlyPathGrid(worldMap, [...world.buildings, site]);
    const home = world.buildings.find(b => b.id === 100)!;
    const commute = quoteBuildingCommute(home, site, SPECIES_CONFIG[EntityType.Human].speed, grid);
    expect(commute.status).toBe('priced');
    if (commute.status === 'priced') expect(commute.leadHours).toBeLessThanOrEqual(MAX_ASSIGNABLE_COMMUTE_HOURS);
    expect(site.x).toBeLessThan(520);
  });

  it('does not replace a reachable empty Quarry solely because the material shelf is depleted', () => {
    const worldMap = testWorldMap({ tilesX: 120, tilesY: 90, tileType: blockedColumn(52) });
    const world = ownerColony(5, {
      worldMap, width: 1200, height: 900,
      resources: { food: 500, wood: 500, stone: 0, gold: 500, iron: 300 },
    }, { extraBuildings: [building(550, BuildingType.Quarry, { x: 400, y: 530 })] });
    expect(decideVirtualPlayerAction(world)?.command).not.toMatchObject({ op: 'startBuilding', type: BuildingType.Quarry });
  });

  it.each([false, true])('does not build the next food producer across an impassable river (preferred district: %s)', (preferred) => {
    const worldMap = testWorldMap({ tilesX: 120, tilesY: 90, tileType: blockedColumn(52) });
    const world = ownerColony(5, {
      worldMap, width: 1200, height: 900,
      resources: { food: 1, wood: 500, stone: 500, gold: 500, iron: 300 },
    }, { extraBuildings: [building(550, BuildingType.Road, { x: 700, y: 300 })] });
    if (preferred) world.districtPlan = { nextId: 2, districts: [{ id: 1, name: 'Far bank', kind: 'farming',
      preferExpansion: true, left: 620, top: 100, right: 1000, bottom: 700 }] };
    const decision = decideVirtualPlayerAction(world);
    expect(decision?.command).toMatchObject({ op: 'startBuilding', type: BuildingType.Farm });
    if (decision?.command.op !== 'startBuilding') throw new Error('expected producer');
    const site = building(551, BuildingType.Farm, decision.command);
    const home = world.buildings.find(b => b.id === 100)!;
    const commute = quoteBuildingCommute(home, site, SPECIES_CONFIG[EntityType.Human].speed,
      getReadOnlyPathGrid(worldMap, [...world.buildings, site]));
    expect(commute.status).toBe('priced');
    if (commute.status === 'priced') expect(commute.leadHours).toBeLessThanOrEqual(MAX_ASSIGNABLE_COMMUTE_HOURS);
    expect(site.x).toBeLessThan(520);
  });

  it('leaves near-full material shelves alone, even when the daily capacity snapshot is stale', () => {
    const world = ownerColony(24, {
      resources: { food: 500, wood: 790, stone: 290, gold: 500, iron: 290 },
      storageMax: { wood: 9999, stone: 9999, iron: 9999, gold: 20000, food: 800 },
    }, { farms: 7, extraBuildings: [
      building(550, BuildingType.Quarry, { occupants: [18], x: 500, y: 540 }),
      building(551, BuildingType.Mine, { occupants: [19], x: 590, y: 550 }),
    ] });
    const action = decideVirtualPlayerAction(world);
    expect(action).not.toBeNull();
    expect(action?.command.op === 'startBuilding'
      && ([BuildingType.LumberMill, BuildingType.Quarry, BuildingType.Mine] as readonly BuildingType[]).includes(action.command.type)).toBe(false);
    expect(virtualPlayerWaitingReason(world)).not.toContain('producer for 24 adults');
  });

  it('does not request new producers solely because a completed storehouse reduces shelf utilisation', () => {
    const world = ownerColony(24, {
      resources: { food: 500, wood: 790, stone: 650, gold: 500, iron: 750 },
    }, { farms: 7, extraBuildings: [
      building(550, BuildingType.Quarry, { occupants: [18], x: 500, y: 540 }),
      building(551, BuildingType.Mine, { occupants: [19], x: 590, y: 550 }),
      building(552, BuildingType.WoodStorehouse, { x: 670, y: 550 }),
      building(553, BuildingType.LumberMill, { completed: false, constructionProgress: 20, x: 750, y: 550 }),
    ] });
    expect(virtualPlayerWaitingReason(world)).toBeNull();
    world.buildings.pop();
    const action = decideVirtualPlayerAction(world);
    expect(action?.command.op === 'startBuilding'
      && ([BuildingType.LumberMill, BuildingType.Quarry, BuildingType.Mine] as readonly BuildingType[]).includes(action.command.type)).toBe(false);
    expect(virtualPlayerWaitingReason(world)).toBeNull();
    world.resources.wood = 700; // Below 3 low-stock floors per planned producer (2 * 120 * 3).
    expect(decideVirtualPlayerAction(world)?.command).toMatchObject({ op: 'startBuilding', type: BuildingType.LumberMill });
  });

  it('recovers a depleted shelf ahead of optional construction on another material', () => {
    const world = ownerColony(24, {
      resources: { food: 500, wood: 500, stone: 0, gold: 500, iron: 150 },
    }, { farms: 7 });
    expect(decideVirtualPlayerAction(world)?.command).toMatchObject({ op: 'startBuilding', type: BuildingType.Quarry });
    world.buildings.push(building(553, BuildingType.LumberMill, {
      x: 750, y: 550, completed: false, constructionProgress: 20,
    }));
    const action = decideVirtualPlayerAction(world);
    expect(action?.command).toMatchObject({ op: 'startBuilding', type: BuildingType.Quarry });
    const applied = applyWorkerCommand(world, action!.command);
    expect(applied.buildings.some(site => site.type === BuildingType.Quarry && !site.completed)).toBe(true);
    expect(decideVirtualPlayerAction(applied)?.command).not.toMatchObject({ op: 'startBuilding', type: BuildingType.Quarry });
  });

  it('keeps adding producers as the village grows instead of stopping at the first', () => {
    // One Lumber Mill for 24 settlers is under the ladder's own one-per-12 line, so the village has
    // outgrown what it built, and the wood reserve has not yet reached the scaling target.
    // Keep iron above its emergency floor so the fixture actually isolates optional growth.
    const world = ownerColony(24, {
      resources: { food: 500, wood: 500, stone: 500, gold: 500, iron: 150 },
    }, { mills: 1, farms: 7 });

    const decision = decideVirtualPlayerAction(world);

    expect(decision).not.toBeNull();
    expect(decision!.command).toMatchObject({ op: 'startBuilding', type: BuildingType.LumberMill });
    expect(decision!.reason).toContain('24 adults');
  });

  it('names adults rather than the total population in industry proposals and waits', () => {
    const world = ownerColony(30, {
      resources: { food: 500, wood: 500, stone: 500, gold: 500, iron: 150 },
    }, { mills: 1, farms: 7 });
    for (const person of world.entities.slice(24)) {
      person.age = 8;
      person.isJuvenile = true;
    }

    expect(decideVirtualPlayerAction(world)?.command)
      .toMatchObject({ op: 'startBuilding', type: BuildingType.LumberMill });
    expect(decideVirtualPlayerAction(world)?.reason).toContain('1 for 24 adults');
    world.worldMap = unbuildableWorldMap();
    expect(hudStatus(world)).toContain('1 producer for 24 adults');
  });

  it('names the price and the resource it is saving for', () => {
    // 18 settlers and no industry at all, on 5 wood and no stone: every producer the ladder wants is
    // priced out, so the status line must state the price rather than the colony's health.
    const broke = ownerColony(18, {
      resources: { food: 489, wood: 5, stone: 0, gold: 275, iron: 30 },
    }, { mills: 0, farms: 1 });

    expect(decideVirtualPlayerAction(broke)).toBeNull();
    const reason = virtualPlayerWaitingReason(broke)!;
    expect(reason).toMatch(/Need \d+(w|s|f|g|i)[^]*for a [A-Z]/);
  });

  it('will not spend the repair materials on a building the colony could otherwise afford', () => {
    // 36 settlers want four food producers and own one; the Farm is affordable only by
    // dipping into the repair owner's 10 wood, so the reserve must refuse it.
    const thin = ownerColony(36, {
      resources: { food: 500, wood: 30, stone: 500, gold: 500, iron: 30 },
    }, { mills: 12, farms: 1 });
    expect(canAfford(thin, BUILDING_CONFIGS[BuildingType.Farm].cost)).toBe(true);
    expect(REPAIR_COST.wood).toBeGreaterThan(5);

    expect(decideVirtualPlayerAction(thin)?.command ?? null)
      .not.toMatchObject({ op: 'startBuilding', type: BuildingType.Farm });
    expect(virtualPlayerWaitingReason(thin)).not.toBeNull();
  });

  it('grows the building count across many days instead of idling', () => {
    // One action per in-game hour is the bot's contract; a simulated day lets construction finish
    // and refills the shelves, so the ladder is judged on its next decision, not on build time.
    const start = ownerColony(36, {
      resources: { food: 500, wood: 500, stone: 500, gold: 500, iron: 30 },
    }, { mills: 1, farms: 1, spareHouses: 0, leaderHouse: false });
    start.buildings.push(
      building(91, BuildingType.LeaderHouse, { x: 60, y: 60, completed: false, constructionProgress: 10 }),
    );
    let world = start;
    const acts: string[] = [];

    for (let day = 0; day < 12; day++) {
      const before = world.buildings.length;
      for (let hour = 0; hour < 3; hour++) {
        const decision = decideVirtualPlayerAction(world);
        if (!decision) continue;
        acts.push(decision.reason);
        world = applyWorkerCommand(world, decision.command);
      }
      expect(world.buildings.length).toBeGreaterThanOrEqual(before);
      // The day passes: sites finish and the shelves are restocked.
      world = {
        ...world,
        buildings: world.buildings.map((candidate) => (
          candidate.completed ? candidate : { ...candidate, completed: true, constructionProgress: 100 }
        )),
        resources: { ...start.resources },
      };
    }

    expect(acts.length).toBeGreaterThanOrEqual(6);
    expect(world.buildings.length).toBeGreaterThan(start.buildings.length + 3);
    const producers = ['Farm', 'Lumber Mill', 'Quarry'].filter(
      (label) => acts.some((reason) => reason.includes(label)),
    );
    expect(producers.length).toBeGreaterThanOrEqual(2);
  });
});

describe('food-chain decisions under a recorded deficit', () => {
  const deficit = [1, 2, 3].map((day) => ({
    day, produced: { farms: 20 }, consumed: { meals: 55 },
  }));

  function deficitVillage(overrides: Partial<WorldState> = {}): WorldState {
    const state = ownerColony(12, {
      tick: 4 * TICKS_PER_DAY,
      foodHistory: deficit,
      ...overrides,
    }, { mills: 0, farms: 2 });
    // The staffed farms are already fully upgraded. The bot must now use
    // other food-chain mechanics rather than repeatedly proposing upgrades.
    for (const site of state.buildings) {
      if (site.type === BuildingType.Farm) site.level = 3;
    }
    return state;
  }

  it('keeps expanding food despite a positive week when the completed month still has a serious deficit', () => {
    // A short harvest recovery can conceal the earlier depletion and ongoing immigration.
    // Twenty-three deficit days outweigh a strong final week; do not resume optional growth.
    const foodHistory = Array.from({ length: 30 }, (_, index) => ({
      day: index + 1,
      produced: { farms: index < 23 ? 25 : 85 },
      consumed: { meals: 60 },
    }));
    const state = deficitVillage({
      tick: 31 * TICKS_PER_DAY,
      foodHistory,
      foodSpoilageRate: 0,
    });
    expect(decideVirtualPlayerAction(state)?.command).toMatchObject({
      op: 'startBuilding', type: BuildingType.Farm,
    });
  });

  it('builds a Mill when its research is available to amplify existing farms', () => {
    const state = deficitVillage({
      researchNodes: [researchNode({ id: 'agriculture_2', researched: true })],
      unlockedTechs: ['agriculture_2'],
    });
    const choice = decideVirtualPlayerAction(state);
    expect(choice?.command).toMatchObject({ op: 'startBuilding', type: BuildingType.Mill });
    expect(choice?.reason).toContain('Mill');
  });

  it('builds a Silo at full storage even when spoilage is zero', () => {
    const state = deficitVillage({ foodSpoilageRate: 0 });
    state.resources.food = state.storageMax.food;
    expect(decideVirtualPlayerAction(state)?.command).toMatchObject({
      op: 'startBuilding', type: BuildingType.Silo,
    });
  });

  it('prioritises food production instead of a Silo while stores are empty', () => {
    const state = deficitVillage({ foodSpoilageRate: 0.008 });
    state.resources.food = 0;
    expect(decideVirtualPlayerAction(state)?.command).toMatchObject({
      op: 'startBuilding', type: BuildingType.Farm,
    });
  });

  it('builds an unlocked Greenhouse rather than another Farm when shortages persist', () => {
    const state = deficitVillage({
      foodSpoilageRate: 0,
      researchNodes: [researchNode({ researched: true })],
      unlockedTechs: ['agriculture_1'],
    });
    expect(decideVirtualPlayerAction(state)?.command).toMatchObject({
      op: 'startBuilding', type: BuildingType.Greenhouse,
    });
  });

  it('can choose a Hunting Spot with safe nearby prey and a healthy ecosystem', () => {
    const state = deficitVillage({ foodSpoilageRate: 0, ecosystemHealth: 90 });
    state.entities.push(human(991, { type: EntityType.Deer, x: CAMP_X, y: CAMP_Y }));
    const choice = decideVirtualPlayerAction(state);
    expect(choice?.command).toMatchObject({
      op: 'startBuilding', type: BuildingType.HuntingSpot,
    });
  });

  it('avoids a wildlife-only solution when no safe prey is available', () => {
    const state = deficitVillage({ foodSpoilageRate: 0, ecosystemHealth: 90 });
    expect(decideVirtualPlayerAction(state)?.command).toMatchObject({
      op: 'startBuilding', type: BuildingType.Farm,
    });
  });

  it('does not add speculative beds before the food forecast can feed new arrivals', () => {
    const state = ownerColony(36, {
      tick: 8 * TICKS_PER_DAY,
      resources: { food: 1000, wood: 500, stone: 500, gold: 500, iron: 100 },
      foodHistory: Array.from({ length: 7 }, (_, index) => ({
        day: index + 1, produced: { farms: 150 },
        consumed: { meals: 50 + 10 * index },
      })),
    }, { mills: 0, farms: 3, spareHouses: 0 });
    expect(countHomelessSettlers(state)).toBe(0);
    expect(getOpenPlayerBeds(state)).toBe(0);
    expect(decideVirtualPlayerAction(state)?.command).not.toMatchObject({
      op: 'startBuilding', type: BuildingType.House,
    });
  });

  it('postpones spare housing during food losses without neglecting actual homelessness', () => {
    const state = ownerColony(36, {
      tick: 4 * TICKS_PER_DAY,
      foodHistory: deficit,
    }, { mills: 0, farms: 3, spareHouses: 0 });
    expect(countHomelessSettlers(state)).toBe(0);
    expect(getOpenPlayerBeds(state)).toBe(0);
    expect(decideVirtualPlayerAction(state)?.command).not.toMatchObject({
      op: 'startBuilding', type: BuildingType.House,
    });
  });
});

describe('the storage buildings the owner reported missing', () => {
  it('prioritises new production over a Silo during a measured recurring meal deficit with high reserves', () => {
    const world = ownerColony(12, {
      tick: 4 * TICKS_PER_DAY,
      resources: { food: 760, wood: 500, stone: 200, gold: 500, iron: 150 },
      storageMax: { wood: 800, stone: 300, food: 800, gold: 20000, iron: 300 },
      foodHistory: [1, 2, 3].map(day => ({ day, produced: { farms: 20 }, consumed: { meals: 55 } })),
    }, { farms: 2, extraBuildings: [building(550, BuildingType.Mill, { x: 700, y: 440 })] });
    for (const site of world.buildings) {
      if (site.type === BuildingType.Farm) site.level = 3;
    }
    const decision = decideVirtualPlayerAction(world);
    expect(decision?.command).toMatchObject({ op: 'startBuilding', type: BuildingType.Farm });
    expect(decision?.reason).toContain('actual food production trails consumption');
  });

  it('uses the completed Silo capacity rather than queueing another on a stale daily cap', () => {
    const world = ownerColony(12, {
      resources: { food: 760, wood: 300, stone: 200, gold: 100, iron: 150 },
      storageMax: { wood: 800, stone: 300, food: 800, gold: 20000, iron: 300 },
    }, { farms: 3, mills: 4, extraBuildings: [building(550, BuildingType.Silo, { x: 700, y: 440 })] });
    expect(decideVirtualPlayerAction(world)?.command).not.toMatchObject({ op: 'startBuilding', type: BuildingType.Silo });
  });

  it('builds a Silo when the store it widens — food — is nearly full', () => {
    // A Silo expands the food shelf at 90%+ utilization; it does not treat
    // a moderate harvest reserve or a negative food flow as storage pressure.
    const world = ownerColony(12, {
      resources: { food: 760, wood: 300, stone: 200, gold: 100, iron: 150 },
      storageMax: { wood: 800, stone: 300, food: 800, gold: 20000, iron: 300 },
    }, {
      mills: 4, farms: 2,
      extraBuildings: [
        building(12, BuildingType.Well, { x: 360, y: 260 }),
        building(13, BuildingType.Tavern, { x: 400, y: 250 }),
        building(14, BuildingType.Church, { x: 440, y: 250 }),
      ],
    });

    const decision = decideVirtualPlayerAction(world);

    expect(decision).not.toBeNull();
    expect(decision!.command).toMatchObject({ op: 'startBuilding', type: BuildingType.Silo });
  });

  it('adds a second Silo when the existing storage is nearly at its limit', () => {
    const world = ownerColony(12, {
      resources: { food: 2680, wood: 300, stone: 200, gold: 100, iron: 150 },
      storageMax: { wood: 800, stone: 500, food: 2800, gold: 20000, iron: 300 },
    }, {
      mills: 4, farms: 2,
      extraBuildings: [
        building(12, BuildingType.Well, { x: 360, y: 260 }),
        building(13, BuildingType.Tavern, { x: 400, y: 250 }),
        building(14, BuildingType.Church, { x: 440, y: 250 }),
        building(15, BuildingType.Silo, { x: 500, y: 260 }),
      ],
    });
    const action = decideVirtualPlayerAction(world);
    expect(action?.command).toMatchObject({ op: 'startBuilding', type: BuildingType.Silo });
  });

  it('does not build a Silo solely because food production is losing ground', () => {
    const world = ownerColony(12, {
      tick: 4 * TICKS_PER_DAY,
      resources: { food: 400, wood: 300, stone: 200, gold: 100, iron: 150 },
      storageMax: { wood: 800, stone: 300, food: 800, gold: 20000, iron: 300 },
      foodSpoilageRate: 0.008,
      foodHistory: [1, 2, 3].map((day) => ({
        day, produced: { farms: 4 }, consumed: { meals: 50, spoilage: 2 },
      })),
    }, {
      mills: 4, farms: 2,
      extraBuildings: [
        building(12, BuildingType.Well, { x: 360, y: 260 }),
        building(13, BuildingType.Tavern, { x: 400, y: 250 }),
        building(14, BuildingType.Church, { x: 440, y: 250 }),
      ],
    });
    expect(decideVirtualPlayerAction(world)?.command).not.toMatchObject({
      op: 'startBuilding', type: BuildingType.Silo,
    });
  });

  it('never orders parallel Silo builds even when the food storage is full', () => {
    const world = ownerColony(12, {
      resources: { food: 790, wood: 300, stone: 200, gold: 100, iron: 150 },
      storageMax: { wood: 800, stone: 300, food: 800, gold: 20000, iron: 300 },
    }, {
      mills: 4, farms: 2,
      extraBuildings: [
        building(12, BuildingType.Well, { x: 360, y: 260 }),
        building(13, BuildingType.Tavern, { x: 400, y: 250 }),
        building(14, BuildingType.Church, { x: 440, y: 250 }),
        building(15, BuildingType.Silo, { x: 500, y: 260, completed: false, constructionProgress: 30 }),
      ],
    });
    expect(decideVirtualPlayerAction(world)?.command).not.toMatchObject({
      op: 'startBuilding', type: BuildingType.Silo,
    });
  });

  it('builds a Barn when the wood shelf is nearly full, even on a lean larder', () => {
    // 12 settlers eat 36 a day: 100 food is under the strict community reserve but over the
    // general food buffer, so the storage step is what this case pins.
    const world = ownerColony(12, {
      resources: { food: 100, wood: 700, stone: 200, gold: 100, iron: 150 },
      storageMax: { wood: 900, stone: 300, food: 800, gold: 20000, iron: 300 },
    }, {
      mills: 4, farms: 3,
      extraBuildings: [
        building(12, BuildingType.Well, { x: 360, y: 260 }),
        building(13, BuildingType.Tavern, { x: 400, y: 250 }),
        building(14, BuildingType.Church, { x: 440, y: 250 }),
      ],
    });

    const decision = decideVirtualPlayerAction(world);

    expect(decision).not.toBeNull();
    expect(decision!.command).toMatchObject({ op: 'startBuilding', type: BuildingType.Barn });
  });
});

/**
 * Catalogue buildings owned in the settled-village fixture; `BOT_BUILDABLE` adds Market.
 * The Virtual Player may choose functional buildings, never the decor entries.
 */
const SETTLED_BUILDINGS: readonly BuildingType[] = [
  BuildingType.House, BuildingType.Farm, BuildingType.Greenhouse, BuildingType.Barn,
  BuildingType.Silo, BuildingType.WoodStorehouse, BuildingType.LumberMill, BuildingType.Quarry,
  BuildingType.Mine, BuildingType.Mill, BuildingType.Blacksmith, BuildingType.Workshop,
  BuildingType.Store, BuildingType.School, BuildingType.Hospital, BuildingType.TownHall,
  BuildingType.LeaderHouse, BuildingType.Church, BuildingType.Prison, BuildingType.Well,
  BuildingType.Mansion, BuildingType.TamingPost, BuildingType.Watchtower, BuildingType.Barracks,
  BuildingType.HuntingSpot, BuildingType.FishingSpot, BuildingType.WildlifePreserve,
  BuildingType.Tavern, BuildingType.Hotel, BuildingType.Bridge, BuildingType.Garden,
  BuildingType.Statue, BuildingType.Lamp, BuildingType.Wall, BuildingType.WallGate,
  BuildingType.Fence,
];

/** The types the ladder must be able to raise on its own. `Road` is built by its own step. */
const BOT_BUILDABLE = [
  ...SETTLED_BUILDINGS, BuildingType.Market,
];

/**
 * A village whose every other rung is satisfied, which owns every building except `missing` and has
 * the research for all of them — so the one action the ladder proposes is the missing building.
 */
function villageMissing(missing: BuildingType, overrides: Partial<WorldState> = {}): WorldState {
  const owned = BOT_BUILDABLE.filter((type) => type !== missing);
  const requirements = new Set<string>();
  for (const type of [...owned, missing]) {
    const requirement = BUILDING_CONFIGS[type].unlockRequirement;
    if (requirement) requirements.add(requirement);
  }
  const world = ownerColony(10, {
    // Wood under the road step's own 200 line, so a fixture about a building is not paved instead.
    resources: { wood: 150, stone: 500, gold: 300, food: 400, iron: 30 },
    unlockedTechs: [...requirements],
    researchNodes: [...requirements].map((id) => researchNode({ id, researched: true })),
    ...overrides,
  }, { mills: 2, farms: 2 });
  world.buildings.push(...owned.map((type, index) => building(700 + index, type, {
    x: 760 + (index % 8) * 70, y: 760 + Math.floor(index / 8) * 70,
    // Sites, not finished buildings: the owned types exist so every earlier rung is satisfied, while
    // an unfinished one cannot be tuned, repaired, upgraded or crewed instead of the type under test.
    completed: false, constructionProgress: 10,
  })));
  return world;
}

describe('functional buildings are buildable but decoration is player-only', () => {
  for (const type of [
    BuildingType.Market, BuildingType.Hospital, BuildingType.Prison, BuildingType.Mansion,
  ]) {
    it(`raises a ${type} once the village is settled`, () => {
      const world = villageMissing(type);

      const decision = decideVirtualPlayerAction(world);

      expect(decision?.command ?? null).toMatchObject({ op: 'startBuilding', type });
    });
  }

  for (const type of [
    BuildingType.Watchtower, BuildingType.Barracks, BuildingType.Wall, BuildingType.WallGate,
  ]) {
    it(`fortifies with a ${type} once gifting has failed`, () => {
      const world = villageMissing(type, { rivalSettlements: [rival({ giftsGiven: 1 })] });

      const decision = decideVirtualPlayerAction(world);

      expect(decision?.command ?? null).toMatchObject({ type });
    });
  }

  for (const type of [
    BuildingType.Garden, BuildingType.Statue, BuildingType.Lamp, BuildingType.Fence,
  ]) {
    it(`does not auto-place decorative ${type} even when it is the only missing building`, () => {
      const world = villageMissing(type, { rivalSettlements: [rival({ giftsGiven: 1 })] });
      const decision = decideVirtualPlayerAction(world);
      expect(decision?.command ?? null).not.toMatchObject({ type });
      if (decision?.command.op === 'startBuilding' || decision?.command.op === 'placeStripChain') {
        expect(BUILDING_CONFIGS[decision.command.type].decor).not.toBe(true);
      }
    });
  }

  it('still offers the gift before the wall', () => {
    const ungifted = villageMissing(BuildingType.Wall, { rivalSettlements: [rival()] });

    const decision = decideVirtualPlayerAction(ungifted);

    expect(decision?.command ?? null).not.toMatchObject({ type: BuildingType.Wall });
  });
});

describe('the hunting spot is sited by the hunting owner', () => {
  it('never takes a spot that could only reach a wolf — a spot that can only hunt wolves loses hunters', () => {
    // The food step reaches a Hunting Spot only when Farm, Greenhouse and Fishing Spot all
    // have no site; this fixture blocks the Farm with the placement owner's all-water map.
    const world = ownerColony(10, {
      resources: { food: 20, wood: 300, stone: 200, gold: 100, iron: 30 },
      worldMap: unbuildableWorldMap(),
    }, { mills: 4, farms: 1 });
    world.entities.push(human(900, { type: EntityType.Wolf, x: 600, y: 450 }));

    const decision = decideVirtualPlayerAction(world);

    expect(decision?.command ?? null).not.toMatchObject({ type: BuildingType.HuntingSpot });
  });

  it('prefers a Farm over hunting while the larder is short and land is free', () => {
    // The existing Farm has two workers and four Lumber Mills have twelve, leaving
    // one of these fifteen adults genuinely unemployed to staff a new Farm.
    const world = ownerColony(15, {
      resources: { food: 20, wood: 300, stone: 200, gold: 100, iron: 30 },
    }, { mills: 4, farms: 1 });
    world.entities.push(human(900, { type: EntityType.Deer, x: 600, y: 450 }));

    const decision = decideVirtualPlayerAction(world);

    expect(decision?.command ?? null).toMatchObject({ op: 'startBuilding', type: BuildingType.Farm });
  });
});
