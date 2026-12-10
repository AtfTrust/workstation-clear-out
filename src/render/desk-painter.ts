import type { DeskItem, DeskObstacle, ItemId } from "../configs/types";
import type { StageProgressInfo, WorkClockStatus } from "../core/meta";
import { type ArtRegistry, getCatSpriteRect, getItemSpriteRect } from "./assets";
import { drawClockFaceIcon, drawCrownBadgeIcon, drawPauseBarsIcon, drawSpeakerIcon } from "./icons";
import { type HitRegion, type StageLayout, getHalfGridCenter } from "./layout";
import {
  type BlockedBumpTween,
  sampleCoveredWiggle,
  sampleOrbitalShuffle,
  sampleUncoverPop,
} from "./tween";
import { ANIME_PALETTE, drawGameTitleText, drawRoundedRect, drawSoftText } from "./typography";

export interface TilePaintOptions {
  readonly isFloating: boolean;
  readonly isPressed: boolean;
  readonly isHighlightedBlocker: boolean;
  readonly isHinted: boolean;
  readonly maxLayer: number;
  readonly uncoverPopProgress: number;
  readonly bump: BlockedBumpTween | null;
  readonly shuffleProgress: number;
  readonly nowMs: number;
  readonly reducedMotion: boolean;
}

export interface TopHudRenderState {
  readonly stageInfo: StageProgressInfo;
  readonly isDaily: boolean;
  readonly clearedItems: number;
  readonly totalItems: number;
  readonly waveNumber: number;
  readonly totalWaves: number;
  readonly clock: WorkClockStatus;
  readonly walletCoins: number;
  readonly sessionCoins: number;
  readonly audioActive: boolean;
  readonly controlsLocked: boolean;
  readonly nowMs: number;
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

export function drawTopIconChip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  activeFill: string,
): void {
  drawRoundedRect(ctx, x, y + 2.5, size, size, 12);
  ctx.fillStyle = "#C3A888";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  drawRoundedRect(ctx, x, y, size, size, 12);
  ctx.fillStyle = activeFill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();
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
  const barH = 7.5;
  drawRoundedRect(ctx, x, y, w, barH, 4);
  ctx.fillStyle = "#E4D3BC";
  ctx.fill();

  if (ratio > 0) {
    const fillW = Math.max(8, w * ratio);
    drawRoundedRect(ctx, x, y, fillW, barH, 4);
    ctx.fillStyle = ANIME_PALETTE.ctaGreen;
    ctx.fill();
  }
}

function resolveClockPillVisual(
  clock: WorkClockStatus,
  nowMs: number,
): {
  readonly fill: string;
  readonly border: string;
  readonly fg: string;
  readonly tag: string;
} {
  if (clock.phase === "overtime") {
    return {
      fill: "#FADAD4",
      border: ANIME_PALETTE.urgentRed,
      fg: ANIME_PALETTE.urgentRed,
      tag: `${clock.clockText} 加班中`,
    };
  }
  if (clock.phase === "rush") {
    return {
      fill: Math.sin(nowMs * 0.012) > 0 ? "#FFE08A" : "#FFF0B8",
      border: ANIME_PALETTE.goldDeep,
      fg: ANIME_PALETTE.inkDark,
      tag: `${clock.clockText} 剩${clock.remainingSec}s`,
    };
  }
  return {
    fill: ANIME_PALETTE.creamLight,
    border: ANIME_PALETTE.lineBrown,
    fg: ANIME_PALETTE.inkDark,
    tag: `${clock.clockText} 准点冲刺`,
  };
}

