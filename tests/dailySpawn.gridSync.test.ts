import { tickAtDailyPhase } from '../src/game/dayCycleClock';
/**
 * Daily-layer spawns must route through `pushNewEntity`, or they stay invisible to the spatial grids
 * for the tick; the yearly world-event case remains red until its lane migrates.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EntityType, MapSize, TerrainType } from '../src/game/gameTypes';
import type { Entity, WorldState } from '../src/game/gameTypes';
import type { TickContext } from '../src/game/simulation/simulationTypes';
import { EntitySpatialGrid, GRASS_CELL_SIZE, isGrassGridEntity, isTreeGridEntity } from '../src/game/spatialGrid';
import { createEntity } from '../src/game/entityFactory';
import { gameTick, initGame } from '../src/game/gameEngine';
import { replenishDepletedWildlife } from '../src/game/worldGen';
import { HERD_BASE_SIZE, migrationArrivalDay, tickMigration } from '../src/game/migration';
import { DAYS_PER_YEAR, TICKS_PER_DAY } from '../src/game/dayCycle';
import { resetSimRng, setSimSeed } from '../src/game/simRng';
import { markGrassDead, pushNewEntity } from '../src/game/simulation/simulationEntities';
import { rebakeTerrainGrids, setTileOverride } from '../src/game/terrain/terrainGrid';

const WIDTH = 1200;
const HEIGHT = 900;
/** Seed whose first `migration` draw picks a herd edge on this fixture. */
const HERD_SEED = 7;
/** Known-good first candidate for the yearly-event search below (kept first so the search is cheap). */
const WORLD_EVENT_SEED_CANDIDATES = [3];
const WORLD_EVENT_SEED_LIMIT = 40;

afterEach(() => {
  resetSimRng();
});

/** The membership assertion `tests/dailyImmigration.gridSync.test.ts` uses. */
function gridContains(grid: EntitySpatialGrid, entity: Entity): boolean {
  const found: number[] = [];
  grid.forEachInRadius(entity.x, entity.y, 8, (candidate) => { found.push(candidate.id); });
  return found.includes(entity.id);
}

function missingFromGrid(grid: EntitySpatialGrid | undefined, entities: Entity[]): string[] {
  return entities
    .filter((entity) => !grid || !gridContains(grid, entity))
    .map((entity) => `${entity.type}#${entity.id}${grid ? '' : ' (no grid)'}`);
}

function ids(list: Entity[]): number[] {
  return list.map((entity) => entity.id).sort((a, b) => a - b);
}

/**
 * Minimal daily-layer fixture: `state.entities` and `allAlive` are the same array, and the absent
 * `worldMap` makes every herd edge position passable.
 */
function herdFixture(): {
  state: WorldState;
  ctx: TickContext;
  allAlive: Entity[];
  mobileGrid: EntitySpatialGrid;
} {
  const allAlive: Entity[] = [];
  const state = {
    entities: allAlive,
    tick: 0,
    year: 0,
    dayInYear: 0,
    width: WIDTH,
    height: HEIGHT,
    nextEntityId: 100,
    eventLog: [],
    notifications: [],
    bigNews: [],
    floatingTexts: [],
    nextFloatingTextId: 1,
    storyFlags: {},
    pendingStoryEvents: [],
    resources: {},
  } as unknown as WorldState;

  const mobileGrid = new EntitySpatialGrid(WIDTH, HEIGHT, 128);
  const ctx = {
    width: WIDTH,
    height: HEIGHT,
    newEntities: [],
    entityById: new Map<number, Entity>(),
    mobileGrid,
  } as unknown as TickContext;

  return { state, ctx, allAlive, mobileGrid };
}

