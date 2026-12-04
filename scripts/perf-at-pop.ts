/**
 * Tick cost vs player-human count: city fixture tiers, or a real save via `PERF_SAVE`. Env: PERF_TICKS,
 * PERF_POPS, PERF_PROFILE, PERF_ROUNDTRIP, PERF_SEED, PERF_RELOCATION, PERF_NAVIGATION, SIM_FULL_SIM. Run: `npx tsx scripts/perf-at-pop.ts`.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { beginCommuteRoutePass } from '../src/game/commuteReach';
import { SPECIES_CONFIG } from '../src/game/speciesConfig';
import { getPerformanceSnapshot, setPerformanceProfilingEnabled, type PerformanceSnapshot } from '../src/game/performanceProfiler';
import { enableSeededGlobalRandom } from '../src/game/simRng';
import { sampleDelta, collectInvariantErrors, summarizeLivingPopulation, countRelationships } from './colonyHealth';
import { basename } from 'node:path';
import { getHourOfDay, TICKS_PER_DAY } from '../src/game/dayCycleClock';
import { gameTick, initGame } from '../src/game/gameEngine';
import { createCompletedBuilding } from './colonyHealth';
import { moveResident, relocateHouseholdsForCommute } from '../src/game/housingPipeline';
import { buildHousingUnits, buildResidenceTraits, listPlayerResidences, pickCommuteRelocation } from '../src/game/housingPipeline';
import { buildResidenceOccupancy } from '../src/game/housingModel';
import { getNavigationQuote, setCurrentPathMap, resetPathGridCaches, type PathGrid } from '../src/game/pathfinding';
import { EntitySpatialGrid, MOBILE_CELL_SIZE, type SpatialGridEntity } from '../src/game/spatialGrid';
import { flushPathfinderTickToSession, getPathfinderReport, resetPathfinderSession, setPathfindingMetricsEnabled } from '../src/game/pathfindingMetrics';
import { BUILDING_CONFIGS, BuildingType, PATH_CELL } from '../src/game/gameTypes';
import { testWorldMap } from '../src/test/worldMapFixtures';
import { EntityType, MapSize } from '../src/game/gameTypes';
import { getSimFocus } from './simFocus';
import { isPlayerHuman } from '../src/game/playerHuman';
import { preloadDialogueBank } from '../src/game/dialogueTrees';
import { loadNames } from '../src/game/nameLoader';
import { createInitialView } from '../src/game/viewState';
import { loadGameFromParsed, parseSaveJson, buildSaveData } from '../src/game/saveLoad';
import {
  countAlive,
  expectedCityAlive,
  maintainCityBenchmarkState,
  refreshCityBenchmarkResources,
  seedCityScaleProfile,
  DEFAULT_CITY_TARGETS,
  type CityProfileTargets,
} from './simCityProfile';

const ROUNDTRIP = process.env.PERF_ROUNDTRIP === '1';
const PROFILE = process.env.PERF_PROFILE === '1';
const SEED = Number(process.env.PERF_SEED ?? 12345);
const TICKS = Number(process.env.PERF_TICKS ?? 300);
const WARMUP = Number(process.env.PERF_WARMUP ?? 30);
/** Print every measured tick, with its position in the in-game day — a spike is either a daily layer
 *  (`tick % TICKS_PER_DAY === 0`) or something that happens at any tick. */
const TRACE = process.env.PERF_TRACE === '1';
const REPORT = process.env.PERF_REPORT;
const BASELINE = process.env.PERF_BASELINE;
const INFRASTRUCTURE_VISUAL_SAVE = process.env.PERF_INFRASTRUCTURE_VISUAL_SAVE;
const INFRASTRUCTURE = process.env.PERF_INFRASTRUCTURE === '1' || !!INFRASTRUCTURE_VISUAL_SAVE;
const INFRASTRUCTURE_VISUAL_WALL_OFFSET = 8;
const INFRASTRUCTURE_VISUAL_ZOOM = 0.75;
const INFRASTRUCTURE_VISUAL_EXTENT = 1200;
const INFRASTRUCTURE_VISUAL_CROSS_COLUMN = 3;
const INFRASTRUCTURE_RUNS = 6;
const INFRASTRUCTURE_PIECES = 12;
const INFRASTRUCTURE_SPACING = 72;
const INFRASTRUCTURE_MARGIN = 120;

