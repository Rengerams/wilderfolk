import type { Entity, WorldState } from './gameTypes';
import { EntityType as ET } from './gameTypes';
import { isPlayerHuman, isPlayerHumanShiftOwner } from './playerHuman';
import { citizenFullName } from './citizenId';
import { bondCensus, isMarriedOrExpecting } from './relationships';
import { getEcosystemHealth } from './dailyEcology';
import type { ResourceKey } from './resourceTypes';
import type { BondCensus } from './bondTypes';
import type { YearlyStats, LifetimeStats, GatheredResources } from './statsRecords';

export function createEmptyLifetimeStats(): LifetimeStats {
  return {
    totalHumansBorn: 0,
    totalHumansDied: 0,
    totalMarriages: 0,
    marriagesThisYear: 0,
    humanBirthsThisYear: 0,
    buildingsConstructedThisYear: 0,
    totalBuildings: 0,
    totalBuildingsUpgraded: 0,
    totalResourcesGathered: { wood: 0, stone: 0, food: 0, gold: 0, iron: 0 },
    disastersSurvived: 0,
    technologiesResearched: 0,
    tradeRoutesEstablished: 0,
    tradeCaravansCompleted: 0,
    goldFromTradeRoutes: 0,
    longestLivingHuman: { name: '', age: 0 },
    largestPopulation: { count: 0, year: 0 },
    mostProductiveYear: { year: 0, buildings: 0 },
  };
}

/** Normalize lifetime records, preserving absence of the legacy marriage event counter. */
export function normalizeLifetimeStats(value: unknown): LifetimeStats {
  const empty = createEmptyLifetimeStats();
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    delete empty.marriagesThisYear;
    delete empty.humanBirthsThisYear;
    delete empty.buildingsConstructedThisYear;
    return empty;
  }
  const saved = value as Partial<LifetimeStats>;
  const count = (field: unknown, fallback: number): number =>
    typeof field === 'number' && Number.isFinite(field) ? field : fallback;
  const record = (field: unknown): Record<string, unknown> =>
    field !== null && typeof field === 'object' && !Array.isArray(field)
      ? (field as Record<string, unknown>)
      : {};
  const gathered = record(saved.totalResourcesGathered);
  const longest = record(saved.longestLivingHuman);
  const largest = record(saved.largestPopulation);
  const productive = record(saved.mostProductiveYear);
  return {
    totalHumansBorn: count(saved.totalHumansBorn, empty.totalHumansBorn),
    totalHumansDied: count(saved.totalHumansDied, empty.totalHumansDied),
    totalMarriages: count(saved.totalMarriages, empty.totalMarriages),
    ...(typeof saved.marriagesThisYear === 'number' && Number.isSafeInteger(saved.marriagesThisYear) && saved.marriagesThisYear >= 0
      ? { marriagesThisYear: saved.marriagesThisYear } : {}),
    ...(typeof saved.humanBirthsThisYear === 'number' && Number.isSafeInteger(saved.humanBirthsThisYear) && saved.humanBirthsThisYear >= 0
      ? { humanBirthsThisYear: saved.humanBirthsThisYear } : {}),
    ...(typeof saved.buildingsConstructedThisYear === 'number' && Number.isSafeInteger(saved.buildingsConstructedThisYear) && saved.buildingsConstructedThisYear >= 0
      ? { buildingsConstructedThisYear: saved.buildingsConstructedThisYear } : {}),
    totalBuildings: count(saved.totalBuildings, empty.totalBuildings),
    totalBuildingsUpgraded: count(saved.totalBuildingsUpgraded, empty.totalBuildingsUpgraded),
    totalResourcesGathered: {
      wood: count(gathered.wood, empty.totalResourcesGathered.wood),
      stone: count(gathered.stone, empty.totalResourcesGathered.stone),
      food: count(gathered.food, empty.totalResourcesGathered.food),
      gold: count(gathered.gold, empty.totalResourcesGathered.gold),
      iron: count(gathered.iron, empty.totalResourcesGathered.iron),
    },
    disastersSurvived: count(saved.disastersSurvived, empty.disastersSurvived),
    technologiesResearched: count(saved.technologiesResearched, empty.technologiesResearched),
    tradeRoutesEstablished: count(saved.tradeRoutesEstablished, empty.tradeRoutesEstablished),
    tradeCaravansCompleted: count(saved.tradeCaravansCompleted, empty.tradeCaravansCompleted),
    goldFromTradeRoutes: count(saved.goldFromTradeRoutes, empty.goldFromTradeRoutes),
    longestLivingHuman: {
      name: typeof longest.name === 'string' ? longest.name : empty.longestLivingHuman.name,
      age: count(longest.age, empty.longestLivingHuman.age),
    },
    largestPopulation: {
      count: count(largest.count, empty.largestPopulation.count),
      year: count(largest.year, empty.largestPopulation.year),
    },
    mostProductiveYear: {
      year: count(productive.year, empty.mostProductiveYear.year),
      buildings: count(productive.buildings, empty.mostProductiveYear.buildings),
    },
  };
}

