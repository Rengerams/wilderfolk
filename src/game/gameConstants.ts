
export const Social = {
  CLASS_LADDER_WEIGHTS: [26, 21, 16, 12, 9, 7, 5, 2.5, 1.2, 0.3],
} as const;

/**
 * Affair tryst tuning (owner: `simulation/humanRelationships.ts`, hourly eligible-contact cadence).
 * The base chance is per eligible pair; only establishment can produce a scandal.
 */
export const Relationship = {
  COURTSHIP_MIN_STAMINA: 21.6,
  AFFAIR_MIN_STAMINA: 18,
  MARRIED_CONCEPTION_MIN_STAMINA: 27,
  YOUTH_CONCEPTION_PARTNER_MIN_STAMINA: 21.6,
  AFFAIR_CONCEPTION_MIN_STAMINA: 23.4,
  AFFAIR_MIN_AGE: 18,
  AFFAIR_HOURLY_TRYST_CHANCE_WITH_CHURCH: 0.07,
  AFFAIR_HOURLY_TRYST_CHANCE_NO_CHURCH: 0.1,
  AFFAIR_CHURCH_FLOOR_FACTOR: 0.72,
  COURTSHIP_BASE_RATE_PER_HOUR: 4,
  COURTSHIP_WORK_RATE_FACTOR: 0.15,
  COURTSHIP_COOLDOWN_DAYS: 1,
  AFFAIR_FESTIVAL_MULTIPLIER: 1.4,
  AFFAIR_COHABIT_MULTIPLIER: 1.55,
  AFFAIR_PROGRESS_BUMP_MIN: 16,
  AFFAIR_PROGRESS_BUMP_SPAN: 12,
  AFFAIR_PROGRESS_MAX: 100,
  SCANDAL_RUMOR_FEUD_SCORE: 20,
} as const;

export const Time = {
  TICKS_PER_HOUR: 12,
  HOURS_PER_DAY: 24,
  DAYS_PER_YEAR: 360,
  DAYS_PER_SEASON: 90,
} as const;

// Convenience top-level exports for common calendar math
export const HOURS_PER_DAY = Time.HOURS_PER_DAY;


export const Human = {
  DAILY_FOOD_CONSUMPTION: 3,
  MEAL_CHECK_INTERVAL_HOURS: 4,
  HUNGER_MEAL_THRESHOLD: 0.9,
  MEAL_ENERGY_RESTORE: 65,
} as const;

export const Immigration = {
  ADULT_AGE_MIN: 18,
  ADULT_AGE_MAX: 65,
  YOUTH_AGE_MIN: 12,
  YOUTH_AGE_MAX: 17,
  LONE_YOUTH_CHANCE: 0.1,
  COUPLE_CHANCE: 0.12,
  PREGNANT_WIFE_CHANCE: 0.4,
  FAMILY_WITH_CHILD_CHANCE: 0.6,
  CHILD_AGE_MIN: 0,
  CHILD_AGE_MAX: 11,
  FAMILY_MAX_CHILDREN: 2,
} as const;


export const SCHOOL_MIN_AGE = 6;
/** Shared between classroom capacity and workforce demand. */
export const SCHOOL_CHILDREN_PER_TEACHER = 10;


export const Animal = {
  FOOD_RATIO_OF_HUMAN: 0.15,
} as const;


export const Prison = {
 
  ESCAPE_CHANCE_PER_UNGUARDED_HOUR: 0.05,
} as const;

export const ValleyEcology = {
  ENABLED: true,
} as const;


export const Famine = {
  // The nutrition threshold for famine desperation is owned by HUMAN_NEEDS.
  /** Daily chance (per desperate settler) of attempting a foot-bite while stores are empty. */
  BITE_ATTEMPT_CHANCE: 0.15,
  /** Given an attempt, chance it actually lands (still comedy, still no harm). */
  BITE_SUCCESS_CHANCE: 0.4,
  /** Friendship lost when the attempt misses (victim is not amused). */
  BITE_FRIENDSHIP_HIT_MISS: 8,
  /** Friendship lost when the bite actually lands (victim is NOT amused). */
  BITE_FRIENDSHIP_HIT_SUCCESS: 16,
  /** Feud score the bitten settler opens against the biter when the bite lands. */
  BITE_FEUD_AMOUNT: 20,
} as const;

/**
 * In-app virtual player ("auto-play") tuning. The bot (`virtualPlayer.ts`) only proposes
 * one real `WorkerCommand` per in-game hour through the player's own command door.
 */
