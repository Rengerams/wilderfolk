import type { Entity, WorldState } from './gameTypes';
import type { BondCensus } from './bondTypes';
import { combinePairFactors, evaluateAptitudeInfluence } from './personality/traitEvaluation';
import { logEvent } from './eventLog';
import { playerHumansFrom } from './playerHuman';
import { getSimRng } from './simRng';
import { adjustHumanStamina } from './simulation/humanPhysiology';
import { RELATIONSHIP_REVISION, bumpRevision } from './entityRevision';

/** True while the settler is in an active marriage: `'married'`, or `'expecting'` for a pregnancy. */
export function isMarriedOrExpecting(entity: Pick<Entity, 'relationshipStatus' | 'partnerId'>): boolean {
  return entity.relationshipStatus === 'married' || (entity.relationshipStatus === 'expecting' && entity.partnerId != null);
}

/** A living pair with reciprocal active marriage links; legacy expecting remains read-compatible. */
export function isMutualMarriage(a: Entity, b: Entity | undefined): b is Entity {
  return !!b && a.alive && b.alive && a.id !== b.id
    && a.partnerId === b.id && b.partnerId === a.id
    && isMarriedOrExpecting(a) && isMarriedOrExpecting(b);
}

 const FRIEND_PREFIX = 'friend_';
const FEUD_PREFIX = 'feud_';

const RELATIONSHIP_RNG_OWNER = 'relationships';

export const FRIEND_CLOSE_THRESHOLD = 60;

const RELATIONSHIP_KINDS = {
  friend: { field: 'friendships', prefix: FRIEND_PREFIX },
  feud: { field: 'feuds', prefix: FEUD_PREFIX },
} as const;

export type RelationshipKind = keyof typeof RELATIONSHIP_KINDS;

const relationshipKey = (kind: RelationshipKind, id: number): string =>
  `${RELATIONSHIP_KINDS[kind].prefix}${id}`;

const hasOwn = (obj: object, key: string) => Object.prototype.hasOwnProperty.call(obj, key);

const GROUP_SAMPLE_SIZE = 40;

const FEUD_ROLL_BUDGET = 20_000;

const MAX_LIVE_FEUDS_PER_SETTLER = 3;

export const MAX_CLOSE_FRIENDS_PER_SETTLER = 6;

const FRIENDSHIP_GROUP_BUMP = 0.6;
const FRIENDSHIP_CHILDHOOD_BUMP = 0.3;
export const FRIENDSHIP_DECAY_PER_DAY = 0.1;

const FEUD_DECAY_PER_DAY = 0.4;
const FEUD_STAMINA_DRAIN = 0.03;
const FEUD_BREWING_THRESHOLD = 30;

/** Baseline daily feud chance for one pair before the two settler conflict modifiers. */
const PAIR_CONFLICT_FEUD_CHANCE_PER_DAY = 0.000005;
const INCOMPATIBLE_PAIR_FEUD_AMOUNT = 30;

function tradeOf(e: Entity): Entity['job'] | null {
  return e.job ?? null;
}

function sharesContext(a: Entity, b: Entity): boolean {
  if (a.residenceBuildingId != null && a.residenceBuildingId === b.residenceBuildingId) return true;
  if (a.workerBuildingId != null && a.workerBuildingId === b.workerBuildingId) return true;
  const trade = tradeOf(a);
  if (trade != null && trade === tradeOf(b)) return true;
  if (a.childhoodFriendsIds?.includes(b.id) || b.childhoodFriendsIds?.includes(a.id)) return true;
  return false;
}

function sampleGroup(group: Entity[], rng: () => number): Entity[] {
  if (group.length <= GROUP_SAMPLE_SIZE) return group;
  const offset = Math.floor(rng() * group.length);
  const out = new Array<Entity>(GROUP_SAMPLE_SIZE);
  for (let k = 0; k < GROUP_SAMPLE_SIZE; k++) out[k] = group[(offset + k) % group.length];
  return out;
}

function pushToGroup<K>(groups: Map<K, Entity[]>, key: K, e: Entity): void {
  const arr = groups.get(key);
  if (arr) arr.push(e);
  else groups.set(key, [e]);
}

