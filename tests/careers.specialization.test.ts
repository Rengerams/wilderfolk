import { describe, expect, it } from 'vitest';
import { gameTick } from '../src/game/gameEngine';
import { initGame } from '../src/game/worldGen';
import { TICKS_PER_HOUR, tickAtDailyPhase } from '../src/game/dayCycleClock';
import { BuildingType, JobType } from '../src/game/gameTypes';
import { human, finishedBuilding, building } from '../src/test/factories';
import { recordPresentWorkTick, recordScheduleWorkTick } from '../src/game/workAttendance';
import { CAREER_SPECIALIZATION, getCareerSpecialization } from '../src/game/careers/careerProgression';
import { getWorkerSkillMultiplier } from '../src/game/skills';
import { rebuildEntityByIdMap } from '../src/game/entityIndex';
import { invalidateCachedEntityByType } from '../src/game/entityTypeCache';
import { genomeFrom } from './helpers/genome';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import PersonalityCareerDetails from '../src/components/PersonalityCareerDetails';
import type { Entity, WorldState } from '../src/game/gameTypes';

function closeWorkday(world: WorldState, day: number): void {
  world.villageLeaderId = null;
  world.electionCeremony = null;
  world.pendingElectionYear = null;
  rebuildEntityByIdMap(world);
  invalidateCachedEntityByType(world);
  world.tick = tickAtDailyPhase(day, 'workdayClose') - 1;
  world.productionDeferred = true;
  world.constructionSettlementPending = true;
  gameTick(world, { minX: 0, maxX: 1000, minY: 0, maxY: 1000 });
}

function witnessBuilder(person: Entity, siteId: number, presence: 'post' | 'field' = 'post'): void {
  recordScheduleWorkTick(person, TICKS_PER_HOUR, siteId, JobType.Builder);
  recordPresentWorkTick(person, TICKS_PER_HOUR, siteId, presence);
}

describe('construction career receipts', () => {
  it('credits a paid witnessed Builder day once across sites, including a site finished at close', () => {
    const world = initGame({ seed: 4242, skipTerrain: true });
    const first = building(10001, BuildingType.Farm, { x: 100, y: 120, completed: false, constructionProgress: 99 });
    const second = building(10002, BuildingType.Mine, { x: 220, y: 120, completed: false, constructionProgress: 0 });
    const existing = finishedBuilding(10003, BuildingType.Farm, { x: 340, y: 120 });
    const finishing = human(9001, { careerHistory: { builder: { days: 14, lastDay: 14 } } });
    const both = human(9002);
    const absent = human(9003);
    const field = human(9004);
    const legacy = human(9005, {
      scheduleWorkedTicksToday: TICKS_PER_HOUR,
      scheduleWorkedSiteIdToday: second.id,
      scheduleWorkedJobToday: JobType.Builder,
      schedulePresentTicksToday: TICKS_PER_HOUR,
      schedulePresentSiteIdToday: second.id,
    });
    const completed = human(9006);
    const vanished = human(9007);
    first.occupants = [finishing.id, both.id, absent.id];
    second.occupants = [field.id, legacy.id];
    witnessBuilder(finishing, first.id);
    witnessBuilder(both, first.id);
    witnessBuilder(both, second.id);
    recordScheduleWorkTick(absent, TICKS_PER_HOUR, first.id, JobType.Builder);
    witnessBuilder(field, second.id, 'field');
    witnessBuilder(completed, existing.id);
    witnessBuilder(vanished, 99999);
    world.entities = [finishing, both, absent, field, legacy, completed, vanished];
    world.buildings = [first, second, existing];
    closeWorkday(world, 20);

    expect(first.completed).toBe(true);
    expect(second.constructionProgress).toBeGreaterThan(0);
    expect(finishing.careerHistory).toEqual({ builder: { days: 15, lastDay: 20 } });
    expect(finishing.careerMilestones?.builder).toEqual({ tier: 'practiced', tierAtDay: 20 });
    expect(both.careerHistory).toEqual({ builder: { days: 1, lastDay: 20 } });
    for (const person of [absent, field, legacy, completed, vanished]) {
      expect(person.careerHistory?.builder).toBeUndefined();
    }
    gameTick(world, { minX: 0, maxX: 1000, minY: 0, maxY: 1000 });
    expect(finishing.careerHistory?.builder?.days).toBe(15);
    expect(both.careerHistory?.builder?.days).toBe(1);
  });
});

