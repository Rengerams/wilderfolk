import { normalizeDutyObservationDay, normalizeDutyObservationHistory } from './workAttendanceHistory';
import { normalizeHiringDecisionReceipt } from './workforceDecisionHistory';
import { legacyHumanNeeds, normalizeHumanNeeds } from './simulation/humanPhysiology';
import { isFiniteNumber, isNonEmptyString } from './inputGuards';
import { villageFileSlug } from './fileNames';
import { normalizeCareerHistory } from './careers/careerHistory';
import { normalizeCareerMilestones } from './careers/careerProgression';
import { applyLeaderHousePhase } from './leaderHouse';
import { assignMissingResidences, moveResident, rebuildChildrenIds } from './housingPipeline';
import type { WorldState, Entity, TerrainTile, Building } from './gameTypes';
import { EntityType, BuildingType, JobType, isJobType, TerrainType, WeatherType, DEFAULT_WORKSHOP_RECIPE_ID, MAP_SIZE_DIMENSIONS, FACTION_WANDER_PHASES, MapSize, PATH_CELL, createInitialResearchNodes } from './gameTypes';
import { rebakeTerrainGrids, setTileOverride, tileTypeAt } from './terrain/terrainGrid';
import { isWaterTerrainType } from './terrain/terrainTraits';
import { INITIAL_CHALLENGES } from './challenges';
import { normalizeLifetimeStats, reconcileMarriageStatistics, reconcileHistoricalEventStatistics } from './stats';
import {
  mergeForSave,
  createViewFromSave,
  restoreTransientWorldFieldsFromSave,
  type ViewState,
} from './viewState';
import { ENTITY_PERSISTED_FIELDS, WORLD_STATE_SAVE_KEYS, SAVE_FORMAT_VERSION, LEGACY_SAVE_GAME_VERSIONS } from './saveSchema';
import { generateWorldMap } from './terrainGen';
import { legacyTerrainSeed } from './terrain/terragen';
import {
  getCalendarDay, getHourOfDay, getAbsoluteCalendarDay, migrateHumanAges,
  TICKS_PER_DAY, LEGACY_TICKS_PER_DAY, DAYS_PER_YEAR,
  repairJuvenileAssignmentsOnLoad, getColonyDay, setHumanBirthFromAge,
} from './dayCycle';
import { DAILY_PHASE_HOURS, displayYear, getTickOfDay, normalizeWorkdaySettlementDay, TICKS_PER_HOUR, WORKDAY_CLOSE_TICK } from './dayCycleClock';
import { repairHospitalDutyOnLoad } from './hospitalShifts';
import { repairPrisonDutyOnLoad } from './prisonGuardDuty';
import { settleDailyVillageWorkAttendance } from './dailyWorkAttendance';
import { settleWorkday } from './tickLayerDaily';
import { buildEntityByType } from './simFocus';
import { buildHuntTargetByPreyIndex } from './simulation/simulationEntities';
import { isWorkAttendanceSnapshotValid, normalizeSavedWorkSegments } from './workAttendance';
import { mergeCombatResearchNodes } from './combat';
import { loadAutoSavePreference } from './preferences';
import { logEvent, repairEventLogOnLoad, syncEventLogIdFromState } from './eventLog';
import { pickHumanVariant } from './humanSprites';
import { migrateLegacyMoonHowler, syncMoonHowlerForms } from './moonHowler';
import { reconcileFamilyReferencesAfterRemoval, reconcileOrphanedMarriages } from './humanLifecycleCleanup';
import { isForeignFaction, isPlayerHuman } from './playerHuman';
import { clampCloseFriendships } from './relationships';
import { PLAYABLE_SPEEDS } from './gameConstants';
import { GAME_VERSION } from './version';
import { ensureEntitySkills } from './skills';
import { TICKED_SPECIES } from './entityFactory';
import { HUMAN_ADULT_MIN_AGE } from './daycycleconstants';
import { normalizeWorkSchedule } from './workSchedule';
import { normalizeWorkforcePolicy, normalizeWorkforceFocus } from './workforcePolicy';
import { normalizeDistrictPlan } from './districts';
import { normalizeVenueSchedule } from './venueSchedule';
import { normalizeFestivalState, repairStaleFestivalOnLoad } from './dailyWorldEvents';
import { normalizeSettledEcology } from './dailyEcology';

import { seedTutorialSeenForExistingState } from './contextualTutorial';
import { adoptSimSeedFromWorld, restoreSimRng, seededStreamForRun, snapshotSimRng, worldSimRngSnapshot } from './simRng';
import { backfillLegacyGenome, normalizeGenome } from './settlerTraits';
import { normalizeMarks } from './personalMarks';
import { syncResearchUnlocks } from './research';
import { assignMissingWorkers, restoreWorkerRosterAfterCustody } from './workforce';
import {
  preserveActiveEventDismissal,
  preserveBigNewsDismissals,
  syncBigNewsIdFromState,
} from './simEffects';
import { ensureEntityByIdMap, rebuildEntityByIdMap } from './entityIndex';
import {
  getCampDistancePixels,
  getCampDistanceTiles,
  getIncomingRaidExpireTicks,
} from './frontierCombat';
import { computePopulationCounts, computeWildlifeCounts, wildlifeCountsFromPopulation } from './entityCounts';
import { BASE_IRON_STORAGE, computeStorageMax, ensureFullTradeRoutes, updateStorageCaps } from './economy';
import { enrichTradeRoute, scheduleTradeRouteDeparture } from './tradeCaravans';
import { rebuildBeautyGridFromWorld } from './beautyGrid';
import { ScentGrid, isScentGridRuntime } from './scentGrid';
import { validateVillageLeaderOnLoad } from './villageLeadership';
import { normalizeSpotlightLoreOnLoad } from './spotlightLore';
import { syncGenealogyRegistry } from './genealogyRegistry';
import { ensureValleyEcologyOnLoad, valleyStageIndex } from './ecologyStage';
import { migrateVillageForgeOnLoad } from './forge';
import { nearestWalkableWorldPoint, setCurrentPathMap } from './pathfinding';
import { pruneOrphanRivalEntities } from './rivalEvents';

const SAVE_KEY = 'ecosim_save';
/** A file import never writes the quick-save; the import has its own recoverable slot. */
const IMPORTED_SAVE_KEY = 'ecosim_imported_save';

/**
 * The most a save payload may weigh before it leaves the browser slot for a file. One slot shares a
 * typical ~5 MiB localStorage quota and browsers store UTF-16, so 4.0 MB stored stays clear.
 */
export const BROWSER_SLOT_BUDGET_BYTES = 4_000_000;

/** localStorage stores UTF-16, so a serialized code unit costs two bytes of the quota. */
const STORED_BYTES_PER_CODE_UNIT = 2;

/** The map sizes whose colony will not fit the one browser slot — Large and Huge. */
const FILE_ONLY_MAP_SIZES: readonly MapSize[] = [MapSize.Large, MapSize.Huge];

/** Why a colony's save goes to a file instead of the browser slot. */
export type FileSaveReason = 'map-too-large' | 'payload-too-large';

/** Where a colony's payload has to be written. */
export type SaveRoute =
  | { target: 'slot' }
  | { target: 'file'; reason: FileSaveReason };

/** Move humans restored onto water, decor or a completed wall onto the nearest valid ground cell. */
function repairLoadedHumanGround(world: WorldState): number {
  if (!world.worldMap) return 0;
  let repaired = 0;
  for (const entity of world.entities) {
    if (!entity.alive || entity.type !== EntityType.Human) continue;
    const point = nearestWalkableWorldPoint(world.worldMap, world.buildings, entity.x, entity.y);
    if (!point || (point.x === entity.x && point.y === entity.y)) continue;
    entity.x = point.x;
    entity.y = point.y;
    entity.vx = 0;
    entity.vy = 0;
    repaired++;
  }
  return repaired;
}

/** Old saves without a format marker use an explicit, release-independent compatibility list. */
const LEGACY_SAVE_GAME_VERSION_SET: ReadonlySet<string> = new Set(LEGACY_SAVE_GAME_VERSIONS);

/**
 * The one genotype load boundary: keep a valid saved genome, backfill an old player settler
 * deterministically, and drop the retired categorical traits field.
 */
function backfillLegacySettlerDNA(entities: Entity[]): number {
  let filled = 0;
  for (const entity of entities) {
    if (entity.type !== EntityType.Human && entity.type !== EntityType.Werewolf) continue;
    // Foreign humans stay neutral by contract; adoption already dropped their genome and marks.
    if (isForeignFaction(entity.faction)) continue;
    // A cursed settler may be saved in moon form, which is still the same person and their genome.
    if (!entity.alive) continue;
    const saved = normalizeGenome(entity.genomeV2);
    if (saved !== undefined) {
      entity.genomeV2 = saved;
      continue;
    }
    entity.genomeV2 = backfillLegacyGenome(seededStreamForRun(`settlerGenome:${entity.id}`));
    filled++;
  }
  return filled;
}

/** Restore entity fields that must survive save/load (see ENTITY_PERSISTED_FIELDS). */
function migrateEntityPersistedFields(entity: Entity, saved: Partial<Entity>, tickScale: number): void {
  for (const key of ENTITY_PERSISTED_FIELDS) {
    const value = saved[key];
    if (value !== undefined) {
      (entity as unknown as Record<string, unknown>)[key] = value;
    }
  }
  const specialistTicks = entity.schoolSpecialistTicksToday;
  if (specialistTicks !== undefined && (!Number.isSafeInteger(specialistTicks) || specialistTicks < 0
    || !Number.isSafeInteger(entity.schoolTicksToday) || specialistTicks > (entity.schoolTicksToday ?? 0))) {
    entity.schoolSpecialistTicksToday = undefined;
  }
  const wander = entity.factionWander;
  if (wander !== undefined && (
    !wander || !isForeignFaction(entity.faction)
    || !Number.isFinite(wander.targetX) || !Number.isFinite(wander.targetY)
    || !Number.isSafeInteger(wander.idleUntilTick)
    || !FACTION_WANDER_PHASES.includes(wander.phase)
    || (wander.poiLabel !== undefined && typeof wander.poiLabel !== 'string')
  )) delete entity.factionWander;
  // Normalize the parked form without modifying the parsed save's nested snapshot.
  if (entity.moonHowlerSaved) entity.moonHowlerSaved = { ...entity.moonHowlerSaved };
  for (const assignment of [entity, entity.moonHowlerSaved]) {
    if (!assignment) continue;
    const legacy = assignment as typeof assignment & { homeBuildingId?: unknown };
    if (!Object.hasOwn(assignment, 'workerBuildingId')
      && typeof legacy.homeBuildingId === 'number'
      && Number.isSafeInteger(legacy.homeBuildingId) && legacy.homeBuildingId >= 0) {
      assignment.workerBuildingId = legacy.homeBuildingId;
    }
    // Remove the retired own property, not merely its value: both restored objects and
    // subsequent serialization must have the same authoritative workplace field.
    delete legacy.homeBuildingId;
    if (!isJobType(assignment.job)) assignment.job = undefined;
    if (assignment.occupation === 'settler' || assignment.occupation === 'unemployed') assignment.occupation = undefined;
  }
  if (entity.type === EntityType.Human || entity.type === EntityType.Werewolf) {
    entity.hiringDecisionReceipt = normalizeHiringDecisionReceipt(saved.hiringDecisionReceipt, tickScale);
    if (entity.hiringDecisionReceipt?.selected.id !== entity.id) entity.hiringDecisionReceipt = undefined;
    entity.careerHistory = normalizeCareerHistory(saved.careerHistory);
    entity.careerMilestones = normalizeCareerMilestones(saved.careerMilestones, entity.careerHistory);
    const validSite = (id: unknown): id is number =>
      typeof id === 'number' && Number.isSafeInteger(id) && (id === -1 || id >= 0);
    entity.scheduleWorkedSiteIdToday = validSite(saved.scheduleWorkedSiteIdToday)
      ? saved.scheduleWorkedSiteIdToday : undefined;
    entity.scheduleLastWorkedSiteId = validSite(saved.scheduleLastWorkedSiteId)
      ? saved.scheduleLastWorkedSiteId : undefined;
    const validJob = (job: unknown): job is JobType | null =>
      job === null || isJobType(job);
    entity.scheduleWorkedJobToday = validJob(saved.scheduleWorkedJobToday)
      ? saved.scheduleWorkedJobToday : undefined;
    entity.scheduleLastWorkedJob = validJob(saved.scheduleLastWorkedJob)
      ? saved.scheduleLastWorkedJob : undefined;
    entity.scheduleWorkSegmentsToday = normalizeSavedWorkSegments(saved.scheduleWorkSegmentsToday, tickScale);
    entity.dutyObservationToday = normalizeDutyObservationDay(saved.dutyObservationToday, tickScale);
    entity.dutyObservationHistory = normalizeDutyObservationHistory(saved.dutyObservationHistory, tickScale);
    if (entity.scheduleWorkSegmentsToday === undefined && !isWorkAttendanceSnapshotValid(entity, TICKS_PER_DAY / tickScale)) {
      entity.scheduleWorkSegmentsToday = [];
      entity.scheduleWorkedTicksToday = 0;
      entity.schedulePresentTicksToday = 0;
    }
  }
  // Copy the saved map before removing obsolete keys; the parsed input remains untouched.
  if (entity.skills && typeof entity.skills === 'object') entity.skills = { ...entity.skills };
  ensureEntitySkills(entity);
}

