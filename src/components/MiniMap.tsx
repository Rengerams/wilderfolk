import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { EntityType, BUILDING_CONFIGS } from '../game/gameEngine';
import { SPECIES_CONFIG } from '../game/gameEngine';
import type { WorldState } from '../game/gameEngine';
import type { ViewState } from '../game/viewState';
import { terrainPaletteHex } from '../game/terrainAtlas';
import { getTerrainRevision, tileTypeAt } from '../game/terrain/terrainGrid';
import { isActiveMoonHowler } from '../game/moonHowler';
import { isPlayerHuman } from '../game/playerHuman';
import { createCanvasSurface, disposeCanvasSurface, fitCanvasToDpr, getCanvasContext, getRenderDpr, type CanvasSurface } from '../game/canvasLayer';
import { registerMiniMapFrameDraw, shouldPaintMiniMap, shouldRepaintMiniMap, type MiniMapPaintKey } from '../game/renderer/miniMapFrame';
import { profileEnd, profileStart } from '../game/performanceProfiler';

const W = 152;
const H = 110;

export interface MiniMapViewportRect { x: number; y: number; width: number; height: number }

/**
 * The map's visible world span in mini-map pixels. A zero canvas measurement falls back to
 * the world size — the whole map visible, which is what an unmeasured canvas actually shows.
 */
export function computeMiniMapViewportRect(
  canvasWidth: number,
  canvasHeight: number,
  worldWidth: number,
  worldHeight: number,
  camera: { x: number; y: number; zoom: number },
): MiniMapViewportRect {
  const scaleX = W / worldWidth;
  const scaleY = H / worldHeight;
  const width = ((canvasWidth || worldWidth) / camera.zoom) * scaleX;
  const height = ((canvasHeight || worldHeight) / camera.zoom) * scaleY;
  return { x: camera.x * scaleX - width / 2, y: camera.y * scaleY - height / 2, width, height };
}

/**
 * Mini-map terrain tints come from the canonical terrain palette (`terrainAtlas.terrainPaletteHex`),
 * which is exhaustive by construction — no local table.
 */
function paintMiniMapTerrain(surface: CanvasSurface, map: WorldState['worldMap'], dpr: number): void {
  const ctx = getCanvasContext(surface);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#3d5c34';
  ctx.fillRect(0, 0, W, H);
  if (!map) return;
  const stepX = Math.max(1, Math.floor(map.width / 48));
  const stepY = Math.max(1, Math.floor(map.height / 36));
  const tw = W / map.width;
  const th = H / map.height;
  for (let ty = 0; ty < map.height; ty += stepY) {
    for (let tx = 0; tx < map.width; tx += stepX) {
      const type = tileTypeAt(map, tx, ty);
      if (type === null) continue;
      ctx.fillStyle = terrainPaletteHex(type);
      ctx.fillRect(tx * tw, ty * th, Math.ceil(tw * stepX) + 1, Math.ceil(th * stepY) + 1);
    }
  }
}

/** Paint state belongs to this mounted canvas, not React or the simulation. */
class MiniMapCanvasPainter {
  private frameCounter = 0;
  private lastPaint: MiniMapPaintKey | undefined;
  private terrain: CanvasSurface | undefined;
  private animates = false;

  private readonly canvasRef: RefObject<HTMLCanvasElement | null>;
  private readonly worldRef: RefObject<WorldState>;
  private readonly viewRef: RefObject<ViewState>;
  private readonly mapCanvasRef: RefObject<HTMLCanvasElement | null> | undefined;

  constructor(
    canvasRef: RefObject<HTMLCanvasElement | null>,
    worldRef: RefObject<WorldState>,
    viewRef: RefObject<ViewState>,
    mapCanvasRef?: RefObject<HTMLCanvasElement | null>,
  ) {
    this.canvasRef = canvasRef;
    this.worldRef = worldRef;
    this.viewRef = viewRef;
    this.mapCanvasRef = mapCanvasRef;
  }

  dispose(): void {
    disposeCanvasSurface(this.terrain);
    this.terrain = undefined;
    this.lastPaint = undefined;
  }

