/** The mini-map's frame cadence: the panel registers one paint, `renderGame` drives it. */

/** Frames between mini-map repaints — the interval its own `requestAnimationFrame` loop ran at. */
const MINI_MAP_FRAME_INTERVAL = 5;

/** Whether this main-loop frame is eligible for a repaint — 12 Hz when the loop runs at 60 fps. */
export function shouldRepaintMiniMap(frame: number): boolean {
  return frame % MINI_MAP_FRAME_INTERVAL === 0;
}

export interface MiniMapPaintKey {
  readonly world: object;
  readonly map: object | null;
  readonly tick: number;
  readonly revision: number;
  readonly terrainRevision: number;
  readonly dpr: number;
  readonly viewport: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
  readonly pulse: number;
}

/** Commands can edit the scene without advancing the simulation clock. */
let revision = 0;

export function invalidateMiniMapFrame(): void {
  revision++;
}

export function shouldPaintMiniMap(previous: MiniMapPaintKey | undefined, next: MiniMapPaintKey, animates: boolean): boolean {
  if (!previous) return true;
  return previous.world !== next.world || previous.map !== next.map || previous.tick !== next.tick
    || previous.revision !== next.revision || previous.terrainRevision !== next.terrainRevision
    || previous.dpr !== next.dpr || previous.viewport.x !== next.viewport.x || previous.viewport.y !== next.viewport.y
    || previous.viewport.width !== next.viewport.width || previous.viewport.height !== next.viewport.height
    || (animates && previous.pulse !== next.pulse);
}

let paint: ((revision: number) => void) | null = null;

/** The panel hands its paint in on mount; the main render loop drives it from there. */
export function registerMiniMapFrameDraw(fn: ((revision: number) => void) | null): void {
  paint = fn;
}

/** One frame of the main render loop. The panel decides whether this frame repaints it. */
export function drawMiniMapFrame(): void {
  paint?.(revision);
}
