import { COZY_TOKENS } from "../configs/theme-tokens";
import type { FontMetricsTable, LayoutRect } from "../configs/types";
import { drawCozyStrokeText } from "./stroke-text-cache";
import { applyLogicalShadow, buildRoundedRectPath, clearShadow } from "./typography";

export interface HitRegion {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export function pushHitRegion(hitRegions: HitRegion[], id: string, rect: LayoutRect): void {
  hitRegions.push({
    id,
    x: rect.left,
    y: rect.top,
    w: rect.width,
    h: rect.height,
  });
}

export function pushBoxHitRegion(
  hitRegions: HitRegion[],
  id: string,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  hitRegions.push({ id, x, y, w, h });
}

export function findTopHitRegion(
  hitRegions: readonly HitRegion[],
  x: number,
  y: number,
): HitRegion | null {
  for (let i = hitRegions.length - 1; i >= 0; i--) {
    const r = hitRegions[i];
    if (r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      return r;
    }
  }
  return null;
}

export type JellyVariant = "mint" | "honey" | "peach" | "sky";
export type HighlightTier = "ctaLarge" | "jellyStd" | "roundBtn" | "miniPlus" | "none";

interface JellyPaletteSpec {
  readonly base: string;
  readonly top: string;
  readonly lip: string;
}

const JELLY_PALETTES: Readonly<Record<JellyVariant, JellyPaletteSpec>> = {
  mint: {
    base: COZY_TOKENS.colors.mint,
    top: COZY_TOKENS.colors.mintTop,
    lip: COZY_TOKENS.colors.mintLip,
  },
  honey: {
    base: COZY_TOKENS.colors.honey,
    top: COZY_TOKENS.colors.honeyTop,
    lip: COZY_TOKENS.colors.honeyLip,
  },
  peach: {
    base: COZY_TOKENS.colors.peach,
    top: COZY_TOKENS.colors.peachTop,
    lip: COZY_TOKENS.colors.peachLip,
  },
  sky: {
    base: COZY_TOKENS.colors.sky,
    top: COZY_TOKENS.colors.skyTop,
    lip: COZY_TOKENS.colors.skyLip,
  },
};

export function fillInsetCrescent(
  ctx: CanvasRenderingContext2D,
  ix: number,
  iy: number,
  iw: number,
  ih: number,
  ir: number,
  offsetY: number,
  color: string,
): void {
  if (offsetY === 0 || iw <= 0 || ih <= 0) return;
  const r = Math.max(0, Math.min(ir, iw / 2, ih / 2));
  const pad = Math.abs(offsetY) + 4;
  ctx.beginPath();
  ctx.rect(ix - pad, iy - pad, iw + pad * 2, ih + pad * 2);
  const sy = iy + offsetY;
  ctx.moveTo(ix + r, sy);
  ctx.arcTo(ix + iw, sy, ix + iw, sy + ih, r);
  ctx.arcTo(ix + iw, sy + ih, ix, sy + ih, r);
  ctx.arcTo(ix, sy + ih, ix, sy, r);
  ctx.arcTo(ix, sy, ix + iw, sy, r);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill("evenodd");
}

export function drawSpecularHighlight(
  ctx: CanvasRenderingContext2D,
  padLeft: number,
  padTop: number,
  tier: HighlightTier,
  alphaOverride?: number,
): void {
  if (tier === "none") return;
  const spec = COZY_TOKENS.highlights[tier];
  const cx = padLeft + spec.left + spec.w / 2;
  const cy = padTop + spec.top + spec.h / 2;
  const alpha = alphaOverride ?? spec.alpha;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((spec.rotateDeg * Math.PI) / 180);
  ctx.beginPath();
  ctx.ellipse(0, 0, spec.w / 2, spec.h / 2, 0, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
  ctx.fill();
  ctx.restore();
}

export interface JellyButtonOptions {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly variant: JellyVariant;
  readonly radius?: number;
  readonly borderWidth?: number;
  readonly lipHeight?: number;
  readonly topHighlightHeight?: number;
  readonly topHighlightColor?: string;
  readonly gradient?: "flat" | "linear" | "radial";
  readonly highlightTier?: HighlightTier;
  readonly dropShadowY?: number;
  readonly dropShadowColor?: string;
  readonly ambientShadow?: boolean;
  readonly pressed?: boolean;
  readonly scale?: number;
  readonly label?: string;
  readonly fontSize?: number;
  readonly strokeWidth?: number;
  readonly labelOffsetY?: number;
  readonly fontMetrics?: FontMetricsTable | null;
}

function fillJellyFace(
  ctx: CanvasRenderingContext2D,
  ix: number,
  iy: number,
  iw: number,
  ih: number,
  palette: JellyPaletteSpec,
  mode: "flat" | "linear" | "radial",
): void {
  if (mode === "linear") {
    const grad = ctx.createLinearGradient(0, iy, 0, iy + ih);
    grad.addColorStop(0, palette.top);
    grad.addColorStop(0.6, palette.base);
    grad.addColorStop(1, palette.base);
    ctx.fillStyle = grad;
  } else if (mode === "radial") {
    const gx = ix + iw * 0.38;
    const gy = iy + ih * 0.32;
    const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.max(iw, ih) * 0.65);
    grad.addColorStop(0, palette.top);
    grad.addColorStop(1, palette.base);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = palette.base;
  }
  ctx.fillRect(ix - 1, iy - 1, iw + 2, ih + 2);
}

function paintOuterShadows(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  dropY: number,
  dropColor: string,
  ambient: boolean,
): void {
  if (ambient) {
    ctx.save();
    applyLogicalShadow(ctx, COZY_TOKENS.colors.cocoaDropShadow, 10, 18);
    buildRoundedRectPath(ctx, x, y, w, h, radius);
    ctx.fillStyle = COZY_TOKENS.colors.cocoaStroke;
    ctx.fill();
    clearShadow(ctx);
    ctx.restore();
  }
  if (dropY > 0) {
    buildRoundedRectPath(ctx, x, y + dropY, w, h, radius);
    ctx.fillStyle = dropColor;
    ctx.fill();
  }
}

function applyCenterScale(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  scale: number,
): void {
  if (scale === 1) return;
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.translate(-cx, -cy);
}

function paintJellyInnerPadding(
  ctx: CanvasRenderingContext2D,
  opts: JellyButtonOptions,
  palette: JellyPaletteSpec,
  bw: number,
  radius: number,
): void {
  const ix = opts.x + bw;
  const iy = opts.y + bw;
  const iw = Math.max(0, opts.w - bw * 2);
  const ih = Math.max(0, opts.h - bw * 2);
  const ir = Math.max(0, radius - bw);
  const lipH = opts.lipHeight ?? 5;
  const topHiH = opts.topHighlightHeight ?? 0;

  ctx.save();
  buildRoundedRectPath(ctx, ix, iy, iw, ih, ir);
  ctx.clip();
  fillJellyFace(ctx, ix, iy, iw, ih, palette, opts.gradient ?? "flat");
  if (topHiH > 0) {
    const hiColor = opts.topHighlightColor ?? "rgba(255, 255, 255, 0.52)";
    fillInsetCrescent(ctx, ix, iy, iw, ih, topHiH ? ir : 0, topHiH, hiColor);
  }
  if (lipH > 0) {
    fillInsetCrescent(ctx, ix, iy, iw, ih, ir, -lipH, palette.lip);
  }
  drawSpecularHighlight(ctx, ix, iy, opts.highlightTier ?? "jellyStd");
  ctx.restore();
}

function paintJellyLabel(ctx: CanvasRenderingContext2D, opts: JellyButtonOptions): void {
  if (!opts.label) return;
  drawCozyStrokeText(ctx, opts.x + opts.w / 2, opts.y + opts.h / 2 + (opts.labelOffsetY ?? -2), {
    text: opts.label,
    fontSize: opts.fontSize ?? 17,
    strokeWidth: opts.strokeWidth ?? 5,
    ...(opts.fontMetrics ? { fontMetrics: opts.fontMetrics } : {}),
  });
}

export function drawJellyButton(ctx: CanvasRenderingContext2D, opts: JellyButtonOptions): void {
  const { x, y, w, h } = opts;
  const radius = opts.radius ?? COZY_TOKENS.radii.jellyBtn;
  const bw = opts.borderWidth ?? COZY_TOKENS.strokes.jelly;
  const palette = JELLY_PALETTES[opts.variant];
  const defaultScale = opts.pressed ? 0.93 : 1;
  const scale = opts.scale ?? defaultScale;

  ctx.save();
  applyCenterScale(ctx, x, y, w, h, scale);
  paintOuterShadows(
    ctx,
    x,
    y,
    w,
    h,
    radius,
    opts.dropShadowY ?? 3,
    opts.dropShadowColor ?? COZY_TOKENS.colors.cocoaSoft,
    opts.ambientShadow === true,
  );
  paintJellyInnerPadding(ctx, opts, palette, bw, radius);

  buildRoundedRectPath(ctx, x + bw / 2, y + bw / 2, w - bw, h - bw, Math.max(0, radius - bw / 2));
  ctx.lineWidth = bw;
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.stroke();

  paintJellyLabel(ctx, opts);
  ctx.restore();
}

export interface MapleWoodBarOptions {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly radius: number;
  readonly grainPitchPx: number;
  readonly grainAlpha?: number;
}

export function drawMapleWoodBar(ctx: CanvasRenderingContext2D, opts: MapleWoodBarOptions): void {
  const { x, y, w, h, radius, grainPitchPx } = opts;
  const bw = COZY_TOKENS.strokes.panel;

  ctx.save();
  paintOuterShadows(ctx, x, y, w, h, radius, 4, COZY_TOKENS.colors.cocoaSoft, true);

  const ix = x + bw;
  const iy = y + bw;
  const iw = Math.max(0, w - bw * 2);
  const ih = Math.max(0, h - bw * 2);
  const ir = Math.max(0, radius - bw);

  ctx.save();
  buildRoundedRectPath(ctx, ix, iy, iw, ih, ir);
  ctx.clip();

  const grad = ctx.createLinearGradient(0, iy, 0, iy + ih);
  grad.addColorStop(0, COZY_TOKENS.colors.mapleHi);
  grad.addColorStop(0.54, COZY_TOKENS.colors.maple);
  grad.addColorStop(1, COZY_TOKENS.colors.mapleMid);
  ctx.fillStyle = grad;
  ctx.fillRect(ix - 1, iy - 1, iw + 2, ih + 2);

  ctx.fillStyle = `rgba(184, 137, 88, ${opts.grainAlpha ?? 0.13})`;
  for (let gx = ix; gx < ix + iw; gx += grainPitchPx) {
    ctx.fillRect(gx, iy, 1.5, ih);
  }

  fillInsetCrescent(ctx, ix, iy, iw, ih, ir, 3, COZY_TOKENS.colors.mapleTopHighlight);
  fillInsetCrescent(ctx, ix, iy, iw, ih, ir, -5, COZY_TOKENS.colors.mapleLip);
  ctx.restore();

  buildRoundedRectPath(ctx, x + bw / 2, y + bw / 2, w - bw, h - bw, Math.max(0, radius - bw / 2));
  ctx.lineWidth = bw;
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.stroke();
  ctx.restore();
}

export function drawPolkaDotPanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number = COZY_TOKENS.radii.drawerPanel,
): void {
  const bw = COZY_TOKENS.strokes.panel;
  const ix = x + bw;
  const iy = y + bw;
  const iw = Math.max(0, w - bw * 2);
  const ih = Math.max(0, h - bw * 2);
  const ir = Math.max(0, radius - bw);
  const grid = COZY_TOKENS.wood.drawerDotGridPx;
  const dotR = COZY_TOKENS.wood.drawerDotRadiusPx;

  ctx.save();
  ctx.save();
  applyLogicalShadow(ctx, "rgba(90, 58, 40, 0.24)", 14, 26);
  buildRoundedRectPath(ctx, x, y, w, h, radius);
  ctx.fillStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.fill();
  clearShadow(ctx);
  ctx.restore();

  buildRoundedRectPath(ctx, x, y + 5, w, h, radius);
  ctx.fillStyle = COZY_TOKENS.colors.cocoaSoft;
  ctx.fill();

  ctx.save();
  buildRoundedRectPath(ctx, ix, iy, iw, ih, ir);
  ctx.clip();

  ctx.fillStyle = COZY_TOKENS.colors.panelBg;
  ctx.fillRect(ix - 1, iy - 1, iw + 2, ih + 2);

  ctx.fillStyle = COZY_TOKENS.colors.panelDot;
  ctx.beginPath();
  for (let py = iy + grid / 2; py < iy + ih + grid; py += grid) {
    for (let px = ix + grid / 2; px < ix + iw + grid; px += grid) {
      ctx.moveTo(px + dotR, py);
      ctx.arc(px, py, dotR, 0, Math.PI * 2);
    }
  }
  ctx.fill();

  fillInsetCrescent(ctx, ix, iy, iw, ih, ir, 4, COZY_TOKENS.colors.panelHi);
  fillInsetCrescent(ctx, ix, iy, iw, ih, ir, -6, COZY_TOKENS.colors.panelLip);
  ctx.restore();

  buildRoundedRectPath(ctx, x + bw / 2, y + bw / 2, w - bw, h - bw, Math.max(0, radius - bw / 2));
  ctx.lineWidth = bw;
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.stroke();
  ctx.restore();
}

