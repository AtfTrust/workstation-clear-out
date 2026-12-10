import { COZY_TOKENS } from "../configs/theme-tokens";
import type {
  CozyAtlasManifest,
  CozySpriteId,
  FontMetricsTable,
  ItemId,
  LayoutRect,
} from "../configs/types";
import type { CozyLayoutRects, UnlockViewLayout } from "../core/cozy-layout";
import { type CozyArtRegistry, drawCozySprite } from "./assets";
import {
  type HitRegion,
  drawCozyIcon,
  drawJellyButton,
  drawMockWeChatCapsule,
  pushHitRegion,
} from "./jelly-components";
import { drawShopView } from "./shop-view-painter";
import {
  type OffscreenCanvasFactory,
  type OffscreenCanvasLike,
  drawCozyStrokeText,
} from "./stroke-text-cache";
import { COZY_TWEEN_MS } from "./tween";
import { getContextScale } from "./typography";

export interface UnlockModalRenderOptions {
  readonly itemId?: ItemId;
  readonly spriteOverride?: CozySpriteId;
  readonly nowMs?: number;
  readonly reducedMotion?: boolean;
  readonly pressedId?: string | null;
  readonly renderShopBackdrop?: boolean;
  readonly renderMockCapsule?: boolean;
  readonly offscreenFactory?: OffscreenCanvasFactory | null;
  readonly manifest?: CozyAtlasManifest | null;
  readonly fontMetrics?: FontMetricsTable | null;
}

let cachedRaysCanvas: OffscreenCanvasLike | null = null;
let cachedRaysPhysicalDiameter = 0;

export function clearUnlockRaysCache(): void {
  cachedRaysCanvas = null;
  cachedRaysPhysicalDiameter = 0;
}

function defaultRaysCanvasFactory(width: number, height: number): OffscreenCanvasLike | null {
  if (typeof document === "undefined" || typeof document.createElement !== "function") {
    return null;
  }
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  return c as unknown as OffscreenCanvasLike;
}

function paintMaskedRaysWheel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
): void {
  const sectorRad = (22.5 * Math.PI) / 180;
  const honeyRad = (11 * Math.PI) / 180;
  const farthestCornerR = radius * Math.SQRT2;

  const honeyGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, farthestCornerR);
  honeyGrad.addColorStop(0, "rgba(255, 212, 96, 0.62)");
  honeyGrad.addColorStop(0.18, "rgba(255, 212, 96, 0.62)");
  honeyGrad.addColorStop(0.42, "rgba(255, 212, 96, 0.434)");
  honeyGrad.addColorStop(0.7, "rgba(255, 212, 96, 0)");
  honeyGrad.addColorStop(1, "rgba(255, 212, 96, 0)");

  const creamGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, farthestCornerR);
  creamGrad.addColorStop(0, "rgba(255, 247, 234, 0.08)");
  creamGrad.addColorStop(0.18, "rgba(255, 247, 234, 0.08)");
  creamGrad.addColorStop(0.42, "rgba(255, 247, 234, 0.056)");
  creamGrad.addColorStop(0.7, "rgba(255, 247, 234, 0)");
  creamGrad.addColorStop(1, "rgba(255, 247, 234, 0)");

  const startBase = -Math.PI / 2;
  const petalCount = COZY_TOKENS.layout390x844.unlock.rays.petalCount;

  ctx.fillStyle = honeyGrad;
  for (let i = 0; i < petalCount; i++) {
    const a0 = startBase + i * sectorRad;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, a0, a0 + honeyRad);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = creamGrad;
  for (let i = 0; i < petalCount; i++) {
    const a0 = startBase + i * sectorRad + honeyRad;
    const a1 = startBase + (i + 1) * sectorRad;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, a0, a1);
    ctx.closePath();
    ctx.fill();
  }

  const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, farthestCornerR);
  coreGrad.addColorStop(0, "rgba(255, 247, 222, 0.95)");
  coreGrad.addColorStop(0.16, "rgba(255, 247, 222, 0.95)");
  coreGrad.addColorStop(0.18, "rgba(255, 244, 212, 0.90)");
  coreGrad.addColorStop(0.3, "rgba(255, 228, 150, 0.47)");
  coreGrad.addColorStop(0.42, "rgba(255, 228, 150, 0.19)");
  coreGrad.addColorStop(0.62, "rgba(255, 228, 150, 0)");
  coreGrad.addColorStop(1, "rgba(255, 228, 150, 0)");

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = coreGrad;
  ctx.fill();
}

