import type { DutyObservationDay } from './workAttendanceHistory';
// Entity types as const object
import type { Resources } from './resourceTypes';
import type { ValleyStage, EcosystemMetrics } from './ecologyTypes';
import type { YearlyStats, LifetimeStats } from './statsRecords';
import type { ScentGrid } from './scentGrid';
import type { BeautyGrid } from './beautyGrid';
import type { DistrictPlan } from './districts';
import type { EntitySpatialGrid, RoadAvoidanceIndex } from './spatialGrid';
import type { AdjacencyIndex } from './adjacencyIndex';
import { BuildingType } from './buildings';
import type { Building } from './buildings';
import type { Challenge } from './challenges';
import type { SimRngSnapshot } from './simRng';
import type { GenomeV2 } from './settlerTraits';
import type { PersonalMark } from './personalMarks';
import type { CareerHistory } from './careers/careerHistory';
import type { CareerMilestones } from './careers/careerProgression';
import type { HiringDecisionReceipt } from './workforceDecisionHistory';

export { BuildingType, BUILDING_CONFIGS } from './buildings';
export type { Building, BuildingConfig, StaffingMode } from './buildings';
export { HUNTING_SPOT_PREY_OPTIONS } from './huntingSpotPrey';
export type { HuntingSpotPrey } from './huntingSpotPrey';
export { WORKSHOP_RECIPES, DEFAULT_WORKSHOP_RECIPE_ID, getWorkshopRecipe, formatRecipeInputs } from './workshops';
export type { WorkshopRecipe } from './workshops';
/** One letter of the Renffr sky omen (see renffrStar). */
export interface RenffrLetter {
  char: string;
  nx: number;
  ny: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
}

/** Transient sky omen state — lives on WorldState.renffrOmen while active. */
export interface RenffrOmen {
  life: number;
  maxLife: number;
  phase: number;
  phaseTimer: number;
  streakT: number;
  letters: RenffrLetter[];
}

export const EntityType = {
  Grass: 'grass',
  Rabbit: 'rabbit',
  Deer: 'deer',
  Wolf: 'wolf',
  Fox: 'fox',
  Human: 'human',
  Tree: 'tree',
  Werewolf: 'werewolf',
  Wildkin: 'wildkin',
} as const;
export type EntityType = (typeof EntityType)[keyof typeof EntityType];

/** Alive entities bucketed by `entity.type` — rebuilt each sim tick, not saved. */
export type EntityByType = Record<EntityType, Entity[]>;

/** Sentinel for render caches keyed off sim tick. */
export const UNCACHED_RENDER_TICK = -1;

export function emptyEntityByType(): EntityByType {
  const byType = {} as EntityByType;
  for (const type of Object.values(EntityType) as EntityType[]) {
    byType[type] = [];
  }
  return byType;
}

/** Canvas draw layer — matches `renderSoAEntities` bucket rules. */
export type RenderEntityLayer = 'grass' | 'tree' | 'human' | 'animal';

export function getRenderEntityLayer(type: EntityType): RenderEntityLayer {
  if (type === EntityType.Grass) return 'grass';
  if (type === EntityType.Tree) return 'tree';
  if (type === EntityType.Human) return 'human';
  return 'animal';
}

/** Static decor: the display receives these once and keeps them between roster changes. */
export function isStaticPropEntity(entity: Pick<Entity, 'type'>): boolean {
  return entity.type === EntityType.Tree || entity.type === EntityType.Grass;
}

// Seasons as const object
export const Season = {
  Spring: 'spring',
  Summer: 'summer',
  Fall: 'fall',
  Winter: 'winter',
} as const;
export type Season = (typeof Season)[keyof typeof Season];

// Weather types
export const WeatherType = {
  Clear: 'clear',
  Rain: 'rain',
  Snow: 'snow',
  Storm: 'storm',
  Fog: 'fog',
  Drought: 'drought',
} as const;
export type WeatherType = (typeof WeatherType)[keyof typeof WeatherType];

// Research types
export const ResearchType = {
  Agriculture: 'agriculture',
  Forestry: 'forestry',
  Mining: 'mining',
  Architecture: 'architecture',
  Medicine: 'medicine',
  Trade: 'trade',
  Education: 'education',
  Defense: 'defense',
} as const;
export type ResearchType = (typeof ResearchType)[keyof typeof ResearchType];

// Job / profession system
export const JobType = {
  Farmer: 'farmer',
  Lumberjack: 'lumberjack',
  Miner: 'miner',
  Blacksmith: 'blacksmith',
  Merchant: 'merchant',
  Teacher: 'teacher',
  Doctor: 'doctor',
  Official: 'official',
  Priest: 'priest',
  Gravekeeper: 'gravekeeper',
  Hunter: 'hunter',
  Fisher: 'fisher',
  Builder: 'builder',
  /** @deprecated Legacy saves only; new assignments use Soldier or PrisonGuard. */
  Guard: 'guard',
  Soldier: 'soldier',
  PrisonGuard: 'prison_guard',
  Innkeeper: 'innkeeper',
  Hotelier: 'hotelier',
} as const;
export type JobType = (typeof JobType)[keyof typeof JobType];

export const JOB_LABELS: Record<JobType, string> = {
  [JobType.Farmer]: 'Farmer',
  [JobType.Lumberjack]: 'Lumberjack',
  [JobType.Miner]: 'Miner',
  [JobType.Blacksmith]: 'Blacksmith',
  [JobType.Merchant]: 'Merchant',
  [JobType.Teacher]: 'Teacher',
  [JobType.Doctor]: 'Doctor',
  [JobType.Official]: 'Official',
  [JobType.Priest]: 'Priest',
  [JobType.Gravekeeper]: 'Gravekeeper',
  [JobType.Hunter]: 'Hunter',
  [JobType.Fisher]: 'Fisher',
  [JobType.Builder]: 'Builder',
  /** @deprecated Displayed only for unmigrated legacy assignments. */
  [JobType.Guard]: 'Guard (legacy)',
  [JobType.Soldier]: 'Soldier',
  [JobType.PrisonGuard]: 'Prison Guard',
  [JobType.Innkeeper]: 'Innkeeper',
  [JobType.Hotelier]: 'Hotelier',
};

/** Runtime boundary for untyped job values; absence is not a trade. */
export function isJobType(value: unknown): value is JobType {
  return typeof value === 'string' && Object.hasOwn(JOB_LABELS, value);
}

export const BUILDING_JOB_TYPES: Partial<Record<BuildingType, JobType>> = {
  [BuildingType.Farm]: JobType.Farmer,
  [BuildingType.Greenhouse]: JobType.Farmer,
  [BuildingType.LumberMill]: JobType.Lumberjack,
  [BuildingType.Quarry]: JobType.Miner,
  [BuildingType.Mine]: JobType.Miner,
  [BuildingType.Blacksmith]: JobType.Blacksmith,
  [BuildingType.Workshop]: JobType.Blacksmith,
  [BuildingType.Store]: JobType.Merchant,
  [BuildingType.Market]: JobType.Merchant,
  [BuildingType.School]: JobType.Teacher,
  [BuildingType.Hospital]: JobType.Doctor,
  [BuildingType.TownHall]: JobType.Official,
  [BuildingType.Church]: JobType.Priest,
  [BuildingType.Graveyard]: JobType.Gravekeeper,
  [BuildingType.Prison]: JobType.PrisonGuard,
  [BuildingType.Barracks]: JobType.Soldier,
  [BuildingType.HuntingSpot]: JobType.Hunter,
  [BuildingType.FishingSpot]: JobType.Fisher,
  [BuildingType.Tavern]: JobType.Innkeeper,
  [BuildingType.Hotel]: JobType.Hotelier,
};

