/**
 * In-app virtual player ("auto-play"), the pure decision engine: it proposes real `WorkerCommand`
 * objects and must not repeat a proposal once applied.
 */
import { describe, expect, it } from 'vitest';
import {
  BuildingType,
  BUILDING_CONFIGS,
  EntityType,
  JobType,
  MapPreset,
  MapSize,
  ResearchType,
  Season,
  WeatherType,
} from '../src/game/gameTypes';
import type {
  Building,
  Entity,
  ResearchNode,
  RivalSettlement,
  TradeRoute,
  WorldMap,
  WorldState,
} from '../src/game/gameTypes';
import { decideVirtualPlayerAction, virtualPlayerWaitingReason } from '../src/game/virtualPlayer';
import { gameTick, initGame } from '../src/game/gameEngine';
import { shouldVirtualPlayerAct, virtualPlayerStatusText } from '../src/hooks/useVirtualPlayer';
import { applyWorkerCommand, WORKER_CMD_PROTO } from '../src/game/simWorker/commands';
import { canLaunchRaidOnRival, getRaidChoiceEligibility } from '../src/game/frontierCombat';
import { getOpenBeds, getOpenPlayerBeds } from '../src/game/populationGrowth';
import { canPlaceBuilding } from '../src/game/placementUtils';
import { computeStorageMax } from '../src/game/economy';
import { getAvailableStorageHeadroom } from '../src/game/resourceUtils';
import { getBuildingCenter } from '../src/game/buildingGeometry';
import { canAssignWorkerToBuilding } from '../src/game/buildingStaffingActions';
import { assignMissingResidences } from '../src/game/housingPipeline';
import { getChildCustodian } from '../src/game/housingModel';
import { assignMissingWorkers } from '../src/game/workforce';
import { getRepairBuildingEligibility, buildingTypeHasLevelBenefit } from '../src/game/buildingMaintenanceActions';
import { getForgeBlockReason, isForgeOrderComplete } from '../src/game/forge';
import { getRecruitSettlerEligibility } from '../src/game/settlerInteractionActions';
import { TOWN_HALL_FESTIVAL_COST } from '../src/game/townHall';
import { TICKS_PER_DAY, TICKS_PER_HOUR } from '../src/game/dayCycleClock';

const MAP_WIDTH = 1200;
const MAP_HEIGHT = 900;
/** Where every stub settler stands — the camp anchor while the village is empty. */
const CAMP_X = 600;
const CAMP_Y = 450;

function human(id: number, overrides: Partial<Entity> = {}): Entity {
  return {
    id,
    type: EntityType.Human,
    x: CAMP_X,
    y: CAMP_Y,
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
    name: `Settler${id}`,
    ...overrides,
  } as Entity;
}

function building(id: number, type: BuildingType, overrides: Partial<Building> = {}): Building {
  const config = BUILDING_CONFIGS[type];
  return {
    id,
    type,
    x: 200,
    y: 200,
    width: config.width,
    height: config.height,
    occupants: [],
    level: 1,
    constructionProgress: 100,
    completed: true,
    health: 100,
    maxHealth: 100,
    spriteScale: 1,
    buildAnimTimer: 0,
    ...overrides,
  } as Building;
}

function researchNode(overrides: Partial<ResearchNode> = {}): ResearchNode {
  return {
    id: 'agriculture_1',
    type: ResearchType.Agriculture,
    name: 'Crop Rotation',
    description: '',
    cost: { wood: 10, stone: 0, food: 0, gold: 0, iron: 0 },
    unlocked: true,
    researched: false,
    prerequisites: [],
    effects: [],
    icon: '',
    tier: 1,
    ...overrides,
  };
}

/**
 * All-grassland map so placement depends only on the rules under test: Teraforge has no per-tile
 * grid, so the L2 continuous fields are stated as uniform elevation and moisture.
 */
function buildableWorldMap(): WorldMap {
  const cols = Math.ceil(MAP_WIDTH / 64);
  const rows = Math.ceil(MAP_HEIGHT / 64);
  return {
    width: Math.ceil(MAP_WIDTH / 10),
    height: Math.ceil(MAP_HEIGHT / 10),
    seed: 1,
    rivers: [],
    preset: MapPreset.Continental,
    size: MapSize.Medium,
    cols,
    rows,
    elevation: new Float32Array(cols * rows).fill(0.3),
    moisture: new Float32Array(cols * rows).fill(0.5),
    temperature: new Float32Array(cols * rows).fill(0.5),
    terrain: new Uint8Array(cols * rows),
    riverDist: new Float32Array(cols * rows),
  };
}

/** Id of the Leader's House a settled fixture starts with. */
const LEADER_HOUSE_ID = 90;
/** Id of the farm a settled fixture starts with, worked by its own settlers. */
const FARM_ID = 92;
/**
 * How far a fixture's farm stands from the camp anchor when it has no House to sit beside: closer
 * than `VirtualPlayer.ROAD_MIN_LINK_DISTANCE` (260), and off the anchor's build ring.
 */
const FARM_STANDOFF_FROM_CAMP = 200;

/**
 * Minimal stand-in for the authoritative world: the engine reads only these fields. Fixtures start
 * with a Leader's House and a staffed farm, since later steps assume the colony already has both.
 */
function makeWorld(
  entities: Entity[],
  buildings: Building[],
  overrides: Partial<WorldState> = {},
  options: { leaderHouse?: boolean; foodProducer?: boolean } = {},
): WorldState {
  const leaderHouse = options.leaderHouse === false
    ? []
    : [building(LEADER_HOUSE_ID, BuildingType.LeaderHouse, { x: 100, y: 100 })];
  // Staffed, so step 2 does not treat it as an open workplace: the first jobless settlers work it.
  const farmPosts = BUILDING_CONFIGS[BuildingType.Farm].maxOccupants;
  // Crewed from the *end* of the settler list: a fixture's first settler is the one
  // its assertions name, so it stays free for the step under test.
  const crew = options.foodProducer === false
    ? []
    : entities.filter((entity) => entity.workerBuildingId == null).slice(-farmPosts);
  const crewIds = new Set(crew.map((entity) => entity.id));
  const worldEntities = entities.map((entity) =>
    crewIds.has(entity.id) ? { ...entity, workerBuildingId: FARM_ID } : entity,
  );
  // It stands *in* the village — beside the houses or the camp — or step 21 would lay a road to it;
  // the standoff also keeps it off the build ring the placement tests read.
  const farmConfig = BUILDING_CONFIGS[BuildingType.Farm];
  const house = buildings.find((b) => b.completed && b.type === BuildingType.House);
  const farmX = house ? house.x : CAMP_X - farmConfig.width / 2;
  const farmY = house ? house.y : CAMP_Y - FARM_STANDOFF_FROM_CAMP - farmConfig.height / 2;
  const foodProducer = options.foodProducer === false
    ? []
    : [building(FARM_ID, BuildingType.Farm, { x: farmX, y: farmY, occupants: [...crewIds] })];
  return {
    entities: worldEntities,
    buildings: [...leaderHouse, ...foodProducer, ...buildings],
    tick: 0,
    paused: false,
    speed: 1,
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    // A supplied colony above every shortage line, so only tests that care about a shortage set their
    // own stores; also below 85% of the stone cap, which would otherwise demand a Store first.
    resources: { wood: 500, stone: 200, food: 500, gold: 500, iron: 150 },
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
    humanPopulation: entities.length,
    maxHumanPopulation: 20,
    workingSettlers: 0,
    idleSettlers: 0,
    villageName: 'Botville',
    villageReputation: 0,
    challenges: [],
    autoSave: false,
    wildlifeCounts: {
      grass: 0, rabbits: 0, deer: 0, wolves: 0, foxes: 0, werewolves: 0, wildkin: 0, trees: 0,
    },
    worldMap: buildableWorldMap(),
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
    researchNodes: [],
    unlockedTechs: [],
    activeResearch: null,
    researchProgress: 0,
    festival: null,
    ...overrides,
  } as unknown as WorldState;
}

/** A settled village: one completed House that sleeps every resident. */
function housedVillage(settlerCount: number): WorldState {
  const ids = Array.from({ length: settlerCount }, (_, index) => index + 1);
  return makeWorld(
    ids.map((id) => human(id, { residenceBuildingId: 1 })),
    [building(1, BuildingType.House, { occupants: ids })],
  );
}

function raidEvent() {
  return {
    id: 'raid_42',
    rivalId: 'rival_ravenhold',
    rivalName: 'Ravenhold',
    title: 'Ravenhold is marching',
    description: 'A war-band is on the road.',
    emoji: '⚔️',
    choices: [
      { id: 'defend', label: 'Defend the palisade', hint: 'Fight them at the walls.' },
      { id: 'payoff', label: 'Pay them off', hint: 'Gold for peace.' },
    ],
    createdAtTick: 0,
    expiresAtTick: 100,
    marchDistanceTiles: 6,
    attackerStrength: 20,
    defenderStrength: 10,
    lootFood: 10,
    lootGold: 5,
    lootWood: 0,
    lootStone: 0,
  };
}

/** The in-game hour the bot may recruit a settler (see `VirtualPlayer`). */
const RECRUIT_MORNING_TICK = 9 * TICKS_PER_HOUR;

/** A rival camp next to the village — the fixture for gift / treaty / raid policy. */
function rival(overrides: Partial<RivalSettlement> = {}): RivalSettlement {
  return {
    id: 'rival_ravenhold',
    name: 'Ravenhold',
    campX: CAMP_X,
    campY: CAMP_Y,
    population: 6,
    relationship: 'tense',
    foundedYear: 0,
    daysUntilAction: 10,
    raidCooldownDays: 0,
    peaceTreatyDays: 0,
    ...overrides,
  };
}

function tradeRoute(overrides: Partial<TradeRoute> = {}): TradeRoute {
  return {
    id: 'route_saltport',
    targetName: 'Saltport',
    resourcesGiven: { wood: 10, stone: 0, food: 0, gold: 0, iron: 0 },
    resourcesReceived: { wood: 0, stone: 0, food: 0, gold: 20, iron: 0 },
    reputationRequired: 0,
    active: false,
    ...overrides,
  };
}

/** All-water map: no building can legally be placed anywhere inside the search. */
function unbuildableWorldMap(): WorldMap {
  const map = buildableWorldMap();
  // Sea level defaults to 0.24, so elevation 0 everywhere classifies to DeepWater.
  return { ...map, elevation: new Float32Array(map.cols! * map.rows!) };
}

/**
 * A settled village whose earlier priorities are all satisfied — everyone housed
 * and at work, stores healthy — so a test about a later step actually reaches it.
 */
function settledVillage(settlerCount: number, overrides: Partial<WorldState> = {}): WorldState {
  const ids = Array.from({ length: settlerCount }, (_, index) => index + 1);
  return makeWorld(
    ids.map((id) => human(id, { residenceBuildingId: 1, workerBuildingId: 2 })),
    [
      building(1, BuildingType.House, { occupants: ids }),
      building(2, BuildingType.LumberMill, { occupants: ids }),
    ],
    overrides,
  );
}

/**
 * A village with every tunable building standing and all earlier priorities
 * satisfied: the Mine, Hunting Spot and Workshop are the only open choices left.
 */
function tunableVillage(overrides: Partial<WorldState> = {}): WorldState {
  return makeWorld(
    [human(1, { residenceBuildingId: 1, workerBuildingId: 2 })],
    [
      building(1, BuildingType.House, { occupants: [1] }),
      building(2, BuildingType.LumberMill, { occupants: [1] }),
      building(3, BuildingType.Quarry, { occupants: [1] }),
      building(4, BuildingType.Store, { occupants: [1] }),
      building(5, BuildingType.Mine),
      building(6, BuildingType.HuntingSpot),
      building(7, BuildingType.Workshop),
    ],
    overrides,
  );
}

/**
 * A colony with nothing left to do may only be offered the postponable upgrade step, or `null`;
 * any step that should have fired earlier is a failure.
 */
function expectNothingLeftButUpgrades(decision: ReturnType<typeof decideVirtualPlayerAction>): void {
  if (decision === null) return;
  expect(
    decision.command.op,
    `expected the ladder to be exhausted, but it proposed ${JSON.stringify(decision.command)}`,
  ).toBe('upgradeBuilding');
}