/**
 * `slotWarning` means the file downloaded but the browser slot could not be written (full or blocked),
 * so the caller must not mark the slot present. `fileReason` means the slot was never attempted.
 */
export type SaveResult =
  | { success: true; slotWarning?: string; fileReason?: FileSaveReason }
  | { success: false; error: string; fileReason?: FileSaveReason };

/** Why a save payload was refused — `not-a-save` is valid JSON that is not a save at all. */
export type SaveReadFailure = 'empty' | 'unreadable' | 'malformed' | 'not-a-save' | 'version-mismatch';

export type SaveReadResult =
  | { valid: false; reason: SaveReadFailure; detail?: string }
  | { valid: true; parsed: Record<string, unknown> };

/** Why a full load attempt failed: the read refusal, or a payload that parsed but would not restore. */
export type SaveLoadFailure = { reason: SaveReadFailure | 'unrestorable'; detail?: string };

/** A load attempt's outcome — the session, or the reason the player has to be told. */
export type SaveLoadOutcome =
  | { ok: true; world: WorldState; view: ViewState }
  | ({ ok: false } & SaveLoadFailure);

function pickWorldStateFromSave(parsed: Record<string, unknown>): Partial<WorldState> {
  const out: Partial<WorldState> = {};
  for (const key of WORLD_STATE_SAVE_KEYS) {
    if (key in parsed) (out as Record<string, unknown>)[key] = parsed[key];
  }
  return out;
}

/** A JSON value that can carry save fields: not null, not an array. */
function isSaveObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** Names what the payload actually was, for a refusal detail a player can repeat back. */
function describeJsonShape(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'an array';
  return `a ${typeof value}`;
}

/**
 * Parse save JSON from localStorage or a downloaded .json file. A refusal always says why, and the
 * value is shape-checked before `_version` is read so no non-object payload throws out of a handler.
 */
export function parseSaveJson(raw: string | null | undefined): SaveReadResult {
  if (!raw || !raw.trim()) return { valid: false, reason: 'empty' };
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch (e) {
    console.error('Save parse failed:', e);
    return { valid: false, reason: 'malformed', detail: e instanceof Error ? e.message : String(e) };
  }
  if (!isSaveObject(payload)) {
    const detail = `payload is ${describeJsonShape(payload)}, not a save object`;
    console.error('Save parse failed: payload is not a save object');
    return { valid: false, reason: 'not-a-save', detail };
  }
  const parsed = payload;
  const version = parsed._version;
  // A valid JSON object without a usable `_version` is not a save of any build, so it gets its own
  // reason instead of being reported as another build's.
  if (typeof version !== 'string' && typeof version !== 'number') {
    const detail = version === undefined ? 'no _version field' : `_version is ${describeJsonShape(version)}`;
    return { valid: false, reason: 'not-a-save', detail };
  }
  const format = parsed._saveFormatVersion;
  if (format !== undefined) {
    // Explicit layout version is authoritative. A newer game build using this same layout can
    // be loaded without needing to add its marketing version to a hard-coded allow-list.
    if (format !== SAVE_FORMAT_VERSION || typeof version !== 'string') {
      return {
        valid: false,
        reason: 'version-mismatch',
        detail: `save format ${JSON.stringify(format)} vs supported format ${SAVE_FORMAT_VERSION} (save game v${String(version)}, build v${GAME_VERSION})`,
      };
    }
  } else if (typeof version !== 'string' || !LEGACY_SAVE_GAME_VERSION_SET.has(version)) {
    return {
      valid: false,
      reason: 'version-mismatch',
      detail: `legacy save game v${String(version)} has no save-format marker (build v${GAME_VERSION})`,
    };
  }
  return { valid: true, parsed };
}

/** Player-facing explanation for a refused save — one message per real cause. */
export function describeSaveReadFailure(
  failure: { reason: SaveReadFailure; detail?: string },
): string {
  switch (failure.reason) {
    case 'empty':
      return 'No save data found — the file is empty, or the browser save slot is clear.';
    case 'unreadable':
      return 'Could not read the browser save slot (storage unavailable or blocked).';
    case 'malformed':
      return `That save file is not valid JSON${failure.detail ? ` (${failure.detail})` : ''} — it is damaged or truncated.`;
    case 'not-a-save':
      return `That is not a Wilderfolk save${failure.detail ? ` (${failure.detail})` : ''} — load a save this build exported.`;
    case 'version-mismatch':
      return `This save version is not supported${failure.detail ? ` (${failure.detail})` : ''}. ${describeSaveCompatibility()}`;
  }
}

/**
 * Player-facing message for a refused load: a read refusal (via `describeSaveReadFailure`) or a payload
 * that parsed but could not be restored. The failing field detail is carried into the message.
 */
export function describeSaveLoadOutcome(failure: SaveLoadFailure): string {
  if (failure.reason === 'unrestorable') {
    return `The save parsed but could not be restored${failure.detail ? ` (${failure.detail})` : ''} — the failing step is in the browser console (F12).`;
  }
  return describeSaveReadFailure({ reason: failure.reason, detail: failure.detail });
}

/**
 * What a save version means, stated before the player hits a refusal. This wording is the one place it
 * lives, so the menu cannot drift from the refusal message.
 */
export function describeSaveCompatibility(): string {
  return `This build is v${GAME_VERSION}. Save format ${SAVE_FORMAT_VERSION} is supported regardless of game release; legacy saves without a format marker from ${LEGACY_SAVE_GAME_VERSIONS.map((version) => `v${version}`).join(', ')} are also supported. Keep backups of original save files when upgrading.`;
}

export function readSavePayload(slotKey: string = SAVE_KEY): SaveReadResult {
  try {
    const raw = localStorage.getItem(slotKey);
    if (!raw) return { valid: false, reason: 'empty' };
    return parseSaveJson(raw);
  } catch (e) {
    console.error('Save read failed:', e);
    return { valid: false, reason: 'unreadable', detail: e instanceof Error ? e.message : String(e) };
  }
}

/** Build the JSON object written to browser storage or a .json file. */
export function buildSaveData(world: WorldState, view: ViewState): Record<string, unknown> {
  syncGenealogyRegistry(world);
  const persistable = stripRuntimeWorldFields(world);
  return {
    ...mergeForSave(persistable, view),
    constructionSettlementPending: world.constructionSettlementPending ?? true,
    entities: persistable.entities.map(({ scheduleFatigue: _retired, ...entity }: Entity & { scheduleFatigue?: unknown }) => entity),
    // Shipped beside the world rather than inside the runtime-key allow-list: it is rebuilt into a
    // `ScentGrid` on load, so the JSON carries a plain cell array, never a live typed array.
    scentGrid: serializeScentGridForSave(world.scentGrid),
    simRng: worldSimRngSnapshot(world),
    worldMap: compactWorldMapForSave(persistable.worldMap),
    _savedAt: Date.now(),
    _version: GAME_VERSION,
    _saveFormatVersion: SAVE_FORMAT_VERSION,
    _ticksPerDay: TICKS_PER_DAY,
  };
}

/**
 * The filename a downloaded colony save carries. It takes the **stored** year and prints the one the
 * player reads, so the file agrees with the clock in the header instead of trailing it by one.
 */
export function buildSaveFilename(villageName: string, year: number, dayInYear: number): string {
  return `wilderfolk-${villageFileSlug(villageName)}-Y${displayYear(year)}-D${dayInYear}.json`;
}

/**
 * Where this colony's save has to go. A Large or Huge map, and any payload past
 * `BROWSER_SLOT_BUDGET_BYTES`, leaves the browser slot for an external file.
 */
export function decideSaveRoute(world: WorldState, json: string): SaveRoute {
  const size = world.worldMap?.size;
  if (size !== undefined && FILE_ONLY_MAP_SIZES.includes(size)) {
    return { target: 'file', reason: 'map-too-large' };
  }
  if (json.length * STORED_BYTES_PER_CODE_UNIT > BROWSER_SLOT_BUDGET_BYTES) {
    return { target: 'file', reason: 'payload-too-large' };
  }
  return { target: 'slot' };
}

/** Why the slot cannot hold this colony, in the player's words. */
function fileSaveCause(reason: FileSaveReason): string {
  return reason === 'map-too-large'
    ? 'This valley is too large for the in-game save slot'
    : 'This colony is too big for the in-game save slot';
}

/** Told after a save went to a file instead of the slot: why, and how to load it back. */
export function describeFileSaveReason(reason: FileSaveReason): string {
  return `${fileSaveCause(reason)} — saved as a file. Load it with Load from file.`;
}

/** Told when a save no user gesture asked for stands down instead of downloading. */
export function describeCadenceFileSave(reason: FileSaveReason): string {
  return `${fileSaveCause(reason)} — auto-save is off here. Save by hand with Save to file.`;
}

function downloadSaveJson(world: WorldState, json: string, writeBrowserSlot = true): SaveResult {
  try {
    const route = decideSaveRoute(world, json);
    let slotWarning: string | undefined;
    if (writeBrowserSlot && route.target === 'slot') {
      try {
        localStorage.setItem(SAVE_KEY, json);
      } catch {
        // The download still works, so this is a warning rather than a failure — but it must be
        // reported, because the caller otherwise enables Load against a slot it did not write.
        slotWarning = 'Saved to a file — the browser save slot is full, so Load will not see this.';
      }
    }
    if (typeof document !== 'undefined') {
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = buildSaveFilename(world.villageName, world.year, world.dayInYear);
      anchor.rel = 'noopener';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
    }
    if (route.target === 'file') {
      return slotWarning
        ? { success: true, fileReason: route.reason, slotWarning }
        : { success: true, fileReason: route.reason };
    }
    return slotWarning ? { success: true, slotWarning } : { success: true };
  } catch (e) {
    console.error('Save download failed:', e);
    return { success: false, error: 'Could not download save file' };
  }
}

function compactWorldMapForSave(worldMap: WorldState['worldMap']) {
  if (!worldMap) return null;
  return {
    seed: worldMap.seed,
    preset: worldMap.preset,
    size: worldMap.size,
    width: worldMap.width,
    height: worldMap.height,
    /**
     * The sparse per-tile overrides as `[key, tile]` pairs — the only record of terrain the player
     * changed, since a compact save regenerates the ground from its seed. A `Map` is not JSON.
     */
    _overrides: worldMap.overrides ? [...worldMap.overrides.entries()] : undefined,
    /** The resolved noise seed, so the valley regenerates exactly — see `terrainSeedFor`. */
    _terrainSeed: worldMap.terrainSeed,
    _generationVersion: worldMap.generationVersion ?? 1,
    _compact: true as const,
  };
}

/**
 * The largest pixel span one axis of a map the game offers has; `MAP_SIZE_DIMENSIONS` is the source of
 * truth. Each axis is separate because a max-width × max-height pair is not a preset.
 */