export const LEVEL_BENEFIT_BUILDING_TYPES: ReadonlySet<BuildingType> = new Set<BuildingType>([
  // Residences: +2 occupants per level above 1 (`housingModel.getResidenceCapacity`).
  // The unique Leader's House is out: its 20 beds are fixed and it can never gain a level.
  BuildingType.House,
  BuildingType.Mansion,
  BuildingType.Villa,
  // Workshop output (`workshopEconomy`) and the Blacksmith's own workshop.
  BuildingType.Blacksmith,
  BuildingType.Workshop,
  // Production blocks in `dailyBuildingEconomy` that multiply by `totalMult` (hence by `level`).
  BuildingType.Farm,
  BuildingType.Greenhouse,
  BuildingType.LumberMill,
  BuildingType.Quarry,
  BuildingType.Mine,
  BuildingType.Store,
  BuildingType.Market,
  BuildingType.Silo,
  // Materials storehouse capacity rises at levels 2 and 3.
  BuildingType.WoodStorehouse,
  BuildingType.HuntingSpot,
  BuildingType.FishingSpot,
]);

export const LEADER_OCCUPATION = 'leader';

export interface HumanNeedsState {
  nutrition: number;
  rest: number;
  stamina: number;
  lastMealTick?: number;
  lastAdvancedTick?: number;
  severeHungerTicks?: number;
  sleepRecoveryUntilTick?: number;
  /** Active stamina break; persists until meaningful recovery to avoid tick oscillation. */
  breakUntilRecovered?: boolean;
  /** Overnight shift was worked; schedule daytime sleep once the shift ends. */
  nightDutyRecoveryPending?: boolean;
}

interface MoonHowlerSavedState {
  needs?: HumanNeedsState;
  /** Read only by the legacy save migration; new human-form snapshots omit both. */
  energy?: number;
  maxEnergy?: number;
  speed: number;
  size: number;
  job?: JobType;
  occupation?: string;
  workerBuildingId?: number;
  /** Last automated workplace transfer tick; keeps jobs stable across saves. */
  lastAutoJobTransferTick?: number;
  residenceBuildingId?: number;
  prisonBuildingId?: number;
  prisonerUntilTick?: number;
  prisonSentenceCrime?: 'scandal';
  relationshipStatus?: 'single' | 'married' | 'expecting' | 'widowed';
  partnerId?: number;
  /** Last spouse this settler divorced; release housing must not put them back together. */
  formerSpouseId?: number;
  affairPartnerId?: number;
  /** Legacy input only; migrated into affairCandidates. */
  affairCandidateId?: number;
  /** Reciprocal pending romantic interests (courtship or affair); historical save key retained. */
  affairCandidates?: Record<string, { progress: number; lastEncounterDay: number }>;
  affairProgress?: number;
  /** Legacy input and current display focus, not an exclusive romantic commitment. */
  courtshipPartnerId?: number;
  courtshipProgress?: number;
  youthLovePartnerId?: number;
  youthLoveProgress?: number;
  youthLoveStartedDay?: number;
  pregnant?: boolean;
  /** Biological father fixed at conception; null is explicitly unknown, undefined is legacy or not pregnant. */
  pregnantById?: number | null;
  pregnancyFromYouthLove?: boolean;
  pregnancyProgress?: number;
  /** Paired with `pregnant` by `simulationInvariants`; parked and restored with it. */
  pregnancyDueProgress?: number;
  huntTargetId?: number;
  combatTicks?: number;
}

export const FACTION_WANDER_PHASES = ['idle_camp', 'walk_poi', 'loiter_poi', 'return_camp', 'wander_edge'] as const;
type VisitPhase = typeof FACTION_WANDER_PHASES[number];

interface FactionWanderState {
  readonly targetX: number;
  readonly targetY: number;
  readonly idleUntilTick: number;
  readonly phase: VisitPhase;
  /** Optional chat / flavor when arriving at a POI */
  readonly poiLabel?: string;
}

/** The most recent hospital shift committed to a doctor; `endTick` is exclusive. */
interface HospitalDutyCommitment {
  day: number;
  hospitalId: number;
  startTick: number;
  endTick: number;
  /** Prior started interval retained while a future reservation may still be cancelled. */
  previous?: Omit<HospitalDutyCommitment, 'previous'>;
}

export interface WorkAttendanceSegment {
  siteId: number;
  job: JobType | null;
  scheduledTicks: number;
  witnessedTicks: number;
  fixedPostTicks: number;
}

export interface Entity {
  id: number;
  type: EntityType;
  x: number;
  y: number;
  /** Nonhuman/foreign metabolism. Player humans retain zero-valued shared wire slots only. */
  energy: number;
  maxEnergy: number;
  needs?: HumanNeedsState;
  age: number;
  birthYear: number;
  birthMonth: number;
  birthDay: number;
  maxAge: number;
  speed: number;
  size: number;
  vx: number;
  vy: number;
  reproductionCooldown: number;
  alive: boolean;
  flash: number;
  gender?: 'male' | 'female';
  /**
   * Persisted child flag: derived from age at spawn, cleared once by graduation. Eligibility rules
   * read `age < HUMAN_ADULT_MIN_AGE`; only display/lifecycle transitions read this flag.
   */
  isJuvenile: boolean;
  schoolDays?: number;
  schoolTicksToday?: number;
  /** Subset of actual classroom ticks witnessed with a teaching specialist present. */
  schoolSpecialistTicksToday?: number;
  schoolBuildingId?: number;
  /** One playmate choice per colony day, persisted across save/load and worker replay. */
  /** Cached adult leisure companion search, including a failed search, for a bounded interval. */
  leisureFriendSearch?: { day: number; tick: number; friendId: number | null };
  /** Temporary rejection of a proven unreachable leisure destination. */
  leisureRejectedTarget?: { x: number; y: number; untilTick: number };
  /** Completed finite errands for this absolute colony day, replaced on arrival by the leisure owner. */
  socialErrands?: { day: number; market?: boolean };
  /** Absolute day of a successful civic petition; only the town-hall resolver writes it. */
  civicPetitionResolvedDay?: number;
  childPlaymateDay?: number;
  childPlaymateId?: number;
  /** A daily play circle of two to four children; set by the one child-leisure owner. */
  childPlayGroupIds?: number[];
  /** Stable, saved play outing for one companion (or self) and hourly leisure phase. */
  childPlaySite?: { day: number; phase: number; mateId: number; x: number; y: number };
  /** Successful or unsuccessful destination search, cached for one hour. */
  childPlaySiteAttempt?: { day: number; phase: number; solo?: true; shared?: true };
  /** Current child leisure intent, written by the leisure owner for the inspector. */
  childLeisureActivity?: 'playing' | 'following' | 'home';
  childLeisureTargetId?: number;
  scheduleWorkedTicksToday?: number;
  /** Verified on-post ticks today, separate from schedule attendance. */
  schedulePresentTicksToday?: number;
  schedulePresentSiteIdToday?: number;
 