describe('virtual player decision engine', () => {
  it('never auto-builds or upgrades decorative objects, whether housed or homeless', () => {
    const completedHouse = building(1, BuildingType.House, { occupants: [1, 2, 3] });
    const fixtures = [
      makeWorld([human(1), human(2), human(3)], []),
      makeWorld([human(1), human(2), human(3)], [
        building(2, BuildingType.House, { completed: false, constructionProgress: 20 }),
      ]),
      settledVillage(3),
      makeWorld(
        [human(1, { residenceBuildingId: 1 }), human(2, { residenceBuildingId: 1 }),
          human(3, { residenceBuildingId: 1 })],
        [completedHouse, building(45, BuildingType.Garden), building(46, BuildingType.Statue),
          building(47, BuildingType.Lamp), building(48, BuildingType.Fence)],
      ),
    ];
    for (const state of fixtures) {
      const action = decideVirtualPlayerAction(state)?.command;
      if (!action) continue;
      if (action.op === 'startBuilding' || action.op === 'placeStripChain') {
        expect(BUILDING_CONFIGS[action.type].decor, JSON.stringify(action)).not.toBe(true);
      }
      if (action.op === 'upgradeBuilding') {
        const site = state.buildings.find((entry) => entry.id === action.buildingId);
        expect(site && BUILDING_CONFIGS[site.type].decor, JSON.stringify(action)).not.toBe(true);
      }
    }
  });

  it('proposes a House when a settler is homeless and placement is legal', () => {
    const world = makeWorld([human(1), human(2), human(3)], []);

    const decision = decideVirtualPlayerAction(world);

    expect(decision).not.toBeNull();
    const command = decision!.command;
    expect(command.op).toBe('startBuilding');
    if (command.op !== 'startBuilding') throw new Error('expected a startBuilding proposal');

    expect(command.proto).toBe(WORKER_CMD_PROTO);
    expect(command.type).toBe(BuildingType.House);
    expect(decision!.reason).toBe('build a House — 3 settlers homeless');

    // The spot is one a human click could also take: the real placement owner agrees.
    expect(canPlaceBuilding(world, command.type, command.x, command.y, command.rotation)).toBe(true);
    // Snapped from the camp anchor at (600, 450) onto the 20-unit build grid.
    expect({ x: command.x, y: command.y }).toEqual({ x: 600, y: 460 });
    expect(decision!.reason).toContain('House');
  });

  it.each([1, 2])('distinguishes one free bed from %i homeless settlers', (homeless) => {
    const housed = Array.from({ length: 5 }, (_, i) => human(i + 1, { residenceBuildingId: 1 }));
    const waiting = Array.from({ length: homeless }, (_, i) => human(i + 10));
    const state = makeWorld([...housed, ...waiting], [
      building(1, BuildingType.House, { occupants: housed.map(person => person.id) }),
    ]);
    expect(getOpenPlayerBeds(state)).toBe(1);
    const decision = decideVirtualPlayerAction(state)?.command;
    if (homeless === 1) {
      expect(decision).not.toMatchObject({ op: 'startBuilding', type: BuildingType.House });
      expect(virtualPlayerWaitingReason(state) ?? '').not.toContain('settler homeless');
    } else {
      expect(decision).toMatchObject({ op: 'startBuilding', type: BuildingType.House });
      expect(virtualPlayerWaitingReason(state)).toContain('2 settlers homeless');
    }
  });

  it('builds for a homeless child when the last free bed cannot house its family', () => {
    const residents = [
      human(1, { gender: 'female', partnerId: 2, residenceBuildingId: 1, childrenIds: [3, 4] }),
      human(2, { gender: 'male', partnerId: 1, residenceBuildingId: 1, childrenIds: [3, 4] }),
      human(3, { age: 4, isJuvenile: true, motherId: 1, fatherId: 2, residenceBuildingId: 1 }),
      human(4, { age: 1, isJuvenile: true, motherId: 1, fatherId: 2 }),
      human(5, { gender: 'female', partnerId: 6, residenceBuildingId: 1, childrenIds: [7] }),
      human(6, { gender: 'male', partnerId: 5, residenceBuildingId: 1, childrenIds: [7] }),
      human(7, { age: 3, isJuvenile: true, motherId: 5, fatherId: 6, residenceBuildingId: 1 }),
      human(8, { gender: 'female', partnerId: 9, residenceBuildingId: 2, childrenIds: [10, 11, 12] }),
      human(9, { gender: 'male', partnerId: 8, residenceBuildingId: 2, childrenIds: [10, 11, 12] }),
      ...[10, 11, 12].map(id => human(id, { age: 5, isJuvenile: true, motherId: 8, fatherId: 9, residenceBuildingId: 2 })),
    ];
    const state = makeWorld(residents, [
      building(1, BuildingType.House, { x: 220, occupants: [1, 2, 3, 5, 6, 7] }),
      building(2, BuildingType.House, { x: 360, occupants: [8, 9, 10, 11, 12] }),
    ]);
    expect(getOpenPlayerBeds(state)).toBe(1);
    const command = decideVirtualPlayerAction(state)?.command;
    expect(command).toMatchObject({ op: 'startBuilding', type: BuildingType.House });
    if (command?.op !== 'startBuilding') throw new Error('expected House proposal');
    expect(canPlaceBuilding(state, command.type, command.x, command.y, command.rotation)).toBe(true);
    const applied = applyWorkerCommand(state, command);
    const newHome = applied.buildings.find(home => home.id === state.nextBuildingId)!;
    newHome.completed = true;
    newHome.constructionProgress = 100;
    expect(decideVirtualPlayerAction(applied)?.command).not.toMatchObject({ op: 'startBuilding', type: BuildingType.House });
    assignMissingResidences(applied.entities, applied.buildings);
    const child = applied.entities.find(person => person.id === 4)!;
    const custodian = getChildCustodian(child, applied.entities);
    expect(child.residenceBuildingId).toBeDefined();
    expect(child.residenceBuildingId).toBe(custodian?.residenceBuildingId);
  });

  it('honours an optional matching district when locating a necessary House, with normal fallback', () => {
    const world = makeWorld([human(1), human(2), human(3)], []);
    world.districtPlan = { nextId: 2, districts: [{ id: 1, name: 'Eastern homes', kind: 'residential',
      preferExpansion: true, left: 800, top: 300, right: 1000, bottom: 600 }] };
    const decision = decideVirtualPlayerAction(world);
    expect(decision?.command).toMatchObject({ op: 'startBuilding', type: BuildingType.House });
    if (decision?.command.op !== 'startBuilding') throw new Error('expected House proposal');
    expect(decision.command.x).toBeGreaterThanOrEqual(800);
    expect(decision.command.x).toBeLessThan(1000);
    expect(canPlaceBuilding(world, BuildingType.House, decision.command.x, decision.command.y)).toBe(true);

    // Nonmatching districts cannot misdirect housing. Invalid preferred terrain or no candidates also
    // must not suppress a confirmed ordinary spot.
    world.districtPlan = { nextId: 2, districts: [{ id: 1, name: 'Quarry', kind: 'industrial',
      preferExpansion: true, left: 800, top: 300, right: 1000, bottom: 600 }] };
    expect(decideVirtualPlayerAction(world)?.command).toMatchObject({ op: 'startBuilding', type: BuildingType.House, x: 600, y: 460 });
    world.districtPlan = { nextId: 2, districts: [{ id: 1, name: 'Narrow strip', kind: 'residential',
      preferExpansion: true, left: 803, top: 303, right: 804, bottom: 304 }] };
    expect(decideVirtualPlayerAction(world)?.command).toMatchObject({ op: 'startBuilding', type: BuildingType.House, x: 600, y: 460 });
  });

  it('places a needed house beside an existing player-built road rather than randomly around camp', () => {
    const road = building(60, BuildingType.Road, {
      x: 840, y: 500, width: 20, height: 100, completed: true,
    });
    const world = makeWorld([human(1), human(2), human(3)], [road]);
    const decision = decideVirtualPlayerAction(world);
    expect(decision?.command).toMatchObject({ op: 'startBuilding', type: BuildingType.House });
    if (decision?.command.op !== 'startBuilding') throw new Error('expected House placement');

    const house = decision.command;
    expect(canPlaceBuilding(world, BuildingType.House, house.x, house.y, house.rotation)).toBe(true);
    // The placement deliberately follows the north/south road segment's frontage near y=500,
    // not the old unrelated camp ring at (600, 460).
    const centre = getBuildingCenter(road);
    expect(Math.abs(house.y - centre.y)).toBeLessThanOrEqual(20);
    expect(house.x).toBeGreaterThan(730);
    expect(Math.abs(house.x - centre.x)).toBeLessThanOrEqual(90);
  });

  it("builds the free Leader's House first, before any other colony work", () => {
    // World generation places no Leader's House and the build costs nothing, so a
    // broke colony still gets its official residence before anything else.
    const world = makeWorld([human(1)], [], {
      resources: { wood: 0, stone: 0, food: 0, gold: 0, iron: 0 },
    }, { leaderHouse: false });

    const decision = decideVirtualPlayerAction(world);

    expect(decision).not.toBeNull();
    if (decision!.command.op !== 'startBuilding') throw new Error('expected a startBuilding proposal');
    expect(decision!.command.type).toBe(BuildingType.LeaderHouse);
    expect(decision!.reason).toContain("Leader's House");
    // The real placement owner accepts the spot the bot picked.
    expect(
      canPlaceBuilding(
        world,
        decision!.command.type,
        decision!.command.x,
        decision!.command.y,
        decision!.command.rotation,
      ),
    ).toBe(true);
  });

  it("never proposes a second Leader's House — it is unique", () => {
    // Already standing (every settled fixture) …
    const built = makeWorld([human(1, { residenceBuildingId: 1 })], []);
    // … or already on its way: a second proposal would be refused by `unique`.
    const underway = makeWorld([human(1, { residenceBuildingId: 1 })], [], {}, { leaderHouse: false });
    underway.buildings.push(
      building(91, BuildingType.LeaderHouse, { completed: false, constructionProgress: 10 }),
    );

    expect(decideVirtualPlayerAction(built)?.command).not.toMatchObject({ type: BuildingType.LeaderHouse });
    expect(decideVirtualPlayerAction(underway)?.command).not.toMatchObject({ type: BuildingType.LeaderHouse });
  });

  it("keeps housing the homeless while only the Leader's House has free beds", () => {
    // The Leader's House beds belong to the leader's household — `syncLeaderHouseResidency`
    // evicts anyone else — so spare beds there are not assignable housing.
    const world = makeWorld([human(1), human(2), human(3)], []);

    const decision = decideVirtualPlayerAction(world);

    expect(decision).not.toBeNull();
    expect(decision!.command).toMatchObject({ op: 'startBuilding', type: BuildingType.House });
    expect(getOpenBeds(world)).toBeGreaterThan(0); // the all-beds count says there is room …
    expect(getOpenPlayerBeds(world)).toBe(0); // … but none of it is assignable housing
  });

  it('answer an open story card with an answer the story owner accepts', () => {
    // The card leads with a 20-food offer this colony cannot afford, so the bot must pick an
    // answer the resolver actually accepts.
    const world = makeWorld([human(1, { residenceBuildingId: 1 })], [], {
      pendingStoryEvents: [{
        id: 'story_theatre',
        emoji: '🎭',
        title: 'Build the Production',
        description: '',
        choices: [
          { id: 'support_hospitality', label: 'Provide food and lodging (20 food)', detail: '' },
          { id: 'support_venue', label: 'Provide a venue and materials (15 wood)', detail: '' },
          { id: 'support_improvise', label: 'Let them perform with whatever they have', detail: '' },
          { id: 'cancel_show', label: 'Cancel the show', detail: '' },
        ],
        createdAtTick: 0,
        expiresAtTick: 100,
        storyKey: 'traveling_theatre' as const,
      }],
      resources: { wood: 500, stone: 500, food: 0, gold: 500, iron: 0 },
    });

    expect(decideVirtualPlayerAction(world)!.command).toMatchObject({
      op: 'respondToStoryEvent',
      eventId: 'story_theatre',
      choiceId: 'support_venue',
    });
  });

  it('falls back to the free story answer when every paid answer is out of reach', () => {
    const world = makeWorld([human(1, { residenceBuildingId: 1 })], [], {
      pendingStoryEvents: [{
        id: 'story_theatre',
        emoji: '🎭',
        title: 'Build the Production',
        description: '',
        choices: [
          { id: 'support_hospitality', label: 'Provide food and lodging (20 food)', detail: '' },
          { id: 'support_venue', label: 'Provide a venue and materials (15 wood)', detail: '' },
          { id: 'support_improvise', label: 'Let them perform with whatever they have', detail: '' },
          { id: 'cancel_show', label: 'Cancel the show', detail: '' },
        ],
        createdAtTick: 0,
        expiresAtTick: 100,
        storyKey: 'traveling_theatre' as const,
      }],
      resources: { wood: 0, stone: 0, food: 0, gold: 0, iron: 0 },
    });

    // `support_improvise` costs nothing, so the card is always answerable — the
    // bot never has to leave a story card open.
    expect(decideVirtualPlayerAction(world)!.command).toMatchObject({
      op: 'respondToStoryEvent',
      eventId: 'story_theatre',
      choiceId: 'support_improvise',
    });
  });

  it('returns null when there is nothing to fix', () => {
    const world = housedVillage(2);

    expectNothingLeftButUpgrades(decideVirtualPlayerAction(world));
  });

  it('answers an open raid card with the card own id and an answer the raid owner accepts', () => {
    const world = makeWorld([human(1, { residenceBuildingId: 1 })], [], {
      pendingRaidEvents: [raidEvent()],
    });

    const decision = decideVirtualPlayerAction(world);

    expect(decision).not.toBeNull();
    expect(decision!.command.op).toBe('respondToRaidEvent');
    // `defend` is preferred but the colony has no spears, so the raid owner would refuse it;
    // the affordable tribute lands instead.
    expect(decision!.command).toMatchObject({
      op: 'respondToRaidEvent',
      eventId: 'raid_42',
      choiceId: 'payoff',
    });

    // …and the proposal really resolves the card through the real command owner.
    const resolved = applyWorkerCommand(world, decision!.command);
    expect(resolved.pendingRaidEvents).toHaveLength(0);
  });

  it('gates a raid answer on the raid owner own guards', () => {
    const broke = makeWorld([human(1, { residenceBuildingId: 1 })], [], {
      pendingRaidEvents: [raidEvent()],
      resources: { wood: 0, stone: 0, food: 0, gold: 0, iron: 0 },
    });
    const brokeEvent = broke.pendingRaidEvents![0];

    // No spears, no barricade timber, no tribute: every declared answer is refused.
    expect(getRaidChoiceEligibility(broke, brokeEvent, 'defend').ok).toBe(false);
    expect(getRaidChoiceEligibility(broke, brokeEvent, 'barricade').ok).toBe(false);
    expect(getRaidChoiceEligibility(broke, brokeEvent, 'payoff').ok).toBe(false);

    const stocked = makeWorld([human(1, { residenceBuildingId: 1 })], [], {
      pendingRaidEvents: [raidEvent()],
    });
    const stockedEvent = stocked.pendingRaidEvents![0];

    // Stores answer two of the three; the militia still has no spears to defend with.
    expect(getRaidChoiceEligibility(stocked, stockedEvent, 'barricade').ok).toBe(true);
    expect(getRaidChoiceEligibility(stocked, stockedEvent, 'payoff').ok).toBe(true);
    expect(getRaidChoiceEligibility(stocked, stockedEvent, 'defend').ok).toBe(false);
  });

  it('lets the colony ladder run instead of spending every hour on a refused raid answer', () => {
    const world = makeWorld([human(1), human(2), human(3)], [], {
      pendingRaidEvents: [raidEvent()],
      // Enough for a House (40 wood · 10 stone · 5 gold), nothing for the tribute.
      resources: { wood: 100, stone: 100, food: 0, gold: 100, iron: 0 },
    });

    // The card offers no answer the owner would take, so the bot must not claim the
    // hour with a refused `defend` — it answers the colony's housing need instead.
    const decision = decideVirtualPlayerAction(world);

    expect(decision).not.toBeNull();
    expect(decision!.command).toMatchObject({ op: 'startBuilding', type: BuildingType.House });
    expect(decision!.reason).toContain('homeless');
  });

  it('proposes nothing at all when a raid cannot be answered and the colony is healthy', () => {
    const world = makeWorld([human(1, { residenceBuildingId: 1 })], [], {
      pendingRaidEvents: [raidEvent()],
      resources: { wood: 0, stone: 0, food: 0, gold: 0, iron: 0 },
    });

    // Every answer is refused and nothing else needs fixing: no command is issued,
    // and `useVirtualPlayer` reports the idle status for the hour.
    expectNothingLeftButUpgrades(decideVirtualPlayerAction(world));
  });

  it('answers other card types with their own id and falls back to the first choice', () => {
    const outgoing = makeWorld([human(1)], [], {
      pendingOutgoingRaidEvents: [{
        id: 'out_9',
        rivalId: 'r',
        rivalName: 'Ravenhold',
        title: 'Your war-band arrives',
        description: '',
        emoji: '',
        choices: [
          { id: 'accept_payoff', label: 'Take the payoff', hint: '' },
          { id: 'fight', label: 'Fight', hint: '' },
        ],
        createdAtTick: 0,
        expiresAtTick: 100,
        marchDistanceTiles: 5,
        isCounterRaid: false,
        rivalResponse: 'payoff_offer' as const,
        attackerStrength: 0,
        defenderStrength: 0,
        lootFood: 0,
        lootGold: 0,
        lootWood: 0,
        lootStone: 0,
      }],
    });
    expect(decideVirtualPlayerAction(outgoing)!.command).toMatchObject({
      op: 'respondToOutgoingRaidEvent',
      eventId: 'out_9',
      choiceId: 'accept_payoff',
    });

    const diplomacy = makeWorld([human(1)], [], {
      pendingDiplomacyEvents: [{
        id: 'dip_3',
        rivalId: 'r',
        rivalName: 'Ravenhold',
        kind: 'border_dispute' as const,
        title: 'Border dispute',
        description: '',
        emoji: '',
        choices: [
          { id: 'concede', label: 'Offer hunting rights', hint: '' },
          { id: 'stand_firm', label: 'Stand firm', hint: '' },
          { id: 'militia', label: 'Parade militia', hint: '' },
        ],
        createdAtTick: 0,
      }],
    });
    expect(decideVirtualPlayerAction(diplomacy)!.command).toMatchObject({
      op: 'respondToDiplomacyEvent',
      eventId: 'dip_3',
      choiceId: 'stand_firm',
    });

    // Choice ids that match no preference fall back to the card's first choice.
    const story = makeWorld([human(1)], [], {
      pendingStoryEvents: [{
        id: 'story_7',
        emoji: '🧒',
        title: 'Ten children at the gate',
        description: '',
        choices: [
          { id: 'shelter_them', label: 'Open the houses', detail: '' },
          { id: 'turn_away', label: 'Turn them away', detail: '' },
        ],
        createdAtTick: 0,
        expiresAtTick: 100,
        storyKey: 'children_shelter' as const,
      }],
    });
    expect(decideVirtualPlayerAction(story)!.command).toMatchObject({
      op: 'respondToStoryEvent',
      eventId: 'story_7',
      choiceId: 'shelter_them',
    });
  });

  it('does not repeatedly enable Auto-fill when a workplace already uses it', () => {
    const world = makeWorld(
      [human(1, { residenceBuildingId: 1 })],
      [building(1, BuildingType.House, { occupants: [1] }), building(2, BuildingType.Farm, { staffingMode: 'auto' })],
      {},
      { foodProducer: false },
    );

    // Auto-fill is a persistent workplace policy handled by the workforce owner.
    // The virtual player must allow subsequent decisions instead of sending the same command.
    for (let attempt = 0; attempt < 3; attempt++) {
      expect(decideVirtualPlayerAction(world)?.command.op).not.toBe('autoStaffWorkers');
    }
  });

  it('proposes no auto-staffing when only a transfer could fill a post', () => {
    // Every job building stands non-empty, one has an open post, and no idle settler exists, so
    // only a transfer could fill it; `autoStaffWorkers` places idle settlers and must not re-propose.
    const world = makeWorld(
      [
        human(1, { residenceBuildingId: 1, workerBuildingId: 2 }),
        human(2, { residenceBuildingId: 1, workerBuildingId: 2 }),
        human(3, { residenceBuildingId: 1, workerBuildingId: 3 }),
        human(4, { residenceBuildingId: 1, workerBuildingId: 4 }),
        // Employed, so nobody is idle: the point of this case is the transfer path, and employment
        // is what makes a transfer the only way to fill the post.
        human(5, { residenceBuildingId: 1, workerBuildingId: 4 }),
      ],
      [
        building(1, BuildingType.House, { occupants: [1, 2, 3, 4, 5], level: 2 }),
        // Two workers: an overstaffed donor for the manual transfer path.
        building(2, BuildingType.LumberMill, { occupants: [1, 2] }),
        // One of four: an open post, but not an empty building.
        building(3, BuildingType.Quarry, { occupants: [3] }),
        building(4, BuildingType.Farm, { occupants: [4, 5] }),
      ],
      {},
      { foodProducer: false },
    );

    // The owner agrees a worker *could* be moved there by hand…
    expect(canAssignWorkerToBuilding(world, 3)).toBe(false);
    // …but the generic command cannot, so the bot must not spend the hour asking.
    expectNothingLeftButUpgrades(decideVirtualPlayerAction(world));
  });

  it('rejects individual Church assignment while the workforce handles legacy manual saves', () => {
    const world = makeWorld(
      [
        human(1, { residenceBuildingId: 1 }),
        human(2, { residenceBuildingId: 1 }),
        human(3, { residenceBuildingId: 1 }),
      ],
      [building(1, BuildingType.House, { occupants: [1, 2, 3] }), building(2, BuildingType.Church, { staffingMode: 'manual' })],
    );
    const manuallyAssigned = applyWorkerCommand(world, { proto: WORKER_CMD_PROTO, op: 'assignWorker', buildingId: 2 });
    expect(manuallyAssigned).toBe(world);
    expect(world.buildings.find((b) => b.id === 2)?.occupants).toEqual([]);
    assignMissingWorkers(world.entities, world.buildings, world);
    expect(world.buildings.find((b) => b.id === 2)?.staffingMode).toBe('auto');
    expect(world.buildings.find((b) => b.id === 2)?.occupants.length).toBeGreaterThan(0);
  });

  it('proposes nothing the colony cannot afford', () => {
    const broke = makeWorld([human(1), human(2)], [], {
      resources: { wood: 0, stone: 0, food: 0, gold: 0, iron: 0 },
      researchNodes: [researchNode()],
    });

    expect(decideVirtualPlayerAction(broke)).toBeNull();
  });

  it('proposes a food producer when stores fall below the buffer', () => {
    const world = makeWorld(
      [1, 2, 3, 4].map((id) => human(id, { residenceBuildingId: 1 })),
      [building(1, BuildingType.House, { occupants: [1, 2, 3, 4] })],
      // 4 settlers × 3 food/day × the 2-day buffer = 24 needed; 5 is not enough.
      { resources: { wood: 500, stone: 500, food: 5, gold: 500, iron: 0 } },
    );

    const decision = decideVirtualPlayerAction(world)!;

    expect(decision.command.op).toBe('startBuilding');
    if (decision.command.op !== 'startBuilding') throw new Error('expected a startBuilding proposal');
    expect(decision.command.type).toBe(BuildingType.Farm);
    expect(decision.reason).toContain('food left');
  });

  it('starts research only when the research owner would accept it', () => {
    // Unlocked, but its prerequisite is not researched — the command would be rejected.
    const gated = makeWorld([human(1, { residenceBuildingId: 1 })], [building(1, BuildingType.House, { occupants: [1] })], {
      researchNodes: [researchNode({ prerequisites: ['agriculture_0'] })],
    });
    expectNothingLeftButUpgrades(decideVirtualPlayerAction(gated));

    const ready = makeWorld([human(1, { residenceBuildingId: 1 })], [building(1, BuildingType.House, { occupants: [1] })], {
      researchNodes: [researchNode()],
    });
    expect(decideVirtualPlayerAction(ready)!.command).toEqual({
      proto: WORKER_CMD_PROTO,
      op: 'startResearch',
      researchId: 'agriculture_1',
    });
  });

  it('keeps winter heating fuel before starting ordinary research', () => {
    const world = settledVillage(2, {
      tick: 291 * TICKS_PER_DAY, season: Season.Winter,
      resources: { wood: 12, stone: 200, food: 500, gold: 500, iron: 150 },
      researchNodes: [researchNode()],
    });

    expect(decideVirtualPlayerAction(world)?.command.op).not.toBe('startResearch');
    world.resources.wood = 13;
    const decision = decideVirtualPlayerAction(world);
    expect(decision?.command).toMatchObject({ op: 'startResearch', researchId: 'agriculture_1' });
    expect(applyWorkerCommand(world, decision!.command).resources.wood).toBe(3);
    const freeWorld = settledVillage(2, {
      tick: 291 * TICKS_PER_DAY, season: Season.Winter,
      resources: { wood: 0, stone: 200, food: 500, gold: 500, iron: 150 },
      researchNodes: [researchNode({ cost: { wood: 0, stone: 0, food: 0, gold: 0, iron: 0 } })],
    });
    expect(decideVirtualPlayerAction(freeWorld)?.command).toMatchObject({ op: 'startResearch', researchId: 'agriculture_1' });
  });

  it('researches the node that unlocks the building it wants, not the first one listed', () => {
    // The bot must research the node that unlocks the building it wants: the Agriculture chain
    // comes first in the game's order and would never reach the Blacksmith's `forestry_1` gate.
    const world = settledVillage(2, {
      researchNodes: [
        researchNode({ id: 'agriculture_1', type: ResearchType.Agriculture, name: 'Advanced Farming' }),
        researchNode({ id: 'forestry_1', type: ResearchType.Forestry, name: 'Carpentry' }),
      ],
    });

    const decision = decideVirtualPlayerAction(world)!;

    expect(decision.command).toMatchObject({ op: 'startResearch', researchId: 'forestry_1' });
    expect(decision.reason).toContain('Blacksmith');
  });

  it('falls back to the first acceptable research when nothing needed is gated', () => {
    // No node behind the Blacksmith is on offer, so the need cannot be answered and the step
    // keeps its original behaviour: the first node the owner accepts.
    const world = settledVillage(2, {
      researchNodes: [researchNode({ id: 'mining_1', type: ResearchType.Mining, name: 'Deep Mining' })],
    });

    const decision = decideVirtualPlayerAction(world)!;

    expect(decision.command).toMatchObject({ op: 'startResearch', researchId: 'mining_1' });
  });

  it('hosts a festival only when the town hall can actually host one', () => {
    const resident = [human(1, { residenceBuildingId: 1 })];
    const ready = makeWorld(resident, [
      building(1, BuildingType.House, { occupants: [1] }),
      building(2, BuildingType.TownHall, { occupants: [1] }),
    ]);
    expect(decideVirtualPlayerAction(ready)!.command).toEqual({
      proto: WORKER_CMD_PROTO,
      op: 'hostTownFestival',
      buildingId: 2,
    });

    // Cooldown still running — a festival proposal would be rejected every hour.
    // (The hour may still hold other work, so assert on the festival itself.)
    const cooling = makeWorld(resident, [
      building(1, BuildingType.House, { occupants: [1] }),
      building(2, BuildingType.TownHall, { occupants: [1] }),
    ], { tick: 10, townHallFestivalCooldownUntilTick: 500 });
    expect(decideVirtualPlayerAction(cooling)?.command ?? null).not.toMatchObject({
      op: 'hostTownFestival',
    });

    // Not enough food in store for the festival either.
    const hungry = makeWorld(resident, [
      building(1, BuildingType.House, { occupants: [1] }),
      building(2, BuildingType.TownHall, { occupants: [1] }),
    ], {
      resources: {
        wood: 500,
        stone: 500,
        food: TOWN_HALL_FESTIVAL_COST.food - 1,
        gold: 500,
        iron: 0,
      },
    });
    expect(decideVirtualPlayerAction(hungry)?.command ?? null).not.toMatchObject({
      op: 'hostTownFestival',
    });
  });

  it('builds the economy building it is short of instead of stalling', () => {
    // 100 wood is below the wood threshold with a Lumber Mill affordable and legal:
    // the bot answers the shortage rather than idling once it cannot afford Houses.
    const world = makeWorld([human(1, { residenceBuildingId: 1 })], [building(1, BuildingType.House, { occupants: [1] })], {
      resources: { wood: 100, stone: 500, food: 500, gold: 500, iron: 0 },
    });

    const decision = decideVirtualPlayerAction(world);

    expect(decision).not.toBeNull();
    expect(decision!.command).toMatchObject({ op: 'startBuilding', type: BuildingType.LumberMill });
    expect(decision!.reason).toContain('wood');
  });

  it.each([
    ['wood', BuildingType.LumberMill],
    ['stone', BuildingType.Quarry],
    ['iron', BuildingType.Mine],
  ] as const)('gives low %s the same producer-build priority', (resource, type) => {
    const resources = { wood: 500, stone: 500, food: 500, gold: 500, iron: 500 };
    resources[resource] = 0;
    const world = makeWorld([human(1, { residenceBuildingId: 1 })], [building(1, BuildingType.House, { occupants: [1] })], { resources });
    const decision = decideVirtualPlayerAction(world);
    expect(decision?.command).toMatchObject({ op: 'startBuilding', type });
    expect(decision?.reason).toContain(resource);
  });

  it('mines iron without waiting for a Blacksmith — the Mine has no unlock requirement', () => {
    // The owner data is the authority: `BUILDING_CONFIGS.Mine` carries no `unlockRequirement`, so
    // the bot must not impose a smith precondition the game does not have.
    expect(BUILDING_CONFIGS[BuildingType.Mine].unlockRequirement).toBeUndefined();

    const world = makeWorld([human(1, { residenceBuildingId: 1 })], [building(1, BuildingType.House, { occupants: [1] })], {
      resources: { wood: 500, stone: 500, food: 500, gold: 500, iron: 0 },
    });

    const decision = decideVirtualPlayerAction(world);

    expect(decision).not.toBeNull();
    expect(decision!.command).toMatchObject({ op: 'startBuilding', type: BuildingType.Mine });
    // …and the placement owner really accepts it: the game raises the Mine.
    const applied = applyWorkerCommand(world, decision!.command);
    expect(applied.buildings.some((building) => building.type === BuildingType.Mine)).toBe(true);
  });

  it('builds the Blacksmith once its research is in, so the forge is reachable', () => {
    // forestry_1 is the Blacksmith's research gate, and the placement owner wants
    // the *node* researched — not merely listed in `unlockedTechs`.
    const world = makeWorld([human(1, { residenceBuildingId: 1 })], [building(1, BuildingType.House, { occupants: [1] })], {
      unlockedTechs: ['forestry_1'],
      researchNodes: [researchNode({ id: 'forestry_1', researched: true })],
    });

    const decision = decideVirtualPlayerAction(world);

    expect(decision).not.toBeNull();
    expect(decision!.command).toMatchObject({ op: 'startBuilding', type: BuildingType.Blacksmith });
    expect(decision!.reason).toContain('Blacksmith');
  });

  it('leaves the Blacksmith alone until its research is unlocked', () => {
    const world = makeWorld([human(1, { residenceBuildingId: 1 })], [building(1, BuildingType.House, { occupants: [1] })]);

    // No forestry_1 in `unlockedTechs`: the placement owner reports the building
    // locked, so no spot exists and the step proposes nothing.
    expectNothingLeftButUpgrades(decideVirtualPlayerAction(world));
  });

  it('is deterministic and never mutates the world it reads', () => {
    const world = makeWorld([human(1), human(2)], []);
    const before = JSON.stringify(world);

    const first = decideVirtualPlayerAction(world);
    const second = decideVirtualPlayerAction(world);

    expect(second).toEqual(first);
    expect(JSON.stringify(world)).toBe(before);
  });

  it('never proposes the same action twice for the same world', () => {
    const homeless = makeWorld([human(1)], []);
    const first = decideVirtualPlayerAction(homeless)!;
    expect(first.command).toMatchObject({ op: 'startBuilding', type: BuildingType.House });

    // Applying the proposal runs the real command owner…
    const applied = applyWorkerCommand(homeless, first.command);
    expect(applied.buildings.some((b) => b.type === BuildingType.House && !b.completed)).toBe(true);
    // …so the housing need is already being served and is not proposed again.
    expectNothingLeftButUpgrades(decideVirtualPlayerAction(applied));

    const researchReady = makeWorld([human(1, { residenceBuildingId: 1 })], [building(1, BuildingType.House, { occupants: [1] })], {
      researchNodes: [researchNode()],
    });
    const researchDecision = decideVirtualPlayerAction(researchReady)!;
    expect(researchDecision.command.op).toBe('startResearch');

    const afterResearch = applyWorkerCommand(researchReady, researchDecision.command);
    expect(afterResearch.activeResearch).toBe('agriculture_1');
    expectNothingLeftButUpgrades(decideVirtualPlayerAction(afterResearch));
  });
});