function maxSavedMapPixelsForAxis(axis: 'width' | 'height'): number {
  let maxPixels = 0;
  for (const dimension of Object.values(MAP_SIZE_DIMENSIONS)) {
    maxPixels = Math.max(maxPixels, dimension[axis]);
  }
  return maxPixels;
}

/**
 * The largest tile grid the shipped presets can produce. `restoreWorldMapFromSave` multiplies a save's
 * tile dimensions by `PATH_CELL`, so an unbounded pair would let a crafted file choose the allocation.
 */
function maxSavedMapTiles(): number {
  return Math.ceil(
    Math.max(maxSavedMapPixelsForAxis('width'), maxSavedMapPixelsForAxis('height')) / PATH_CELL,
  );
}

function isUsableMapTileCount(value: unknown): value is number {
  return (
    typeof value === 'number'
    && Number.isSafeInteger(value)
    && value > 0
    && value <= maxSavedMapTiles()
  );
}

/**
 * Re-apply the saved per-tile overrides onto a freshly regenerated map. Key decoding and cache
 * invalidation belong to `setTileOverride`; a raw `overrides.set` would leave the cache stale.
 */
function applySavedTerrainOverrides(
  map: WorldState['worldMap'],
  overrides: unknown,
): WorldState['worldMap'] {
  if (!map || !Array.isArray(overrides) || overrides.length === 0) return map;
  const restoredKeys = new Set<number>();
  for (const entry of overrides) {
    if (!Array.isArray(entry) || entry.length !== 2) continue;
    const [key, tile] = entry as [unknown, unknown];
    if (typeof key !== 'number' || !Number.isSafeInteger(key) || key < 0 || key >= map.width * map.height) continue;
    if (!tile || typeof tile !== 'object') continue;
    const candidate = tile as Partial<TerrainTile>;
    if (!TERRAIN_TYPE_VALUES.has(candidate.type)) continue;
    if (!isFiniteNumber(candidate.elevation)) continue;
    if (!isFiniteNumber(candidate.moisture)) continue;
    if (!isFiniteNumber(candidate.variation)) continue;
    setTileOverride(map, key % map.width, Math.floor(key / map.width), {
      type: candidate.type as TerrainTile['type'],
      elevation: candidate.elevation,
      moisture: candidate.moisture,
      variation: candidate.variation,
      // Ground Reinforcement is a terrain edit, not a Building. Its marker must survive
      // compact-save restoration for both the soil sprite and future saves.
      ...(candidate.reinforced === true ? { reinforced: true } : {}),
    });
    restoredKeys.add(key);
  }
  // The regenerated L0/L1 rasters predate these saved edits. Refresh them from the final
  // overrides so walking and construction agree with tileAt immediately after loading.
  for (const key of restoredKeys) {
    const tx = key % map.width;
    const ty = Math.floor(key / map.width);
    rebakeTerrainGrids(map, { startTx: tx, endTx: tx, startTy: ty, endTy: ty, margin: 0 });
  }
  return map;
}

function restoreWorldMapFromSave(parsed: {
  worldMap?: (WorldState['worldMap'] & { _compact?: boolean; _overrides?: unknown; _terrainSeed?: unknown; _generationVersion?: unknown }) | null;
  width?: unknown;
  height?: unknown;
  buildings?: unknown;
}): WorldState['worldMap'] {
  if (!parsed.worldMap) return null;
  // Only a compact save (`_compact: true`) is a seed/preset reference to regenerate; every other save
  // carries its own map data and is restored as written.
  if (!parsed.worldMap._compact) {
    return parsed.worldMap;
  }
  const wm = parsed.worldMap;
  const overrides = wm._overrides;
  const storedTerrainSeed = isFiniteNumber(wm._terrainSeed) ? wm._terrainSeed : undefined;
  const generationVersion: 1 | 2 | 3 | 4 = wm._generationVersion === 4 ? 4 : wm._generationVersion === 3 ? 3 : wm._generationVersion === 2 ? 2 : 1;
  /** Regenerate the valley, with the save's recorded seed when it has one. */
  const regenerateTerrain = (terrainSeed?: number): WorldState['worldMap'] => {
    if (isUsableMapTileCount(wm.width) && isUsableMapTileCount(wm.height)) {
      // Tiles are `ceil(px / PATH_CELL)`, so multiplying back is lossy — 4096 px stores as 410 tiles and
      // regenerates 4100, one path column past the original. The payload's own pixels win when present.
      const pixelWidth = isFiniteNumber(parsed.width) ? parsed.width : wm.width * PATH_CELL;
      const pixelHeight = isFiniteNumber(parsed.height) ? parsed.height : wm.height * PATH_CELL;
      return applySavedTerrainOverrides(
        generateWorldMap(
          pixelWidth,
          pixelHeight,
          wm.seed,
          wm.size ?? 'medium',
          wm.preset ?? 'continental',
          terrainSeed,
          generationVersion,
        ),
        overrides,
      );
    }
    return applySavedTerrainOverrides(
      generateWorldMap(
        MAP_SIZE_DIMENSIONS[wm.size ?? 'medium'].width,
        MAP_SIZE_DIMENSIONS[wm.size ?? 'medium'].height,
        wm.seed, wm.size ?? 'medium', wm.preset ?? 'continental', terrainSeed, generationVersion,
      ),
      overrides,
    );
  };

  const map = regenerateTerrain(storedTerrainSeed);
  // A pre-offset save carries no terrain seed, so only its own placements can tell whether the current
  // rule regenerated the valley it was played in: a completed Fishing Spot is the witness.
  if (storedTerrainSeed !== undefined || !completedFishingSpotNeedsWater(map, parsed.buildings)) {
    return map;
  }
  return regenerateTerrain(legacyTerrainSeed(wm.seed));
}

/**
 * Whether a completed Fishing Spot — whose placement rule requires water inside its footprint — stands
 * on a map with none under it, which says the regenerated valley is not the one it was built on.
 */
function completedFishingSpotNeedsWater(map: WorldState['worldMap'], savedBuildings: unknown): boolean {
  if (!map) return false;
  return completedFishingSpots(savedBuildings).some((spot) => !fishingSpotFootprintHasWater(map, spot));
}

/** The footprint geometry a water test needs, read off a raw save element. */
interface SavedFootprint {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The completed Fishing Spots of a raw save's building list, with usable geometry only. */
function completedFishingSpots(savedBuildings: unknown): SavedFootprint[] {
  if (!Array.isArray(savedBuildings)) return [];
  const spots: SavedFootprint[] = [];
  for (const element of savedBuildings) {
    if (!isSaveObject(element)) continue;
    if (element.type !== BuildingType.FishingSpot || element.completed !== true) continue;
    if (!isFiniteNumber(element.x) || !isFiniteNumber(element.y)) continue;
    spots.push({
      x: element.x,
      y: element.y,
      width: isFiniteNumber(element.width) && element.width > 0 ? element.width : PATH_CELL,
      height: isFiniteNumber(element.height) && element.height > 0 ? element.height : PATH_CELL,
    });
  }
  return spots;
}

/** Whether any water cell lies inside a footprint, sampled at half a tile and one tile wide. */
function fishingSpotFootprintHasWater(
  map: NonNullable<WorldState['worldMap']>,
  footprint: SavedFootprint,
): boolean {
  const halfW = footprint.width / 2;
  const halfH = footprint.height / 2;
  const margin = PATH_CELL;
  const step = PATH_CELL / 2;
  for (let y = footprint.y - halfH - margin; y <= footprint.y + halfH + margin; y += step) {
    for (let x = footprint.x - halfW - margin; x <= footprint.x + halfW + margin; x += step) {
      if (terrainHasWaterAt(map, x, y)) return true;
    }
  }
  return false;
}

/** Whether the regenerated ground under a world point is water; off the map counts as dry land. */
function terrainHasWaterAt(map: NonNullable<WorldState['worldMap']>, worldX: number, worldY: number): boolean {
  const tx = Math.floor(worldX / PATH_CELL);
  const ty = Math.floor(worldY / PATH_CELL);
  if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return false;
  const type = tileTypeAt(map, tx, ty);
  return type !== null && isWaterTerrainType(type);
}

/**
 * The predator-scent sidecar, as JSON. A short-lived derived field, but reloading with an empty field
 * lets prey stand beside a wolf until it is re-scented; the grid is only a few hundred cells.
 */
function serializeScentGridForSave(
  grid: WorldState['scentGrid'],
): { cols: number; rows: number; cellSize: number; values: number[] } | undefined {
  if (!isScentGridRuntime(grid)) return undefined;
  return {
    cols: grid.cols,
    rows: grid.rows,
    cellSize: grid.cellSize,
    values: Array.from(grid.values),
  };
}

/** The highest cell count a restored sidecar may allocate; a Huge map needs a few hundred. */
const MAX_SCENT_CELLS = 65_536;

/**
 * A saved sidecar is read only when it matches the map's own cell layout and carries finite values.
 * A malformed one is dropped like the other derived caches, never refused as a save.
 */
function restoreScentGridFromSave(
  saved: unknown,
  width: number,
  height: number,
): ScentGrid | undefined {
  if (!isSaveObject(saved)) return undefined;
  const { cols, rows, cellSize, values } = saved as Record<string, unknown>;
  if (!isFiniteNumber(cellSize) || cellSize <= 0 || cellSize > 512) return undefined;
  if (!isFiniteNumber(cols) || !isFiniteNumber(rows)) return undefined;
  const expectedCols = Math.max(1, Math.ceil(width / cellSize));
  const expectedRows = Math.max(1, Math.ceil(height / cellSize));
  if (cols !== expectedCols || rows !== expectedRows) return undefined;
  if (expectedCols * expectedRows > MAX_SCENT_CELLS) return undefined;
  if (!Array.isArray(values) || values.length !== expectedCols * expectedRows) return undefined;
  if (!values.every((value) => isFiniteNumber(value) && value >= 0 && value <= 255)) return undefined;
  const grid = new ScentGrid(width, height, cellSize);
  grid.values.set(values as number[]);
  return grid;
}

/** Strip per-tick runtime indexes before persistence (not in WORLD_STATE_SAVE_KEYS). */
function stripRuntimeWorldFields(world: WorldState): WorldState {
  const {
    entityByType: _entityByType,
    grassGrid: _grassGrid,
    mobileGrid: _mobileGrid,
    humanSocialGrid: _humanSocialGrid,
    treeGrid: _treeGrid,
    scentGrid: _scentGrid,
    roadAvoidance: _roadAvoidance,
    roadAvoidanceStamp: _roadAvoidanceStamp,
    adjacency: _adjacency,
    entityById: _entityById,
    beautyGrid: _beautyGrid,
    ...serializable
  } = world;
  return serializable;
}

/** Scale absolute tick values when day length changed between save and load. */
function scaleTickValue(value: unknown, scale: number): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  return Math.round(value * scale);
}

/** Split the old shared Guard job using the worker's authoritative workplace. */
export function migrateLegacySecurityRoles(world: WorldState): void {
  const buildingsById = new Map((world.buildings ?? []).map((building) => [building.id, building]));
  for (const entity of world.entities ?? []) {
    if (entity.type !== EntityType.Human || entity.job !== JobType.Guard) continue;
    const workplace = entity.workerBuildingId == null ? undefined : buildingsById.get(entity.workerBuildingId);
    if (workplace?.type === BuildingType.Barracks) {
      entity.job = JobType.Soldier;
      continue;
    }
    if (workplace?.type === BuildingType.Prison) {
      entity.job = JobType.PrisonGuard;
    }
  }
}

/**
 * Scale absolute and elapsed tick values when the save's day length differs from `TICKS_PER_DAY`
 * (legacy 24- and 72-tick days); current-resolution saves need no scaling.
 */
const WORLD_TICK_FIELDS = [
  'townHallFestivalCooldownUntilTick',
  'renffrChatterUntilTick',
  'lastMoonHowlerExorcismTick',
  'moonHowlerPriestsFleeUntil',
] as const satisfies readonly (keyof WorldState)[];

const ENTITY_TICK_FIELDS = [
  'prisonerUntilTick',
  'scandalCooldownUntilTick',
  'griefUntilTick',
  'hotelStayUntilTick',
  'reproductionCooldown',
  'pregnancyProgress',
  'pregnancyDueProgress',
  'lastAutoJobTransferTick',
  'chatTicks',
  'combatTicks',
  // Today's accumulators are tick counts too, and every reader converts them at TICKS_PER_HOUR.
  'schoolTicksToday',
  'schoolSpecialistTicksToday',
  'scheduleWorkedTicksToday',
  'schedulePresentTicksToday',
] as const satisfies readonly (keyof Entity)[];