function getOrBakeRaysBitmap(
  ctx: CanvasRenderingContext2D,
  diameter: number,
  factory?: OffscreenCanvasFactory | null,
): OffscreenCanvasLike | null {
  const { sx, sy } = getContextScale(ctx);
  const dpr = Math.max(1, Math.round(Math.max(sx, sy) * 100) / 100);
  const physDia = Math.max(4, Math.ceil(diameter * dpr));
  if (cachedRaysCanvas && cachedRaysPhysicalDiameter === physDia) {
    return cachedRaysCanvas;
  }

  const activeFactory = factory ?? defaultRaysCanvasFactory;
  const canvas = activeFactory(physDia, physDia);
  const offCtx = canvas?.getContext("2d") ?? null;
  if (!canvas || !offCtx) return null;

  offCtx.save();
  offCtx.scale(dpr, dpr);
  const r = diameter / 2;
  paintMaskedRaysWheel(offCtx, r, r, r);
  offCtx.restore();

  cachedRaysCanvas = canvas;
  cachedRaysPhysicalDiameter = physDia;
  return canvas;
}

function drawSpinningRays(
  ctx: CanvasRenderingContext2D,
  raysRect: LayoutRect,
  angleRad: number,
  factory?: OffscreenCanvasFactory | null,
): void {
  const cx = raysRect.left + raysRect.width / 2;
  const cy = raysRect.top + raysRect.height / 2;
  const dia = raysRect.width;
  const cached = getOrBakeRaysBitmap(ctx, dia, factory);

  ctx.save();
  ctx.translate(cx, cy);
  if (angleRad !== 0) {
    ctx.rotate(angleRad);
  }
  if (cached) {
    ctx.drawImage(cached as unknown as CanvasImageSource, -dia / 2, -dia / 2, dia, dia);
  } else {
    paintMaskedRaysWheel(ctx, 0, 0, dia / 2);
  }
  ctx.restore();
}

function drawSwallowtailRibbon(
  ctx: CanvasRenderingContext2D,
  rect: LayoutRect,
  side: "left" | "right",
): void {
  const { left: x, top: y, width: w, height: h } = rect;
  const notchX = side === "left" ? x + w * 0.38 : x + w * 0.62;
  const notchY = y + h * 0.5;
  const bw = COZY_TOKENS.strokes.panel;
  const lipH = 4;

  ctx.save();
  ctx.beginPath();
  if (side === "left") {
    ctx.moveTo(x + w, y);
    ctx.lineTo(x, y);
    ctx.lineTo(notchX, notchY);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x + w, y + h);
  } else {
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(notchX, notchY);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
  }
  ctx.closePath();
  ctx.clip();

  ctx.fillStyle = COZY_TOKENS.colors.peach;
  ctx.fillRect(x, y, w, h);

  ctx.fillStyle = COZY_TOKENS.colors.peachLip;
  ctx.fillRect(x, y + h - bw - lipH, w, lipH);

  ctx.fillStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.fillRect(x, y, w, bw);
  ctx.fillRect(x, y + h - bw, w, bw);
  ctx.restore();
}

