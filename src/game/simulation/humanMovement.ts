import { COMMUTE_CONFIG, commuteWalkSpeed } from '../commuteReach';
import { PATH_CELL } from '../gameTypes';
import { BuildingType } from '../buildings';
import type { Building, Entity } from '../gameTypes';
import { buildingAccessPoint, buildingAccessPoints, isAtBuildingReach } from '../buildingAccess';
import { PRISON_GUARDS_MAX } from '../prisonShifts';
import { isActiveMoonHowler } from '../moonHowler';
import { getCurrentPathGrid, getNavigationQuote, hasUnreachableWalkTarget, invalidateCommutePathsForWalker, isGroundWalkableAt, isNavigationTickActive, isWalkStepAllowed, lineCrossesBlocked, steerWithPath } from '../pathfinding';
import { faceVelocity, steerEntityToward } from './movementSteering';
import { HUMAN_WALK_FRAMES, HUMAN_WALK_SPEED_THRESHOLD } from '../humanSprites';
import { deterministicCos, deterministicSin } from '../simTrig';


/** Outdoor sites have no interior; construction crews stay visible until completion. */
const OUTDOOR_BUILDINGS = new Set<Building['type']>([
  BuildingType.Farm, BuildingType.Quarry, BuildingType.Market, BuildingType.Graveyard,
  BuildingType.Square, BuildingType.Well, BuildingType.TamingPost, BuildingType.Road,
  BuildingType.Wall, BuildingType.WallGate, BuildingType.Watchtower, BuildingType.HuntingSpot,
  BuildingType.FishingSpot, BuildingType.WildlifePreserve, BuildingType.Bridge,
  BuildingType.GroundReinforcement, BuildingType.Garden, BuildingType.Statue,
  BuildingType.Lamp, BuildingType.Fence,
]);

/** The sim's own walk threshold: below this a settler is standing still, not travelling. */
const WALKING_MIN_SPEED_PX = 0.1;

/**
 * The walk the movement owners last commanded for a settler: its destination, its route key and the
 * pace the last integrated step used. The off-screen throttle rests decisions, not travel, so it
 * re-issues this walk instead of inventing one. Transient, never persisted.
 */
interface HumanWalkTarget {
  x: number;
  y: number;
  cacheKey: string;
  /** Pixels per tick the step actually used: the tick's own damping is already folded in. */
  pace: number;
  pending?: boolean;
  commute?: boolean;
}

const humanWalkTargets = new WeakMap<Entity, HumanWalkTarget>();
/** Worker-authored travel evidence projected onto freshly reconstructed host entities. */
const projectedCommuteBuildingIds = new WeakMap<Entity, number>();

/**
 * Forget the commanded walk. A decision tick that does not steer a walk must not leave an older one
 * behind for the throttle to resume — a fleeing settler must keep fleeing, not walk home.
 */
export function clearHumanWalkTarget(entity: Entity): void {
  humanWalkTargets.delete(entity);
  projectedCommuteBuildingIds.delete(entity);
}

/**
 * Record the walk a movement owner just commanded so an off-screen tick can re-issue it. The integer
 * step replaces the pace with the one it actually applied.
 */
export function rememberHumanWalkTarget(
  entity: Entity,
  x: number,
  y: number,
  pace: number,
  cacheKey: string,
): void {
  humanWalkTargets.set(entity, { x, y, cacheKey, pace });
}

/**
 * Re-issue the walk this settler was already commanded to make — same destination, same route, same
 * pace — without a new decision. A settler at rest stays at rest: the decision owner stopped it.
 */