const NEEDS_TICK_FIELDS = [
  'lastMealTick',
  'lastAdvancedTick',
  'sleepRecoveryUntilTick',
  'severeHungerTicks',
] as const satisfies readonly (keyof NonNullable<Entity['needs']>)[];

const MOON_HOWLER_TICK_FIELDS = [
  'pregnancyProgress',
  'pregnancyDueProgress',
  'lastAutoJobTransferTick',
  'prisonerUntilTick',
  'combatTicks',
] as const satisfies readonly (keyof NonNullable<Entity['moonHowlerSaved']>)[];

const BUILDING_TICK_FIELDS = [
  'huntingSpotInReachTick',
] as const satisfies readonly (keyof Building)[];

const SPOTLIGHT_TICK_FIELDS = [
  'startedAtTick',
  'readyAtTick',
] as const satisfies readonly (keyof NonNullable<WorldState['spotlightLore']>)[];

/** Scale one typed numeric field in place; non-finite or absent values are left untouched. */
function scaleTickField<T extends object, K extends keyof T>(obj: T, key: K, scale: number): void {
  const next = scaleTickValue(obj[key], scale);
  if (next !== undefined) obj[key] = next as T[K];
}

/** Scale every value of a tick-keyed map (partner ids, line hashes, award keys). */
function scaleTickRecord(record: Record<string | number, number> | undefined, scale: number): void {
  if (!record) return;
  for (const key of Object.keys(record)) {
    const next = scaleTickValue(record[key], scale);
    if (next !== undefined) record[key] = next;
  }
}

/**
 * Scale absolute and elapsed tick values when the save's day length differs from `TICKS_PER_DAY`
 * (legacy 24- and 72-tick days); current-resolution saves need no scaling.
 */
function migrateTickTimeline(
  world: WorldState,
  savedTicksPerDay: number,
): void {
  if (!Number.isFinite(savedTicksPerDay) || savedTicksPerDay <= 0) return;
  if (savedTicksPerDay === TICKS_PER_DAY) return;
  const scale = TICKS_PER_DAY / savedTicksPerDay;

  world.tick = Math.round((world.tick ?? 0) * scale);

  for (const key of WORLD_TICK_FIELDS) scaleTickField(world, key, scale);

  for (const entity of world.entities ?? []) {
    for (const key of ENTITY_TICK_FIELDS) scaleTickField(entity, key, scale);
    if (entity.factionWander) {
      const wander = entity.factionWander;
      entity.factionWander = { ...wander, idleUntilTick: Math.round(wander.idleUntilTick * scale) };
    }
    if (entity.needs) {
      for (const key of NEEDS_TICK_FIELDS) scaleTickField(entity.needs, key, scale);
    }
    scaleTickRecord(entity.battleLeadershipAwards, scale);
    scaleTickRecord(entity.pastPartnerTicks, scale);
    scaleTickRecord(entity.dialogueRecentLines, scale);
    if (entity.dialogueRecentScenes) {
      for (const scene of Object.values(entity.dialogueRecentScenes)) scaleTickField(scene, 'tick', scale);
    }
    if (entity.moonHowlerSaved) {
      for (const key of MOON_HOWLER_TICK_FIELDS) scaleTickField(entity.moonHowlerSaved, key, scale);
      if (entity.moonHowlerSaved.needs) {
        for (const key of NEEDS_TICK_FIELDS) scaleTickField(entity.moonHowlerSaved.needs, key, scale);
      }
    }
  }

  for (const route of world.tradeRoutes ?? []) {
    scaleTickField(route, 'nextDepartureTick', scale);
    scaleTickField(route, 'caravanWaitTicks', scale);
  }

  for (const building of world.buildings ?? []) {
    for (const key of BUILDING_TICK_FIELDS) scaleTickField(building, key, scale);
  }

  if (world.electionCeremony) {
    scaleTickField(world.electionCeremony, 'phaseTicksLeft', scale);
  }

  for (const evt of world.pendingRaidEvents ?? []) {
    scaleTickField(evt, 'createdAtTick', scale);
    scaleTickField(evt, 'expiresAtTick', scale);
    scaleTickField(evt, 'battleStartedAtTick', scale);
  }
  for (const evt of world.pendingOutgoingRaidEvents ?? []) {
    scaleTickField(evt, 'createdAtTick', scale);
    scaleTickField(evt, 'expiresAtTick', scale);
    scaleTickField(evt, 'battleStartedAtTick', scale);
    scaleTickField(evt, 'launchedAtTick', scale);
    scaleTickField(evt, 'arrivalAtTick', scale);
    scaleTickField(evt, 'returnAtTick', scale);
    scaleTickField(evt, 'returnStartedAtTick', scale);
  }
  if (world.raidRecovery) {
    scaleTickField(world.raidRecovery, 'startedAtTick', scale);
    scaleTickField(world.raidRecovery, 'protectedUntilTick', scale);
  }
  for (const report of world.raidBattleReports ?? []) scaleTickField(report, 'resolvedAtTick', scale);
  for (const rival of world.rivalSettlements ?? []) scaleTickField(rival, 'lastDispositionRewardTick', scale);
  for (const evt of world.pendingDiplomacyEvents ?? []) {
    scaleTickField(evt, 'createdAtTick', scale);
    scaleTickField(evt, 'expiresAtTick', scale);
  }
  for (const evt of world.pendingStoryEvents ?? []) {
    scaleTickField(evt, 'createdAtTick', scale);
    scaleTickField(evt, 'expiresAtTick', scale);
  }
  if (world.spotlightLore) {
    for (const key of SPOTLIGHT_TICK_FIELDS) scaleTickField(world.spotlightLore, key, scale);
  }
  for (const grave of world.graveRecords ?? []) scaleTickField(grave, 'tick', scale);
  for (const evt of world.eventLog ?? []) scaleTickField(evt, 'tick', scale);
}

/**
 * A manual save always exports a JSON file. The browser slot is written too when the payload fits it,
 * so Load stays in step. Crash recovery sets writeBrowserSlot=false and never touches the slot.
 */
export function saveGame(world: WorldState, view: ViewState, writeBrowserSlot = true): SaveResult {
  let json: string;
  try {
    json = JSON.stringify(buildSaveData(world, view));
  } catch (e) {
    console.error('Save build failed:', e);
    return { success: false, error: 'Save failed — check browser storage permissions' };
  }
  return downloadSaveJson(world, json, writeBrowserSlot);
}

/** Save to the browser slot only — the path a save with no user gesture may take. */
export function saveGameToSlot(world: WorldState, view: ViewState): SaveResult {
  if (world.worldMap && FILE_ONLY_MAP_SIZES.includes(world.worldMap.size)) {
    return { success: false, fileReason: 'map-too-large', error: describeCadenceFileSave('map-too-large') };
  }
  let json: string;
  try {
    json = JSON.stringify(buildSaveData(world, view));
  } catch (e) {
    console.error('Save build failed:', e);
    return { success: false, error: 'Save failed — check browser storage permissions' };
  }
  const route = decideSaveRoute(world, json);
  if (route.target === 'file') {
    return { success: false, error: describeCadenceFileSave(route.reason), fileReason: route.reason };
  }
  return writeSaveSlot(json);
}

/**
 * One synchronous player-confirmation boundary shared by quick-save, imported-slot and file loads.
 * Acquiring the guard before the confirmation also rejects a re-entrant click/loader call.
 * No WorldState is mutated when the player cancels.
 */
export function executeConfirmedColonyLoad(
  replacingActiveColony: boolean,
  inFlight: { current: boolean },
  confirmReplace: () => boolean,
  load: () => void,
): boolean {
  if (inFlight.current) return false;
  inFlight.current = true;
  try {
    if (replacingActiveColony && !confirmReplace()) return false;
    load();
    return true;
  } finally {
    inFlight.current = false;
  }
}

/** Keep the original, validated JSON in a separate slot, never touching the existing quick-save. */
export function saveImportedFileToSlot(json: string, world: WorldState): SaveResult {
  const route = decideSaveRoute(world, json);
  if (route.target === 'file') {
    return { success: false, error: describeCadenceFileSave(route.reason), fileReason: route.reason };
  }
  return writeSaveSlot(json, IMPORTED_SAVE_KEY);
}

function writeSaveSlot(json: string, slotKey: string = SAVE_KEY): SaveResult {
  try {
    localStorage.setItem(slotKey, json);
    return { success: true };
  } catch (e) {
    const error =
      e instanceof DOMException && e.name === 'QuotaExceededError'
        ? 'Storage full — use Save to file, or clear browser data'
        : 'Save failed — check browser storage permissions';
    return { success: false, error };
  }
}

/** Every resource key the economy reads, so a save can be checked for a complete purse. */
const RESOURCE_KEYS = ['wood', 'stone', 'food', 'gold', 'iron'] as const;

/**
 * A year scalar that is legitimately `null` (no pending election). It must still reject `Infinity`, or
 * "election in Infinity years" means no election can ever run again.
 */
function isFiniteNumberOrNull(value: unknown): boolean {
  return value === null || isFiniteNumber(value);
}

/**
 * A payload's `resources`/`storageMax` must carry every key as a finite number. Absence is a failure,
 * not a default: a comparison against `undefined` is permanently false, so the colony can never build.
 */
function hasCompleteResourceShape(value: unknown): boolean {
  if (!isSaveObject(value)) return false;
  return RESOURCE_KEYS.every((key) => isFiniteNumber((value as Record<string, unknown>)[key]));
}

/**
 * Fields the restore dereferences with no default, so omitting or mistyping one throws a `TypeError`
 * inside it. Shape is checked first so the player gets a named cause. Returns the first failing field.
 */
function findUnrestorableField(parsed: Record<string, unknown>): string | null {
  if (!hasCompleteResourceShape(parsed.resources)) return 'resources';
  if (parsed.storageMax !== undefined && !hasCompleteResourceShape(parsed.storageMax)) {
    return 'storageMax';
  }
  if (parsed.lifetimeStats !== undefined && !isSaveObject(parsed.lifetimeStats)) {
    return 'lifetimeStats';
  }
  // Present values must satisfy their own rule; absent ones are defaulted by the load path.
  for (const { field, isValid } of worldScalarRules()) {
    if (parsed[field] !== undefined && !isValid(parsed[field])) return field;
  }
  // A compact map falls back to its preset when its tile dimensions are unusable; a non-compact map is
  // restored as written, so those dimensions become the pathfinding allocation and need the same bound.
  const savedMap = parsed.worldMap;
  if (savedMap !== undefined && savedMap !== null) {
    if (!isSaveObject(savedMap)) return 'worldMap';
    if (savedMap._compact !== true) {
      if (!isUsableMapTileCount(savedMap.width)) return 'worldMap.width';
      if (!isUsableMapTileCount(savedMap.height)) return 'worldMap.height';
    }
  }
  return findUnrestorableEntityField(parsed) ?? findUnrestorableContainerField(parsed);
}

/** One `(field, rule)` pair — the shape every entity and building element is checked against. */
interface ElementFieldRule {
  field: string;
  isValid: (value: unknown) => boolean;
}

const ENTITY_TYPE_VALUES: ReadonlySet<unknown> = new Set(Object.values(EntityType));
const BUILDING_TYPE_VALUES: ReadonlySet<unknown> = new Set(Object.values(BuildingType));
const TERRAIN_TYPE_VALUES: ReadonlySet<unknown> = new Set(Object.values(TerrainType));
const WEATHER_TYPE_VALUES: ReadonlySet<unknown> = new Set(Object.values(WeatherType));

/** Membership in one of the `as const` enums this file already imports for the restore path. */
function isMemberOf(values: ReadonlySet<unknown>): (value: unknown) => boolean {
  return (value) => values.has(value);
}

/** A finite number inside `[0, limit]` — the bound `assertSimInvariants` reports on a position. */
function isFiniteWithin(limit: number): (value: unknown) => boolean {
  return (value) => isFiniteNumber(value) && value >= 0 && value <= limit;
}

