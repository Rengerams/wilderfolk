
/**
 * Daily layer — invoked at 00:00, 06:00, 12:00, 18:00 and the final daily tick; noon has no owner.
 * The retired on-map visitor lifecycle is never scheduled here.
 */
import type { Entity, WorldState } from './gameTypes';
import { EntityType } from './gameTypes';
import type { TickContext } from './simulation/simulationTypes';
import { countLivingPopulation } from './entityCounts';
import { mergeNewEntitiesIntoAlive } from './simulation/simulationEntities';

import { addFloatingText } from './simEffects';
import { playerHumansFrom } from './playerHuman';
import { syncLeaderHouseResidency } from './leaderHouse';

// Social & Relationships
import { advanceSocialRelationships } from './relationships';
import { advanceYouthLove, reconcileCourtships } from './simulation/humanRelationships';
import { advanceApprenticeships } from './apprenticeships';

// Daily Systems
import { tickDailyPopulation } from './dailyPopulation';
import { tickDailyChallenges } from './dailyChallenges';
import { tickGrassDaily } from './dailyGrassEcology';
import { settleDailyVillageWorkAttendance } from './dailyWorkAttendance';
import { tickBuildingProgress, tickDailyBuildingEconomy, tickStaticDaily } from './dailyBuildingEconomy';
import { tickScheduledTownHallAudiences } from './townHall';
import { settleDailyEcology, tickDailyWorldEvents, tickYearBoundaryWorldEvents } from './dailyWorldEvents';
import { applyDailyWeatherEffects, tickLocalStormEmergency, updateWeather } from './worldEvents';

// Chronicles
import { advanceValleyChronicle, VALLEY_CHAPTERS } from './valleyChronicle';
import { tickWildkinChronicle } from './wildkinChronicle';
import { profileStart, profileEnd } from './performanceProfiler';
import { DAILY_PHASE_HOURS, getHourOfDay, getTickOfDay, getAbsoluteCalendarDay, WORKDAY_CLOSE_TICK } from './dayCycleClock';

// ==================== DAILY LAYER ENTRYPOINT ====================