type HourRow = { hour: number; ticks: number; avgMs: number; maxMs: number; p95Ms: number };
type BenchmarkReport = { label: string; ticks: number; warmup: number; population: number; alive: number; averageMs: number; averageCpuMs: number; p50Ms: number; p95Ms: number; p99Ms: number; overBudgetTicks: number; deltaHash: string; populationSummary: ReturnType<typeof summarizeLivingPopulation>; relationships: ReturnType<typeof countRelationships>; roundtrip: { saveMs: number; loadMs: number; bytes: number; population: number; invariantErrors: string[] } | null; invariantErrors: string[]; profile: PerformanceSnapshot | null; maxMs: number; ticksPerSecond: number; byHour: HourRow[] };
const benchmarkReports: BenchmarkReport[] = [];

function percentile(values: readonly number[], fraction: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * fraction))] ?? 0;
}

function showComparison(report: BenchmarkReport, baseline: BenchmarkReport): void {
  const change = (before: number, after: number): string => before <= 0 ? 'n/a' : `${((after / before - 1) * 100).toFixed(1)}%`;
  console.log(`  vs baseline: average ${change(baseline.averageMs, report.averageMs)}, p95 ${change(baseline.p95Ms, report.p95Ms)}, max ${change(baseline.maxMs, report.maxMs)} (negative = faster)`);
  for (const row of report.byHour) {
    const old = baseline.byHour.find((h) => h.hour === row.hour);
    if (old && old.ticks > 0) console.log(`    ${String(row.hour).padStart(2, '0')}:00  ${old.avgMs.toFixed(1)} -> ${row.avgMs.toFixed(1)}ms (${change(old.avgMs, row.avgMs)})`);
  }
}

const TIERS = (process.env.PERF_POPS ?? '250,750,1800,3000')
  .split(',')
  .map((value) => Number(value.trim()))
  .filter((value) => Number.isFinite(value) && value > 0);

function countPlayerHumans(state: ReturnType<typeof initGame>): number {
  let n = 0;
  for (const e of state.entities) {
    if (e.alive && e.type === EntityType.Human && isPlayerHuman(e)) n++;
  }
  return n;
}

