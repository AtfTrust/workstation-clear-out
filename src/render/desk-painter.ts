import type { DeskItem, DeskObstacle, ItemId } from "../configs/types";
import type { StageProgressInfo } from "../core/meta";
import { type ArtRegistry, getCatSpriteRect, getItemSpriteRect } from "./assets";
import { type HitRegion, type StageLayout, getHalfGridCenter } from "./layout";
import { type BlockedBumpTween, sampleCoveredWiggle } from "./tween";
import { ANIME_PALETTE, FONT_SIZES, drawRoundedRect, drawSoftText } from "./typography";

export interface TilePaintOptions {
  readonly isFloating: boolean;
  readonly isPressed: boolean;
  readonly isHighlightedBlocker: boolean;
  readonly isHinted: boolean;
  readonly bump: BlockedBumpTween | null;
  readonly shuffleProgress: number;
  readonly nowMs: number;
  readonly reducedMotion: boolean;
}

export function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  imgW: number,
  imgH: number,
  destX: number,
  destY: number,
  destW: number,
  destH: number,
): void {
  const scale = Math.max(destW / Math.max(1, imgW), destH / Math.max(1, imgH));
  const sw = destW / scale;
  const sh = destH / scale;
  const sx = Math.max(0, (imgW - sw) / 2);
  const sy = Math.max(0, (imgH - sh) / 2);
  ctx.drawImage(img, sx, sy, sw, sh, destX, destY, destW, destH);
}

export function drawDeskStageBackground(
  ctx: CanvasRenderingContext2D,
  art: ArtRegistry,
  layout: StageLayout,
): void {
  ctx.fillStyle = "#3B281E";
  ctx.fillRect(0, 0, layout.winW, layout.winH);

  ctx.fillStyle = "#DFC5A2";
  ctx.fillRect(layout.stageLeft, 0, layout.stageW, layout.winH);

  if (art.isDeskBgReady() && art.deskBg) {
    drawCoverImage(
      ctx,
      art.deskBg as unknown as CanvasImageSource,
      art.deskBg.width,
      art.deskBg.height,
      layout.stageLeft,
      0,
      layout.stageW,
      layout.winH,
    );
  }
}

function drawTopIconChip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  activeFill: string,
): void {
  drawRoundedRect(ctx, x, y + 3, size, size, 14);
  ctx.fillStyle = ANIME_PALETTE.shadowContact;
  ctx.fill();

  drawRoundedRect(ctx, x, y, size, size, 14);
  ctx.fillStyle = activeFill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();
}

function drawBgmQuickButton(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  bgmEnabled: boolean,
  hitRegions: HitRegion[],
): void {
  ctx.save();
  drawTopIconChip(
    ctx,
    x,
    y,
    size,
    bgmEnabled ? ANIME_PALETTE.stickyYellow : ANIME_PALETTE.creamLight,
  );
  drawSoftText(ctx, "♪", x + size / 2, y + size / 2 + 1, {
    size: FONT_SIZES.clock,
    weight: "700",
    color: bgmEnabled ? ANIME_PALETTE.inkDark : ANIME_PALETTE.inkMuted,
    haloWidth: 0,
  });
  if (!bgmEnabled) {
    ctx.beginPath();
    ctx.moveTo(x + 11, y + size - 11);
    ctx.lineTo(x + size - 11, y + 11);
    ctx.strokeStyle = ANIME_PALETTE.ctaCoralDark;
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.stroke();
  }
  ctx.restore();
  hitRegions.push({ id: "QUICK_TOGGLE_BGM", x: x - 3, y: y - 3, w: size + 6, h: size + 6 });
}

function drawStageProgressBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  clearedItems: number,
  totalItems: number,
): void {
  const ratio = Math.max(0, Math.min(1, clearedItems / Math.max(1, totalItems)));
  const barH = 8;
  drawRoundedRect(ctx, x, y, w, barH, 4);
  ctx.fillStyle = ANIME_PALETTE.kraftInner;
  ctx.fill();

  if (ratio > 0) {
    drawRoundedRect(ctx, x, y, Math.max(10, w * ratio), barH, 4);
    ctx.fillStyle = ANIME_PALETTE.ctaGreen;
    ctx.fill();
  }
}

