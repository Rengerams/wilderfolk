import { moveResident, rebuildChildrenIds } from '../housingPipeline';
import type { Entity, WorldState } from '../gameTypes';
import { EntityType, JobType } from '../gameTypes';
import type { TickContext } from './simulationTypes';
import {
  REPRODUCTION_COOLDOWN_TICKS,
  ticksForDays,
  getColonyDay,
} from '../dayCycle';
import { HUMAN_ADULT_MIN_AGE } from '../daycycleconstants';
import { resolveChildSurname, getRandomName } from '../nameLoader';
import { genomeOf, inheritGenome } from '../settlerTraits';
import { createEntity } from '../entityFactory';
import { advancePregnancy, clearPregnancy, getPregnancyProgressFraction } from '../pregnancy';
import { SPECIES_CONFIG } from '../speciesConfig';
import { pushNewEntity, allLivingHumans } from './simulationEntities';
import { recordGenealogyBirth } from '../genealogyRegistry';
import { recordHumanBirth } from '../stats';
import { pickHumanVariant } from '../humanSprites';
import { addBigNews, addFloatingText, addNotification, createDeathParticles } from '../simEffects';
import { logEvent } from '../eventLog';
import { PROFILE_REVISION, bumpRevision } from '../entityRevision';
import { logWildkinBirth } from '../wildkinChronicle';
import { humanDisplayName } from '../citizenId';
import { dampScandalReputationLoss } from '../townHall';
import { recordRelationshipDiagnostic } from '../relationshipDiagnostics';
import { adjustHumanStamina, getHumanStaminaRatio } from './humanPhysiology';
import { isPlayerHuman } from '../playerHuman';
import { seededRandomForRun, seededStreamForRun } from '../simRng';
import { addReputation } from '../simHelpers';
import { deterministicCos, deterministicSin } from '../simTrig';
import { isResidenceBuilding, isLeaderHouseResidence, residenceRoomFor } from '../housingModel';

const BIRTH_TALENT_JOBS = [
  JobType.Farmer, JobType.Lumberjack, JobType.Miner, JobType.Blacksmith,
  JobType.Merchant, JobType.Teacher, JobType.Doctor, JobType.Official,
  JobType.Priest, JobType.Gravekeeper, JobType.Hunter, JobType.Builder,
  JobType.Soldier, JobType.PrisonGuard, JobType.Innkeeper, JobType.Hotelier, JobType.Fisher,
] as const;

export function grantRareBirthTalent(child: Entity, birthKey: string): void {
  if (child.type !== EntityType.Human || child.age >= HUMAN_ADULT_MIN_AGE) return;
  const chance = seededRandomForRun(`${birthKey}:talent-chance`);
  if (chance >= 0.01) return;
  const roll = seededRandomForRun(`${birthKey}:talent-job`);
  const job = BIRTH_TALENT_JOBS[Math.floor(roll * BIRTH_TALENT_JOBS.length)]!;
  const strength = seededRandomForRun(`${birthKey}:talent-strength`);
  const value = chance < 0.001 ? 80 + strength * 15 : 40 + strength * 35;
  child.skills = { ...child.skills, [job]: Math.round(value * 10) / 10 };
  bumpRevision(child, PROFILE_REVISION);
}

export interface BirthContext {
  livingHumanAt: (id: number | null | undefined) => Entity | undefined;
}

export const LIFECYCLE_CONFIG = {
  WILDKIN_CHANCE: 0.03,
  DEER_PROXIMITY_RADIUS: 80,
  STILLBORN_CHANCE: 0.001,
  MATERNAL_STAMINA_COST: 9,
  MATERNAL_STAMINA_MIN: 18,
  FOREIGN_MATERNAL_ENERGY_COST: 45,
  FOREIGN_MATERNAL_ENERGY_MIN_RATIO: 0.18,
  STILLBORN_GRIEF_DAYS: 3,
  SCANDAL_BASE_REP_LOSS: -3,
  HOSPITAL_THRESHOLD_RATIO: 0.85,
} as const;

function safeAddChildId(parent: Entity, childId: number): void {
  parent.childrenIds ??= [];
  if (!parent.childrenIds.includes(childId)) {
    parent.childrenIds.push(childId);
  }
}

function clearExpectingStatus(human?: Entity): void {
  if (!human || !human.alive) return;
  if (human.relationshipStatus === 'expecting') {
    human.relationshipStatus = human.partnerId != null ? 'married' : 'single';
  }
}

/** The one pregnancy hospital threshold: 85% of this mother's individual term. */
export function isPregnancyHospitalDue(
  entity: Pick<Entity, 'pregnant' | 'pregnancyProgress' | 'pregnancyDueProgress'>,
): boolean {
  return entity.pregnant === true
    && getPregnancyProgressFraction(entity) >= LIFECYCLE_CONFIG.HOSPITAL_THRESHOLD_RATIO;
}

/**
 * Advances pregnancy progress and executes delivery upon reaching term.
 */