/**
 * The single writer of `lifetimeStats.totalResourcesGathered`: adds the amount storage accepted, so a
 * capped or partial deposit records only what entered, including iron.
 */
export function recordResourcesGathered(state: WorldState, type: ResourceKey, accepted: number): void {
  if (!(accepted > 0)) return;
  // A partial fixture can omit the record; a world without it has nothing to update.
  const gathered = state.lifetimeStats.totalResourcesGathered as GatheredResources | undefined;
  if (!gathered) return;
  gathered[type] = (gathered[type] ?? 0) + accepted;
}

/**
 * Record a settler's age at the moment the death commits. The year-end scan sees only the living,
 * so an elder who died in June never reached the record.
 */
export function recordHumanDeath(state: WorldState, entity: Entity): void {
  if (!entity.name || !(entity.age > state.lifetimeStats.longestLivingHuman.age)) return;
  state.lifetimeStats.longestLivingHuman = { name: citizenFullName(entity), age: entity.age };
}

/**
 * Tally the entities alive at tick start that are not now. Ownership decides before the visual type,
 * so a cursed settler dying in wolf form counts as a human and a foreign human counts as neither.
 */
export function tallyTickDeaths(state: WorldState, aliveAtTickStart: readonly Entity[]): void {
  let deadHumans = 0;
  let deadAnimals = 0;
  for (const entity of aliveAtTickStart) {
    if (entity.alive) continue;
    if (isPlayerHumanShiftOwner(entity)) {
      deadHumans++;
      recordHumanDeath(state, entity);
    } else if (entity.type !== ET.Human && entity.type !== ET.Tree && entity.type !== ET.Grass) {
      deadAnimals++;
    }
  }
  if (deadHumans === 0 && deadAnimals === 0) return;
  const tally = state.deathsThisYear ?? (state.deathsThisYear = { humans: 0, animals: 0 });
  tally.humans += deadHumans;
  tally.animals += deadAnimals;
}

/** Adopt retained wedding evidence once for legacy saves. Older pruned history is a lower bound. */
export function reconcileMarriageStatistics(state: WorldState): void {
  const lifetime = state.lifetimeStats;
  if (lifetime.marriagesThisYear != null) return;
  const byYear = new Map<number, number>();
  for (const event of state.eventLog ?? []) {
    if (event.type === 'marriage') byYear.set(event.year, (byYear.get(event.year) ?? 0) + 1);
  }
  let closedLog = 0;
  for (const [year, count] of byYear) if (year < state.year) closedLog += count;
  for (const record of state.yearlyStats ?? []) {
    record.marriages = Math.max(record.marriages, byYear.get(record.year) ?? 0);
  }
  const closedRecords = (state.yearlyStats ?? []).reduce((sum, record) => sum + record.marriages, 0);
  lifetime.marriagesThisYear = byYear.get(state.year) ?? 0;
  lifetime.totalMarriages = Math.max(lifetime.totalMarriages, closedLog, closedRecords) + lifetime.marriagesThisYear;
}

/** Sole marriage counter writer at the committed wedding transition. */
export function recordMarriageEvent(state: WorldState): void {
  if (!state.lifetimeStats) return;
  reconcileMarriageStatistics(state);
  state.lifetimeStats.marriagesThisYear = (state.lifetimeStats.marriagesThisYear ?? 0) + 1;
  state.lifetimeStats.totalMarriages += 1;
}

