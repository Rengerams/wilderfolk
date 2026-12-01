import { describe, expect, it } from 'vitest';
import { evaluateWorkerFit } from '../src/game/careers/workerFit';
import { setVocationalDiagnosticSink, type VocationalDiagnosticEvent } from '../src/game/careers/vocationalDiagnostics';
import { increaseEntitySkill } from '../src/game/skills';
import { evaluateAptitudeInfluence } from '../src/game/personality/traitEvaluation';
import { JOB_APTITUDE_ACTIVITIES, VOCATIONAL_APTITUDE_BALANCE } from '../src/game/personality/activityAptitudes';
import { assignWorkerInPlace, staffConstructionCrews } from '../src/game/workforce';
import { commuteQuarterHourBand } from '../src/game/commuteReach';
import { JobType, BuildingType } from '../src/game/gameTypes';
import { human, building } from '../src/test/factories';
import { genomeFrom } from './helpers/genome';

describe('optional worker fit after stable commute and skill ranking', () => {
  it('does not mutate missing skills while explaining current aptitudes and worked experience', () => {
    const h = human(1, { genomeV2: genomeFrom({ discipline: 90 }), skills: undefined,
      careerHistory: { farmer: { days: 10, lastDay: 9 } } });
    const before = structuredClone(h);
    const fit = evaluateWorkerFit(h, JobType.Farmer, true);
    expect(fit.creditedDays).toBe(10);
    expect(fit.aptitudeFactor).toBeGreaterThan(1);
    expect(fit.reasons?.length).toBeGreaterThan(0);
    expect(h).toEqual(before);
  });

  it('may select more experienced worker only on a truly identical commute and skill', () => {
    const site = building(10, BuildingType.Farm);
    const first = human(1, { x: 10, y: 10, skills: { farmer: 30 } });
    const second = human(2, { x: 10, y: 10, skills: { farmer: 30 },
      careerHistory: { farmer: { days: 100, lastDay: 101 } } });
    expect(assignWorkerInPlace(site, [first, second], [site])).toBe(true);
    expect(second.workerBuildingId).toBe(site.id);
    expect(first.workerBuildingId).toBeUndefined();
  });

  it('never moves a closer worker or a settled employee for better DNA/experience', () => {
    const site = building(10, BuildingType.Farm);
    const close = human(1, { x: 10, y: 10, skills: { farmer: 10 } });
    const far = human(2, { x: 40, y: 10, genomeV2: genomeFrom({ discipline: 90 }), skills: { farmer: 100 },
      careerHistory: { farmer: { days: 1000, lastDay: 1001 } } });
    expect(assignWorkerInPlace(site, [far, close], [site])).toBe(true);
    expect(close.workerBuildingId).toBe(site.id);
    expect(far.workerBuildingId).toBeUndefined();

    const other = building(11, BuildingType.Farm, { occupants: [2] });
    const settled = human(2, { workerBuildingId: 11, job: JobType.Farmer,
      genomeV2: genomeFrom({ discipline: 90 }), skills: { farmer: 100 } });
    const idle = human(3, { x: 10, y: 10 });
    const vacancy = building(12, BuildingType.Farm);
    expect(assignWorkerInPlace(vacancy, [settled, idle], [other, vacancy])).toBe(true);
    expect(settled.workerBuildingId).toBe(11);
    expect(idle.workerBuildingId).toBe(12);
  });

  it('keeps first encountered candidate when all criteria are equal', () => {
    const site = building(10, BuildingType.Farm);
    const first = human(11, { x: 10, y: 10 });
    const second = human(2, { x: 10, y: 10 });
    expect(assignWorkerInPlace(site, [first, second], [site])).toBe(true);
    expect(first.workerBuildingId).toBe(10);
    expect(second.workerBuildingId).toBeUndefined();
  });
});


it('ranks distinct vocational talents rather than one routine factor for every job', () => {
  const person = human(1, { genomeV2: genomeFrom({ sociability: 95, cooperation: 90, flexibility: 90, discipline: 10, persistence: 10 }) });
  expect(evaluateWorkerFit(person, JobType.Hotelier).aptitudeFactor).toBeGreaterThan(1);
  expect(evaluateWorkerFit(person, JobType.Miner).aptitudeFactor).toBeLessThan(1);
  expect(evaluateWorkerFit(person, undefined).aptitudeFactor).toBe(1);
});

it('uses aptitude for a vacancy even when nearby candidates have different earned skills', () => {
  const site = building(10, BuildingType.Farm);
  const neutral = human(1, { x: 10, y: 10, skills: { farmer: 1 }, genomeV2: genomeFrom() });
  const talented = human(2, { x: 10, y: 10, skills: {}, genomeV2: genomeFrom({ discipline: 95, persistence: 95, sociability: 5 }) });
  expect(evaluateWorkerFit(talented, JobType.Farmer).selectionScore).toBeGreaterThan(1);
  expect(assignWorkerInPlace(site, [neutral, talented], [site])).toBe(true);
  expect(talented.workerBuildingId).toBe(site.id);
  expect(talented.skills?.farmer ?? 0).toBe(0);
});