  scheduleLastWorkedHours?: number;
  /** Sole attendance owner's verified site for current/last settled shift (-1 = mixed/unknown). */
  scheduleWorkedSiteIdToday?: number;
  scheduleLastWorkedSiteId?: number;
  scheduleWorkedJobToday?: JobType | null;
  scheduleLastWorkedJob?: JobType | null;
  /** Current-day site/job provenance, with legacy aggregate counters retained for inspection. */
  scheduleWorkSegmentsToday?: WorkAttendanceSegment[];
  /** Actual on-duty observations only; older saves have no explanation history. */
  dutyObservationToday?: DutyObservationDay;
  dutyObservationHistory?: DutyObservationDay[];
  educated?: boolean;
  /** The one inherited genotype; absent only in a pre-migration/dead/foreign subject. */
  genomeV2?: GenomeV2;
  /** Born or earned personal marks; never inherited and never part of the genome. */
  marks?: PersonalMark[];
  pregnant?: boolean;
  pregnancyProgress?: number;
  pregnancyDueProgress?: number;
  /** In-game days left before this settler may court again after a courtship or marriage ended. */
  courtshipCooldownDays?: number;
  workerBuildingId?: number;
  /** Tick of the last automatic workplace assignment or transfer; optional for older saves. */
  lastAutoJobTransferTick?: number;
  residenceBuildingId?: number;
  prisonBuildingId?: number;
  prisonerUntilTick?: number;
  prisonSentenceCrime?: 'scandal';
  occupation?: string;
  job?: JobType;
  skills?: Partial<Record<JobType, number>>;
  careerHistory?: CareerHistory;
  careerMilestones?: CareerMilestones;
  /** Latest witnessed idle hiring selection; historical only, not current assignment ownership. */
  hiringDecisionReceipt?: HiringDecisionReceipt;

  battleLeadershipMerit?: number;
  raidDeploymentId?: string;
  /** Last committed hospital shift; bounds the doctor's rest and one-shift-per-day. */
  hospitalDutyCommitment?: HospitalDutyCommitment;
  hospitalDutyRestUntilTick?: number;
  /** Most recent started watch, retained through transfers and job changes. Replaced, never mutated. */
  prisonDutyCommitment?: Readonly<{ prisonId: number; startTick: number; endTick: number }>;
  departedAlive?: boolean;
  battleLeadershipAwards?: Record<string, number>;
  promiseLeadershipMerit?: number;
  relationshipStatus?: 'single' | 'married' | 'expecting' | 'widowed';
  partnerId?: number;
  /** Last spouse this settler divorced; release housing must not put them back together. */
  formerSpouseId?: number;
  affairPartnerId?: number;
  /** Legacy input only; migrated into affairCandidates. */
  affairCandidateId?: number;
  /** Reciprocal pending romantic interests (courtship or affair); historical save key retained. */
  affairCandidates?: Record<string, { progress: number; lastEncounterDay: number }>;
  affairProgress?: number;
  lastAffairSiteDay?: number;
  lastAffairSiteX?: number;
  lastAffairSiteY?: number;
  scandalCooldownUntilTick?: number;
  griefUntilTick?: number;
  
  pastPartnerTicks?: Record<number, number>;
  /** Travel only. Revalidated each tick and never used as relationship evidence. */
  romanticApproachId?: number;
  /** Legacy input and current display focus, not an exclusive romantic commitment. */
  courtshipPartnerId?: number;
  courtshipProgress?: number;
  youthLovePartnerId?: number;
  youthLoveProgress?: number;
  youthLoveStartedDay?: number;
  /** Biological father fixed at conception; null is explicitly unknown, undefined is legacy or not pregnant. */
  pregnantById?: number | null;
  pregnancyFromYouthLove?: boolean;
  fatherId?: number;
  motherId?: number;
  /** Two species-matched parents when Wildkin reproduce; roles are not gender-assigned. */
  wildkinParentIds?: number[];
  /** Human parent the young Wildkin may stay close to rather than being sent into the wild. */
  wildkinGuardianId?: number;
  isBastard?: boolean;
  adoptiveMotherId?: number;
  adoptiveFatherId?: number;
  childrenIds?: number[];
  forageKind?: 'blueberry';
  blueberryYield?: number;
  blueberryNextRegrowthDay?: number;
  blueberryForageTargetId?: number;
  name?: string;
  surname?: string;
  title?: string;
  migrationTag?: number;
  schoolGossipDay?: number;
  schoolBondDay?: number;
  childhoodFriendsIds?: number[];
  friendships?: Record<string, number>;
  feuds?: Record<string, number>;
  /** Highest score each feud ever reached, keyed like `feuds` — the current score decays. */
  feudPeaks?: Record<string, number>;
  apprenticeOfId?: number;
  apprenticeId?: number;
  grandmasterApprenticeshipCompleted?: boolean;
  maidenSurname?: string;
  generation?: number;
  spriteAngle?: number;
  animFrame?: number;
  spriteVariant?: number;
  combatRollSeed?: number;
  chatPhrase?: string;
  chatTicks?: number;
  chatPartnerId?: number;
  chatDialogueSessionKey?: string;
  dialogueRecentScenes?: Record<string, { id: string; tick: number }>;
  /** Line hash → last tick this settler said it; keeps one person from repeating a line. */
  dialogueRecentLines?: Record<string, number>;
  moonHowlerCursed?: boolean;
  moonHowlerSaved?: MoonHowlerSavedState;
  tamedBy?: number;
  faction?: 'visitor' | 'rival' | 'trade_caravan';
  /** Transient indoor presence, recomputed by the movement/activity owners. */
  indoorBuildingId?: number;
  hiddenFromPlayer?: boolean;
  groupId?: string;
  factionWander?: FactionWanderState;
  hotelStayBuildingId?: number;
  hotelStayUntilTick?: number;
  huntTargetId?: number;
  combatTicks?: number;
}

export type DiplomacyEventKind = 'tribute' | 'border_dispute' | 'alliance' | 'peace_treaty';

export interface DiplomacyChoice {
  id: string;
  label: string;
  hint: string;
}

export interface DiplomacyEvent {
  id: string;
  rivalId: string;
  rivalName: string;
  kind: DiplomacyEventKind;
  title: string;
  description: string;
  emoji: string;
  choices: DiplomacyChoice[];
  createdAtTick: number;
  expiresAtTick?: number;
}

type RivalRelationship = 'friendly' | 'neutral' | 'competitive' | 'tense';
type RivalTemperament = 'welcoming' | 'pragmatic' | 'ambitious' | 'warlike';
type RivalPriority = 'food' | 'trade' | 'security' | 'shelter';

interface RivalLedger {
  food: number;
  wood: number;
  gold: number;
  morale: number;
  recovery: number;
}

export type RivalDailyAction = 'recover' | 'gather' | 'trade' | 'fortify' | 'scout' | 'cool_down' | 'none';

export interface RivalProfile {
  temperament: RivalTemperament;
  priority: RivalPriority;
  ledger: RivalLedger;
  contactCount: number;
  lastAction?: RivalDailyAction;
  lastActionDay?: number;
}

export interface RivalSettlement {
  id: string;
  name: string;
  campX: number;
  campY: number;
  population: number;
  relationship: RivalRelationship;
  foundedYear: number;
  daysUntilAction: number;
  raidCooldownDays: number;
  peaceTreatyDays: number;
  atWarWithPlayer?: boolean;
  lastDispositionRewardTick?: number;
  diplomacyMemory?: { trust: number; fear: number; grievance: number };
  /** Food gifts the colony has sent this rival — the bot's "already paid" marker. */
  giftsGiven?: number;
  profile?: RivalProfile;
}

export interface DeathParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  type: 'blood' | 'sparkle' | 'smoke' | 'heart' | 'star';
}