/** The highest id an allocator can advance past: one at `Number.MAX_SAFE_INTEGER` leaves no successor. */
const MAX_USABLE_ID = Number.MAX_SAFE_INTEGER - 1;

/**
 * An id the rest of the engine can key on, and one a later spawn can be numbered past: an integer in
 * range, so a fractional or negative payload id cannot restore an entity no lookup finds.
 */
function isUsableId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= MAX_USABLE_ID;
}

/** The highest id an allocator may hand out: the value it leaves behind (`id + 1`) stays usable. */
const MAX_EMITTED_ID = MAX_USABLE_ID - 2;

/** The highest allocator value: the id it hands out stays usable in the range, and so does the value it becomes. */
const MAX_ALLOCATOR_ID = MAX_EMITTED_ID;

/** The highest id a save may carry: the allocator floored from it (`id + 1`) stays within the allocator ceiling. */
const MAX_SAVED_ID = MAX_ALLOCATOR_ID - 1;

/** An id a payload may carry — above it, the allocator floored from the id would pass the allocator ceiling. */
const isPersistedId = (value: unknown): value is number => isUsableId(value) && value <= MAX_SAVED_ID;

/** An array of anything — every container list must be one, and the element rules judge the rest. */
function isAnyArray(value: unknown): value is unknown[] {
  return Array.isArray(value);
}

/** An array of ids, for the nested lists an entity or building carries. */
function isIdArray(value: unknown): value is number[] {
  return Array.isArray(value) && value.every((id: unknown) => isPersistedId(id));
}

/** One nested id array on an entity or building, checked only when the payload carries it. */
interface ElementIdRule {
  field: string;
  isValid: (value: unknown) => boolean;
}

/** Any id an element carries: numeric for entities and buildings, string for camps and events. */
function isEntityOrBuildingId(value: unknown): boolean {
  return isPersistedId(value) || isNonEmptyString(value);
}

/** The nested id arrays an element carries, checked on a present value only. */
function elementIdRules(): readonly ElementIdRule[] {
  return [
    { field: 'occupants', isValid: isIdArray },
    { field: 'childrenIds', isValid: isIdArray },
  ];
}

/** The element contract for the world's object arrays — each is keyed by its own id. */
const WORLD_ELEMENT_RULES: readonly ElementFieldRule[] = [
  { field: 'id', isValid: isEntityOrBuildingId },
];

/**
 * The container arrays a load must be able to walk, and what one element of each must be: a
 * present-but-not-an-array value never reaches the restore's own `?? []` and threw a `TypeError`.
 */
type WorldArrayKeys = {
  [K in keyof WorldState]-?: Extract<WorldState[K], readonly unknown[] | null | undefined> extends never
    ? never
    : K;
}[keyof WorldState];

interface ContainerArrayRule {
  isValid: (value: unknown) => boolean;
  /** `null` for the world's string and number lists; `[]` for object lists no id keys on. */
  elementRules: readonly ElementFieldRule[] | null;
}

function containerArrayRule(
  isValid: (value: unknown) => boolean,
  elementRules: readonly ElementFieldRule[] | null,
): ContainerArrayRule {
  return { isValid, elementRules };
}

/** A Big News card carries a string id — `highestBigNewsSeq` parses its sequence out of it. */
const BIG_NEWS_ELEMENT_RULES: readonly ElementFieldRule[] = [{ field: 'id', isValid: isNonEmptyString }];

/** The dashboard and the council read both maps of a food-day sample, so one missing them throws. */
const FOOD_HISTORY_ELEMENT_RULES: readonly ElementFieldRule[] = [
  { field: 'produced', isValid: isSaveObject },
  { field: 'consumed', isValid: isSaveObject },
];

/**
 * A chronicle entry's id is **numeric**, unlike the string ids the other containers carry: the
 * allocator is `Math.max(…ids) + 1`, so one non-numeric string makes every later id `NaN`.
 */
const EVENT_LOG_ELEMENT_RULES: readonly ElementFieldRule[] = [{ field: 'id', isValid: isPersistedId }];

/** An incoming raid's own fields: a missing strength makes `Math.max(undefined, 1)` `NaN`, so every
 *  Defend/Barricade resolves as `'defeat'`. `expiresAtTick` is not here — it has a legacy fallback. */
const PENDING_RAID_ELEMENT_RULES: readonly ElementFieldRule[] = [
  { field: 'id', isValid: isNonEmptyString },
  { field: 'attackerStrength', isValid: isFiniteNumber },
  { field: 'marchDistanceTiles', isValid: isFiniteNumber },
];

const ARRAY_CONTAINER_RULES: Partial<Record<WorldArrayKeys, ContainerArrayRule>> = {
  // Metric and aggregate samples: plain objects, and nothing keys on an element of either list.
  populationHistory: containerArrayRule(isAnyArray, []),
  yearlyStats: containerArrayRule(isAnyArray, []),
  foodHistory: containerArrayRule(isAnyArray, FOOD_HISTORY_ELEMENT_RULES),
  challenges: containerArrayRule(isAnyArray, WORLD_ELEMENT_RULES),
  researchNodes: containerArrayRule(isAnyArray, WORLD_ELEMENT_RULES),
  unlockedTechs: containerArrayRule(isAnyArray, null),
  tradeRoutes: containerArrayRule(isAnyArray, WORLD_ELEMENT_RULES),
  eventLog: containerArrayRule(isAnyArray, EVENT_LOG_ELEMENT_RULES),
  chronicleChapters: containerArrayRule(isAnyArray, null),
  rivalSettlements: containerArrayRule(isAnyArray, WORLD_ELEMENT_RULES),
  pendingDiplomacyEvents: containerArrayRule(isAnyArray, WORLD_ELEMENT_RULES),
  pendingRaidEvents: containerArrayRule(isAnyArray, PENDING_RAID_ELEMENT_RULES),
  pendingStoryEvents: containerArrayRule(isAnyArray, WORLD_ELEMENT_RULES),
  pendingOutgoingRaidEvents: containerArrayRule(isAnyArray, WORLD_ELEMENT_RULES),
  pendingRaidVictories: containerArrayRule(isAnyArray, [
    { field: 'raidId', isValid: isNonEmptyString }, { field: 'rivalId', isValid: isNonEmptyString },
    { field: 'playerCasualties', isValid: isAnyArray }, { field: 'enemyCasualties', isValid: isAnyArray },
  ]),
  raidBattleReports: containerArrayRule(isAnyArray, [
    { field: 'raidId', isValid: isNonEmptyString }, { field: 'playerFallen', isValid: isAnyArray },
    { field: 'enemyFallen', isValid: isAnyArray },
  ]),
  graveRecords: containerArrayRule(isAnyArray, [{ field: 'name', isValid: isNonEmptyString }]),
  scoredRaidIds: containerArrayRule(isAnyArray, null),
  tutorialSeen: containerArrayRule(isAnyArray, null),
  eventsThisYear: containerArrayRule(isAnyArray, null),
  appliedSaveMigrations: containerArrayRule(isAnyArray, null),
  bigNews: containerArrayRule(isAnyArray, BIG_NEWS_ELEMENT_RULES),
  dismissedBigNewsIds: containerArrayRule(isAnyArray, null),
  dismissedActiveEventIds: containerArrayRule(isAnyArray, null),
  dismissedNotificationIds: containerArrayRule(isAnyArray, null),
};

/** A loaded Big News card, with the fields its readers dereference made safe. */
function normalizeBigNewsItem(item: WorldState['bigNews'][number]): WorldState['bigNews'][number] {
  const fields = item as Partial<WorldState['bigNews'][number]>;
  return {
    id: item.id,
    title: typeof fields.title === 'string' ? fields.title : '',
    message: typeof fields.message === 'string' ? fields.message : '',
    type: fields.type === 'positive' || fields.type === 'negative' ? fields.type : 'neutral',
    createdAt: isFiniteNumber(fields.createdAt) ? fields.createdAt : 0,
    dismissed: fields.dismissed === true,
  };
}

/** New optional warfare records are validated without requiring them in legacy saves. */
function findInvalidWarfareState(parsed: Record<string, unknown>): string | null {
  const recovery = parsed.raidRecovery;
  if (recovery !== undefined) {
    if (!isSaveObject(recovery) || !['recovering', 'destroyed'].includes(String(recovery.status))
      || !isNonEmptyString(recovery.raidId) || !isNonEmptyString(recovery.rivalName)
      || !isFiniteNumber(recovery.startedAtTick) || !isFiniteNumber(recovery.protectedUntilTick)
      || typeof recovery.reason !== 'string' || !isFiniteNumber(recovery.foodTarget)
      || !Array.isArray(recovery.repairs) || !recovery.repairs.every((item) => isSaveObject(item)
        && isPersistedId(item.buildingId) && isFiniteNumber(item.health))) return 'raidRecovery';
  }
  if (parsed.scoredRaidIds !== undefined && (!Array.isArray(parsed.scoredRaidIds)
    || !parsed.scoredRaidIds.every(isNonEmptyString))) return 'scoredRaidIds';
  return null;
}

/**
 * The first unusable container array, named as `tradeRoutes` or `rivalSettlements[2]`.
 *
 * Only a field the payload actually holds is judged: an absent one is the restore's own `?? []`.
 */
function findUnrestorableContainerField(parsed: Record<string, unknown>): string | null {
  const warfareError = findInvalidWarfareState(parsed);
  if (warfareError) return warfareError;
  for (const [key, rule] of Object.entries(ARRAY_CONTAINER_RULES)) {
    if (!(key in parsed) || parsed[key] === undefined) continue;
    const list: unknown = parsed[key];
    if (!rule.isValid(list)) return key;
    if (!rule.elementRules) continue;
    const elements = list as unknown[];
    for (let i = 0; i < elements.length; i++) {
      const element: unknown = elements[i];
      if (!isSaveObject(element)) return `${key}[${i}]`;
      const record = element as Record<string, unknown>;
      for (const { field, isValid } of rule.elementRules) {
        if (!isValid(record[field])) return `${key}[${i}].${field}`;
      }
    }
  }
  return null;
}

/**
 * The last tick whose day boundary stays exact: the calendar helpers add up to one `TICKS_PER_DAY`
 * to a live tick, so beyond `MAX_SAFE_INTEGER - TICKS_PER_DAY` that addition stops being exact.
 */
const MAX_USABLE_TICK = Number.MAX_SAFE_INTEGER - TICKS_PER_DAY;

/** The last day index `getAbsoluteCalendarDay` can name, so the daily gate stays satisfiable. */
const MAX_USABLE_CALENDAR_DAY = Math.floor(MAX_USABLE_TICK / TICKS_PER_DAY);

/** A non-negative safe integer within `limit` — the whole-number form of `isFiniteWithin`. */
function isSafeIntegerWithin(limit: number): (value: unknown) => boolean {
  return (value) => isUsableId(value) && value <= limit;
}

/**
 * The per-element keys a malformed payload mistypes, and what "usable" means for each. `x`/`y` are
 * bounded to the map because an entity outside it is an invariant violation nothing else refuses.
 */
function entityFieldRules(width: number, height: number): readonly ElementFieldRule[] {
  return [
    { field: 'id', isValid: isPersistedId },
    { field: 'type', isValid: isMemberOf(ENTITY_TYPE_VALUES) },
    { field: 'x', isValid: isFiniteWithin(width) },
    { field: 'y', isValid: isFiniteWithin(height) },
    { field: 'age', isValid: isFiniteNumber },
    { field: 'job', isValid: value => value === 'settler' || value === 'unemployed' || isJobType(value) },
    // Absent in legacy saves; a present one must survive the metabolism that reads it — a JSON
    // round-trip turns the `NaN` that silently killed an animal into `null`.
    { field: 'energy', isValid: isFiniteNumber },
    { field: 'maxEnergy', isValid: isFiniteNumber },
    ...elementIdRules(),
  ];
}