/** One relationship entry for the read-only inspector projection. */
interface SocialBondEntry {
  id: number;
  score: number;
  /** True when the score has reached the shared close-friend threshold. */
  close: boolean;
}

export interface SocialBondSummary {
  friends: SocialBondEntry[];
  feuds: SocialBondEntry[];
  closeFriends: number;
  activeFeuds: number;
}

/** Parse one relationship map into display entries; invalid ids and non-positive scores are ignored. */
function collectSocialBondEntries(
  map: Record<string, number> | undefined,
  prefix: string,
): SocialBondEntry[] {
  const entries: SocialBondEntry[] = [];
  for (const [key, value] of Object.entries(map ?? {})) {
    if (!key.startsWith(prefix) || !Number.isFinite(value) || value <= 0) continue;
    const id = Number(key.slice(prefix.length));
    if (!Number.isSafeInteger(id) || id <= 0) continue;
    entries.push({
      id,
      score: Math.min(100, value),
      close: prefix === FRIEND_PREFIX && value >= FRIEND_CLOSE_THRESHOLD,
    });
  }
  entries.sort((a, b) => b.score - a.score || a.id - b.id);
  return entries;
}

/** Read-only social summary for one settler; the inspector never re-derives relationship scores. */
export function summarizeSocialBonds(entity: Entity): SocialBondSummary {
  const friends = collectSocialBondEntries(entity.friendships, FRIEND_PREFIX);
  const feuds = collectSocialBondEntries(entity.feuds, FEUD_PREFIX);
  return {
    friends,
    feuds,
    closeFriends: friends.filter((entry) => entry.close).length,
    activeFeuds: feuds.length,
  };
}

/** One settler's score toward another in the given relationship kind; 0 when unrecorded. */
export function relationshipScore(e: Entity, otherId: number, kind: RelationshipKind): number {
  return e[RELATIONSHIP_KINDS[kind].field]?.[relationshipKey(kind, otherId)] ?? 0;
}

function hurtFriendshipRecord(entity: Entity, key: string, amount: number): void {
  const next = writableFriendships(entity);
  next[key] = Math.max(0, (next[key] ?? 0) - amount);
}

export function hurtFriendship(a: Entity, b: Entity, amount: number): void {
  if (a.id === b.id || amount <= 0) return;
  hurtFriendshipRecord(a, relationshipKey('friend', b.id), amount);
  hurtFriendshipRecord(b, relationshipKey('friend', a.id), amount);
}

/** Replace a record before an in-place edit, so the rollback snapshot keeps the old object. */
function writableFriendships(entity: Entity): Record<string, number> {
  const next = { ...(entity.friendships ?? {}) };
  entity.friendships = next;
  bumpRevision(entity, RELATIONSHIP_REVISION);
  return next;
}

function writableFeuds(entity: Entity): Record<string, number> {
  const next = { ...(entity.feuds ?? {}) };
  entity.feuds = next;
  bumpRevision(entity, RELATIONSHIP_REVISION);
  return next;
}

function writableFeudPeaks(entity: Entity): Record<string, number> {
  const next = { ...(entity.feudPeaks ?? {}) };
  entity.feudPeaks = next;
  bumpRevision(entity, RELATIONSHIP_REVISION);
  return next;
}

export function friendCount(e: Entity): number {
  if (!e.friendships) return 0;
  let count = 0;
  for (const val of Object.values(e.friendships)) {
    if (val >= FRIEND_CLOSE_THRESHOLD) count++;
  }
  return count;
}

/** Keep only the strongest MAX close bonds per settler; legacy saves can carry more than the cap. */
export function clampCloseFriendships(people: Entity[]): void {
  for (const person of people) {
    const friendships = person.friendships;
    if (!friendships) continue;
    let closeCount = 0;
    for (const key in friendships) {
      if (key.startsWith(FRIEND_PREFIX) && friendships[key] >= FRIEND_CLOSE_THRESHOLD) closeCount++;
    }
    if (closeCount <= MAX_CLOSE_FRIENDS_PER_SETTLER) continue;
    const close = Object.entries(friendships)
      .filter(([key, value]) => key.startsWith(FRIEND_PREFIX) && value >= FRIEND_CLOSE_THRESHOLD)
      .sort((a, b) => b[1] - a[1]);
    for (const [key, value] of close.slice(MAX_CLOSE_FRIENDS_PER_SETTLER)) {
      const next = writableFriendships(person);
      next[key] = Math.min(value, FRIEND_CLOSE_THRESHOLD - 1);
    }
  }
}