interface FloatingText {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export const FLOATING_TEXT_FADE_TICKS = 6;

export interface GameEvent {
  id: string;
  title: string;
  description: string;
  emoji: string;
  effect: string;
  type: 'positive' | 'negative' | 'neutral';
}

export type { Resources };

export interface PopulationHistoryEntry {
  tick: number;
  year: number;
  grass: number;
  rabbits: number;
  deer: number;
  wolves: number;
  foxes: number;
  humans: number;
  werewolves: number;
  wildkin: number;
  buildings: number;
  day?: number;
  season?: Season;
  gold?: number;
  food?: number;
  wood?: number;
  stone?: number;
  /** Optional for pre-0.6.5.2 saves that did not sample iron. */
  iron?: number;
  pollution?: number;
  ecosystemHealth?: number;
  biodiversity?: number;
}

interface StoryChoice {
  id: string;
  label: string;
  detail: string;
}

export interface StoryEvent {
  id: string;
  emoji: string;
  title: string;
  description: string;
  choices: StoryChoice[];
  createdAtTick: number;
  expiresAtTick: number;
  storyKey:
    | 'welcome'
    | 'wolf_choice'
    | 'ranger_visit'
    | 'howler_rumor'
    | 'grief_beat'
    | 'winter_prep'
    | 'valley_debate'
    | 'children_shelter'
    | 'deer_parliament'
    | 'traveling_theatre'
    | 'wedding_diplomacy'
    | 'invention_fair'
    | 'rumour_ledger';
}

export interface WildlifeCounts {
  grass: number;
  rabbits: number;
  deer: number;
  wolves: number;
  foxes: number;
  werewolves: number;
  wildkin: number;
  trees: number;
}

interface ResearchCompletionNotify {
  title: string;
  message: string;
  level?: 'info' | 'success' | 'warning';
}

export interface ResearchNode {
  id: string;
  type: ResearchType;
  name: string;
  description: string;
  cost: Resources;
  unlocked: boolean;
  researched: boolean;
  prerequisites: string[];
  effects: ResearchEffect[];
  icon: string;
  tier: number;
  completionNotify?: ResearchCompletionNotify;
  forgeUnlockNotify?: boolean;
}

interface ResearchEffect {
  target: string;
  multiplier?: number;
  add?: number;
  replaces?: string;
}

export interface Camera {
  x: number;
  y: number;
  zoom: number;
  targetX: number;
  targetY: number;
  targetZoom: number;
}

export type ElectionCeremonyPhase = 'gathering' | 'gossip' | 'tension' | 'reveal';

export type ForgeOrderId =
  | 'iron_spears'
  | 'iron_shields'
  | 'guard_halberds'
  | 'wall_plates'
  | 'iron_pickaxes'
  | 'iron_swords'
  | 'scale_mail'
  | 'tower_ballistae';

export interface ForgeOrder {
  id: ForgeOrderId;
  label: string;
  emoji: string;
  description: string;
  techId: string;
  requiresForge?: ForgeOrderId[];
  inputs: Partial<Resources>;
  progressPerTick: number;
}

export interface VillageForgeState {
  activeOrder: ForgeOrderId | null;
  progress: number;
  completed: Partial<Record<ForgeOrderId, boolean>>;
}

export interface RaidChoice {
  id: string;
  label: string;
  hint: string;
  cost?: Partial<Resources>;
}

export interface RaidLootBundle {
  food: number;
  wood: number;
  stone: number;
  gold: number;
}

export type OutgoingRaidRivalResponse = 'payoff_offer' | 'fight';

export interface RaidEvent {
  phase?: 'fighting' | 'resolving';
  defenseChoice?: 'defend' | 'barricade';
  defenseStrength?: number;
  battleStartedAtTick?: number;
  battleMilestones?: number[];
  battleCasualtiesApplied?: boolean;
  battlePlayerCasualties?: string[];
  soldierIds?: number[];
  barricadePaid?: boolean;
  leaderIdAtBattleStart?: number | null;
  id: string;
  rivalId: string;
  rivalName: string;
  title: string;
  description: string;
  emoji: string;
  choices: RaidChoice[];
  createdAtTick: number;
  expiresAtTick: number;
  marchDistanceTiles: number;
  intent?: 'plunder' | 'punish' | 'raze';
  attackerStrength: number;
  lootFood: number;
  lootGold: number;
  lootWood: number;
  lootStone: number;
}

export interface OutgoingRaidEvent {
  phase?: 'marching' | 'engaging' | 'fighting' | 'returning';
  /** The march began by attacking a settlement at peace or friendly terms. */
  brokeTreaty?: boolean;
  leaderIdAtBattleStart?: number | null;
  battleStartedAtTick?: number;
  battleChronicle?: string[];
  battleCasualtiesApplied?: boolean;
  battlePlayerCasualties?: string[];
  soldierIds?: number[];
  launchedAtTick?: number;
  arrivalAtTick?: number;
  returnAtTick?: number;
  returnStartedAtTick?: number;
  returnStartProgress?: number;
  id: string;
  rivalId: string;
  rivalName: string;
  title: string;
  description: string;
  emoji: string;
  choices: RaidChoice[];
  createdAtTick: number;
  expiresAtTick: number;
  marchDistanceTiles: number;
  isCounterRaid: boolean;
  rivalResponse: OutgoingRaidRivalResponse;
  attackerStrength: number;
  defenderStrength: number;
  lootFood: number;
  lootGold: number;
  lootWood: number;
  lootStone: number;
}

export interface ElectionCeremonyState {
  electionId?: number;
  ballotTally?: Record<string, number>;
  /** Immutable names at ballot time; absent on legacy saves. */
  candidateNames?: Record<string, string>;
  ballotTotal?: number;
  ballotWinnerVotes?: number;
  ballotCast?: boolean;
  /** Leading three candidates stand on the central platform; optional for old saves. */
  finalistIds?: number[];
  phase: ElectionCeremonyPhase;
  phaseTicksLeft: number;
  gatherX: number;
  gatherY: number;
  reason: 'founding' | 'term' | 'succession';
  pendingLeaderId: number;
  pendingLeaderName: string;
  pendingChanged: boolean;
}

export interface HuntVisual {
  id: string;
  hunterId: number;
  preyType: EntityType;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  startedAtTick: number;
  startedAtMs: number;
  success: boolean;
  foughtBack: boolean;
}

/** Graveyard record; linked to a real death, never a fabricated casualty. */
interface GraveRecord {
  name: string;
  faction: 'player' | 'enemy';
  tick: number;
  /** The graveyard containing this burial; older saves may not have one. */
  graveyardId?: number;
  /** Links mourners to deceased relatives where the character existed in-world. */
  deceasedId?: number;
}

export interface SpotlightLoreState {
  id: string;
  heroineId: number;
  performerIds: number[];
  phase: 'gathering' | 'ready';
  startedAtTick: number;
  readyAtTick?: number;
  gatherX: number;
  gatherY: number;
  slots: Array<{ humanId: number; x: number; y: number }>;
}

export type InventionFairProject = 'low_budget' | 'standard' | 'high_risk';
export type InventionFairOutcome = 'success' | 'failure' | 'malfunction' | 'dangerous';

interface InventionFairState {
  stage: 'selection' | 'preparation' | 'demonstration' | 'resolution';
  apprenticeId: number;
  siteBuildingId: number;
  project: InventionFairProject | null;
  offeredAtTick: number;
  activeEventId: string;
  expiresAtTick: number;
  readyDay: number;
  startedAtTick: number;
  lastPhase: number;
  outcome: InventionFairOutcome | null;
  outcomeApplied: boolean;
  damagedHealth: number;
  spectatorSlots: Array<{ humanId: number; x: number; y: number }>;
}

export interface WorldState {
  inventionFair?: InventionFairState | null;
  spotlightLore?: SpotlightLoreState | null;
  spotlightLoreLastDay?: number;
  /** Up to fifty memorial records per completed player graveyard. */
  graveRecords?: GraveRecord[];
  raidRecovery?: {
    status: 'recovering' | 'destroyed'; raidId: string; rivalName: string;
    startedAtTick: number; protectedUntilTick: number; reason: string;
    repairs: Array<{ buildingId: number; health: number }>; foodTarget: number;
  };
  scoredRaidIds?: string[];
  /** Permanent genealogy of living and deceased villagers. */
  genealogyRegistry?: import('./genealogyTypes').GenealogyRegistry;
  entities: Entity[];
  buildings: Building[];
  deathParticles: DeathParticle[];
  floatingTexts: FloatingText[];
  tick: number;
  season: Season;
  year: number;
  dayInYear: number;
  populationHistory: PopulationHistoryEntry[];
  width: number;
  height: number;
  nextEntityId: number;
  nextBuildingId: number;
  nextFloatingTextId: number;
  paused: boolean;
  speed: number;
  activeEvent: GameEvent | null;
  lastEventYear: number;
  bountifulHarvest: boolean;
  humanPopulation: number;
  maxHumanPopulation: number;
  wildlifeCounts: WildlifeCounts;
  workingSettlers: number;
  idleSettlers: number;
  villageName: string;
  workSchedule?: import('./workSchedule').WorkSchedule;
  tavernSchedule?: import('./venueSchedule').VenueSchedule;
  hotelSchedule?: import('./venueSchedule').VenueSchedule;
  workforcePolicy?: import('./workforcePolicy').WorkforcePolicy;
  workforceFocus?: import('./workforcePolicy').WorkforceFocusSector[];
  districtPlan?: DistrictPlan;
  villageReputation: number;
  resources: Resources;
  storageMax: Resources;
  foodSpoilageRate: number;
  ecosystemHealth: number;
  biodiversityIndex: number;
  pollutionLevel: number;
  /** Immutable baseline inputs for explaining the most recent ecology settlement. */
  settledEcology?: Readonly<EcosystemMetrics>;
  /** The evening phase arms the final-tick ecology settlement. */
  ecologySettlementPending?: boolean;
  pendingEcosystemHealthDelta?: number;
  pendingPollutionDelta?: number;
  valleyStage?: ValleyStage;
  valleyStageSinceDay?: number;
  valleyRawStressStreakDays?: number;
  valleyRawCalmStreakDays?: number;
  valleyLastStageNotifyDay?: number;
  challenges: Challenge[];
  autoSave: boolean;
  weather: WeatherType;
  /** Legacy save/worker field; daily weather scheduling uses the calendar, not this counter. */
  weatherTimer: number;
  researchNodes: ResearchNode[];
  unlockedTechs: string[];
  activeResearch: string | null;
  researchProgress: number;
  notifications: GameNotification[];
  bigNews: BigNewsItem[];
  screenShakeImpulse: number;
  disasters: Disaster[];
  tradeRoutes: TradeRoute[];
  totalBuildingsCompleted: number;
  /** The 18:00 pulse arms production for the last tick of this calendar day. */
  productionDeferred?: boolean;
  /** The 18:00 pulse arms construction and training; legacy loads can mark them already settled. */
  constructionSettlementPending?: boolean;
  /** The most recent complete attendance settlement, for exact-once day close. */
  lastWorkdaySettlementDay?: number;
  /** Valley stage before the 18:00 events; the closing production pass uses this snapshot. */
  productionValleyStage?: ValleyStage;
  lastProcessedCalendarDay?: number;
  villageCanHeat?: boolean;
  worldMap: WorldMap | null;
  guidedCampaign?: import('./guidedCampaign').GuidedCampaignState;
  yearlyStats: YearlyStats[];
  lifetimeStats: LifetimeStats;
  eventLog: GameEventLog[];
  chronicleChapters?: string[];
  festival: { active: boolean; name: string; daysLeft: number } | null;
  townHallFestivalCooldownUntilTick?: number;
  rivalSettlements: RivalSettlement[];
  pendingDiplomacyEvents: DiplomacyEvent[];
  pendingRaidEvents: RaidEvent[];
  pendingStoryEvents?: StoryEvent[];
  storyFlags?: Record<string, number>;
  pendingOutgoingRaidEvents: OutgoingRaidEvent[];
  /** Resolved outgoing victories awaiting an explicit settlement-fate choice. */
  raidBattleReports?: Array<{
    raidId: string;
    rivalId: string;
    rivalName: string;
    side: 'defense' | 'offense';
    outcome: string;
    resolvedAtTick: number;
    leaderId: number | null;
    leadershipMerit: number;
    disposition?: 'mercy' | 'tribute' | 'raze';
    refugees?: number;
    playerFallen: string[];
    enemyFallen: string[];
    playerDeaths: number;
    enemyDeaths: number;
    damagedBuildings: number;
    suppliesLost: { food: number; gold: number; wood: number; stone: number };
  }>;
  pendingRaidVictories?: Array<{ raidId: string; rivalId: string; rivalName: string; playerDead: number; enemyDead: number; enemySurvivors: number; playerCasualties: string[]; enemyCasualties: string[]; credibleThreat?: boolean; brokeTreaty?: boolean }>;

