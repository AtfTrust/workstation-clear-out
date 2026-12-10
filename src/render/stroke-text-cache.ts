import { COZY_TOKENS } from "../configs/theme-tokens";
import type { FontMetricsTable } from "../configs/types";
import {
  buildCozyFont,
  getContextScale,
  getDisplayFontStack,
  getRuntimeFontGeneration,
} from "./typography";

export interface OffscreenCanvasLike {
  width: number;
  height: number;
  getContext(contextId: "2d"): CanvasRenderingContext2D | null;
}

export type OffscreenCanvasFactory = (width: number, height: number) => OffscreenCanvasLike | null;

export interface StrokeTextOptions {
  readonly text: string;
  readonly fontSize: number;
  readonly strokeWidth: number;
  readonly fill?: string;
  readonly strokeColor?: string;
  readonly outerStrokeColor?: string;
  readonly outerExtraWidth?: number;
  readonly dropShadowOffsetY?: number;
  readonly dropShadowColor?: string;
  readonly align?: "left" | "center" | "right";
  readonly baseline?: "top" | "middle" | "bottom";
  readonly fontMetrics?: FontMetricsTable | null;
}

export interface StrokeTextBoxMetrics {
  readonly pad: number;
  readonly glyphWidth: number;
  readonly width: number;
  readonly height: number;
  readonly totalOuterWidth: number;
}

let customCanvasFactory: OffscreenCanvasFactory | null = null;
let activeCacheFontGeneration = -1;
const MAX_CACHE_ENTRIES = 256;
const glyphBitmapCache = new Map<string, OffscreenCanvasLike>();

