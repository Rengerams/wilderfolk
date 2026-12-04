import type { Building, Entity, WorldState } from './gameTypes';
import { EntityType } from './gameTypes';
import { isPlayerHumanShiftOwner } from './playerHuman';
import { getAbsoluteCalendarDay } from './dayCycleClock';
import { recordCareerWork } from './careers/careerHistory';
import { advanceCareerProgression } from './careers/careerProgression';
import { settleDailyWorkAttendance } from './workAttendance';
import { HUMAN_ADULT_MIN_AGE } from './daycycleconstants';

/**
 * The one daily attendance settlement, run inside the calendar-day close after every attendance
 * consumer has read the completed day. It credits only witnessed current-day work: a scheduled but
 * absent worker earns no career day, and no previous-day hours are ever paid again.
 */
export function settleDailyVillageWorkAttendance(
  state: WorldState,
  humans: readonly Entity[],
  buildingById: ReadonlyMap<number, Building>,
  moonHowlers: readonly Entity[] = [],
): void {
  const completedDay = getAbsoluteCalendarDay(state.tick);
  // A transformed settler's human shift is settled through the same owner as their ordinary one.
  for (let i = 0; i < humans.length + moonHowlers.length; i++) {
    const inMoonForm = i >= humans.length;
    const human = inMoonForm ? moonHowlers[i - humans.length] : humans[i];
    if (!human.alive || human.age < HUMAN_ADULT_MIN_AGE) continue;
    if (inMoonForm && (human.type !== EntityType.Werewolf || !isPlayerHumanShiftOwner(human))) continue;
    const result = settleDailyWorkAttendance(human, buildingById);
    if (result.practicedJob == null || result.attendedSiteId == null || result.workedHours <= 0) continue;
    const site = buildingById.get(result.attendedSiteId);
    if (!site) continue;
    if (recordCareerWork(human, site, result.practicedJob, completedDay, result.workedHours)) {
      advanceCareerProgression(human, result.practicedJob, completedDay, 'work');
    }
  }
}