  renffrOmen?: RenffrOmen | null;
  renffrChatterUntilTick?: number;
  ecoHealthYearsAbove80: number;
  villageLeaderId: number | null;
  /** Residents permitted to remain in the manor until succession is resolved. */
  pendingLeaderHouseResidentIds?: number[];
  leaderSinceYear: number;
  lastElectionYear: number;
  pendingElectionYear: number | null;
  electionBuildupNotifiedYear: number | null;
  electionCeremony: ElectionCeremonyState | null;
  nextElectionId?: number;
  lastElectionResult?: { electionId: number; winnerId: number | null; ballots: number; tally: Record<string, number>; candidateNames?: Record<string, string>; turnout: number; eligibleVoters: number };
  electionPromiseRecords?: Array<{ electionId: number; leaderId: number; year: number; dueDay: number; codes: number[]; evaluated: boolean }>;
  villageForge?: VillageForgeState;
  tutorialSeen?: string[];
  economyLedger?: DailyEconomyLedger;
  foodHistory?: FoodDaySample[];
  lastWildlifeReplenishLogDay?: number;
  dismissedBigNewsIds?: string[];
  dismissedActiveEventIds?: string[];
  dismissedNotificationIds?: string[];
  huntVisuals?: HuntVisual[];
  lastMoonHowlerExorcismTick?: number;
  moonHowlerPriestsFleeUntil?: number;
  activeMigration?: { herdYear: number; endDay: number; spawned: number };
  migrationNextHerdSize?: number;
  beautyGrid?: BeautyGrid;
  villageHappiness?: number;
  scentGrid?: ScentGrid;
  entityByType?: EntityByType;
  grassGrid?: EntitySpatialGrid<Entity>;
  mobileGrid?: EntitySpatialGrid<Entity>;
  humanSocialGrid?: EntitySpatialGrid<Entity>;
  treeGrid?: EntitySpatialGrid<Entity>;
  roadAvoidance?: RoadAvoidanceIndex;
  roadAvoidanceStamp?: number;
  adjacency?: AdjacencyIndex;
  entityById?: Map<number, Entity>;
  eventsThisYear?: string[];
  deathsThisYear?: { humans: number; animals: number };
  simRng?: SimRngSnapshot;
  appliedSaveMigrations?: string[];
}

export type GameState = WorldState;
export type CombatLogKind = 'incoming_raid' | 'outgoing_raid' | 'defense' | 'repelled';
export type CombatLogStage = 'challenge' | 'dispatched' | 'resolved' | 'casualties' | 'cancelled';

export interface GameEventLog {
  id: number;
  tick: number;
  year: number;
  day: number;
  type:
    | 'birth'
    | 'conception'
    | 'death'
    | 'marriage'
    | 'divorce'
    | 'scandal'
    | 'prison'
    | 'election'
    | 'building'
    | 'disaster'
    | 'research'
    | 'trade'
    | 'migration'
    | 'season'
    | 'event'
    | 'combat'
    | 'milestone';
  message: string;
  entityName?: string;
  combatKind?: CombatLogKind;
  combatStage?: CombatLogStage;
  /** Optional for legacy Chronicle entries; identifies one campaign or defense. */
  raidId?: string;
}

export interface DailyEconomyLedger {
  day: number;
  produced: Record<string, number>;
  consumed: Record<string, number>;
  producedTotal?: number;
  consumedTotal?: number;
}

interface FoodDaySample {
  day: number;
  produced: Record<string, number>;
  consumed: Record<string, number>;
}

export interface GameNotification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'event';
  createdAt: number;
  /** Number of notices represented by an extreme-burst overflow summary. */
  overflowCount?: number;
  focus?: { x: number; y: number };
}