describe('advanced trade specialization', () => {
  it('requires both observed days and maintained skill; service effects are distinct from production', () => {
    const { days, skill, outputFactor } = CAREER_SPECIALIZATION;
    expect(getCareerSpecialization(JobType.Farmer, days, skill)).toEqual({
      title: 'Agricultural specialist', active: true, outputFactor,
    });
    expect(getCareerSpecialization(JobType.Farmer, days - 1, skill)?.outputFactor).toBe(1);
    expect(getCareerSpecialization(JobType.Farmer, days, skill - 0.01)?.outputFactor).toBe(1);
    expect(getCareerSpecialization(JobType.Farmer, Number.NaN, skill)?.active).toBe(false);
    expect(getCareerSpecialization(JobType.Doctor, days, skill)).toEqual({
      title: 'Medical specialist', active: true, outputFactor: 1,
      service: { label: 'treatment stamina recovery', factor: CAREER_SPECIALIZATION.serviceFactor },
    });
    expect(getCareerSpecialization(JobType.Priest, days, skill)).toBeUndefined();
  });

  it('raises the actual attended crew multiplier only for specialization in its own trade', () => {
    const { days, skill, outputFactor } = CAREER_SPECIALIZATION;
    const senior = human(1, { genomeV2: genomeFrom(), skills: { farmer: skill, miner: skill, builder: skill },
      careerHistory: { farmer: { days, lastDay: days } } });
    const junior = human(2, { genomeV2: genomeFrom(), skills: { farmer: skill } });
    const world = initGame({ seed: 13, skipTerrain: true });
    world.entities = [senior, junior];
    const site = finishedBuilding(10, BuildingType.Farm, { occupants: [senior.id, junior.id] });
    const index = new Map(world.entities.map(person => [person.id, person]));
    const baseline = 1 + skill * 0.02;
    expect(getWorkerSkillMultiplier(world, site, index, 'production', new Set([junior.id]))).toBeCloseTo(baseline, 8);
    expect(getWorkerSkillMultiplier(world, site, index, 'production', new Set([senior.id]))).toBeCloseTo(baseline * outputFactor, 8);
    expect(getWorkerSkillMultiplier(world, site, index, 'production', new Set([senior.id, junior.id]))).toBeCloseTo(baseline * (1 + outputFactor) / 2, 8);
    const mine = finishedBuilding(11, BuildingType.Mine, { occupants: [senior.id] });
    expect(getWorkerSkillMultiplier(world, mine, index, 'production', new Set([senior.id]))).toBeCloseTo(baseline, 8);
    expect(getWorkerSkillMultiplier(world, site, index, 'construction', new Set([senior.id]))).toBeCloseTo(baseline, 8);
  });

  it('increases actual farm production at final settlement without paying absent specialists', () => {
    const { days, skill } = CAREER_SPECIALIZATION;
    const outputs: number[] = [];
    for (const [history, present] of [[days - 1, true], [days, true], [days, false]] as const) {
      const world = initGame({ seed: 422, skipTerrain: true });
      const farmer = human(9001, { genomeV2: genomeFrom(), job: JobType.Farmer, workerBuildingId: 10001,
        skills: { farmer: skill }, careerHistory: { farmer: { days: history, lastDay: days } } });
      const farm = finishedBuilding(10001, BuildingType.Farm, { occupants: [farmer.id], x: 200, y: 200 });
      world.entities = [farmer];
      world.buildings = [farm];
      world.resources.food = 0;
      recordScheduleWorkTick(farmer, 9 * TICKS_PER_HOUR);
      if (present) recordPresentWorkTick(farmer, 9 * TICKS_PER_HOUR);
      closeWorkday(world, days + 1);
      outputs.push(world.economyLedger?.produced.farms ?? 0);
    }
    expect(outputs[0]).toBeGreaterThan(0);
    expect(outputs[1]).toBeGreaterThan(outputs[0]);
    expect(outputs[2]).toBe(0);
  });

  it('reveals the exact active bonus and the inactive requirement in the inspector', () => {
    const { days, skill, outputFactor } = CAREER_SPECIALIZATION;
    const person = human(1, { skills: { builder: skill }, careerHistory: { builder: { days, lastDay: days } } });
    const active = renderToStaticMarkup(createElement(PersonalityCareerDetails, { entity: person }));
    expect(active).toContain(`Construction specialist — ×${outputFactor.toFixed(2)} output factor`);
    person.skills!.builder = skill - 1;
    const inactive = renderToStaticMarkup(createElement(PersonalityCareerDetails, { entity: person }));
    expect(inactive).toContain(`requires ${days} credited days and maintained skill ${skill}`);
  });
});