/** One real tick forced onto the yearly world-event roll (year 2, even, not rolled yet). */
function tickWithYearlyWorldEvent(seed: number): { world: WorldState; before: Set<number> } {
  setSimSeed(seed);
  const world = initGame({ size: MapSize.Medium, seed });
  setSimSeed(seed);
  // `gameTick` derives `dayInYear` from the tick and only advances `year` on a day-0 rollover, so
  // both are set directly: day 500 of year 2 is a plain daily tick that still owes its yearly event.
  world.tick = tickAtDailyPhase(500, 'worldEvents') - 1;
  world.year = 2;
  world.dayInYear = DAYS_PER_YEAR / 2 - 40;
  world.lastEventYear = 0;
  // Keep the unrelated first-week visitor from claiming `activeEvent` on this synthetic day.

  const before = new Set(world.entities.map((entity) => entity.id));
  gameTick(world);
  return { world, before };
}

describe('daily spawns and the spatial grids (S-1/S-2)', () => {
  it('skips proven stationary reconciliation and refreshes a same-count replacement and moved tree', () => {
    const world = initGame({ size: MapSize.Medium, seed: 33 });
    world.paused = false;
    gameTick(world);
    const treeGrid = world.treeGrid!;
    expect(treeGrid).toBeInstanceOf(EntitySpatialGrid);
    const trees = world.entities.filter(isTreeGridEntity);
    expect(trees.length).toBeGreaterThan(1);
    const original = trees[0];
    const moved = trees[1];
    const reconcile = vi.spyOn(treeGrid, 'reconcile');
    gameTick(world);
    expect(world.treeGrid).toBe(treeGrid);
    expect(reconcile).not.toHaveBeenCalled();
    const replacement = { ...original };
    world.entities = world.entities.map(entity => entity.id === original.id ? replacement : entity);
    moved.x = moved.x < world.width / 2 ? world.width - 1 : 1;
    gameTick(world);
    expect(world.treeGrid).toBe(treeGrid);
    expect(reconcile).toHaveBeenCalledTimes(1);
    expect(treeGrid.hasCurrentMember(replacement)).toBe(true);
    expect(treeGrid.hasCurrentMember(original)).toBe(false);
    expect(world.entityById?.get(original.id)).toBe(replacement);
    expect(world.entityByType?.[EntityType.Tree]).toContain(replacement);
    expect(treeGrid.hasCurrentMember(moved)).toBe(true);
    expect(treeGrid.validateInvariant(world.entities, isTreeGridEntity)).toEqual([]);
    reconcile.mockRestore();
  });

  it('retires grass from the live index and its bucket immediately, without reconciliation', () => {
    const { state, ctx } = herdFixture();
    const grid = new EntitySpatialGrid<Entity>(WIDTH, HEIGHT, GRASS_CELL_SIZE);
    ctx.grassGrid = grid;
    const grass = createEntity(EntityType.Grass, 20, 20, state.nextEntityId++);
    const survivor = createEntity(EntityType.Grass, 22, 20, state.nextEntityId++);
    pushNewEntity(state, ctx, grass);
    pushNewEntity(state, ctx, survivor);
    expect(grid.validateInvariant([grass, survivor], isGrassGridEntity)).toEqual([]);
    markGrassDead(ctx, grass);
    markGrassDead(ctx, grass);
    expect(grass.alive).toBe(false);
    expect(ctx.entityById.has(grass.id)).toBe(false);
    expect(grid.validateInvariant([survivor], isGrassGridEntity)).toEqual([]);
    expect(gridContains(grid, survivor)).toBe(true);
    expect(gridContains(grid, grass)).toBe(false);
  });

  it('S-1b: every autumn-herd deer reaches mobileGrid and ctx.newEntities in its arrival tick', () => {
    const { state, ctx, allAlive, mobileGrid } = herdFixture();

    setSimSeed(HERD_SEED);
    // The run seed is the one authority for the arrival day (a save can adopt a new seed).
    const arrivalDay = migrationArrivalDay(HERD_SEED, DAYS_PER_YEAR);
    state.tick = arrivalDay * TICKS_PER_DAY;
    state.dayInYear = arrivalDay % DAYS_PER_YEAR;

    tickMigration(state, allAlive, ctx);

    const herd = state.entities.filter(
      (entity) => entity.type === EntityType.Deer && entity.migrationTag === state.year,
    );
    expect(herd.length).toBe(HERD_BASE_SIZE);

    expect(missingFromGrid(mobileGrid, herd)).toEqual([]);
    expect(herd.filter((deer) => !ctx.newEntities.includes(deer)).map((deer) => deer.id)).toEqual([]);
  });

  it('S-2: every emergency grass patch reaches the onSpawn hook and ctx.newEntities', () => {
    const world = initGame({ size: MapSize.Medium, seed: 33 });
    // All-grassland overrides so all seven patch centres can place; the depleted grass count and
    // healthy prey base make the replenisher take the emergency-grass branch only.
    if (world.worldMap) {
      const map = world.worldMap;
      for (let ty = 0; ty < map.height; ty++) {
        for (let tx = 0; tx < map.width; tx++) {
          setTileOverride(map, tx, ty, {
            type: TerrainType.Grassland, elevation: 30, moisture: 50, variation: 0,
          });
        }
      }
      rebakeTerrainGrids(map, { startTx: 0, endTx: map.width - 1, startTy: 0, endTy: map.height - 1 });
    }
    world.wildlifeCounts = {
      ...world.wildlifeCounts,
      grass: 0,
      rabbits: 60,
      deer: 25,
      foxes: 20,
      wolves: 10,
    };

    const before = new Set(world.entities.map((entity) => entity.id));
    const hooked: Entity[] = [];
    const ctx = {
      newEntities: [],
      entityById: new Map<number, Entity>(),
    } as unknown as TickContext;

    // The production wiring from `dailyWorldEvents`: the hook is `pushNewEntity`.
    const changed = replenishDepletedWildlife(world, (entity) => {
      hooked.push(entity);
      pushNewEntity(world, ctx, entity);
    });

    expect(changed).toBe(true);

    const spawnedGrass = world.entities.filter(
      (entity) => entity.type === EntityType.Grass && !before.has(entity.id),
    );
    expect(spawnedGrass.length).toBeGreaterThan(0);

    expect(ids(hooked.filter((entity) => entity.type === EntityType.Grass))).toEqual(ids(spawnedGrass));
    expect(ids(ctx.newEntities.filter((entity) => entity.type === EntityType.Grass))).toEqual(ids(spawnedGrass));
  });

  it('S-1a: yearly world-event spawns reach the spatial grids (groupEvents lane)', () => {
    let fixture: { world: WorldState; before: Set<number> } | undefined;
    let eventId = '';
    const candidates = [
      ...WORLD_EVENT_SEED_CANDIDATES,
      ...Array.from({ length: WORLD_EVENT_SEED_LIMIT }, (_, index) => index + 1),
    ];

    for (const seed of candidates) {
      const candidate = tickWithYearlyWorldEvent(seed);
      const id = candidate.world.activeEvent?.id ?? '';
      if (id.startsWith('wolf_migration') || id.startsWith('nature_boom') || id.startsWith('deer_migration')) {
        fixture = candidate;
        eventId = id;
        break;
      }
    }

    if (!fixture) {
      throw new Error('fixture: no seed rolled a spawn-bearing yearly world event');
    }
    const { world, before } = fixture;
    const spawned = world.entities.filter((entity) => !before.has(entity.id));

    if (eventId.startsWith('wolf_migration')) {
      const wolves = spawned.filter((entity) => entity.type === EntityType.Wolf);
      expect(wolves.length).toBeGreaterThan(0);
      expect(missingFromGrid(world.mobileGrid, wolves)).toEqual([]);
      return;
    }

    if (eventId.startsWith('deer_migration')) {
      const deer = spawned.filter((entity) => entity.type === EntityType.Deer);
      expect(deer.length).toBeGreaterThan(0);
      expect(missingFromGrid(world.mobileGrid, deer)).toEqual([]);
      return;
    }

    const trees = spawned.filter((entity) => entity.type === EntityType.Tree);
    const grass = spawned.filter((entity) => entity.type === EntityType.Grass);
    expect(trees.length + grass.length).toBeGreaterThan(0);
    expect(missingFromGrid(world.grassGrid, grass)).toEqual([]);
    expect(missingFromGrid(world.treeGrid, trees)).toEqual([]);
  }, 120_000);
});