/** Repair close bonds in imported/legacy state without changing weaker acquaintances.
 * Strongest mutual friendships take priority; ties use stable settler IDs.
 */
export function reconcileCloseFriendships(people: Entity[]): void {
  const byId = new Map(people.map(person => [person.id, person]));
  const edges: Array<{ a: Entity; b: Entity; strength: number }> = [];
  for (const a of people) {
    for (const [key, value] of Object.entries(a.friendships ?? {})) {
      if (!key.startsWith(FRIEND_PREFIX) || !Number.isFinite(value) || value < FRIEND_CLOSE_THRESHOLD) continue;
      const otherId = Number(key.slice(FRIEND_PREFIX.length));
      const b = byId.get(otherId);
      if (!b || b.id <= a.id) continue;
      const reverse = relationshipScore(b, a.id, 'friend');
      if (reverse < FRIEND_CLOSE_THRESHOLD) continue;
      edges.push({ a, b, strength: Math.min(value, reverse) });
    }
  }
  edges.sort((x, y) => y.strength - x.strength || x.a.id - y.a.id || x.b.id - y.b.id);
  const accepted = new Map<number, number>();
  const originallyMutual = new Set(edges.map(({ a, b }) => `${a.id}|${b.id}`));
  const retained = new Set<string>();
  for (const { a, b } of edges) {
    if ((accepted.get(a.id) ?? 0) >= MAX_CLOSE_FRIENDS_PER_SETTLER ||
        (accepted.get(b.id) ?? 0) >= MAX_CLOSE_FRIENDS_PER_SETTLER) continue;
    accepted.set(a.id, (accepted.get(a.id) ?? 0) + 1);
    accepted.set(b.id, (accepted.get(b.id) ?? 0) + 1);
    retained.add(`${a.id}|${b.id}`);
  }
  for (const a of people) {
    let closeCount = friendCount(a);
    for (const [key, value] of Object.entries(a.friendships ?? {})) {
      if (!key.startsWith(FRIEND_PREFIX) || value < FRIEND_CLOSE_THRESHOLD) continue;
      const otherId = Number(key.slice(FRIEND_PREFIX.length));
      const b = byId.get(otherId);
      if (!b || b.id === a.id) {
        if (b?.id === a.id) {
          const next = writableFriendships(a);
          delete next[key];
          closeCount -= 1;
        }
        continue;
      }
      const pair = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
      if (retained.has(pair)) continue;
      // A one-way imported bond below the ceiling is still a valid recorded friendship; only demote
      // excess close bonds. The normal daily pass removes links to people who have died.
      if (!originallyMutual.has(pair) && closeCount < MAX_CLOSE_FRIENDS_PER_SETTLER) continue;
      // Drop just below the close-friend threshold, preserving acquaintance history.
      const next = writableFriendships(a);
      next[key] = Math.min(value, FRIEND_CLOSE_THRESHOLD - 1);
      closeCount -= 1;
    }
  }
}

export function bondCensus(people: Entity[]): BondCensus {
  let closeBonds = 0;
  let withFriend = 0;
  for (const p of people) {
    let mine = 0;
    const friendships = p.friendships;
    if (friendships) {
      for (const key in friendships) {
        if (!hasOwn(friendships, key)) continue;
        if (friendships[key] < FRIEND_CLOSE_THRESHOLD) continue;
        mine += 1;
        const otherId = Number(key.substring(FRIEND_PREFIX.length));
        if (p.id < otherId) closeBonds += 1;
      }
    }
    if (mine > 0) withFriend += 1;
  }
  return { closeBonds, withFriend, isolated: people.length - withFriend };
}