describe('virtual player remaining action surface', () => {
  it('prioritises a bounded local storm repair over optional research and uses the existing paid command', () => {
    const world = makeWorld(
      [human(1, { residenceBuildingId: 1, workerBuildingId: 2 })],
      [
        building(1, BuildingType.House, { occupants: [1], health: 85 }),
        building(2, BuildingType.Farm, { occupants: [1] }),
        building(3, BuildingType.Mansion, { level: 3 }),
      ],
      {
        tick: 31 * TICKS_PER_DAY,
        researchNodes: [researchNode()],
        storyFlags: {
          local_storm_warned_day: 30, local_storm_building_id: 1, local_storm_struck_day: 31,
          local_storm_repair_health: 100, local_storm_closed_day: -1,
        },
      },
    );
    const decision = decideVirtualPlayerAction(world)!;
    expect(decision.command).toMatchObject({ op: 'repairBuilding', buildingId: 1 });
    expect(decision.reason).toContain('local storm');
    const applied = applyWorkerCommand(world, decision.command);
    expect(applied.buildings.find(building => building.id === 1)?.health).toBe(100);
    expect(applied.resources.wood).toBe(world.resources.wood - 10);
    expect(applied.resources.stone).toBe(world.resources.stone - 5);
    expect(decideVirtualPlayerAction(applied)?.command.op).not.toBe('repairBuilding');
  });

  it('prioritises preventive paid fire repair before optional research', () => {
    const world = makeWorld(
      [human(1, { residenceBuildingId: 1, workerBuildingId: 2 })],
      [building(1, BuildingType.House, { occupants: [1], health: 85 }),
        building(2, BuildingType.Farm, { occupants: [1] }), building(3, BuildingType.Mansion, { level: 3 })],
      { tick: 30 * TICKS_PER_DAY, researchNodes: [researchNode()], storyFlags: {
        local_fire_warned_day: 30, local_fire_building_id: 1, local_fire_struck_day: -1,
        local_fire_repair_health: 0, local_fire_closed_day: -1,
      } },
    );
    const decision = decideVirtualPlayerAction(world)!;
    expect(decision.command).toMatchObject({ op: 'repairBuilding', buildingId: 1 });
    expect(decision.reason).toContain('prevent fire');
    const applied = applyWorkerCommand(world, decision.command);
    expect(applied.buildings.find(building => building.id === 1)?.health).toBe(100);
    expect(applied.resources.wood).toBe(world.resources.wood - 10);
    expect(applied.resources.stone).toBe(world.resources.stone - 5);
    expect(decideVirtualPlayerAction(applied)?.command.op).not.toBe('repairBuilding');
  });

  it('uses the existing medicine research then Hospital build path during local medical pressure', () => {
    const medicine = researchNode({ id: 'medicine_1', type: ResearchType.Medicine, name: 'Herbal Medicine' });
    const world = makeWorld(
      [human(1, { residenceBuildingId: 1, workerBuildingId: 2 })],
      [building(1, BuildingType.House, { occupants: [1] }), building(2, BuildingType.Farm, { occupants: [1] }),
        building(3, BuildingType.Mansion, { level: 3 })],
      { tick: 30 * TICKS_PER_DAY, researchNodes: [researchNode(), medicine], storyFlags: {
        local_illness_warned_day: 30, local_illness_building_id: 1, local_illness_closed_day: -1,
      } },
    );
    // The clinic remains locked until the normal research is completed.
    world.unlockedTechs = [];
    const research = decideVirtualPlayerAction(world)!;
    expect(research.command).toMatchObject({ op: 'startResearch', researchId: 'medicine_1' });
    expect(research.reason).toContain('local medical pressure');
    medicine.researched = true;
    world.unlockedTechs = ['medicine_1'];
    const build = decideVirtualPlayerAction(world)!;
    expect(build.command).toMatchObject({ op: 'startBuilding', type: BuildingType.Hospital });
    expect(applyWorkerCommand(world, build.command).buildings.some(site => site.type === BuildingType.Hospital)).toBe(true);
  });

  it('keeps medical emergency research available when heating wood is short', () => {
    const world = makeWorld(
      [human(1, { residenceBuildingId: 1, workerBuildingId: 2 })],
      [building(1, BuildingType.House, { occupants: [1] }), building(2, BuildingType.Farm, { occupants: [1] }),
        building(3, BuildingType.Mansion, { level: 3 })],
      { tick: 291 * TICKS_PER_DAY, season: Season.Winter,
        resources: { wood: 12, stone: 200, food: 500, gold: 500, iron: 150 },
        researchNodes: [researchNode({ id: 'medicine_1', type: ResearchType.Medicine })],
        storyFlags: { local_illness_warned_day: 291, local_illness_building_id: 1, local_illness_closed_day: -1 } },
    );
    expect(decideVirtualPlayerAction(world)?.command).toMatchObject({ op: 'startResearch', researchId: 'medicine_1' });
  });

  it('repairs multiple eligible buildings with one command and pays for each', () => {
    const world = makeWorld(
      [human(1, { residenceBuildingId: 1, workerBuildingId: 2 })],
      [
        building(1, BuildingType.House, { occupants: [1], health: 30 }),
        building(2, BuildingType.Farm, { occupants: [1], health: 70 }),
        building(3, BuildingType.Mansion, { level: 3 }),
      ],
    );

    const decision = decideVirtualPlayerAction(world)!;
    expect(decision.command).toMatchObject({ op: 'repairBuildings', buildingIds: [1, 2] });
    expect(getRepairBuildingEligibility(world, 1).ok).toBe(true);
    expect(getRepairBuildingEligibility(world, 2).ok).toBe(true);

    const applied = applyWorkerCommand(world, decision.command);
    expect(applied.buildings.find((b) => b.id === 1)?.health).toBe(100);
    expect(applied.buildings.find((b) => b.id === 2)?.health).toBe(100);
    expect(applied.resources.wood).toBe(480);
    expect(applied.resources.stone).toBe(190);
    expect(world.buildings.find((b) => b.id === 1)?.health).toBe(30);
  });

  it('repairs multiple road segments per hour, capped by affordable material', () => {
    const roads = Array.from({ length: 8 }, (_, i) =>
      building(10 + i, BuildingType.Road, { health: 30 }),
    );
    const world = makeWorld(
      [human(1, { residenceBuildingId: 1, workerBuildingId: 2 })],
      [
        building(1, BuildingType.House, { occupants: [1] }),
        building(2, BuildingType.Farm, { occupants: [1] }),
        building(3, BuildingType.LumberMill),
        // Keep spare housing from pre-empting the repairs this fixture is isolating.
        building(4, BuildingType.Mansion, { level: 3 }),
        // Material recovery is already available while this fixture tests repair batching.
        building(5, BuildingType.Quarry),
        ...roads,
      ],
      { resources: { wood: 35, stone: 15, food: 500, gold: 500, iron: 150 } },
    );

    const decision = decideVirtualPlayerAction(world)!;
    expect(decision.command).toMatchObject({ op: 'repairBuildings', buildingIds: [10, 11, 12] });
    const applied = applyWorkerCommand(world, decision.command);
    expect(applied.buildings.filter((b) => b.type === BuildingType.Road && b.health === 100)).toHaveLength(3);
    expect(applied.resources.wood).toBe(5);
    expect(applied.resources.stone).toBe(0);
    expect(world.buildings.filter((b) => b.type === BuildingType.Road && b.health === 30)).toHaveLength(8);
  });

  it('does not spend an hour on a scratch', () => {
    // 90% health is above the bot's repair threshold: no owner-refused repair is
    // proposed, and nothing else needs the hour.
    const world = makeWorld(
      [human(1, { residenceBuildingId: 1 })],
      [building(1, BuildingType.House, { occupants: [1], health: 90 })],
    );

    expectNothingLeftButUpgrades(decideVirtualPlayerAction(world));
  });

  it('queues the best forge order a staffed Blacksmith can start', () => {
    const world = makeWorld(
      [human(1, { residenceBuildingId: 1, workerBuildingId: 2 })],
      [
        building(1, BuildingType.House, { occupants: [1] }),
        building(2, BuildingType.Blacksmith, { occupants: [1] }),
      ],
      {
        resources: { wood: 500, stone: 500, food: 500, gold: 500, iron: 150 },
        unlockedTechs: ['defense_4'],
        villageForge: { activeOrder: null, progress: 0, completed: {} },
      },
    );

    const decision = decideVirtualPlayerAction(world)!;

    expect(decision.command).toMatchObject({ op: 'queueForgeOrder', buildingId: 2, orderId: 'iron_spears' });
    expect(decision.reason).toContain('Iron Spears');
    // The forge owner agrees the order is startable…
    expect(getForgeBlockReason(world, 'iron_spears')).toBeNull();

    // …and starting it really takes.
    const applied = applyWorkerCommand(world, decision.command);
    expect(applied.villageForge?.activeOrder).toBe('iron_spears');
  });

  it('never re-queues a forged order and waits for the research behind the next one', () => {
    const world = makeWorld(
      [human(1, { residenceBuildingId: 1, workerBuildingId: 2 })],
      [
        building(1, BuildingType.House, { occupants: [1] }),
        building(2, BuildingType.Blacksmith, { occupants: [1] }),
      ],
      {
        // Keep stone below its actual 300-unit base cap: this test isolates forge behavior.
        resources: { wood: 500, stone: 200, food: 500, gold: 500, iron: 150 },
        unlockedTechs: ['defense_4'],
        villageForge: { activeOrder: null, progress: 0, completed: { iron_spears: true } },
      },
    );

    expect(isForgeOrderComplete(world.villageForge, 'iron_spears')).toBe(true);
    expect(getForgeBlockReason(world, 'iron_spears')).toContain('already forged');
    // Shields and pickaxes need defense_5 / mining_2, so no order is startable.
    expectNothingLeftButUpgrades(decideVirtualPlayerAction(world));
  });

  it('proposes no forge order for an unstaffed Blacksmith', () => {
    const world = makeWorld(
      [human(1, { residenceBuildingId: 1, workerBuildingId: 1 })],
      [
        building(1, BuildingType.House, { occupants: [1] }),
        building(2, BuildingType.Blacksmith),
      ],
      {
        // Keep stone below its actual 300-unit base cap: this test isolates forge behavior.
        resources: { wood: 500, stone: 200, food: 500, gold: 500, iron: 150 },
        unlockedTechs: ['defense_4'],
        villageForge: { activeOrder: null, progress: 0, completed: {} },
      },
    );

    expect(getForgeBlockReason(world, 'iron_spears')).toBe('Staff the Blacksmith to forge');
    expectNothingLeftButUpgrades(decideVirtualPlayerAction(world));
  });

  it('works the gold seam when the treasury is low', () => {
    // Iron is deliberately not short here: this test is about the *treasury* rule.
    const world = tunableVillage({
      resources: { wood: 500, stone: 500, food: 500, gold: 40, iron: 150 },
    });

    const decision = decideVirtualPlayerAction(world)!;

    expect(decision.command).toMatchObject({ op: 'setMineMode', buildingId: 5, mode: 'gold' });
    expect(decision.reason).toContain('gold');

    const applied = applyWorkerCommand(world, decision.command);
    expect(applied.buildings.find((b) => b.id === 5)?.mineMode).toBe('gold');
  });

  it('digs iron when the treasury is healthy and the colony is short of iron', () => {
    // Iron needs attention once the treasury is able to fund other operations.
    const world = tunableVillage({
      resources: { wood: 500, stone: 500, food: 500, gold: 120, iron: 0 },
    });
    world.buildings.find((b) => b.id === 5)!.mineMode = 'gold';

    const decision = decideVirtualPlayerAction(world)!;

    expect(decision.command).toMatchObject({ op: 'setMineMode', buildingId: 5, mode: 'iron' });
    expect(decision.reason).toContain('iron');

    const applied = applyWorkerCommand(world, decision.command);
    expect(applied.buildings.find((b) => b.id === 5)?.mineMode).toBe('iron');
  });

  it('restores the treasury even when iron is empty, rather than starving gold forever', () => {
    const world = tunableVillage({
      resources: { wood: 500, stone: 500, food: 500, gold: 0, iron: 0 },
    });
    expect(decideVirtualPlayerAction(world)?.command).toMatchObject({
      op: 'setMineMode', buildingId: 5, mode: 'gold',
    });
  });

  it('sends the Hunting Spot back to auto once food is healthy again', () => {
    const world = tunableVillage({
      resources: { wood: 500, stone: 500, food: 500, gold: 500, iron: 50 },
    });
    world.buildings.find((b) => b.id === 5)!.mineMode = 'iron';
    world.buildings.find((b) => b.id === 6)!.huntingSpotPrey = 'deer';

    const decision = decideVirtualPlayerAction(world)!;

    expect(decision.command).toMatchObject({ op: 'setHuntingSpotPrey', buildingId: 6, prey: 'auto' });

    const applied = applyWorkerCommand(world, decision.command);
    expect(applied.buildings.find((b) => b.id === 6)?.huntingSpotPrey).toBe('auto');
    // The Mine is already on iron, so its own step retires and proposes nothing.
    expect(decideVirtualPlayerAction(applied)?.command ?? null).not.toMatchObject({ op: 'setMineMode' });
  });

  it('runs the workshop recipe the colony can actually supply', () => {
    const world = tunableVillage({
      resources: { wood: 500, stone: 500, food: 500, gold: 500, iron: 50 },
    });
    world.buildings.find((b) => b.id === 5)!.mineMode = 'iron';

    const decision = decideVirtualPlayerAction(world)!;

    // Furniture pays the most gold and 500 wood / 500 stone covers its inputs.
    expect(decision.command).toMatchObject({ op: 'setWorkshopRecipe', buildingId: 7, recipeId: 'furniture' });

    const applied = applyWorkerCommand(world, decision.command);
    expect(applied.buildings.find((b) => b.id === 7)?.workshopRecipeId).toBe('furniture');
  });

  it('recruits a settler in the morning, from spare beds and a deep larder', () => {
    const world = settledVillage(2, { tick: RECRUIT_MORNING_TICK });

    const decision = decideVirtualPlayerAction(world)!;

    expect(decision.command).toEqual({ proto: WORKER_CMD_PROTO, op: 'recruitSettler' });
    expect(decision.reason).toContain('spare beds');
    // The recruitment owner agrees: the cap and the price are both satisfied.
    expect(getRecruitSettlerEligibility(world).ok).toBe(true);

    const applied = applyWorkerCommand(world, decision.command);
    expect(applied.entities.length).toBe(world.entities.length + 1);
  });

  it('does not recruit from a stocked but persistently shrinking larder', () => {
    const world = settledVillage(2, {
      tick: 4 * TICKS_PER_DAY + RECRUIT_MORNING_TICK,
      foodHistory: [1, 2, 3].map((day) => ({
        day, produced: { farms: 7 }, consumed: { meals: 14 },
      })),
    });
    // Stock is deep, but recorded harvest covers only half of food demand.
    expect(world.resources.food).toBe(500);
    const decision = decideVirtualPlayerAction(world);
    expect(decision?.command.op).not.toBe('recruitSettler');

    world.foodHistory = [1, 2, 3].map((day) => ({
      day, produced: { farms: 15 }, consumed: { meals: 14 },
    }));
    expect(decideVirtualPlayerAction(world)?.command.op).toBe('recruitSettler');
  });

  it('buys settlers only in its morning window, not every hour', () => {
    const world = settledVillage(2, { tick: 0 });

    // Everything else the village needs is already done, so the idle hour is real.
    expectNothingLeftButUpgrades(decideVirtualPlayerAction(world));
  });

  it("does not count the Leader's House beds as room for a recruit", () => {
    // Both settlers live in the Leader's House, which is not spare housing
    // (`getOpenPlayerBeds` excludes it), so there is no bed for a newcomer.
    const world = makeWorld(
      [
        human(1, { residenceBuildingId: LEADER_HOUSE_ID, workerBuildingId: 2 }),
        human(2, { residenceBuildingId: LEADER_HOUSE_ID, workerBuildingId: 2 }),
      ],
      [building(2, BuildingType.LumberMill, { occupants: [1, 2] })],
      { tick: RECRUIT_MORNING_TICK },
    );

    expect(getOpenPlayerBeds(world)).toBe(0);
    // The beds are the point: no recruit is proposed. The hour may still hold other
    // work (the Lumber Mill wants a road), so assert on recruitment itself.
    expect(decideVirtualPlayerAction(world)?.command ?? null).not.toMatchObject({
      op: 'recruitSettler',
    });
  });

  it('does not mutate job rosters during repeated pure virtual-player decisions', () => {
    const world = makeWorld(
      [
        human(1, { residenceBuildingId: 1 }),
        human(2, { residenceBuildingId: 1 }),
        human(3, { residenceBuildingId: 1 }),
      ],
      [building(1, BuildingType.House, { occupants: [1, 2, 3] }), building(2, BuildingType.Church, { staffingMode: 'manual' })],
    );

    for (let hour = 0; hour < 5; hour++) {
      world.tick = hour * TICKS_PER_HOUR;
      const decision = decideVirtualPlayerAction(world);
      expect(decision?.command?.op).not.toBe('assignWorker');
      expect(decision?.command?.op).not.toBe('setBuildingStaffingMode');
      expect(world.buildings.find((b) => b.id === 2)?.occupants).toEqual([]);
      expect(world.buildings.find((b) => b.id === 2)?.staffingMode).toBe('manual');
    }
  });

  it('expands a home when the homeless have nowhere left to build', () => {
    const occupants = [1, 2, 3, 4, 5, 6];
    const world = makeWorld(
      [
        ...occupants.map((id) => human(id, { residenceBuildingId: 1 })),
        human(7),
      ],
      [
        building(1, BuildingType.House, { occupants }),
        building(5, BuildingType.FishingSpot, { x: 400, y: 200 }),
      ],
      { worldMap: unbuildableWorldMap() },
    );

    const decision = decideVirtualPlayerAction(world)!;

    expect(decision.command).toMatchObject({ op: 'upgradeBuilding', buildingId: 1 });
    expect(decision.reason).toContain('no room left to build');

    const applied = applyWorkerCommand(world, decision.command);
    expect(applied.buildings.find((b) => b.id === 1)?.level).toBe(2);
  });

  it('expands a full home before homelessness when no legal new plot exists', () => {
    const residents = Array.from({ length: 48 }, (_, index) => human(index + 1, { residenceBuildingId: 1 + Math.floor(index / 6) }));
    const houses = Array.from({ length: 8 }, (_, index) => building(index + 1, BuildingType.House, {
      occupants: residents.slice(index * 6, index * 6 + 6).map(person => person.id),
    }));
    const world = makeWorld(residents, [...houses, building(91, BuildingType.LeaderHouse, { completed: false, constructionProgress: 10 })], { worldMap: unbuildableWorldMap(),
      resources: { wood: 500, stone: 200, gold: 500, iron: 150, food: 5000 } }, { leaderHouse: false });
    expect(getOpenPlayerBeds(world)).toBe(0);
    const decision = decideVirtualPlayerAction(world)!;
    expect(decision.command).toMatchObject({ op: 'upgradeBuilding', buildingId: 1 });
    expect(decision.reason).toContain('0 spare beds');
    const applied = applyWorkerCommand(world, decision.command);
    expect(applied.buildings.find(b => b.id === 1)?.level).toBe(2);
    expect(getOpenPlayerBeds(applied)).toBe(2);
    expect(decideVirtualPlayerAction({ ...world, resources: { ...world.resources, food: 1 } })?.command)
      .not.toMatchObject({ op: 'upgradeBuilding', buildingId: 1 });
  });

  it('upgrades a staffed Lumber Mill during a wood shortage when no further plot exists', () => {
    const world = makeWorld([human(1, { residenceBuildingId: 1, workerBuildingId: 2 })], [
      building(1, BuildingType.House, { occupants: [1] }),
      building(2, BuildingType.LumberMill, { occupants: [1] }),
      building(3, BuildingType.LumberMill), building(4, BuildingType.Quarry),
    ], { worldMap: unbuildableWorldMap(), resources: { wood: 93, stone: 200, gold: 500, iron: 150, food: 500 } });
    const decision = decideVirtualPlayerAction(world)!;
    expect(decision.command).toMatchObject({ op: 'upgradeBuilding', buildingId: 2 });
    const applied = applyWorkerCommand(world, decision.command);
    expect(applied.buildings.find(b => b.id === 2)?.level).toBe(2);
    expect(applied.resources.wood).toBe(43);
    expect(decideVirtualPlayerAction(applied)?.command).not.toMatchObject({ op: 'upgradeBuilding', buildingId: 2 });
  });

  it.each([[93, 0, true], [59, 0, false], [120, 0, false], [120, 291, true], [62, 291, false]] as const)('recovers a short wood shelf while another mill is unfinished (%i wood, day %i)', (wood, day, shouldUpgrade) => {
    const world = makeWorld([human(1, { residenceBuildingId: 1, workerBuildingId: 2 })], [
      building(1, BuildingType.House, { occupants: [1] }),
      building(2, BuildingType.LumberMill, { occupants: [1] }),
      building(3, BuildingType.LumberMill, { completed: false, constructionProgress: 19.8 }),
      building(4, BuildingType.Quarry),
    ], { worldMap: unbuildableWorldMap(), tick: day * TICKS_PER_DAY, season: day ? Season.Winter : Season.Spring,
      resources: { wood, stone: 200, gold: 500, iron: 150, food: 500 } });
    const decision = decideVirtualPlayerAction(world);
    if (shouldUpgrade) {
      expect(decision?.command).toMatchObject({ op: 'upgradeBuilding', buildingId: 2 });
      const applied = applyWorkerCommand(world, decision!.command);
      expect(applied.resources.wood).toBe(wood - 50);
      expect(applied.buildings.find(b => b.id === 2)?.level).toBe(2);
      expect(applied.buildings.find(b => b.id === 3)?.constructionProgress).toBe(19.8);
      expect(decision?.reason).toContain('another producer is still going up');
      if (day) expect(decision?.reason).toContain('117 wood outside the heating reserve');
    } else {
      expect(decision?.command).not.toMatchObject({ op: 'upgradeBuilding', buildingId: 2 });
    }
    expect(decision?.command).not.toMatchObject({ op: 'startBuilding', type: BuildingType.LumberMill });
  });

  it('expands a full wood shelf before adding another mill when winter reserve consumes its capacity', () => {
    const residents = Array.from({ length: 1200 }, (_, index) => human(index + 1, {
      residenceBuildingId: 1000 + Math.floor(index / 6), workerBuildingId: index < 3 ? 2 : undefined,
    }));
    const houses = Array.from({ length: 250 }, (_, index) => building(1000 + index, BuildingType.House, {
      x: 20 + (index % 20) * 55, y: 20 + Math.floor(index / 20) * 50,
      occupants: residents.slice(index * 6, index * 6 + 6).map(person => person.id),
    }));
    const silos = Array.from({ length: 14 }, (_, index) => building(2000 + index, BuildingType.Silo, {
      x: 40 + index * 75, y: 720,
    }));
    const state = makeWorld(residents, [...houses, ...silos,
      building(2, BuildingType.LumberMill, { x: 600, y: 690, occupants: [1, 2, 3] }),
      building(3, BuildingType.Road, { x: 600, y: 825 }),
    ], { tick: 291 * TICKS_PER_DAY, season: Season.Winter,
      nextBuildingId: 3000, resources: { wood: 800, stone: 200, gold: 500, iron: 150, food: 20_000 },
      foodHistory: [288, 289, 290].map(day => ({ day, produced: { farms: 42_000 }, consumed: { meals: 8400 } })),
    });
    expect(computeStorageMax(state.buildings).wood).toBe(800);
    expect(getOpenPlayerBeds(state)).toBeGreaterThanOrEqual(300);
    const decision = decideVirtualPlayerAction(state);
    expect(decision?.command, JSON.stringify(decision)).toMatchObject({ op: 'startBuilding', type: BuildingType.Store });
    expect(decision?.reason).toContain('heating reserve');
    expect(virtualPlayerWaitingReason(state)).toContain('80 wood outside the heating reserve');
    const applied = applyWorkerCommand(state, decision!.command);
    expect(applied.resources.wood).toBe(765);
    expect(applied.buildings.some(site => site.type === BuildingType.Store && !site.completed)).toBe(true);
    expect(decideVirtualPlayerAction(applied)?.command).not.toMatchObject({ op: 'startBuilding', type: BuildingType.Store });
    expect(decideVirtualPlayerAction(applied)?.command).not.toMatchObject({ op: 'startBuilding', type: BuildingType.LumberMill });
    expect(decideVirtualPlayerAction(applied)?.command).not.toMatchObject({ op: 'upgradeBuilding', buildingId: 2 });
  });

  it('ordinary paid repair leaves fuel for heating through a winter weekend', () => {
    const world = makeWorld([human(1, { residenceBuildingId: 1, workerBuildingId: 2 })], [
      building(1, BuildingType.House, { occupants: [1] }),
      building(2, BuildingType.Farm, { occupants: [1] }),
      building(3, BuildingType.LumberMill), building(4, BuildingType.Quarry),
      building(5, BuildingType.Road, { health: 20 }), building(6, BuildingType.Road, { health: 30 }),
    ], { tick: 291 * TICKS_PER_DAY, season: Season.Winter,
      resources: { wood: 12, stone: 100, food: 500, gold: 500, iron: 150 } });
    expect(decideVirtualPlayerAction(world)?.command.op ?? "").not.toMatch(/^repair/);
    world.resources.wood = 13;
    const decision = decideVirtualPlayerAction(world)!;
    expect(decision.command).toMatchObject({ op: 'repairBuilding', buildingId: 5 });
    const applied = applyWorkerCommand(world, decision.command);
    expect(applied.resources.wood).toBe(3);
  });

  it('never proposes an upgrade for a building whose level does nothing', () => {
    // A Church has no level benefit — no production block reads its level — so
    // `buildingTypeHasLevelBenefit` hides the upgrade and the bot must not buy it.
    const world = makeWorld(
      [human(1, { residenceBuildingId: 1 }), human(2, { workerBuildingId: 3 })],
      [
        building(1, BuildingType.House, { occupants: [1] }),
        building(3, BuildingType.Church, { occupants: [2], staffingMode: 'manual' }),
      ],
    );
    expect(buildingTypeHasLevelBenefit(BuildingType.Church)).toBe(false);

    const decision = decideVirtualPlayerAction(world);

    // Whatever the bot proposes, the Church (no level benefit) is never the upgrade target.
    expect(decision?.command).not.toMatchObject({ op: 'upgradeBuilding', buildingId: 3 });
  });

  it('tames a creature a Taming Post can reach, from a deep larder', () => {
    const deer = { ...human(5), type: EntityType.Deer, x: 300, y: 300 } as Entity;
    const world = makeWorld(
      [human(1, { residenceBuildingId: 1 }), deer],
      [
        building(1, BuildingType.House, { occupants: [1] }),
        building(3, BuildingType.TamingPost, { x: 300, y: 300 }),
      ],
    );

    const decision = decideVirtualPlayerAction(world)!;

    expect(decision.command).toMatchObject({ op: 'tameEntity', entityId: 5, humanId: 1 });
    expect(decision.reason).toContain('Taming Post');

    const applied = applyWorkerCommand(world, decision.command);
    expect(applied.entities.find((entity) => entity.id === 5)?.tamedBy).toBe(1);
  });

  it('does not tame animals while measured food production is below demand', () => {
    const deer = { ...human(5), type: EntityType.Deer, x: 300, y: 300 } as Entity;
    const state = makeWorld(
      [human(1, { residenceBuildingId: 1 }), deer],
      [
        building(1, BuildingType.House, { occupants: [1] }),
        building(3, BuildingType.TamingPost, { x: 300, y: 300 }),
      ],
    );
    state.tick = 4 * TICKS_PER_DAY;
    state.foodHistory = [1, 2, 3].map((day) => ({
      day, produced: { farms: 1 }, consumed: { meals: 10 },
    }));
    expect(state.resources.food).toBeGreaterThan(100);
    expect(decideVirtualPlayerAction(state)?.command.op).not.toBe('tameEntity');
  });

  it('does not worsen a damaged ecosystem by auto-taming more wildlife', () => {
    const deer = { ...human(5), type: EntityType.Deer, x: 300, y: 300 } as Entity;
    const state = makeWorld(
      [human(1, { residenceBuildingId: 1 }), deer],
      [
        building(1, BuildingType.House, { occupants: [1] }),
        building(3, BuildingType.TamingPost, { x: 300, y: 300 }),
      ],
      { ecosystemHealth: 30 },
    );
    expect(decideVirtualPlayerAction(state)?.command.op).not.toBe('tameEntity');
  });

  it('keeps the tame-food reserve after paying the full species cost', () => {
    const deer = { ...human(5), type: EntityType.Deer, x: 300, y: 300 } as Entity;
    const state = makeWorld(
      [human(1, { residenceBuildingId: 1 }), deer],
      [
        building(1, BuildingType.House, { occupants: [1] }),
        building(3, BuildingType.TamingPost, { x: 300, y: 300 }),
      ],
      { resources: { food: 34, wood: 500, stone: 500, gold: 500, iron: 30 } },
    );
    // Thirty food can afford a deer, but would leave fewer than five days'
    // provisions for the settler; the bot must not spend the reserve.
    expect(decideVirtualPlayerAction(state)?.command.op).not.toBe('tameEntity');
  });

  it('sends food to a tense neighbour only while the larder is deep', () => {
    const world = settledVillage(2, { rivalSettlements: [rival()] });

    const decision = decideVirtualPlayerAction(world)!;

    expect(decision.command).toEqual({
      proto: WORKER_CMD_PROTO,
      op: 'sendRivalGift',
      rivalId: 'rival_ravenhold',
    });

    const applied = applyWorkerCommand(world, decision.command);
    expect(applied.rivalSettlements[0].relationship).toBe('competitive');
  });

  it('signs a truce with the neighbour who will talk', () => {
    const world = settledVillage(2, { rivalSettlements: [rival({ relationship: 'competitive' })] });

    const decision = decideVirtualPlayerAction(world)!;

    expect(decision.command).toEqual({
      proto: WORKER_CMD_PROTO,
      op: 'signPeaceTreaty',
      rivalId: 'rival_ravenhold',
    });

    const applied = applyWorkerCommand(world, decision.command);
    expect(applied.rivalSettlements[0].peaceTreatyDays).toBeGreaterThan(0);
  });

  it('opens a trade route once a completed Market stands', () => {
    const world = makeWorld(
      [human(1, { residenceBuildingId: 1, workerBuildingId: 2 })],
      [
        building(1, BuildingType.House, { occupants: [1] }),
        building(2, BuildingType.Market, { occupants: [1] }),
      ],
      { tradeRoutes: [tradeRoute()] },
    );

    const decision = decideVirtualPlayerAction(world)!;

    expect(decision.command).toEqual({
      proto: WORKER_CMD_PROTO,
      op: 'establishTradeRoute',
      routeId: 'route_saltport',
    });

    const applied = applyWorkerCommand(world, decision.command);
    expect(applied.tradeRoutes[0].active).toBe(true);
  });

  it('raids a tense rival only with provisions to spare, and prefers peace when rich', () => {
    const ids = Array.from({ length: 12 }, (_, index) => index + 1);
    // Everyone is at home rather than at a workplace, so no crew or road work can preempt rival
    // policy, and the colony already owns the Farms the food step plans for.
    const crowded = (food: number) => makeWorld(
      [
        ...ids.slice(0, 6).map((id) => human(id, { residenceBuildingId: 1, workerBuildingId: 1, job: JobType.Soldier })),
        ...ids.slice(6).map((id) => human(id, { residenceBuildingId: 2, workerBuildingId: 2, job: JobType.Soldier })),
      ],
      [
        building(1, BuildingType.House, { occupants: ids.slice(0, 6), level: 2 }),
        building(2, BuildingType.House, { occupants: ids.slice(6), level: 2 }),
        building(3, BuildingType.Farm),
        building(4, BuildingType.Farm),
      ],
      {
        resources: { wood: 500, stone: 500, food, gold: 500, iron: 150 },
        unlockedTechs: ['defense_2'],
        rivalSettlements: [rival()],
      },
    );

    // March provisions now cover the whole deployed army's outward and return
    // journey. A lean stockpile must not launch an under-provisioned expedition.
    const lean = crowded(100);
    expect(canLaunchRaidOnRival(lean, lean.rivalSettlements[0]).ok).toBe(false);
    expect(decideVirtualPlayerAction(lean)?.command?.op).not.toBe('launchRaidOnRival');

    // With a full larder the bot mends fences instead of marching: no warmonger.
    const rich = crowded(500);
    expect(decideVirtualPlayerAction(rich)!.command).toMatchObject({
      op: 'sendRivalGift',
      rivalId: 'rival_ravenhold',
    });
  });
  it('does not mutate legacy staffing flags in a pure planning decision', () => {
    const empty = makeWorld(
      [human(1, { residenceBuildingId: 1, workerBuildingId: 3 })],
      [
        building(1, BuildingType.House, { occupants: [1] }),
        building(3, BuildingType.Store, { occupants: [1] }),
        building(2, BuildingType.Farm, { staffingMode: 'manual' }),
      ],
    );
    expect(decideVirtualPlayerAction(empty)?.command?.op).not.toBe('setBuildingStaffingMode');
    expect(empty.buildings.find((b) => b.id === 2)?.staffingMode).toBe('manual');

    const staffed = makeWorld(
      [human(1, { residenceBuildingId: 1, workerBuildingId: 2 })],
      [
        building(1, BuildingType.House, { occupants: [1] }),
        building(2, BuildingType.Farm, { occupants: [1], staffingMode: 'manual' }),
      ],
    );
    expect(decideVirtualPlayerAction(staffed)?.command?.op).not.toBe('setBuildingStaffingMode');
  });

  it.each([BuildingType.Farm, BuildingType.Barracks])('never dismisses individual workers from an over-crewed %s', (type) => {
    const cap = BUILDING_CONFIGS[type].maxOccupants;
    const ids = Array.from({ length: cap + 1 }, (_, index) => index + 1);
    const world = makeWorld(
      ids.map((id) => human(id, { residenceBuildingId: 1, workerBuildingId: 2 })),
      [
        building(1, BuildingType.House, { occupants: ids }),
        building(2, type, { occupants: ids }),
      ],
      {},
      { foodProducer: false },
    );
    for (let attempt = 0; attempt < 3; attempt++) {
      const decision = decideVirtualPlayerAction(world);
      expect(decision?.command.op).not.toBe('removeWorker');
      expect(decision?.command.op).not.toBe('assignWorker');
      expect(decision?.command.op).not.toBe('autoStaffWorkers');
      expect(decision?.command.op).not.toBe('setWorkforcePolicy');
      expect(decision?.command.op).not.toBe('setWorkforceFocus');
    }
    expect(world.entities.filter((entity) => entity.workerBuildingId === 2)).toHaveLength(cap + 1);
  });

  it('returns the work day and the venue hours to the owner defaults', () => {
    const offStandard = settledVillage(2, {
      workSchedule: { startHour: 5, endHour: 21 },
      tavernSchedule: { startHour: 10, endHour: 14 },
    });
    offStandard.buildings.push(building(3, BuildingType.Tavern));

    const workDay = decideVirtualPlayerAction(offStandard)!;
    expect(workDay.command).toEqual({
      proto: WORKER_CMD_PROTO,
      op: 'setWorkSchedule',
      startHour: 7,
      endHour: 16,
    });
    expect(workDay.reason).toContain('07:00–16:00');

    // With the work day already standard, the same world moves on to the tavern.
    const afterWorkDay = applyWorkerCommand(offStandard, workDay.command);
    const venue = decideVirtualPlayerAction(afterWorkDay)!;
    expect(venue.command).toEqual({
      proto: WORKER_CMD_PROTO,
      op: 'setVenueSchedule',
      venue: 'tavern',
      startHour: 17,
      endHour: 23,
    });

    const applied = applyWorkerCommand(afterWorkDay, venue.command);
    expect(applied.workSchedule).toEqual({ startHour: 7, endHour: 16 });
    expect(applied.tavernSchedule).toEqual({ startHour: 17, endHour: 23 });
    // Both schedules now match their owners' defaults — and with no hotel standing
    // the venue step has nothing left either.
    expect(decideVirtualPlayerAction(applied)?.command ?? null).not.toMatchObject({
      op: 'setVenueSchedule',
    });
    expect(decideVirtualPlayerAction(applied)?.command ?? null).not.toMatchObject({
      op: 'setWorkSchedule',
    });
  });

  it('leaves a schedule that already matches the owner default alone', () => {
    // A fresh game has no schedule field at all, and the owners read their own
    // defaults, so neither step has anything to do.
    const fresh = settledVillage(2);

    expect(decideVirtualPlayerAction(fresh)?.command ?? null).not.toMatchObject({
      op: 'setWorkSchedule',
    });
    expect(decideVirtualPlayerAction(fresh)?.command ?? null).not.toMatchObject({
      op: 'setVenueSchedule',
    });
  });

  it('lays a short road chain to a production building that stands a real walk away', () => {
    const world = makeWorld(
      [human(1, { residenceBuildingId: 1, workerBuildingId: 1 })],
      [
        building(1, BuildingType.House, { occupants: [1] }),
        building(3, BuildingType.LumberMill, { x: 900, y: 700 }),
      ],
    );

    const decision = decideVirtualPlayerAction(world)!;

    expect(decision.command.op).toBe('placeStripChain');
    if (decision.command.op !== 'placeStripChain') throw new Error('expected a road chain');
    expect(decision.command.type).toBe(BuildingType.Road);
    expect(decision.command.segments.length).toBeGreaterThan(0);
    expect(decision.command.segments.length).toBeLessThanOrEqual(12);
    // Every tile in the chain is one the placement owner validated, so the road
    // cannot cut through a building.
    expect(decision.command.segments.every((segment) => segment.valid)).toBe(true);
    expect(decision.reason).toContain('Lumber Mill');

    const applied = applyWorkerCommand(world, decision.command);
    expect(applied.buildings.some((building_) => building_.type === BuildingType.Road)).toBe(true);
    expect(applied.resources.wood).toBeLessThan(world.resources.wood);
  });

  it('leaves paving alone while the wood shelf is short', () => {
    const world = settledVillage(2, {
      resources: { wood: 100, stone: 500, food: 500, gold: 500, iron: 0 },
    });

    expect(decideVirtualPlayerAction(world)?.command ?? null).not.toMatchObject({
      op: 'placeStripChain',
    });
  });

  it.each([BuildingType.Silo, BuildingType.Store, BuildingType.Road, BuildingType.Quarry])(
    'does not demolish %s when removal cannot create a legal House plot', (type) => {
      const occupants = [1, 2, 3, 4, 5, 6];
      const world = makeWorld([
        ...occupants.map(id => human(id, { residenceBuildingId: 1 })), human(7),
      ], [
        building(1, BuildingType.House, { occupants }),
        building(3, type, { x: 400, y: 200 }),
        building(4, type, { x: 500, y: 200 }),
      ], {
        worldMap: unbuildableWorldMap(),
        resources: { wood: 500, stone: 500, gold: 500, food: 5000, iron: 200 },
      });
      const decision = decideVirtualPlayerAction(world)?.command;
      expect(decision).toMatchObject({ op: 'upgradeBuilding', buildingId: 1 });
    },
  );

  it.each([
    [BuildingType.Quarry, false, true],
    [BuildingType.Quarry, true, false],
    [BuildingType.Silo, false, false],
    [BuildingType.Store, false, false],
    [BuildingType.Farm, true, false],
    [BuildingType.Road, false, false],
  ] as const)(
    'clears %s (shortage: %s) only when redundant: %s', (type, shortage, redundant) => {
      const occupants = [1, 2, 3, 4, 5, 6];
      const world = makeWorld([
        ...occupants.map(id => human(id, { residenceBuildingId: 1, x: 40, y: 40 })),
        human(7, { x: 40, y: 40 }),
      ], [
        building(1, BuildingType.House, { x: 40, y: 40, occupants }),
        building(3, type, { x: 100, y: 40 }),
        building(4, type, { x: 180, y: 40 }),
      ], { width: 280, height: 80, resources: { wood: 500, stone: 500, gold: 500, food: 5000, iron: 200 } },
      { foodProducer: false });
      const leaderHouse = world.buildings.find(site => site.type === BuildingType.LeaderHouse)!;
      leaderHouse.x = 240;
      leaderHouse.y = 40;
      world.storageMax = computeStorageMax(world.buildings);
      if (type === BuildingType.Silo || type === BuildingType.Store) {
        const stock = type === BuildingType.Silo ? 'food' : 'wood';
        world.resources[stock] = world.storageMax[stock] - 1;
        const manual = applyWorkerCommand(structuredClone(world), { proto: WORKER_CMD_PROTO, op: 'demolishBuilding', buildingId: 3 });
        expect(manual.storageMax[stock]).toBeLessThan(world.storageMax[stock]);
        expect(manual.resources[stock]).toBeGreaterThan(manual.storageMax[stock]);
        // A player's expressly chosen removal preserves stock, but cannot accept another harvest.
        expect(getAvailableStorageHeadroom(manual, stock)).toBe(0);
      }
      if (shortage && type === BuildingType.Quarry) world.resources.stone = 50;
      if (shortage && type === BuildingType.Farm) {
        world.tick = 4 * TICKS_PER_DAY;
        world.foodHistory = [1, 2, 3].map(day => ({ day, produced: { farms: 2 }, consumed: { meals: 30 } }));
      }

      expect(canPlaceBuilding(world, BuildingType.House, 100, 40)).toBe(false);
      const cleared = { ...world, buildings: world.buildings.filter(site => site.id !== 3) };
      expect(canPlaceBuilding(cleared, BuildingType.House, 100, 40)).toBe(true);
      const decision = decideVirtualPlayerAction(world)!;
      if (!redundant) {
        expect(decision.command).toMatchObject({ op: 'upgradeBuilding', buildingId: 1 });
        return;
      }
      expect(decision.command).toEqual({ proto: WORKER_CMD_PROTO, op: 'demolishBuilding', buildingId: 3 });
      const applied = applyWorkerCommand(world, decision.command);
      expect(applied.buildings.some(site => site.id === 3)).toBe(false);
      expect(decideVirtualPlayerAction(applied)?.command).toMatchObject({
        op: 'startBuilding', type: BuildingType.House, x: 100, y: 40,
      });
    },
  );

  it('never demolishes a home, however crowded the village is', () => {
    const first = [1, 2, 3, 4, 5, 6];
    const second = [7, 8, 9, 10, 11, 12];
    const world = makeWorld(
      [
        ...first.map((id) => human(id, { residenceBuildingId: 1 })),
        ...second.map((id) => human(id, { residenceBuildingId: 2 })),
        human(13),
      ],
      [
        building(1, BuildingType.House, { occupants: first }),
        building(2, BuildingType.House, { occupants: second }),
      ],
      { worldMap: unbuildableWorldMap() },
    );

    // Two identical homes and a homeless settler, but a residence is never a
    // candidate: the colony expands a home instead (step 22).
    expect(decideVirtualPlayerAction(world)?.command ?? null).not.toMatchObject({
      op: 'demolishBuilding',
    });
  });

  it('shows the militia when a tense neighbour cannot be bought off', () => {
    const ids = [1, 2, 3, 4, 5, 6];
    const world = makeWorld(
      ids.map((id) => human(id, { residenceBuildingId: 1, workerBuildingId: 1 })),
      [
        building(1, BuildingType.House, { occupants: ids }),
        // A Farm on the way keeps the food step from proposing instead.
        building(2, BuildingType.Farm, { completed: false, constructionProgress: 10 }),
      ],
      {
        // 10 food cannot cover the 25-food gift, but the spears and settlers can.
        resources: { wood: 500, stone: 500, food: 10, gold: 500, iron: 150 },
        unlockedTechs: ['defense_2'],
        rivalSettlements: [rival()],
      },
    );

    const decision = decideVirtualPlayerAction(world)!;

    expect(decision.command).toEqual({
      proto: WORKER_CMD_PROTO,
      op: 'showStrengthToRival',
      rivalId: 'rival_ravenhold',
    });
    expect(decision.reason).toContain('spears to show');

    const applied = applyWorkerCommand(world, decision.command);
    expect(applied.rivalSettlements[0].relationship).toBe('competitive');
  });

  it('signs a trade pact with a rival when a treaty is out of reach', () => {
    const world = settledVillage(2, {
      // Too little food for the 20-food treaty, but 500 gold covers the 40-gold pact.
      resources: { wood: 500, stone: 500, food: 5, gold: 500, iron: 150 },
      rivalSettlements: [rival({ relationship: 'competitive' })],
    });
    // A Farm on the way keeps the food step from proposing instead.
    world.buildings.push(building(9, BuildingType.Farm, { completed: false, constructionProgress: 10 }));

    // The setup's canonical Farm is already staffed; a completed unstaffed Farm
    // correctly takes precedence over optional trades in the bot's survival ladder.
    world.entities.find((entity) => entity.id === 2)!.workerBuildingId = FARM_ID;
    world.buildings.find((site) => site.id === FARM_ID)!.occupants = [2];
    world.buildings.find((site) => site.id === 2)!.occupants = [1];

    const decision = decideVirtualPlayerAction(world)!;

    expect(decision.command).toEqual({
      proto: WORKER_CMD_PROTO,
      op: 'establishRivalTradePact',
      rivalId: 'rival_ravenhold',
    });

    const applied = applyWorkerCommand(world, decision.command);
    expect(applied.rivalSettlements[0].relationship).toBe('friendly');
    // Friendly is the end of the road: the pact step retires.
    expect(decideVirtualPlayerAction(applied)?.command ?? null).not.toMatchObject({
      op: 'establishRivalTradePact',
    });
  });


});

