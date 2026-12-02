/** Offline diagnostic: never imported by the game or run on a simulation tick.
 * Run npm run balance:vocations. Random-mating cohorts are not full colony simulations.
 * Pair contests hold commute and other eligibility equal; the first candidate has the skill lead.
 */
import { rollFounderGenome, backfillLegacyGenome, inheritGenome, type GenomeV2 } from '../src/game/settlerTraits';
import { createRngFromState, randomInt } from '../src/game/simRng';
import { evaluateWorkerFit } from '../src/game/careers/workerFit';
import { JobType } from '../src/game/gameTypes';

const n = 10_000;
const seed = 20261201;
const rng = createRngFromState(seed);
const cohorts: Record<string, GenomeV2[]> = {
  founder: Array.from({ length: n }, () => rollFounderGenome(rng)),
  legacy: Array.from({ length: n }, () => backfillLegacyGenome(rng)),
};
let descendants = cohorts.founder;
for (let generation = 1; generation <= 5; generation++) {
  const parents = descendants;
  descendants = Array.from({ length: n }, () => inheritGenome(
    parents[randomInt(rng, 0, n - 1)], parents[randomInt(rng, 0, n - 1)], rng,
  ));
  if (generation === 1 || generation === 5) cohorts[`generation${generation}`] = descendants;
}

const pct = (value: number) => Number((100 * value).toFixed(2));
const jsonl = process.argv.includes('--jsonl');
const metadata = { seed, genomesPerCohort: n, pairedContestsPerJob: n / 2,
  method: 'random mating with replacement; fixed skill gaps; equal commute; no world simulation' };
