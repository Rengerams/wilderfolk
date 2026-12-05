#!/usr/bin/env node
// Isolates actual duty calls from the full-colony benchmark. Run with Node and the repository's tsx loader.
import { Session } from 'node:inspector/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const [tree, variant] = process.argv.slice(2);
if (!tree || !['legacy', 'current'].includes(variant)) {
  throw new Error('Usage: node --import tsx scripts/perf-duty-lookup.mjs <checkout> <legacy|current>');
}
const moduleAt = (file) => import(pathToFileURL(resolve(tree, file)).href);
const [
  { resolveShift }, hospital, { initGame }, { human, finishedBuilding },
  { BuildingType, JobType }, { rebuildEntityByIdMap }, { TICKS_PER_DAY, TICKS_PER_HOUR },
] = await Promise.all(['game/workDuty','game/hospitalShifts','game/worldGen','test/factories','game/gameTypes','game/entityIndex','game/dayCycleClock'].map(name => moduleAt('src/'+name+'.ts')));
const SEED = 12345;
const DAYS = [1, 2, 4, 5, 6, 8, 9];
const HOURS = [0, 6, 10, 15, 19, 23];
const groups = [
  ['ordinary', BuildingType.Farm, JobType.Farmer, 1260, 6],
  ['hospital', BuildingType.Hospital, JobType.Doctor, 180, 5],
  ['prison', BuildingType.Prison, JobType.PrisonGuard, 160, 4],
  ['legacy-prison', BuildingType.Prison, JobType.PrisonGuard, 20, 5],
  ['venue', BuildingType.Tavern, JobType.Innkeeper, 120, 4],
  ['unassigned', undefined, undefined, 60, 1],
];
const world = initGame({ skipTerrain: true, seed: SEED });
world.entities = [];
world.buildings = [];
const fixtures = [];
const hospitals = [];
for (const [label, type, job, count, size] of groups) {
  const cases = [];
  for (let i = 0; i < count; i += size) {
    const site = type === undefined ? undefined : finishedBuilding(10000+world.buildings.length, type, { x: 100, y: 100, occupants: [] });
    if (site) world.buildings.push(site);
    if (label === 'hospital') hospitals.push(site);
    for (let j = 0; j < size; j++) {
      const entity = human(1+world.entities.length, { job, workerBuildingId: site?.id, age: 30, isJuvenile: false });
      world.entities.push(entity);
      site?.occupants.push(entity.id);
      cases.push([entity, site]);
    }
  }
  fixtures.push([label, cases]);
}
rebuildEntityByIdMap(world);
const snapshots = DAYS.flatMap(day => {
  world.tick = day*TICKS_PER_DAY;
  if (variant !== 'legacy') for (const ward of hospitals) hospital.reconcileHospitalDutyPlan(world, ward);
  const plans = hospitals.map(ward => structuredClone(ward.hospitalDutyPlan));
  return HOURS.map(hour => ({ tick: day*TICKS_PER_DAY+hour*TICKS_PER_HOUR, hour, plans }));
});
const select = variant === 'legacy'
  ? (entity, site, hour) => resolveShift(world, entity, site, hour)
  : (entity, site) => resolveShift(world, entity, site, false);
let checksum = 0;
function batch(cases, repeats) {
  for (let rep=0; rep<repeats; rep++) {
    for (const {tick, hour, plans} of snapshots) {
      world.tick = tick;
      for(let i=0;i<hospitals.length;i++) hospitals[i].hospitalDutyPlan=plans[i];
      for(const [entity, site] of cases) {
        const duty = select(entity, site, hour);
        checksum += duty.onShift ? 1 : 0;
        checksum += Number(Boolean(duty.current ?? duty.next));
      }
    }
  }
}
function sumSamples(node, inside = false) {
  const ours = inside || node.callFrame.functionName === 'resolveShift';
  return (ours ? node.selfSize : 0) + node.children.reduce((sum, child) => sum + sumSamples(child, ours), 0);
}
function pick(sorted, fraction) {
  return sorted[Math.ceil(sorted.length * fraction) - 1];
}
const report = {};
const mix = fixtures.flatMap(([,cases]) => cases);
for (const [label, cases] of [...fixtures, ['mixed', mix]]) {
  const callsPerRepeat = cases.length * snapshots.length;
  const repeats = Math.ceil(45_000 / callsPerRepeat);
  batch(cases, Math.ceil(210_000 / callsPerRepeat));
  const elapsed = [];
  for (let sample=0;sample<11;sample++) {
    const start = process.hrtime.bigint();
    batch(cases, repeats);
    elapsed.push(Number(process.hrtime.bigint() - start)/(repeats*callsPerRepeat));
  }
  elapsed.sort((a,b)=>a-b);
  const s = new Session();
  s.connect();
  const allocRepeats = Math.ceil(210_000 / callsPerRepeat);
  await s.post('HeapProfiler.startSampling', { samplingInterval: 8192, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  batch(cases, allocRepeats);
  const { profile } = await s.post('HeapProfiler.stopSampling');
  s.disconnect();
  console.error('measured', variant, label);
  report[label] = { calls: repeats*callsPerRepeat, medianNs: pick(elapsed, .50), p95Ns: pick(elapsed, .95),
    sampledBytesPerCall: sumSamples(profile.head)/(allocRepeats*callsPerRepeat) };
}
console.log(JSON.stringify({variant, seed: SEED, population: world.entities.length, snapshots: snapshots.length, report, checksum}));