function bench(
  state: ReturnType<typeof initGame>,
  label: string,
  focus: ReturnType<typeof getSimFocus>,
  targets: CityProfileTargets,
  maintain: boolean,
) {
  setPerformanceProfilingEnabled(false);
  const ms: number[] = [];
  const cpuMs: number[] = [];
  const hourMs: number[][] = Array.from({ length: 24 }, () => []);
  for (let t = 1; t <= WARMUP + TICKS; t++) {
    // A saved colony is measured as it stands: the fixture maintainer would top its population,
    // buildings and larder back up to the benchmark targets and change what is being measured.
    if (maintain) {
      maintainCityBenchmarkState(state, expectedCityAlive(targets), targets);
      refreshCityBenchmarkResources(state, t);
    }
    if (PROFILE && t === WARMUP + 1) setPerformanceProfilingEnabled(true);
    const cpu0 = process.cpuUsage();
    const t0 = performance.now();
    state = gameTick(state, focus);
    const dt = performance.now() - t0;
    const cpu = process.cpuUsage(cpu0);
    const cpuForTick = (cpu.user + cpu.system) / 1000;
    if (maintain) maintainCityBenchmarkState(state, expectedCityAlive(targets), targets);
    if (t > WARMUP) {
      ms.push(dt);
      cpuMs.push(cpuForTick);
      hourMs[getHourOfDay(state.tick)]?.push(dt);
      if (TRACE) {
        const dayTick = state.tick % TICKS_PER_DAY === 0;
        console.log(
          `  tick ${state.tick} (day-boundary=${dayTick ? 'yes' : 'no'}) wall=${dt.toFixed(1)}ms cpu=${cpuForTick.toFixed(1)}ms`,
        );
      }
    }
  }
  const sorted = [...ms].sort((a, b) => a - b);
  const avg = ms.reduce((a, b) => a + b, 0) / ms.length;
  const avgCpu = cpuMs.reduce((a, b) => a + b, 0) / cpuMs.length;
  const maxCpu = Math.max(...cpuMs);
  const p50 = sorted[Math.floor(sorted.length * 0.5)];
  const p95 = sorted[Math.floor(sorted.length * 0.95)];
  const max = sorted[sorted.length - 1];
  console.log(
    `${label}: humans=${countPlayerHumans(state)} alive=${countAlive(state)} | avg=${avg.toFixed(2)}ms p50=${p50.toFixed(2)}ms p95=${p95.toFixed(2)}ms max=${max.toFixed(2)}ms | cpu avg=${avgCpu.toFixed(2)}ms max=${maxCpu.toFixed(2)}ms`,
  );
  const profile = PROFILE ? getPerformanceSnapshot() : null;
  setPerformanceProfilingEnabled(false);
  const populationSummary = summarizeLivingPopulation(state);
  const relationships = countRelationships(state);
  let roundtrip: BenchmarkReport['roundtrip'] = null;
  if (ROUNDTRIP) {
    const saveStart = performance.now();
    const json = JSON.stringify(buildSaveData(state, createInitialView(state.width, state.height)));
    const saveMs = performance.now() - saveStart;
    const loadStart = performance.now();
    const parsed = parseSaveJson(json);
    if (!parsed.valid) throw new Error('roundtrip save was refused');
    const restored = loadGameFromParsed(parsed.parsed);
    if (!restored) throw new Error('roundtrip restore failed');
    const loadMs = performance.now() - loadStart;
    const restoredPopulation = countPlayerHumans(restored.world);
    if (restoredPopulation !== countPlayerHumans(state)) throw new Error('roundtrip changed the player population');
    roundtrip = { saveMs, loadMs, bytes: Buffer.byteLength(json), population: restoredPopulation, invariantErrors: collectInvariantErrors(restored.world) };
  }
  const report: BenchmarkReport = {
    label, ticks: ms.length, warmup: WARMUP, population: countPlayerHumans(state), alive: countAlive(state),
    averageMs: avg, averageCpuMs: avgCpu, p50Ms: p50, p95Ms: p95, p99Ms: percentile(ms, 0.99),
    overBudgetTicks: ms.filter((value) => value > 1000).length,
    deltaHash: sampleDelta(state).jsonHash, populationSummary, relationships, roundtrip, invariantErrors: collectInvariantErrors(state),
    profile, maxMs: max, ticksPerSecond: ms.length / (ms.reduce((a, b) => a + b, 0) / 1000),
    byHour: hourMs.map((values, hour) => ({ hour, ticks: values.length, avgMs: values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0, maxMs: values.length ? Math.max(...values) : 0, p95Ms: percentile(values, 0.95) })).filter((row) => row.ticks > 0),
  };
  setPerformanceProfilingEnabled(false);
  benchmarkReports.push(report);
  // Machine-readable, unrounded result for runtime comparisons; human lines remain unchanged.
  console.log('PERF_RESULT ' + JSON.stringify({ label: report.label, humans: report.population, alive: report.alive, p95Ms: report.p95Ms, averageMs: report.averageMs, deltaHash: report.deltaHash }));
  console.log(`  throughput=${report.ticksPerSecond.toFixed(2)} ticks/s`);
  console.log('  slowest clock hours: ' + [...report.byHour].sort((a,b) => b.avgMs-a.avgMs).slice(0, 5).map((h) => `${String(h.hour).padStart(2,'0')}:00 ${h.avgMs.toFixed(1)}ms (max ${h.maxMs.toFixed(1)}ms)`).join(' | '));
  if (BASELINE) {
    const data = JSON.parse(readFileSync(BASELINE, 'utf8')) as { reports?: BenchmarkReport[] };
    const old = data.reports?.find((item) => item.label === report.label);
    if (old) showComparison(report, old);
    else console.log(`  No matching baseline label for ${report.label}`);
  }
  return report;
}

function loadSave(path: string): ReturnType<typeof initGame> {
  const parsed = parseSaveJson(readFileSync(path, 'utf8'));
  if (!parsed.valid) throw new Error(`save refused at parse: ${parsed.valid === false ? parsed.reason : ''}`);
  const loaded = loadGameFromParsed(parsed.parsed);
  if (!loaded) throw new Error('save load returned null');
  // A saved game is usually written paused, and `gameTick` short-circuits on `paused` — the first run
  // of this bench measured 0.00 ms because every tick returned the world untouched.
  loaded.world.paused = false;
  return loaded.world;
}

