import { COZY_TOKENS } from "../configs/theme-tokens";
import {
  type CozyAtlasManifest,
  type CozySpriteId,
  type DeskItem,
  type DeskObstacle,
  type DeskState,
  type FontMetricsTable,
  type ItemId,
  type LayoutRect,
  PROP_PRICES,
  type PropInventory,
  type PropKind,
  type TrayFlightState,
} from "../configs/types";
import type { CozyLayoutRects, Match3ToolLayout, Match3ViewLayout } from "../core/cozy-layout";
import { type CozyArtRegistry, drawCozySprite } from "./assets";
import {
  type CozyIconId,
  type HitRegion,
  drawCozyIcon,
  drawJellyButton,
  drawMapleWoodBar,
  drawMockWeChatCapsule,
  fillInsetCrescent,
  pushHitRegion,
} from "./jelly-components";
import { drawCozyStrokeText } from "./stroke-text-cache";
import {
  type FlyingItemTween,
  type MatchBurstTween,
  sampleBurstParticles,
  sampleFlyingItem,
  sampleShuffleFlip,
  sampleTilePopBurst,
  sampleWobbleDeg,
} from "./tween";
import { buildRoundedRectPath } from "./typography";

export interface Match3TraySlotRenderItem {
  readonly itemId: string;
  readonly itemType: ItemId;
  readonly flightState?: TrayFlightState;
}

export interface Match3ClearingTrioRender {
  readonly itemType: ItemId;
  readonly slotIndices: readonly number[];
  readonly elapsedMs: number;
}

export interface Match3BusyShakeState {
  readonly tool: PropKind;
  readonly elapsedMs: number;
}

export interface Match3ViewRenderOptions {
  readonly desk: DeskState;
  readonly tray: readonly Match3TraySlotRenderItem[];
  readonly lockedItemIds?: ReadonlySet<string>;
  readonly flyingTweens?: readonly FlyingItemTween[];
  readonly clearingTrio?: Match3ClearingTrioRender | null;
  readonly burstTweens?: readonly MatchBurstTween[];
  readonly shuffleElapsedMs?: number | null;
  readonly trayWobbleElapsedMs?: number | null;
  readonly busyShake?: Match3BusyShakeState | null;
  readonly blockedItemId?: string | null;
  readonly blockedElapsedMs?: number;
  readonly highlightedItemId?: string | null;
  readonly inventory?: PropInventory | null;
  readonly showToolBadges?: boolean;
  readonly pressedId?: string | null;
  readonly nowMs?: number;
  readonly reducedMotion?: boolean;
  readonly renderMockCapsule?: boolean;
  readonly manifest?: CozyAtlasManifest | null;
  readonly fontMetrics?: FontMetricsTable | null;
}