describe('virtual player opening on a real colony', () => {
  // `readonly BuildingType[]`, not the inferred literal union: the food-producer question is
  // meaningful for every `BuildingType`, and the tested building's type is the full union.
  const FOOD_TYPES: readonly BuildingType[] = [
    BuildingType.Farm,
    BuildingType.Greenhouse,
    BuildingType.FishingSpot,
    BuildingType.HuntingSpot,
  ];

  /**
   * A fresh settlement has a large larder and no food producer, so the ladder must build a producer
   * before researching farm yield, and react to hunger before the larder empties.
   */
  it('starts a new colony with enough iron for a first forge order', () => {
    // Nothing a colony builds costs iron and only the Mine makes it, so a new colony is handed a
    // first order's worth instead of waiting days for the Mine.
    const world = initGame({ size: MapSize.Medium, seed: 4242 });

    expect(world.resources.iron).toBe(30);
    expect(world.storageMax.iron).toBeGreaterThanOrEqual(world.resources.iron);
    expect(
      Object.values(BUILDING_CONFIGS).filter((config) => (config.cost.iron ?? 0) > 0),
    ).toHaveLength(0);
  });

  it('builds a food producer before it researches farm technology', () => {
    let world = initGame({ size: MapSize.Medium, seed: 4242 });
    const producers = () =>
      world.buildings.filter(
        (building) => FOOD_TYPES.includes(building.type),
      );
    expect(producers()).toHaveLength(0);
    // The larder is the whole food system here, which is exactly the trap.
    expect(world.resources.food).toBeGreaterThan(0);

    const acts: string[] = [];
    let lastActedTick: number | null = null;
    for (let tick = 0; tick < 60 && acts.length < 6; tick++) {
      world = gameTick(world);
      if (!shouldVirtualPlayerAct(true, world, lastActedTick)) continue;
      lastActedTick = world.tick;
      const decision = decideVirtualPlayerAction(world);
      if (!decision) continue;
      acts.push(decision.reason);
      world = applyWorkerCommand(world, decision.command);
    }

    const farm = acts.findIndex((reason) => reason.includes('build a Farm'));
    const research = acts.findIndex((reason) => reason.startsWith('research'));
    expect(farm).toBeGreaterThanOrEqual(0);
    expect(research === -1 || farm < research).toBe(true);
    expect(producers().length).toBeGreaterThan(0);
  });
});