function drawClockAndWalletSubHud(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  hud: TopHudRenderState,
): void {
  const y = layout.subHudY;
  const h = 23;
  const leftX = layout.stageLeft + 12;
  const cv = resolveClockPillVisual(hud.clock, hud.nowMs);
  const clockW = 128;

  ctx.save();
  drawRoundedRect(ctx, leftX, y, clockW, h, 11.5);
  ctx.fillStyle = cv.fill;
  ctx.fill();
  ctx.lineWidth = 1.7;
  ctx.strokeStyle = cv.border;
  ctx.stroke();
  drawClockFaceIcon(ctx, leftX + 14, y + h / 2, 13, cv.fg);
  drawSoftText(ctx, cv.tag, leftX + 25, y + h / 2 + 0.5, {
    size: 11.5,
    weight: "800",
    align: "left",
    color: cv.fg,
  });

  if (hud.totalWaves > 1) {
    const wx = leftX + clockW + 6;
    drawRoundedRect(ctx, wx, y, 66, h, 11.5);
    ctx.fillStyle = ANIME_PALETTE.stickyYellow;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();
    drawCrownBadgeIcon(ctx, wx + 13, y + h / 2, 12);
    drawSoftText(ctx, `${hud.waveNumber}/${hud.totalWaves}波`, wx + 41, y + h / 2 + 0.5, {
      size: 11.5,
      weight: "900",
      color: ANIME_PALETTE.inkDark,
    });
  }

  const hasBonus = hud.sessionCoins > 0;
  const walletText = hasBonus
    ? `¥${hud.walletCoins} (+${hud.sessionCoins})`
    : `薪水 ¥${hud.walletCoins}`;
  const walletW = hasBonus ? 114 : 96;
  const walletX = layout.stageLeft + layout.stageW - 12 - walletW;
  drawRoundedRect(ctx, walletX, y, walletW, h, 11.5);
  ctx.fillStyle = ANIME_PALETTE.creamLight;
  ctx.fill();
  ctx.lineWidth = 1.7;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();
  drawSoftText(ctx, walletText, walletX + walletW / 2, y + h / 2 + 0.5, {
    size: 11.5,
    weight: "800",
    color: hasBonus ? ANIME_PALETTE.ctaGreenStroke : ANIME_PALETTE.inkDark,
  });
  ctx.restore();
}

export function drawTopStageHud(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  hud: TopHudRenderState,
  hitRegions: HitRegion[],
): void {
  const btnSize = 40;
  const pauseX = layout.stageLeft + 12;
  const btnY = layout.topY + (layout.topH - btnSize) / 2;

  ctx.save();
  drawTopIconChip(ctx, pauseX, btnY, btnSize, ANIME_PALETTE.creamLight);
  drawPauseBarsIcon(ctx, pauseX + btnSize / 2, btnY + btnSize / 2, btnSize * 0.56);
  ctx.restore();
  hitRegions.push({ id: "OPEN_PAUSE", x: pauseX - 3, y: btnY - 3, w: btnSize + 6, h: btnSize + 6 });

  const speakerX = pauseX + btnSize + 7;
  ctx.save();
  drawTopIconChip(
    ctx,
    speakerX,
    btnY,
    btnSize,
    hud.audioActive ? ANIME_PALETTE.stickyYellow : ANIME_PALETTE.creamLight,
  );
  drawSpeakerIcon(ctx, speakerX + btnSize / 2, btnY + btnSize / 2, btnSize * 0.6, !hud.audioActive);
  ctx.restore();
  hitRegions.push({
    id: "QUICK_TOGGLE_MASTER_AUDIO",
    x: speakerX - 3,
    y: btnY - 3,
    w: btnSize + 6,
    h: btnSize + 6,
  });

  const pillX = speakerX + btnSize + 7;
  const pillW = Math.min(232, Math.max(132, layout.topMaxRightX - pillX));

  ctx.save();
  drawRoundedRect(ctx, pillX, btnY + 2.5, pillW, btnSize, 13);
  ctx.fillStyle = "#C3A888";
  ctx.fill();
  drawRoundedRect(ctx, pillX, btnY, pillW, btnSize, 13);
  ctx.fillStyle = ANIME_PALETTE.creamLight;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  const header = hud.isDaily
    ? "每日悬赏"
    : `第${hud.stageInfo.stageNumber}关·${hud.stageInfo.stageTitle}`;
  drawSoftText(ctx, header, pillX + 10, btnY + 13.5, {
    size: 13,
    weight: "800",
    align: "left",
    color: ANIME_PALETTE.inkDark,
  });
  drawSoftText(ctx, `${hud.clearedItems}/${hud.totalItems}`, pillX + pillW - 10, btnY + 13.5, {
    size: 11.5,
    weight: "800",
    align: "right",
    color: ANIME_PALETTE.ctaGreenStroke,
  });
  drawStageProgressBar(ctx, pillX + 10, btnY + 25.5, pillW - 20, hud.clearedItems, hud.totalItems);
  ctx.restore();

  drawClockAndWalletSubHud(ctx, layout, hud);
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
    drawRoundedRect(ctx, cx - size * 0.36, cy - size * 0.36, size * 0.72, size * 0.72, 10);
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
  drawRoundedRect(ctx, cx - size / 2, cy - size / 2 + 3.5, size, size, 13);
  ctx.fillStyle = ANIME_PALETTE.tileLipCovered;
  ctx.fill();
  drawRoundedRect(ctx, cx - size / 2, cy - size / 2, size, size, 13);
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
  const breath = reducedMotion ? 1 : 1 + Math.sin(nowMs * 0.0032) * 0.025;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(breath, 2 - breath);

  ctx.beginPath();
  ctx.ellipse(0, 5, size * 0.48, size * 0.39, 0, 0, Math.PI * 2);
  ctx.fillStyle = ANIME_PALETTE.shadowWarm;
  ctx.fill();

  if (art.isCatReady() && art.catAtlas) {
    const rect = getCatSpriteRect("sleeping", art.catAtlas.width, art.catAtlas.height);
    const drawS = size * 1.15;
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
    const pillW = 42;
    const pillH = 20;
    const px = center.x + size * 0.22;
    const py = center.y - size * 0.36;

    ctx.save();
    drawRoundedRect(ctx, px - pillW / 2, py - pillH / 2 + 2, pillW, pillH, 10);
    ctx.fillStyle = ANIME_PALETTE.shadowContact;
    ctx.fill();

    drawRoundedRect(ctx, px - pillW / 2, py - pillH / 2, pillW, pillH, 10);
    ctx.fillStyle = ANIME_PALETTE.stickyYellow;
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();
    drawSoftText(ctx, `Z×${obs.remainingZzz}`, px, py + 0.5, {
      size: 12.5,
      weight: "900",
      color: ANIME_PALETTE.inkDark,
    });
    ctx.restore();
  }
}