function drawMaplePlankTabletop(ctx: CanvasRenderingContext2D, layout: CozyLayoutRects): void {
  const { viewport, stageRect, match3 } = layout;
  const wood = COZY_TOKENS.wood;

  ctx.save();
  const baseGrad = ctx.createLinearGradient(0, 0, viewport.width, 0);
  baseGrad.addColorStop(0, COZY_TOKENS.colors.mapleWarm);
  baseGrad.addColorStop(0.3, COZY_TOKENS.colors.maple);
  baseGrad.addColorStop(0.6, COZY_TOKENS.colors.mapleSoft);
  baseGrad.addColorStop(1, COZY_TOKENS.colors.maple);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, viewport.width, viewport.height);

  for (let gx = stageRect.left; gx < stageRect.right; gx += wood.m3FineGrainPitchPx) {
    ctx.fillStyle = "rgba(207, 162, 114, 0.10)";
    ctx.fillRect(gx, 0, 1, viewport.height);
    ctx.fillStyle = "rgba(207, 162, 114, 0.07)";
    ctx.fillRect(gx + 7, 0, 2, viewport.height);
  }

  for (let px = stageRect.left; px < stageRect.right; px += wood.m3PlankPitchPx) {
    ctx.fillStyle = "rgba(184, 137, 88, 0.30)";
    ctx.fillRect(px + wood.m3GrooveStartPx, 0, 1.5, viewport.height);
    ctx.fillStyle = "rgba(255, 246, 230, 0.45)";
    ctx.fillRect(px + wood.m3GrooveMidPx, 0, 1.5, viewport.height);
  }

  ctx.save();
  const glowCx = stageRect.left + stageRect.width * 0.5;
  const glowCy = stageRect.top + stageRect.height * 0.36;
  const rx = Math.max(1, stageRect.width * 0.72);
  const ry = Math.max(1, stageRect.height * 0.46);
  ctx.translate(glowCx, glowCy);
  ctx.scale(rx, ry);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.7);
  glow.addColorStop(0, "rgba(255, 250, 240, 0.55)");
  glow.addColorStop(1, "rgba(255, 250, 240, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const st = match3.stitchRect;
  const stR = COZY_TOKENS.radii.tableStitch;
  buildRoundedRectPath(ctx, st.left - 3, st.top - 3, st.width + 6, st.height + 6, stR + 3);
  ctx.lineWidth = 6;
  ctx.strokeStyle = "rgba(184, 137, 88, 0.10)";
  ctx.stroke();

  buildRoundedRectPath(ctx, st.left + 3, st.top + 3, st.width - 6, st.height - 6, stR - 3);
  ctx.lineWidth = 6;
  ctx.strokeStyle = "rgba(247, 226, 198, 0.25)";
  ctx.stroke();

  ctx.save();
  ctx.setLineDash([8, 6]);
  buildRoundedRectPath(ctx, st.left + 1.5, st.top + 1.5, st.width - 3, st.height - 3, stR - 1.5);
  ctx.lineWidth = COZY_TOKENS.strokes.stitch;
  ctx.strokeStyle = COZY_TOKENS.colors.mapleStitch;
  ctx.stroke();
  ctx.restore();

  const mat = match3.matRect;
  ctx.save();
  buildRoundedRectPath(ctx, mat.left, mat.top, mat.width, mat.height, COZY_TOKENS.radii.tableMat);
  ctx.clip();
  const mcx = mat.left + mat.width * 0.5;
  const mcy = mat.top + mat.height * 0.45;
  ctx.translate(mcx, mcy);
  ctx.scale(Math.max(1, mat.width * 0.5), Math.max(1, mat.height * 0.5));
  const matGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  matGrad.addColorStop(0, "rgba(255, 249, 238, 0.55)");
  matGrad.addColorStop(0.7, "rgba(255, 249, 238, 0.12)");
  matGrad.addColorStop(0.72, "rgba(255, 249, 238, 0)");
  matGrad.addColorStop(1, "rgba(255, 249, 238, 0)");
  ctx.fillStyle = matGrad;
  ctx.fillRect(-1.2, -1.2, 2.4, 2.4);
  ctx.restore();
  ctx.restore();
}

function drawMatch3TopBar(
  ctx: CanvasRenderingContext2D,
  topBar: Match3ViewLayout["topBar"],
  pressedId: string | null,
  hitRegions: HitRegion[],
  fontMetrics?: FontMetricsTable | null,
): void {
  const back = topBar.backBtnRect;
  const backPressed = pressedId === "M3_BACK";
  drawJellyButton(ctx, {
    x: back.left,
    y: back.top,
    w: back.width,
    h: back.height,
    radius: back.width / 2,
    variant: "peach",
    lipHeight: 4,
    gradient: "radial",
    highlightTier: "roundBtn",
    dropShadowY: 3,
    pressed: backPressed,
  });
  const arrowSize = Math.round(back.width * (22 / 40));
  drawCozyIcon(
    ctx,
    "back_arrow",
    back.left + (back.width - arrowSize) / 2,
    back.top + (back.height - arrowSize) / 2 - 1,
    arrowSize,
  );
  pushHitRegion(hitRegions, "M3_BACK", back);

  const plate = topBar.levelPlateRect;
  drawJellyButton(ctx, {
    x: plate.left,
    y: plate.top,
    w: plate.width,
    h: plate.height,
    radius: COZY_TOKENS.radii.levelPlate,
    variant: "honey",
    lipHeight: 5,
    topHighlightHeight: 2,
    topHighlightColor: "rgba(255, 255, 255, 0.55)",
    gradient: "linear",
    highlightTier: "none",
    dropShadowY: 3,
  });

  const rivetCfg = COZY_TOKENS.layout390x844.match3.topBar;
  const rivetR = rivetCfg.rivetSize / 2;
  const rivetY = plate.top + plate.height / 2 - 1.5;
  const rivetXs: readonly [number, number] = [
    plate.left + 3 + rivetCfg.rivetOffsetPx + rivetR,
    plate.right - 3 - rivetCfg.rivetOffsetPx - rivetR,
  ];
  for (const rx of rivetXs) {
    ctx.beginPath();
    ctx.arc(rx, rivetY, rivetR, 0, Math.PI * 2);
    ctx.fillStyle = COZY_TOKENS.colors.honeyLip;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(rx, rivetY - 0.5, rivetR * 0.7, Math.PI, Math.PI * 2);
    ctx.fillStyle = "rgba(90, 58, 40, 0.35)";
    ctx.fill();
  }

  drawCozyStrokeText(
    ctx,
    topBar.levelTextRect.left + topBar.levelTextRect.width / 2,
    topBar.levelTextRect.top + topBar.levelTextRect.height / 2 - 1.5,
    {
      text: topBar.levelLabel,
      fontSize: topBar.levelTextBox.fontSize,
      strokeWidth: topBar.levelTextBox.strokeW,
      ...(fontMetrics ? { fontMetrics } : {}),
    },
  );
}