function buildingFieldRules(width: number, height: number): readonly ElementFieldRule[] {
  return [
    { field: 'id', isValid: isPersistedId },
    { field: 'type', isValid: isMemberOf(BUILDING_TYPE_VALUES) },
    { field: 'x', isValid: isFiniteWithin(width) },
    { field: 'y', isValid: isFiniteWithin(height) },
    // A footprint is sampled (Fishing Spot water check) and stamped into the path grid by its own
    // dimensions; a save may not choose a size no map can hold. Zero falls back in the sampler.
    { field: 'width', isValid: isFiniteWithin(width) },
    { field: 'height', isValid: isFiniteWithin(height) },
    ...elementIdRules(),
  ];
}

/**
 * The speed ladder the loop is driven at. `App.SPEED_OPTIONS` renders these values; anything else —
 * `0`, a negative or `NaN` — pins `1000 / speed` so the colony never ticks again.
 */
const PLAYABLE_SPEED_VALUES: ReadonlySet<unknown> = new Set(PLAYABLE_SPEEDS);

/**
 * The world's top-level scalars, each with the rule a present value must satisfy. `tick` and
 * `lastProcessedCalendarDay` are both clocks: a `NaN` there starves the colony of days.
 */
function worldScalarRules(): readonly ElementFieldRule[] {
  return [
    { field: 'tick', isValid: isSafeIntegerWithin(MAX_USABLE_TICK) },
    // Absence keeps `initGame`'s 1× default; a present speed must be one the loop can run.
    { field: 'speed', isValid: isMemberOf(PLAYABLE_SPEED_VALUES) },
    { field: 'lastProcessedCalendarDay', isValid: isSafeIntegerWithin(MAX_USABLE_CALENDAR_DAY) },
    // The two axes are bounded separately, from the largest map the game offers: a pair where one axis
    // exceeds its own maximum is refused by name instead of allocating a surface no map has.
    { field: 'width', isValid: isFiniteWithin(maxSavedMapPixelsForAxis('width')) },
    { field: 'height', isValid: isFiniteWithin(maxSavedMapPixelsForAxis('height')) },
    { field: 'nextEntityId', isValid: isSafeIntegerWithin(MAX_ALLOCATOR_ID) },
    { field: 'nextBuildingId', isValid: isSafeIntegerWithin(MAX_ALLOCATOR_ID) },
    // The persisted leadership years. `1e999` parses to `Infinity`, and an infinite election date is
    // never reached — so a corrupt slot would leave the colony permanently headless.
    { field: 'leaderSinceYear', isValid: isFiniteNumber },
    { field: 'lastElectionYear', isValid: isFiniteNumber },
    { field: 'pendingElectionYear', isValid: isFiniteNumberOrNull },
    // The same `null` is "nothing to notify", and an infinite one raises the notice every year.
    { field: 'electionBuildupNotifiedYear', isValid: isFiniteNumberOrNull },
    // Weather reaches the renderer; the legacy counter remains validated for save compatibility.
    { field: 'weather', isValid: isMemberOf(WEATHER_TYPE_VALUES) },
    { field: 'weatherTimer', isValid: isFiniteNumber },
  ];
}

/**
 * The first malformed element of `entities` or `buildings`, named as `entities[3].x`. Nothing
 * downstream refuses one, so this scan is the one owner; every rule tolerates absence except `type`.
 */
function findUnrestorableEntityField(parsed: Record<string, unknown>): string | null {
  const width = isFiniteNumber(parsed.width) ? parsed.width : 0;
  const height = isFiniteNumber(parsed.height) ? parsed.height : 0;

  const scans: ReadonlyArray<{
    key: 'entities' | 'buildings';
    rules: readonly ElementFieldRule[];
  }> = [
    { key: 'entities', rules: entityFieldRules(width, height) },
    { key: 'buildings', rules: buildingFieldRules(width, height) },
  ];

  for (const { key, rules } of scans) {
    // An absent list is the restore's own `?? []`; a mistyped one is refused by name.
    if (!(key in parsed)) continue;
    const list = parsed[key];
    if (!isAnyArray(list)) return key;
    /** Ids already used in this list. A duplicate makes `entityById` silently drop one entity, which
     *  can then never be selected, inspected or targeted. */
    const seenIds = new Set<number>();
    for (let i = 0; i < list.length; i++) {
      const element: unknown = list[i];
      if (!isSaveObject(element)) return `${key}[${i}]`;
      const record = element as Record<string, unknown>;
      for (const { field, isValid } of rules) {
        const value = record[field];
        // Absent optional keys are the owner's defaults; `type` is mandatory (see above).
        if (value === undefined && field !== 'type') continue;
        if (!isValid(value)) return `${key}[${i}].${field}`;
      }
      const id = record.id;
      if (typeof id === 'number') {
        if (seenIds.has(id)) return `${key}[${i}].id (duplicate of an earlier entry)`;
        seenIds.add(id);
      }
    }
  }
  return null;
}

/**
 * Clear every reference a loaded colony cannot resolve. A dangling `partnerId` is worse than a crash:
 * a "married" settler who never widows or divorces is excluded from courtship by it, permanently.
 */
function reconcileDanglingReferencesOnLoad(world: WorldState): void {
  const livingIds = new Set<number>();
  for (const entity of world.entities ?? []) {
    if (entity.alive) livingIds.add(entity.id);
  }
  const buildingIds = new Set<number>();
  for (const building of world.buildings ?? []) buildingIds.add(building.id);

  const aliveEntities = (world.entities ?? []).filter((entity) => entity.alive);
  const referencedIds = new Set<number>();
  for (const entity of aliveEntities) {
    for (const id of [
      entity.partnerId,
      entity.courtshipPartnerId,
      entity.youthLovePartnerId,
      entity.affairPartnerId,
      entity.tamedBy,
    ]) {
      if (typeof id === 'number' && !livingIds.has(id)) referencedIds.add(id);
    }
  }
  if (referencedIds.size > 0) {
    const byId = new Map(aliveEntities.map((entity) => [entity.id, entity]));
    for (const missingId of referencedIds) {
      reconcileFamilyReferencesAfterRemoval(missingId, byId);
    }
  }

  for (const entity of world.entities ?? []) {
    if (entity.workerBuildingId != null && !buildingIds.has(entity.workerBuildingId)) {
      entity.workerBuildingId = undefined;
    }
    if (entity.residenceBuildingId != null && !buildingIds.has(entity.residenceBuildingId)) {
      moveResident(entity, undefined, 'load', { buildings: world.buildings });
    }
    if (entity.prisonBuildingId != null && !buildingIds.has(entity.prisonBuildingId)) {
      entity.prisonBuildingId = undefined;
      restoreWorkerRosterAfterCustody(entity, world.buildings);
    }
  }
  for (const building of world.buildings ?? []) {
    if (building.occupants.length > 0) {
      building.occupants = building.occupants.filter((id) => livingIds.has(id));
    }
  }
}

/**
 * Make every id allocator safe to consume: at least one past the highest id the restored world holds.
 * A payload can carry none (`NaN` spawns) or a rewound one (id collisions), both silently.
 */
function floorIdAllocators(world: WorldState): void {
  const floorFor = (current: unknown, highest: number): number => {
    const safe = typeof current === 'number' && Number.isSafeInteger(current) && current > 0 ? current : 0;
    return Math.max(safe, highest + 1);
  };
  let highestEntity = 0;
  for (const entity of world.entities ?? []) {
    if (isPersistedId(entity.id) && entity.id > highestEntity) highestEntity = entity.id;
    for (const fatherId of [entity.pregnantById, entity.moonHowlerSaved?.pregnantById]) {
      if (isPersistedId(fatherId) && fatherId > highestEntity) highestEntity = fatherId;
    }
  }
  // The genealogy registry keeps a settler after they leave `entities`, so their id retires with them.
  for (const person of Object.values(world.genealogyRegistry?.people ?? {})) {
    if (isPersistedId(person.id) && person.id > highestEntity) highestEntity = person.id;
  }
  let highestBuilding = 0;
  for (const building of world.buildings ?? []) {
    if (isPersistedId(building.id) && building.id > highestBuilding) highestBuilding = building.id;
  }
  world.nextEntityId = floorFor(world.nextEntityId, highestEntity);
  if (world.nextBuildingId !== 0 || world.buildings.length > 0) {
    world.nextBuildingId = floorFor(world.nextBuildingId, highestBuilding);
  }
  world.nextFloatingTextId = floorFor(world.nextFloatingTextId, 0);
}

/**
 * Hydrate a world+view from an already-parsed save object, reporting why a payload that parsed could
 * not be restored. The cause is kept so `describeSaveLoadOutcome` can name the field.
 */