/** Repeat the real daily sweep with jobs, pupils, and either zero or spare vacant homes. */
function benchmarkRelocation(population: number, spareHomes: number): void {
  resetPathGridCaches();
  const state = initGame({ size: MapSize.Large, seed: SEED });
  seedCityScaleProfile(state, { ...DEFAULT_CITY_TARGETS, playerHumans: population });
  const humans = state.entities.filter((entity) => entity.alive && isPlayerHuman(entity));
  state.buildings = [];
  for (let i = 0; i < humans.length; i += 3) {
    const x = 200 + (i % 30) * 32;
    const y = 200 + Math.floor(i / 30) * 32;
    const home = createCompletedBuilding(state, BuildingType.House, x, y);
    const job = createCompletedBuilding(state, BuildingType.Farm, x + 300, y);
    const school = createCompletedBuilding(state, BuildingType.School, x + 96, y);
    const family = humans.slice(i, i + 3);
    for (const member of family) {
      member.age = 30;
      member.isJuvenile = false;
      member.partnerId = undefined;
      member.motherId = undefined;
      member.fatherId = undefined;
      member.childrenIds = [];
      member.residenceBuildingId = home.id;
      member.workerBuildingId = job.id;
    }
    if (family.length === 3) {
      family[0].gender = 'female';
      family[1].gender = 'male';
      family[0].partnerId = family[1].id;
      family[1].partnerId = family[0].id;
      family[2].age = 8;
      family[2].isJuvenile = true;
      family[2].motherId = family[0].id;
      family[2].fatherId = family[1].id;
      family[2].workerBuildingId = undefined;
      family[2].schoolBuildingId = school.id;
    }
  }
  for (let i = 0; i < spareHomes; i++) {
    createCompletedBuilding(state, BuildingType.House, 500 + (i % 10) * 48, 200 + Math.floor(i / 10) * 48);
  }
  const residences = listPlayerResidences(state.buildings);
  const assignments = humans.map((human) => human.residenceBuildingId);
  const units = buildHousingUnits(humans);
  const times: number[] = [];
  let moved = 0;
  for (let sample = 0; sample < 12; sample++) {
    humans.forEach((human, i) => { human.residenceBuildingId = assignments[i]; });
    setCurrentPathMap(state.worldMap!, state.buildings);
    const occupancy = buildResidenceOccupancy(humans);
    const traits = buildResidenceTraits(humans);
    const start = performance.now();
    if (process.env.PERF_RELOCATION_REFERENCE === '1') {
      const cache = new Map<string, number>();
      beginCommuteRoutePass();
      for (const unit of units) {
        const target = pickCommuteRelocation(unit, humans, residences, state.buildings, occupancy, cache,
          SPECIES_CONFIG[EntityType.Human].speed);
        if (target === undefined) continue;
        for (const member of unit) moveResident(member, target, 'commute', { occupancy, traits });
      }
    } else {
      relocateHouseholdsForCommute(units, humans, residences, state.buildings, occupancy, traits);
    }
    times.push(performance.now() - start);
    moved = humans.filter((human, i) => human.residenceBuildingId !== assignments[i]).length;
  }
  console.log('RELOCATION_RESULT ' + JSON.stringify({ population, spareHomes, households: units.length,
    reference: process.env.PERF_RELOCATION_REFERENCE === '1',
    coldMs: times[0], warmMedianMs: percentile(times.slice(2), 0.5), p95Ms: percentile(times.slice(2), 0.95), moved,
    assignmentHash: createHash('sha256').update(JSON.stringify(humans.map((human) => [human.id, human.residenceBuildingId]))).digest('hex') }));
}


const NAVIGATION_BENCH_REPETITIONS = 3;
const DENSE_BUCKET_POPULATION = 1000;
const DENSE_BUCKET_BATCHES = 100;
const DETOUR_SIDE = 300;
const DETOUR_REQUESTS = 32;

