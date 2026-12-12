/**
 * Rendered inspector behaviour: inherited aptitudes, derived highlights, the simulation's activity
 * factors, advisory job fit and witnessed career facts — every expectation read from its owner.
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import PersonalityCareerDetails from '../src/components/PersonalityCareerDetails';
import SelectedEntityPanel from '../src/components/SelectedEntityPanel';
import { APTITUDE_DEFS, APTITUDE_IDS } from '../src/game/settlerTraits';
import { evaluateWorkerFit } from '../src/game/careers/workerFit';
import { CAREER_TIER_LABELS } from '../src/game/careers/careerProgression';
import { BuildingType, EntityType, JOB_LABELS, JobType } from '../src/game/gameTypes';
import { PREGNANCY_TICKS } from '../src/game/dayCycle';
import { citizenFullName } from '../src/game/citizenId';
import type { Entity, WorldState } from '../src/game/gameTypes';
import { isPlayerHuman } from '../src/game/playerHuman';
import { initGame } from '../src/game/worldGen';
import { finishedBuilding, human } from '../src/test/factories';
import { TICKS_PER_HOUR } from '../src/game/dayCycleClock';
import { genomeFrom } from './helpers/genome';

const ROUTINE_GENOME = genomeFrom({ discipline: 95, persistence: 95, flexibility: 10, curiosity: 10 });

function render(entity: Entity): string {
  return renderToStaticMarkup(createElement(PersonalityCareerDetails, { entity }));
}

function renderPanel(entity: Entity, state: WorldState): string {
  return renderToStaticMarkup(createElement(SelectedEntityPanel, {
    entity,
    allEntities: state.entities,
    state,
    onOpenFamilyTree: () => {},
  }));
}

function livingSettler(state: WorldState): Entity {
  const settler = state.entities.find((entity) => entity.alive && isPlayerHuman(entity));
  if (!settler) throw new Error('the seeded colony has no living settler');
  return settler;
}

describe('personality and career inspector', () => {
  it('shows a sword only for an active equipped soldier and renders no equipment row for other settlers', () => {
    const state = initGame({ skipTerrain: true, seed: 2944 });
    state.tick = 10 * TICKS_PER_HOUR;
    state.unlockedTechs.push('defense_8', 'defense_9');
    state.villageForge = { activeOrder: null, progress: 0, completed: { iron_swords: true, scale_mail: true } };
    const soldier = human(901, { job: JobType.Soldier, workerBuildingId: 903 });
    const farmer = human(902, { job: JobType.Farmer });
    const guard = human(904, { job: JobType.PrisonGuard, workerBuildingId: 905 });
    state.entities.push(soldier, farmer, guard);
    state.buildings.push(
      finishedBuilding(903, BuildingType.Barracks, { occupants: [soldier.id] }),
      finishedBuilding(905, BuildingType.Prison, { occupants: [guard.id] }),
      finishedBuilding(906, BuildingType.Blacksmith),
    );
    expect(renderPanel(soldier, state)).toContain('Iron sword &amp; scale mail');
    for (const entity of [farmer, guard]) {
      const markup = renderPanel(entity, state);
      expect(markup).not.toContain('Village gear');
      expect(markup).not.toContain('Iron sword');
      expect(markup).not.toContain('scale mail');
    }
    state.tick = 23 * TICKS_PER_HOUR;
    expect(renderPanel(soldier, state)).not.toContain('Iron sword');
    state.tick = 10 * TICKS_PER_HOUR;
    state.villageForge.completed.iron_swords = false;
    expect(renderPanel(soldier, state)).not.toContain('Iron sword');
  });

  it('names all fourteen inherited aptitudes', () => {
    const markup = render(human(1, { genomeV2: genomeFrom(), job: JobType.Farmer }));
    expect(markup).toContain('Inherited aptitudes');
    for (const id of APTITUDE_IDS) {
      expect(markup, id).toContain(APTITUDE_DEFS[id].label);
    }
  });

  it('derives read-only highlight descriptors from the person own strongest deviations', () => {
    const markup = render(human(1, { genomeV2: genomeFrom({ sociability: 95, composure: 5 }) }));
    expect(markup).toContain('Most distinctive');
    expect(markup).toContain(APTITUDE_DEFS.sociability.high);
    expect(markup).toContain(APTITUDE_DEFS.composure.low);
  });

  it('shows the real activity result the simulation uses', () => {
    const markup = render(human(1, { genomeV2: ROUTINE_GENOME, job: JobType.Farmer }));
    expect(markup).toContain('Activity effect');
    expect(markup).toContain('Farming and routine production');
    const fit = evaluateWorkerFit({ genomeV2: ROUTINE_GENOME }, JobType.Farmer);
    expect(markup).toContain(`aptitude ×${fit.aptitudeFactor.toFixed(2)}`);
  });

  it('labels aptitude as a potential job fit for the current trade only', () => {
    const farmer = render(human(1, { genomeV2: ROUTINE_GENOME, job: JobType.Farmer }));
    expect(farmer).toContain(`Potential job fit — ${JOB_LABELS[JobType.Farmer]}`);
    expect(farmer).toContain(`${APTITUDE_DEFS.discipline.label}: ${APTITUDE_DEFS.discipline.high}`);
    // A neutral profile has no catalogued production effect, and says so.
    const smith = render(human(2, { genomeV2: genomeFrom(), job: JobType.Blacksmith }));
    expect(smith).toContain('No personality effect on this trade');
  });

  it('switches with the selected person and never carries the previous record', () => {
    const farmer = render(human(1, {
      genomeV2: ROUTINE_GENOME,
      job: JobType.Farmer,
      skills: { [JobType.Farmer]: 40 },
      careerHistory: { [JobType.Farmer]: { days: 22, lastDay: 30 } },
    }));
    const smith = render(human(2, {
      genomeV2: genomeFrom({ creativity: 95, reasoning: 90 }),
      job: JobType.Blacksmith,
      careerHistory: { [JobType.Blacksmith]: { days: 4, lastDay: 9 } },
    }));

    expect(farmer).toContain('22 credited days');
    expect(farmer).not.toContain('4 credited days');

    expect(smith).toContain('4 credited days');
    expect(smith).not.toContain('22 credited days');
  });

  it('reports an absent career as no recorded work instead of inferring one', () => {
    expect(render(human(3, { genomeV2: genomeFrom() }))).toContain('No recorded career work yet');
    expect(render(human(3, { genomeV2: genomeFrom() }))).not.toContain('Potential job fit');
    // A saved skill can outlive its record: the row stays, the days stay honestly empty.
    const skilled = render(human(4, { genomeV2: genomeFrom(), skills: { [JobType.Miner]: 12 } }));
    expect(skilled).toContain(`${JOB_LABELS[JobType.Miner]} · skill 12/100`);
    expect(skilled).toContain('No recorded career days.');
  });

  it('shows a saved tier with its attainment day and a genuine apprenticeship date', () => {
    const markup = render(human(4, {
      genomeV2: genomeFrom(),
      job: JobType.Builder,
      careerHistory: { [JobType.Builder]: { days: 61, lastDay: 80 } },
      careerMilestones: { [JobType.Builder]: { tier: 'experienced', tierAtDay: 66, trainedAtDay: 12 } },
    }));
    expect(markup).toContain('61 credited days');
    expect(markup).toContain('last worked colony day 80');
    expect(markup).toContain(CAREER_TIER_LABELS.experienced);
    expect(markup).toContain('reached colony day 66');
    expect(markup).toContain('Apprenticeship completed');
    expect(markup).toContain('colony day 12');
    expect(markup).not.toContain(CAREER_TIER_LABELS.master);
  });

  it('leaves foreign visitors, animals, transformed Moon Howlers and the dead out', () => {
    expect(render(human(5, { faction: 'visitor', genomeV2: genomeFrom() }))).toBe('');
    expect(render(human(6, { type: EntityType.Wolf, genomeV2: genomeFrom() }))).toBe('');
    expect(render(human(7, { type: EntityType.Werewolf, moonHowlerCursed: true, genomeV2: genomeFrom() }))).toBe('');
    expect(render(human(8, { alive: false, genomeV2: genomeFrom() }))).toBe('');
  });

  it('renders without writing to the saved record', () => {
    const person = human(9, {
      genomeV2: genomeFrom({ discipline: 90, composure: 10 }),
      job: JobType.Miner,
      skills: { [JobType.Miner]: 31 },
      careerHistory: { [JobType.Miner]: { days: 16, lastDay: 21 } },
      careerMilestones: { [JobType.Miner]: { tier: 'practiced', tierAtDay: 15 } },
    });
    const before = structuredClone(person);
    render(person);
    expect(person).toEqual(before);
  });

  it('shows overdue pregnancy above 100% against the nominal 24-day date', () => {
    const state = initGame({ seed: 20_261_029 });
    const mother = livingSettler(state);
    mother.pregnant = true;
    mother.pregnancyProgress = Math.round(PREGNANCY_TICKS * 1.02);
    mother.pregnancyDueProgress = Math.round(PREGNANCY_TICKS * 1.12);

    expect(renderPanel(mother, state)).toContain('Pregnant! (102%)');
  });

  it('reaches the panel for a living player settler and is absent for a visitor', () => {
    const state = initGame({ seed: 20_261_029 });
    expect(renderPanel(livingSettler(state), state)).toContain('Personality and career');

    const visitor = human(777, { faction: 'visitor', genomeV2: genomeFrom() });
    expect(renderPanel(visitor, state)).not.toContain('Personality and career');
  });
});

describe('the selected settler reveals the mutual courtship partner', () => {
  it('shows the full partner name even at 0% and the shared progress percentage', () => {
    const state = initGame({ skipTerrain: true, seed: 20261111 });
    const first = human(1201, {
      name: 'Ari', surname: 'Vale', relationshipStatus: 'single',
      courtshipPartnerId: 1202, courtshipProgress: 0,
    });
    const second = human(1202, {
      name: 'Morgan', surname: 'River', relationshipStatus: 'single',
      courtshipPartnerId: 1201, courtshipProgress: 0,
    });
    state.entities = [first, second];
    expect(renderPanel(first, state)).toContain(`Courting ${citizenFullName(second)} (0%)`);

    first.courtshipProgress = 45.75;
    second.courtshipProgress = 45.75;
    expect(renderPanel(first, state)).toContain(`Courting ${citizenFullName(second)} (46%)`);
  });

  it('does not show a former or missing partner as a live courtship', () => {
    const state = initGame({ skipTerrain: true, seed: 20261111 });
    const first = human(1201, {
      name: 'Ari', surname: 'Vale', relationshipStatus: 'single',
      courtshipPartnerId: 1202, courtshipProgress: 38,
    });
    const second = human(1202, {
      name: 'Morgan', surname: 'River', relationshipStatus: 'single',
      courtshipPartnerId: undefined, courtshipProgress: 0,
    });
    state.entities = [first, second];
    expect(renderPanel(first, state)).not.toContain('Courting ');
  });
});

describe('the activity sign comes from the aptitude registry', () => {
  it('reads the registry cost flag instead of naming one activity', () => {
    const source = readFileSync(
      resolve(process.cwd(), 'src/components/PersonalityCareerDetails.tsx'),
      'utf8',
    );
    expect(source).toContain('APTITUDE_ACTIVITIES[result.activity].cost');
    expect(source).not.toContain("result.activity === 'conflict'");
  });
});