export interface BigNewsItem {
  id: string;
  title: string;
  message: string;
  type: 'positive' | 'negative' | 'neutral';
  createdAt: number;
  dismissed: boolean;
}

interface Disaster {
  type: 'fire' | 'flood' | 'plague' | 'tornado' | 'earthquake';
  x: number;
  y: number;
  radius: number;
  duration: number;
  progress: number;
}

export interface TradeRoute {
  id: string;
  targetName: string;
  resourcesGiven: Resources;
  resourcesReceived: Resources;
  reputationRequired: number;
  active: boolean;
  partnerX?: number;
  partnerY?: number;
  caravanCarrierId?: number;
  caravanLeg?: 'outbound' | 'at_partner' | 'inbound';
  caravanWaitTicks?: number;
  /** Exports from abandoned trips awaiting storage headroom; never silently discarded. */
  pendingRefund?: Partial<Resources>;
  nextDepartureTick?: number;
  caravansCompleted?: number;
}

export function createInitialResearchNodes(): ResearchNode[] {
  return [
    { id: 'agriculture_1', type: ResearchType.Agriculture, name: 'Advanced Farming', description: 'Unlocks Greenhouse', cost: { wood: 50, stone: 20, food: 0, gold: 30, iron: 0 }, unlocked: true, researched: false, prerequisites: [], effects: [{ target: 'farm_yield', multiplier: 1.2 }], icon: '🌾', tier: 1 },
    { id: 'agriculture_2', type: ResearchType.Agriculture, name: 'Grain Processing', description: 'Unlocks Mill', cost: { wood: 80, stone: 40, food: 0, gold: 60, iron: 0 }, unlocked: false, researched: false, prerequisites: ['agriculture_1'], effects: [{ target: 'all_food', multiplier: 1.25 }], icon: '🌾', tier: 2 },
    { id: 'agriculture_3', type: ResearchType.Agriculture, name: 'Irrigation', description: 'Farms work 50% better in drought', cost: { wood: 60, stone: 60, food: 0, gold: 80, iron: 0 }, unlocked: false, researched: false, prerequisites: ['agriculture_2'], effects: [{ target: 'drought_resist', multiplier: 1.5 }], icon: '💧', tier: 3 },
    { id: 'mining_1', type: ResearchType.Mining, name: 'Deep Mining', description: 'Quarry yield +20%', cost: { wood: 60, stone: 30, food: 0, gold: 40, iron: 0 }, unlocked: true, researched: true, prerequisites: [], effects: [{ target: 'quarry_yield', multiplier: 1.2 }], icon: '⛏️', tier: 1 },
    { id: 'mining_2', type: ResearchType.Mining, name: 'Refining', description: 'Mine output +30% · unlocks Iron Pickaxes forge order at Blacksmith', cost: { wood: 80, stone: 50, food: 0, gold: 70, iron: 0 }, unlocked: false, researched: false, prerequisites: ['mining_1'], effects: [{ target: 'stone_production', multiplier: 1.3 }], icon: '⚒️', tier: 2, forgeUnlockNotify: true },
    { id: 'forestry_1', type: ResearchType.Forestry, name: 'Carpentry', description: 'Unlocks Blacksmith', cost: { wood: 40, stone: 30, food: 0, gold: 35, iron: 0 }, unlocked: true, researched: false, prerequisites: [], effects: [{ target: 'lumber_yield', multiplier: 1.2 }], icon: '🪵', tier: 1 },
    { id: 'forestry_2', type: ResearchType.Forestry, name: 'Sustainable Logging', description: 'Reduces pollution from lumber', cost: { wood: 70, stone: 40, food: 0, gold: 60, iron: 0 }, unlocked: false, researched: false, prerequisites: ['forestry_1'], effects: [{ target: 'lumber_pollution', multiplier: 0.5 }], icon: '🌲', tier: 2 },
    { id: 'architecture_1', type: ResearchType.Architecture, name: 'Fine Construction', description: 'Unlocks Mansion · step 1 toward Town Hall', cost: { wood: 80, stone: 60, food: 0, gold: 50, iron: 0 }, unlocked: true, researched: false, prerequisites: [], effects: [{ target: 'building_health', multiplier: 1.3 }], icon: '🏗️', tier: 1 },
    { id: 'architecture_3', type: ResearchType.Architecture, name: 'Better Housing', description: 'Unlocks Villa housing for 14 residents', cost: { wood: 120, stone: 90, food: 0, gold: 100, iron: 0 }, unlocked: false, researched: false, prerequisites: ['architecture_1'], effects: [], icon: '🏡', tier: 2, completionNotify: { title: 'Villa unlocked', message: 'Open Build (B) → Housing → Villa 🏡', level: 'success' } },
    { id: 'architecture_2', type: ResearchType.Architecture, name: 'Urban Planning', description: 'Unlocks Town Hall (+ reputation from roads)', cost: { wood: 100, stone: 80, food: 0, gold: 100, iron: 0 }, unlocked: false, researched: false, prerequisites: ['architecture_1'], effects: [{ target: 'road_bonus', multiplier: 1.5 }], icon: '🏛️', tier: 2, completionNotify: { title: 'Town Hall unlocked', message: 'Open Build (B) → Community → Town Hall 🏰', level: 'success' } },
    { id: 'medicine_1', type: ResearchType.Medicine, name: 'Herbal Medicine', description: 'Unlocks Hospital', cost: { wood: 50, stone: 40, food: 0, gold: 60, iron: 0 }, unlocked: true, researched: false, prerequisites: [], effects: [{ target: 'human_lifespan', multiplier: 1.2 }], icon: '🌿', tier: 1 },
    { id: 'medicine_2', type: ResearchType.Medicine, name: 'Plague Resistance', description: 'Immunity to plague outbreaks', cost: { wood: 60, stone: 50, food: 0, gold: 90, iron: 0 }, unlocked: false, researched: false, prerequisites: ['medicine_1'], effects: [{ target: 'plague_immunity', add: 1 }], icon: '💉', tier: 2 },
    { id: 'trade_1', type: ResearchType.Trade, name: 'Commerce', description: 'Unlocks Market and Hotel', cost: { wood: 60, stone: 30, food: 0, gold: 50, iron: 0 }, unlocked: true, researched: false, prerequisites: [], effects: [{ target: 'gold_production', multiplier: 1.2 }], icon: '💰', tier: 1 },
    { id: 'trade_2', type: ResearchType.Trade, name: 'Trade Routes', description: 'Enables trade routes', cost: { wood: 80, stone: 40, food: 0, gold: 100, iron: 0 }, unlocked: false, researched: false, prerequisites: ['trade_1'], effects: [{ target: 'trade_bonus', multiplier: 1.5 }], icon: '🚢', tier: 2 },
    { id: 'education_1', type: ResearchType.Education, name: 'Scholarship', description: 'Unlocks School', cost: { wood: 70, stone: 50, food: 0, gold: 40, iron: 0 }, unlocked: true, researched: false, prerequisites: [], effects: [{ target: 'research_speed', multiplier: 1.3 }], icon: '📚', tier: 1 },
    { id: 'education_2', type: ResearchType.Education, name: 'Advanced Learning', description: 'All buildings 20% more efficient', cost: { wood: 90, stone: 70, food: 0, gold: 120, iron: 0 }, unlocked: false, researched: false, prerequisites: ['education_1'], effects: [{ target: 'global_efficiency', multiplier: 1.2 }], icon: '🎓', tier: 2 },
    { id: 'defense_1', type: ResearchType.Defense, name: 'Fortification', description: 'Unlocks walls & watchtower · buildings withstand damage better', cost: { wood: 100, stone: 80, food: 0, gold: 70, iron: 0 }, unlocked: true, researched: false, prerequisites: [], effects: [{ target: 'disaster_resist', multiplier: 0.5 }], icon: '🛡️', tier: 1 },
    { id: 'defense_2', type: ResearchType.Defense, name: 'Stone Spears', description: 'Unlocks Barracks · settlers hunt farther (+20% range) and bring home more meat (+25% food)', cost: { wood: 40, stone: 25, food: 0, gold: 20, iron: 0 }, unlocked: false, researched: false, prerequisites: ['defense_1'], effects: [{ target: 'hunt_range', multiplier: 1.2 }, { target: 'hunt_food', multiplier: 1.25 }], icon: '🏹', tier: 2 },
    { id: 'defense_3', type: ResearchType.Defense, name: 'Wooden Shields', description: 'Settlers block 35% of Moon Howler strikes and flee faster', cost: { wood: 60, stone: 20, food: 0, gold: 35, iron: 0 }, unlocked: false, researched: false, prerequisites: ['defense_1'], effects: [{ target: 'predator_block', add: 0.35 }, { target: 'flee_speed', multiplier: 1.2 }], icon: '🛡️', tier: 2 },
    { id: 'defense_4', type: ResearchType.Defense, name: 'Iron Spears', description: 'Unlocks iron spear forge order at Blacksmith — +40% hunt range, fight back vs wolves', cost: { wood: 70, stone: 50, food: 0, gold: 80, iron: 0 }, unlocked: false, researched: false, prerequisites: ['defense_2', 'mining_1'], effects: [{ target: 'hunt_range', multiplier: 1.4 }, { target: 'hunt_food', multiplier: 1.3 }, { target: 'counter_attack', add: 0.45 }], icon: '⚔️', tier: 3, forgeUnlockNotify: true },
    { id: 'defense_5', type: ResearchType.Defense, name: 'Iron Shields', description: 'Unlocks iron shield forge order at Blacksmith — block 60% of predator kills', cost: { wood: 80, stone: 60, food: 0, gold: 90, iron: 0 }, unlocked: false, researched: false, prerequisites: ['defense_3', 'mining_1'], effects: [{ target: 'predator_block', add: 0.6 }, { target: 'flee_speed', multiplier: 1.35 }], icon: '🛡️', tier: 3, forgeUnlockNotify: true },
    { id: 'defense_6', type: ResearchType.Defense, name: 'Militia Drill', description: 'Unlocks Guard Halberds forge order — +6 militia per staffed barracks guard', cost: { wood: 90, stone: 55, food: 0, gold: 100, iron: 0 }, unlocked: false, researched: false, prerequisites: ['defense_4'], effects: [], icon: '🪖', tier: 4, forgeUnlockNotify: true },
    { id: 'defense_7', type: ResearchType.Defense, name: 'Reinforced Masonry', description: 'Unlocks Reinforced Wall Plates forge order — +4 barricade per wall segment', cost: { wood: 100, stone: 90, food: 0, gold: 110, iron: 0 }, unlocked: false, researched: false, prerequisites: ['defense_5', 'defense_1'], effects: [], icon: '🧱', tier: 4, forgeUnlockNotify: true },
    { id: 'defense_8', type: ResearchType.Defense, name: 'Iron Swords', description: 'Unlocks iron sword forge order — stronger militia than spears · better counter-attacks vs predators', cost: { wood: 95, stone: 70, food: 0, gold: 130, iron: 0 }, unlocked: false, researched: false, prerequisites: ['defense_4', 'defense_6'], effects: [{ target: 'counter_attack', add: 0.55 }, { target: 'hunt_food', multiplier: 1.15 }], icon: '🗡️', tier: 5, forgeUnlockNotify: true },
    { id: 'defense_9', type: ResearchType.Defense, name: 'Scale Mail', description: 'Unlocks scale mail forge order — heavy armor for settlers · block most predator kills', cost: { wood: 85, stone: 100, food: 0, gold: 140, iron: 0 }, unlocked: false, researched: false, prerequisites: ['defense_5', 'defense_7'], effects: [{ target: 'predator_block', add: 0.72 }, { target: 'flee_speed', multiplier: 1.15 }], icon: '🦺', tier: 5, forgeUnlockNotify: true },
    { id: 'defense_10', type: ResearchType.Defense, name: 'Bastion Towers', description: 'Unlocks tower ballistae forge order — watchtowers add far more barricade strength', cost: { wood: 110, stone: 120, food: 0, gold: 150, iron: 0 }, unlocked: false, researched: false, prerequisites: ['defense_7', 'defense_1'], effects: [], icon: '🏰', tier: 5, forgeUnlockNotify: true },
  ];
}

