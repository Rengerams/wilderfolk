/**
 * The daily council: a read-only floating window (via `GameWindow`) over the still-visible map.
 * Surfaces resources, food sources, population/wildlife trends and per-settler work.
 */
import { useDeferredValue, useMemo, useState } from 'react';
import type { WorldState } from '../../game/gameTypes';
import {
  collectDashboard, explainSettler, explainDashboardBuilding, filterDashboardSettlers, filterDashboardBuildings,
  previewVacancyCandidates, previewCommuteWithoutBuilding, previewCommutesWithoutBuildings, collectBuildingHiringRoster, collectCouncilHistory,
  type DashboardData, type DashboardSettlerFilter, type DashboardBuildingFilter,
} from '../../game/dashboardData';
import { previewRepairBuildings, previewCouncilDemolition, MAX_COUNCIL_DEMOLITIONS } from '../../game/buildingMaintenanceActions';
import { previewTradePolicyRoundTrips } from '../../game/tradeCaravans';
import { resourceFillPercent } from '../../game/resourceUtils';
import { displayYear } from '../../game/dayCycleClock';
import { ECONOMY_SOURCE_LABELS } from '../../game/economyLedger';
import { useOverlayKeyboard } from '../../hooks/useOverlayKeyboard';
import { citizenGivenName } from '../../game/citizenId';
import { getEventLogFilterLabel } from '../../game/eventLogFilters';
import type { GameEventLog } from '../../game/gameTypes';
import type { LogSubTab } from '../../hooks/useGameShellState';
import GameWindow from '../GameWindow';

/** Food-source labels come from the ledger's own map; see `ECONOMY_SOURCE_LABELS`. */
function sourceLabel(key: string): string {
  return ECONOMY_SOURCE_LABELS[key] ?? key;
}

const STATUS_STYLE: Record<string, string> = {
  working: 'text-emerald-300',
  'at school': 'text-sky-300',
  'going to school': 'text-cyan-300',
  'school off-hours': 'text-stone-300',
  'no school place': 'text-amber-300',
  'too young for school': 'text-stone-400',
  idle: 'text-stone-400',
  'in-prison': 'text-rose-300',
  sleeping: 'text-stone-300',
  'walking-to-work': 'text-cyan-300',
};

/** Where a concern's "Go" button should take the player. */
type ConcernNav = 'farm' | 'house' | 'village' | 'nature' | 'frontier';

interface ConcernLogNav {
  subTab: LogSubTab;
  filter: GameEventLog['type'];
}

/**
 * Concerns whose history the log already holds, so the concern can hand the player the exact category.
 * A concern with no matching category keeps its single "Go" button.
 */
const CONCERN_LOG_NAV: Record<string, ConcernLogNav | undefined> = {
  raid: { subTab: 'combat', filter: 'combat' },
  diplomacy: { subTab: 'combat', filter: 'combat' },
  howler: { subTab: 'chronicle', filter: 'event' },
};

const CONCERN_NAV: Record<string, ConcernNav | undefined> = {
  famine: 'farm',
  low_food: 'farm',
  homeless: 'house',
  idle: 'village',
  howler: 'village',
  wolves: 'frontier',
  ecology: 'nature',
  ecology_soft: 'nature',
  valley: 'nature',
  raid: 'frontier',
  diplomacy: 'frontier',
};

/** The dashboard's tabbed panels, in order — labels stay explicit rather than derived from the keys. */
type DashboardTab = 'settlers' | 'buildings' | 'trend' | 'history' | 'policy';

const DASHBOARD_TABS: ReadonlyArray<{ id: DashboardTab; label: string }> = [
  { id: 'settlers', label: 'Settlers & work' },
  { id: 'buildings', label: 'Buildings' },
  { id: 'trend', label: 'Population & wildlife' },
  { id: 'history', label: 'Decision history' },
  { id: 'policy', label: 'Trade policy' },
];

interface SeriesDef {
  key: 'humans' | 'deer' | 'rabbits' | 'wolves' | 'foxes';
  color: string;
  label: string;
}

const SERIES: SeriesDef[] = [
  { key: 'humans', color: '#fbbf24', label: 'Settlers' },
  { key: 'deer', color: '#34d399', label: 'Deer' },
  { key: 'rabbits', color: '#e5e7eb', label: 'Rabbits' },
  { key: 'wolves', color: '#f87171', label: 'Wolves' },
  { key: 'foxes', color: '#fb923c', label: 'Foxes' },
];

const W = 720;
const H = 236;
const PAD = { top: 12, right: 14, bottom: 42, left: 46 };
const INNER_W = W - PAD.left - PAD.right;
const INNER_H = H - PAD.top - PAD.bottom;
const X_TICK_COUNT = 5;
const X_LABEL_Y = H - 14;

/** Horizontal position of one sample in a chart's data. */
function chartX(index: number, count: number): number {
  return PAD.left + (count <= 1 ? 0 : (index / (count - 1)) * INNER_W);
}

/** Vertical position of a value inside the shared plot area. */
function chartY(value: number, max: number): number {
  return PAD.top + INNER_H - (value / max) * INNER_H;
}

/** Round the top of the scale to four equal steps so the gridline labels stay readable. */
function chartMax(value: number): number {
  return Math.max(4, Math.ceil(value / 4) * 4);
}

/** Up to five evenly spread sample indexes, always including the first and last day. */
function xTickIndices(count: number): number[] {
  if (count <= 1) return [0];
  const tickCount = Math.min(X_TICK_COUNT, count);
  const indexes = new Set<number>();
  for (let tick = 0; tick < tickCount; tick++) {
    indexes.add(Math.round((tick / (tickCount - 1)) * (count - 1)));
  }
  return [...indexes];
}

/** Five labelled horizontal gridlines shared by both charts; {@link ChartXAxis} adds the day axis. */
function ChartGrid({ max }: { max: number }) {
  return (
    <>
      {Array.from({ length: 5 }, (_, g) => {
        const gy = PAD.top + (g / 4) * INNER_H;
        const label = Math.round(max - (g / 4) * max);
        return (
          <g key={g}>
            <line x1={PAD.left} y1={gy} x2={W - PAD.right} y2={gy} stroke="#44403c" strokeWidth={1} />
            <text x={PAD.left - 6} y={gy + 3} textAnchor="end" fontSize={10} fill="#a8a29e">
              {label}
            </text>
          </g>
        );
      })}
    </>
  );
}

