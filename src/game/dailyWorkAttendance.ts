/**
 * Daily work attendance: the one calendar-day close that credits witnessed work and then clears the
 * day's counters. Physical penalties live in `simulation/humanPhysiology`; no fatigue exists here.
 */
import type { Building, Entity, WorldState } from './gameTypes';
import { EntityType } from './gameTypes';
import { isPlayerHumanShiftOwner } from './playerHuman';
import { getAbsoluteCalendarDay } from './dayCycleClock';
import { recordCareerWork } from './careers/careerHistory';
import { advanceCareerProgression } from './careers/careerProgression';
import { settleDailyWorkAttendance } from './workAttendance';
import { HUMAN_ADULT_MIN_AGE } from './daycycleconstants';

/**
 * Settles every eligible settler's completed day exactly once: witnessed hours become career credit,
 * then the counters reset. Runs at the calendar day's final tick, after every attendance-dependent
 * reader has seen the complete day.
 */
export function settleDailyVillageWorkAttendance(
  state: WorldState,
  humans: readonly Entity[],
  buildingById: ReadonlyMap<number, Building>,
  moonHowlers: readonly Entity[] = [],
): void {
  const completedDay = getAbsoluteCalendarDay(state.tick);

  // Settle a transformed settler's previous human shift too; the shift owner decides who counts.
  for (let i = 0; i < humans.length + moonHowlers.length; i++) {
    const inMoonForm = i >= humans.length;
    const human = inMoonForm ? moonHowlers[i - humans.length] : humans[i];
    if (!human.alive || human.age < HUMAN_ADULT_MIN_AGE) continue;
    if (inMoonForm && (human.type !== EntityType.Werewolf || !isPlayerHumanShiftOwner(human))) continue;
    const result = settleDailyWorkAttendance(human, buildingById);
    // D6: only actual witnessed work is credited — a scheduled shift with no attendance pays nothing.
    if (result.workedHours <= 0) continue;
    const site = result.attendedSiteId == null ? undefined : buildingById.get(result.attendedSiteId);
    const job = result.practicedJob;
    if (site && job && recordCareerWork(human, site, job, completedDay, result.workedHours)) {
      advanceCareerProgression(human, job, completedDay, 'work');
    }
  }
}