export function drawTopStageHud(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  stageInfo: StageProgressInfo,
  isDaily: boolean,
  clearedItems: number,
  totalItems: number,
  bgmEnabled: boolean,
  hitRegions: HitRegion[],
): void {
  const btnSize = 42;
  const pauseX = layout.stageLeft + 14;
  const btnY = layout.topY + (layout.topH - btnSize) / 2;

  ctx.save();
  drawTopIconChip(ctx, pauseX, btnY, btnSize, ANIME_PALETTE.creamLight);
  ctx.fillStyle = ANIME_PALETTE.inkDark;
  drawRoundedRect(ctx, pauseX + 14, btnY + 13, 4.5, 16, 2);
  ctx.fill();
  drawRoundedRect(ctx, pauseX + 23.5, btnY + 13, 4.5, 16, 2);
  ctx.fill();
  ctx.restore();
  hitRegions.push({ id: "OPEN_PAUSE", x: pauseX - 3, y: btnY - 3, w: btnSize + 6, h: btnSize + 6 });

  const bgmX = pauseX + btnSize + 8;
  drawBgmQuickButton(ctx, bgmX, btnY, btnSize, bgmEnabled, hitRegions);

  const pillX = bgmX + btnSize + 8;
  const pillW = Math.min(212, Math.max(128, layout.topMaxRightX - pillX));

  ctx.save();
  drawRoundedRect(ctx, pillX, btnY + 3, pillW, btnSize, 15);
  ctx.fillStyle = ANIME_PALETTE.shadowContact;
  ctx.fill();
  drawRoundedRect(ctx, pillX, btnY, pillW, btnSize, 15);
  ctx.fillStyle = ANIME_PALETTE.creamLight;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  const header = isDaily
    ? `每日挑战 · ${clearedItems}/${totalItems}`
    : `第${stageInfo.stageNumber}关 · ${stageInfo.stageTitle}`;
  drawSoftText(ctx, header, pillX + pillW / 2, btnY + 14, {
    size: FONT_SIZES.caption + 1,
    weight: "700",
  });
  drawStageProgressBar(ctx, pillX + 14, btnY + 27, pillW - 28, clearedItems, totalItems);
  ctx.restore();
}

export function drawItemSpriteFromAtlas(
  ctx: CanvasRenderingContext2D,
  art: ArtRegistry,
  itemType: ItemId,
  cx: number,
  cy: number,
  size: number,
  alpha = 1,
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  if (art.isItemsReady() && art.itemsAtlas) {
    const rect = getItemSpriteRect(itemType, art.itemsAtlas.width, art.itemsAtlas.height);
    ctx.drawImage(
      art.itemsAtlas as unknown as CanvasImageSource,
      rect.sx,
      rect.sy,
      rect.sw,
      rect.sh,
      cx - size / 2,
      cy - size / 2,
      size,
      size,
    );
  } else {
    drawRoundedRect(ctx, cx - size * 0.36, cy - size * 0.36, size * 0.72, size * 0.72, 12);
    ctx.fillStyle = ANIME_PALETTE.tapeAmber;
    ctx.fill();
  }
  ctx.restore();
}

export function drawDeskObstacle(
  ctx: CanvasRenderingContext2D,
  art: ArtRegistry,
  layout: StageLayout,
  obstacle: DeskObstacle,
  isShaking: boolean,
  nowMs: number,
  reducedMotion: boolean,
): void {
  if (obstacle.kind === "sleeping_cat" && obstacle.remainingZzz <= 0) {
    return;
  }
  const center = getHalfGridCenter(layout, obstacle.hx, obstacle.hy, obstacle.layer);
  const shakeX = isShaking && !reducedMotion ? Math.sin(nowMs * 0.055) * 4 : 0;
  const cx = center.x + shakeX;
  const cy = center.y;
  const size = layout.deskCellSize - 4;

  if (obstacle.kind === "sleeping_cat") {
    drawSleepingCatObstacle(ctx, art, cx, cy, size, nowMs, reducedMotion);
    return;
  }

  ctx.save();
  drawRoundedRect(ctx, cx - size / 2, cy - size / 2 + 3, size, size, 15);
  ctx.fillStyle = ANIME_PALETTE.shadowContact;
  ctx.fill();
  drawRoundedRect(ctx, cx - size / 2, cy - size / 2, size, size, 15);
  ctx.fillStyle = "#E8D7BE";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();
  ctx.restore();
}