export const TerrainType = {
  DeepWater: 'deepWater',
  ShallowWater: 'shallowWater',
  River: 'river',
  RiverBank: 'riverBank',
  Beach: 'beach',
  Desert: 'desert',
  Grassland: 'grassland',
  Forest: 'forest',
  DarkForest: 'darkForest',
  Hills: 'hills',
  Mountains: 'mountains',
  Rocky: 'rocky',
  Snow: 'snow',
} as const;
export type TerrainType = (typeof TerrainType)[keyof typeof TerrainType];

export interface TerrainTile {
  /** Persistent construction-ready soil tile; rendered with ground_soil.PNG. */
  reinforced?: boolean;
  type: TerrainType;
  elevation: number;
  moisture: number;
  variation: number;
}

export const MapPreset = {
  Arabia: 'arabia',
  BlackForest: 'black_forest',
  Coastal: 'coastal',
  Islands: 'islands',
  Highland: 'highland',
  Scandinavia: 'scandinavia',
  Meadows: 'meadows',
  Oasis: 'oasis',
  Rivers: 'rivers',
  Continental: 'continental',
} as const;
export type MapPreset = (typeof MapPreset)[keyof typeof MapPreset];

export const MapSize = {
  Medium: 'medium',
  Large: 'large',
  Huge: 'huge',
} as const;
export type MapSize = (typeof MapSize)[keyof typeof MapSize];