export function resumeHumanWalk(entity: Entity): void {
  const walk = humanWalkTargets.get(entity);
  if (!walk) return;
  if (!walk.pending && Math.hypot(entity.vx, entity.vy) <= WALKING_MIN_SPEED_PX) return;
  const remaining = Math.hypot(walk.x - entity.x, walk.y - entity.y);
  if (remaining <= WALKING_MIN_SPEED_PX) {
    entity.vx = 0;
    entity.vy = 0;
    return;
  }
  // The route owner advances the same cached waypoints; a clear line is steered at the walk's own
  // pace, clamped to the ground still to cover so a resumed walk lands instead of overshooting.
  const route = steerWithPath(entity, walk.x, walk.y, walk.pace, walk.cacheKey, undefined, walk.commute);
  walk.pending = route === 'pending';
  if (route !== 'direct') return;
  steerEntityToward(entity, walk.x, walk.y, Math.min(walk.pace, remaining));
}

/** Arrival changes presentation, not the building roster or simulation membership.
 * On-duty outdoor workers can be hidden; other outdoor visits and construction remain visible. */
export function enterHumanBuilding(entity: Entity, building: Building, onDuty = false): void {
  if (!building.completed || (!onDuty && OUTDOOR_BUILDINGS.has(building.type))) return;
  entity.indoorBuildingId = building.id;
  entity.vx = 0;
  entity.vy = 0;
}

/**
 * Steer toward a fixed place, taking the path owner's route when the direct line is blocked — for
 * doorways, work rows and venue spots a settler must reach rather than press against.
 */
export function steerHumanToward(
  entity: Entity,
  targetX: number,
  targetY: number,
  speed: number,
  approachFactor = 1,
  cacheKey = `local_${entity.id}`,
): void {
  const walkSpeed = speed * approachFactor;
  // Recorded before steering: the integrator replaces the pace with the one it actually applied.
  const route = steerWithPath(entity, targetX, targetY, walkSpeed, cacheKey);
  humanWalkTargets.set(entity, { x: targetX, y: targetY, pace: walkSpeed, cacheKey, pending: route === 'pending' });
  if (route === 'direct') {
    steerEntityToward(entity, targetX, targetY, speed, approachFactor);
  }
}

// ============ COMMUTE HELPERS ============

/** Cells probed for a blocked stand point, nearest ring first and south before north. */
const STAND_POINT_FALLBACK_OFFSETS: readonly (readonly [number, number])[] = [
  [0, 1], [1, 1], [-1, 1], [1, 0], [-1, 0], [1, -1], [-1, -1], [0, -1],
];

/**
 * Moves a stand point onto ground a walker can occupy: rows, arcs and crowd slots are geometry, not
 * terrain, and the grid owns "can a walker stand here", so the point moves to the nearest allowed cell.
 */
function walkableStandPoint(x: number, y: number): { x: number; y: number } {
  if (isGroundWalkableAt(x, y)) return { x, y };
  for (let ring = 1; ring <= 3; ring++) {
    for (const [dx, dy] of STAND_POINT_FALLBACK_OFFSETS) {
      const nx = x + dx * PATH_CELL * ring;
      const ny = y + dy * PATH_CELL * ring;
      if (isGroundWalkableAt(nx, ny)) return { x: nx, y: ny };
    }
  }
  return { x, y };
}

/**
 * A place in a crowd gathered around a point: 12 staggered rings of 16 slots (192 places) so a
 * festival crowd spreads instead of stacking on the same slots. Deterministic per settler, no RNG.
 */
export function crowdGatherPosition(cx: number, cy: number, entityId: number): { x: number; y: number } {
  const seed = Math.abs(entityId * 17 + 13);
  const ring = seed % CROWD_GATHER_RINGS;
  const slot = Math.floor(seed / CROWD_GATHER_RINGS) % CROWD_GATHER_PER_RING;
  // Stagger each ring so slots do not line up into spokes.
  const angle = (slot / CROWD_GATHER_PER_RING) * Math.PI * 2 + ring * 0.13;
  const radius = CROWD_GATHER_INNER_PX + ring * CROWD_GATHER_RING_GAP_PX;

  return walkableStandPoint(
    cx + deterministicCos(angle) * radius,
    // Flattened, so the crowd occupies ground rather than forming a perfect circle.
    cy + deterministicSin(angle) * radius * 0.7,
  );
}

