import type { WorldState } from '../gameTypes';
import {
  preserveActiveEventDismissal,
  preserveBigNewsDismissals,
  preserveNotificationDismissals,
} from '../simEffects';
import type { WorkerUiPatch } from './GameWorkerHost';

/**
 * Apply a main-thread UI patch to the worker's authoritative world. Only the fields the player authors
 * are adopted: a patch can be four ticks stale, so the worker's own presentation state is never taken.
 */
export function applyWorkerUiPatch(world: WorldState, patch: WorkerUiPatch): void {
  if (patch.autoSave !== undefined) world.autoSave = patch.autoSave;
  if (patch.dismissedBigNewsIds !== undefined) {
    world.dismissedBigNewsIds = patch.dismissedBigNewsIds;
    // The worker's export is authoritative, so its own queue must lose dismissed cards too.
    world.bigNews = preserveBigNewsDismissals(
      world.bigNews, world.bigNews, patch.dismissedBigNewsIds,
    );
  }
  if (patch.dismissedNotificationIds !== undefined) {
    world.dismissedNotificationIds = patch.dismissedNotificationIds;
    // Acknowledge only dismissed IDs, never replace worker-authored notifications with a stale UI list.
    world.notifications = preserveNotificationDismissals(world.notifications, patch.dismissedNotificationIds);
  }
  if (patch.dismissedActiveEventIds !== undefined) {
    world.dismissedActiveEventIds = patch.dismissedActiveEventIds;
    world.activeEvent = preserveActiveEventDismissal(
      world.activeEvent, patch.dismissedActiveEventIds,
    );
  }
  if (patch.tutorialSeen !== undefined) world.tutorialSeen = patch.tutorialSeen;
  if (patch.nextFloatingTextId !== undefined) {
    world.nextFloatingTextId = Math.max(world.nextFloatingTextId ?? 0, patch.nextFloatingTextId);
  }
}