export const MAP_SIZE_DIMENSIONS: Record<MapSize, { width: number; height: number }> = {
  [MapSize.Medium]: { width: 2560, height: 1920 },
  [MapSize.Large]: { width: 4096, height: 3072 },
  [MapSize.Huge]: { width: 6144, height: 4608 },
};

export interface TerrainDecoration {
  x: number;
  y: number;
  type: import('./terrain/biomes').SpriteType;
  scale: number;
  variant: number;
  flipX: boolean;
  /** Per-prop brightness offset, −1…1 (0 = untinted). */
  tint?: number;
}

export interface WorldMap {
  width: number;
  height: number;
  seed: number;
  rivers: { x: number; y: number }[][];
  preset: MapPreset;
  size: MapSize;
  /** Sparse per-tile overrides (camp/forest clearing) — key = y*width+x. */
  overrides?: Map<number, TerrainTile>;
  /**
   * Tile changes since the last delta extraction, keyed by `y*width+x` so repeated writes to one tile
   * coalesce; runtime only, never saved.
   */
  pendingTerrainPatches?: Map<number, { tx: number; ty: number; tile: TerrainTile }>;
  /** World-pixel camp clearing location, on buildable land nearest the map centre. */
  campSite?: { x: number; y: number };
  /** Teraforge continuous fields (L2). */
  cols?: number;
  rows?: number;
  /** 0–1 per L2 cell (16 px). */
  elevation?: Float32Array;
  moisture?: Float32Array;
  /**
   * 0–1 per L2 cell, latitude-parameterized: warmest along the middle row, cooling toward both
   * edges, so its readers place biome zones by position.
   */
  temperature?: Float32Array;
  /** 15-biome index per L2 cell (see `terrain/biomes.ts` BIOME_IDS order). */
  terrain?: Uint8Array;
  /**
   * Fine water-coverage field on its own lattice (`WATER_CELL`, 16 px) and `waterCols` ×
   * `waterRows`: at the 16 px L2 resolution a coastline would be a staircase.
   */
  riverDist?: Float32Array;
  waterCols?: number;
  waterRows?: number;
  /** L0 path grid (10px): 0=walkable, 1=water, 2=blocked. */
  pathGrid?: Uint8Array;
  pCols?: number;
  pRows?: number;
  /** L1 build grid (20px): 0=buildable, 1=water, 2=hard, 3=blocked. */
  buildGrid?: Uint8Array;
  bCols?: number;
  bRows?: number;
  /** Waterfalls — auto-detected where rivers meet steep drops (world px). */
  waterfalls?: { x: number; y: number; w: number; drop: number }[];
  /** Biome coverage fractions + the buildable-cell ratio (`__buildable`). */
  stats?: Record<string, number>;
  /** Effective sea level + moisture bias the generator used (feeds the per-pixel renderer). */
  seaLevel?: number;
  moistureBias?: number;
  /**
   * The noise seed this ground was generated from; a compact save regenerates its whole valley from
   * seed/preset/size, so the resolved seed travels with it.
   */
  terrainSeed?: number;
  /** Versioned procedural recipes keep compact saves visually identical across upgrades. */
  generationVersion?: 1 | 2 | 3 | 4;
  /**
   * Per-map biome cuts for the moisture field, derived from that map's own distribution: a fixed cut
   * paints an arid map entirely grassland and a wet one entirely canopy. Defaults live in `terrainGrid`.
   */
  moistureForestThreshold?: number;
  moistureDarkForestThreshold?: number;
  /** L3 decor — Teraforge biome-density-driven ground props (trees excluded, kept as entities). */
  decorations?: TerrainDecoration[];
}

export const GRID_SIZE = 20;
/**
 * The world's L0 tile edge (px) — one tile the renderer, pathfinder, placement, saves and generator
 * all project onto. Named for that grid, not the generator's 16 px biome cell.
 */
export const PATH_CELL = 10;

export function snapToGrid(value: number, gridSize: number = GRID_SIZE): number {
  return Math.round(value / gridSize) * gridSize;
}


export const WEREWOLF_CURSE_LINES = [
  (name: string) => `${name} was touched by the full moon. They seem fine… for now.`,
  (name: string) => `${name} now bears the Moon Howler curse. Keep them home on full moons.`,
  (name: string) => `${name} heard the moon call once. It remembered their address.`,
  (name: string) => `The valley whispers that ${name} won't stay human on full moons.`,
] as const;

export const WEREWOLF_TRANSFORM_LINES = [
  (name: string) => `Full moon rise — ${name} is abroad and hungry.`,
  (name: string) => `${name} shed their boots. The village should lock its doors.`,
  (name: string) => `${name} is no longer asking permission to hunt.`,
  (name: string) => `Moonlight took ${name}. Pray they don't find the lane.`,
] as const;

export const WEREWOLF_ATTACK_LINES = [
  (wolf: string, victim: string) => `${wolf} tore into ${victim} beneath the full moon.`,
  (wolf: string, victim: string) => `${victim} didn't outrun ${wolf}. The night won.`,
  (wolf: string, victim: string) => `${wolf} left the village mourning ${victim}.`,
] as const;

export const WEREWOLF_CURE_LINES = [
  'The Church lifted the curse. Trousers restored, teeth filed down.',
  'Sermon held. The Moon Howler curse is broken.',
  'Holy water, hymn #3, and a stern look — cured.',
  'They woke human again. The moon will have to try harder.',
] as const;

export const WEREWOLF_HOWL_LINES = [
  'AWOO!',
  'Run!',
  'Mine!',
  'Hungry!',
  'Closer…',
  'No escape!',
] as const;

// Corrected: taming lines reflect companionship and taming, not Church exorcisms
export const WEREWOLF_TAME_LINES = [
  'The beast accepts your offering. A fearsome guardian now patrols the village.',
  'Tamed with venison and patience. The beast now answers your call.',
  'A low growl softened into a loyal companion.',
  'Fangs lowered and a pact formed. The wild beast has joined your settlement.',
] as const;

export interface WeatherConfig {
  label: string;
  emoji: string;
  color: string;
  particleCount: number;
  overlayAlpha: number;
}

export const WEATHER_CONFIGS: Record<WeatherType, WeatherConfig> = {
  [WeatherType.Clear]: { label: 'Clear', emoji: '', color: '', particleCount: 0, overlayAlpha: 0 },
  [WeatherType.Rain]: { label: 'Rain', emoji: '🌧️', color: '#a8c4e0', particleCount: 140, overlayAlpha: 0.08 },
  [WeatherType.Snow]: { label: 'Snow', emoji: '❄️', color: '#f0f4f8', particleCount: 90, overlayAlpha: 0.06 },
  [WeatherType.Storm]: { label: 'Storm', emoji: '⛈️', color: '#b0c4d8', particleCount: 180, overlayAlpha: 0.12 },
  [WeatherType.Fog]: { label: 'Fog', emoji: '🌫️', color: '#d1d5db', particleCount: 0, overlayAlpha: 0.28 },
  [WeatherType.Drought]: { label: 'Drought', emoji: '🌵', color: '#92400e', particleCount: 0, overlayAlpha: 0.1 },
};