  paintFrame(revision: number): void {
    this.frameCounter++;
    if (this.lastPaint && !shouldRepaintMiniMap(this.frameCounter)) return;
    const world = this.worldRef.current;
    const camera = this.viewRef.current?.camera;
    const canvas = this.canvasRef.current;
    if (!world || !camera || !canvas) return;

    const mapCanvas = this.mapCanvasRef?.current;
    const camRect = computeMiniMapViewportRect(
      mapCanvas?.offsetWidth || mapCanvas?.clientWidth || 0,
      mapCanvas?.offsetHeight || mapCanvas?.clientHeight || 0,
      world.width, world.height, camera,
    );
    const dpr = getRenderDpr();
    const map = world.worldMap;
    const terrainRevision = getTerrainRevision();
    const pulse = Math.sin(this.frameCounter / 5) > 0 ? 3 : 2;
    const next = { world, map, tick: world.tick, revision, terrainRevision, dpr, viewport: camRect, pulse };
    if (!shouldPaintMiniMap(this.lastPaint, next, this.animates)) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const paintStart = profileStart();
    fitCanvasToDpr(canvas, W, H);
    if (!this.terrain || !this.lastPaint || this.lastPaint.map !== map || this.lastPaint.dpr !== dpr || this.lastPaint.terrainRevision !== terrainRevision) {
      disposeCanvasSurface(this.terrain);
      this.terrain = createCanvasSurface(canvas.width, canvas.height);
      paintMiniMapTerrain(this.terrain, map, dpr);
    }
    this.lastPaint = next;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.terrain, 0, 0, W, H);
    const scaleX = W / world.width;
    const scaleY = H / world.height;
    this.animates = false;
    let leaderSx = -1;
    let leaderSy = -1;
    for (const e of world.entities) {
      if (!e.alive || e.type === EntityType.Grass) continue;
      // Away with the war-band: no village dot while deployed.
      if (e.raidDeploymentId) continue;
      const sx = e.x * scaleX;
      const sy = e.y * scaleY;
      if (e.type === EntityType.Tree) {
        ctx.fillStyle = '#14532d';
        ctx.fillRect(sx - 1, sy - 1, 2, 2);
      } else if (e.type === EntityType.Human || e.type === EntityType.Werewolf) {
        const isLeader = world.villageLeaderId === e.id && !e.faction;
        if (isLeader) {
          leaderSx = sx;
          leaderSy = sy;
        }
        if (e.type === EntityType.Werewolf) {
          if (isActiveMoonHowler(e)) {
            // Pulsing red dot — a Moon Howler is hunting right now.
            this.animates = true;
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(sx - pulse, sy - pulse, pulse * 2, pulse * 2);
          } else {
            ctx.fillStyle = isLeader ? '#fde047' : (SPECIES_CONFIG[e.type]?.color ?? '#7c6f9a');
            ctx.fillRect(sx - 1, sy - 1, isLeader ? 3 : 2, isLeader ? 3 : 2);
          }
        } else {
          ctx.fillStyle = e.faction === 'visitor' ? '#22d3ee' : isLeader ? '#fde047' : '#fbbf24';
          ctx.fillRect(sx - 1, sy - 1, isLeader ? 3 : 2, isLeader ? 3 : 2);
        }
      } else {
        const speciesCfg = SPECIES_CONFIG[e.type];
        if (!speciesCfg) continue;
        ctx.fillStyle = speciesCfg.color;
        ctx.fillRect(sx - 1, sy - 1, 2, 2);
      }
    }

    // Village head — gold ring so they stand out on the mini-map
    if (leaderSx >= 0) {
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(leaderSx + 0.5, leaderSy + 0.5, 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(leaderSx + 0.5, leaderSy + 0.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const b of world.buildings) {
      if (!b.completed) continue;
      const buildingCfg = BUILDING_CONFIGS[b.type];
      if (!buildingCfg) continue;
      const sx = b.x * scaleX;
      const sy = b.y * scaleY;
      ctx.fillStyle = buildingCfg.backgroundColor;
      ctx.fillRect(sx - 2, sy - 2, 4, 3);
    }

    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(camRect.x, camRect.y, camRect.width, camRect.height);
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1;
    ctx.strokeRect(camRect.x, camRect.y, camRect.width, camRect.height);

    // Inner rim
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.strokeRect(0.5, 0.5, W - 1, H - 1);
    profileEnd('render.minimap', paintStart);
  }
}

export default function MiniMap({
  worldRef,
  viewRef,
  onNavigate,
  mapCanvasRef,
}: {
  worldRef: RefObject<WorldState>;
  viewRef: RefObject<ViewState>;
  /** Click-to-navigate: jump the camera to a world coordinate. */
  onNavigate?: (worldX: number, worldY: number) => void;
  /**
   * The live map canvas, so the viewport rectangle is sized from what is actually on screen rather
   * than from the world's dimensions, which ignore window size and zoom.
   */
  mapCanvasRef?: RefObject<HTMLCanvasElement | null>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const painter = new MiniMapCanvasPainter(canvasRef, worldRef, viewRef, mapCanvasRef);
    registerMiniMapFrameDraw(painter.paintFrame.bind(painter));
    return () => {
      registerMiniMapFrameDraw(null);
      painter.dispose();
    };
  }, [worldRef, viewRef, mapCanvasRef]);

  /**
   * The keyboard equivalent of "click to go": jump the camera to the village leader, else the
   * centroid of the living settlers — the same target the `H` hotkey centres on.
   */
  const navigateToVillage = useCallback(() => {
    const world = worldRef.current;
    if (!world || !onNavigate) return;
    const leader = world.entities.find((e) => e.alive && e.id === world.villageLeaderId);
    if (leader) {
      onNavigate(leader.x, leader.y);
      return;
    }
    const settlers = world.entities.filter(
      (e) => e.alive && e.type === EntityType.Human && isPlayerHuman(e),
    );
    if (settlers.length === 0) return;
    const cx = settlers.reduce((sum, e) => sum + e.x, 0) / settlers.length;
    const cy = settlers.reduce((sum, e) => sum + e.y, 0) / settlers.length;
    onNavigate(cx, cy);
  }, [onNavigate, worldRef]);

  return (
    <div className="minimap-frame pointer-events-auto absolute bottom-4 left-4 overflow-hidden shadow-2xl">
      <div className="flex items-center justify-between border-b border-stone-600/60 bg-stone-900/90 px-2 py-0.5">
        <span className="text-[11px] font-bold tracking-wide text-stone-400">MAP</span>
        <span className="text-[10px] text-stone-600">click · Enter</span>
      </div>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        style={{ width: W, height: H }}
        className="block cursor-pointer focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-300 focus-visible:outline-none"
        role="button"
        tabIndex={0}
        aria-label="Mini-map — press Enter to centre the camera on your village"
        title="Mini-map — click, or focus and press Enter, to jump the camera"
        onKeyDown={(e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          navigateToVillage();
        }}
        onClick={(e) => {
          const world = worldRef.current;
          if (!world || !onNavigate) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const px = (e.clientX - rect.left) * (W / rect.width);
          const py = (e.clientY - rect.top) * (H / rect.height);
          onNavigate((px / W) * world.width, (py / H) * world.height);
        }}
      />
    </div>
  );
}