function benchmarkDenseBucket() {
  const grid = new EntitySpatialGrid<SpatialGridEntity>(240, 160, MOBILE_CELL_SIZE);
  const entities: SpatialGridEntity[] = Array.from({ length: DENSE_BUCKET_POPULATION }, (_, index) => ({
    id: index + 1, type: EntityType.Human, alive: true, x: 20, y: 20, vx: 0, vy: 0,
  }));
  grid.rebuild(entities);
  const transferMs: number[] = [];
  const replacementMs: number[] = [];
  const removalMs: number[] = [];
  for (let batch = 0; batch < DENSE_BUCKET_BATCHES; batch++) {
    const x = batch % 2 === 0 ? 100 : 20;
    let started = performance.now();
    for (const entity of entities) {
      entity.x = x;
      grid.update(entity);
    }
    transferMs.push(performance.now() - started);
    started = performance.now();
    for (let index = 0; index < entities.length; index++) {
      const replacement = { ...entities[index] };
      entities[index] = replacement;
      grid.update(replacement);
    }
    replacementMs.push(performance.now() - started);
    started = performance.now();
    for (const entity of entities) grid.remove(entity);
    removalMs.push(performance.now() - started);
    grid.rebuild(entities);
  }
  const visited = new Map<number, SpatialGridEntity>();
  grid.forEachInRadius(20, 20, 1, (entity) => { visited.set(entity.id, entity); });
  const errors = grid.validateInvariant(entities, () => true);
  if (errors.length || visited.size !== entities.length ||
      entities.some((entity) => visited.get(entity.id) !== entity)) {
    throw new Error('Dense bucket benchmark membership mismatch: ' + errors.join('; '));
  }
  return {
    population: entities.length, batches: DENSE_BUCKET_BATCHES,
    operationsPerKind: entities.length * DENSE_BUCKET_BATCHES,
    transferMs, replacementMs, removalMs,
    transferP95Ms: percentile(transferMs, 0.95),
    replacementP95Ms: percentile(replacementMs, 0.95),
    removalP95Ms: percentile(removalMs, 0.95),
  };
}

function benchmarkDetourBurst(grid: PathGrid, maxNodes: number) {
  resetPathfinderSession();
  setPathfindingMetricsEnabled(true);
  try {
    const memoryBefore = process.memoryUsage();
    const samples: number[] = [];
    const verdicts = { priced: 0, pending: 0, unreachable: 0 };
    const costs: Array<number | null> = [];
    const started = performance.now();
    for (let index = 0; index < DETOUR_REQUESTS; index++) {
      const start = { x: 20, y: 20 + index };
      const goal = { x: 280, y: 20 + index };
      const before = performance.now();
      const quote = getNavigationQuote(grid, start, goal, { maxNodes });
      samples.push(performance.now() - before);
      verdicts[quote.status]++;
      costs.push(quote.status === 'priced' ? quote.costTiles : null);
      if (quote.status === 'priced' && (quote.tiles[0]?.x !== start.x || quote.tiles[0]?.y !== start.y ||
          quote.tiles.at(-1)?.x !== goal.x || quote.tiles.at(-1)?.y !== goal.y ||
          quote.tiles.some((tile) => grid.blocked[tile.y * grid.cols + tile.x] !== 0))) {
        throw new Error('Detour quote returned an invalid endpoint or blocked tile');
      }
    }
    const totalMs = performance.now() - started;
    flushPathfinderTickToSession();
    return {
      maxNodes, requests: DETOUR_REQUESTS, verdicts, costs, totalMs, samples,
      p50Ms: percentile(samples, 0.5), p95Ms: percentile(samples, 0.95),
      p99Ms: percentile(samples, 0.99), maxMs: Math.max(...samples),
      pathfinder: getPathfinderReport(), memoryBefore, memoryAfter: process.memoryUsage(),
    };
  } finally {
    setPathfindingMetricsEnabled(false);
  }
}