function activeFeudCount(e: Entity): number {
  if (!e.feuds) return 0;
  let count = 0;
  for (const val of Object.values(e.feuds)) {
    if (val > 0) count++;
  }
  return count;
}

export function advanceSocialRelationships(
  state: WorldState,
  allAlive: Entity[],
  peopleForPass?: Entity[],
  rng: () => number = getSimRng(RELATIONSHIP_RNG_OWNER),
): void {
  const people = peopleForPass ?? playerHumansFrom(allAlive);
  if (people.length < 2) return;
  reconcileCloseFriendships(people);

  const byId = new Map(people.map((e) => [e.id, e]));
  const aliveIds = new Set(allAlive.map((e) => e.id));

  const residenceGroups = new Map<number, Entity[]>();
  const workplaceGroups = new Map<number, Entity[]>();
  const jobGroups = new Map<string, Entity[]>();
  for (const p of people) {
    if (p.residenceBuildingId != null) pushToGroup(residenceGroups, p.residenceBuildingId, p);
    if (p.workerBuildingId != null) pushToGroup(workplaceGroups, p.workerBuildingId, p);
    const trade = tradeOf(p);
    if (trade != null) pushToGroup(jobGroups, trade, p);
  }

  const pairKey = (a: number, b: number) => (a < b ? `${a}|${b}` : `${b}|${a}`);

  const bumpedPairs = new Set<string>();
  const feudRolledPairs = new Set<string>();
  let feudRollsLeft = FEUD_ROLL_BUDGET;

  /** One copy-on-write clone per settler per pass; a replaced map is re-cloned on demand. */
  const bumpedFriendships = new Map<Entity, Record<string, number>>();
  const writableForBump = (entity: Entity): Record<string, number> => {
    let map = bumpedFriendships.get(entity);
    if (!map || map !== entity.friendships) {
      map = writableFriendships(entity);
      bumpedFriendships.set(entity, map);
    }
    return map;
  };

  const liveFeudsById = new Map<number, number>();
  const closeFriendsById = new Map<number, number>();
  for (const p of people) {
    const feuds = activeFeudCount(p);
    if (feuds > 0) liveFeudsById.set(p.id, feuds);
    const friends = friendCount(p);
    if (friends > 0) closeFriendsById.set(p.id, friends);
  }

  const bumpFriendship = (a: Entity, b: Entity, amt: number) => {
    if (a.id === b.id) return;
    const key = pairKey(a.id, b.id);
    if (bumpedPairs.has(key)) return;
    bumpedPairs.add(key);

    if (relationshipScore(a, b.id, 'feud') > 0) return;

    const before = relationshipScore(a, b.id, 'friend');
    const pairFactor = combinePairFactors(
      evaluateAptitudeInfluence(a, 'friendship').factor,
      evaluateAptitudeInfluence(b, 'friendship').factor,
    );
    const next = Math.min(100, before + amt * pairFactor);
    if (before < FRIEND_CLOSE_THRESHOLD && next >= FRIEND_CLOSE_THRESHOLD) {
      if ((closeFriendsById.get(a.id) ?? 0) >= MAX_CLOSE_FRIENDS_PER_SETTLER) return;
      if ((closeFriendsById.get(b.id) ?? 0) >= MAX_CLOSE_FRIENDS_PER_SETTLER) return;
      closeFriendsById.set(a.id, (closeFriendsById.get(a.id) ?? 0) + 1);
      closeFriendsById.set(b.id, (closeFriendsById.get(b.id) ?? 0) + 1);
      // Only the first crossing is announced: friendship growth should be legible to the player.
      logEvent(state, 'event', `${a.name ?? 'A settler'} and ${b.name ?? 'another settler'} became close friends`);
    }

    const aFriendships = writableForBump(a);
    const bFriendships = writableForBump(b);
    aFriendships[relationshipKey('friend', b.id)] = next;
    bFriendships[relationshipKey('friend', a.id)] = next;
  };

  const driftIntoFeud = (a: Entity, b: Entity) => {
    if (a.id === b.id || feudRollsLeft <= 0) return;
    const key = pairKey(a.id, b.id);
    if (feudRolledPairs.has(key)) return;
    feudRolledPairs.add(key);
    feudRollsLeft--;

    if (relationshipScore(a, b.id, 'feud') > 0) return;
    if ((liveFeudsById.get(a.id) ?? 0) >= MAX_LIVE_FEUDS_PER_SETTLER) return;
    if ((liveFeudsById.get(b.id) ?? 0) >= MAX_LIVE_FEUDS_PER_SETTLER) return;

    const pairFactor = combinePairFactors(
      evaluateAptitudeInfluence(a, 'conflict').factor,
      evaluateAptitudeInfluence(b, 'conflict').factor,
    );
    // Below average friction never drifts into a feud; above it, the same factor scales the roll.
    if (pairFactor <= 1) return;
    if (rng() >= PAIR_CONFLICT_FEUD_CHANCE_PER_DAY * pairFactor) return;

    startFeud(state, a, b, INCOMPATIBLE_PAIR_FEUD_AMOUNT);
    liveFeudsById.set(a.id, (liveFeudsById.get(a.id) ?? 0) + 1);
    liveFeudsById.set(b.id, (liveFeudsById.get(b.id) ?? 0) + 1);
  };

  for (const group of [...residenceGroups.values(), ...workplaceGroups.values(), ...jobGroups.values()]) {
    if (group.length < 2) continue;
    const sample = sampleGroup(group, rng);
    for (let i = 0; i < sample.length; i++) {
      for (let j = i + 1; j < sample.length; j++) {
        bumpFriendship(sample[i], sample[j], FRIENDSHIP_GROUP_BUMP);
        driftIntoFeud(sample[i], sample[j]);
      }
    }
  }

  for (const p of people) {
    for (const fId of p.childhoodFriendsIds ?? []) {
      const f = byId.get(fId);
      if (f) bumpFriendship(p, f, FRIENDSHIP_CHILDHOOD_BUMP);
    }
  }

  /** One copy-on-write clone per settler and field per pass; a replaced map re-clones. */
  type RelationshipField = 'friendships' | 'feuds' | 'feudPeaks';
  const decayMaps = new Map<Entity, Partial<Record<RelationshipField, Record<string, number>>>>();
  const mapForDecay = (entity: Entity, field: RelationshipField): Record<string, number> => {
    let entry = decayMaps.get(entity);
    if (!entry) {
      entry = {};
      decayMaps.set(entity, entry);
    }
    let map = entry[field];
    if (!map || map !== entity[field]) {
      map = field === 'friendships'
        ? writableFriendships(entity)
        : field === 'feuds'
          ? writableFeuds(entity)
          : writableFeudPeaks(entity);
      entry[field] = map;
    }
    return map;
  };

  for (const p of people) {
    const feuds = p.feuds;
    if (!feuds) continue;

    for (const key in feuds) {
      if (!hasOwn(feuds, key)) continue;
      const otherId = Number(key.substring(FEUD_PREFIX.length));
      if (Number.isNaN(otherId)) continue;

      const other = byId.get(otherId);
      if (!other) {
        if (!aliveIds.has(otherId)) {
          delete mapForDecay(p, 'feuds')[key];
          if (p.feudPeaks) delete mapForDecay(p, 'feudPeaks')[key];
        }
        continue;
      }

      const otherKey = relationshipKey('feud', p.id);

      if (p.id > otherId) {
        if (!other.feuds || !hasOwn(other.feuds, otherKey)) {
          mapForDecay(other, 'feuds')[otherKey] = feuds[key];
        }
        continue;
      }

      const reconciliationFactor = combinePairFactors(
        evaluateAptitudeInfluence(p, 'reconciliation').factor,
        evaluateAptitudeInfluence(other, 'reconciliation').factor,
      );
      const next = Math.max(0, feuds[key] - FEUD_DECAY_PER_DAY * reconciliationFactor);

      if (next <= 0) {
        const peak = Math.max(p.feudPeaks?.[key] ?? 0, other.feudPeaks?.[otherKey] ?? 0);
        delete mapForDecay(p, 'feuds')[key];
        if (other.feuds) {
          const otherFeuds = mapForDecay(other, 'feuds');
          if (otherKey in otherFeuds) delete otherFeuds[otherKey];
        }
        if (p.feudPeaks) delete mapForDecay(p, 'feudPeaks')[key];
        if (other.feudPeaks) {
          const otherPeaks = mapForDecay(other, 'feudPeaks');
          if (otherKey in otherPeaks) delete otherPeaks[otherKey];
        }

        // A feud announced when it crossed the brewing threshold is announced when it ends:
        // the drift feud peaks at exactly that threshold, so this is the pair to the start line.
        if (peak >= FEUD_BREWING_THRESHOLD) {
          logEvent(state, 'event', `${p.name ?? 'A settler'} and ${other.name ?? 'another settler'} have settled their feud`);
        }
      } else {
        mapForDecay(p, 'feuds')[key] = next;
        mapForDecay(other, 'feuds')[otherKey] = next;

        adjustHumanStamina(p, -FEUD_STAMINA_DRAIN);
        adjustHumanStamina(other, -FEUD_STAMINA_DRAIN);
      }
    }
  }

  for (const p of people) {
    const friendships = p.friendships;
    if (!friendships) continue;

    for (const key in friendships) {
      if (!hasOwn(friendships, key)) continue;
      const otherId = Number(key.substring(FRIEND_PREFIX.length));
      if (Number.isNaN(otherId)) continue;

      const other = byId.get(otherId);
      if (!other) {
        if (!aliveIds.has(otherId)) delete mapForDecay(p, 'friendships')[key];
        continue;
      }
      if (p.id > otherId) continue;
      if (sharesContext(p, other)) continue;

      const next = Math.max(0, friendships[key] - FRIENDSHIP_DECAY_PER_DAY);
      const otherKey = relationshipKey('friend', p.id);
      if (next <= 0) {
        delete mapForDecay(p, 'friendships')[key];
        if (other.friendships) {
          const otherFriendships = mapForDecay(other, 'friendships');
          if (otherKey in otherFriendships) delete otherFriendships[otherKey];
        }
      } else {
        mapForDecay(p, 'friendships')[key] = next;
        mapForDecay(other, 'friendships')[otherKey] = next;
      }
    }
  }

  for (const p of people) {
    const strongCount = friendCount(p);
    if (strongCount === 0) continue;
    const boost = Math.min(0.4, strongCount * 0.16);
    adjustHumanStamina(p, boost);
  }
}

