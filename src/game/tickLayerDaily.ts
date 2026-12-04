/**
 * Daily layer — invoked at 00:00, 06:00, 12:00, 18:00, 23:00 and the final tick of the day (23:55);
 * noon has no owner. The retired on-map visitor lifecycle is never scheduled here.
 */
import type { Entity, WorldState } from './gameTypes';
import { getWorkSchedule } from './workSchedule';
import { EntityType } from './gameTypes';
import type { TickContext } from './simulation/simulationTypes';
import { countLivingPopulation } from './entityCounts';
import { mergeNewEntitiesIntoAlive } from './simulation/simulationEntities';

import { addFloatingText } from './simEffects';
import { playerHumansFrom } from './playerHuman';
import { syncLeaderHouseResidency } from './leaderHouse';
import { decayIdleSkills } from './skills';
import { HUMAN_ADULT_MIN_AGE } from './daycycleconstants';
import { getPracticedJobForCompletedDay } from './workAttendance';

// Social & Relationships
import { advanceSocialRelationships } from './relationships';
import { advanceYouthLove, reconcileCourtships } from './simulation/humanRelationships';
import { advanceApprenticeships } from './apprenticeships';

// Daily Systems
import { tickDailyPopulation } from './dailyPopulation';
import { tickDailyChallenges } from './dailyChallenges';
import { tickGrassDaily } from './dailyGrassEcology';
import { settleDailyVillageWorkAttendance } from './dailyWorkAttendance';
import { tickBuildingProgress, tickDailyBuildingEconomy } from './dailyBuildingEconomy';
import { tickScheduledTownHallAudiences } from './townHall';
import { settleDailyEcology, tickDailyWorldEvents, tickYearBoundaryWorldEvents } from './dailyWorldEvents';
import { applyDailyWeatherEffects, updateWeather } from './worldEvents';

// Chronicles
import { advanceValleyChronicle, VALLEY_CHAPTERS } from './valleyChronicle';
import { tickWildkinChronicle } from './wildkinChronicle';
import { profileStart, profileEnd } from './performanceProfiler';
import {
  DAILY_PHASE_HOURS,
  TICKS_PER_HOUR,
  getAbsoluteCalendarDay,
  getTickOfDay,
  isDayCloseTick,
} from './dayCycleClock';

// ==================== DAILY LAYER ENTRYPOINT ====================

export function tickLayerDaily(
  state: WorldState,
  ctx: TickContext,
  allAlive: Entity[],
): void {
  // Phase gates compare the exact tick of day: the day close shares the 23:00 hour, so an hour
  // comparison would run the construction and training phases a second time.
  const tickOfDay = getTickOfDay(state.tick);
  const isPhase = (hour: number): boolean => tickOfDay === hour * TICKS_PER_HOUR;

  // 00:00 — settle the completed day's weather and grass, then select the new day's weather.
  // Attendance itself closed at the previous day's final tick.
  if (isPhase(DAILY_PHASE_HOURS.dayStart)) {
    tickYearBoundaryWorldEvents(state);
    const stage1 = profileStart();
    applyDailyWeatherEffects(state);
    profileEnd('daily.applyDailyWeatherEffects', stage1);
    const stage9 = profileStart();
    tickGrassDaily(state, ctx, allAlive);
    profileEnd('daily.tickGrassDaily', stage9);
    updateWeather(state);
  }

  // 06:00 — social layers; the living list excludes later same-day arrivals.
  if (isPhase(DAILY_PHASE_HOURS.relationships)) {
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

  // Apprentices train at 23:00 after even the latest ordinary work shift, while the witnessed
  // attendance the training gate reads still exists.
  if (isPhase(DAILY_PHASE_HOURS.construction)) {
    const stage5 = profileStart();
    advanceApprenticeships(state, allAlive, playerHumansFrom(allAlive));
    profileEnd('daily.advanceApprenticeships', stage5);
  }

  // 18:00 — election promises, the chronicle and the production-day stage snapshot.
  if (isPhase(DAILY_PHASE_HOURS.worldEvents)) {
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
    const stage10 = profileStart();
    tickWildkinChronicle(state, ctx);
    profileEnd('daily.tickWildkinChronicle', stage10);
    // Production now settles at the day close, so the pre-warning ecology stage is captured here:
    // the evening world-events pass can still move the valley stage after this point.
    state.productionDeferred = true;
    state.productionValleyStage = state.valleyStage ?? 'stable';
  }

  // Audiences belong to the evening civic phase, not the day close.
  if (isPhase(DAILY_PHASE_HOURS.production)) {
    tickScheduledTownHallAudiences(state, ctx.updatedBuildings, ctx.playerHumans, ctx.buildingById);
  }

  // 18:00 — population, world events and challenges, after this day's spawns. World events defer
  // the ecology settlement to the day close while production is pending.
  if (isPhase(DAILY_PHASE_HOURS.worldEvents)) {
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

  // 23:55 — the single calendar-day close (D8): every attendance-dependent settlement reads the
  // complete day, in the established order, before the one counter reset.
  if (isDayCloseTick(state.tick)) {
    const closeDay = getAbsoluteCalendarDay(state.tick);
    // A day whose production the pre-close pipeline already paid is not paid twice.
    if (state.productionSettledDay !== closeDay) {
      const stage11 = profileStart();
      tickDailyBuildingEconomy(state, ctx, allAlive);
      profileEnd('daily.tickDailyBuildingEconomy', stage11);
      state.productionSettledDay = closeDay;
    }
    state.productionDeferred = false;
    state.productionValleyStage = undefined;

    // Ecology observes the same final attendance, after production and before construction.
    if (state.ecologySettlementPending) {
      settleDailyEcology(state, ctx, allAlive);
    }

    // Construction closes after production, so a site finished tonight cannot produce today.
    const constructionStart = profileStart();
    tickBuildingProgress(state, ctx.buildingById);
    profileEnd('daily.tickBuildingProgress', constructionStart);

    // Idle-skill protection reads the completed day's practiced trade before the counters clear.
    for (const human of ctx.playerHumans) {
      if (human.alive && human.age >= HUMAN_ADULT_MIN_AGE) {
        decayIdleSkills(human, getPracticedJobForCompletedDay(human, ctx.buildingById));
      }
    }

    const settleStart = profileStart();
    settleDailyVillageWorkAttendance(
      state, ctx.playerHumans, ctx.buildingById, ctx.byType[EntityType.Werewolf],
    );
    profileEnd('daily.settleDailyVillageWorkAttendance', settleStart);
    state.dayCloseVersion = 1;
  }
}