/** Recover only retained evidence for old saves; standing buildings are never a completion count. */
export function reconcileHistoricalEventStatistics(state: WorldState): void {
  const lifetime = state.lifetimeStats;
  if (!lifetime) return;
  if (lifetime.humanBirthsThisYear == null) {
    // Older Chronicle birth categories also contain Wildkin and, in early saves, conceptions.
    // Only the human delivery writer's two message forms are positive evidence of a human birth.
    const logged = (state.eventLog ?? []).filter(event => event.type === 'birth'
      && event.year === state.year && / was born(?: a bastard)?$/.test(event.message)).length;
    // The durable family registry retains children who died before the year closed. Union IDs
    // with the live world rather than summing overlapping sources; parent links exclude founders.
    const knownBirthIds = new Set<number>();
    for (const person of Object.values(state.genealogyRegistry?.people ?? {})) {
      if ((person.entityType == null || person.entityType === ET.Human)
        && person.bornYear === state.year && person.motherId != null) knownBirthIds.add(person.id);
    }
    for (const human of state.entities) {
      if (isPlayerHumanShiftOwner(human) && human.birthYear === state.year && human.motherId != null) {
        knownBirthIds.add(human.id);
      }
    }
    // Chronicle entries have no child ID; adding both sources could double count the same birth.
    lifetime.humanBirthsThisYear = Math.max(logged, knownBirthIds.size);
  }
  if (lifetime.buildingsConstructedThisYear == null) {
    const byYear = new Map<number, number>();
    for (const event of state.eventLog ?? []) {
      if (event.type !== 'building') continue;
      const match = / completed(?: ×(\d+))?$/.exec(event.message);
      if (!match || !Number.isSafeInteger(event.year) || event.year < 0 || event.year > state.year) continue;
      const count = Number(match[1] ?? 1);
      const total = (byYear.get(event.year) ?? 0) + count;
      if (count > 0 && Number.isSafeInteger(total)) byYear.set(event.year, total);
    }
    lifetime.buildingsConstructedThisYear = byYear.get(state.year) ?? 0;
    // The old record measured standing stock. Discard it; only genuine completion evidence qualifies.
    lifetime.mostProductiveYear = { year: 0, buildings: 0 };
    for (const record of state.yearlyStats ?? []) {
      if (record.year >= state.year) continue;
      const known = record.buildings.constructed ?? byYear.get(record.year);
      if (known == null) continue;
      record.buildings.constructed = known;
      // A persisted completion count is authoritative over a potentially pruned log.
      byYear.set(record.year, known);
    }
    // Retained Chronicle evidence can predate the capped yearly-record window.
    for (const [year, buildings] of [...byYear].sort(([a], [b]) => a - b)) {
      if (year < state.year && buildings > lifetime.mostProductiveYear.buildings) {
        lifetime.mostProductiveYear = { year, buildings };
      }
    }
  }
}

/** All recorded births, including this open year; the persisted lifetime baseline covers closed years. */
export function getLifetimeHumanBirths(stats: LifetimeStats): number {
  return stats.totalHumansBorn + (stats.humanBirthsThisYear ?? 0);
}

/** Record a live player birth at delivery, before the child can die or be removed. */
export function recordHumanBirth(state: WorldState, child: Entity): void {
  if (!state.lifetimeStats || !child.alive || !isPlayerHuman(child)) return;
  reconcileHistoricalEventStatistics(state);
  state.lifetimeStats.humanBirthsThisYear = (state.lifetimeStats.humanBirthsThisYear ?? 0) + 1;
}

/** Record the one incomplete-to-complete construction transition, not standing stock. */
export function recordBuildingCompletion(state: WorldState): void {
  if (!state.lifetimeStats) return;
  reconcileHistoricalEventStatistics(state);
  state.lifetimeStats.buildingsConstructedThisYear = (state.lifetimeStats.buildingsConstructedThisYear ?? 0) + 1;
}