function sampleFloatLift(item: DeskItem, opts: TilePaintOptions): number {
  if (!opts.isFloating) return 0;
  const bob = opts.reducedMotion
    ? 0
    : Math.sin(opts.nowMs * 0.0036 + item.hx * 0.7 + item.hy * 1.1) * 1.0;
  return 3.2 + bob;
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
  const swirl = sampleOrbitalShuffle(
    opts.shuffleProgress,
    item.hx * 0.9 + item.hy * 1.3 + item.layer,
    opts.reducedMotion,
  );
  const uncoverScale = sampleUncoverPop(opts.uncoverPopProgress, opts.reducedMotion);
  const baseScale = opts.isPressed ? 1.08 : opts.isFloating ? 1.01 : 0.965;

  return {
    cx: base.x + item.jitterX * 0.65 + wiggleX + blockerPulse + swirl.dx,
    cy: base.y + item.jitterY * 0.65 - sampleFloatLift(item, opts) + swirl.dy,
    scale: baseScale * uncoverScale + swirl.scaleDelta,
    extraRot: swirl.rotRad,
  };
}

function drawFolderStackTabs(
  ctx: CanvasRenderingContext2D,
  cardSize: number,
  sheetsRemain: number,
): void {
  const half = cardSize / 2;
  for (let s = sheetsRemain - 1; s >= 1; s -= 1) {
    const offY = -s * 4.2;
    drawRoundedRect(ctx, -half + 3, -half + offY, cardSize - 6, 12, 5);
    ctx.fillStyle = s === 2 ? "#E5BA78" : "#F3D399";
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();
  }
}

function drawTileCardBacking(
  ctx: CanvasRenderingContext2D,
  cardSize: number,
  isFloating: boolean,
  sheetsRemain: number,
): void {
  if (sheetsRemain > 1) {
    drawFolderStackTabs(ctx, cardSize, Math.min(3, sheetsRemain));
  }

  const half = cardSize / 2;
  const radius = Math.max(10, Math.round(cardSize * 0.2));
  const lipH = isFloating ? 4.2 : 2.8;

  drawRoundedRect(ctx, -half + 1, -half + lipH + 3, cardSize, cardSize, radius);
  ctx.fillStyle = isFloating ? ANIME_PALETTE.shadowWarm : ANIME_PALETTE.shadowContact;
  ctx.fill();

  drawRoundedRect(ctx, -half, -half + lipH, cardSize, cardSize, radius);
  ctx.fillStyle = isFloating ? ANIME_PALETTE.tileLip : ANIME_PALETTE.tileLipCovered;
  ctx.fill();
  ctx.lineWidth = isFloating ? 2 : 1.5;
  ctx.strokeStyle = isFloating ? ANIME_PALETTE.lineBrown : ANIME_PALETTE.lineMuted;
  ctx.stroke();

  drawRoundedRect(ctx, -half, -half, cardSize, cardSize, radius);
  if (isFloating) {
    const faceGrad = ctx.createLinearGradient(0, -half, 0, half);
    faceGrad.addColorStop(0, "#FFFDF9");
    faceGrad.addColorStop(1, "#F6ECDC");
    ctx.fillStyle = faceGrad;
  } else {
    ctx.fillStyle = ANIME_PALETTE.paperBlocked;
  }
  ctx.fill();
  ctx.lineWidth = isFloating ? 2 : 1.5;
  ctx.strokeStyle = isFloating ? ANIME_PALETTE.lineBrown : ANIME_PALETTE.lineMuted;
  ctx.stroke();
}