export function tickPregnancyAndBirth(
  state: WorldState,
  ctx: TickContext,
  entity: Entity,
  opts: BirthContext,
): void {
  const { width, height, byType, newEntities, entityById, updatedBuildings } = ctx;
  const { livingHumanAt } = opts;

  if (!advancePregnancy(entity)) return;

  // --- Birth --

  // Seeded per mother and tick: a delivery's position, wildkin roll, stillbirth roll and
  // child's gender are all world state, so the same seed must reproduce the same child.
  const birthKey = `birth:${entity.id}:${state.tick}`;
  const angle = seededRandomForRun(`${birthKey}:angle`) * Math.PI * 2;
  const nx = Math.min(width, Math.max(0, entity.x + deterministicCos(angle) * 10));
  const ny = Math.min(height, Math.max(0, entity.y + deterministicSin(angle) * 10));

  // The closest deer is the actual animal father, not the mother's human partner.
  let deerFather: Entity | undefined;
  let closestDeerDistanceSq = LIFECYCLE_CONFIG.DEER_PROXIMITY_RADIUS ** 2;
  for (const deer of byType[EntityType.Deer] ?? []) {
    if (!deer.alive) continue;
    const distanceSq = (deer.x - entity.x) ** 2 + (deer.y - entity.y) ** 2;
    if (distanceSq >= closestDeerDistanceSq) continue;
    closestDeerDistanceSq = distanceSq;
    deerFather = deer;
  }
  const wildkinBirth = deerFather != null && seededRandomForRun(`${birthKey}:wildkin`) < LIFECYCLE_CONFIG.WILDKIN_CHANCE;
  const biologicalFatherIdAtBirth = entity.pregnantById ?? undefined;
  const pregnancyFromYouthLove = entity.pregnancyFromYouthLove === true;

  const husband = entity.partnerId != null ? livingHumanAt(entity.partnerId) : undefined;
  const biologicalFather = biologicalFatherIdAtBirth != null ? livingHumanAt(biologicalFatherIdAtBirth) : undefined;

  // Mother recovery and pregnancy reset
  if (isPlayerHuman(entity)) {
    const currentStamina = getHumanStaminaRatio(entity) * 100;
    const recoveredStamina = Math.max(
      LIFECYCLE_CONFIG.MATERNAL_STAMINA_MIN,
      currentStamina - LIFECYCLE_CONFIG.MATERNAL_STAMINA_COST,
    );
    adjustHumanStamina(entity, recoveredStamina - currentStamina);
  } else {
    entity.energy = Math.max(
      entity.maxEnergy * LIFECYCLE_CONFIG.FOREIGN_MATERNAL_ENERGY_MIN_RATIO,
      entity.energy - LIFECYCLE_CONFIG.FOREIGN_MATERNAL_ENERGY_COST,
    );
  }
  recordRelationshipDiagnostic('birthsCompletedThisInterval');
  clearPregnancy(entity);
  clearExpectingStatus(entity);
  entity.reproductionCooldown = REPRODUCTION_COOLDOWN_TICKS;

  // Repair legacy status on partners without changing current relationship status.
  clearExpectingStatus(husband);
  clearExpectingStatus(biologicalFather);

  // --- OUTCOME BRANCH 1: WILDKIN BIRTH ---
  if (wildkinBirth) {
    const wildkin = createEntity(
      EntityType.Wildkin,
      nx,
      ny,
      state.nextEntityId++,
      SPECIES_CONFIG[EntityType.Wildkin].spawnEnergy,
      true,
      { motherId: entity.id, fatherId: deerFather!.id },
    );
    wildkin.name = `Wildkin #${wildkin.id}`;
    wildkin.birthDay = state.dayInYear;
    wildkin.wildkinGuardianId = entity.id;
    pushNewEntity(state, ctx, wildkin);
    // Register both parents even when the first birth happens before the daily census.
    recordGenealogyBirth(state, entity);
    recordGenealogyBirth(state, deerFather!);
    recordGenealogyBirth(state, wildkin);
    addBigNews(
      state,
      '🦌 Wildkin Born!',
      `${entity.name || 'A settler'} gave birth to a gentle Wildkin — a rare gift of the forest.`,
      'neutral',
    );
    addFloatingText(state, entity.x, entity.y - 20, 'Wildkin born!', '#a3a35a');
    logWildkinBirth(state, wildkin, entity.name ?? '', `Deer #${deerFather!.id}`);
    return;
  }

  // --- Outcome Branche 2
  if (seededRandomForRun(`${birthKey}:stillborn`) < LIFECYCLE_CONFIG.STILLBORN_CHANCE) {
    entity.griefUntilTick = Math.max(
      entity.griefUntilTick ?? 0,
      state.tick + ticksForDays(LIFECYCLE_CONFIG.STILLBORN_GRIEF_DAYS),
    );
    addFloatingText(state, entity.x, entity.y - 20, 'Stillborn…', '#9ca3af');
    addNotification(state, 'Stillborn', `${entity.name || 'A settler'}'s baby did not survive birth.`, 'warning');
    logEvent(state, 'death', `${entity.name || 'A settler'} lost the baby — stillborn.`, entity.name);
    return;
  }

  // --- OUTCOME BRANCH 3: HUMAN BIRTH ---
  const { surname: babySurname, isBastard } = resolveChildSurname(
    entity,
    entity.partnerId,
    biologicalFatherIdAtBirth,
    husband,
    biologicalFather,
    pregnancyFromYouthLove,
  );

  const babyGen = (entity.generation ?? 0) + 1;
  const childGender: 'male' | 'female' = seededRandomForRun(`${birthKey}:gender`) > 0.5 ? 'male' : 'female';
  const inheritedGenome = inheritGenome(
    genomeOf(entity),
    genomeOf(biologicalFather),
    seededStreamForRun(`${birthKey}:genome`),
  );

  const child = createEntity(EntityType.Human, nx, ny, state.nextEntityId++, 80, true, {
    gender: childGender,
    ageYears: 0,
    colonyDay: getColonyDay(state),
    fatherId: biologicalFatherIdAtBirth,
    motherId: entity.id,
    generation: babyGen,
    surname: babySurname,
    isBastard,
    spriteVariant: entity.spriteVariant ?? pickHumanVariant(entity.id, childGender),
    inheritedGenome,
  });

  child.name = getRandomName(childGender);
  grantRareBirthTalent(child, birthKey);
  // Newborns stay with their mother. The Leader's House is exempt from ordinary
  // bed capacity for the leader's descendants; regular residences still require room.
  const motherHome = entity.residenceBuildingId == null
    ? undefined
    : updatedBuildings.find((building) => building.id === entity.residenceBuildingId);
  const birthResidence = motherHome
    && isResidenceBuilding(motherHome)
    && (isLeaderHouseResidence(motherHome)
      || residenceRoomFor(child, motherHome, allLivingHumans(state, newEntities, entityById)))
    ? motherHome.id
    : undefined;
  moveResident(child, birthResidence, 'birth', { buildings: updatedBuildings });
  // Keep the residence mirror valid even for checks between birth and the end-of-tick sync.
  if (child.residenceBuildingId != null && motherHome && !motherHome.occupants.includes(child.id)) {
    motherHome.occupants.push(child.id);
  }
  if (isPlayerHuman(entity)) recordHumanBirth(state, child);
  pushNewEntity(state, ctx, child);

  // The assign layer rebuilds occupants from `ctx.byType`, which misses a same-tick newborn
  // (`pushNewEntity` only fills `ctx.newEntities`), so add the child to the live Human bucket.
  const newbornBucket = byType[EntityType.Human];
  if (newbornBucket && !newbornBucket.includes(child)) {
    newbornBucket.push(child);
  }

  recordGenealogyBirth(state, entity);
  if (biologicalFather) recordGenealogyBirth(state, biologicalFather);
  recordGenealogyBirth(state, child);

  // Synchronize family relationships
  safeAddChildId(entity, child.id);

  if (biologicalFather?.alive) {
    biologicalFather.flash = 10;
    safeAddChildId(biologicalFather, child.id);
  }

  if (husband?.alive && !isBastard) {
    husband.flash = 10;
    safeAddChildId(husband, child.id);
  }

  rebuildChildrenIds(allLivingHumans(state, newEntities, entityById));
  createDeathParticles(state, entity.x, entity.y - 10, isBastard ? '#a855f7' : '#ffb6c1', 12, 'heart');

  const childLabel = `${child.name}${babySurname ? ` ${babySurname}` : ''}`;

  if (isBastard) {
    addFloatingText(state, entity.x, entity.y - 20, `${childLabel} born (bastard)`, '#c084fc');
    const fatherName = biologicalFather ? humanDisplayName(biologicalFather) : 'an unknown father';
    const bastardDetail =
      husband && biologicalFather && husband.id !== biologicalFather.id
        ? `${childLabel} — ${humanDisplayName(husband)} is not the father (${fatherName})`
        : `${childLabel} — born outside wedlock (father: ${fatherName})`;

    addBigNews(state, '⚜ Bastard Born', bastardDetail, 'negative');
    addNotification(state, 'Bastard Born', bastardDetail, 'warning');
    logEvent(state, 'birth', `${childLabel} was born a bastard`, child.name);

    if (husband && biologicalFather && husband.id !== biologicalFather.id) {
      addReputation(
        state,
        dampScandalReputationLoss(LIFECYCLE_CONFIG.SCANDAL_BASE_REP_LOSS, updatedBuildings),
      );
      logEvent(
        state,
        'scandal',
        `Village gossip — ${childLabel} may not be ${humanDisplayName(husband)}'s child`,
        child.name,
      );
    }
  } else {
    addFloatingText(state, entity.x, entity.y - 20, `${childLabel} born!`, '#ff69b4');
    addNotification(state, 'New Birth', `${childLabel} was born to ${entity.name || 'mother'}!`, 'success');
    logEvent(state, 'birth', `${childLabel} was born`, child.name);
  }
}