function benchmarkNavigationStress(): void {
  const reports = [];
  for (let repetition = 1; repetition <= NAVIGATION_BENCH_REPETITIONS; repetition++) {
    const dense = benchmarkDenseBucket();
    const grid: PathGrid = {
      cols: DETOUR_SIDE, rows: DETOUR_SIDE,
      blocked: new Uint8Array(DETOUR_SIDE * DETOUR_SIDE),
      road: new Uint8Array(DETOUR_SIDE * DETOUR_SIDE),
    };
    grid.road![0] = 1;
    for (let y = 0; y < 200; y++) grid.blocked[y * DETOUR_SIDE + 150] = 1;
    resetPathGridCaches();
    const coldLimited = benchmarkDetourBurst(grid, 12_000);
    resetPathGridCaches();
    const coldExact = benchmarkDetourBurst(grid, 131_072);
    const warmExact = benchmarkDetourBurst(grid, 131_072);
    if (JSON.stringify(coldExact.costs) !== JSON.stringify(warmExact.costs) ||
        JSON.stringify(coldExact.verdicts) !== JSON.stringify(warmExact.verdicts)) {
      throw new Error('Cold and warm detour quotes disagree');
    }
    reports.push({ repetition, dense, coldLimited, coldExact, warmExact });
    console.log('NAVIGATION_STRESS_RESULT ' + JSON.stringify({
      repetition, transferP95Ms: dense.transferP95Ms, replacementP95Ms: dense.replacementP95Ms,
      removalP95Ms: dense.removalP95Ms, coldLimitedMs: coldLimited.totalMs,
      coldExactMs: coldExact.totalMs, warmExactMs: warmExact.totalMs,
      coldLimitedVerdicts: coldLimited.verdicts, coldExactVerdicts: coldExact.verdicts,
    }));
  }
  resetPathGridCaches();
  const report = { version: 1, scenario: 'navigation-owner-stress', node: process.version,
    platform: process.platform, arch: process.arch, gridSide: DETOUR_SIDE, reports };
  if (REPORT) writeFileSync(REPORT, JSON.stringify(report, null, 2) + '\n');
}