function drawTileCornerBadges(
  ctx: CanvasRenderingContext2D,
  cardSize: number,
  item: DeskItem,
  nowMs: number,
  reducedMotion: boolean,
): void {
  const half = cardSize / 2;
  const sheetsRemain = (item.folderDepth ?? 0) + 1;
  if (sheetsRemain > 1) {
    const bx = -half + 2;
    const by = -half + 2;
    drawRoundedRect(ctx, bx, by, 26, 15, 6);
    ctx.fillStyle = "#F7D07A";
    ctx.fill();
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();
    drawSoftText(ctx, `${sheetsRemain}张`, bx + 13, by + 8, {
      size: 10,
      weight: "900",
      color: ANIME_PALETTE.inkDark,
    });
  }

  const urg = item.urgentSteps;
  if (urg === undefined || urg === null) return;
  const isCounting = urg > 0;
  const pulse = isCounting && urg <= 3 && !reducedMotion ? 1 + Math.sin(nowMs * 0.018) * 0.08 : 1;
  const bw = isCounting ? 34 : 28;
  const bh = 16;

  ctx.save();
  ctx.translate(half - bw / 2 - 1, -half + bh / 2 + 1);
  ctx.scale(pulse, pulse);
  drawRoundedRect(ctx, -bw / 2, -bh / 2, bw, bh, 6);
  ctx.fillStyle = isCounting ? ANIME_PALETTE.urgentRed : "#E57363";
  ctx.fill();
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = "#FFFDF8";
  ctx.stroke();
  drawSoftText(ctx, isCounting ? `急${urg}` : "加急", 0, 0.5, {
    size: 10,
    weight: "900",
    color: "#FFFDF8",
  });
  ctx.restore();
}

function drawTileHighlightRing(
  ctx: CanvasRenderingContext2D,
  cardSize: number,
  opts: TilePaintOptions,
): void {
  const freshUncover = opts.uncoverPopProgress > 0 && opts.uncoverPopProgress < 1;
  if (!opts.isHinted && !opts.isHighlightedBlocker && !freshUncover) return;
  const pulse = opts.reducedMotion ? 1 : 0.78 + Math.sin(opts.nowMs * 0.012) * 0.22;
  const alpha = freshUncover && !opts.isHinted ? 1 - opts.uncoverPopProgress : pulse;
  const pad = 3.5;
  const radius = Math.max(12, Math.round(cardSize * 0.24));

  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  drawRoundedRect(
    ctx,
    -cardSize / 2 - pad,
    -cardSize / 2 - pad,
    cardSize + pad * 2,
    cardSize + pad * 2,
    radius,
  );
  ctx.lineWidth = 3;
  ctx.strokeStyle = opts.isHighlightedBlocker ? ANIME_PALETTE.ctaCoral : ANIME_PALETTE.hintGold;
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
  const cardSize = layout.deskCellSize - 4;
  const radius = Math.max(10, Math.round(cardSize * 0.2));
  const sheetsRemain = (item.folderDepth ?? 0) + 1;

  ctx.save();
  ctx.translate(pose.cx, pose.cy);
  ctx.rotate((item.jitterAngleDeg * 0.6 * Math.PI) / 180 + pose.extraRot);
  ctx.scale(pose.scale, pose.scale);

  drawTileCardBacking(ctx, cardSize, opts.isFloating, sheetsRemain);

  if (item.stickyCovered) {
    drawStickyCoverOnCard(ctx, cardSize);
  } else {
    drawItemSpriteFromAtlas(
      ctx,
      art,
      item.itemType,
      0,
      0.5,
      cardSize * 0.84,
      opts.isFloating ? 1 : 0.72,
    );
  }

  if (!opts.isFloating) {
    const depthSteps = Math.max(1, opts.maxLayer - item.layer);
    const veilAlpha = Math.min(0.36, 0.16 + depthSteps * 0.055);
    drawRoundedRect(ctx, -cardSize / 2, -cardSize / 2, cardSize, cardSize, radius);
    ctx.fillStyle = `rgba(74, 48, 31, ${veilAlpha.toFixed(3)})`;
    ctx.fill();
  }

  drawTileCornerBadges(ctx, cardSize, item, opts.nowMs, opts.reducedMotion);
  drawTileHighlightRing(ctx, cardSize, opts);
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
  ctx.fillRect(-s / 2 + 2, -s / 2 + 2, s - 4, Math.max(5, s * 0.18));

  drawGameTitleText(ctx, "?", 0, 3, {
    size: Math.max(16, Math.round(cardSize * 0.42)),
    topColor: "#FFFDF6",
    strokeColor: ANIME_PALETTE.woodDark,
    strokeWidth: 3.2,
    extrudeY: 1.2,
  });
  ctx.restore();
}
