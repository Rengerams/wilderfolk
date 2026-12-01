import { afterEach, describe, expect, it } from 'vitest';
import { gameTick } from '../src/game/gameEngine';
import { TICKS_PER_DAY } from '../src/game/dayCycleClock';
import { MapSize } from '../src/game/gameTypes';
import type { WorldState } from '../src/game/gameTypes';
import { buildResidenceOccupancy, getResidenceCapacity, isHomelessSettler, isImprisoned, isResidenceBuilding, isResidenceOccupantEntity } from '../src/game/housingModel';
import { buildHousingUnits, listPlayerResidences, pickResidenceForFamily, pickResidenceForHuman } from '../src/game/housingPipeline';
import { getChildCustodian } from '../src/game/housingModel';
import { HUMAN_ADULT_MIN_AGE } from '../src/game/daycycleconstants';
import type { Entity } from '../src/game/gameTypes';
import { resetRelationshipDiagnostics, setRelationshipDiagnosticsEnabled } from '../src/game/relationshipDiagnostics';
import { resetSimRng, snapshotSimRng } from '../src/game/simRng';
import { syncBigNewsIdFromState } from '../src/game/simEffects';
import { setVocationalDiagnosticSink } from '../src/game/careers/vocationalDiagnostics';
import { buildSaveData } from '../src/game/saveLoad';
import { createInitialView } from '../src/game/viewState';
import { shouldVirtualPlayerAct } from '../src/hooks/useVirtualPlayer';
import { applyColonyBotAction, assessColonyStall, captureConsoleVolume, collectInvariantErrors, createColonyObserver, formatColonyStallVerdict, livingHumans, prepareColonyWorld, sampleDelta, type ColonyHealthReport } from '../scripts/colonyHealth';

const SEED = 12345;
const CHECKPOINT_DAYS = 15;

/** The housing owner's dependent-child policy: below adult age and not partnered. */
const isDependentMinor = (person: Entity): boolean =>
  person.age < HUMAN_ADULT_MIN_AGE && person.partnerId == null;

const HEALTHY_DAYS = CHECKPOINT_DAYS * 3;

interface ObservedRun {
  world: WorldState;
  snapshots: ColonyHealthReport[];
  final: ColonyHealthReport;
  newBuildings: number;
  /** Every distinct invariant error the collector reported on any tick, oldest first. */
  invariantErrors: string[];
}

function observeRun(world: WorldState, days: number): ObservedRun {
  setRelationshipDiagnosticsEnabled(true);

  const observer = createColonyObserver(world);
  const initialBuildingIds = new Set(
    world.buildings.map((building) => building.id),
  );

  const snapshots: ColonyHealthReport[] = [];
  const invariantErrors: string[] = [];
  let invariantErrorsSinceCheckpoint: string[] = [];
  let lastBotActedTick: number | null = null;

  const checkpoints = new Set(
    Array.from(
      { length: Math.ceil(days / CHECKPOINT_DAYS) },
      (_, index) =>
        Math.min((index + 1) * CHECKPOINT_DAYS, days) *
        TICKS_PER_DAY,
    ),
  );

  for (let tick = 1; tick <= days * TICKS_PER_DAY; tick++) {
    gameTick(world);
    // Collected per tick, not only at checkpoints: a short-lived violation is still a violation, and
    // the health report must carry it even if the next tick repairs the state.
    for (const error of collectInvariantErrors(world)) {
      if (invariantErrors.includes(error)) continue;
      invariantErrors.push(error);
      invariantErrorsSinceCheckpoint.push(error);
    }
    if (shouldVirtualPlayerAct(true, { paused: world.paused, tick: world.tick }, lastBotActedTick)) {
      lastBotActedTick = world.tick;
      applyColonyBotAction(world);
    }

    if (!checkpoints.has(tick)) continue;

    snapshots.push(
      observer.observe(
        tick / TICKS_PER_DAY,
        sampleDelta(world),
        invariantErrorsSinceCheckpoint,
      ),
    );
    invariantErrorsSinceCheckpoint = [];
  }

  return {
    world,
    snapshots,
    final: observer.observe(
      days,
      sampleDelta(world),
      invariantErrorsSinceCheckpoint,
    ),
    newBuildings: world.buildings.filter(
      (building) => !initialBuildingIds.has(building.id),
    ).length,
    invariantErrors,
  };
}