async function main() {
  if (process.env.PERF_NAVIGATION === '1') {
    benchmarkNavigationStress();
    return;
  }
  enableSeededGlobalRandom();
  await preloadDialogueBank();
  // The game loads the census name pool at boot. A bench that skips it pays for it inside the first
  // tick that needs a name — which is a day boundary — and reports that wait as tick cost.
  await loadNames().catch(() => {});
  if (process.env.PERF_RELOCATION === '1') {
    for (const population of TIERS) {
      benchmarkRelocation(population, 0);
      benchmarkRelocation(population, Math.ceil(population / 30));
    }
    return;
  }
  const fullSim = process.env.SIM_FULL_SIM === '1';
  const savePath = process.env.PERF_SAVE;

  if (savePath) {
    const state = loadSave(savePath);
    // `PERF_DAY_ONE=1` parks the clock one tick before a day boundary, so the first measured tick is
    // the daily one. Profiling the spike then costs one tick instead of waiting up to 72 for it.
    if (process.env.PERF_DAY_ONE === '1') {
      state.tick = Math.ceil(state.tick / TICKS_PER_DAY) * TICKS_PER_DAY - 1;
    }
    console.log(
      `Ticks=${TICKS} warmup=${WARMUP} | focus=${fullSim ? 'OFF (full sim)' : 'ON (viewport throttle)'} | save=${basename(savePath)} tick=${state.tick}`,
    );
    const report = bench(
      state,
      `Save ${basename(savePath)}`,
      fullSim ? undefined : getSimFocus(state),
      { ...DEFAULT_CITY_TARGETS, playerHumans: countPlayerHumans(state) },
      false,
    );
    if (process.env.PERF_DAY_BOUNDARY === '1' && report.maxMs > 5000) {
      console.error(`day-boundary ceiling exceeded: ${report.maxMs.toFixed(0)} ms`);
      process.exitCode = 1;
    }
    if (REPORT) writeFileSync(REPORT, JSON.stringify({ version: 2, node: process.version, platform: process.platform, arch: process.arch, seed: SEED, fullSim, profiling: PROFILE, createdAt: new Date().toISOString(), save: basename(savePath), reports: benchmarkReports }, null, 2) + '\n');
    return;
  }

  const focus = getSimFocus(initGame({ size: MapSize.Large, seed: SEED }));
  console.log(
    `Ticks=${TICKS} warmup=${WARMUP} | focus=${fullSim ? 'OFF (full sim)' : 'ON (viewport throttle)'} | tiers=${TIERS.join(', ')}`,
  );
  console.log('');

  for (const pop of TIERS) {
    const targets: CityProfileTargets = { ...DEFAULT_CITY_TARGETS, playerHumans: pop };
    const state = initGame({ villageName: 'Bench', size: MapSize.Large, seed: SEED });
    state.resources.food = 8000;
    seedCityScaleProfile(state, targets);
    if (INFRASTRUCTURE_VISUAL_SAVE && state.worldMap) {
      state.worldMap = testWorldMap({ tilesX: state.width / PATH_CELL, tilesY: state.height / PATH_CELL, seed: SEED });
      state.entities = state.entities.filter((entity) => entity.type === EntityType.Human
        || entity.x > INFRASTRUCTURE_VISUAL_EXTENT || entity.y > INFRASTRUCTURE_VISUAL_EXTENT);
    }
    if (INFRASTRUCTURE) {
      for (let row = 0; row < INFRASTRUCTURE_RUNS; row++) {
        for (let column = 0; column < INFRASTRUCTURE_PIECES; column++) {
          createCompletedBuilding(state, BuildingType.Road,
            INFRASTRUCTURE_MARGIN + column * (INFRASTRUCTURE_VISUAL_SAVE ? BUILDING_CONFIGS[BuildingType.Road].width : INFRASTRUCTURE_SPACING),
            INFRASTRUCTURE_MARGIN + row * (INFRASTRUCTURE_VISUAL_SAVE ? BUILDING_CONFIGS[BuildingType.Road].width : INFRASTRUCTURE_SPACING));
          createCompletedBuilding(state, column === Math.floor(INFRASTRUCTURE_PIECES / 2)
            ? BuildingType.WallGate : BuildingType.Wall,
          INFRASTRUCTURE_MARGIN + column * (INFRASTRUCTURE_VISUAL_SAVE ? BUILDING_CONFIGS[BuildingType.Wall].width : INFRASTRUCTURE_SPACING),
          INFRASTRUCTURE_VISUAL_SAVE
            ? INFRASTRUCTURE_MARGIN + (row + INFRASTRUCTURE_VISUAL_WALL_OFFSET) * INFRASTRUCTURE_SPACING
            : state.height - INFRASTRUCTURE_MARGIN - row * INFRASTRUCTURE_SPACING);
        }
      }
    }
    if (INFRASTRUCTURE_VISUAL_SAVE) {
      for (let row = 0; row < INFRASTRUCTURE_RUNS; row++) {
        const crossing = createCompletedBuilding(state, BuildingType.Road,
          INFRASTRUCTURE_MARGIN + INFRASTRUCTURE_VISUAL_CROSS_COLUMN * BUILDING_CONFIGS[BuildingType.Road].width,
          INFRASTRUCTURE_MARGIN + row * BUILDING_CONFIGS[BuildingType.Road].width);
        crossing.rotation = 90;
        crossing.width = BUILDING_CONFIGS[BuildingType.Road].height;
        crossing.height = BUILDING_CONFIGS[BuildingType.Road].width;
      }
      state.paused = true;
      const view = createInitialView(state.width, state.height, INFRASTRUCTURE_VISUAL_ZOOM);
      view.camera.x = view.camera.targetX = INFRASTRUCTURE_MARGIN + INFRASTRUCTURE_PIECES * INFRASTRUCTURE_SPACING / 2;
      view.camera.y = view.camera.targetY = INFRASTRUCTURE_MARGIN + INFRASTRUCTURE_VISUAL_WALL_OFFSET * INFRASTRUCTURE_SPACING / 2;
      writeFileSync(INFRASTRUCTURE_VISUAL_SAVE, JSON.stringify(buildSaveData(state, view)));
      console.log(`Infrastructure visual save: ${INFRASTRUCTURE_VISUAL_SAVE}`);
      return;
    }
    bench(state, `City ${pop} player humans${INFRASTRUCTURE ? ' infrastructure' : ''}`, fullSim ? undefined : focus, targets, true);
  }
  if (REPORT) writeFileSync(REPORT, JSON.stringify({ version: 2, node: process.version, platform: process.platform, arch: process.arch, seed: SEED, fullSim, profiling: PROFILE, createdAt: new Date().toISOString(), reports: benchmarkReports }, null, 2) + '\n');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