/** 12 × 16 = 192 places in a festival crowd, from just outside the stage to the edge of it. */
const CROWD_GATHER_RINGS = 12;
const CROWD_GATHER_PER_RING = 16;
const CROWD_GATHER_INNER_PX = 34;
const CROWD_GATHER_RING_GAP_PX = 14;

/**
 * A place of one's own at a venue — a deterministic slot on three shallow arcs across the venue's
 * front, so a leisure crowd reads as a crowd around the entrance, not a circle around one pixel.
 */
export function venueGatherPosition(building: Building, entityId: number): { x: number; y: number } {
  const seed = Math.abs(entityId * 17 + building.id * 31);
  const arc = seed % VENUE_GATHER_ARCS;
  const slot = Math.floor(seed / VENUE_GATHER_ARCS) % VENUE_GATHER_PER_ARC;
  // South-facing arcs (30° to 150°), each one pushed a little further from the wall.
  const angle = Math.PI * 0.18 + (slot / Math.max(1, VENUE_GATHER_PER_ARC - 1)) * Math.PI * 0.64;
  const radius = building.width / 2 + VENUE_GATHER_STANDOFF_PX + arc * VENUE_GATHER_ARC_GAP_PX;

  return walkableStandPoint(
    building.x + deterministicCos(angle) * radius,
    // Cleared of the wall by a standoff at every angle — the flatter the arc, the closer the apex came to
    // the footprint, which put settlers inside the building they came to visit.
    building.y + building.height / 2 + VENUE_GATHER_STANDOFF_PX + deterministicSin(angle) * radius * 0.5,
  );
}

/** Slots available to a venue crowd: three arcs of eight. */
const VENUE_GATHER_ARCS = 3;
const VENUE_GATHER_PER_ARC = 8;
const VENUE_GATHER_STANDOFF_PX = 18;
const VENUE_GATHER_ARC_GAP_PX = 10;

/**
 * A deterministic, dispersed spot in the frontage of a home's one doorway, so family members and
 * roommates do not overlap sprites or get hidden behind the roof.
 */
export function homeStandPosition(building: Building, entityId: number): { x: number; y: number } {
  const access = buildingAccessPoint(building);
  const seed = Math.abs(entityId * 17 + building.id * 31);
  const lateralSlot = seed % 7 - 3;
  const porchRow = Math.floor(seed / 7) % 3;
  const alongX = access.side === 'south' || access.side === 'north';
  const lateral = lateralSlot * Math.min(6, (alongX ? building.width : building.height) / 7);
  const depth = porchRow * 4;

  if (access.side === 'east') return walkableStandPoint(access.x + depth, access.y + lateral);
  if (access.side === 'west') return walkableStandPoint(access.x - depth, access.y + lateral);
  return walkableStandPoint(
    access.x + lateral,
    access.y + (access.side === 'south' ? depth : -depth),
  );
}

/** Spacing between two workers of the same building, in world px (a settler sprite is ~20 px wide). */
const WORKER_STAND_SPACING_PX = 16;

/** How far south of the footprint's edge the worker row stands, in px — in front of it, never on it. */
const WORKER_STAND_STANDOFF_PX = 10;

/** The work-post stand point in front of a building; placement only, never a navigation target. */
export function humanBuildingTarget(building: Building, entityId: number): { x: number; y: number } {
  if (building.type === BuildingType.School && !building.occupants.includes(entityId)) {
    // A pupil's place is a yard slot, not the footprint centre: the centre is unwalkable and every
    // pupil snapped to the same neighbouring cell, stacking the whole class on one pixel.
    return venueGatherPosition(building, entityId);
  }
  /**
   * A real slot per worker, in a row across the building's front, taken from `building.occupants` and
   * centred on the footprint. Deterministic, so the same crew always stands in the same places.
   */
  const crew = building.occupants ?? [];
  // A Prison's row holds its guards, but the building only carries `occupants` (guards ∪ prisoners), so
  // the occupant index folds into the post count to keep the row within the presence check's width.
  const isPrison = building.type === BuildingType.Prison;
  const rawSlot = Math.max(0, crew.indexOf(entityId));
  const slot = isPrison ? rawSlot % PRISON_GUARDS_MAX : rawSlot;
  const rowLength = isPrison ? PRISON_GUARDS_MAX : crew.length;
  const span = Math.max(0, rowLength - 1) * WORKER_STAND_SPACING_PX;
  return walkableStandPoint(
    building.x - span / 2 + slot * WORKER_STAND_SPACING_PX,
    // Workers stand in front of the building (south) so sprites are not obscured
    building.y + building.height / 2 + WORKER_STAND_STANDOFF_PX,
  );
}