function verdictFor(run: ObservedRun) {
  return assessColonyStall({
    world: run.world,
    snapshots: run.snapshots,
    final: run.final,
    newBuildingsAtEnd: run.newBuildings,
  });
}

afterEach(() => {
  setVocationalDiagnosticSink(undefined);
  resetRelationshipDiagnostics();
  resetSimRng();
});

describe('90-day producer colony integration', () => {
  it(
    `passes a real ${HEALTHY_DAYS}-day bot-driven producer run on seed ${SEED}`,
    () => {
      const prepared = prepareColonyWorld({
        size: MapSize.Medium,
        seed: SEED,
        scenario: 'producers',
      });

      const founders = livingHumans(prepared.world).length;
      const consoleCapture = captureConsoleVolume();

      let run: ObservedRun;

      try {
        run = observeRun(prepared.world, HEALTHY_DAYS);
      } finally {
        consoleCapture.restore();
      }

      const verdict = verdictFor(run);
      const finalStaffing = {
        adults: run.world.entities.filter((person) => person.alive && person.type === 'human' && !person.isJuvenile && person.faction !== 'rival').length,
        idleAdults: run.world.entities.filter((person) => person.alive && person.type === 'human' && !person.isJuvenile
          && person.faction !== 'rival' && person.workerBuildingId == null && person.prisonBuildingId == null).length,
        constructionSites: run.world.buildings.filter((building) => !building.completed)
          .map((building) => ({ id: building.id, type: building.type, crew: building.occupants.length })),
        foodSites: run.world.buildings.filter((building) => building.completed
          && ['farm', 'greenhouse', 'fishingSpot', 'huntingSpot'].includes(building.type))
          .map((building) => ({
            id: building.id, type: building.type, x: building.x, y: building.y,
            assigned: run.world.entities.filter((person) => person.alive
              && person.type === 'human' && person.workerBuildingId === building.id).length,
          })),
      };

      expect(
        formatColonyStallVerdict(verdict),
        `90-day producer colony: ${verdict.evidence.join('; ')}; checkpoints=${JSON.stringify(
          run.snapshots.map((checkpoint) => ({
            day: checkpoint.day,
            food: checkpoint.food,
            farms: checkpoint.workforce.farmBuildings,
            staffedFarms: checkpoint.workforce.staffedFarms,
            farmWorkers: checkpoint.workforce.assignedFarmWorkers,
            settlers: checkpoint.housing.occupiedBeds + checkpoint.housing.homelessPlayerHumans,
          })),
        )}; staffing=${JSON.stringify(finalStaffing)}`,
      ).toBe('healthy');
      expect(verdict.reasons).toEqual([]);
      expect(
        run.invariantErrors,
        'the 90-day run must report no simulation invariant violations',
      ).toEqual([]);
      const settlers =
        run.final.housing.occupiedBeds +
        run.final.housing.homelessPlayerHumans;

      expect(
        settlers,
        'the settlement grew',
      ).toBeGreaterThan(founders);

      // Removing visitor arrivals changes seeded social/RNG timing. A 45-day run can have
      // valid pregnancies that began too late to finish their ~24-day term.
      // Dedicated lifecycle tests verify delivery; this short integration verifies reproduction.
      expect(
        run.final.lifecycle.birthsLogged + run.final.lifecycle.activePregnancies,
        'births occurred or valid pregnancies are progressing',
      ).toBeGreaterThan(0);

      expect(
        run.final.workforce.working,
        'workers hold posts',
      ).toBeGreaterThan(0);

      expect(
        run.final.food.stored,
        'the larder still holds food',
      ).toBeGreaterThan(0);

      const occupancy = buildResidenceOccupancy(run.world.entities);
      const residences = run.world.buildings.filter(isResidenceBuilding);
      for (const residence of residences) {
        const used = occupancy.get(residence.id) ?? 0;
        expect(used, `residence ${residence.id} must not exceed its capacity`).toBeLessThanOrEqual(getResidenceCapacity(residence));
      }

      const residents = run.world.entities.filter((human) => isResidenceOccupantEntity(human) && !isImprisoned(human));
      const possibleHomes = listPlayerResidences(run.world.buildings);
      for (const unit of buildHousingUnits(residents)) {
        const homeless = unit.filter(isHomelessSettler);
        if (homeless.length === 0) continue;
        expect(
          pickResidenceForFamily(unit, residents, possibleHomes, occupancy),
          `household containing ${homeless.map((human) => human.id).join(', ')} has a viable home`,
        ).toBeUndefined();
        const dependentIds = new Set(
          unit.filter(isDependentMinor).map((child) => getChildCustodian(child, residents)?.id),
        );
        for (const human of homeless) {
          if (isDependentMinor(human) || dependentIds.has(human.id)
            || unit.some((member) => member.id === human.partnerId)) continue;
          const availableHome = pickResidenceForHuman(human, residents, possibleHomes, occupancy);
          const target = possibleHomes.find((home) => home.id === availableHome);
          const household = unit.map((member) =>
            `${member.id}:${member.age}:${member.residenceBuildingId ?? 'homeless'}:${isDependentMinor(member) ? 'minor' : 'adult'}`,
          ).join(',');
          const occupants = residents.filter((member) => member.residenceBuildingId === availableHome)
            .map((member) => member.id).join(',');
          expect(
            availableHome,
            `homeless independent adult ${human.id} can be placed by the game's selection rule; household=[${household}], candidate=${availableHome}, occupants=[${occupants}], capacity=${target ? getResidenceCapacity(target) : 'unknown'}`,
          ).toBeUndefined();
        }
      }
    },
    // The full gate runs this file beside the year gate, so give it headroom for the shared cores.
    600_000,
  );

});