function drawSleepingCatObstacle(
  ctx: CanvasRenderingContext2D,
  art: ArtRegistry,
  cx: number,
  cy: number,
  size: number,
  nowMs: number,
  reducedMotion: boolean,
): void {
  const breath = reducedMotion ? 1 : 1 + Math.sin(nowMs * 0.0032) * 0.026;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(breath, 2 - breath);

  ctx.beginPath();
  ctx.ellipse(0, 5, size * 0.48, size * 0.39, 0, 0, Math.PI * 2);
  ctx.fillStyle = ANIME_PALETTE.shadowWarm;
  ctx.fill();

  if (art.isCatReady() && art.catAtlas) {
    const rect = getCatSpriteRect("sleeping", art.catAtlas.width, art.catAtlas.height);
    const drawS = size * 1.14;
    ctx.drawImage(
      art.catAtlas as unknown as CanvasImageSource,
      rect.sx,
      rect.sy,
      rect.sw,
      rect.sh,
      -drawS / 2,
      -drawS / 2,
      drawS,
      drawS,
    );
  }
  ctx.restore();
}

export function drawSleepingCatBadges(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  obstacles: readonly DeskObstacle[],
): void {
  const size = layout.deskCellSize - 4;
  for (const obs of obstacles) {
    if (obs.kind !== "sleeping_cat" || obs.remainingZzz <= 0) continue;
    const center = getHalfGridCenter(layout, obs.hx, obs.hy, obs.layer);
    const pillW = 44;
    const pillH = 22;
    const px = center.x + size * 0.22;
    const py = center.y - size * 0.36;

    ctx.save();
    drawRoundedRect(ctx, px - pillW / 2, py - pillH / 2, pillW, pillH, 11);
    ctx.fillStyle = ANIME_PALETTE.stickyYellow;
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();
    drawSoftText(ctx, `Z×${obs.remainingZzz}`, px, py + 0.5, {
      size: FONT_SIZES.caption,
      weight: "700",
      color: ANIME_PALETTE.inkDark,
      haloWidth: 0,
    });
    ctx.restore();
  }
}

function sampleShuffleWave(shuffleProgress: number, reducedMotion: boolean): number {
  if (reducedMotion || shuffleProgress <= 0 || shuffleProgress >= 1) return 0;
  return Math.sin(shuffleProgress * Math.PI) * 0.16;
}

function sampleFloatLift(item: DeskItem, opts: TilePaintOptions): number {
  if (!opts.isFloating) return 0;
  const bob = opts.reducedMotion
    ? 0
    : Math.sin(opts.nowMs * 0.0038 + item.hx * 0.7 + item.hy * 1.1) * 1.1;
  return 3.5 + bob;
}

function computeTilePose(
  layout: StageLayout,
  item: DeskItem,
  opts: TilePaintOptions,
): { readonly cx: number; readonly cy: number; readonly scale: number; readonly extraRot: number } {
  const base = getHalfGridCenter(layout, item.hx, item.hy, item.layer);
  const bumpProgress =
    opts.bump?.itemId === item.id
      ? Math.min(1, (opts.nowMs - opts.bump.startMs) / opts.bump.durationMs)
      : 1;
  const wiggleX = sampleCoveredWiggle(bumpProgress, opts.reducedMotion);
  const blockerPulse =
    opts.isHighlightedBlocker && !opts.reducedMotion ? Math.sin(opts.nowMs * 0.025) * 2.5 : 0;
  const shufflePop = sampleShuffleWave(opts.shuffleProgress, opts.reducedMotion);
  const baseScale = opts.isPressed ? 1.09 : opts.isFloating ? 1.01 : 0.96;

  return {
    cx: base.x + item.jitterX + wiggleX + blockerPulse,
    cy: base.y + item.jitterY - sampleFloatLift(item, opts),
    scale: baseScale + shufflePop,
    extraRot: shufflePop * 0.35,
  };
}