export function startFeud(state: WorldState, wronged: Entity, wrongdoer: Entity, amount = 25): void {
  if (wronged.id === wrongdoer.id) return;

  const wrongedFeuds = writableFeuds(wronged);
  const wrongdoerFeuds = writableFeuds(wrongdoer);
  const wrongedPeaks = writableFeudPeaks(wronged);
  const wrongdoerPeaks = writableFeudPeaks(wrongdoer);

  const wrongedKey = relationshipKey('feud', wrongdoer.id);
  const wrongdoerKey = relationshipKey('feud', wronged.id);

  const wrongedBefore = wrongedFeuds[wrongedKey] ?? 0;
  const wrongdoerBefore = wrongdoerFeuds[wrongdoerKey] ?? 0;

  const newWrongedScore = Math.min(100, wrongedBefore + amount);
  const newWrongdoerScore = Math.min(100, wrongdoerBefore + amount);

  wrongedFeuds[wrongedKey] = newWrongedScore;
  wrongdoerFeuds[wrongdoerKey] = newWrongdoerScore;

  wrongedPeaks[wrongedKey] = Math.max(wrongedPeaks[wrongedKey] ?? 0, newWrongedScore);
  wrongdoerPeaks[wrongdoerKey] = Math.max(wrongdoerPeaks[wrongdoerKey] ?? 0, newWrongdoerScore);

  hurtFriendship(wronged, wrongdoer, amount);

  if (wrongedBefore < FEUD_BREWING_THRESHOLD && newWrongedScore >= FEUD_BREWING_THRESHOLD) {
    logEvent(state, 'scandal', `A feud is brewing between ${wronged.name ?? 'a settler'} and ${wrongdoer.name ?? 'another settler'}`);
  }
}
