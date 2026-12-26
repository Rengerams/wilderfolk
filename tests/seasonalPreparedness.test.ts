import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { collectSeasonalPreparedness } from '../src/game/seasonalPreparedness';
import { tickWinterHeating } from '../src/game/dailyBuildingEconomy';
import { EntityType, MapSize } from '../src/game/gameTypes';
import { initGame } from '../src/game/worldGen';
import type { Entity, WorldState } from '../src/game/gameTypes';
import { TICKS_PER_DAY } from '../src/game/dayCycleClock';
import NatureTabPanel from '../src/components/tabPanels/NatureTabPanel';

function preparedWorld(day: number): WorldState {
  const entities = Array.from({ length: 6 }, (_, id) => ({ id, alive: true, type: EntityType.Human } as Entity));
  entities.push({ id: 8, alive: true, type: EntityType.Human, faction: 'trade_caravan' } as Entity);
  return {
    ...initGame({ villageName: 'WinterVale', size: MapSize.Medium, seed: 729 }),
    entities,
    buildings: [],
    tick: day * TICKS_PER_DAY,
    resources: { food: 100, wood: 180, stone: 3, iron: 2, gold: 4 },
    storageMax: { food: 1000, wood: 200, stone: 100, iron: 100, gold: 100 },
    villageCanHeat: true,
    foodHistory: [1, 2, 3].map(offset => ({ day: day - (4 - offset), produced: { farms: 6 }, consumed: { meals: 10 } })),
  };
}

describe('seasonal preparedness', () => {
  it('projects winter costs and recent actual food flow without mutating state', () => {
    const state = preparedWorld(269);
    const before = JSON.stringify(state);
    const snapshot = collectSeasonalPreparedness(state);
    expect(snapshot).toMatchObject({ people: 6, daysUntilWinter: 1, heatingDays: 90, food: { perDay: 18, target: 126, gap: 26, recent: { days: 3, netPerDay: -4 } }, heating: { perDay: 2, target: 180, gap: 0 }, shelter: { homeless: 6 } });
    expect(snapshot.food.daysUntilCritical).toBe(85 / 4);
    expect(JSON.stringify(state)).toBe(before);
  });

  it('matches the actual midnight wood debit and excludes today from future heating', () => {
    const state = preparedWorld(270);
    const before = collectSeasonalPreparedness(state);
    tickWinterHeating(state, 6, true);
    const after = collectSeasonalPreparedness(state);
    expect(before.heating.stock - after.heating.stock).toBe(before.heating.perDay);
    expect(after.heatingDays).toBe(89);
    expect(after.heating.target).toBe(178);
    expect(after.heating.gap).toBe(0);
    state.tick = 359 * TICKS_PER_DAY;
    expect(collectSeasonalPreparedness(state).heatingDays).toBe(0);
  });

  it('renders actual reserves and unknown-history and unheated warnings', () => {
    const state = preparedWorld(271);
    state.foodHistory = [];
    state.resources.wood = 1;
    state.villageCanHeat = false;
    const html = renderToStaticMarkup(createElement(NatureTabPanel, { state }));
    expect(html).toContain('Seasonal preparedness');
    expect(html).toContain('Village unheated today');
    expect(html).toContain('Not enough contiguous completed days');
    expect(html).toContain('175.0 short');
  });
});