export const VirtualPlayer = {
  /**
   * 2 = build a food producer once stores drop below two days of settler need
   * (`settlers × Human.DAILY_FOOD_CONSUMPTION`).
   */
  FOOD_BUFFER_DAYS: 2,
  /**
   * 8 = footprint-sized rings the placement search walks outward from the camp
   * centre before giving up.
   */
  PLACEMENT_SEARCH_RINGS: 8,
  /**
   * 0.8 = only a building below 80% health is worth a repair hour; anything
   * healthier is not damage a human would stop the colony for.
   */
  REPAIR_HEALTH_RATIO: 0.8,
  /**
   * 80 = below this treasury the Mine switches to the gold seam; above it, iron
   * so it can pay for actions that replenish the production chain.
   */
  MINE_GOLD_TREASURY_GOLD: 80,
  /**
   * 9 = the in-game morning hour the bot may recruit a settler, so recruitment
   * can happen at most once a day instead of every hour.
   */
  RECRUIT_SETTLER_HOUR: 9,
  /** 2 = spare assignable beds the colony must have before buying a settler. */
  RECRUIT_MIN_OPEN_BEDS: 2,
  /**
   * 5 = days of settler food need kept in store before an optional spend
   * (recruiting, taming, a rival gift, or a peace treaty).
   */
  RECRUIT_FOOD_RESERVE_DAYS: 5,
  /**
   * 6 = days of settler food need above which spare food is sold to visitors.
   * Higher than `RECRUIT_FOOD_RESERVE_DAYS` so buying and selling cannot alternate hourly.
   */
  FOOD_SURPLUS_DAYS: 6,
  /** 5 = days of settler food need kept in store before taming a wild animal. */
  TAME_FOOD_RESERVE_DAYS: 5,
  /** 4 = days of settler food need kept in store before spending on a rival. */
  RIVAL_FOOD_RESERVE_DAYS: 4,
  /**
   * 3 = march provisions the colony must hold three times over before it raids,
   * so a war-band never leaves the village short of food.
   */
  RAID_FOOD_SURPLUS_MULT: 3,
  /** 5 = days of settler food need kept in store before welcoming a refugee camp. */
  REFUGEE_FOOD_RESERVE_DAYS: 5,
  /** 2 = spare assignable beds a refugee camp needs before it is welcomed. */
  REFUGEE_MIN_OPEN_BEDS: 2,
  /**
   * 260 = world pixels (roughly a dozen tiles) a production building must stand from the
   * village centre before the bot considers a road worth laying.
   */
  ROAD_MIN_LINK_DISTANCE: 260,
  /**
   * 120 = a road this close to a building already serves it, so the bot links a
   * different building instead.
   */
  ROAD_LINK_MAX_DISTANCE: 120,
  /**
   * 200 = wood kept back before paving: roads are a luxury, never a reason to
   * starve the builder's shelf.
   */
  ROAD_MIN_WOOD: 200,
  /**
   * 12 = road tiles one act may lay, so a single proposal stays a short chain the
   * player can watch appear.
   */
  ROAD_MAX_SEGMENTS_PER_ACT: 12,
  /**
   * 4000 = A* node budget for the road corridor, bounded so the decision stays
   * cheap on a big map.
   */
  ROAD_PATH_MAX_NODES: 4000,
  /**
   * 10 = settlers the colony must reach before the bot spends a building hour on a
   * community service (well, tavern, church, workshop, storage); before that a camp needs basics.
   */
  COMMUNITY_MIN_SETTLERS: 10,
  /**
   * 3 = days of settler food need kept in store before the bot spends an hour on a
   * community service; stricter than `FOOD_BUFFER_DAYS` because a service is optional.
   */
  COMMUNITY_FOOD_RESERVE_DAYS: 3,
  /**
   * 3 = days of settler food need kept in store before the bot upgrades a completed
   * building. Nothing may raise a level out of the colony's lunch.
   */
  UPGRADE_FOOD_RESERVE_DAYS: 3,
  /**
   * 2 = the wood, stone and gold multiple of an upgrade's own price the colony must hold
   * before the bot pays it, so an upgrade never blocks the next house or farm.
   */
  UPGRADE_COST_RESERVE_MULT: 2,
  /**
   * 60 = the ecosystem-health line below which the ground needs help, so a Wildlife Preserve
   * is worth an hour. The same 0–100 scale the Nature window and the leader's score read.
   */
  ECOLOGY_HEALTHY_THRESHOLD: 60,
  /**
   * 2 = spare assignable beds the bot keeps in hand while the village is still small — the same
   * bar `RECRUIT_MIN_OPEN_BEDS` and `REFUGEE_MIN_OPEN_BEDS` already use for "there is room".
   */
  SPARE_BED_FLOOR: 2,
  /**
   * 0.25 = spare assignable beds kept at a quarter of the adult population, so a growing village
   * raises the next House before the first settler is homeless rather than after.
   */
  SPARE_BED_RATIO: 0.25,
  /** 5 = mouths one staffed Farm feeds at the measured yield (~11/day), not the nominal 22/day. */
  SETTLERS_PER_FOOD_PRODUCER: 5,
  /** 4 = break-even mouths per Farm when measured production is inadequate; no safety margin. */
  DEFICIT_SETTLERS_PER_FOOD_PRODUCER: 4,
  /** Ignore daily food swings under 5% until a three-day history confirms them. */
  FOOD_DEFICIT_TOLERANCE_RATIO: 0.05,
  /**
   * 12 = adults per potential wood, stone or iron producer; a stock-gated planning ceiling, not a yield.
   */
  SETTLERS_PER_INDUSTRY_PRODUCER: 12,
  /** 85% = material storage pressure; suppress speculative producers and permit storage expansion. */
  INDUSTRY_STORAGE_PRESSURE_RATIO: 0.85,
  /** Keep at most three low-stock floors per planned producer before deferring speculative expansion. */
  INDUSTRY_AHEAD_STOCK_MULTIPLIER: 3,
} as const;

/** The one playback-speed ladder a save may carry and the UI offers; both sides import this list. */
export const PLAYABLE_SPEEDS = [0.5, 1, 2, 3, 5, 10] as const;