/** Day labels along the x-axis, so a point can be read as a calendar day rather than a mystery column. */
function ChartXAxis({ days }: { days: ReadonlyArray<{ day: number }> }) {
  if (days.length === 0) return null;
  const indices = xTickIndices(days.length);
  return (
    <>
      <line
        x1={PAD.left}
        y1={PAD.top + INNER_H}
        x2={W - PAD.right}
        y2={PAD.top + INNER_H}
        stroke="#57534e"
        strokeWidth={1}
      />
      {indices.map((index) => {
        const cx = chartX(index, days.length);
        const anchor = index === 0 ? 'start' : index === days.length - 1 ? 'end' : 'middle';
        return (
          <g key={`day-${index}-${days[index]!.day}`}>
            <line
              x1={cx}
              y1={PAD.top + INNER_H}
              x2={cx}
              y2={PAD.top + INNER_H + 4}
              stroke="#78716c"
              strokeWidth={1}
            />
            <text x={cx} y={X_LABEL_Y} textAnchor={anchor} fontSize={10} fill="#a8a29e">
              Day {days[index]!.day}
            </text>
          </g>
        );
      })}
    </>
  );
}

function LineChart({ data }: { data: DashboardData['history'] }) {
  if (data.length < 2) {
    return (
      <p className="py-10 text-center text-xs text-stone-500">
        Not enough history yet — keep playing a few more days to see the trend.
      </p>
    );
  }
  const max = chartMax(Math.max(1, ...data.flatMap((d) => SERIES.map((s) => d[s.key]))));

  return (
    <div>
      <svg
        width="100%"
        viewBox={`0 0 ${W} ${H}`}
        className="block h-56 w-full"
        role="img"
        aria-label="Population and wildlife trend by day"
      >
        <ChartGrid max={max} />
        <ChartXAxis days={data} />
        {SERIES.map((s) => {
          const pts = data
            .map((d, i) => `${chartX(i, data.length).toFixed(1)},${chartY(d[s.key], max).toFixed(1)}`)
            .join(' ');
          return <polyline key={s.key} points={pts} fill="none" stroke={s.color} strokeWidth={2} />;
        })}
        {SERIES.map((s) => (
          <circle
            key={`dot_${s.key}`}
            cx={chartX(data.length - 1, data.length)}
            cy={chartY(data[data.length - 1][s.key], max)}
            r={3}
            fill={s.color}
          />
        ))}
      </svg>
      {/* Legend: one labelled swatch per series, so colour is never the only meaning. */}
      <div className="mt-2 flex flex-wrap gap-2 text-[10px] text-stone-400">
        {SERIES.map((s) => (
          <span key={s.key} style={{ color: s.color }}>● {s.label}</span>
        ))}
      </div>
    </div>
  );
}

