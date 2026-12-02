import type { WorldState } from '../../src/game/gameTypes';
import { JobType } from '../../src/game/gameTypes';
import { isPlayerHuman } from '../../src/game/playerHuman';
import { buildWorkplaceIndexes, resolveHumanWorkplace } from '../../src/game/workforceSummary';
import { evaluateWorkerFit, type WorkerFit } from '../../src/game/careers/workerFit';
import { getJobForBuilding, MAX_SKILL } from '../../src/game/skills';
import { HUMAN_ADULT_MIN_AGE } from '../../src/game/daycycleconstants';
import { isImprisoned } from '../../src/game/housingModel';

/** Read-only population census; no routes are priced and no eligibility is inferred from DNA. */
export function observeVocationalPopulation(world: WorldState) {
  const people = world.entities.filter(person => person.alive && isPlayerHuman(person));
  const indexes = buildWorkplaceIndexes(world.entities, world.buildings);
  const jobs = Object.values(JobType);
  const citizens = people.map(person => {
    const { workplace, trainingSite } = resolveHumanWorkplace(person, world.buildings, world.entities, indexes);
    const job = workplace ? getJobForBuilding(workplace.type, workplace.completed ? 'production' : 'construction') : undefined;
    const availableAdult = person.age >= HUMAN_ADULT_MIN_AGE && !isImprisoned(person) && !person.raidDeploymentId;
    const fits = {} as Record<string, WorkerFit>;
    for (const trade of jobs) fits[trade] = evaluateWorkerFit(person, trade);
    return {
      id: person.id, generation: person.generation ?? null, motherId: person.motherId ?? null,
      fatherId: person.fatherId ?? null, age: person.age, genome: person.genomeV2 ?? null,
      job: job ?? null, workplaceId: workplace?.id ?? null, training: trainingSite != null,
      apprenticeOfId: person.apprenticeOfId ?? null, availableAdult,
      idle: availableAdult && !workplace && person.apprenticeOfId == null && person.workerBuildingId == null,
      milestones: person.careerMilestones ?? {}, fits,
    };
  });
  const byJob = jobs.map(job => {
    const assigned = citizens.filter(person => person.availableAdult && person.job === job && !person.training);
    const idle = citizens.filter(person => person.idle);
    const factors = assigned.map(person => person.fits[job].aptitudeFactor);
    return { job, assigned: assigned.length, idleAdults: idle.length,
      assignedMeanFactor: assigned.length ? factors.reduce((sum, factor) => sum + factor, 0) / assigned.length : null,
      idleMeanFactor: idle.length ? idle.reduce((sum, person) => sum + person.fits[job].aptitudeFactor, 0) / idle.length : null,
      assignedNegative: factors.filter(factor => factor < 1).length,
      assignedSkill100: assigned.filter(person => person.fits[job].skill >= MAX_SKILL).length,
      assignedMeanSkill: assigned.length ? assigned.reduce((sum, person) => sum + person.fits[job].skill, 0) / assigned.length : null,
      activeTrainees: citizens.filter(person => person.training && person.job === job).length,
    };
  });
  const byGeneration = [...new Set(citizens.map(person => person.generation))].map(generation => {
    const group = citizens.filter(person => person.generation === generation);
    return { generation, count: group.length, genomes: group.filter(person => person.genome != null).length,
      jobs: jobs.map(job => {
        const factors = group.filter(person => person.genome != null).map(person => person.fits[job].aptitudeFactor).sort((a, b) => a - b);
        return { job, count: factors.length,
          p05: factors.length ? factors[Math.floor((factors.length - 1) * 0.05)] : null,
          p50: factors.length ? factors[Math.floor((factors.length - 1) * 0.50)] : null,
          p95: factors.length ? factors[Math.floor((factors.length - 1) * 0.95)] : null,
          over5: factors.filter(factor => Math.abs(factor - 1) >= 0.05).length,
          over10: factors.filter(factor => Math.abs(factor - 1) >= 0.10).length,
          over20: factors.filter(factor => Math.abs(factor - 1) >= 0.20).length,
        };
      }),
    };
  });
  return { citizens, byJob, byGeneration };
}
