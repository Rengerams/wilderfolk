/**
 * A zoom re-bakes the visible ground in place, at the camera's `targetGroundStep`, one chunk a frame;
 * chunk identity and the cache key stay put, and a settled view re-bakes nothing.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import * as whittaker from '../src/game/renderer/whittakerTerrain';
import { setTileOverride, bumpTerrainRevision } from '../src/game/terrain/terrainGrid';
import { generateRawTerrain } from '../src/game/terrain/terragen';
import { drawGround, GROUND_BAKE_PIXEL_BUDGET, resetTerrainCaches, targetGroundStep } from '../src/game/renderer/terrain';
import { MapSize, Season, TerrainType } from '../src/game/gameTypes';
import type { RenderSnapshot } from '../src/game/renderSnapshot';

interface CapturedImage {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

interface SurfaceSize {
  width: number;
  height: number;
}

const capture: { image: CapturedImage | null } = { image: null };
/** Pixels the bake asked for, the widths of every `drawImage`, and every surface that was sized. */
const counts = { paintedPixels: 0, drawnWidths: [] as number[], drawnSources: [] as SurfaceSize[], created: [] as SurfaceSize[] };
const realDocument = (globalThis as { document?: unknown }).document;

/** The context every offscreen surface gets: captures the bake, counts the pixels it asked for. */
function surfaceContext(): Record<string, unknown> {
  return {
    createImageData: (w: number, h: number): CapturedImage => {
      counts.paintedPixels += w * h;
      return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h };
    },
    putImageData: (img: CapturedImage) => { capture.image = img; },
    fillRect: () => {},
    save: () => {},
    restore: () => {},
    translate: () => {},
    scale: () => {},
    drawImage: () => {},
    clearRect: () => {},
    beginPath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    closePath: () => {},
    clip: () => {},
    transform: () => {},
    stroke: () => {},
    strokeRect: () => {},
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
  };
}

beforeAll(() => {
  (globalThis as { document?: unknown }).document = {
    // A fresh surface per call. `createCanvasSurface` sizes width then height, so the height setter is
    // the one moment the finished size is known; `disposeCanvasSurface` zeroes them and is filtered out.
    createElement: () => {
      let w = 0;
      let h = 0;
      return {
        get width() { return w; },
        set width(value: number) { w = value; },
        get height() { return h; },
        set height(value: number) { h = value; counts.created.push({ width: w, height: value }); },
        getContext: () => surfaceContext(),
      };
    },
  };
});

afterAll(() => {
  (globalThis as { document?: unknown }).document = realDocument;
});

/** The destination context `drawGround` paints into — records what it is asked to blit. */
function destinationContext(): CanvasRenderingContext2D {
  const gradient = { addColorStop: () => {} };
  return {
    save: () => {},
    restore: () => {},
    translate: () => {},
    scale: () => {},
    rotate: () => {},
    beginPath: () => {},
    closePath: () => {},
    fill: () => {},
    fillRect: () => {},
    strokeRect: () => {},
    roundRect: () => {},
    moveTo: () => {},
    lineTo: () => {},
    quadraticCurveTo: () => {},
    arc: () => {},
    ellipse: () => {},
    stroke: () => {},
    setLineDash: () => {},
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    drawImage: (source: SurfaceSize) => { counts.drawnWidths.push(source.width); counts.drawnSources.push(source); },
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
    imageSmoothingEnabled: false,
  } as unknown as CanvasRenderingContext2D;
}

const WORLD_W = 1200;
const WORLD_H = 900;
const SEED = 4242;
const VIEW_W = 1400;
const VIEW_H = 1100;
const CHUNK = 256;