/** Distance measures the building itself (its centre), not a settler's personal stand slot. */
function buildingCommutePoint(building: Building): { x: number; y: number } {
  return { x: building.x, y: building.y };
}

export function commuteDistanceToBuilding(entity: Entity, building: Building): number {
  const target = buildingAccessPoint(building);
  return Math.hypot(target.x - entity.x, target.y - entity.y);
}

/** Commute distance from the home's doorway to the destination. */
export function commuteDistanceFromResidence(
  entity: Entity,
  residence: Building | undefined,
  destination: Building,
): number {
  const origin = residence ? buildingAccessPoint(residence) : entity;
  const target = buildingCommutePoint(destination);
  const dx = origin.x - target.x;
  const dy = origin.y - target.y;
  return Math.hypot(dx, dy);
}

/**
 * Generates a stable path key per commute leg so A* is not recalculated on every tile crossed.
 */
export function commutePathCacheKey(
  buildingId: number,
  startX: number,
  startY: number,
  targetX: number,
  targetY: number,
  entityId?: number,
): string {
  // A known entity identifies the commute on its own: the key must stay stable
  // while that settler crosses tiles, or A* would rerun on every step.
  if (entityId != null) {
    return `c_${entityId}_${buildingId}`;
  }
  // Without an entity there is nothing else to name the commute, so both
  // endpoint tiles are part of the key.
  const startTileX = Math.floor(startX / PATH_CELL);
  const startTileY = Math.floor(startY / PATH_CELL);
  const targetTileX = Math.floor(targetX / PATH_CELL);
  const targetTileY = Math.floor(targetY / PATH_CELL);
  return `c_${buildingId}_${startTileX}_${startTileY}_${targetTileX}_${targetTileY}`;
}

/** Minimum genuine progress in a tick before a blocked walk is considered stuck. */
const STUCK_WALK_MIN_PROGRESS_PX = 0.05;
const stuckWalkers = new WeakMap<Entity, { x: number; y: number; ticks: number }>();

/**
 * Apply only collision-valid displacement. Replan a blocked route after repeated failed steps.
 * Never snap to another tile: that caused a visible move/backtrack loop against walls.
 */