export function tickLayerDaily(
  state: WorldState,
  ctx: TickContext,
  allAlive: Entity[],
): void {
  const hour = getHourOfDay(state.tick);

  // 00:00 — settle the completed day's weather and grass, then select the new day's weather.
  if (hour === DAILY_PHASE_HOURS.midnight) {
    tickYearBoundaryWorldEvents(state);
    const stage8 = profileStart();
    applyDailyWeatherEffects(state);
    profileEnd('daily.applyDailyWeatherEffects', stage8);
    const stage9 = profileStart();
    tickGrassDaily(state, ctx, allAlive);
    profileEnd('daily.tickGrassDaily', stage9);
    updateWeather(state);
    tickLocalStormEmergency(state);
  }

  // 06:00 — social layers; the living list excludes later same-day arrivals.
  if (hour === DAILY_PHASE_HOURS.relationships) {
    const dayPeople = playerHumansFrom(allAlive);

    const stage2 = profileStart();
    advanceSocialRelationships(state, allAlive, dayPeople);
    profileEnd('daily.advanceSocialRelationships', stage2);
    const stage3 = profileStart();
    advanceYouthLove(state, ctx);
    profileEnd('daily.advanceYouthLove', stage3);
    const stage4 = profileStart();
    reconcileCourtships(ctx);
    profileEnd('daily.reconcileCourtships', stage4);
    // Idempotent leader-house reconciliation: move the current spouse and children into the
    // manor and evict former household members.
    const stage6 = profileStart();
    syncLeaderHouseResidency(state);
    profileEnd('daily.syncLeaderHouseResidency', stage6);
  }

  // 18:00 — election promises and the chronicle.
  if (hour === DAILY_PHASE_HOURS.worldEvents) {
  // World-events owns promise evaluation, once per evening.
    const chronicleStart = profileStart();
    const newlyUnlocked = advanceValleyChronicle(state);
    profileEnd('daily.advanceValleyChronicle', chronicleStart);
    if (newlyUnlocked.length > 0) {
      for (const id of newlyUnlocked) {
        const chapter = VALLEY_CHAPTERS.find((c) => c.id === id);
        if (chapter) {
          addFloatingText(state, state.width / 2, state.height / 2, `${chapter.icon} ${chapter.title}`, '#fbbf24', 'brief');
        }
      }
    }
  }

  // The chronicle keeps its evening cadence. Settle production after all legal shifts.
  if (hour === DAILY_PHASE_HOURS.worldEvents) {
    const stage10 = profileStart();
    tickWildkinChronicle(state, ctx);
    profileEnd('daily.tickWildkinChronicle', stage10);
  }
  // Arm the closing pass; civic audiences and non-labor bookkeeping remain at 18:00.
  if (hour === DAILY_PHASE_HOURS.evening) {
    state.productionDeferred = true;
    state.constructionSettlementPending = true;
    state.ecologySettlementPending = true;
    state.productionValleyStage = state.valleyStage ?? 'stable';
    tickStaticDaily(state, ctx.season);
    tickScheduledTownHallAudiences(state, ctx.updatedBuildings, ctx.playerHumans);
  }

  if (getTickOfDay(state.tick) === WORKDAY_CLOSE_TICK) settleWorkday(state, ctx, allAlive);

  // 18:00 — population, world events and challenges, after this day's spawns.
  if (hour === DAILY_PHASE_HOURS.worldEvents) {
    mergeNewEntitiesIntoAlive(allAlive, ctx.newEntities);
    // Count at the point of use, after this layer's own spawns and deaths; the pre-daily snapshot
    // misses them.
    const countsStart = profileStart();
    const counts = countLivingPopulation(allAlive, ctx.newEntities);
    profileEnd('daily.countLivingPopulation', countsStart);
    const stage12 = profileStart();
    tickDailyPopulation(state, ctx, allAlive, counts);
    profileEnd('daily.tickDailyPopulation', stage12);
    mergeNewEntitiesIntoAlive(allAlive, ctx.newEntities);
    const stage13 = profileStart();
    tickDailyWorldEvents(state, ctx, allAlive, countLivingPopulation(allAlive, ctx.newEntities));
    profileEnd('daily.tickDailyWorldEvents', stage13);
    mergeNewEntitiesIntoAlive(allAlive, ctx.newEntities);
    const stage14 = profileStart();
    tickDailyChallenges(state, ctx, countLivingPopulation(allAlive, ctx.newEntities));
    profileEnd('daily.tickDailyChallenges', stage14);
  }
}

type WorkdayCloseContext = Parameters<typeof tickDailyBuildingEconomy>[1]
  & Pick<TickContext, 'playerHumans' | 'newEntities'>;

/** Close the final sample once; load may recover the same boundary without rerunning realtime. */
export function settleWorkday(state: WorldState, ctx: WorkdayCloseContext, allAlive: Entity[]): void {
  if (getTickOfDay(state.tick) !== WORKDAY_CLOSE_TICK) return;
  const day = getAbsoluteCalendarDay(state.tick);
  if (state.lastWorkdaySettlementDay === day) return;
  const settleEarnedWork = state.productionDeferred !== false;
  if (settleEarnedWork) tickDailyBuildingEconomy(state, ctx, allAlive);
  state.productionDeferred = false;
  state.productionValleyStage = undefined;
  if (state.ecologySettlementPending !== false) settleDailyEcology(state, ctx, allAlive);
  if (state.constructionSettlementPending !== false) {
    advanceApprenticeships(state, allAlive, playerHumansFrom(allAlive));
    tickBuildingProgress(state, ctx.buildingById);
  }
  state.constructionSettlementPending = false;
  settleDailyVillageWorkAttendance(
    state, ctx.playerHumans, ctx.buildingById, ctx.byType[EntityType.Werewolf], settleEarnedWork ? 'settle' : 'history-only',
  );
  state.lastWorkdaySettlementDay = day;
}