it('quantizes commute bands consistently at quarter-hour boundaries', () => {
  for (const boundary of [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]) {
    expect(commuteQuarterHourBand(boundary - Number.EPSILON)).toBe(boundary * 4);
    expect(commuteQuarterHourBand(boundary + Number.EPSILON)).toBe(boundary * 4);
    expect(commuteQuarterHourBand(boundary - 1 / 3600)).toBe(boundary * 4 - 1);
    expect(commuteQuarterHourBand(boundary + 1 / 3600)).toBe(boundary * 4);
  }
});


it('ignores historical unemployment skill in every vocational read', () => {
  const skills = { settler: 80, unemployed: 99, farmer: 13 };
  const person = human(1, { skills });
  for (const job of [undefined, null, 'settler' as JobType, 'unemployed' as JobType]) {
    expect(evaluateWorkerFit(person, job)).toMatchObject({ skill: 0, aptitudeFactor: 1, selectionScore: 0, creditedDays: 0 });
  }
  expect(person.skills).toEqual({ settler: 80, unemployed: 99, farmer: 13 });
});

it.each([false, true])('construction selects best fit and retains input order on exact ties (reverse=%s)', reverse => {
  const site = building(10, BuildingType.House, { completed: false });
  const weaker = human(1, { skills: { builder: 10 } });
  const first = human(2, { skills: { builder: 80 } });
  const second = human(3, { skills: { builder: 80 } });
  const ordered = reverse ? [weaker, second, first] : [weaker, first, second];
  staffConstructionCrews(ordered, [site]);
  expect(site.occupants[0]).toBe(reverse ? second.id : first.id);
});


it('amplifies vocational DNA without changing the general activity factor or the skill ceiling', () => {
  const person = human(1, { genomeV2: genomeFrom({ discipline: 70, persistence: 65, flexibility: 40 }) });
  const general = evaluateAptitudeInfluence(person, 'routineWork');
  const fit = evaluateWorkerFit(person, JobType.Farmer);
  expect(general.factor).toBeGreaterThan(1);
  expect(fit.aptitudeFactor - 1).toBeCloseTo(3 * (general.factor - 1), 10);
  expect(evaluateAptitudeInfluence(person, 'routineWork')).toEqual(general);
  expect(evaluateWorkerFit(human(2, { genomeV2: genomeFrom() }), JobType.Farmer).aptitudeFactor).toBe(1);
});

it('bounds extreme vocational profiles in both directions and keeps experience dominant over large gaps', () => {
  const strong = human(1, { genomeV2: genomeFrom({ discipline: 100, persistence: 100, flexibility: 0, curiosity: 0 }) });
  const weak = human(2, { genomeV2: genomeFrom({ discipline: 0, persistence: 0, flexibility: 100, curiosity: 100 }), skills: { farmer: 100 } });
  for (const job of Object.values(JobType)) {
    const activity = JOB_APTITUDE_ACTIVITIES[job];
    for (const person of [strong, weak]) {
      const fit = evaluateWorkerFit(person, job);
      expect(fit.aptitudeFactor).toBeGreaterThanOrEqual(1 - VOCATIONAL_APTITUDE_BALANCE.cap);
      expect(fit.aptitudeFactor).toBeLessThanOrEqual(1 + VOCATIONAL_APTITUDE_BALANCE.cap);
      expect(fit.aptitudeFactor).toBe(evaluateAptitudeInfluence(person, activity, { vocational: true }).factor);
    }
  }
  expect(evaluateWorkerFit(strong, JobType.Farmer).aptitudeFactor).toBeGreaterThan(1.1);
  expect(evaluateWorkerFit(weak, JobType.Farmer).aptitudeFactor).toBeLessThan(0.9);
  expect(evaluateWorkerFit(weak, JobType.Farmer).selectionScore).toBeGreaterThan(evaluateWorkerFit(strong, JobType.Farmer).selectionScore);
});


it('records real hiring and skill receipts without changing simulation results', () => {
  const people = [
    human(1, { x: 10, y: 10, skills: { farmer: 1 }, genomeV2: genomeFrom() }),
    human(2, { x: 10, y: 10, skills: {}, genomeV2: genomeFrom({ discipline: 95, persistence: 95, sociability: 5 }) }),
  ];
  const site = building(10, BuildingType.Farm);
  const control = structuredClone(people);
  const controlSite = structuredClone(site);
  expect(assignWorkerInPlace(controlSite, control, [controlSite])).toBe(true);
  increaseEntitySkill(control[1], JobType.Farmer, 0.2);

  const events: VocationalDiagnosticEvent[] = [];
  setVocationalDiagnosticSink(event => events.push(event));
  try {
    expect(assignWorkerInPlace(site, people, [site])).toBe(true);
    increaseEntitySkill(people[1], JobType.Farmer, 0.2);
  } finally {
    setVocationalDiagnosticSink(undefined);
  }
  expect(people).toEqual(control);
  expect(site).toEqual(controlSite);
  expect(events).toContainEqual(expect.objectContaining({ kind: 'selection', selectedId: 2,
    candidates: expect.arrayContaining([expect.objectContaining({ id: 1 }), expect.objectContaining({ id: 2 })]) }));
  expect(events).toContainEqual(expect.objectContaining({ kind: 'assignment', personId: 2, job: JobType.Farmer }));
  expect(events).toContainEqual(expect.objectContaining({ kind: 'skill-credit', personId: 2,
    base: 0.2, before: 0, after: evaluateWorkerFit(people[1], JobType.Farmer).skill }));
});