export function applyHumanWalkStep(entity: Entity, roadMult: number): void {
  let stepX = entity.vx * roadMult;
  let stepY = entity.vy * roadMult;
  // A road bonus must not carry a direct final leg past its commanded target.
  // Leave detour waypoints alone: the path owner already bounds those steps.
  const destination = humanWalkTargets.get(entity);
  if (destination) {
    const dx = destination.x - entity.x;
    const dy = destination.y - entity.y;
    const remaining = Math.hypot(dx, dy);
    const length = Math.hypot(stepX, stepY);
    const cross = dx * stepY - dy * stepX;
    if (length > remaining && dx * stepX + dy * stepY > 0
      && Math.abs(cross) <= 1e-8 * Math.max(1, remaining * length)) {
      stepX = dx;
      stepY = dy;
    }
  }
  if (stepX === 0 && stepY === 0) {
    stuckWalkers.delete(entity);
    return;
  }

  // The pace a walk is integrated at is the tick's own (damping included), so the throttle can
  // resume it exactly rather than re-deriving a speed the walk never used.
  const walk = humanWalkTargets.get(entity);
  if (walk) walk.pace = Math.hypot(entity.vx, entity.vy);

  const startX = entity.x;
  const startY = entity.y;
  if (isWalkStepAllowed(startX, startY, startX + stepX, startY + stepY)) {
    entity.x += stepX;
    entity.y += stepY;
  } else {
    if (stepX !== 0 && isWalkStepAllowed(entity.x, entity.y, entity.x + stepX, entity.y)) {
      entity.x += stepX;
    }
    if (stepY !== 0 && isWalkStepAllowed(entity.x, entity.y, entity.x, entity.y + stepY)) {
      entity.y += stepY;
    }
  }

  if (Math.hypot(entity.x - startX, entity.y - startY) > STUCK_WALK_MIN_PROGRESS_PX) {
    stuckWalkers.delete(entity);
    return;
  }

  const previous = stuckWalkers.get(entity);
  const ticks = previous
    && Math.hypot(previous.x - entity.x, previous.y - entity.y) <= STUCK_WALK_MIN_PROGRESS_PX
    ? previous.ticks + 1
    : 1;
  stuckWalkers.set(entity, { x: entity.x, y: entity.y, ticks });
  // Invalidate all destination-specific routes, not merely the commute cache. Retries are
  // bounded to every third failed step; an unreachable walk remains stationary instead of teleporting.
  if (ticks % 3 === 0) invalidateCommutePathsForWalker(entity.id);
  entity.vx = 0;
  entity.vy = 0;
}

/**
 * Advances the settler's walk-animation phase. This is simulation state: the tick that integrates
 * the walk owns it, and the renderer only reads the phase it leaves behind.
 */
export function advanceHumanWalkAnim(human: Entity): void {
  let frame = human.animFrame ?? 0;
  const speed = Math.hypot(human.vx, human.vy);
  if (speed > HUMAN_WALK_SPEED_THRESHOLD) {
    frame += speed * 0.28;
    if (frame >= HUMAN_WALK_FRAMES * 8) {
      frame %= HUMAN_WALK_FRAMES;
    }
  } else if ((human.chatTicks ?? 0) > 0) {
    frame += 0.12;
  } else {
    frame *= 0.55;
    if (frame < 0.04) frame = 0;
  }
  human.animFrame = frame;
}

/** Selected frontage belongs to the walker, never to the building or its saved roster. */
const walkerBuildingAccess = new WeakMap<Entity, {
  buildingId: number; grid: ReturnType<typeof getCurrentPathGrid>; x: number; y: number;
}>();

/** Live evidence comes from the commanded walk, or its worker-to-host projection.
 * A superseding escape or hunt never qualifies as a workplace commute. */
export function getCommandedCommuteBuildingId(entity: Entity): number | undefined {
  if (Math.hypot(entity.vx, entity.vy) <= WALKING_MIN_SPEED_PX) return undefined;
  const walk = humanWalkTargets.get(entity);
  if (walk) {
    const frontage = walkerBuildingAccess.get(entity);
    return frontage && frontage.x === walk.x && frontage.y === walk.y
      ? frontage.buildingId : undefined;
  }
  return projectedCommuteBuildingIds.get(entity);
}

/** Attendance history reads existing route evidence; never price a second route for a missing worker. */
export function observedBuildingCommute(entity: Entity, building: Building): 'commuting' | 'route-pending' | 'route-blocked' | undefined {
  const grid = getCurrentPathGrid();
  const walk = humanWalkTargets.get(entity);
  const frontage = walkerBuildingAccess.get(entity);
  if (walk && frontage?.buildingId === building.id && frontage.grid === grid && frontage.x === walk.x && frontage.y === walk.y) {
    if (walk.pending) return 'route-pending';
    if (hasUnreachableWalkTarget(entity, walk.x, walk.y, walk.cacheKey, grid)) return 'route-blocked';
  }
  return isCommutingToBuilding(entity, building) ? 'commuting' : undefined;
}

