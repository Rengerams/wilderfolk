import { describe, expect, it } from 'vitest';
import { initGame } from '../src/game/gameEngine';
import { EntityType, MapSize, type Entity } from '../src/game/gameTypes';
import { packRenderSoA } from '../src/game/simBuffers/packRenderSoA';
import { createRenderSoAReader } from '../src/game/simBuffers/renderSoAReader';
import { extractSimTickDelta, SIM_DELTA_PROTO } from '../src/game/simBuffers/simDelta';

describe('render roster and tick delta parity', () => {
  it('writes identical bytes when the authoritative alive roster is reused', () => {
    const world = initGame({ size: MapSize.Medium, seed: 91 });
    const alive = world.entities.filter((entity) => entity.alive);
    const original = packRenderSoA(world, undefined, 4);
    const reused = packRenderSoA(world, undefined, 4, undefined, alive);
    expect(reused.aliveCount).toBe(original.aliveCount);
    expect(reused.packedEntities.map((entity) => entity.id))
      .toEqual(original.packedEntities.map((entity) => entity.id));
    expect(new Uint8Array(reused.buffer)).toEqual(new Uint8Array(original.buffer));
  });

  it('preserves overflow priority and packed hunting slots with a reused lookup map', () => {
    const world = initGame({ size: MapSize.Medium, seed: 92 });
    const alive = world.entities.filter((entity) => entity.alive);
    expect(alive.length).toBeGreaterThan(2);
    const first = packRenderSoA(world, undefined, 2);
    const second = packRenderSoA(world, undefined, 2, undefined, alive);
    expect(first.overflow).toBe(true);
    expect(second.overflow).toBe(true);
    expect(second.packedEntities.map((entity) => entity.id))
      .toEqual(first.packedEntities.map((entity) => entity.id));
    expect(new Uint8Array(second.buffer)).toEqual(new Uint8Array(first.buffer));
  });

  it('preserves descending focus priority, roster ties, and hunt references across overflow and buffer reuse', () => {
    const world = initGame({ size: MapSize.Medium, seed: 94 });
    const template = world.entities[0]!;
    const make = (id: number, type: EntityType, focused = false, faction?: Entity['faction']): Entity => ({
      ...template, id, type, alive: true, x: focused ? 10 : 200, y: 10, faction, huntTargetId: undefined,
    });
    const alive = [
      make(10, EntityType.Grass, true), make(11, EntityType.Wolf),
      make(12, EntityType.Wolf, true), make(13, EntityType.Human, false, 'rival'),
      make(14, EntityType.Human), make(15, EntityType.Werewolf, true),
      make(16, EntityType.Human, true), make(17, EntityType.Deer, true),
      make(18, EntityType.Tree), make(19, EntityType.Tree, true),
      make(20, EntityType.Human, true, 'visitor'), make(21, EntityType.Human, false, 'trade_caravan'),
      make(22, EntityType.Rabbit), make(23, EntityType.Human),
    ];
    alive[6]!.huntTargetId = 15;
    alive[5]!.huntTargetId = 19;
    const focus = { minX: 0, maxX: 15, minY: 0, maxY: 15 };
    const expected = [16, 14, 15, 23, 20, 12, 13, 11, 17, 22, 19, 10, 18, 21];
    const packed = packRenderSoA(world, undefined, 7, focus, alive);
    expect(packed.packedEntities.map((entity) => entity.id)).toEqual(expected.slice(0, 7));
    const reader = createRenderSoAReader(packed.buffer)!;
    expect(reader.totalAliveCount()).toBe(14);
    expect(reader.huntTargetId(0)).toBe(15);
    expect(reader.huntTargetId(2)).toBeUndefined();

    const tieCut = packRenderSoA(world, packed.buffer, 2, focus, alive);
    expect(tieCut.packedEntities.map((entity) => entity.id)).toEqual([16, 14]);
    expect(createRenderSoAReader(tieCut.buffer)!.huntTargetId(0)).toBeUndefined();
    const noFocus = packRenderSoA(world, packed.buffer, 7, undefined, alive);
    expect(noFocus.packedEntities.map((entity) => entity.id)).toEqual([14, 16, 23, 15, 13, 20, 11]);
    const noOverflow = packRenderSoA(world, packed.buffer, 7, focus, alive.slice(0, 3));
    expect(noOverflow.packedEntities.map((entity) => entity.id)).toEqual([10, 11, 12]);
    expect(createRenderSoAReader(noOverflow.buffer)!.hasOverflow()).toBe(false);
    expect(alive.map((entity) => entity.id)).toEqual(Array.from({ length: 14 }, (_, i) => i + 10));
  });

  it('sends the authoritative alive snapshot but not a duplicate catalogue', () => {
    const world = initGame({ size: MapSize.Medium, seed: 93 });
    const alive = world.entities.filter((entity) => entity.alive);
    const delta = extractSimTickDelta(world, alive, { cloneMode: 'transfer' });
    expect(delta.proto).toBe(SIM_DELTA_PROTO);
    expect(delta.aliveEntities).toBe(alive);
    expect('catalogEntities' in delta).toBe(false);
  });
});
