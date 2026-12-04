import type { Building, Entity, WorldState } from './gameTypes';
import { EntityType } from './gameTypes';
import { isPlayerHumanShiftOwner } from './playerHuman';
import { getAbsoluteCalendarDay, isWorkDay } from './dayCycleClock';
import { recordCareerWork } from './careers/careerHistory';
import { advanceCareerProgression } from './careers/careerProgression';
import { settleDailyWorkAttendance } from './workAttendance';
import { HUMAN_ADULT_MIN_AGE } from './daycycleconstants';
import { decayIdleSkills } from './skills';

/** Close the current calendar day after its last realtime work sample. */
export function settleDailyVillageWorkAttendance(
  state: WorldState,
  humans: readonly Entity[],
  buildingById: ReadonlyMap<number, Building>,
  moonHowlers: readonly Entity[] = [],
): void {
  const day = getAbsoluteCalendarDay(state.tick);
  const preserveIdleHistory = !isWorkDay(state.tick);
  for (let i = 0; i < humans.length + moonHowlers.length; i++) {
    const human = i < humans.length ? humans[i] : moonHowlers[i - humans.length];
    if (!human.alive || human.age < HUMAN_ADULT_MIN_AGE || !isPlayerHumanShiftOwner(human)
      || (i >= humans.length && human.type !== EntityType.Werewolf)) continue;
    const result = settleDailyWorkAttendance(human, buildingById, preserveIdleHistory);
    decayIdleSkills(human, result.practicedJob);
    const site = result.attendedSiteId == null ? undefined : buildingById.get(result.attendedSiteId);
    const job = result.practicedJob;
    if (site && job && recordCareerWork(human, site, job, day, result.workedHours)) {
      advanceCareerProgression(human, job, day, 'work');
    }
  }
}