function drawGroovedMapleTray(
  ctx: CanvasRenderingContext2D,
  trayLayout: Match3ViewLayout["tray"],
  wobbleDeg: number,
): void {
  const tr = trayLayout.containerRect;
  ctx.save();
  if (wobbleDeg !== 0) {
    const cx = tr.left + tr.width / 2;
    const cy = tr.top + tr.height / 2;
    ctx.translate(cx, cy);
    ctx.rotate((wobbleDeg * Math.PI) / 180);
    ctx.translate(-cx, -cy);
  }

  drawMapleWoodBar(ctx, {
    x: tr.left,
    y: tr.top,
    w: tr.width,
    h: tr.height,
    radius: COZY_TOKENS.radii.tray,
    grainPitchPx: COZY_TOKENS.wood.trayGrainPitchPx,
    grainAlpha: 0.14,
  });

  const slotR = COZY_TOKENS.radii.traySlot;
  for (const well of trayLayout.slotWells) {
    ctx.save();
    buildRoundedRectPath(ctx, well.left, well.top, well.width, well.height, slotR);
    ctx.clip();
    const grad = ctx.createLinearGradient(0, well.top, 0, well.bottom);
    grad.addColorStop(0, COZY_TOKENS.colors.mapleGroove);
    grad.addColorStop(1, COZY_TOKENS.colors.mapleSlotBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(well.left, well.top, well.width, well.height);
    fillInsetCrescent(
      ctx,
      well.left,
      well.top,
      well.width,
      well.height,
      slotR,
      3,
      "rgba(140, 98, 58, 0.38)",
    );
    fillInsetCrescent(
      ctx,
      well.left,
      well.top,
      well.width,
      well.height,
      slotR,
      -2,
      "rgba(255, 241, 222, 0.6)",
    );
    ctx.restore();
  }
  ctx.restore();
}

function areBoardItemsOverlapping(a: DeskItem, b: DeskItem): boolean {
  if (a.hx >= 0 && b.hx >= 0) {
    return Math.abs(a.hx - b.hx) <= 1 && Math.abs(a.hy - b.hy) <= 1;
  }
  const ox = Math.min(a.x, b.x) + 48 - Math.max(a.x, b.x);
  const oy = Math.min(a.y, b.y) + 52 - Math.max(a.y, b.y);
  return ox > 6 && oy > 6;
}

function isBoardItemCoveredByOther(item: DeskItem, other: DeskItem): boolean {
  if (other.id === item.id || other.zone !== "board") return false;
  if (other.layer > item.layer) {
    return areBoardItemsOverlapping(item, other);
  }
  if (other.layer === item.layer && other.hx === item.hx && other.hy === item.hy) {
    return (other.folderDepth ?? 0) > (item.folderDepth ?? 0);
  }
  return false;
}

function isBoardItemCoveredByObstacle(item: DeskItem, obstacles: readonly DeskObstacle[]): boolean {
  for (const obs of obstacles) {
    const active = obs.kind !== "napping_duck" || obs.remainingZzz > 0;
    if (active && obs.layer > item.layer) {
      if (Math.abs(obs.hx - item.hx) <= 1 && Math.abs(obs.hy - item.hy) <= 1) {
        return true;
      }
    }
  }
  return false;
}

function isStackItemCovered(item: DeskItem, items: readonly DeskItem[]): boolean {
  const idx = item.stackIndex ?? 0;
  return items.some(
    (u) => u.zone === "stack" && u.stackSide === item.stackSide && (u.stackIndex ?? 0) > idx,
  );
}

function isDeskItemCovered(item: DeskItem, desk: DeskState): boolean {
  if (item.zone === "hold") return false;
  if (item.zone === "stack") return isStackItemCovered(item, desk.items);
  if (desk.items.some((u) => isBoardItemCoveredByOther(item, u))) return true;
  return isBoardItemCoveredByObstacle(item, desk.obstacles);
}

function computeFallbackLockedSet(desk: DeskState): ReadonlySet<string> {
  const locked = new Set<string>();
  for (const item of desk.items) {
    if (isDeskItemCovered(item, desk)) {
      locked.add(item.id);
    }
  }
  return locked;
}

interface TileVisualParams {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly spriteId: CozySpriteId;
  readonly locked: boolean;
  readonly scale?: number;
  readonly scaleX?: number;
  readonly rotateDeg?: number;
  readonly alpha?: number;
  readonly folderCount?: number;
  readonly highlighted?: boolean;
}

function drawFolderCountBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  count: number,
  fontMetrics?: FontMetricsTable | null,
): void {
  const bw = 22;
  const bh = 16;
  const bx = x + w - bw + 2;
  const by = y + h - bh + 1;
  drawJellyButton(ctx, {
    x: bx,
    y: by,
    w: bw,
    h: bh,
    radius: 8,
    variant: "honey",
    borderWidth: 2,
    lipHeight: 2,
    highlightTier: "none",
    dropShadowY: 1,
  });
  drawCozyStrokeText(ctx, bx + bw / 2, by + bh / 2 - 0.5, {
    text: `×${count}`,
    fontSize: 10,
    strokeWidth: 3.2,
    dropShadowOffsetY: 1,
    ...(fontMetrics ? { fontMetrics } : {}),
  });
}

