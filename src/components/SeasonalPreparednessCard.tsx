import type { WorldState } from '../game/gameTypes';
import { BUILDING_CONFIGS } from '../game/gameTypes';
import { getLocalEmergency } from '../game/worldEvents';
import { REPAIR_COST } from '../game/buildingMaintenanceActions';
import { collectSeasonalPreparedness } from '../game/seasonalPreparedness';

/** Seasonal outlook derived entirely by the preparedness owner. */
export default function SeasonalPreparednessCard({ state }: { state: WorldState }) {
  const { inWinter, daysUntilWinter, heatingDays, people, food, heating, shelter, materials } = collectSeasonalPreparedness(state);
  const emergency = getLocalEmergency(state);
  return (
    <section className="space-y-2 rounded-xl border border-sky-700/40 bg-stone-700/50 p-3" aria-label="Seasonal preparedness">
      <h3 className="text-sm font-bold text-sky-200">Seasonal preparedness</h3>
      <p className="text-xs text-stone-300">
        {inWinter ? `${heatingDays} future winter heating days` : `Winter starts in ${daysUntilWinter} days`}
        {' · '}{people} living settlers
      </p>
      {emergency?.kind === 'illness' ? (
        <div className="space-y-1 rounded border border-amber-700/40 bg-amber-950/30 p-2 text-[12px]" role="status">
          <p className="font-bold text-amber-200">Local medical-pressure advisory</p>
          <p className="text-stone-200">{BUILDING_CONFIGS[emergency.building.type].label} #{emergency.building.id}</p>
          <p className="text-stone-300">Ecological illness risk and existing care demand. Healthcare staffing has priority when food staffing is secure, for up to {emergency.daysLeft} more days. No infection has been diagnosed.</p>
        </div>
      ) : emergency && (
        <div className="space-y-1 rounded border border-amber-700/40 bg-amber-950/30 p-2 text-[12px]" role="status">
          <p className="font-bold text-amber-200">{emergency.phase === 'warning' ? `Local ${emergency.kind} warning` : `Local ${emergency.kind} recovery`}</p>
          <p className="text-stone-200">{BUILDING_CONFIGS[emergency.building.type].label} #{emergency.building.id}</p>
          <p className="text-stone-300">
            {emergency.phase === 'warning' ? emergency.preventiveRepair ? 'Repair before midnight to prevent fire.' : 'At risk overnight. Keep repair materials in reserve.'
              : `${emergency.daysLeft} priority repair days remaining. Select the damaged building or use the emergency alert.`}
            {' '}Repair costs {REPAIR_COST.wood} wood and {REPAIR_COST.stone} stone.
          </p>
        </div>
      )}
      <div className="space-y-1 rounded bg-stone-800/60 p-2 text-[12px]">
        <p className="font-bold text-stone-200">Food reserves</p>
        <p className={food.critical ? 'text-rose-300' : 'text-stone-300'}>
          {food.stock.toFixed(1)} in store · {food.perDay} standard settler ration/day
        </p>
        <p className="text-stone-300">
          {food.coverageDays === null ? 'No settler ration demand' : `${food.coverageDays.toFixed(1)} ration days in store without production`}
        </p>
        <p className={food.gap > 0 ? 'text-amber-300' : 'text-emerald-300'}>
          {food.targetDays}-day reserve: {food.target} food · {food.gap > 0 ? `${food.gap.toFixed(1)} short` : 'covered'}
        </p>
        {food.capacityGap > 0 && <p className="text-amber-300">Storage needs {food.capacityGap.toFixed(1)} more food capacity for this reserve.</p>}
        {food.recent ? (
          <p className={food.recent.netPerDay < 0 ? 'text-amber-300' : 'text-stone-300'}>
            Last {food.recent.days} completed days: {food.recent.netPerDay >= 0 ? '+' : ''}{food.recent.netPerDay.toFixed(1)} food/day net.
            {food.daysUntilCritical !== null && ` At that rate, critical stock (${food.criticalThreshold.toFixed(1)}) in ${food.daysUntilCritical.toFixed(1)} days.`}
          </p>
        ) : <p className="text-stone-400">Not enough contiguous completed days for a food-flow estimate.</p>}
      </div>
      <div className="space-y-1 rounded bg-stone-800/60 p-2 text-[12px]">
        <p className="font-bold text-stone-200">Winter fuel</p>
        {inWinter && (
          <p className={heating.heatedToday === false ? 'text-rose-300' : 'text-stone-300'}>
            {heating.heatedToday === null ? 'Today’s heating not recorded' : heating.heatedToday ? 'Today’s heating paid' : 'Village unheated today — nutrition falls faster'}
          </p>
        )}
        <p className="text-stone-300">{heating.stock.toFixed(1)} wood · {heating.perDay} wood/heating day</p>
        <p className="text-stone-300">
          {heating.coverageDays === null ? 'No current heating demand' : `${heating.coverageDays} heating days covered by current wood`}
        </p>
        <p className={heating.gap > 0 ? 'text-amber-300' : 'text-emerald-300'}>
          Future winter heating: {heating.target} wood · {heating.gap > 0 ? `${heating.gap.toFixed(1)} short` : 'covered'}
        </p>
        {heating.capacityGap > 0 && <p className="text-amber-300">Storage needs {heating.capacityGap.toFixed(1)} more wood capacity for this reserve.</p>}
      </div>
      <div className="space-y-1 rounded bg-stone-800/60 p-2 text-[12px]">
        <p className="font-bold text-stone-200">Shelter</p>
        <p className={shelter.homeless > 0 ? 'text-rose-300' : 'text-stone-300'}>{shelter.homeless} settlers without an assigned home (prisoners excluded)</p>
        <p className="text-stone-300">{shelter.openAssignableBeds} assignable open beds · {shelter.totalBeds} completed beds</p>
        {shelter.leaderHouseBeds > 0 && <p className="text-stone-400">{shelter.leaderHouseBeds} leader-house beds are reserved for that household.</p>}
      </div>
      <div className="space-y-1 rounded bg-stone-800/60 p-2 text-[12px]">
        <p className="font-bold text-stone-200">Other material reserves</p>
        {materials.map(row => (
          <p key={row.key} className="flex justify-between gap-2 text-stone-300">
            <span>{row.label}</span><span>{row.stock.toFixed(1)} / {row.cap}</span>
          </p>
        ))}
      </div>
      <p className="text-[11px] text-stone-400">Reserve estimates use current population and stores only. Food-flow history includes actual production and all recorded spending; it is not a forecast of winter harvests. Heating reserves do not include building or trade costs.</p>
    </section>
  );
}