export function loadGameFromParsedOutcome(parsed: Record<string, unknown>): SaveLoadOutcome {
  const unrestorableField = findUnrestorableField(parsed);
  if (unrestorableField) {
    // One wording for two kinds of refusal: a container that is missing or not an object, and an
    // element field that is present but unusable. The player gets the same actionable message.
    const detail = `${unrestorableField} is missing or unusable`;
    console.error('Save load refused:', detail);
    return { ok: false, reason: 'unrestorable', detail };
  }
  // Absent identity counters are refused rather than inferred: no surviving id says which retired
  // ones the allocator must still avoid.
  for (const field of ['nextEntityId', 'nextBuildingId']) {
    if (parsed[field] === undefined) {
      return { ok: false, reason: 'unrestorable',
        detail: `${field} is missing: retired building identities or citizen identities cannot be recovered safely. Use an intact save with its original identity counters.` };
    }
  }
  // Work on a copy, so this reads as the pure function its signature promises: `pickWorldStateFromSave`
  // copies top-level keys by reference and `migrateTickTimeline` scales tick fields in place.
  let source: Record<string, unknown>;
  /**
   * The live session's RNG snapshot, captured before anything can replace it: `adoptSimSeedFromWorld`
   * clears the stream registry part-way through, so a refused load must put the running streams back.
   */
  const rngBeforeLoad = snapshotSimRng();
  try {
    source = structuredClone(parsed);
  } catch (err) {
    const detail = `payload could not be copied: ${err instanceof Error ? err.message : String(err)}`;
    console.error('Save load refused:', detail);
    return { ok: false, reason: 'unrestorable', detail };
  }
  try {
    const worldData = pickWorldStateFromSave(source);

    let loadedTick = (worldData.tick ?? (source.tick as number | undefined) ?? 0) as number;
    /**
     * Only the legacy 24- and 72-tick days are scaled to the current resolution; any other
     * `_ticksPerDay` value is read as current and left unscaled.
     */
    const savedTicksPerDay = source._ticksPerDay === LEGACY_TICKS_PER_DAY
      || source._ticksPerDay === 72
      ? source._ticksPerDay
      : TICKS_PER_DAY;
    const savedSettlementDay = worldData.lastWorkdaySettlementDay;
    const savedEntities = worldData.entities ?? [];
    const modernWorkday = Object.hasOwn(worldData, 'constructionSettlementPending')
      || Object.hasOwn(worldData, 'lastWorkdaySettlementDay')
      || savedEntities.some(entity => entity && Object.hasOwn(entity, 'scheduleWorkSegmentsToday'));
    const legacyAttendance = !modernWorkday && (source._saveFormatVersion === SAVE_FORMAT_VERSION
      || (typeof source._version === 'string' && LEGACY_SAVE_GAME_VERSION_SET.has(source._version)))
      && savedEntities.some(entity => entity
        && (Object.hasOwn(entity, 'scheduleWorkedTicksToday') || Object.hasOwn(entity, 'schedulePresentTicksToday')));
    const savedProductionPending = typeof worldData.productionDeferred === 'boolean' ? worldData.productionDeferred : undefined;
    const savedConstructionPending = typeof worldData.constructionSettlementPending === 'boolean'
      ? worldData.constructionSettlementPending : undefined;
    const savedEcologyPending = typeof worldData.ecologySettlementPending === 'boolean'
      ? worldData.ecologySettlementPending : undefined;
    const autoSave = typeof worldData.autoSave === 'boolean'
      ? worldData.autoSave
      : loadAutoSavePreference();
    // The payload's value is adopted onto the world; the browser preference stays the player's.
    // The dismissal ledger is authoritative: never re-show a card the player already closed.
    const normalizedBigNews = (worldData.bigNews ?? []).map(normalizeBigNewsItem);
    const savedBigNews = preserveBigNewsDismissals(
      normalizedBigNews, normalizedBigNews, worldData.dismissedBigNewsIds,
    ).filter((news) => !news.title.includes('Visitors Arrived'));

    // Old 0.6.5.0/0.6.5.1 saves may still carry physical rival camps. Read the retired
    // faction field only at the load boundary; active Buildings have no such ownership.
    // The input payload has already been cloned, so removing wire fields is safe here.
    const playerBuildings: Building[] = [];
    let retiredLegacyCampCount = 0;
    for (const building of worldData.buildings ?? []) {
      const legacy = building as Building & { faction?: unknown; hotelGuestIds?: unknown };
      if (legacy.faction === 'rival') {
        retiredLegacyCampCount++;
        continue;
      }
      delete legacy.faction;
      delete legacy.hotelGuestIds;
      playerBuildings.push(building);
    }

    const transient = restoreTransientWorldFieldsFromSave(source);
    const world = {
      ...worldData,
      buildings: playerBuildings,
      scentGrid: undefined,
      autoSave,
      workSchedule: normalizeWorkSchedule(worldData.workSchedule),
      // A save written before the workforce policy existed loads with the documented default
      // (`workforcePolicy.DEFAULT_WORKFORCE_POLICY`); no save-version bump, as for `workSchedule`.
      workforcePolicy: normalizeWorkforcePolicy(worldData.workforcePolicy),
      workforceFocus: normalizeWorkforceFocus(worldData.workforceFocus),
      districtPlan: normalizeDistrictPlan(worldData.districtPlan, worldData.width ?? 0, worldData.height ?? 0),
      // Same in-place-default contract for the venue windows: an unusable pair loads as that
      // venue's documented default instead of a silently substituted one the next save would keep.
      tavernSchedule: normalizeVenueSchedule(worldData.tavernSchedule, 'tavern'),
      hotelSchedule: normalizeVenueSchedule(worldData.hotelSchedule, 'hotel'),
      tick: loadedTick,
      productionDeferred: savedProductionPending ?? false,
      constructionSettlementPending: savedConstructionPending,
      lastWorkdaySettlementDay: undefined,
      productionValleyStage: worldData.productionDeferred === true
        && typeof worldData.productionValleyStage === 'string'
        && valleyStageIndex(worldData.productionValleyStage as NonNullable<WorldState['valleyStage']>) >= 0
        ? worldData.productionValleyStage as WorldState['valleyStage']
        : undefined,
      lastProcessedCalendarDay: typeof worldData.lastProcessedCalendarDay === 'number'
        ? worldData.lastProcessedCalendarDay
        : undefined,
      dayInYear: 0,
      year: 0,
      // Loading is already an explicit player action, so do not leave the colony frozen until the
      // player finds the separate play control; the saved pause state is presentation, not progress.
      paused: false,
      // A payload without a speed predates the field; the loop runs at the fresh-colony default.
      speed: typeof worldData.speed === 'number' ? worldData.speed : 1,
      ...transient,
      activeEvent: preserveActiveEventDismissal(
        typeof worldData.activeEvent?.id === 'string' && worldData.activeEvent.id.startsWith('visitor_')
          ? null
          : worldData.activeEvent ?? null,
        worldData.dismissedActiveEventIds,
      ),
      bigNews: savedBigNews,
      screenShakeImpulse: 0,
      festival: normalizeFestivalState(worldData.festival),
      settledEcology: normalizeSettledEcology(worldData.settledEcology),
      ecologySettlementPending: savedEcologyPending === undefined ? undefined : savedEcologyPending && savedProductionPending === true,
      townHallFestivalCooldownUntilTick: worldData.townHallFestivalCooldownUntilTick ?? 0,
      // A save written before `storageMax` existed falls back to the owner's cap rule
      // (`computeStorageMax`) rather than a copy; a save that carries its own numbers keeps them.
      storageMax: worldData.storageMax || computeStorageMax(playerBuildings),
      // A payload that predates the rate takes it from the same owner after its buildings are read.
      foodSpoilageRate: worldData.foodSpoilageRate ?? 0,
      eventLog: worldData.eventLog || [],
      worldMap: restoreWorldMapFromSave(source),
      ecoHealthYearsAbove80: worldData.ecoHealthYearsAbove80 ?? 0,
      // Old visitor fields are not in the live save allowlist; strategic records remain.
      rivalSettlements: (worldData.rivalSettlements ?? []).map((r) => ({
        ...r,
        raidCooldownDays: r.raidCooldownDays ?? 30,
        peaceTreatyDays: r.peaceTreatyDays ?? 0,
        giftsGiven: r.giftsGiven ?? 0,
      })),
      pendingDiplomacyEvents: worldData.pendingDiplomacyEvents ?? [],
      pendingRaidEvents: worldData.pendingRaidEvents ?? [],
      pendingOutgoingRaidEvents: worldData.pendingOutgoingRaidEvents ?? [],
      pendingRaidVictories: worldData.pendingRaidVictories,
      raidBattleReports: worldData.raidBattleReports,
      graveRecords: worldData.graveRecords,
      raidRecovery: worldData.raidRecovery,
      scoredRaidIds: worldData.scoredRaidIds,
      // Remove visitor actors before building live indexes or repairing cross-entity references.
      entities: (worldData.entities || [])
        .filter((saved) => saved.faction !== 'visitor')
        .map((saved: Partial<Entity> & { traits?: unknown }) => {
        // Required fields (`vx`, `vy`, `alive`, `flash`, `birthYear`, `birthMonth`, `birthDay`) are
        // repaired for every element here; `...e` still wins over every default the payload carries.
        // Retired and foreign-only keys leave in this copy: a later `delete` would put every entity
        // into dictionary-mode properties and slow the whole session.
        const { traits: _retiredTraits, scheduleFatigue: _retiredScheduleFatigue, ...e } = saved as typeof saved & { scheduleFatigue?: unknown };
        let fields: Partial<Entity> = e;
        if (isForeignFaction(e.faction)) {
          const { genomeV2: _genome, marks: _marks, ...neutral } = e;
          fields = neutral;
        }
        const entity = {
          childrenIds: [],
          spriteAngle: 0,
          vx: 0,
          vy: 0,
          alive: true,
          flash: 0,
          skills: {},
          birthYear: 0,
          birthMonth: 0,
          birthDay: 0,
          ...fields,
        } as Entity;
        // `generation` and `animFrame` are optional and read only for the species that carry them, so
        // they are repaired for those species alone rather than for every element.
        if (entity.type === EntityType.Human) entity.generation ??= 0;
        if (TICKED_SPECIES.has(entity.type)) entity.animFrame ??= 0;
        migrateEntityPersistedFields(entity, fields, TICKS_PER_DAY / savedTicksPerDay);
        // Convert legacy reserves at the load boundary before form synchronization or tick migration.
        // Persisted native needs take precedence; player wire slots never become a second reserve.
        if (isPlayerHuman(entity)) {
          normalizeHumanNeeds(entity, entity.needs?.stamina == null
            ? legacyHumanNeeds(entity.energy, entity.maxEnergy) : undefined);
          entity.energy = 0;
          entity.maxEnergy = 0;
        }
        // The parked human snapshot is independent of the active predator's metabolic reserve.
        const parkedNeeds = entity.moonHowlerSaved;
        if (parkedNeeds && !isForeignFaction(entity.faction)) {
          normalizeHumanNeeds(parkedNeeds, parkedNeeds.needs?.stamina == null
            ? legacyHumanNeeds(parkedNeeds.energy, parkedNeeds.maxEnergy) : undefined);
          delete parkedNeeds.energy;
          delete parkedNeeds.maxEnergy;
        }
        if (entity.type === EntityType.Human && entity.spriteVariant === undefined && entity.gender) {
          entity.spriteVariant = pickHumanVariant(entity.id, entity.gender);
        }
        return entity;
      }),
    } as WorldState;

    // Every pass below resolves entities by id, so floor the allocators and build the index first.
    floorIdAllocators(world);
    rebuildEntityByIdMap(world);

    migrateTickTimeline(world, savedTicksPerDay);
    loadedTick = world.tick;
    const closeOffset = getTickOfDay(loadedTick);
    const closeDay = getAbsoluteCalendarDay(loadedTick);
    const savedFinalOffset = TICKS_PER_DAY - TICKS_PER_DAY / savedTicksPerDay;
    world.lastWorkdaySettlementDay = normalizeWorkdaySettlementDay(savedSettlementDay, loadedTick, savedFinalOffset);
    if (modernWorkday && world.lastWorkdaySettlementDay !== closeDay
      && closeOffset >= DAILY_PHASE_HOURS.evening * TICKS_PER_HOUR) {
      // A ledger with missing construction state cannot have a trusted phase receipt.
      const hasUnsettledSegments = savedConstructionPending === undefined
        && world.entities.some(entity => entity.scheduleWorkSegmentsToday?.some(row => row.witnessedTicks > 0));
      world.productionDeferred = hasUnsettledSegments || (savedProductionPending ?? true);
      world.constructionSettlementPending = savedConstructionPending ?? true;
      world.ecologySettlementPending = savedEcologyPending ?? true;
    } else {
      world.constructionSettlementPending ??= modernWorkday || closeOffset < 23 * TICKS_PER_HOUR;
    }
    world.dayInYear = getCalendarDay(loadedTick);
    world.year = Math.floor(loadedTick / (TICKS_PER_DAY * DAYS_PER_YEAR));
    if (typeof world.lastProcessedCalendarDay !== 'number') {
      world.lastProcessedCalendarDay = getAbsoluteCalendarDay(loadedTick);
    }
    const colonyDayOnLoad = getAbsoluteCalendarDay(loadedTick);
    const hourOnLoad = getHourOfDay(loadedTick);
    // The RNG snapshot must be in place before anything below draws: `syncMoonHowlerForms` transforms a
    // cursed settler at load time and scatters them off the stream, so restoring it later would misdraw.
    adoptSimSeedFromWorld(world);
    // Read the copy, like every other payload field in this body, so the load cannot hand the caller's
    // snapshot object back to the live RNG registry.
    restoreSimRng(source.simRng);
    // Runs here because the seed it derives from is now the loaded colony's own (`worldMap.seed`,
    // with a valid saved `simRng.seed` winning), and it never draws from a live stream.
    backfillLegacySettlerDNA(world.entities);
    // Personal marks are not genetics: validate or drop them without ever drawing a new one.
    for (const entity of world.entities) {
      if (entity.type !== EntityType.Human && entity.type !== EntityType.Werewolf) continue;
      if (isForeignFaction(entity.faction)) continue;
      // Cleared to `undefined`, not deleted, so the roster keeps fast properties for the session.
      entity.marks = normalizeMarks(entity.marks);
    }
    for (const entity of world.entities) {
      migrateLegacyMoonHowler(entity, colonyDayOnLoad, hourOnLoad);
    }
    syncMoonHowlerForms(
      world.entities,
      colonyDayOnLoad,
      hourOnLoad,
      world.buildings,
      world.width ?? 1200,
      world.height ?? 900,
      loadedTick,
      world.villageLeaderId,
    );

    repairEventLogOnLoad(world);
    syncEventLogIdFromState(world);
    syncBigNewsIdFromState(world);
    if (retiredLegacyCampCount > 0) {
      world.appliedSaveMigrations ??= [];
      if (!world.appliedSaveMigrations.includes('legacy-village-camps')) {
        world.appliedSaveMigrations.push('legacy-village-camps');
      }
      logEvent(world, 'event',
        `Save migrated — ${retiredLegacyCampCount} legacy rival camp structure(s) removed from the map.`);
    }
    world.totalBuildingsCompleted = (world.buildings ?? []).filter(
      (b) => b.completed,
    ).length;
    world.challenges = world.challenges?.length
      ? world.challenges
      : structuredClone(INITIAL_CHALLENGES);
    world.yearlyStats = world.yearlyStats ?? [];
    world.lifetimeStats = normalizeLifetimeStats(world.lifetimeStats);
    reconcileMarriageStatistics(world);
    reconcileHistoricalEventStatistics(world);
    for (const record of world.yearlyStats) {
      if (record.resources && !Number.isFinite(record.resources.iron)) record.resources.iron = 0;
    }
    world.eventsThisYear = worldData.eventsThisYear ?? [];
    if (!Array.isArray(world.chronicleChapters)) {
      world.chronicleChapters = [];
    }
    if (typeof (world.resources as { iron?: unknown }).iron !== 'number') {
      (world.resources as { iron: number }).iron = 0;
    }
    if (typeof (world.storageMax as { iron?: unknown }).iron !== 'number') {
      (world.storageMax as { iron: number }).iron = BASE_IRON_STORAGE;
    }
    world.wildlifeCounts = computeWildlifeCounts(world.entities);
    world.workingSettlers = world.workingSettlers ?? 0;
    world.idleSettlers = world.idleSettlers ?? 0;

    world.buildings = (world.buildings || []).map((b) =>
      b.type === BuildingType.Workshop && !b.workshopRecipeId
        ? { ...b, workshopRecipeId: DEFAULT_WORKSHOP_RECIPE_ID }
        : b,
    );
    // A payload written before the spoilage field existed takes its rate from the one economy owner.
    if (worldData.foodSpoilageRate == null || retiredLegacyCampCount > 0) updateStorageCaps(world);
    world.scoredRaidIds ??= world.raidBattleReports?.map((report) => report.raidId);
    if (world.raidRecovery?.status === 'destroyed') world.paused = true;
    for (const grave of world.graveRecords ?? []) {
      if (grave.faction === 'enemy') grave.graveyardId = undefined;
    }
    // A rival row that lost its camp must not leave a war-band ghost on the map.
    pruneOrphanRivalEntities(world);
    world.entities = world.entities.filter((person) => !person.departedAlive);
    repairLoadedHumanGround(world);
    // Freeze the best available legacy father identity before live spouse links are repaired.
    for (const entity of world.entities) {
      if (entity.pregnant && entity.pregnantById === undefined) {
        entity.pregnantById = isPersistedId(entity.partnerId) ? entity.partnerId : null;
      }
      const parked = entity.moonHowlerSaved;
      if (parked?.pregnant && parked.pregnantById === undefined) {
        parked.pregnantById = isPersistedId(parked.partnerId) ? parked.partnerId : null;
      }
    }
    reconcileDanglingReferencesOnLoad(world);
    // The lifecycle owner repairs orphaned marriages and normalizes legacy expecting status.
    reconcileOrphanedMarriages(world.entities);

    migrateHumanAges(world.entities, { year: world.year, dayInYear: world.dayInYear });
    // Trade-route carriers are always adults; promote any carrier younger than the adult age.
    const colonyDay = getColonyDay(world);
    for (const carrier of world.entities) {
      if (carrier.faction === 'trade_caravan' && carrier.age < HUMAN_ADULT_MIN_AGE) {
        carrier.age = HUMAN_ADULT_MIN_AGE;
        carrier.isJuvenile = false;
        setHumanBirthFromAge(carrier, HUMAN_ADULT_MIN_AGE, colonyDay);
      }
    }
    rebuildChildrenIds(world.entities);
    // Legacy saves can exceed the close-friend cap; trim before the first social day.
    clampCloseFriendships(world.entities.filter(isPlayerHuman));
    migrateLegacySecurityRoles(world);
    assignMissingResidences(world.entities.filter(isPlayerHuman), world.buildings, world.entities, undefined, world.genealogyRegistry,
      (ledger) => applyLeaderHousePhase(world, ledger));
    // Older or partial saves may not contain research nodes. Restore the
    // canonical starting tree before applying combat-research migrations.
    world.researchNodes = mergeCombatResearchNodes(
      Array.isArray(world.researchNodes) ? world.researchNodes : createInitialResearchNodes(),
    );
    // New technology must also appear in saves written before the Villa existed.
    if (!world.researchNodes.some((node) => node.id === 'architecture_3')) {
      const betterHousing = createInitialResearchNodes().find((node) => node.id === 'architecture_3');
      if (betterHousing) world.researchNodes.push(betterHousing);
    }
    syncResearchUnlocks(world);
    world.tradeRoutes = ensureFullTradeRoutes(world.tradeRoutes ?? []);
    for (let i = 0; i < world.tradeRoutes.length; i++) {
      const route = world.tradeRoutes[i];
      enrichTradeRoute(route, world, i);
      if (route.active && route.caravanCarrierId == null && route.nextDepartureTick == null) {
        scheduleTradeRouteDeparture(world, route);
      }
    }
    world.villageLeaderId = (parsed.villageLeaderId as number | null | undefined) ?? null;
    world.pendingLeaderHouseResidentIds = Array.isArray(parsed.pendingLeaderHouseResidentIds)
      ? (parsed.pendingLeaderHouseResidentIds as unknown[]).filter((id): id is number => Number.isSafeInteger(id) && (id as number) >= 0)
      : undefined;
    world.leaderSinceYear = (parsed.leaderSinceYear as number | undefined) ?? 0;
    world.lastElectionYear = (parsed.lastElectionYear as number | undefined) ?? -1;
    world.pendingElectionYear = (parsed.pendingElectionYear as number | null | undefined) ?? null;
    world.electionBuildupNotifiedYear = (parsed.electionBuildupNotifiedYear as number | null | undefined) ?? null;
    world.electionCeremony = (parsed.electionCeremony as WorldState['electionCeremony']) ?? null;
    validateVillageLeaderOnLoad(world);
    normalizeSpotlightLoreOnLoad(world);
    ensureValleyEcologyOnLoad(world);
    migrateVillageForgeOnLoad(world);
    repairJuvenileAssignmentsOnLoad(world);
    // Festival reconciliation is a single load-boundary operation (SIM-14).
    repairStaleFestivalOnLoad(world);
    for (const challenge of world.challenges ?? []) {
      const fresh = INITIAL_CHALLENGES.find((c) => c.id === challenge.id);
      if (!fresh || challenge.completed) continue;
      if (fresh.targetPopulation != null) challenge.targetPopulation = fresh.targetPopulation;
      if (fresh.targetBuildings != null) challenge.targetBuildings = fresh.targetBuildings;
      challenge.description = fresh.description;
    }
    world.pendingRaidEvents = (world.pendingRaidEvents ?? []).map((evt) => {
      if (evt.expiresAtTick != null && evt.marchDistanceTiles != null) return evt;
      const rival = world.rivalSettlements.find((r) => r.id === evt.rivalId);
      const distPx = rival ? getCampDistancePixels(world, world.buildings, rival) : 300;
      return {
        ...evt,
        marchDistanceTiles: evt.marchDistanceTiles ?? getCampDistanceTiles(distPx),
        expiresAtTick: evt.expiresAtTick ?? evt.createdAtTick + getIncomingRaidExpireTicks(distPx),
      };
    });

    world.tutorialSeen = seedTutorialSeenForExistingState({
      ...world,
      tutorialSeen: (parsed.tutorialSeen as string[] | undefined) ?? [],
    });
    // `beautyGrid` is a runtime cache, rebuilt here because the daily layer is the only other rebuilder
    // and a loaded colony must not spend a day with no beauty field. `villageHappiness` stays as saved.
    rebuildBeautyGridFromWorld(world);
    // The predator-scent field cannot be re-derived from positions (it is a decaying trail), so a
    // save carries it; a legacy or malformed sidecar simply starts cold.
    world.scentGrid = restoreScentGridFromSave(parsed.scentGrid, world.width, world.height);
    const view = createViewFromSave(parsed, world);
    // The restored map, not the previous session's navigation grid, decides new job reachability.
    setCurrentPathMap(world.worldMap, world.buildings);
    assignMissingWorkers(world.entities.filter(isPlayerHuman), world.buildings, world);
    repairPrisonDutyOnLoad(world);
    repairHospitalDutyOnLoad(world);
    if (world.lastWorkdaySettlementDay !== closeDay && closeOffset === WORKDAY_CLOSE_TICK) {
      const byId = new Map(world.buildings.map(building => [building.id, building]));
      const allAlive = world.entities.filter(entity => entity.alive && !entity.departedAlive);
      const playerHumans = allAlive.filter(isPlayerHuman);
      if (modernWorkday) {
        const byType = buildEntityByType(allAlive);
        settleWorkday(world, {
          byType, buildingById: byId, playerHumans, newEntities: [],
          entityById: ensureEntityByIdMap(world), updatedBuildings: world.buildings,
          roadBuildings: world.buildings.filter(building => building.completed
            && (building.type === BuildingType.Road || building.type === BuildingType.Bridge)),
          huntTargetByPreyId: buildHuntTargetByPreyIndex(byType),
        }, allAlive);
        const counts = computePopulationCounts(world.entities);
        world.humanPopulation = counts.humans;
        world.wildlifeCounts = wildlifeCountsFromPopulation(counts);
        world.simRng = snapshotSimRng();
      } else if (legacyAttendance && savedProductionPending !== true) {
        // The pre-ledger scheduler already paid the day. Recover its history without new rewards.
        settleDailyVillageWorkAttendance(world, playerHumans, byId,
          allAlive.filter(entity => entity.type === EntityType.Werewolf), 'history-only');
        world.lastWorkdaySettlementDay = closeDay;
      }
    }
    return { ok: true, world, view };
  } catch (e) {
    console.error('Save load failed:', e);
    // A refused load leaves the running colony drawing from its own RNG, not the save's seed.
    restoreSimRng(rngBeforeLoad);
    return {
      ok: false,
      reason: 'unrestorable',
      detail: e instanceof Error ? e.message : String(e),
    };
  }
}