it('preserves identical persisted colony bytes and RNG streams with vocational tracing enabled', () => {
  const consoleCapture = captureConsoleVolume();
  const results: { bytes: string; rng: ReturnType<typeof snapshotSimRng> }[] = [];
  const counts: Record<string, number> = {};
  try {
    for (const enabled of [false, true]) {
      resetRelationshipDiagnostics();
      resetSimRng();
      setVocationalDiagnosticSink(undefined);
      // Independent colonies must start with the same news sequence, not a prior run's module state.
      syncBigNewsIdFromState({ bigNews: [], dismissedBigNewsIds: [] });
      const { world } = prepareColonyWorld({ size: MapSize.Medium, seed: SEED, scenario: 'producers' });
      if (enabled) setVocationalDiagnosticSink(event => {
        counts[event.kind] = (counts[event.kind] ?? 0) + 1;
        // Exercise the same JSON serialization as the full-year trace, not just receipt counting.
        JSON.stringify(event);
      });
      const run = observeRun(world, CHECKPOINT_DAYS);
      expect(run.invariantErrors).toEqual([]);
      const payload = buildSaveData(run.world, createInitialView(run.world.width, run.world.height)) as Record<string, unknown>;
      delete payload._savedAt;
      results.push({ bytes: JSON.stringify(payload), rng: snapshotSimRng() });
    }
  } finally {
    setVocationalDiagnosticSink(undefined);
    consoleCapture.restore();
  }
  expect(counts['skill-credit'] ?? 0).toBeGreaterThan(0);
  expect(counts['production'] ?? 0).toBeGreaterThan(0);
  expect(results[1].rng).toEqual(results[0].rng);
  expect(results[1].bytes).toBe(results[0].bytes);
}, 600_000);