export function recordYearlyStats(state: WorldState, forYear?: number): YearlyStats {
  const entities = state.entities;
  const alive = entities.filter(e => e.alive);
  const statsYear = forYear ?? state.year;

  const humans = alive.filter((e) => e.type === ET.Human && isPlayerHuman(e));
  const prevYearStats = state.yearlyStats[state.yearlyStats.length - 1];

  // Delivery counts survive death and removal; old closed years retain their recorded values.
  const priorRecord = state.yearlyStats.find(record => record.year === statsYear);
  const humanBirths = (statsYear === state.year ? state.lifetimeStats?.humanBirthsThisYear : priorRecord?.births.humans)
    ?? humans.filter(h => h.birthYear === statsYear).length;
  const constructed = statsYear === state.year
    ? state.lifetimeStats?.buildingsConstructedThisYear
    : priorRecord?.buildings.constructed;

  // Current married population is a stock; completed marriage events are a flow.
  // Divorce and death must not subtract completed weddings.
  const marriedHumans = humans.filter(isMarriedOrExpecting).length;
  const marriagesThisYear = (statsYear === state.year ? state.lifetimeStats?.marriagesThisYear : undefined)
    ?? (state.eventLog ?? []).filter(event => event.type === 'marriage' && event.year === statsYear).length;

  const animalTypes = new Set<ET>([
    ET.Rabbit, ET.Deer, ET.Wolf, ET.Fox, ET.Werewolf, ET.Wildkin,
  ]);
  const animalBirths = alive.filter(
    (e) => animalTypes.has(e.type) && e.birthYear === statsYear && e.birthYear >= 0,
  ).length;

  const currentUpgrades = state.buildings.reduce(
    (sum, b) => sum + (b.level > 1 ? b.level - 1 : 0),
    0,
  );
  // `upgradedTotal` is the cumulative baseline and `buildings.upgraded` only this year's delta, so
  // comparing the cumulative count against the delta reported phantom upgrades.
  const prevUpgrades = prevYearStats?.buildings.upgradedTotal ?? 0;
  const upgradesThisYear = Math.max(0, currentUpgrades - prevUpgrades);

  // Friendships, reported once a year: `bondsFormed` needs a baseline. A fresh world's first year has
  // none, an older save's growth is unknown (omitted, never wrong), otherwise it is the difference.
  const census = bondCensus(humans);
  const prevSocial = prevYearStats?.social;
  const social: BondCensus & { bondsFormed?: number } = {
    ...census,
    bondsFormed: prevSocial
      ? Math.max(0, census.closeBonds - prevSocial.closeBonds)
      : prevYearStats
        ? undefined
        : census.closeBonds,
  };

  const stats: YearlyStats = {
    year: statsYear,
    population: {
      humans: humans.length,
      rabbits: state.wildlifeCounts.rabbits,
      deer: state.wildlifeCounts.deer,
      wolves: state.wildlifeCounts.wolves,
      foxes: state.wildlifeCounts.foxes,
    },
    births: {
      humans: humanBirths,
      animals: animalBirths,
    },
    deaths: {
      // `gameTick` tallies these per tick, because by the time a year closes `state.entities`
      // holds only the living (the old `!e.alive` filters here always produced 0).
      humans: state.deathsThisYear?.humans ?? 0,
      animals: state.deathsThisYear?.animals ?? 0,
    },
    marriages: marriagesThisYear,
    marriedCount: marriedHumans,
    buildings: {
      completed: state.buildings.filter(b => b.completed).length,
      ...(constructed == null ? {} : { constructed }),
      total: state.totalBuildingsCompleted,
      upgraded: upgradesThisYear,
      upgradedTotal: currentUpgrades,
    },
    resources: { ...state.resources },
    ecosystem: {
      health: getEcosystemHealth(state),
      pollution: state.pollutionLevel,
      biodiversity: state.biodiversityIndex,
    },
    events: [...(state.eventsThisYear ?? [])],
    social,
  };

  return stats;
}

export function updateLifetimeStats(state: WorldState, stats: LifetimeStats): LifetimeStats {
  const s = { ...stats };

  // The yearly window is capped at 50 records, so summing it shrinks after year 50. Carry the
  // latest record forward instead: the first reconciliation still adopts the whole stored window.
  const latestYear = state.yearlyStats[state.yearlyStats.length - 1];
  const windowBirths = state.yearlyStats.reduce((sum, y) => sum + y.births.humans, 0);
  const windowDeaths = state.yearlyStats.reduce((sum, y) => sum + (y.deaths?.humans ?? 0), 0);
  s.totalHumansBorn = Math.max(windowBirths, stats.totalHumansBorn + (latestYear?.births.humans ?? 0));
  s.totalHumansDied = Math.max(
    windowDeaths,
    stats.totalHumansDied + (latestYear?.deaths?.humans ?? 0),
  );
  s.totalBuildings = state.totalBuildingsCompleted;
  s.technologiesResearched = state.unlockedTechs.length;
  if (latestYear) {
    // Weddings are counted at the event, not again at the year boundary.
    s.marriagesThisYear = 0;
    s.humanBirthsThisYear = 0;
    s.buildingsConstructedThisYear = 0;
    s.totalBuildingsUpgraded += latestYear.buildings.upgraded;
  }
  // tradeRoutesEstablished incremented in establishTradeRoute; disastersSurvived in worldEvents.ts

  // Find longest living human — the player's own settlers only, never a rival or visitor.
  const allHumans = state.entities.filter(isPlayerHumanShiftOwner);
  for (const h of allHumans) {
    if (h.age > s.longestLivingHuman.age && h.name) {
      s.longestLivingHuman = { name: citizenFullName(h), age: h.age };
    }
  }

  // Find largest population year
  for (const ys of state.yearlyStats) {
    if (ys.population.humans > s.largestPopulation.count) {
      s.largestPopulation = { count: ys.population.humans, year: ys.year };
    }
  }

  // Most productive year, on the same scan as the two records above. Guarded on a non-zero
  // completion count so a year that built nothing cannot take the record from the empty default.
  for (const ys of state.yearlyStats) {
    const constructed = ys.buildings.constructed ?? 0;
    if (constructed > s.mostProductiveYear.buildings) {
      s.mostProductiveYear = { year: ys.year, buildings: constructed };
    }
  }

  return s;
}

/** Record a world-event title for the closing year's statistics. */
export function trackYearEvent(state: WorldState, title: string): void {
  if (!state.eventsThisYear) state.eventsThisYear = [];
  if (!state.eventsThisYear.includes(title)) {
    state.eventsThisYear.push(title);
  }
}