function ResourceBars({ data }: { data: DashboardData }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
      {data.resources.map((r) => {
        const pct = resourceFillPercent(r);
        return (
          <div key={r.key} className="rounded-lg border border-stone-700/70 bg-stone-900/60 p-2">
            <div className="flex items-baseline justify-between text-[11px]">
              <span className="font-semibold text-stone-200">{r.label}</span>
              <span className="text-stone-400">
                {Math.floor(r.amount)}
                {r.cap > 0 ? ` / ${Math.floor(r.cap)}` : ''}
              </span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded bg-stone-800">
              <div
                className={`h-full rounded ${
                  r.key === 'food' ? 'bg-emerald-500' : r.key === 'gold' ? 'bg-amber-400' : 'bg-sky-500'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function SettlersTable({
  rows,
  selectedId,
  onSelect,
}: {
  rows: DashboardData['settlers'];
  selectedId?: number | null;
  onSelect?: (id: number) => void;
}) {
  if (rows.length === 0) return <p className="text-xs text-stone-500">No matching settlers.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-stone-700 text-stone-400">
            <th className="py-1 pr-2 font-medium">Settler</th>
            <th className="py-1 pr-2 font-medium">Role</th>
            <th className="py-1 pr-2 font-medium">Work hrs</th>
            <th className="py-1 pr-2 font-medium">Stamina</th>
            <th className="py-1 pr-2 font-medium">Status</th>
            <th className="py-1 font-medium">Flags</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => (
            <tr
              key={s.id}
              onClick={onSelect ? () => onSelect(s.id) : undefined}
              // Click and keyboard both open "Why this settler…"; `role`/`tabIndex` plus an
              // explicit label keep the row reachable and named for assistive tech.
              role={onSelect ? 'button' : undefined}
              tabIndex={onSelect ? 0 : undefined}
              aria-label={onSelect ? `Settler ${citizenGivenName(s)} — open details` : undefined}
              onKeyDown={
                onSelect
                  ? (event) => {
                      if (event.key !== 'Enter' && event.key !== ' ') return;
                      event.preventDefault();
                      onSelect(s.id);
                    }
                  : undefined
              }
              className={`border-b border-stone-800/70 ${
                onSelect ? 'cursor-pointer hover:bg-stone-800/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400/70' : ''
              } ${selectedId === s.id ? 'bg-stone-800/70' : ''}`}
            >
              <td className="py-1 pr-2 text-stone-100">{citizenGivenName(s)}</td>
              <td className="py-1 pr-2 capitalize text-sky-200">{s.role}</td>
              <td className="py-1 pr-2 text-stone-300">{s.hoursToday}h</td>
              <td className="py-1 pr-2 text-stone-300">{s.staminaPct}%</td>
              <td className={`py-1 ${STATUS_STYLE[s.status] ?? 'text-stone-400'}`}>
                {s.juvenile ? s.status : s.workReason.label}
              </td>
              <td className="py-1">
                {s.juvenile && (
                  <span className="mr-1 rounded bg-stone-800 px-1 py-0.5 text-[9px] text-sky-300" title="Child — too young to take a job">
                    child
                  </span>
                )}
                {s.noWork && !s.juvenile && (
                  <span className="mr-1 rounded bg-stone-800 px-1 py-0.5 text-[9px] text-amber-300" title="No workplace assigned">
                    no job
                  </span>
                )}
                {s.noHome && (
                  <span className="rounded bg-stone-800 px-1 py-0.5 text-[9px] text-rose-300" title="No home assigned">
                    no home
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BuildingsTable({
  rows, selectedId, repairOrder, removalIds, onSelect, onToggleRepair, onPrioritize, onToggleRemoval,
}: {
  rows: DashboardData['buildings'];
  selectedId: number | null;
  repairOrder: ReadonlyMap<number, number>;
  removalIds: ReadonlySet<number>;
  onToggleRemoval: (id: number) => void;
  onSelect: (id: number) => void;
  onToggleRepair: (id: number) => void;
  onPrioritize: (id: number) => void;
}) {
  if (rows.length === 0) return <p className="text-xs text-stone-500">No matching buildings.</p>;
  return (
    <div className="max-h-72 overflow-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-stone-700 text-stone-400">
            <th className="py-1 pr-1 font-medium">Repair</th>
            <th className="py-1 pr-1 font-medium">Plan removal</th>
            <th className="py-1 pr-2 font-medium">Building</th>
            <th className="py-1 pr-2 font-medium">Type #</th>
            <th className="py-1 pr-2 font-medium">ID</th>
            <th className="py-1 pr-2 font-medium">Level</th>
            <th className="py-1 pr-2 font-medium">Status</th>
            <th className="py-1 pr-2 font-medium">Condition</th>
            <th className="py-1 font-medium">Workers / beds</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((b) => {
            const priority = repairOrder.get(b.id);
            return (
              <tr key={b.id} className={`border-b border-stone-800/70 ${selectedId === b.id ? 'bg-stone-800/70' : ''}`}>
                <td className="py-1 pr-1">
                  {b.repairNeeded && (
                    <span className="flex items-center gap-1">
                      <input type="checkbox" checked={priority !== undefined}
                        aria-label={`Select ${b.label} #${b.id} for repair`} onChange={() => onToggleRepair(b.id)} />
                      {priority !== undefined && (
                        <button type="button" onClick={() => onPrioritize(b.id)}
                          title="Move to first repair priority" aria-label={`Prioritize ${b.label} #${b.id}`}
                          className="rounded bg-stone-700 px-1 text-[10px] text-stone-200">{priority} ↑</button>
                      )}
                    </span>
                  )}
                </td>
                <td className="py-1 pr-1">
                  <input type="checkbox" aria-label={`Select ${b.label} #${b.id} for removal`} checked={removalIds.has(b.id)}
                    disabled={!removalIds.has(b.id) && removalIds.size >= MAX_COUNCIL_DEMOLITIONS} onChange={() => onToggleRemoval(b.id)} />
                </td>
                <td className="py-1 pr-2">
                  <button type="button" onClick={() => onSelect(b.id)}
                    aria-pressed={selectedId === b.id} className="text-left text-sky-200 hover:underline">
                    {b.label}
                  </button>
                </td>
                <td className="py-1 pr-2 tabular-nums text-sky-200">{b.typeCode}</td>
                <td className="py-1 pr-2 tabular-nums text-stone-300">#{b.id}</td>
                <td className="py-1 pr-2 tabular-nums text-stone-300">{b.level}</td>
                <td className={`py-1 pr-2 ${b.completed ? 'text-emerald-300' : 'text-amber-300'}`}>
                  {b.completed ? 'built' : `${b.progressPct}% built`}
                </td>
                <td className={`py-1 pr-2 ${b.repairNeeded ? 'text-amber-300' : 'text-stone-300'}`}>{b.healthPct == null ? '—' : `${b.healthPct}%`}</td>
                <td className="py-1 tabular-nums text-stone-300">{b.slots ? `${b.slots.used}/${b.slots.cap}` : '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

const DASHBOARD_PAGE_SIZE = 50;

function DashboardPager({ page, total, onPage }: { page: number; total: number; onPage: (page: number) => void }) {
  const maxPage = Math.max(0, Math.ceil(total / DASHBOARD_PAGE_SIZE) - 1);
  return (
    <div className="my-1 flex items-center justify-between gap-2 text-[11px] text-stone-300">
      <button type="button" disabled={page === 0} onClick={() => onPage(page - 1)}
        className="rounded bg-stone-800 px-2 py-0.5 disabled:opacity-40">Previous</button>
      <span>{total ? page * DASHBOARD_PAGE_SIZE + 1 : 0}–{Math.min(total, (page + 1) * DASHBOARD_PAGE_SIZE)} of {total}</span>
      <button type="button" disabled={page >= maxPage} onClick={() => onPage(page + 1)}
        className="rounded bg-stone-800 px-2 py-0.5 disabled:opacity-40">Next</button>
    </div>
  );
}


function CouncilHistory({ state, data }: { state: WorldState; data: DashboardData }) {
  const rows = collectCouncilHistory(state, data);
  if (!rows.length) return <p className="text-xs text-stone-400">No finished-day observations yet. Old saves gain duty explanations only as the colony plays.</p>;
  return (
    <div className="space-y-2 text-xs text-stone-300">
      <p>Historical snapshots from retained settler attendance, food ledger and Chronicle. Coverage can be partial; events are context, not proof of why production changed.</p>
      {rows.map(row => (
        <section key={row.day} className="space-y-1 rounded border border-stone-700/60 p-2">
          <h4 className="font-bold text-sky-200">Calendar day {row.day}</h4>
          <p>Work ({row.people} retained settlers): {row.duty}</p>
          <p>Food: {row.food}</p>
          <p>{row.eventCount} retained Chronicle events; latest five:</p>
          {row.events.map(event => <div key={event.id} className="text-stone-400">{event.type}: {event.text}</div>)}
        </section>
      ))}
    </div>
  );
}

function RemovalImpactPreview({ state, ids, onConfirm }: { state: WorldState; ids: number[]; onConfirm?: () => void }) {
  const plan = previewCouncilDemolition(state, ids);
  const [routes, setRoutes] = useState<ReturnType<typeof previewCommutesWithoutBuildings> | null>(null);
  const [confirm, setConfirm] = useState(false);
  if (!plan) return <p className="text-xs text-amber-300">Removal plan changed; clear and select again. Nothing is removed.</p>;
  return (
    <div className="mb-2 space-y-1 rounded border border-rose-700/50 p-2 text-xs text-stone-300">
      <h4 className="font-bold text-rose-200">Removal impact — {ids.length} buildings (preview)</h4>
      <p>Selected: {plan.sites.map(site => `${site.label} #${site.id}`).join(' · ')}</p>
      <p>Direct links affected: {plan.affected.home} homes · {plan.affected.job} jobs · {plan.affected.school} school seats · {plan.affected.custody} custody links · {plan.displacedCrewSlots} construction crew slots.</p>
      <p>Accepted refund at current storage: {plan.refund.wood} wood · {plan.refund.stone} stone · {plan.refund.gold} gold. After-removal capacities: {Object.entries(plan.capacity).map(([key, amount]) => `${key} ${amount}`).join(' · ')}.</p>
      <p>{Object.values(plan.overCapacity).some(amount => amount > 0) ? `Stock above new capacity: ${Object.entries(plan.overCapacity).filter(([, amount]) => amount > 0).map(([key, amount]) => `${key} ${amount}`).join(' · ')}. Existing stock is retained, but future storage acceptance is constrained.` : 'No current stock exceeds the projected capacity.'}</p>
      <p>Future re-housing, new jobs, storage usage and production are not guaranteed. Compare fixed assigned routes in bounded pages before deciding.</p>
      <button type="button" onClick={() => setRoutes(previewCommutesWithoutBuildings(state, ids, 0))} className="rounded bg-stone-800 px-2 py-1">Price assigned routes</button>
      {routes && <>
        <p>{routes.total} ordinary assigned journeys · snapshot tick {routes.observedAtTick}</p>
        {routes.rows.map(row => <div key={row.id} className="rounded bg-stone-950/60 p-1">{row.name} → {row.destination}<br />Before: {row.before}<br />After: {row.after}</div>)}
        <div className="flex justify-between">
          <button type="button" disabled={!routes.page} onClick={() => setRoutes(previewCommutesWithoutBuildings(state, ids, routes.page - 1))}>Previous</button>
          <span>Page {routes.page + 1}</span>
          <button type="button" disabled={!routes.hasNext} onClick={() => setRoutes(previewCommutesWithoutBuildings(state, ids, routes.page + 1))}>Next</button>
        </div>
      </>}
      {onConfirm && (confirm ? <div className="flex gap-2">
        <button type="button" onClick={onConfirm} className="rounded bg-rose-900 px-2 py-1">Confirm demolish {ids.length} buildings</button>
        <button type="button" onClick={() => setConfirm(false)} className="rounded bg-stone-800 px-2 py-1">Cancel</button>
      </div> : <button type="button" onClick={() => setConfirm(true)} className="rounded bg-rose-950 px-2 py-1">Review irreversible demolition</button>)}
    </div>
  );
}

function TradePolicyPreview({ state }: { state: WorldState }) {
  const [chosen, setChosen] = useState<string[]>([]);
  const [result, setResult] = useState<ReturnType<typeof previewTradePolicyRoundTrips> | null>(null);
  return (
    <div className="space-y-2 text-xs text-stone-300">
      <h4 className="font-bold text-sky-200">Trade policy scenario</h4>
      <p>Estimate one future completed round trip for each selected route, in selection order, against today's stock and storage. This never establishes a route, reserves exports, moves caravans, or forecasts future consumption/arrival. Blocked trips are excluded from completed-trip totals.</p>
      {state.tradeRoutes.map(route => <label key={route.id} className="flex gap-2">
        <input type="checkbox" checked={chosen.includes(route.id)} onChange={() => { setChosen(previous => previous.includes(route.id) ? previous.filter(id => id !== route.id) : [...previous, route.id]); setResult(null); }} />
        {route.targetName} · {route.active ? 'established' : 'proposed'}{chosen.includes(route.id) ? ` · order ${chosen.indexOf(route.id) + 1}` : ''}
      </label>)}
      <button type="button" disabled={!chosen.length} onClick={() => setResult(previewTradePolicyRoundTrips(state, chosen))} className="rounded bg-stone-800 px-2 py-1 disabled:opacity-40">Preview selected trade policy</button>
      {result && <div className="space-y-1 rounded border border-stone-700/60 p-2">
        <p>Observed at tick {result.observedAtTick}</p>
        {result.rows.map(row => <div key={row.id}>{row.name}: {row.result}</div>)}
        <p>Projected stock: {Object.entries(result.stock).map(([key, amount]) => `${key} ${amount}`).join(' · ')}</p>
        <p>Net change: {Object.entries(result.net).map(([key, amount]) => `${key} ${amount > 0 ? '+' : ''}${amount}`).join(' · ')}</p>
      </div>}
    </div>
  );
}

function DashboardDecisionPreviews({ state, building, settlerId, onInspect }: {
  state: WorldState;
  building: DashboardData['buildings'][number];
  settlerId: number | null;
  onInspect: (id: number) => void;
}) {
  const hiringRoster = building.completed && building.hasWorkplace ? collectBuildingHiringRoster(state, building.id) : [];
  const [candidatePreview, setCandidatePreview] = useState<ReturnType<typeof previewVacancyCandidates>>(null);
  const [routePerson, setRoutePerson] = useState(settlerId == null ? '' : String(settlerId));
  const [routePreview, setRoutePreview] = useState<{ tick: number; lines: ReturnType<typeof previewCommuteWithoutBuilding> } | null>(null);
  return (
    <div className="mt-2 space-y-3 text-xs text-stone-300">
      {building.hasWorkplace && (
        <div className="rounded border border-stone-700/60 p-2">
          <h4 className="font-bold text-sky-200">Why this worker?</h4>
          {hiringRoster.length > 0 && (
            <div className="my-2 space-y-1">
              <p>Inspect a current roster member to read their latest actual idle hiring receipt, where recorded.</p>
              {hiringRoster.map(person => (
                <div key={person.id}>
                  <button type="button" className="text-sky-200 hover:underline" onClick={() => onInspect(person.id)}>{person.name} #{person.id}</button>
                  <span className="text-stone-400"> · {person.receipt ? `receipt at tick ${person.receipt.tick}` : 'no receipt for this post'}</span>
                </div>
              ))}
            </div>
          )}
          <h5 className="font-bold text-stone-200">Current alternatives</h5>
          <p>Inspect idle eligible adults and actual route quotes in small pages. This is not a recorded hiring decision; current workers retain their jobs, and staffing considers competing posts.</p>
          <button type="button" onClick={() => setCandidatePreview(previewVacancyCandidates(state, building.id, 0))}
            className="my-1 rounded bg-stone-800 px-2 py-1 text-sky-200">Price current idle candidates</button>
          {candidatePreview && (
            <>
              <p>{candidatePreview.total} idle candidates · observed at tick {candidatePreview.observedAtTick}</p>
              <p>Rows ordered by geometric lower bound, not a hiring ranking. Skill, aptitude and credited days are current facts.</p>
              <div className="space-y-1">
                {candidatePreview.rows.map(person => (
                  <div key={person.id} className="rounded bg-stone-950/60 p-1.5">
                    <button type="button" onClick={() => onInspect(person.id)} className="font-semibold text-sky-200 hover:underline">{person.name}</button>
                    <div>{person.route}{person.band != null ? ` · quarter-hour band ${person.band}` : ''}</div>
                    <div>Skill {person.fit.skill.toFixed(1)} · aptitude ×{person.fit.aptitudeFactor.toFixed(2)} · {person.fit.creditedDays} career days · fit {person.fit.selectionScore.toFixed(1)}</div>
                  </div>
                ))}
              </div>
              <div className="mt-1 flex justify-between">
                <button type="button" disabled={candidatePreview.page === 0} onClick={() => setCandidatePreview(previewVacancyCandidates(state, building.id, candidatePreview.page - 1))}
                  className="rounded bg-stone-800 px-2 py-1 disabled:opacity-40">Previous</button>
                <span>Page {candidatePreview.page + 1}</span>
                <button type="button" disabled={!candidatePreview.hasNext} onClick={() => setCandidatePreview(previewVacancyCandidates(state, building.id, candidatePreview.page + 1))}
                  className="rounded bg-stone-800 px-2 py-1 disabled:opacity-40">Next</button>
              </div>
            </>
          )}
        </div>
      )}
      <div className="rounded border border-stone-700/60 p-2">
        <h4 className="font-bold text-sky-200">Infrastructure impact — if removed</h4>
        <p>Quote one settler's assigned home-to-job or school journey before and after removing this building. No construction or demolition is performed.</p>
        <div className="my-1 flex gap-1">
          <input aria-label="Settler ID for infrastructure preview" type="text" inputMode="numeric" value={routePerson}
            placeholder="Settler #ID" onChange={event => { setRoutePerson(event.currentTarget.value); setRoutePreview(null); }}
            className="min-w-0 flex-1 rounded bg-stone-800 px-2 py-1" />
          <button type="button" disabled={!/^#?\d+$/.test(routePerson.trim())}
            className="rounded bg-stone-800 px-2 py-1 text-sky-200 disabled:opacity-40"
            onClick={() => setRoutePreview({ tick: state.tick, lines: previewCommuteWithoutBuilding(state, Number(routePerson.trim().replace(/^#/, '')), building.id) })}>Compare routes</button>
        </div>
        {routePreview && (
          <>
            <p className="text-stone-400">Observed at tick {routePreview.tick}; rerun after changes.</p>
            <dl className="space-y-1">
              {routePreview.lines.map((line, index) => (
                <div key={index} className="flex items-start justify-between gap-2">
                  <dt className="text-stone-400">{line.label}</dt>
                  <dd className={line.tone === 'warn' ? 'text-amber-300 text-right' : 'text-stone-100 text-right'}>{line.value}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
      </div>
    </div>
  );
}


function FoodTrendChart({ days }: { days: DashboardData['foodDays'] }) {
  if (days.length < 2) {
    return (
      <p className="py-8 text-center text-xs text-stone-500">
        Not enough finished days yet — a day is archived when the next one begins; keep playing to see the
        food trend.
      </p>
    );
  }
  const max = chartMax(Math.max(1, ...days.flatMap((d) => [d.total, d.consumed])));
  const producedPts = days
    .map((d, i) => `${chartX(i, days.length).toFixed(1)},${chartY(d.total, max).toFixed(1)}`)
    .join(' ');
  const consumedPts = days
    .map((d, i) => `${chartX(i, days.length).toFixed(1)},${chartY(d.consumed, max).toFixed(1)}`)
    .join(' ');
  const latest = days[days.length - 1]!;
  const latestSources = Object.entries(latest.bySource)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  return (
    <div>
      <svg
        width="100%"
        viewBox={`0 0 ${W} ${H}`}
        className="block h-48 w-full"
        role="img"
        aria-label="Food produced and consumed per day"
      >
        <ChartGrid max={max} />
        <ChartXAxis days={days} />
        <polyline points={producedPts} fill="none" stroke="#fbbf24" strokeWidth={2} />
        <polyline
          points={consumedPts}
          fill="none"
          stroke="#fb7185"
          strokeWidth={2}
          strokeDasharray="5 4"
        />
        {days.map((d, i) => (
          <circle
            key={`produced-${d.day}`}
            cx={chartX(i, days.length)}
            cy={chartY(d.total, max)}
            r={2.5}
            fill="#fbbf24"
          />
        ))}
        {days.map((d, i) => (
          <circle
            key={`consumed-${d.day}`}
            cx={chartX(i, days.length)}
            cy={chartY(d.consumed, max)}
            r={2.5}
            fill="#fb7185"
          />
        ))}
      </svg>
      <div className="mt-2 flex flex-wrap gap-2 text-[10px] text-stone-400">
        <span className="text-amber-300">● Produced</span>
        <span className="text-rose-300">● Consumed / lost</span>
        <span className="text-stone-500">
          Latest day {latest.day}: +{latest.total} produced · −{latest.consumed} used
        </span>
        {latestSources.map(([src, amt]) => (
          <span key={src}>
            {sourceLabel(src)}: {amt}
          </span>
        ))}
      </div>
    </div>
  );
}

interface GameDashboardProps {
  state: WorldState;
  onClose: () => void;
  /** Jump to a relevant action/tab for a concern. */
  onNavigate?: (where: ConcernNav) => void;
  /** Open the Log window on the half and category a concern is about. */
  onOpenLog?: (nav: ConcernLogNav) => void;
  onRepairBatch?: (buildingIds: number[]) => void;
  onDemolishBatch?: (buildingIds: number[]) => void;
  onFocusSettler?: (id: number) => void;
  onFocusBuilding?: (id: number) => void;
}

/** Parent-world renders refresh mutable state, while local query/selection changes do not rebuild it. */
export default function GameDashboard(props: GameDashboardProps) {
  return <DashboardWorkspace {...props} data={collectDashboard(props.state)} />;
}

function DashboardWorkspace({ state, onClose, onNavigate, onOpenLog, onRepairBatch, onDemolishBatch, onFocusSettler, onFocusBuilding, data }:
  GameDashboardProps & { data: DashboardData }) {
  const [openTab, setOpenTab] = useState<DashboardTab>('settlers');
  const [selectedSettlerId, setSelectedSettlerId] = useState<number | null>(null);
  const [selectedBuildingId, setSelectedBuildingId] = useState<number | null>(null);
  const [settlerQuery, setSettlerQuery] = useState('');
  const [buildingQuery, setBuildingQuery] = useState('');
  const [settlerFilter, setSettlerFilter] = useState<DashboardSettlerFilter>('all');
  const [buildingFilter, setBuildingFilter] = useState<DashboardBuildingFilter>('all');
  const [settlerPage, setSettlerPage] = useState(0);
  const [buildingPage, setBuildingPage] = useState(0);
  const [repairIds, setRepairIds] = useState<number[]>([]);
  const [removalIds, setRemovalIds] = useState<number[]>([]);
  const deferredSettlerQuery = useDeferredValue(settlerQuery);
  const deferredBuildingQuery = useDeferredValue(buildingQuery);
  const filteredSettlers = useMemo(() => openTab === 'settlers' ? filterDashboardSettlers(data.settlers, deferredSettlerQuery, settlerFilter) : [],
    [data.settlers, deferredSettlerQuery, settlerFilter, openTab]);
  const filteredBuildings = useMemo(() => openTab === 'buildings' ? filterDashboardBuildings(data.buildings, deferredBuildingQuery, buildingFilter) : [],
    [data.buildings, deferredBuildingQuery, buildingFilter, openTab]);
  const currentSettlerPage = Math.min(settlerPage, Math.max(0, Math.ceil(filteredSettlers.length / DASHBOARD_PAGE_SIZE) - 1));
  const currentBuildingPage = Math.min(buildingPage, Math.max(0, Math.ceil(filteredBuildings.length / DASHBOARD_PAGE_SIZE) - 1));
  const repairOrder = new Map(repairIds.map((id, index) => [id, index + 1]));
  const repairPreview = openTab === 'buildings' && repairIds.length > 0 ? previewRepairBuildings(state, repairIds) : null;
  const explanation = openTab === 'settlers' && selectedSettlerId != null ? explainSettler(state, selectedSettlerId)
    : openTab === 'buildings' && selectedBuildingId != null ? explainDashboardBuilding(state, selectedBuildingId) : null;
  // The dashboard handles its own Escape while open; `GameWindow` owns the focus trap.
  useOverlayKeyboard('dashboard', onClose);

  return (
    <GameWindow
      title="Daily council"
      icon="🏘️"
      // The panel's own header line, kept as the window's subtitle: the shell owns the title bar, so the
      // date and the population sit under the title instead of in a second bar of their own.
      subtitle={`Year ${displayYear(data.year)} · Day ${data.dayInYear} · ${data.season} · ${data.population.humans} settlers`}
      onClose={onClose}
      /* A window, not the screen. Wider than the shell default for the five-column row, two charts
         and a settler table; the body stays inside 70vh so the map shows above and below. */
      centered
      widthClassName="w-[min(58rem,calc(100vw-3rem))] max-w-[calc(100vw-3rem)]"
      maxBodyClassName="max-h-[70vh]"
    >
        <div className="space-y-4">
          {data.concerns.length > 0 && (
            <section className="rounded-xl border border-stone-800 bg-stone-900/50 p-3">
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-300">
                ⚠ Village concerns ({data.concerns.length})
              </h3>
              <ul className="space-y-1.5">
                {data.concerns.map((c) => {
                  const accent =
                    c.severity === 'critical'
                      ? 'border-rose-500/60 text-rose-200'
                      : c.severity === 'warning'
                        ? 'border-amber-500/60 text-amber-200'
                        : 'border-sky-500/50 text-sky-200';
                  return (
                    <li
                      key={c.id}
                      className={`rounded border-l-2 bg-stone-950/50 px-2.5 py-1.5 text-[11px] ${accent}`}
                    >
                      <div className="font-semibold">{c.title}</div>
                      <div className="text-stone-400">{c.detail}</div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="italic text-stone-500">{c.hint}</div>
                        <div className="flex shrink-0 items-center gap-1">
                          {CONCERN_LOG_NAV[c.id] && onOpenLog && (
                            <button
                              type="button"
                              // Names the category the log will open on, using the log's own filter
                              // label, so the handover is not a leap into an unfiltered chronicle.
                              aria-label={`Open the log filtered to ${getEventLogFilterLabel(CONCERN_LOG_NAV[c.id]!.filter)}`}
                              onClick={() => onOpenLog(CONCERN_LOG_NAV[c.id]!)}
                              className="rounded bg-stone-800 px-2 py-0.5 font-semibold text-sky-200 hover:bg-stone-700"
                            >
                              Log →
                            </button>
                          )}
                          {CONCERN_NAV[c.id] && onNavigate && (
                            <button
                              type="button"
                              onClick={() => onNavigate(CONCERN_NAV[c.id]!)}
                              className="rounded bg-stone-800 px-2 py-0.5 font-semibold text-amber-200 hover:bg-stone-700"
                            >
                              Go →
                            </button>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {/* Daily council */}
          <section className="rounded-xl border border-stone-800 bg-stone-900/50 p-3">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-300">
              🗓 Daily council
            </h3>
            <dl className="space-y-1 text-[11px]">
              {data.council.map((line, index) => (
                <div
                  key={`${line.label}-${index}`}
                  className="flex items-baseline justify-between gap-3 border-b border-stone-800/60 pb-1"
                >
                  <dt className="shrink-0 text-stone-400">{line.label}</dt>
                  <dd
                    className={`text-right ${
                      line.tone === 'good'
                        ? 'text-emerald-300'
                        : line.tone === 'warn'
                          ? 'text-amber-300'
                          : line.tone === 'bad'
                            ? 'text-rose-300'
                            : 'text-stone-200'
                    }`}
                  >
                    {line.value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <ResourceBars data={data} />

          {/* Food produced and consumed per finished day (rolling history) */}
          <section className="rounded-xl border border-stone-800 bg-stone-900/50 p-3">
            <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-stone-300">
              Food balance per day
            </h3>
            <p className="mb-2 text-[10px] text-stone-500">
              Finished days · produced (amber) vs consumed or lost (rose).
            </p>
            <FoodTrendChart days={data.foodDays} />
          </section>

          {/* Net food flow today — the one card that owns today's ledger balance. */}
          <section className="rounded-xl border border-stone-800 bg-stone-900/50 p-3">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-300">
              Net food flow today
            </h3>
            <div className="grid grid-cols-2 gap-3 text-center text-[11px] md:grid-cols-4">
              <div className="rounded-lg border border-emerald-900/60 bg-emerald-950/30 p-2">
                <div className="text-stone-400">Produced</div>
                <div className="text-lg font-bold text-emerald-300">+{data.foodProducedToday}</div>
              </div>
              <div className="rounded-lg border border-rose-900/60 bg-rose-950/30 p-2">
                <div className="text-stone-400">Consumed</div>
                <div className="text-lg font-bold text-rose-300">−{data.foodConsumedToday}</div>
              </div>
              <div
                className={`rounded-lg border p-2 ${
                  data.netFoodToday >= 0
                    ? 'border-emerald-900/60 bg-emerald-950/30'
                    : 'border-amber-900/60 bg-amber-950/30'
                }`}
              >
                <div className="text-stone-400">Net change</div>
                <div
                  className={`text-lg font-bold ${
                    data.netFoodToday >= 0 ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {data.netFoodToday >= 0 ? `+${data.netFoodToday}` : data.netFoodToday}
                </div>
              </div>
              <div className="rounded-lg border border-stone-700 bg-stone-950/40 p-2">
                <div className="text-stone-400">Settler need / day</div>
                <div className="text-lg font-bold text-stone-100">{data.foodNeedPerDay}</div>
                <div className="text-[9px] text-stone-500">for {data.settlers.length} settlers</div>
              </div>
            </div>
            <p className="mt-2 text-center text-[10px] text-stone-500">
              {data.foodStoreDays == null
                ? 'No settlers to feed.'
                : `The current food store covers ${data.foodStoreDays} ${data.foodStoreDays === 1 ? 'day' : 'days'} at this need.`}
            </p>
            {data.foodBySourceToday.length === 0 ? (
              <p className="mt-2 text-[11px] text-stone-500">
                No food produced yet this day — production is recorded as it happens.
              </p>
            ) : (
              <div className="mt-2 space-y-1">
                <span className="text-[10px] text-stone-500">Produced by:</span>
                {data.foodBySourceToday.map((f) => {
                  const pct = f.sharePct;
                  return (
                    <div key={f.label} className="flex items-center gap-2 text-[11px]">
                      <span className="w-20 shrink-0 text-stone-300">{sourceLabel(f.label)}</span>
                      <div className="h-2.5 flex-1 overflow-hidden rounded bg-stone-800">
                        <div className="h-full rounded bg-amber-500" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-12 text-right text-stone-400">{f.amount}</span>
                    </div>
                  );
                })}
              </div>
            )}
            {data.foodBySourceConsumedToday.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2 text-[10px] text-stone-400">
                <span className="text-stone-500">Consumed by:</span>
                {data.foodBySourceConsumedToday.map((c) => (
                  <span key={c.label}>
                    {sourceLabel(c.label)}: {c.amount}
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* Tabbed data panels */}
          <div className="flex gap-1.5">
            {DASHBOARD_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setOpenTab(tab.id)}
                /* Not a real `tablist` (no ids or roving tabindex), so the pressed state is the
                   honest minimum; colour alone is not. */
                aria-pressed={openTab === tab.id}
                className={`rounded-t-lg px-3 py-1.5 text-xs font-semibold ${
                  openTab === tab.id
                    ? 'bg-stone-800 text-amber-200'
                    : 'bg-stone-900 text-stone-400 hover:text-stone-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <section className="-mt-px rounded-b-xl rounded-tr-xl border border-stone-800 bg-stone-900/50 p-3">
            {openTab === 'policy' ? (
              <TradePolicyPreview state={state} />
            ) : openTab === 'history' ? (
              <CouncilHistory state={state} data={data} />
            ) : openTab === 'trend' ? (
              <LineChart data={data.history} />
            ) : openTab === 'buildings' ? (
              <>
                <div className="mb-2 flex flex-wrap gap-2 text-xs">
                  <input aria-label="Search buildings" type="search" value={buildingQuery} placeholder="Building name or #ID"
                    className="min-w-0 flex-1 rounded bg-stone-800 px-2 py-1 text-stone-100"
                    onChange={event => { setBuildingQuery(event.currentTarget.value); setBuildingPage(0); }} />
                  <select aria-label="Building filter" value={buildingFilter} className="rounded bg-stone-800 px-2 py-1 text-stone-100"
                    onChange={event => { setBuildingFilter(event.currentTarget.value as DashboardBuildingFilter); setBuildingPage(0); }}>
                    <option value="all">All buildings</option><option value="damaged">Needs repair</option>
                    <option value="construction">Under construction</option><option value="vacant">Open slots</option>
                  </select>
                  <button type="button" onClick={() => setRepairIds(previous => [...new Set([...previous, ...filteredBuildings.filter(b => b.repairNeeded).map(b => b.id)])])}
                    className="rounded bg-stone-800 px-2 py-1 text-stone-100">Select filtered repairs</button>
                  <button type="button" disabled={repairIds.length === 0} onClick={() => setRepairIds([])}
                    className="rounded bg-stone-800 px-2 py-1 text-stone-100 disabled:opacity-40">Clear repair selection</button>
                  <button type="button" disabled={removalIds.length >= MAX_COUNCIL_DEMOLITIONS || deferredBuildingQuery !== buildingQuery}
                    onClick={() => setRemovalIds(previous => [...new Set([...previous, ...filteredBuildings.map(b => b.id)])].slice(0, MAX_COUNCIL_DEMOLITIONS))}
                    className="rounded bg-stone-800 px-2 py-1 text-stone-100 disabled:opacity-40">Plan filtered removal (max {MAX_COUNCIL_DEMOLITIONS})</button>
                  <button type="button" disabled={!removalIds.length} onClick={() => setRemovalIds([])}
                    className="rounded bg-stone-800 px-2 py-1 text-stone-100 disabled:opacity-40">Clear removal plan</button>
                </div>
                {removalIds.length > 0 && <RemovalImpactPreview key={removalIds.join(',')} state={state} ids={removalIds}
                  onConfirm={onDemolishBatch ? () => { onDemolishBatch(removalIds); setRemovalIds([]); } : undefined} />}
                {repairPreview && (
                  <div className="mb-2 rounded border border-amber-600/30 bg-amber-950/20 p-2 text-xs text-stone-200">
                    <p className="font-bold">Repair impact — {repairIds.length} selected</p>
                    <p>{repairPreview.repairableIds.length} affordable now · cost {repairPreview.cost.wood} wood / {repairPreview.cost.stone} stone</p>
                    <p>Remaining {repairPreview.remaining.wood} wood / {repairPreview.remaining.stone} stone · {repairPreview.blocked.length} skipped</p>
                    <p className="text-stone-400">Repairs use selection order. Click a numbered ↑ to move a building first. The command rechecks the budget when it runs.</p>
                    {repairPreview.blocked.slice(0, 3).map(blocked => (
                      <p key={blocked.buildingId} className="text-amber-200">#{blocked.buildingId}: {blocked.reason}</p>
                    ))}
                    {onRepairBatch && (
                      <button type="button" disabled={repairPreview.repairableIds.length === 0} onClick={() => onRepairBatch(repairIds)}
                        className="mt-1 rounded bg-emerald-800 px-2 py-1 disabled:opacity-40">Repair selected in order</button>
                    )}
                  </div>
                )}
                <DashboardPager page={currentBuildingPage} total={filteredBuildings.length} onPage={setBuildingPage} />
                <BuildingsTable rows={filteredBuildings.slice(currentBuildingPage * DASHBOARD_PAGE_SIZE, (currentBuildingPage + 1) * DASHBOARD_PAGE_SIZE)}
                  selectedId={selectedBuildingId} repairOrder={repairOrder} removalIds={new Set(removalIds)} onSelect={setSelectedBuildingId}
                  onToggleRemoval={id => setRemovalIds(previous => previous.includes(id) ? previous.filter(candidate => candidate !== id) : [...previous, id].slice(0, MAX_COUNCIL_DEMOLITIONS))}
                  onToggleRepair={id => setRepairIds(previous => previous.includes(id) ? previous.filter(candidate => candidate !== id) : [...previous, id])}
                  onPrioritize={id => setRepairIds(previous => [id, ...previous.filter(candidate => candidate !== id)])} />
              </>
            ) : (
              <>
                <div className="mb-2 flex flex-wrap gap-2 text-xs">
                  <input aria-label="Search settlers" type="search" value={settlerQuery} placeholder="Name or #ID"
                    className="min-w-0 flex-1 rounded bg-stone-800 px-2 py-1 text-stone-100"
                    onChange={event => { setSettlerQuery(event.currentTarget.value); setSettlerPage(0); }} />
                  <select aria-label="Settler filter" value={settlerFilter} className="rounded bg-stone-800 px-2 py-1 text-stone-100"
                    onChange={event => { setSettlerFilter(event.currentTarget.value as DashboardSettlerFilter); setSettlerPage(0); }}>
                    <option value="all">All settlers</option><option value="unemployed">No job</option><option value="homeless">No home</option>
                    <option value="no-school">No school place</option><option value="working">Working now</option><option value="recorded-miss">Recorded missed duty</option><option value="unreachable">Unreachable post</option>
                  </select>
                </div>
                <DashboardPager page={currentSettlerPage} total={filteredSettlers.length} onPage={setSettlerPage} />
                <SettlersTable rows={filteredSettlers.slice(currentSettlerPage * DASHBOARD_PAGE_SIZE, (currentSettlerPage + 1) * DASHBOARD_PAGE_SIZE)}
                  selectedId={selectedSettlerId} onSelect={setSelectedSettlerId} />
              </>
            )}
          </section>

          {explanation && (
            <section className="rounded-xl border border-sky-900/50 bg-sky-950/10 p-3">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-sky-200">Why is this happening? {openTab === 'settlers' ? `Settler #${selectedSettlerId}` : `Building #${selectedBuildingId}`}</h3>
                <div className="flex gap-1">
                  {openTab === 'settlers' && selectedSettlerId != null && onFocusSettler && (
                    <button type="button" className="rounded bg-stone-800 px-2 py-0.5 text-[11px]" onClick={() => onFocusSettler(selectedSettlerId)}>Locate →</button>
                  )}
                  {openTab === 'buildings' && selectedBuildingId != null && onFocusBuilding && (
                    <button type="button" className="rounded bg-stone-800 px-2 py-0.5 text-[11px]" onClick={() => onFocusBuilding(selectedBuildingId)}>Locate →</button>
                  )}
                  <button type="button" onClick={() => openTab === 'settlers' ? setSelectedSettlerId(null) : setSelectedBuildingId(null)}
                    className="rounded bg-stone-800 px-2 py-0.5 text-[11px] text-stone-300 hover:bg-stone-700">✕</button>
                </div>
              </div>
              <dl className="space-y-1 text-[11px]">
                {/* Keyed by label *and* position so a duplicate label cannot silently drop a row. */}
                {explanation.map((line, index) => (
                  <div
                    key={`${line.label}-${index}`}
                    className="flex items-baseline justify-between gap-3 border-b border-stone-800/60 pb-1"
                  >
                    <dt className="shrink-0 text-sky-300/80">{line.label}</dt>
                    <dd
                      className={`text-right ${
                        line.tone === 'warn'
                          ? 'text-amber-300'
                          : line.tone === 'good'
                            ? 'text-emerald-300'
                            : 'text-stone-200'
                      }`}
                    >
                      {line.value}
                    </dd>
                  </div>
                ))}
              </dl>
              {openTab === 'buildings' && selectedBuildingId != null && (() => {
                const building = data.buildings.find(row => row.id === selectedBuildingId);
                return building ? <DashboardDecisionPreviews key={building.id} state={state} building={building}
                  settlerId={selectedSettlerId} onInspect={id => { setSelectedSettlerId(id); setOpenTab('settlers'); }} /> : null;
              })()}
            </section>
          )}

          {/* Eco mini readout */}
          <div className="grid grid-cols-3 gap-3 text-center text-[11px]">
            <div className="rounded-lg border border-stone-800 bg-stone-900/50 p-2">
              <div className="text-stone-400">Ecosystem</div>
              <div className="text-lg font-bold text-emerald-300">{data.population.ecoHealth}</div>
            </div>
            <div className="rounded-lg border border-stone-800 bg-stone-900/50 p-2">
              <div className="text-stone-400">Pollution</div>
              <div className="text-lg font-bold text-amber-300">{data.population.pollution}</div>
            </div>
            <div className="rounded-lg border border-stone-800 bg-stone-900/50 p-2">
              <div className="text-stone-400">Valley</div>
              <div className="text-lg font-bold capitalize text-stone-200">{data.valleyStage}</div>
            </div>
          </div>
        </div>
    </GameWindow>
  );
}