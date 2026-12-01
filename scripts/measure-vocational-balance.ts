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
console.log(JSON.stringify({ seed, genomesPerCohort: n, pairedContestsPerJob: n / 2,
  method: 'random mating with replacement; fixed skill gaps; equal commute; no world simulation' }));
for (const [cohort, genomes] of Object.entries(cohorts)) {
  for (const job of Object.values(JobType)) {
    if (job === JobType.Settler) continue;
    const fits = genomes.map(genomeV2 => evaluateWorkerFit({ genomeV2 }, job));
    const factors = fits.map(fit => fit.aptitudeFactor);
    const sorted = factors.slice().sort((a, b) => a - b);
    const quantile = (p: number) => sorted[Math.floor((n - 1) * p)];
    // Use actual selection scores for the current model, rather than duplicating its coefficient.
    let wins2 = 0, wins5 = 0, wins10 = 0, wins20 = 0, wins5Half = 0, wins5Double = 0;
    for (let i = 0; i < n / 2; i++) {
      const advantage = fits[i + n / 2].selectionScore - fits[i].selectionScore;
      if (advantage > 2) wins2++;
      if (advantage > 5) wins5++;
      if (advantage > 10) wins10++;
      if (advantage > 20) wins20++;
      if (advantage * 0.5 > 5) wins5Half++;
      if (advantage * 2 > 5) wins5Double++;
    }
    const rate = (wins: number) => pct(wins / (n / 2));
    console.log(JSON.stringify({ cohort, job,
      p05: pct(quantile(0.05) - 1), p50: pct(quantile(0.5) - 1), p95: pct(quantile(0.95) - 1),
      over5: pct(factors.filter(factor => Math.abs(factor - 1) >= 0.05).length / n),
      over10: pct(factors.filter(factor => Math.abs(factor - 1) >= 0.10).length / n),
      over20: pct(factors.filter(factor => Math.abs(factor - 1) >= 0.20).length / n),
      flip2: rate(wins2), flip5: rate(wins5), flip10: rate(wins10), flip20: rate(wins20),
      flip5Half: rate(wins5Half), flip5Double: rate(wins5Double),
    }));
  }
}