function drawTileCardBacking(
  ctx: CanvasRenderingContext2D,
  cardSize: number,
  isFloating: boolean,
): void {
  const half = cardSize / 2;
  const shadowOffY = isFloating ? 7 : 3;
  drawRoundedRect(ctx, -half + 2, -half + shadowOffY, cardSize, cardSize, 14);
  ctx.fillStyle = isFloating ? ANIME_PALETTE.shadowWarm : ANIME_PALETTE.shadowContact;
  ctx.fill();

  if (isFloating) {
    drawRoundedRect(ctx, -half, -half + 4, cardSize, cardSize, 14);
    ctx.fillStyle = ANIME_PALETTE.tileLip;
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();
  }

  drawRoundedRect(ctx, -half, -half, cardSize, cardSize, 14);
  ctx.fillStyle = isFloating ? ANIME_PALETTE.creamLight : ANIME_PALETTE.paperBlocked;
  ctx.fill();
  ctx.lineWidth = isFloating ? 2.1 : 1.5;
  ctx.strokeStyle = isFloating ? ANIME_PALETTE.lineBrown : ANIME_PALETTE.lineMuted;
  ctx.stroke();
}

function drawTileHighlightRing(
  ctx: CanvasRenderingContext2D,
  cardSize: number,
  isHinted: boolean,
  isHighlightedBlocker: boolean,
  nowMs: number,
  reducedMotion: boolean,
): void {
  if (!isHinted && !isHighlightedBlocker) return;
  const pulse = reducedMotion ? 1 : 0.78 + Math.sin(nowMs * 0.012) * 0.22;
  const pad = 4;
  ctx.save();
  ctx.globalAlpha = pulse;
  drawRoundedRect(
    ctx,
    -cardSize / 2 - pad,
    -cardSize / 2 - pad,
    cardSize + pad * 2,
    cardSize + pad * 2,
    17,
  );
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = isHinted ? ANIME_PALETTE.hintGold : ANIME_PALETTE.ctaCoral;
  ctx.stroke();
  ctx.restore();
}

export function drawDeskItemTile(
  ctx: CanvasRenderingContext2D,
  art: ArtRegistry,
  layout: StageLayout,
  item: DeskItem,
  opts: TilePaintOptions,
): void {
  const pose = computeTilePose(layout, item, opts);
  const cardSize = layout.deskCellSize - 6;

  ctx.save();
  ctx.translate(pose.cx, pose.cy);
  ctx.rotate((item.jitterAngleDeg * Math.PI) / 180 + pose.extraRot);
  ctx.scale(pose.scale, pose.scale);

  drawTileCardBacking(ctx, cardSize, opts.isFloating);

  if (item.stickyCovered) {
    drawStickyCoverOnCard(ctx, cardSize);
  } else {
    drawItemSpriteFromAtlas(
      ctx,
      art,
      item.itemType,
      0,
      0.5,
      cardSize * 0.82,
      opts.isFloating ? 1 : 0.72,
    );
  }

  if (!opts.isFloating) {
    drawRoundedRect(ctx, -cardSize / 2, -cardSize / 2, cardSize, cardSize, 14);
    ctx.fillStyle = ANIME_PALETTE.blockedVeil;
    ctx.fill();
  }

  drawTileHighlightRing(
    ctx,
    cardSize,
    opts.isHinted,
    opts.isHighlightedBlocker,
    opts.nowMs,
    opts.reducedMotion,
  );

  ctx.restore();
}

function drawStickyCoverOnCard(ctx: CanvasRenderingContext2D, cardSize: number): void {
  const s = cardSize * 0.84;
  ctx.save();
  drawRoundedRect(ctx, -s / 2, -s / 2, s, s, 8);
  ctx.fillStyle = ANIME_PALETTE.stickyYellow;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  ctx.fillStyle = ANIME_PALETTE.stickyFold;
  ctx.fillRect(-s / 2 + 2, -s / 2 + 2, s - 4, 8);

  drawSoftText(ctx, "?", 0, 3, {
    size: FONT_SIZES.cta,
    weight: "700",
    color: ANIME_PALETTE.inkSoft,
    haloWidth: 2,
  });
  ctx.restore();
}