function drawUnlockRibbonPlate(
  ctx: CanvasRenderingContext2D,
  ul: UnlockViewLayout,
  fontMetrics?: FontMetricsTable | null,
): void {
  drawSwallowtailRibbon(ctx, ul.leftRibbonRect, "left");
  drawSwallowtailRibbon(ctx, ul.rightRibbonRect, "right");

  const p = ul.plateRect;
  drawJellyButton(ctx, {
    x: p.left,
    y: p.top,
    w: p.width,
    h: p.height,
    radius: COZY_TOKENS.radii.unlockPlate,
    variant: "honey",
    lipHeight: 6,
    topHighlightHeight: 2,
    topHighlightColor: "rgba(255, 255, 255, 0.55)",
    gradient: "linear",
    highlightTier: "none",
    dropShadowY: 4,
    dropShadowColor: "rgba(90, 58, 40, 0.4)",
  });

  drawCozyStrokeText(
    ctx,
    ul.plateTextRect.left + ul.plateTextRect.width / 2,
    ul.plateTextRect.top + ul.plateTextRect.height / 2 - 1,
    {
      text: ul.itemLabel,
      fontSize: ul.plateTextBox.fontSize,
      strokeWidth: ul.plateTextBox.strokeW,
      ...(fontMetrics ? { fontMetrics } : {}),
    },
  );
}

const SPARKLE_DELAYS_MS: readonly [number, number, number, number] = [0, -800, -1500, -400];

function drawUnlockSparkles(
  ctx: CanvasRenderingContext2D,
  sparkles: UnlockViewLayout["sparkles"],
  nowMs: number,
  animate: boolean,
): void {
  for (let i = 0; i < sparkles.length; i++) {
    const sp = sparkles[i];
    if (!sp) continue;
    let scale = 1;
    let alpha = 1;
    if (animate) {
      const delay = SPARKLE_DELAYS_MS[i] ?? 0;
      const period = COZY_TWEEN_MS.sparkleTwinklePeriod;
      const phase = (((nowMs - delay) % period) + period) % period;
      const wave = 0.5 - 0.5 * Math.cos((phase / period) * Math.PI * 2);
      scale = 1 - 0.45 * wave;
      alpha = 1 - 0.5 * wave;
    }

    const cx = sp.rect.left + sp.rect.width / 2;
    const cy = sp.rect.top + sp.rect.height / 2;
    ctx.save();
    ctx.globalAlpha *= alpha;
    if (scale !== 1) {
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      ctx.translate(-cx, -cy);
    }
    drawCozyIcon(ctx, "sparkle", sp.rect.left, sp.rect.top, sp.rect.width, { fill: sp.fill });
    ctx.restore();
  }
}

function drawCheeringDuck(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  duckRect: LayoutRect,
  nowMs: number,
  animate: boolean,
  manifest?: CozyAtlasManifest | null,
): void {
  let bobY = 0;
  let extraDeg = 0;
  if (animate) {
    const period = COZY_TWEEN_MS.unlockCheerPeriod;
    const wave = 0.5 - 0.5 * Math.cos(((nowMs % period) / period) * Math.PI * 2);
    bobY = -6 * wave;
    extraDeg = 4 * wave;
  }

  const deg = COZY_TOKENS.layout390x844.unlock.cheerDuck.rotateDeg + extraDeg;
  const cx = duckRect.left + duckRect.width / 2;
  const cy = duckRect.top + duckRect.height / 2 + bobY;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((deg * Math.PI) / 180);
  drawCozySprite(
    ctx,
    art,
    manifest,
    "mascot_peek_duck",
    -duckRect.width / 2,
    -duckRect.height / 2,
    duckRect.width,
    duckRect.height,
    {
      contain: true,
      shadowOffsetY: 4,
      shadowColor: "rgba(90, 58, 40, 0.25)",
    },
  );
  ctx.restore();
}

function resolveUnlockHeroSprite(opts: UnlockModalRenderOptions): CozySpriteId {
  if (opts.spriteOverride) return opts.spriteOverride;
  const itemId = opts.itemId ?? COZY_TOKENS.prototypeBenchmark.unlockItemId;
  return itemId === "cloud_milktea" ? "unlock_ribbon_milktea" : itemId;
}

function computeUnlockAnimOffsets(
  nowMs: number,
  animate: boolean,
): { readonly spinAngle: number; readonly heroBobY: number } {
  if (!animate) return { spinAngle: 0, heroBobY: 0 };
  const spinAngle =
    ((nowMs % COZY_TWEEN_MS.unlockSpinPeriod) / COZY_TWEEN_MS.unlockSpinPeriod) * Math.PI * 2;
  const bobWave =
    0.5 -
    0.5 *
      Math.cos(
        ((nowMs % COZY_TWEEN_MS.unlockBobPeriod) / COZY_TWEEN_MS.unlockBobPeriod) * Math.PI * 2,
      );
  const heroBobY = -COZY_TOKENS.layout390x844.unlock.heroItem.bobAmpPx * bobWave;
  return { spinAngle, heroBobY };
}