if (jsonl) console.log(JSON.stringify(metadata));
else {
  console.log('\nVOCATIONAL BALANCE — what inherited aptitude changes');
  console.log(`Seed ${seed}; ${n.toLocaleString('en-US')} genomes and ${(n / 2).toLocaleString('en-US')} paired contests per trade and cohort.`);
  console.log('Founder = new settlers; legacy = backfilled genetics; generations 1/5 = synthetic random-mating descendants.');
  console.log('All values below are percentages. Negative aptitude slows earned skill and reduces the aptitude component of output; positive aptitude boosts both.');
  console.log('P05 / median / P95 describe the middle 90% (not the extremes). |Aptitude| >= 10 means at least a 10% bonus OR penalty.');
  console.log('Wins vs +5 skill = lower-skill candidate strictly wins despite a 5-point experience lead, holding commute and eligibility equal.');
}
for (const [cohort, genomes] of Object.entries(cohorts)) {
  const rows: { cohort: string; job: JobType; p05: number; p50: number; p95: number; over5: number; over10: number; over20: number; flip2: number; flip5: number; flip10: number; flip20: number; flip5Half: number; flip5Double: number }[] = [];
  for (const job of Object.values(JobType)) {
    const fits = genomes.map(genomeV2 => evaluateWorkerFit({ genomeV2 }, job));
    const factors = fits.map(fit => fit.aptitudeFactor);
    const sorted = factors.slice().sort((a, b) => a - b);
    const quantile = (p: number) => sorted[Math.floor((n - 1) * p)];
    // Compare explicit acquired-skill gaps using the actual worker-fit evaluator. The second
    // candidate has zero acquired skill; both have equal credited days and commute. Ties are not wins.
    let wins2 = 0, wins5 = 0, wins10 = 0, wins20 = 0, wins5Half = 0, wins5Double = 0;
    for (let i = 0; i < n / 2; i++) {
      const challenger = fits[i + n / 2].selectionScore;
      const incumbent = genomes[i];
      if (challenger > evaluateWorkerFit({ genomeV2: incumbent, skills: { [job]: 2 } }, job).selectionScore) wins2++;
      if (challenger > evaluateWorkerFit({ genomeV2: incumbent, skills: { [job]: 5 } }, job).selectionScore) wins5++;
      if (challenger > evaluateWorkerFit({ genomeV2: incumbent, skills: { [job]: 10 } }, job).selectionScore) wins10++;
      if (challenger > evaluateWorkerFit({ genomeV2: incumbent, skills: { [job]: 20 } }, job).selectionScore) wins20++;
      // Sensitivity only: scale the zero-skill genetic-score difference, not acquired skill.
      const advantage = challenger - fits[i].selectionScore;
      if (advantage * 0.5 > 5) wins5Half++;
      if (advantage * 2 > 5) wins5Double++;
    }
    const rate = (wins: number) => pct(wins / (n / 2));
    const row = { cohort, job,
      p05: pct(quantile(0.05) - 1), p50: pct(quantile(0.5) - 1), p95: pct(quantile(0.95) - 1),
      over5: pct(factors.filter(factor => Math.abs(factor - 1) >= 0.05).length / n),
      over10: pct(factors.filter(factor => Math.abs(factor - 1) >= 0.10).length / n),
      over20: pct(factors.filter(factor => Math.abs(factor - 1) >= 0.20).length / n),
      flip2: rate(wins2), flip5: rate(wins5), flip10: rate(wins10), flip20: rate(wins20),
      flip5Half: rate(wins5Half), flip5Double: rate(wins5Double),
    };
    if (jsonl) console.log(JSON.stringify(row));
    else rows.push(row);
  }
  if (jsonl) continue;
  console.log(`\n=== ${cohort.toUpperCase()} ===`);
  console.log('Aptitude spread: same acquired skill, different DNA.');
  console.table(rows.map(row => ({ Trade: row.job, P05: row.p05, Median: row.p50, P95: row.p95,
    '|Aptitude| >= 5': row.over5, '|Aptitude| >= 10': row.over10, '|Aptitude| >= 20': row.over20 })));
  console.log('Hiring: percentage of strict wins by the zero-skill challenger over a more experienced candidate.');
  console.table(rows.map(row => ({ Trade: row.job, '+2 skill': row.flip2, '+5 skill': row.flip5,
    '+10 skill': row.flip10, '+20 skill': row.flip20, '+5 (half DNA score)': row.flip5Half, '+5 (double DNA score)': row.flip5Double })));
  const widest = rows.reduce((a, b) => a.p95 - a.p05 >= b.p95 - b.p05 ? a : b);
  const strongest = rows.reduce((a, b) => a.flip5 >= b.flip5 ? a : b);
  const weakest = rows.reduce((a, b) => a.flip5 <= b.flip5 ? a : b);
  const experienced = rows.reduce((a, b) => a.flip20 >= b.flip20 ? a : b);
  console.log(`READOUT: ${widest.job} has the widest middle-90% aptitude range (${widest.p05}% to ${widest.p95}%).`);
  console.log(`At equal skill, a neutral 100-unit aptitude-adjusted contribution becomes about ${(100 + widest.p05).toFixed(1)}–${(100 + widest.p95).toFixed(1)} units at those endpoints; actual crew output also depends on skill, attendance and other modifiers.`);
  console.log(`For a fixed earned-skill workload, that same aptitude range implies about ${(100 / (1 + widest.p95 / 100)).toFixed(1)}–${(100 / (1 + widest.p05 / 100)).toFixed(1)} credited shifts for every 100 neutral shifts, ignoring decay and caps.`);
  console.log(`Talent beats a 5-point skill lead most often in ${strongest.job} (${strongest.flip5}%) and least often in ${weakest.job} (${weakest.flip5}%).`);
  console.log(`Even a 20-point skill lead can be overcome most often in ${experienced.job} (${experienced.flip20}%).`);
  console.log(`For ${strongest.job}, the +5 reversal rate is ${strongest.flip5Half}% with half the genetic selection-score advantage and ${strongest.flip5Double}% with double. This is hiring sensitivity only, not a proposed change to learning or output.`);
}
if (!jsonl) {
  console.log('\nWHAT TO DO WITH THIS');
  console.log('1. Decide how much talent should matter against experience. Compare +5 and +20 columns: near-equal candidates should be able to specialize, while large skill leads should remain valuable if that is the desired balance.');
  console.log('2. Compare trades. If a trade has unexpectedly narrow or wide aptitude spread, inspect its existing activity weights; if all trades are too weak or strong, review the shared vocational scale/cap.');
  console.log('3. Compare founder, legacy and descendant cohorts. Differences suggest checking legacy backfill or inheritance before changing unrelated job weights.');
  console.log('4. Verify in real colonies with the same seed before and after a tuning change: npx tsx scripts/run-full-year.mts --scenario=producers --bot --days=90 --seed=20261201 --vocational');
  console.log('5. Check actual staffing, trade skills, production and apprenticeships with the checkpoint census and existing behavior tests.');
  console.log('LIMIT: These are synthetic pair contests, not hiring probabilities, actual training durations, or total colony production. No balance target is assumed and no game constants are changed.');
  console.log('For spreadsheets or automation, rerun with --jsonl.');
}

