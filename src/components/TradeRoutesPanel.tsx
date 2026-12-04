import type { WorldState } from '../game/gameTypes';
import {
  canEstablishTradeRoute, hasCompletedMarket, summarizeTradeRouteBlocks,
} from '../game/tradeCaravans';
import { formatResourceAmounts } from '../game/resourceTypes';

interface Props {
  state: WorldState;
  onEstablishTradeRoute: (routeId: string) => void;
  /** The Market inspector already names its building; the Progress view keeps the default title. */
  heading?: string;
}

/**
 * The one trade-route presentation. Progress → Trade and the Market inspector both render it, and
 * every eligibility/reason comes from the trade owner, so no second route list can drift from it.
 */
export default function TradeRoutesPanel({ state, onEstablishTradeRoute, heading = 'Trade Routes' }: Props) {
  const tradeBlocks = summarizeTradeRouteBlocks(state);
  return (
    <div className="rounded-xl bg-stone-700/50 p-3">
      <h3 className="mb-2 text-sm font-bold text-stone-300">{heading}</h3>
      <p className="mb-2 text-[13px] text-stone-300">Reputation: <strong className="text-emerald-400">{state.villageReputation}</strong> / 100</p>
      {!hasCompletedMarket(state) && (
        <p className="mb-2 text-[13px] text-amber-400">
          Build a completed Market before establishing long-range trade routes — the coin→materials
          routes below are exempt, so a colony with gold can still buy wood, stone or food.
        </p>
      )}

      {tradeBlocks.blocked.map((entry) => (
        <p key={entry.reason} className="mb-2 text-[13px] text-amber-400">
          ⚠️ {entry.count} route{entry.count === 1 ? '' : 's'} not open yet — {entry.reason}
        </p>
      ))}

      <div className="space-y-2">
        {state.tradeRoutes.map(route => {
          // Eligibility comes from the trade owner (`canEstablishTradeRoute`); it exempts the
          // coin→materials rescue routes from the Market requirement.
          const eligibility = canEstablishTradeRoute(state, route.id);
          const canEstablish = eligibility.ok;
          return (
            <div key={route.id} className={`rounded-lg border p-2 text-[13px] ${
              route.active ? 'border-emerald-500/30 bg-emerald-500/10' : 'border-stone-600 bg-stone-600/20'
            }`}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-stone-200">{route.targetName}</span>
                <span className={`text-right ${route.active ? 'text-emerald-400' : 'text-stone-400'}`}>
                  {/* An establishable inactive route shows "Ready to establish", never "Unavailable". */}
                  {route.active
                    ? 'Active'
                    : eligibility.ok
                      ? 'Ready to establish'
                      : eligibility.blockReason ?? 'Unavailable'}
                </span>
              </div>
              <p className="text-stone-300">
                Receive: +{formatResourceAmounts(route.resourcesReceived)} per round-trip
              </p>
              {route.active && (
                <p className="text-emerald-300/80">
                  {route.caravanCarrierId != null
                    ? `🚚 Merchant en route (${route.caravanLeg === 'inbound' ? 'returning' : route.caravanLeg === 'at_partner' ? 'at partner' : 'outbound'})`
                    : `Trips completed: ${route.caravansCompleted ?? 0}`}
                </p>
              )}
              {!route.active && (
                <button onClick={() => onEstablishTradeRoute(route.id)}
                  disabled={!canEstablish}
                  className={`mt-1 w-full rounded py-1 text-[13px] font-bold transition-all ${
                    canEstablish ? 'bg-emerald-600 text-white hover:bg-emerald-500' : 'bg-stone-600 text-stone-400 cursor-not-allowed'
                  }`}>
                  Establish Route
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