export function drawUnlockModalView(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  layout: CozyLayoutRects,
  hitRegions: HitRegion[],
  opts: UnlockModalRenderOptions = {},
): void {
  const manifest = opts.manifest ?? art.manifest;
  const fontMetrics = opts.fontMetrics ?? null;
  const nowMs = opts.nowMs ?? 0;
  const animate = opts.reducedMotion !== true && nowMs > 0;

  if (opts.renderShopBackdrop !== false) {
    drawShopView(ctx, art, layout, hitRegions, {
      activeView: "unlock",
      nowMs,
      reducedMotion: opts.reducedMotion === true,
      interactive: false,
      renderMockCapsule: false,
      manifest,
      fontMetrics,
    });
  }

  ctx.save();
  ctx.fillStyle = COZY_TOKENS.colors.modalMask;
  ctx.fillRect(0, 0, layout.viewport.width, layout.viewport.height);

  const ul = layout.unlock;
  const { spinAngle, heroBobY } = computeUnlockAnimOffsets(nowMs, animate);
  drawSpinningRays(ctx, ul.raysRect, spinAngle, opts.offscreenFactory);
  drawUnlockSparkles(ctx, ul.sparkles, nowMs, animate);

  drawCozySprite(
    ctx,
    art,
    manifest,
    resolveUnlockHeroSprite(opts),
    ul.heroItemRect.left,
    ul.heroItemRect.top + heroBobY,
    ul.heroItemRect.width,
    ul.heroItemRect.height,
    {
      contain: true,
      shadowOffsetY: 6,
      shadowColor: "rgba(90, 58, 40, 0.25)",
    },
  );

  const outerExtra = ul.titleTextBox.totalOuterStrokeW - ul.titleTextBox.strokeW;
  drawCozyStrokeText(
    ctx,
    ul.titleRect.left + ul.titleRect.width / 2,
    ul.titleRect.top + ul.titleRect.height / 2,
    {
      text: ul.titleText,
      fontSize: ul.titleTextBox.fontSize,
      strokeWidth: ul.titleTextBox.strokeW,
      fill: COZY_TOKENS.colors.honey,
      strokeColor: COZY_TOKENS.colors.cocoaStroke,
      outerStrokeColor: COZY_TOKENS.colors.unlockOuterStroke,
      outerExtraWidth: outerExtra,
      dropShadowOffsetY: 2,
      dropShadowColor: COZY_TOKENS.colors.cocoaStroke,
      ...(fontMetrics ? { fontMetrics } : {}),
    },
  );

  drawUnlockRibbonPlate(ctx, ul, fontMetrics);
  drawCheeringDuck(ctx, art, ul.cheerDuckRect, nowMs, animate, manifest);

  const btn = ul.confirmBtnRect;
  drawJellyButton(ctx, {
    x: btn.left,
    y: btn.top,
    w: btn.width,
    h: btn.height,
    radius: COZY_TOKENS.radii.dockAndCta,
    variant: "mint",
    lipHeight: 5,
    highlightTier: "jellyStd",
    dropShadowY: 3,
    pressed: opts.pressedId === "UNLOCK_CONFIRM",
  });
  drawCozyStrokeText(
    ctx,
    ul.confirmTextRect.left + ul.confirmTextRect.width / 2,
    ul.confirmTextRect.top + ul.confirmTextRect.height / 2 - 2,
    {
      text: ul.confirmLabel,
      fontSize: ul.confirmTextBox.fontSize,
      strokeWidth: ul.confirmTextBox.strokeW,
      ...(fontMetrics ? { fontMetrics } : {}),
    },
  );
  pushHitRegion(hitRegions, "UNLOCK_CONFIRM", btn);
  ctx.restore();

  if (opts.renderMockCapsule === true) {
    drawMockWeChatCapsule(ctx, layout.capsuleRect);
  }
}