/**
 * Load a colony from an already-parsed save object, or `null` when it will not restore. The refusal
 * reason lives in `loadGameFromParsedOutcome`.
 */
export function loadGameFromParsed(
  parsed: Record<string, unknown>,
): { world: WorldState; view: ViewState } | null {
  const outcome = loadGameFromParsedOutcome(parsed);
  return outcome.ok ? { world: outcome.world, view: outcome.view } : null;
}

/**
 * Load the browser save slot, reporting why it failed: this owner is what both the menu and the
 * map-setup screen read, and `describeSaveLoadOutcome` is the one place the messages live.
 */
export function loadGameOutcome(): SaveLoadOutcome {
  try {
    const result = readSavePayload();
    if (!result.valid) return { ok: false, reason: result.reason, detail: result.detail };
    // The restore's own outcome is returned as-is, so a payload that parsed but not restored keeps
    // the field that failed (`loadGameFromParsedOutcome`) instead of a bare `unrestorable`.
    return loadGameFromParsedOutcome(result.parsed);
  } catch (e) {
    console.error('Save load failed:', e);
    return { ok: false, reason: 'unreadable', detail: e instanceof Error ? e.message : String(e) };
  }
}

/** Reload the separately retained file import; never reads or modifies the quick-save. */
export function loadImportedGameOutcome(): SaveLoadOutcome {
  const parsed = readSavePayload(IMPORTED_SAVE_KEY);
  if (!parsed.valid) return { ok: false, reason: parsed.reason, detail: parsed.detail };
  return loadGameFromParsedOutcome(parsed.parsed);
}

/** The imported-save slot has an accepted and currently readable payload. */
export function hasImportedSave(): boolean {
  try {
    const raw = localStorage.getItem(IMPORTED_SAVE_KEY);
    return !!raw && parseSaveJson(raw).valid;
  } catch {
    return false;
  }
}

/** Load a downloaded .json file body, reporting **why** it failed like the slot path does. */
export function loadGameFromFileTextOutcome(raw: string): SaveLoadOutcome {
  const result = parseSaveJson(raw);
  if (!result.valid) return { ok: false, reason: result.reason, detail: result.detail };
  return loadGameFromParsedOutcome(result.parsed);
}

/** A save the compatibility gate accepts, verified by its format or known legacy provenance. */
export function hasSave(): boolean {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    return parseSaveJson(raw).valid;
  } catch (e) {
    console.error('Save slot probe failed:', e);
    return false;
  }
}

/**
 * Is there anything in the browser save slot? — slot presence, not loadability, so a version-mismatched
 * payload still offers Load and the load path reports the real cause. A blocked read counts as absent.
 */
export function hasSaveSlot(): boolean {
  try {
    return localStorage.getItem(SAVE_KEY) != null;
  } catch (e) {
    console.error('Save slot probe failed:', e);
    return false;
  }
}

export function deleteSave(): void {
  localStorage.removeItem(SAVE_KEY);
}