describe('a zoom re-bakes the ground chunk by chunk, in place', () => {
  it.each([2, 3] as const)('keeps a complete preview after panning and zooming on terrain version %i', (version) => {
    const map = generateRawTerrain(WORLD_W, WORLD_H, SEED, MapSize.Medium, 'continental');
    map.generationVersion = version;
    map.decorations = [];
    const destination = destinationContext();
    const snapshot = (x: number, y: number, zoom: number): RenderSnapshot => ({
      worldMap: map, camera: { x, y, zoom }, width: WORLD_W, height: WORLD_H,
      season: Season.Spring, dayInYear: 100,
    } as unknown as RenderSnapshot);
    resetTerrainCaches();
    for (let frame = 0; frame < 3; frame++) {
      counts.drawnSources = [];
      drawGround(destination, snapshot(128, 128, 1), 1, 1);
    }
    const previewWidth = version === 3 ? CHUNK : CHUNK / 4;
    const preview = counts.drawnSources.find((surface) => surface.width === previewWidth);
    expect(preview).toBeDefined();
    drawGround(destination, snapshot(1100, 800, 1), 1, 1);
    counts.drawnSources = [];
    drawGround(destination, snapshot(128, 128, 0.5), 800, 600);
    expect(preview?.width).toBe(previewWidth);
    expect(counts.drawnSources).toContain(preview);
  });

  it('refreshes the clearing fields without discarding unaffected chunk surfaces', () => {
    const map = generateRawTerrain(WORLD_W, WORLD_H, SEED, MapSize.Medium, 'continental');
    map.decorations = [];
    const snapshot = {
      worldMap: map, width: WORLD_W, height: WORLD_H,
      camera: { x: WORLD_W / 2, y: WORLD_H / 2, zoom: 0.5 },
      season: Season.Spring, dayInYear: 100, showGrid: false, showPaths: false,
    } as unknown as RenderSnapshot;
    const fields = vi.spyOn(whittaker, 'buildWhittakerFields');
    const destination = destinationContext();
    resetTerrainCaches();
    try {
      for (let frame = 0; frame < 400; frame++) {
        counts.paintedPixels = 0;
        drawGround(destination, snapshot, VIEW_W, VIEW_H);
        if (counts.paintedPixels === 0) break;
      }
      const index = 30 * map.width + 30;
      expect(fields.mock.results.at(-1)?.value.clearingMask?.[index] ?? 0).toBe(0);
      setTileOverride(map, 30, 30, { type: TerrainType.Grassland, elevation: 48, moisture: 45, variation: 0.5 });
      bumpTerrainRevision({ left: 300, top: 300, right: 310, bottom: 310 });
      counts.created = [];
      drawGround(destination, snapshot, VIEW_W, VIEW_H);
      expect(fields.mock.results.at(-1)?.value.clearingMask?.[index]).toBe(1);
      expect(counts.created.filter((surface) => surface.width === 0 || surface.height === 0).length).toBeLessThanOrEqual(2);
    } finally {
      fields.mockRestore();
      resetTerrainCaches();
    }
  });

  it('rounds the camera step to a capped power of two', () => {
    expect(targetGroundStep(1)).toBe(1);
    expect(targetGroundStep(2)).toBe(1);
    expect(targetGroundStep(0.5)).toBe(2);
    expect(targetGroundStep(0.25)).toBe(4);
    expect(targetGroundStep(0)).toBe(1);
    expect(targetGroundStep(Number.NaN)).toBe(1);
  });

  it('re-bakes an off-step chunk at the target step, at most one per frame', () => {
    const map = generateRawTerrain(WORLD_W, WORLD_H, SEED, MapSize.Medium, 'continental');
    // The L3 props are `decor.tint`'s business; dropping them keeps this case about the ground step.
    map.decorations = [];
    const destination = destinationContext();
    // A view larger than the world at every zoom below, so the planned chunk set is the whole map and
    // is identical at 0.5× and 1× — every surface allocated while zooming is therefore a re-bake.
    const snapshot = (zoom: number): RenderSnapshot => ({
      worldMap: map,
      camera: { x: WORLD_W / 2, y: WORLD_H / 2, zoom },
      width: WORLD_W,
      height: WORLD_H,
      season: Season.Spring,
      dayInYear: 100,
      buildGhost: null,
      buildStripPreview: null,
      showGrid: false,
      showPaths: false,
    } as unknown as RenderSnapshot);

    const frame = (zoom: number): void => {
      counts.paintedPixels = 0;
      counts.drawnWidths = [];
      counts.created = [];
      drawGround(destination, snapshot(zoom), VIEW_W, VIEW_H);
    };

    resetTerrainCaches();

    // Settle at the 0.5× overview: the target step is 2, so every chunk canvas is 128 px wide.
    let frames = 0;
    const overviewCanvasWidths = new Set<number>();
    for (; frames < 400; frames++) {
      frame(0.5);
      for (const surface of counts.created) overviewCanvasWidths.add(surface.width);
      if (counts.paintedPixels === 0) break;
    }
    expect(counts.paintedPixels, `overview fill did not finish in ${frames} frames`).toBe(0);
    // The source raster stays coarse, but the projected 2.5D output is world-width.
    expect(overviewCanvasWidths, 'no coarse 128px raster was allocated').toContain(CHUNK / 2);
    expect(counts.drawnWidths, 'coarse projected terrain is not visible').toContain(CHUNK);

    // A settled frame at the target step re-bakes nothing and allocates nothing.
    frame(0.5);
    expect(counts.paintedPixels).toBe(0);
    expect(counts.created, 'a chunk already at the target step was re-baked').toEqual([]);

    // Zoom in to 1:1 — every chunk's baked step is now coarser than the target, so each re-bakes.
    // A chunk's own canvas is larger than any single budgeted bake band, so area tells the two apart.
    const chunkSurfaces = (): number =>
      // Projected meshes are a separate cached output: count only the original
      // world-rect raster being re-baked at the new step.
      counts.created.filter((s) => s.width === CHUNK && s.height === CHUNK).length;
    const allocationsPerFrame: number[] = [];
    let sawTargetStepDraw = false;
    for (let f = 0; f < 500; f++) {
      frame(1);
      allocationsPerFrame.push(chunkSurfaces());
      if (counts.drawnWidths.includes(CHUNK)) sawTargetStepDraw = true;
      if (counts.paintedPixels === 0) break;
    }
    expect(counts.paintedPixels, 'the 1:1 refill did not finish').toBe(0);
    // The cap: one chunk (one canvas allocation) per frame, never the whole view at once.
    expect(Math.max(...allocationsPerFrame), 'more than one chunk was re-baked in a frame')
      .toBeLessThanOrEqual(1);
    expect(allocationsPerFrame.reduce((sum, n) => sum + n, 0), 'no chunk was re-baked')
      .toBeGreaterThan(0);
    expect(sawTargetStepDraw, 'no chunk was ever drawn at the target step').toBe(true);
  });
});
