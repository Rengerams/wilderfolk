/**
 * Trade-route rewards name every non-zero resource: `resourceTypes.formatResourceAmounts` formats the
 * received map, so no shipped route advertises a zero or missing reward.
 */
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import TradeRoutesPanel from '../src/components/TradeRoutesPanel';
import { initGame } from '../src/game/worldGen';
import { human } from '../src/test/factories';
import { rebuildEntityByIdMap } from '../src/game/entityIndex';
import { formatResourceAmount, formatResourceAmounts } from '../src/game/resourceTypes';
import { initTradeRoutes } from '../src/game/economy';

describe('trade-route rewards are rendered from the owner', () => {
  it('names every non-zero resource, not just gold or stone', () => {
    expect(formatResourceAmounts({ wood: 60, stone: 0, gold: 0 })).toBe(formatResourceAmount('wood', 60));
    expect(formatResourceAmounts({ food: 60, gold: 0 })).toBe(formatResourceAmount('food', 60));
    expect(formatResourceAmounts({ iron: 15 })).toBe(formatResourceAmount('iron', 15));
    expect(formatResourceAmounts({ food: 40, gold: 10 })).toBe(
      `${formatResourceAmount('food', 40)} · ${formatResourceAmount('gold', 10)}`,
    );
    expect(formatResourceAmounts({})).toBe('');
  });

  it('leaves no shipped route advertising a zero reward', () => {
    const routes = initTradeRoutes();
    expect(routes.length, 'fixture premise: the game ships trade routes').toBeGreaterThan(0);
    for (const [index, route] of routes.entries()) {
      const text = formatResourceAmounts(route.resourcesReceived);
      expect(text, `route ${index} advertises nothing`).not.toBe('');
      expect(text, `route ${index} still renders a zero amount`).not.toMatch(/(^|· )0 /);
    }
  });
});

// Every shipped route must also advertise its actual export cost.
 it('formats all shipped export costs without zero quantities', () => {
  for (const route of initTradeRoutes()) {
    const text = formatResourceAmounts(route.resourcesGiven);
    expect(text).not.toBe('');
    expect(text).not.toMatch(/(^|· )0 /);
  }
});

it('shows a live route leg but not the leg of an unrelated entity named by a stale carrier ID', () => {
  const state = initGame({ seed: 4242, skipTerrain: true });
  const unrelated = human(9001, { groupId: 'trade_3' });
  state.entities = [unrelated];
  state.tradeRoutes = initTradeRoutes();
  const trade = state.tradeRoutes.find(r => r.id === 'trade_3')!;
  Object.assign(trade, { active: true, caravanCarrierId: unrelated.id, caravanLeg: 'inbound', caravansCompleted: 2 });
  rebuildEntityByIdMap(state);

  const first = renderToStaticMarkup(createElement(TradeRoutesPanel, { state, onEstablishTradeRoute: () => {} }));
  expect(first).toContain('Trips completed: 2');
  expect(first).not.toContain('Merchant en route');

  unrelated.faction = 'trade_caravan';
  const second = renderToStaticMarkup(createElement(TradeRoutesPanel, { state, onEstablishTradeRoute: () => {} }));
  expect(second).toContain('Merchant en route (returning)');
});
