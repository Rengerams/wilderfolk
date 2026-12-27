import { useRef, useState, type PointerEvent } from 'react';
import { auditDistrictRoutes, previewDistrictBoundary, summarizeDistricts, validateDistrictDraft } from '../game/districts';
import { DISTRICT_KINDS, type District, type DistrictDraft, type DistrictKind } from '../game/districtTypes';
import { BUILDING_CATEGORIES } from '../game/buildCatalog';
import { getBuildingFootprintRect } from '../game/buildingGeometry';
import type { WorldState } from '../game/gameTypes';
import GameWindow from './GameWindow';
import { useOverlayKeyboard } from '../hooks/useOverlayKeyboard';

const KIND_COLORS: Record<DistrictKind, string> = {
  residential: '#67e8f9', farming: '#a3e635', industrial: '#fb923c',
  civic: '#f0abfc', defensive: '#f87171', mixed: '#fcd34d',
};
const BOUNDS = ['left', 'top', 'right', 'bottom'] as const;
const buttonStyle = 'rounded bg-stone-700 px-3 py-1.5 font-semibold hover:bg-stone-600 disabled:opacity-40';
const inputStyle = 'min-w-0 w-full rounded border border-stone-600 bg-stone-900 px-2 py-1.5 text-stone-100';

function initialDistrictDraft(state: WorldState): DistrictDraft {
  return { name: '', kind: 'mixed', left: 0, top: 0,
    right: Math.max(1, Math.floor(state.width / 4)), bottom: Math.max(1, Math.floor(state.height / 4)) };
}

function districtMapPoint(event: PointerEvent<SVGSVGElement>, width: number, height: number) {
  const box = event.currentTarget.getBoundingClientRect();
  return {
    x: Math.round(Math.max(0, Math.min(width, ((event.clientX - box.left) / box.width) * width))),
    y: Math.round(Math.max(0, Math.min(height, ((event.clientY - box.top) / box.height) * height))),
  };
}