function applyTileTransformAndAlpha(
  ctx: CanvasRenderingContext2D,
  params: TileVisualParams,
  sx: number,
  sy: number,
): void {
  if (params.alpha !== undefined && params.alpha < 1) {
    ctx.globalAlpha *= Math.max(0, params.alpha);
  }
  const deg = params.rotateDeg ?? 0;
  if (sx === 1 && sy === 1 && deg === 0) return;
  const cx = params.x + params.w / 2;
  const cy = params.y + params.h / 2;
  ctx.translate(cx, cy);
  if (deg !== 0) {
    ctx.rotate((deg * Math.PI) / 180);
  }
  ctx.scale(sx, sy);
  ctx.translate(-cx, -cy);
}

function paintTileOverlayEffects(
  ctx: CanvasRenderingContext2D,
  params: TileVisualParams,
  r: number,
  fontMetrics?: FontMetricsTable | null,
): void {
  const { x, y, w, h } = params;
  if (params.folderCount && params.folderCount > 1) {
    drawFolderCountBadge(ctx, x, y, w, h, params.folderCount, fontMetrics);
  }
  if (params.locked) {
    buildRoundedRectPath(ctx, x, y, w, h, r);
    ctx.fillStyle = COZY_TOKENS.colors.tileLockedVeil;
    ctx.fill();
  } else if (params.highlighted) {
    buildRoundedRectPath(ctx, x - 2, y - 2, w + 4, h + 4, r + 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = COZY_TOKENS.colors.honey;
    ctx.stroke();
  }
}

function drawCozyTileCard(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  params: TileVisualParams,
  boardScale: number,
  manifest?: CozyAtlasManifest | null,
  fontMetrics?: FontMetricsTable | null,
): void {
  const { x, y, w, h } = params;
  const s = params.scale ?? 1;
  const sx = (params.scaleX ?? 1) * s;
  if (sx <= 0.01 || s <= 0.01) return;

  const r = COZY_TOKENS.radii.tile * boardScale;
  const bw = COZY_TOKENS.strokes.tile;
  const lipH = 5 * boardScale;

  ctx.save();
  applyTileTransformAndAlpha(ctx, params, sx, s);

  buildRoundedRectPath(ctx, x, y + 2 * boardScale, w, h, r);
  ctx.fillStyle = COZY_TOKENS.colors.cocoaDropShadow;
  ctx.fill();

  const ix = x + bw;
  const iy = y + bw;
  const iw = Math.max(0, w - bw * 2);
  const ih = Math.max(0, h - bw * 2);
  const ir = Math.max(0, r - bw);

  ctx.save();
  buildRoundedRectPath(ctx, ix, iy, iw, ih, ir);
  ctx.clip();
  ctx.fillStyle = COZY_TOKENS.colors.tileFace;
  ctx.fillRect(ix - 1, iy - 1, iw + 2, ih + 2);
  fillInsetCrescent(ctx, ix, iy, iw, ih, ir, 2 * boardScale, COZY_TOKENS.colors.tileHi);
  fillInsetCrescent(ctx, ix, iy, iw, ih, ir, -lipH, COZY_TOKENS.colors.tileLip);
  ctx.restore();

  buildRoundedRectPath(ctx, x + bw / 2, y + bw / 2, w - bw, h - bw, Math.max(0, r - bw / 2));
  ctx.lineWidth = bw;
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.stroke();

  const iconSize = 36 * boardScale;
  const iconX = x + (w - iconSize) / 2;
  const iconY = y + (h - 5 * boardScale - iconSize) / 2;
  drawCozySprite(ctx, art, manifest, params.spriteId, iconX, iconY, iconSize, iconSize, {
    contain: true,
  });

  paintTileOverlayEffects(ctx, params, r, fontMetrics);
  ctx.restore();
}

function resolveFieldItemRect(
  item: DeskItem,
  layout: CozyLayoutRects,
  boardMap: ReadonlyMap<string, LayoutRect>,
): { readonly x: number; readonly y: number; readonly w: number; readonly h: number } {
  const m3 = layout.match3;
  const w = m3.tileWidth;
  const h = m3.tileHeight;

  if (item.zone === "board") {
    const pre = boardMap.get(item.id);
    if (pre) return { x: pre.left, y: pre.top, w: pre.width, h: pre.height };
  }
  return {
    x: layout.stageRect.left + item.x * layout.uScale,
    y: layout.stageRect.top + item.y * layout.vScale,
    w,
    h,
  };
}

function resolveObstacleRect(
  obs: DeskObstacle,
  layout: CozyLayoutRects,
  obstacleMap: ReadonlyMap<string, LayoutRect>,
): { readonly x: number; readonly y: number; readonly w: number; readonly h: number } {
  const pre = obstacleMap.get(obs.id);
  if (pre) {
    return { x: pre.left, y: pre.top, w: pre.width, h: pre.height };
  }
  return {
    x: layout.stageRect.left + obs.x * layout.uScale,
    y: layout.stageRect.top + obs.y * layout.vScale,
    w: layout.match3.tileWidth,
    h: layout.match3.tileHeight,
  };
}

function drawDeskObstacleCard(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  obs: DeskObstacle,
  layout: CozyLayoutRects,
  obstacleMap: ReadonlyMap<string, LayoutRect>,
  manifest?: CozyAtlasManifest | null,
  fontMetrics?: FontMetricsTable | null,
): void {
  if (obs.kind === "napping_duck" && obs.remainingZzz <= 0) return;

  const { x, y, w, h } = resolveObstacleRect(obs, layout, obstacleMap);
  if (obs.kind === "napping_duck") {
    drawCozyTileCard(
      ctx,
      art,
      { x, y, w, h, spriteId: "napping_duck", locked: false },
      layout.match3.boardScale,
      manifest,
      fontMetrics,
    );
    drawJellyButton(ctx, {
      x: x + w - 24,
      y: y - 7,
      w: 28,
      h: 18,
      radius: 9,
      variant: "sky",
      borderWidth: 2,
      lipHeight: 2,
      highlightTier: "none",
      dropShadowY: 1,
    });
    drawCozyStrokeText(ctx, x + w - 10, y + 2, {
      text: `Z${obs.remainingZzz}`,
      fontSize: 11,
      strokeWidth: 3.5,
      dropShadowOffsetY: 1,
      ...(fontMetrics ? { fontMetrics } : {}),
    });
    return;
  }

  drawJellyButton(ctx, {
    x,
    y,
    w,
    h,
    radius: COZY_TOKENS.radii.tile * layout.match3.boardScale,
    variant: obs.kind === "coaster" ? "peach" : "honey",
    borderWidth: COZY_TOKENS.strokes.tile,
    lipHeight: 4,
    highlightTier: "none",
    dropShadowY: 2,
  });
}

function buildFieldTileVisualParams(
  item: DeskItem,
  pos: { readonly x: number; readonly y: number; readonly w: number; readonly h: number },
  locked: boolean,
  flipScaleX: number,
  opts: Match3ViewRenderOptions,
): TileVisualParams {
  const hitId = `TILE_${item.id}`;
  const pressed = !locked && opts.pressedId === hitId;
  const wobbled =
    opts.blockedItemId === item.id
      ? sampleWobbleDeg(opts.blockedElapsedMs ?? 0, opts.reducedMotion === true)
      : 0;
  const depth = item.folderDepth ?? 0;
  return {
    x: pos.x,
    y: pos.y,
    w: pos.w,
    h: pos.h,
    spriteId: item.stickyCovered ? "cream_lid" : item.itemType,
    locked,
    scale: pressed ? 0.93 : 1,
    scaleX: flipScaleX,
    rotateDeg: wobbled,
    folderCount: depth > 0 ? depth + 1 : 0,
    highlighted: opts.highlightedItemId === item.id,
  };
}

function resolveShuffleFlipScaleX(opts: Match3ViewRenderOptions): number {
  if (opts.shuffleElapsedMs === undefined || opts.shuffleElapsedMs === null) {
    return 1;
  }
  return sampleShuffleFlip(opts.shuffleElapsedMs, opts.reducedMotion === true).scaleX;
}

type PlayfieldRenderable =
  | {
      readonly kind: "item";
      readonly zIndex: number;
      readonly layer: number;
      readonly item: DeskItem;
    }
  | {
      readonly kind: "obstacle";
      readonly zIndex: number;
      readonly layer: number;
      readonly obs: DeskObstacle;
    };

function buildInterleavedPlayfieldList(desk: DeskState): readonly PlayfieldRenderable[] {
  const list: PlayfieldRenderable[] = [];
  for (const item of desk.items) {
    list.push({ kind: "item", zIndex: item.zIndex, layer: item.layer, item });
  }
  for (const obs of desk.obstacles) {
    if (obs.kind === "napping_duck" && obs.remainingZzz <= 0) continue;
    list.push({ kind: "obstacle", zIndex: obs.zIndex, layer: obs.layer, obs });
  }
  list.sort((a, b) => a.zIndex - b.zIndex || a.layer - b.layer);
  return list;
}

function drawPlayfieldTiles(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  layout: CozyLayoutRects,
  opts: Match3ViewRenderOptions,
  hitRegions: HitRegion[],
): void {
  const lockedSet = opts.lockedItemIds ?? computeFallbackLockedSet(opts.desk);
  const boardMap = new Map<string, LayoutRect>();
  for (const bt of layout.match3.boardTiles) {
    boardMap.set(bt.id, bt.rect);
  }
  const obstacleMap = new Map<string, LayoutRect>();
  for (const bo of layout.match3.boardObstacles) {
    obstacleMap.set(bo.id, bo.rect);
  }

  const flipScaleX = resolveShuffleFlipScaleX(opts);
  const renderables = buildInterleavedPlayfieldList(opts.desk);
  const manifest = opts.manifest ?? art.manifest;
  const fontMetrics = opts.fontMetrics ?? null;

  for (const entry of renderables) {
    if (entry.kind === "obstacle") {
      drawDeskObstacleCard(ctx, art, entry.obs, layout, obstacleMap, manifest, fontMetrics);
      continue;
    }
    const item = entry.item;
    const pos = resolveFieldItemRect(item, layout, boardMap);
    const locked = lockedSet.has(item.id);
    const params = buildFieldTileVisualParams(item, pos, locked, flipScaleX, opts);
    drawCozyTileCard(ctx, art, params, layout.match3.boardScale, manifest, fontMetrics);
    pushHitRegion(hitRegions, `TILE_${item.id}`, {
      left: pos.x,
      top: pos.y,
      width: pos.w,
      height: pos.h,
      right: pos.x + pos.w,
      bottom: pos.y + pos.h,
    });
  }
}

function drawLandedTrayTiles(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  m3: Match3ViewLayout,
  opts: Match3ViewRenderOptions,
  flyingIds: ReadonlySet<string>,
  trayWobbleDeg: number,
): void {
  const slotScale = COZY_TOKENS.layout390x844.match3.tile.slotScale;
  const manifest = opts.manifest ?? art.manifest;
  const fontMetrics = opts.fontMetrics ?? null;

  for (let i = 0; i < opts.tray.length; i++) {
    const entry = opts.tray[i];
    const slotRect = m3.tray.slotTileRects[i];
    if (!entry || !slotRect) continue;
    if (entry.flightState === "flying" && flyingIds.has(entry.itemId)) continue;

    const cx = slotRect.left + slotRect.width / 2;
    const cy = slotRect.top + slotRect.height / 2;
    drawCozyTileCard(
      ctx,
      art,
      {
        x: cx - m3.tileWidth / 2,
        y: cy - m3.tileHeight / 2,
        w: m3.tileWidth,
        h: m3.tileHeight,
        spriteId: entry.itemType,
        locked: false,
        scale: slotScale,
        rotateDeg: trayWobbleDeg,
      },
      m3.boardScale,
      manifest,
      fontMetrics,
    );
  }
}

function drawClearingPopTiles(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  m3: Match3ViewLayout,
  trio: Match3ClearingTrioRender,
  reducedMotion: boolean,
  manifest?: CozyAtlasManifest | null,
  fontMetrics?: FontMetricsTable | null,
): void {
  const pop = sampleTilePopBurst(trio.elapsedMs, reducedMotion);
  if (pop.done) return;
  for (const idx of trio.slotIndices) {
    const slotRect = m3.tray.slotTileRects[idx];
    if (!slotRect) continue;
    const cx = slotRect.left + slotRect.width / 2;
    const cy = slotRect.top + slotRect.height / 2;
    drawCozyTileCard(
      ctx,
      art,
      {
        x: cx - m3.tileWidth / 2,
        y: cy - m3.tileHeight / 2,
        w: m3.tileWidth,
        h: m3.tileHeight,
        spriteId: trio.itemType,
        locked: false,
        scale: pop.scale,
        alpha: pop.alpha,
      },
      m3.boardScale,
      manifest,
      fontMetrics,
    );
  }
}

function drawTrayAndInFlightTiles(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  layout: CozyLayoutRects,
  opts: Match3ViewRenderOptions,
  trayWobbleDeg: number,
): void {
  const m3 = layout.match3;
  const manifest = opts.manifest ?? art.manifest;
  const fontMetrics = opts.fontMetrics ?? null;
  const flyingTweens = opts.flyingTweens ?? [];
  const flyingIds = new Set<string>(flyingTweens.map((ft) => ft.itemId));

  drawLandedTrayTiles(ctx, art, m3, opts, flyingIds, trayWobbleDeg);

  if (opts.clearingTrio) {
    drawClearingPopTiles(
      ctx,
      art,
      m3,
      opts.clearingTrio,
      opts.reducedMotion === true,
      manifest,
      fontMetrics,
    );
  }

  const slotScale = COZY_TOKENS.layout390x844.match3.tile.slotScale;
  const nowMs = opts.nowMs ?? 0;
  for (const ft of flyingTweens) {
    const sampled = sampleFlyingItem(ft, nowMs, opts.reducedMotion === true, slotScale);
    drawCozyTileCard(
      ctx,
      art,
      {
        x: sampled.x,
        y: sampled.y,
        w: m3.tileWidth,
        h: m3.tileHeight,
        spriteId: ft.itemType,
        locked: false,
        scale: sampled.scale,
      },
      m3.boardScale,
      manifest,
      fontMetrics,
    );
  }
}

function drawBurstParticlesLayer(
  ctx: CanvasRenderingContext2D,
  burstTweens: readonly MatchBurstTween[] | undefined,
  nowMs: number,
  reducedMotion: boolean,
): void {
  if (!burstTweens || burstTweens.length === 0) return;
  for (const burst of burstTweens) {
    const particles = sampleBurstParticles(burst, nowMs, reducedMotion);
    for (const p of particles) {
      if (p.scale <= 0.02 || p.alpha <= 0.02) continue;
      ctx.save();
      ctx.globalAlpha *= p.alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.5 * p.scale, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.lineWidth = Math.max(1, 2 * p.scale);
      ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;
      ctx.stroke();
      ctx.restore();
    }
  }
}

const TOOL_ICON_MAP: Readonly<Record<Match3ToolLayout["id"], CozyIconId>> = {
  undo: "undo",
  shuffle: "shuffle",
  moveOut: "moveOut",
};

const TOOL_HIT_MAP: Readonly<Record<Match3ToolLayout["id"], string>> = {
  undo: "TOOL_UNDO",
  shuffle: "TOOL_SHUFFLE",
  moveOut: "TOOL_MOVE_OUT",
};

function drawToolBadgePill(
  ctx: CanvasRenderingContext2D,
  btnRect: LayoutRect,
  toolId: Match3ToolLayout["id"],
  count: number,
  fontMetrics?: FontMetricsTable | null,
): void {
  if (count > 0) {
    const w = 22;
    const h = 18;
    const x = btnRect.right - w + 4;
    const y = btnRect.top - 6;
    drawJellyButton(ctx, {
      x,
      y,
      w,
      h,
      radius: 9,
      variant: "sky",
      borderWidth: 2,
      lipHeight: 2,
      highlightTier: "none",
      dropShadowY: 1,
    });
    drawCozyStrokeText(ctx, x + w / 2, y + h / 2 - 0.5, {
      text: String(count),
      fontSize: 11,
      strokeWidth: 3.5,
      dropShadowOffsetY: 1,
      ...(fontMetrics ? { fontMetrics } : {}),
    });
    return;
  }

  const priceText = String(PROP_PRICES[toolId]);
  const w = 46;
  const h = 19;
  const x = btnRect.right - w + 4;
  const y = btnRect.top - 7;
  drawJellyButton(ctx, {
    x,
    y,
    w,
    h,
    radius: 9.5,
    variant: "honey",
    borderWidth: 2,
    lipHeight: 2,
    highlightTier: "none",
    dropShadowY: 1,
  });
  drawCozyIcon(ctx, "coin_mini", x + 4, y + 3.5, 12);
  drawCozyStrokeText(ctx, x + 28, y + h / 2 - 0.5, {
    text: priceText,
    fontSize: 10.5,
    strokeWidth: 3.4,
    dropShadowOffsetY: 1,
    ...(fontMetrics ? { fontMetrics } : {}),
  });
}

function drawOneToolButton(
  ctx: CanvasRenderingContext2D,
  tool: Match3ToolLayout,
  opts: Match3ViewRenderOptions,
): string {
  const fontMetrics = opts.fontMetrics ?? null;
  const hitId = TOOL_HIT_MAP[tool.id];
  const pressed = opts.pressedId === hitId;
  const shaking =
    opts.busyShake?.tool === tool.id
      ? sampleWobbleDeg(opts.busyShake.elapsedMs, opts.reducedMotion === true, 450)
      : 0;
  const b = tool.btnRect;

  ctx.save();
  if (shaking !== 0) {
    const cx = b.left + b.width / 2;
    const cy = b.top + b.height / 2;
    ctx.translate(cx, cy);
    ctx.rotate((shaking * Math.PI) / 180);
    ctx.translate(-cx, -cy);
  }

  drawJellyButton(ctx, {
    x: b.left,
    y: b.top,
    w: b.width,
    h: b.height,
    radius: COZY_TOKENS.radii.jellyBtn,
    variant: tool.variant,
    lipHeight: 5,
    highlightTier: "jellyStd",
    dropShadowY: 3,
    pressed,
  });

  ctx.save();
  if (pressed) {
    const cx = b.left + b.width / 2;
    const cy = b.top + b.height / 2;
    ctx.translate(cx, cy);
    ctx.scale(0.93, 0.93);
    ctx.translate(-cx, -cy);
  }
  drawCozyIcon(
    ctx,
    TOOL_ICON_MAP[tool.id],
    tool.iconRect.left,
    tool.iconRect.top,
    tool.iconRect.width,
  );
  drawCozyStrokeText(
    ctx,
    tool.textRect.left + tool.textRect.width / 2,
    tool.textRect.top + tool.textRect.height / 2,
    {
      text: tool.label,
      fontSize: tool.textBox.fontSize,
      strokeWidth: tool.textBox.strokeW,
      ...(fontMetrics ? { fontMetrics } : {}),
    },
  );
  ctx.restore();

  if (opts.showToolBadges && opts.inventory) {
    drawToolBadgePill(ctx, b, tool.id, opts.inventory[tool.id], fontMetrics);
  }
  ctx.restore();
  return hitId;
}

function drawBottomTools(
  ctx: CanvasRenderingContext2D,
  tools: Match3ViewLayout["tools"],
  opts: Match3ViewRenderOptions,
  hitRegions: HitRegion[],
): void {
  for (const tool of tools) {
    const hitId = drawOneToolButton(ctx, tool, opts);
    pushHitRegion(hitRegions, hitId, tool.btnRect);
  }
}

export function drawMatch3View(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  layout: CozyLayoutRects,
  opts: Match3ViewRenderOptions,
  hitRegions: HitRegion[],
): void {
  const manifest = opts.manifest ?? art.manifest;
  const fontMetrics = opts.fontMetrics ?? null;
  const reduced = opts.reducedMotion === true;
  const trayWobbleDeg =
    opts.trayWobbleElapsedMs !== undefined && opts.trayWobbleElapsedMs !== null
      ? sampleWobbleDeg(opts.trayWobbleElapsedMs, reduced)
      : 0;

  drawMaplePlankTabletop(ctx, layout);
  drawMatch3TopBar(ctx, layout.match3.topBar, opts.pressedId ?? null, hitRegions, fontMetrics);
  drawGroovedMapleTray(ctx, layout.match3.tray, trayWobbleDeg);

  drawPlayfieldTiles(ctx, art, layout, opts, hitRegions);
  drawTrayAndInFlightTiles(ctx, art, layout, opts, trayWobbleDeg);

  const peek = layout.match3.tray.peekDuckRect;
  drawCozySprite(
    ctx,
    art,
    manifest,
    "mascot_peek_duck",
    peek.left,
    peek.top,
    peek.width,
    peek.height,
    { contain: true },
  );

  drawBottomTools(ctx, layout.match3.tools, opts, hitRegions);
  drawBurstParticlesLayer(ctx, opts.burstTweens, opts.nowMs ?? 0, reduced);

  if (opts.renderMockCapsule === true) {
    drawMockWeChatCapsule(ctx, layout.capsuleRect);
  }
}