describe('virtual player cadence gate', () => {
  const onTheHour = { paused: false, tick: TICKS_PER_HOUR * 4 };

  it('acts only when auto-play is on and the world is running', () => {
    expect(shouldVirtualPlayerAct(false, onTheHour, null)).toBe(false);
    expect(shouldVirtualPlayerAct(true, { ...onTheHour, paused: true }, null)).toBe(false);
    expect(shouldVirtualPlayerAct(true, onTheHour, null)).toBe(true);
  });

  it('acts at most once per in-game hour', () => {
    expect(shouldVirtualPlayerAct(true, { paused: false, tick: 0 }, null)).toBe(true);
    expect(shouldVirtualPlayerAct(true, { paused: false, tick: 1 }, null)).toBe(false);
    expect(shouldVirtualPlayerAct(true, { paused: false, tick: 2 }, null)).toBe(false);
    expect(shouldVirtualPlayerAct(true, { paused: false, tick: TICKS_PER_HOUR }, null)).toBe(true);
    // A re-render of the same tick must not double-fire the hour.
    expect(shouldVirtualPlayerAct(true, { paused: false, tick: TICKS_PER_HOUR }, TICKS_PER_HOUR)).toBe(false);
    // …but the next hour is free again.
    expect(shouldVirtualPlayerAct(true, { paused: false, tick: TICKS_PER_HOUR * 2 }, TICKS_PER_HOUR)).toBe(true);
  });

  it('keeps opening hour after hour on a world the loop mutates in place', () => {
    // The game loop mutates one `WorldState` object, so the act effect keys on `world.tick` and
    // `world.paused` as well; the gate must reopen on every in-game hour of a stable object.
    const world = { paused: false, tick: TICKS_PER_HOUR * 4 };
    const sameObject = world;
    let lastActedTick: number | null = null;
    const actedOn: number[] = [];

    for (let step = 0; step < TICKS_PER_HOUR * 3; step++) {
      if (shouldVirtualPlayerAct(true, world, lastActedTick)) {
        actedOn.push(world.tick);
        lastActedTick = world.tick;
      }
      world.tick += 1;
    }

    expect(world).toBe(sameObject);
    expect(actedOn).toEqual([TICKS_PER_HOUR * 4, TICKS_PER_HOUR * 5, TICKS_PER_HOUR * 6]);
  });
});

describe('virtual player status line', () => {
  it('says why an enabled bot is idle instead of falling silent', () => {
    expect(virtualPlayerStatusText(true, null, false)).toBe('waiting for the next in-game hour');
    expect(virtualPlayerStatusText(true, null, true)).toBe('paused — the world is not advancing');
  });

  it('prefers the latest act reason and is null while auto-play is off', () => {
    expect(virtualPlayerStatusText(true, 'build a House', true)).toBe('build a House');
    expect(virtualPlayerStatusText(false, 'build a House', false)).toBe(null);
    expect(virtualPlayerStatusText(false, null, false)).toBe(null);
  });
});