/** Attach only read-only worker evidence to the current host entity, never to save state. */
export function setProjectedCommuteBuildingId(entity: Entity, buildingId: number | undefined): void {
  if (buildingId === undefined) projectedCommuteBuildingIds.delete(entity);
  else projectedCommuteBuildingIds.set(entity, buildingId);
}

/** Read the movement owner's same predicate on both worker and host entities. */
export function isCommutingToBuilding(entity: Entity, building: Building): boolean {
  return getCommandedCommuteBuildingId(entity) === building.id;
}

/**
 * Walk to any reachable facade, not a fixed southern entrance. An obstructed approach cannot
 * authorize arrival; keep the chosen facade while walking so the route does not oscillate.
 * Arrival never writes indoor state: the caller's activity decides whether to enter.
 */
export function commuteHumanToBuilding(
  entity: Entity,
  building: Building,
  speed: number,
  rush = 1,
): boolean {
  if (isAtBuildingReach(entity, building)) {
    clearHumanWalkTarget(entity);
    entity.vx = 0;
    entity.vy = 0;
    walkerBuildingAccess.delete(entity);
    return true;
  }
  const grid = getCurrentPathGrid();
  const commute = entity.workerBuildingId === building.id;
  const candidates = buildingAccessPoints(building, grid);
  if (candidates.length === 0) {
    clearHumanWalkTarget(entity);
    entity.vx = 0;
    entity.vy = 0;
    walkerBuildingAccess.delete(entity);
    return false;
  }
  const saved = walkerBuildingAccess.get(entity);
  let target = saved?.buildingId === building.id && saved.grid === grid
    ? candidates.find((point) => point.x === saved.x && point.y === saved.y) : undefined;
  if (!target) {
    // Select a reachable facade rather than one fixed door.
    // Try unobstructed approaches before expensive A* quotes.
    const ranked = candidates.map((point) => ({
      point, distance: Math.hypot(point.x - entity.x, point.y - entity.y),
    })).sort((a, b) => a.distance - b.distance);
    for (const { point } of ranked) {
      if (!grid || !lineCrossesBlocked(grid, entity.x, entity.y, point.x, point.y)) {
        target = point;
        break;
      }
    }
    if (!target && grid) {
      let pendingPoint: (typeof candidates)[number] | undefined;
      const live = isNavigationTickActive();
      const start = { x: Math.floor(entity.x / PATH_CELL), y: Math.floor(entity.y / PATH_CELL) };
      for (const { point } of ranked) {
        const quote = getNavigationQuote(grid, start,
          { x: Math.floor(point.x / PATH_CELL), y: Math.floor(point.y / PATH_CELL) },
          { maxNodes: live ? 0 : 6000, movement: true, commute });
        if (quote.status === 'priced') { target = point; break; }
        // Keep the nearest unproved facade, but still prefer any already-priced reachable one.
        if (quote.status === 'pending' || !isGroundWalkableAt(entity.x, entity.y, grid)) pendingPoint ??= point;
      }
      // Only the chosen facade requests work; steerWithPath owns its next route decision.
      target ??= pendingPoint;
    }
    if (target) walkerBuildingAccess.set(entity, {
      buildingId: building.id, grid, x: target.x, y: target.y,
    });
  }
  if (!target) {
    clearHumanWalkTarget(entity);
    walkerBuildingAccess.delete(entity);
    entity.vx = 0;
    entity.vy = 0;
    return false;
  }
  const dx = target.x - entity.x;
  const dy = target.y - entity.y;
  const dist = Math.hypot(dx, dy);

  if (dist === 0) {
    clearHumanWalkTarget(entity);
    entity.vx = 0;
    entity.vy = 0;
    return false;
  }

  const moveSpeed = commuteWalkSpeed(speed, rush);

  // The path owner is asked at every distance: asking only beyond 50 px sent short legs and every final
  // approach straight across a river or wall. `steerWithPath` answers 'direct' when the line is clear.
  const cacheKey = commutePathCacheKey(
    building.id,
    entity.x,
    entity.y,
    target.x,
    target.y,
    entity.id,
  );
  // This facade is the walk's destination: an off-screen tick resumes exactly this leg.
  const pace = moveSpeed * COMMUTE_CONFIG.PATH_STEER_SPEED_RATIO;
  const handled = steerWithPath(entity, target.x, target.y, pace, cacheKey, grid, commute);
  humanWalkTargets.set(entity, {
    x: target.x, y: target.y, cacheKey, pace, commute, pending: handled === 'pending',
  });

  // 'path' only sets the velocity along the route; the human loop's movement apply at the end of
  // the tick is the single integration (the stepper must not move the entity as well).
  if (handled === 'path') return false;
  if (handled === 'pending') {
    // The route is still being searched under the tick's navigation allowance. Keep the facade and
    // the recorded walk so this exact leg resumes, but never move on an unproven route.
    entity.vx = 0;
    entity.vy = 0;
    return false;
  }
  if (handled === 'blocked') {
    // Definitive blocked: a cached unreachable quote drops the facade, while a cache-only
    // pending quote keeps it. A new grid invalidates the facade.
    if (grid && isGroundWalkableAt(entity.x, entity.y, grid)) {
      const quote = getNavigationQuote(grid,
        { x: Math.floor(entity.x / PATH_CELL), y: Math.floor(entity.y / PATH_CELL) },
        { x: Math.floor(target.x / PATH_CELL), y: Math.floor(target.y / PATH_CELL) },
        { maxNodes: 0 });
      if (quote.status === 'unreachable') walkerBuildingAccess.delete(entity);
    }
    clearHumanWalkTarget(entity);
    entity.vx = 0;
    entity.vy = 0;
    return false;
  }

  // Work travel is priced at this pace through arrival, not just on the long leg.
  if (commute || dist > COMMUTE_CONFIG.LONG_RANGE_DIST
    || (building.type === BuildingType.School && !building.occupants.includes(entity.id))) {
    const step = Math.min(dist, pace);
    entity.vx = (dx / dist) * step;
    entity.vy = (dy / dist) * step;
    faceVelocity(entity);
    return false;
  }

  // The final approach retains the commute rush: the lead-time estimate already prices that pace.
  // Keep easing near the facade, but never overshoot the doorstep.
  const approachSpeed = Math.min(
    moveSpeed,
    Math.max(moveSpeed * COMMUTE_CONFIG.APPROACH_MIN_SPEED_RATIO, dist * COMMUTE_CONFIG.APPROACH_RATE_PER_TICK),
  );
  const step = Math.min(dist, approachSpeed);
  entity.vx = (dx / dist) * step;
  entity.vy = (dy / dist) * step;

  if (Math.abs(entity.vx) > 0.001 || Math.abs(entity.vy) > 0.001) {
    faceVelocity(entity);
  }

  return false;
}

/**
 * Finds the nearest active, living cursed Moon Howler (werewolf form)
 * relative to an entity (used primarily for priest exorcism AI).
 */
export function nearestActiveMoonHowler(
  entity: Entity,
  werewolves: Entity[] | undefined,
): Entity | undefined {
  if (!werewolves || werewolves.length === 0) return undefined;

  let best: Entity | undefined;
  let bestDistSq = Infinity;

  for (let i = 0; i < werewolves.length; i++) {
    const w = werewolves[i];
    // Ignore self, dead entities, and non-active werewolves
    if (w.id === entity.id || !w.alive || !isActiveMoonHowler(w)) continue;

    const dx = w.x - entity.x;
    const dy = w.y - entity.y;
    const distSq = dx * dx + dy * dy;

    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      best = w;
    }
  }

  return best;
}

export {
  MAX_ASSIGNABLE_COMMUTE_HOURS,
  MAX_COMMUTE_LEAD_HOURS,
  commuteLeadHoursFor,
  isWithinAssignableCommute,
} from '../commuteReach';