export default function DistrictsWindow({ state, onClose, onSave, onRemove, onFocus }: {
  state: WorldState;
  onClose: () => void;
  onSave: (draft: DistrictDraft, id?: number) => void;
  onRemove: (id: number) => void;
  onFocus: (x: number, y: number) => void;
}) {
  const [selectedId, setSelectedId] = useState<number | undefined>();
  const [draft, setDraft] = useState(() => initialDistrictDraft(state));
  const [drawing, setDrawing] = useState(false);
  const [routeAudit, setRouteAudit] = useState<ReturnType<typeof auditDistrictRoutes>>(null);
  const [boundaryPreview, setBoundaryPreview] = useState<ReturnType<typeof previewDistrictBoundary>>(null);
  const anchor = useRef<{ x: number; y: number } | null>(null);
  const districts = state.districtPlan?.districts ?? [];
  const selected = districts.find(d => d.id === selectedId);
  const summary = summarizeDistricts(state).find(s => s.id === selectedId);
  const error = validateDistrictDraft(state, draft, selectedId);
  const hasDraftBounds = draft.left < draft.right && draft.top < draft.bottom;
  useOverlayKeyboard('districts', onClose);

  const chooseDistrict = (district: District) => {
    setSelectedId(district.id);
    setDraft({ name: district.name, kind: district.kind, left: district.left, top: district.top,
      right: district.right, bottom: district.bottom, preferExpansion: district.preferExpansion });
    setDrawing(false); setRouteAudit(null); setBoundaryPreview(null);
  };

  return (
    <GameWindow title="Districts" icon="🏘️" subtitle="Name neighbourhoods and inspect their live inhabitants and services"
      centered onClose={onClose} widthClassName="w-[900px] max-w-[94vw]" maxBodyClassName="max-h-[78vh]">
      <div className="space-y-3 text-xs text-stone-300">
        <p>Districts are planning areas, not separate colonies. Homes and jobs belong to the area containing the building centre; preferred districts guide lawful auto-play expansion without changing staffing or travel rules.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={buttonStyle} onClick={() => {
            setSelectedId(undefined); setDraft(initialDistrictDraft(state)); setDrawing(false); setRouteAudit(null); setBoundaryPreview(null);
          }}>New district</button>
          {districts.map(d => (
            <button type="button" key={d.id} aria-pressed={selectedId === d.id} style={{ borderColor: KIND_COLORS[d.kind] }}
              className={buttonStyle + ' border ' + (selectedId === d.id ? 'text-amber-200' : '')}
              onClick={() => chooseDistrict(d)}>{d.name} · {d.kind}{d.preferExpansion ? ' ★' : ''}</button>
          ))}
        </div>
        <div className="grid gap-3 md:grid-cols-[3fr_2fr]">
          <div className="min-w-0">
            <svg viewBox={`0 0 ${state.width} ${state.height}`} preserveAspectRatio="none"
              role="img" aria-label="District map" className="h-[280px] w-full rounded border border-stone-600 bg-emerald-950/60"
              style={{ touchAction: 'none', cursor: drawing ? 'crosshair' : 'default' }}
              onPointerDown={(event) => {
                if (!drawing || event.button !== 0) return;
                anchor.current = districtMapPoint(event, state.width, state.height);
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerUp={(event) => {
                if (!drawing || !anchor.current) return;
                const from = anchor.current;
                anchor.current = null;
                const to = districtMapPoint(event, state.width, state.height);
                setDraft(current => ({ ...current, left: Math.min(from.x, to.x), top: Math.min(from.y, to.y),
                  right: Math.max(from.x, to.x), bottom: Math.max(from.y, to.y) }));
                setDrawing(false);
              }}
              onPointerCancel={() => { anchor.current = null; }}>
              {state.buildings.map(b => {
                const rect = getBuildingFootprintRect(b);
                return <rect key={b.id} x={rect.left} y={rect.top} width={rect.right - rect.left}
                  height={rect.bottom - rect.top} fill={b.completed ? '#d6d3d1' : '#f59e0b'} opacity="0.8" pointerEvents="none" />;
              })}
              {districts.map(d => <rect key={d.id} x={d.left} y={d.top} width={d.right - d.left} height={d.bottom - d.top}
                stroke={KIND_COLORS[d.kind]} fill={KIND_COLORS[d.kind]} fillOpacity="0.19"
                strokeWidth={d.id === selectedId ? '3' : '1.5'} vectorEffect="non-scaling-stroke"
                style={{ cursor: drawing ? 'crosshair' : 'pointer' }}
                onClick={() => { if (!drawing) chooseDistrict(d); }}><title>{d.name} — {d.kind}</title></rect>)}
              {hasDraftBounds && <rect x={draft.left} y={draft.top} width={draft.right - draft.left}
                height={draft.bottom - draft.top} fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="4 3"
                vectorEffect="non-scaling-stroke" pointerEvents="none" />}
            </svg>
            <p className="mt-1 text-[10px] text-stone-400">Light blocks: completed buildings · amber: construction · dashed white: proposed boundary</p>
            <button className={buttonStyle + ' mt-2'} type="button" aria-pressed={drawing}
              onClick={() => setDrawing(active => !active)}>{drawing ? 'Drag on map to set bounds' : 'Draw boundary on map'}</button>
          </div>
          <div className="space-y-2">
            <label className="block">District name
              <input aria-label="District name" className={inputStyle} value={draft.name} maxLength={60}
                onChange={event => setDraft(current => ({ ...current, name: event.target.value }))} /></label>
            <label className="block">District kind
              <select aria-label="District kind" className={inputStyle} value={draft.kind}
                onChange={event => {
                  const kind = DISTRICT_KINDS.find(candidate => candidate === event.target.value);
                  if (kind) setDraft(current => ({ ...current, kind }));
                }}>
                {DISTRICT_KINDS.map(kind => <option key={kind} value={kind}>{kind}</option>)}
              </select>
            </label>
            <label className="flex items-center gap-2 rounded border border-stone-600 p-2 text-[11px]">
              <input type="checkbox" checked={draft.preferExpansion ?? false}
                onChange={event => setDraft(current => ({ ...current, preferExpansion: event.target.checked }))} />
              Prefer compatible new buildings here in auto-play
            </label>
            <p className="text-[10px] text-stone-400">A preference, not a construction order. If no suitable spot exists, auto-play can build elsewhere.</p>
            <div className="grid grid-cols-2 gap-2">
              {BOUNDS.map(bound => <label key={bound} className="capitalize">{bound}
                <input type="number" aria-label={bound} step={1} className={inputStyle} value={draft[bound]}
                  onChange={event => {
                    const value = Number(event.target.value);
                    setDraft(current => ({ ...current, [bound]: value }));
                  }} />
              </label>)}
            </div>
            {error && <p role="status" className="text-amber-300">{error}</p>}
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={error != null} className={buttonStyle + ' bg-emerald-800'}
                onClick={() => {
                  const id = selectedId ?? state.districtPlan?.nextId ?? 1;
                  onSave(draft, selectedId); setSelectedId(id); setBoundaryPreview(null); setRouteAudit(null);
                }}>{selectedId == null ? 'Create district' : 'Save district'}</button>
              <button type="button" className={buttonStyle} disabled={error != null}
                onClick={() => setBoundaryPreview(previewDistrictBoundary(state, draft, selectedId))}>Preview boundary</button>
              {selected && <>
                <button type="button" className={buttonStyle} onClick={() => onFocus((selected.left + selected.right) / 2, (selected.top + selected.bottom) / 2)}>Locate district ↗</button>
                <button type="button" className={buttonStyle + ' text-rose-300'} onClick={() => {
                  onRemove(selected.id); setSelectedId(undefined); setDraft(initialDistrictDraft(state)); setRouteAudit(null); setBoundaryPreview(null);
                }}>Delete boundary</button>
              </>}
            </div>
          </div>
        </div>
        {boundaryPreview && <section aria-label="Boundary preview" className="rounded border border-amber-700 p-3">
          <h3 className="font-bold text-amber-300">Proposed area · snapshot, not saved</h3>
          <p>Residents: {boundaryPreview.residents} · Beds: {boundaryPreview.beds} · Assigned jobs: {boundaryPreview.jobs} · Completed buildings: {boundaryPreview.completedBuildings}</p>
          <p className="text-stone-400">Changing a boundary changes the inspector attribution only. It never relocates people or buildings. Preview again after editing.</p>
        </section>}
        {selected && summary && <section className="rounded border border-stone-600 bg-stone-900/80 p-3" aria-label="District inspector">
          <h3 className="mb-2 text-sm font-bold" style={{ color: KIND_COLORS[selected.kind] }}>{selected.name} — {selected.kind}</h3>
          <dl className="grid grid-cols-2 gap-2 md:grid-cols-3">
            <div><dt>Residents / beds</dt><dd className="font-bold">{summary.residents} / {summary.beds}</dd></div>
            <div><dt>Adult residents</dt><dd>{summary.adults}</dd></div>
            <div><dt>Resident pupils with school</dt><dd>{summary.pupils} / {summary.schoolAgeResidents}</dd></div>
            <div><dt>Local staffed school seats</dt><dd>{summary.schoolSeats}</dd></div>
            <div><dt>Staffed / completed hospitals</dt><dd>{summary.staffedHospitals} / {summary.hospitals}</dd></div>
            <div><dt>Staffed / completed hotels</dt><dd>{summary.staffedHotels} / {summary.hotels}</dd></div>
            <div><dt>Assigned working residents</dt><dd>{summary.workingResidents}</dd></div>
            <div><dt>Idle adult residents</dt><dd>{summary.idleResidents}</dd></div>
            <div><dt>Assigned workers at local sites</dt><dd>{summary.jobs}</dd></div>
            <div><dt>Incoming / outgoing workers</dt><dd>{summary.incomingWorkers} / {summary.outgoingWorkers}</dd></div>
            <div><dt>Homes / workplaces with walkable entrance</dt><dd>{summary.walkableSites ?? 'Unknown'} / {summary.approachSites}</dd></div>
            <div><dt>Completed / damaged buildings</dt><dd>{summary.completedBuildings} / {summary.damagedBuildings}</dd></div>
            <div><dt>Defensive structures</dt><dd>{summary.defenses}</dd></div>
            <div><dt>Assigned local barracks guards</dt><dd>{summary.barracksGuards}</dd></div>
            <div><dt>Untamed predators currently inside</dt><dd>{summary.untamedPredators}</dd></div>
            <div><dt>Construction sites</dt><dd>{summary.underConstruction}</dd></div>
            <div><dt>Residential beauty-based happiness</dt><dd>{summary.happiness == null ? 'Unavailable' : Math.round(summary.happiness) + ' / 100'}</dd></div>
          </dl>
          <h4 className="mt-3 font-semibold">Neighbourhood character · completed buildings</h4>
          <div className="flex flex-wrap gap-2">
            {BUILDING_CATEGORIES.filter(category => summary.buildingMix[category.id]).map(category =>
              <span className="rounded border border-stone-600 px-2 py-1" key={category.id}>{category.icon} {category.label}: {summary.buildingMix[category.id]}</span>)}
            {summary.completedBuildings === 0 && <span>No completed buildings yet.</span>}
          </div>
          <button type="button" className={buttonStyle + ' mt-3'} onClick={() => setRouteAudit(auditDistrictRoutes(state, selected.id))}>Check assigned routes</button>
          {routeAudit && <section aria-label="Assigned route audit" className="mt-2 rounded border border-stone-700 p-2">
            <h4 className="font-semibold">Home-to-duty route snapshot · tick {routeAudit.tick}</h4>
            <p className="text-stone-400">Two-hour assignment limit. At most 32 distinct routes checked; unknown and over-budget searches stay unresolved.</p>
            <table className="mt-1 w-full text-left"><thead><tr><th>Assigned</th><th>Within limit</th><th>Too long</th><th>Blocked</th><th>Unresolved</th></tr></thead>
              <tbody>{(['work', 'school'] as const).map(kind => <tr key={kind}><th className="capitalize">{kind}</th><td>{routeAudit[kind].withinLimit}</td><td>{routeAudit[kind].overLimit}</td><td>{routeAudit[kind].unreachable}</td><td>{routeAudit[kind].unresolved}</td></tr>)}</tbody>
            </table>
          </section>}
          <p className="mt-2 text-[10px] text-stone-400">These are assignments and local infrastructure, not witnessed attendance or a combat safety score. Staffed amenities are rostered, not guaranteed open. Happiness uses the village beauty formula at occupied homes.</p>
        </section>}
      </div>
    </GameWindow>
  );
}