export function drawCookieCloseButton(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size = 40,
  pressed = false,
): void {
  const bw = COZY_TOKENS.strokes.jelly;
  const scale = size / 40;
  ctx.save();
  if (pressed) {
    const cx = x + size / 2;
    const cy = y + size / 2;
    ctx.translate(cx, cy);
    ctx.scale(0.88, 0.88);
    ctx.translate(-cx, -cy);
  }

  drawJellyButton(ctx, {
    x,
    y,
    w: size,
    h: size,
    radius: size / 2,
    variant: "peach",
    borderWidth: bw,
    lipHeight: 4 * scale,
    gradient: "radial",
    highlightTier: "roundBtn",
    dropShadowY: 3 * scale,
    dropShadowColor: COZY_TOKENS.colors.cocoaStroke,
  });

  const ix = x + bw;
  const iy = y + bw;
  const iw = size - bw * 2;
  const ih = size - bw * 2;
  const crumbR = 1.75 * scale;
  const crumbs: readonly (readonly [number, number])[] = [
    [ix + iw - 7 * scale - crumbR, iy + 9 * scale + crumbR],
    [ix + 7 * scale + crumbR, iy + ih - 10 * scale - crumbR],
    [ix + iw - 9 * scale - crumbR, iy + ih - 8 * scale - crumbR],
  ];

  ctx.save();
  ctx.globalAlpha *= 0.7;
  ctx.fillStyle = COZY_TOKENS.colors.peachLip;
  for (const [cx, cy] of crumbs) {
    ctx.beginPath();
    ctx.arc(cx, cy, crumbR, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const iconSize = 20 * scale;
  const ox = x + (size - iconSize) / 2;
  const oy = y + (size - iconSize) / 2 - 1 * scale;
  const k = iconSize / 20;

  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(k, k);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(5, 5);
  ctx.lineTo(15, 15);
  ctx.moveTo(15, 5);
  ctx.lineTo(5, 15);
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.lineWidth = 7.4;
  ctx.stroke();
  ctx.strokeStyle = COZY_TOKENS.colors.textFill;
  ctx.lineWidth = 3.6;
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

export type CozyIconId =
  | "coin"
  | "coin_mini"
  | "sugar_gem"
  | "plus"
  | "check_in"
  | "task"
  | "dock_decor"
  | "dock_upgrade"
  | "dock_shelf"
  | "decor_awning"
  | "decor_daisy"
  | "decor_lamp"
  | "decor_float"
  | "back_arrow"
  | "undo"
  | "shuffle"
  | "moveOut"
  | "sparkle"
  | "star_award"
  | "lock";

export interface CozyIconOptions {
  readonly fill?: string;
  readonly lit?: boolean;
  readonly dropShadowY?: number;
  readonly dropShadowColor?: string;
}

type IconVectorPainter = (ctx: CanvasRenderingContext2D, opts?: CozyIconOptions) => void;

function strokeDualTrackPath(
  ctx: CanvasRenderingContext2D,
  outerWidth: number,
  innerWidth: number,
): void {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.lineWidth = outerWidth;
  ctx.stroke();
  ctx.strokeStyle = COZY_TOKENS.colors.textFill;
  ctx.lineWidth = innerWidth;
  ctx.stroke();
}

function paintCoin24(ctx: CanvasRenderingContext2D): void {
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;

  ctx.beginPath();
  ctx.arc(12, 12.8, 9.4, 0, Math.PI * 2);
  ctx.fillStyle = COZY_TOKENS.colors.coinGoldRim;
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(12, 11.4, 9.2, 0, Math.PI * 2);
  ctx.fillStyle = COZY_TOKENS.colors.coinGold;
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(12, 11.4, 5.6, 0, Math.PI * 2);
  ctx.fillStyle = COZY_TOKENS.colors.coinGoldHi;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = COZY_TOKENS.colors.coinGoldRim;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(12, 8.4);
  ctx.lineTo(12, 14.4);
  ctx.moveTo(10, 9.8);
  ctx.lineTo(13.2, 9.8);
  ctx.arc(13.2, 11, 1.2, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(10.8, 12.2);
  ctx.arc(10.8, 13.4, 1.2, -Math.PI / 2, Math.PI / 2, true);
  ctx.lineTo(14, 14.6);
  ctx.lineWidth = 1.5;
  ctx.lineCap = "round";
  ctx.strokeStyle = COZY_TOKENS.colors.coinGoldStroke;
  ctx.stroke();

  ctx.save();
  ctx.translate(7.8, 6.9);
  ctx.rotate((-30 * Math.PI) / 180);
  ctx.beginPath();
  ctx.ellipse(0, 0, 1.9, 1, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#FFF6DD";
  ctx.fill();
  ctx.restore();
}

function paintCoinMini24(ctx: CanvasRenderingContext2D): void {
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;

  ctx.beginPath();
  ctx.arc(12, 13, 9, 0, Math.PI * 2);
  ctx.fillStyle = COZY_TOKENS.colors.coinGoldRim;
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(12, 11.6, 8.8, 0, Math.PI * 2);
  ctx.fillStyle = COZY_TOKENS.colors.coinGold;
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(12, 11.6, 4.6, 0, Math.PI * 2);
  ctx.fillStyle = COZY_TOKENS.colors.coinGoldHi;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = COZY_TOKENS.colors.coinGoldRim;
  ctx.stroke();
}

function paintSugarGem24(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.moveTo(12, 3);
  ctx.lineTo(20.5, 7.5);
  ctx.lineTo(12, 12);
  ctx.lineTo(3.5, 7.5);
  ctx.closePath();
  ctx.fillStyle = COZY_TOKENS.colors.skyTop;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(3.5, 7.5);
  ctx.lineTo(12, 12);
  ctx.lineTo(12, 21);
  ctx.lineTo(3.5, 16.5);
  ctx.closePath();
  ctx.fillStyle = COZY_TOKENS.colors.sky;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(20.5, 7.5);
  ctx.lineTo(12, 12);
  ctx.lineTo(12, 21);
  ctx.lineTo(20.5, 16.5);
  ctx.closePath();
  ctx.fillStyle = COZY_TOKENS.colors.skyMid;
  ctx.fill();

  ctx.lineJoin = "round";
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.beginPath();
  ctx.moveTo(3.5, 7.5);
  ctx.lineTo(12, 12);
  ctx.lineTo(20.5, 7.5);
  ctx.moveTo(12, 12);
  ctx.lineTo(12, 21);
  ctx.lineWidth = 1.7;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(12, 3);
  ctx.lineTo(20.5, 7.5);
  ctx.lineTo(20.5, 16.5);
  ctx.lineTo(12, 21);
  ctx.lineTo(3.5, 16.5);
  ctx.lineTo(3.5, 7.5);
  ctx.closePath();
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(8.6, 6.9);
  ctx.lineTo(11.4, 5.5);
  ctx.strokeStyle = COZY_TOKENS.colors.tileHi;
  ctx.lineWidth = 1.4;
  ctx.lineCap = "round";
  ctx.stroke();
}

function paintPlus14(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.moveTo(7, 2.6);
  ctx.lineTo(7, 11.4);
  ctx.moveTo(2.6, 7);
  ctx.lineTo(11.4, 7);
  strokeDualTrackPath(ctx, 5, 2.4);
}

function paintCheckIn32(ctx: CanvasRenderingContext2D): void {
  buildRoundedRectPath(ctx, 5, 7, 22, 20, 4);
  ctx.fillStyle = COZY_TOKENS.colors.textFill;
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(5, 13);
  ctx.lineTo(5, 11);
  ctx.arcTo(5, 7, 9, 7, 4);
  ctx.lineTo(23, 7);
  ctx.arcTo(27, 7, 27, 11, 4);
  ctx.lineTo(27, 13);
  ctx.closePath();
  ctx.fillStyle = COZY_TOKENS.colors.peach;
  ctx.fill();
  ctx.lineJoin = "round";
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(11, 4.5);
  ctx.lineTo(11, 9.5);
  ctx.moveTo(21, 4.5);
  ctx.lineTo(21, 9.5);
  ctx.lineCap = "round";
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(11.5, 19.5);
  ctx.lineTo(14.5, 22.5);
  ctx.lineTo(20.5, 16.5);
  ctx.lineWidth = 3;
  ctx.strokeStyle = COZY_TOKENS.colors.mintLip;
  ctx.stroke();
}

function paintTask32(ctx: CanvasRenderingContext2D): void {
  buildRoundedRectPath(ctx, 6, 6, 20, 23, 4);
  ctx.fillStyle = COZY_TOKENS.colors.textFill;
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.stroke();

  buildRoundedRectPath(ctx, 11, 3.5, 10, 6, 2.5);
  ctx.fillStyle = COZY_TOKENS.colors.honey;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(10.5, 15.5);
  ctx.lineTo(12.5, 17.5);
  ctx.lineTo(16, 14);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = COZY_TOKENS.colors.mintLip;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(18.5, 16);
  ctx.lineTo(22, 16);
  ctx.moveTo(10.5, 23);
  ctx.lineTo(22, 23);
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = "#C9A276";
  ctx.stroke();
}

function paintDockDecor32(ctx: CanvasRenderingContext2D): void {
  buildRoundedRectPath(ctx, 3.5, 4.5, 20, 9.5, 3.5);
  ctx.fillStyle = COZY_TOKENS.colors.peach;
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(6.5, 7.8);
  ctx.lineTo(16.5, 7.8);
  ctx.lineCap = "round";
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(23.5, 9.2);
  ctx.lineTo(27, 9.2);
  ctx.lineTo(27, 16);
  ctx.lineTo(15.5, 16);
  ctx.lineTo(15.5, 19.6);
  ctx.lineJoin = "round";
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.stroke();

  buildRoundedRectPath(ctx, 12.5, 19.2, 6, 9.5, 2.5);
  ctx.fillStyle = COZY_TOKENS.colors.honey;
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.stroke();
}

function paintDockUpgrade32(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.moveTo(16, 3.5);
  ctx.lineTo(27, 15);
  ctx.lineTo(21, 15);
  ctx.lineTo(21, 26.5);
  ctx.arcTo(21, 28.5, 19, 28.5, 2);
  ctx.lineTo(13, 28.5);
  ctx.arcTo(11, 28.5, 11, 26.5, 2);
  ctx.lineTo(11, 15);
  ctx.lineTo(5, 15);
  ctx.closePath();
  ctx.fillStyle = COZY_TOKENS.colors.mint;
  ctx.fill();
  ctx.lineJoin = "round";
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(16, 7.6);
  ctx.lineTo(21.2, 13);
  ctx.lineCap = "round";
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(26, 20.5);
  ctx.lineTo(27, 22.7);
  ctx.lineTo(29.2, 23.7);
  ctx.lineTo(27, 24.7);
  ctx.lineTo(26, 26.9);
  ctx.lineTo(25, 24.7);
  ctx.lineTo(22.8, 23.7);
  ctx.lineTo(25, 22.7);
  ctx.closePath();
  ctx.fillStyle = COZY_TOKENS.colors.honey;
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.stroke();
}

function paintDockShelf32(ctx: CanvasRenderingContext2D): void {
  ctx.lineJoin = "round";
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;

  ctx.beginPath();
  ctx.moveTo(5, 14);
  ctx.lineTo(27, 14);
  ctx.lineTo(27, 25.5);
  ctx.arcTo(27, 28, 24.5, 28, 2.5);
  ctx.lineTo(7.5, 28);
  ctx.arcTo(5, 28, 5, 25.5, 2.5);
  ctx.closePath();
  ctx.fillStyle = COZY_TOKENS.colors.mapleHi;
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(5, 14);
  ctx.lineTo(7.5, 10.5);
  ctx.lineTo(24.5, 10.5);
  ctx.lineTo(27, 14);
  ctx.closePath();
  ctx.fillStyle = COZY_TOKENS.colors.maple;
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.beginPath();
  ctx.rect(13, 14, 6, 5.5);
  ctx.fillStyle = COZY_TOKENS.colors.peach;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(16, 1.8);
  ctx.lineTo(21.6, 7.6);
  ctx.lineTo(18.4, 7.6);
  ctx.lineTo(18.4, 11.8);
  ctx.lineTo(13.6, 11.8);
  ctx.lineTo(13.6, 7.6);
  ctx.lineTo(10.4, 7.6);
  ctx.closePath();
  ctx.fillStyle = COZY_TOKENS.colors.mint;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.stroke();
}

function paintDecorAwning32(ctx: CanvasRenderingContext2D): void {
  ctx.lineJoin = "round";
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;

  buildRoundedRectPath(ctx, 5, 15, 22, 13, 3);
  ctx.fillStyle = COZY_TOKENS.colors.panelTop;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.stroke();

  buildRoundedRectPath(ctx, 9, 19, 14, 7, 2);
  ctx.fillStyle = COZY_TOKENS.colors.skyTop;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.stroke();

  for (let i = 0; i < 4; i++) {
    const sx = 3.5 + i * 6.25;
    ctx.beginPath();
    ctx.moveTo(sx + 1, 6);
    ctx.lineTo(sx + 5.25, 6);
    ctx.lineTo(sx + 6.25, 15);
    ctx.lineTo(sx, 15);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? COZY_TOKENS.colors.mint : COZY_TOKENS.colors.textFill;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(sx + 3.125, 15, 3.125, 0, Math.PI, false);
    ctx.fillStyle = i % 2 === 0 ? COZY_TOKENS.colors.mint : COZY_TOKENS.colors.textFill;
    ctx.fill();
    ctx.stroke();
  }
}

function paintSingleDaisyFlower(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  petalR: number,
): void {
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * petalR, cy + Math.sin(a) * petalR, petalR * 0.72, 0, Math.PI * 2);
    ctx.fillStyle = COZY_TOKENS.colors.textFill;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(cx, cy, petalR * 0.65, 0, Math.PI * 2);
  ctx.fillStyle = COZY_TOKENS.colors.honey;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function paintDecorDaisy32(ctx: CanvasRenderingContext2D): void {
  ctx.lineJoin = "round";
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;

  ctx.beginPath();
  ctx.ellipse(9.5, 16.5, 5, 3.2, -0.4, 0, Math.PI * 2);
  ctx.ellipse(22.5, 16.5, 5, 3.2, 0.4, 0, Math.PI * 2);
  ctx.fillStyle = COZY_TOKENS.colors.mint;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.stroke();

  paintSingleDaisyFlower(ctx, 11, 10.5, 3.2);
  paintSingleDaisyFlower(ctx, 21, 11.2, 3);

  ctx.beginPath();
  ctx.moveTo(5, 18.5);
  ctx.lineTo(27, 18.5);
  ctx.lineTo(24.8, 27.5);
  ctx.lineTo(7.2, 27.5);
  ctx.closePath();
  ctx.fillStyle = COZY_TOKENS.colors.maple;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.stroke();

  buildRoundedRectPath(ctx, 4, 17, 24, 3.6, 1.8);
  ctx.fillStyle = COZY_TOKENS.colors.mapleHi;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.stroke();
}

function paintDecorLamp32(ctx: CanvasRenderingContext2D): void {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;

  ctx.beginPath();
  ctx.arc(16, 20.5, 9, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 212, 96, 0.28)";
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(16, 3);
  ctx.lineTo(16, 9);
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(16, 20.2, 4.2, 0, Math.PI * 2);
  ctx.fillStyle = COZY_TOKENS.colors.honeyTop;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(16, 19, 10.5, Math.PI, 0, false);
  ctx.closePath();
  ctx.fillStyle = COZY_TOKENS.colors.honey;
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.stroke();

  buildRoundedRectPath(ctx, 4.5, 17.6, 23, 3.2, 1.6);
  ctx.fillStyle = COZY_TOKENS.colors.peach;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.stroke();
}

function paintDecorFloat32(ctx: CanvasRenderingContext2D): void {
  ctx.lineJoin = "round";
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;

  ctx.beginPath();
  ctx.ellipse(16, 22, 12.5, 5.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = COZY_TOKENS.colors.skyTop;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(16, 18.5, 10.5, 6.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = COZY_TOKENS.colors.peach;
  ctx.fill();
  ctx.lineWidth = 2.3;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(16, 18.2, 4.4, 2.3, 0, 0, Math.PI * 2);
  ctx.fillStyle = COZY_TOKENS.colors.sky;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(10.5, 12.2, 5, 0, Math.PI * 2);
  ctx.fillStyle = COZY_TOKENS.colors.textFill;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(6.5, 12.8, 2.2, 1.3, -0.1, 0, Math.PI * 2);
  ctx.fillStyle = COZY_TOKENS.colors.honey;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(9.8, 11.4, 1.1, 0, Math.PI * 2);
  ctx.fillStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.fill();
}

function paintBackArrow24(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.moveTo(19, 12);
  ctx.lineTo(6, 12);
  ctx.moveTo(11.5, 6);
  ctx.lineTo(5.5, 12);
  ctx.lineTo(11.5, 18);
  strokeDualTrackPath(ctx, 6.4, 3);
}

function paintUndo24(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.moveTo(8.5, 5);
  ctx.lineTo(4, 9.5);
  ctx.lineTo(8.5, 14);
  ctx.moveTo(4.5, 9.5);
  ctx.lineTo(14, 9.5);
  ctx.arc(14, 15, 5.5, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(10, 20.5);
  strokeDualTrackPath(ctx, 5.6, 2.4);
}

function paintShuffle24(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.moveTo(3, 7);
  ctx.lineTo(6.5, 7);
  ctx.bezierCurveTo(10.5, 7, 13, 17, 17.5, 17);
  ctx.lineTo(21, 17);
  ctx.moveTo(3, 17);
  ctx.lineTo(6.5, 17);
  ctx.bezierCurveTo(10.5, 17, 13, 7, 17.5, 7);
  ctx.lineTo(21, 7);
  ctx.moveTo(18, 4);
  ctx.lineTo(21, 7);
  ctx.lineTo(18, 10);
  ctx.moveTo(18, 14);
  ctx.lineTo(21, 17);
  ctx.lineTo(18, 20);
  strokeDualTrackPath(ctx, 5.2, 2.2);
}

function paintMoveOut24(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.moveTo(4, 14);
  ctx.lineTo(4, 18.5);
  ctx.arcTo(4, 21, 6.5, 21, 2.5);
  ctx.lineTo(17.5, 21);
  ctx.arcTo(20, 21, 20, 18.5, 2.5);
  ctx.lineTo(20, 14);
  ctx.moveTo(12, 15.5);
  ctx.lineTo(12, 3.5);
  ctx.moveTo(7.5, 8);
  ctx.lineTo(12, 3.5);
  ctx.lineTo(16.5, 8);
  strokeDualTrackPath(ctx, 5.4, 2.3);
}

function paintSparkle24(ctx: CanvasRenderingContext2D, opts?: CozyIconOptions): void {
  ctx.beginPath();
  ctx.moveTo(12, 2.5);
  ctx.bezierCurveTo(13, 7.7, 16.3, 11, 21.5, 12);
  ctx.bezierCurveTo(16.3, 13, 13, 16.3, 12, 21.5);
  ctx.bezierCurveTo(11, 16.3, 7.7, 13, 2.5, 12);
  ctx.bezierCurveTo(7.7, 11, 11, 7.7, 12, 2.5);
  ctx.closePath();
  ctx.fillStyle = opts?.fill ?? COZY_TOKENS.colors.honey;
  ctx.fill();
  ctx.lineJoin = "round";
  ctx.lineWidth = 1.9;
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.stroke();
}

function paintStarAward24(ctx: CanvasRenderingContext2D, opts?: CozyIconOptions): void {
  const lit = opts?.lit !== false;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 10 : 5.2;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = 12 + Math.cos(a) * r;
    const py = 12.2 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = lit ? COZY_TOKENS.colors.honey : COZY_TOKENS.colors.segTrackBg;
  ctx.fill();
  ctx.lineJoin = "round";
  ctx.lineWidth = 2.3;
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.stroke();

  if (lit) {
    ctx.beginPath();
    ctx.arc(9.5, 9.2, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
    ctx.fill();
  }
}

function paintLock24(ctx: CanvasRenderingContext2D): void {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;

  ctx.beginPath();
  ctx.moveTo(8, 11);
  ctx.lineTo(8, 8.2);
  ctx.arc(12, 8.2, 4, Math.PI, 0, false);
  ctx.lineTo(16, 11);
  ctx.lineWidth = 2.6;
  ctx.stroke();

  buildRoundedRectPath(ctx, 5.5, 10.5, 13, 10.5, 3.2);
  ctx.fillStyle = COZY_TOKENS.colors.honey;
  ctx.fill();
  ctx.lineWidth = 2.3;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(12, 15, 1.5, 0, Math.PI * 2);
  ctx.moveTo(12, 16);
  ctx.lineTo(12, 18.2);
  ctx.fillStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.stroke();
}

const ICON_VIEWBOX_SIZE: Readonly<Record<CozyIconId, number>> = {
  coin: 24,
  coin_mini: 24,
  sugar_gem: 24,
  plus: 14,
  check_in: 32,
  task: 32,
  dock_decor: 32,
  dock_upgrade: 32,
  dock_shelf: 32,
  decor_awning: 32,
  decor_daisy: 32,
  decor_lamp: 32,
  decor_float: 32,
  back_arrow: 24,
  undo: 24,
  shuffle: 24,
  moveOut: 24,
  sparkle: 24,
  star_award: 24,
  lock: 24,
};

const ICON_PAINTERS: Readonly<Record<CozyIconId, IconVectorPainter>> = {
  coin: paintCoin24,
  coin_mini: paintCoinMini24,
  sugar_gem: paintSugarGem24,
  plus: paintPlus14,
  check_in: paintCheckIn32,
  task: paintTask32,
  dock_decor: paintDockDecor32,
  dock_upgrade: paintDockUpgrade32,
  dock_shelf: paintDockShelf32,
  decor_awning: paintDecorAwning32,
  decor_daisy: paintDecorDaisy32,
  decor_lamp: paintDecorLamp32,
  decor_float: paintDecorFloat32,
  back_arrow: paintBackArrow24,
  undo: paintUndo24,
  shuffle: paintShuffle24,
  moveOut: paintMoveOut24,
  sparkle: paintSparkle24,
  star_award: paintStarAward24,
  lock: paintLock24,
};

export function drawCozyIcon(
  ctx: CanvasRenderingContext2D,
  iconId: CozyIconId,
  x: number,
  y: number,
  size: number,
  opts?: CozyIconOptions,
): void {
  const vb = ICON_VIEWBOX_SIZE[iconId];
  const scale = size / vb;
  const painter = ICON_PAINTERS[iconId];

  ctx.save();
  if (opts?.dropShadowY && opts.dropShadowY !== 0) {
    applyLogicalShadow(ctx, opts.dropShadowColor ?? "rgba(90, 58, 40, 0.3)", opts.dropShadowY, 0);
  }
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  painter(ctx, opts);
  ctx.restore();
}

export function drawMockWeChatCapsule(
  ctx: CanvasRenderingContext2D,
  capsuleRect: LayoutRect,
): void {
  const { left: x, top: y, width: w, height: h } = capsuleRect;
  const r = Math.min(COZY_TOKENS.radii.capsule, h / 2);

  ctx.save();
  buildRoundedRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = COZY_TOKENS.colors.capsuleBg;
  ctx.fill();

  buildRoundedRectPath(ctx, x + 0.5, y + 0.5, w - 1, h - 1, Math.max(0, r - 0.5));
  ctx.lineWidth = 1;
  ctx.strokeStyle = COZY_TOKENS.colors.capsuleBorder;
  ctx.stroke();

  const innerW = Math.max(1, w - 2);
  const iconSize = Math.min(24, h - 8);
  const freeSpace = Math.max(0, innerW - (iconSize * 2 + 1));
  const unitSpace = freeSpace / 6;
  const leftIconX = x + 1 + unitSpace;
  const dividerX = leftIconX + iconSize + unitSpace * 2;
  const rightIconX = dividerX + 1 + unitSpace * 2;
  const cy = y + h / 2;

  ctx.fillStyle = COZY_TOKENS.colors.capsuleDivider;
  ctx.fillRect(dividerX, cy - 9, 1, 18);

  const k = iconSize / 24;
  ctx.fillStyle = COZY_TOKENS.colors.capsuleIcon;
  const dots: readonly (readonly [number, number])[] = [
    [5.5, 2],
    [12, 2.6],
    [18.5, 2],
  ];
  for (const [dx, dr] of dots) {
    ctx.beginPath();
    ctx.arc(leftIconX + dx * k, cy, dr * k, 0, Math.PI * 2);
    ctx.fill();
  }

  const targetCx = rightIconX + 12 * k;
  ctx.beginPath();
  ctx.arc(targetCx, cy, 7.5 * k, 0, Math.PI * 2);
  ctx.lineWidth = 2 * k;
  ctx.strokeStyle = COZY_TOKENS.colors.capsuleIcon;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(targetCx, cy, 3 * k, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