function defaultBrowserCanvasFactory(width: number, height: number): OffscreenCanvasLike | null {
  if (typeof document === "undefined" || typeof document.createElement !== "function") {
    return null;
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas as unknown as OffscreenCanvasLike;
}

export function setStrokeTextCanvasFactory(factory: OffscreenCanvasFactory | null): void {
  customCanvasFactory = factory;
  glyphBitmapCache.clear();
}

export function getStrokeTextCanvasFactory(): OffscreenCanvasFactory {
  return customCanvasFactory ?? defaultBrowserCanvasFactory;
}

export function clearStrokeTextCache(): void {
  glyphBitmapCache.clear();
}

export function getStrokeTextCacheSize(): number {
  return glyphBitmapCache.size;
}

function measureGlyphAdvanceWidth(
  ctx: CanvasRenderingContext2D | null,
  text: string,
  fontSize: number,
  fontMetrics?: FontMetricsTable | null,
): number {
  if (fontMetrics && fontMetrics.unitsPerEm > 0) {
    const fallbackAdv = fontMetrics.defaultAdvanceWidth ?? fontMetrics.unitsPerEm;
    let sum = 0;
    for (const ch of text) {
      sum += fontMetrics.advanceWidths[ch] ?? fallbackAdv;
    }
    return (sum / fontMetrics.unitsPerEm) * fontSize;
  }
  if (ctx) {
    ctx.save();
    ctx.font = buildCozyFont(fontSize, "400");
    const w = ctx.measureText(text).width;
    ctx.restore();
    return w;
  }
  return text.length * fontSize;
}

export function computeStrokeTextBox(
  ctx: CanvasRenderingContext2D | null,
  opts: Pick<
    StrokeTextOptions,
    "text" | "fontSize" | "strokeWidth" | "outerStrokeColor" | "outerExtraWidth" | "fontMetrics"
  >,
): StrokeTextBoxMetrics {
  const sw = opts.strokeWidth;
  const hasOuter = Boolean(opts.outerStrokeColor);
  const ow = hasOuter ? sw + (opts.outerExtraWidth ?? 5) : 0;
  const maxStroke = Math.max(sw, ow);
  const pad = Math.ceil(maxStroke / 2) + 1;
  const glyphWidth = measureGlyphAdvanceWidth(ctx, opts.text, opts.fontSize, opts.fontMetrics);
  const width = Math.ceil(glyphWidth + pad * 2);
  const height = Math.ceil(opts.fontSize * 1.18 + pad * 2);
  return { pad, glyphWidth, width, height, totalOuterWidth: ow };
}

function paintMultiTrackTextAt(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  opts: StrokeTextOptions,
  totalOuterW: number,
): void {
  const strokeColor = opts.strokeColor ?? COZY_TOKENS.colors.cocoaStroke;
  const fill = opts.fill ?? COZY_TOKENS.colors.textFill;
  const dropY = opts.dropShadowOffsetY ?? 2;
  const dropColor = opts.dropShadowColor ?? COZY_TOKENS.colors.cocoaStroke;
  const shadowStrokeW = totalOuterW > 0 ? totalOuterW : opts.strokeWidth;

  ctx.font = buildCozyFont(opts.fontSize, "400");
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.miterLimit = 2;

  if (dropY > 0) {
    ctx.strokeStyle = dropColor;
    ctx.lineWidth = shadowStrokeW;
    ctx.strokeText(opts.text, centerX, centerY + dropY);
    ctx.fillStyle = dropColor;
    ctx.fillText(opts.text, centerX, centerY + dropY);
  }

  if (opts.outerStrokeColor && totalOuterW > 0) {
    ctx.strokeStyle = opts.outerStrokeColor;
    ctx.lineWidth = totalOuterW;
    ctx.strokeText(opts.text, centerX, centerY);
    ctx.fillStyle = opts.outerStrokeColor;
    ctx.fillText(opts.text, centerX, centerY);
  }

  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = opts.strokeWidth;
  ctx.strokeText(opts.text, centerX, centerY);

  ctx.fillStyle = fill;
  ctx.fillText(opts.text, centerX, centerY);
}

function buildCacheKey(opts: StrokeTextOptions, dpr: number, fontGen: number): string {
  return [
    fontGen,
    getDisplayFontStack(),
    dpr,
    opts.text,
    opts.fontSize,
    opts.strokeWidth,
    opts.fill ?? COZY_TOKENS.colors.textFill,
    opts.strokeColor ?? COZY_TOKENS.colors.cocoaStroke,
    opts.outerStrokeColor ?? "",
    opts.outerExtraWidth ?? 0,
    opts.dropShadowOffsetY ?? 2,
    opts.dropShadowColor ?? COZY_TOKENS.colors.cocoaStroke,
  ].join("|");
}

function syncCacheFontGeneration(): number {
  const currentGen = getRuntimeFontGeneration();
  if (activeCacheFontGeneration !== currentGen) {
    glyphBitmapCache.clear();
    activeCacheFontGeneration = currentGen;
  }
  return currentGen;
}

function getOrBakeCachedText(
  mainCtx: CanvasRenderingContext2D,
  opts: StrokeTextOptions,
  metrics: StrokeTextBoxMetrics,
  dpr: number,
): OffscreenCanvasLike | null {
  const fontGen = syncCacheFontGeneration();
  const factory = getStrokeTextCanvasFactory();
  const key = buildCacheKey(opts, dpr, fontGen);
  const existing = glyphBitmapCache.get(key);
  if (existing) return existing;

  const dropY = Math.max(0, opts.dropShadowOffsetY ?? 2);
  const logicalW = Math.max(2, metrics.width);
  const logicalH = Math.max(2, metrics.height + Math.ceil(dropY));
  const physW = Math.max(2, Math.ceil(logicalW * dpr));
  const physH = Math.max(2, Math.ceil(logicalH * dpr));
  const offscreen = factory(physW, physH);
  const offCtx = offscreen?.getContext("2d") ?? null;
  if (!offscreen || !offCtx) return null;

  offCtx.save();
  offCtx.scale(dpr, dpr);
  paintMultiTrackTextAt(offCtx, logicalW / 2, metrics.height / 2, opts, metrics.totalOuterWidth);
  offCtx.restore();

  if (glyphBitmapCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = glyphBitmapCache.keys().next().value;
    if (oldestKey !== undefined) {
      glyphBitmapCache.delete(oldestKey);
    }
  }
  glyphBitmapCache.set(key, offscreen);
  void mainCtx;
  return offscreen;
}

function resolveAnchorTopLeft(
  x: number,
  y: number,
  boxW: number,
  boxH: number,
  align: "left" | "center" | "right",
  baseline: "top" | "middle" | "bottom",
): { readonly left: number; readonly top: number } {
  const left = align === "left" ? x : align === "right" ? x - boxW : x - boxW / 2;
  const top = baseline === "top" ? y : baseline === "bottom" ? y - boxH : y - boxH / 2;
  return { left, top };
}

export function drawCozyStrokeText(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  opts: StrokeTextOptions,
): StrokeTextBoxMetrics {
  const metrics = computeStrokeTextBox(ctx, opts);
  if (!opts.text) return metrics;

  const align = opts.align ?? "center";
  const baseline = opts.baseline ?? "middle";
  const { left, top } = resolveAnchorTopLeft(x, y, metrics.width, metrics.height, align, baseline);
  const { sx, sy } = getContextScale(ctx);
  const dpr = Math.max(1, Math.round(Math.max(sx, sy) * 100) / 100);
  const cached = getOrBakeCachedText(ctx, opts, metrics, dpr);

  if (cached) {
    const dropY = Math.max(0, opts.dropShadowOffsetY ?? 2);
    ctx.drawImage(
      cached as unknown as CanvasImageSource,
      left,
      top,
      metrics.width,
      metrics.height + Math.ceil(dropY),
    );
    return metrics;
  }

  ctx.save();
  paintMultiTrackTextAt(
    ctx,
    left + metrics.width / 2,
    top + metrics.height / 2,
    opts,
    metrics.totalOuterWidth,
  );
  ctx.restore();
  return metrics;
}

export function drawUnlockTripleStrokeTitle(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  topY: number,
  fontMetrics?: FontMetricsTable | null,
): StrokeTextBoxMetrics {
  const cfg = COZY_TOKENS.layout390x844.unlock.title;
  return drawCozyStrokeText(ctx, centerX, topY, {
    text,
    fontSize: cfg.fontSize,
    strokeWidth: cfg.innerStrokeW,
    fill: COZY_TOKENS.colors.honey,
    strokeColor: COZY_TOKENS.colors.cocoaStroke,
    outerStrokeColor: COZY_TOKENS.colors.unlockOuterStroke,
    outerExtraWidth: cfg.outerExtraStrokeW,
    dropShadowOffsetY: 2,
    dropShadowColor: COZY_TOKENS.colors.cocoaStroke,
    align: "center",
    baseline: "top",
    ...(fontMetrics ? { fontMetrics } : {}),
  });
}
