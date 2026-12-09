import type { DeskItem, DeskObstacle, ItemId, SlideDirection } from "../configs/types";
import type { ClockDisplayInfo } from "../core/meta";
import { type ArtRegistry, getCatSpriteRect, getItemSpriteRect } from "./assets";
import { type HitRegion, type StageLayout, getGridCellCenter } from "./layout";
import { type BlockedBumpTween, sampleBumpOffset } from "./tween";
import { ANIME_PALETTE, FONT_SIZES, drawRoundedRect, drawSoftText } from "./typography";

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

export function drawTopClockHud(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  clockInfo: ClockDisplayInfo,
  isDaily: boolean,
  dailySteps: number,
  hitRegions: HitRegion[],
): void {
  const pauseSize = 42;
  const pauseX = layout.stageLeft + 14;
  const pauseY = layout.topY + (layout.topH - pauseSize) / 2;

  ctx.save();
  drawRoundedRect(ctx, pauseX, pauseY + 3, pauseSize, pauseSize, 14);
  ctx.fillStyle = ANIME_PALETTE.shadowContact;
  ctx.fill();

  drawRoundedRect(ctx, pauseX, pauseY, pauseSize, pauseSize, 14);
  ctx.fillStyle = ANIME_PALETTE.creamLight;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  ctx.fillStyle = ANIME_PALETTE.inkDark;
  drawRoundedRect(ctx, pauseX + 14, pauseY + 13, 4.5, 16, 2);
  ctx.fill();
  drawRoundedRect(ctx, pauseX + 23.5, pauseY + 13, 4.5, 16, 2);
  ctx.fill();
  ctx.restore();

  hitRegions.push({
    id: "OPEN_PAUSE",
    x: pauseX - 4,
    y: pauseY - 4,
    w: pauseSize + 8,
    h: pauseSize + 8,
  });

  const pillX = pauseX + pauseSize + 10;
  const maxPillW = Math.max(136, layout.topMaxRightX - pillX);
  const pillW = Math.min(216, maxPillW);
  const pillY = pauseY;

  ctx.save();
  drawRoundedRect(ctx, pillX, pillY + 3, pillW, pauseSize, 15);
  ctx.fillStyle = ANIME_PALETTE.shadowContact;
  ctx.fill();

  drawRoundedRect(ctx, pillX, pillY, pillW, pauseSize, 15);
  ctx.fillStyle = ANIME_PALETTE.creamLight;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  if (isDaily) {
    drawSoftText(ctx, `每日 · ${dailySteps} 步`, pillX + pillW / 2, pillY + pauseSize / 2 + 0.5, {
      size: FONT_SIZES.button,
      weight: "700",
    });
  } else {
    drawSoftText(
      ctx,
      `${clockInfo.dayLabel} ${clockInfo.clockText}`,
      pillX + pillW / 2,
      pillY + 15,
      { size: FONT_SIZES.clock - 1, weight: "700" },
    );
    drawHourProgressDots(
      ctx,
      pillX + pillW / 2,
      pillY + 32,
      clockInfo.completedToday,
      clockInfo.totalToday,
    );
  }
  ctx.restore();
}

function drawHourProgressDots(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  y: number,
  completed: number,
  total: number,
): void {
  const count = Math.max(1, total);
  const gap = 12;
  const startX = centerX - ((count - 1) * gap) / 2;

  for (let i = 0; i < count; i += 1) {
    const cx = startX + i * gap;
    ctx.beginPath();
    ctx.arc(cx, y, i === completed ? 4.2 : 3.4, 0, Math.PI * 2);
    if (i < completed) {
      ctx.fillStyle = ANIME_PALETTE.ctaGreen;
      ctx.fill();
    } else if (i === completed) {
      ctx.fillStyle = ANIME_PALETTE.tapeAmber;
      ctx.fill();
    } else {
      ctx.fillStyle = "#DECDB8";
      ctx.fill();
    }
  }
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
  const center = getGridCellCenter(layout, obstacle.col, obstacle.row);
  const shakeX = isShaking && !reducedMotion ? Math.sin(nowMs * 0.055) * 3.5 : 0;
  const cx = center.x + shakeX;
  const cy = center.y;
  const size = layout.deskCellSize - 6;

  if (obstacle.kind === "sleeping_cat") {
    drawSleepingCatObstacle(ctx, art, cx, cy, size, obstacle.remainingZzz, nowMs, reducedMotion);
    return;
  }

  ctx.save();
  drawRoundedRect(ctx, cx - size / 2, cy - size / 2 + 3, size, size, 15);
  ctx.fillStyle = ANIME_PALETTE.shadowContact;
  ctx.fill();

  if (obstacle.kind === "monitor") {
    drawDeskCalendarObstacle(ctx, cx, cy, size);
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.44, 0, Math.PI * 2);
    ctx.fillStyle = "#C99A6B";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();

    ctx.beginPath();
    ctx.setLineDash([4, 4]);
    ctx.arc(cx, cy, size * 0.33, 0, Math.PI * 2);
    ctx.strokeStyle = "#F5E6CE";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawDeskCalendarObstacle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
): void {
  const w = size * 0.86;
  const h = size * 0.84;
  drawRoundedRect(ctx, cx - w / 2, cy - h / 2, w, h, 11);
  ctx.fillStyle = "#F7EFE0";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  // Coral calendar header strip
  drawRoundedRect(ctx, cx - w / 2 + 2, cy - h / 2 + 2, w - 4, h * 0.3, 8);
  ctx.fillStyle = ANIME_PALETTE.ctaCoral;
  ctx.fill();

  // Two spiral rings
  for (const dx of [-w * 0.22, w * 0.22]) {
    drawRoundedRect(ctx, cx + dx - 2.5, cy - h / 2 - 4, 5, 9, 2.5);
    ctx.fillStyle = ANIME_PALETTE.creamLight;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();
  }

  drawSoftText(ctx, "18", cx, cy + h * 0.15, {
    size: FONT_SIZES.body,
    weight: "700",
    color: ANIME_PALETTE.inkSoft,
    haloWidth: 0,
  });
}

function drawSleepingCatObstacle(
  ctx: CanvasRenderingContext2D,
  art: ArtRegistry,
  cx: number,
  cy: number,
  size: number,
  _remainingZzz: number,
  nowMs: number,
  reducedMotion: boolean,
): void {
  const breath = reducedMotion ? 1 : 1 + Math.sin(nowMs * 0.0032) * 0.025;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(breath, 2 - breath);

  ctx.beginPath();
  ctx.ellipse(0, 4, size * 0.46, size * 0.38, 0, 0, Math.PI * 2);
  ctx.fillStyle = ANIME_PALETTE.shadowWarm;
  ctx.fill();

  if (art.isCatReady() && art.catAtlas) {
    const rect = getCatSpriteRect("sleeping", art.catAtlas.width, art.catAtlas.height);
    const drawS = size * 1.1;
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
  const size = layout.deskCellSize - 6;
  for (const obs of obstacles) {
    if (obs.kind !== "sleeping_cat" || obs.remainingZzz <= 0) continue;
    const center = getGridCellCenter(layout, obs.col, obs.row);
    const pillW = 42;
    const pillH = 21;
    const px = center.x + size * 0.2;
    const py = center.y - size * 0.33;

    ctx.save();
    drawRoundedRect(ctx, px - pillW / 2, py - pillH / 2, pillW, pillH, 10);
    ctx.fillStyle = ANIME_PALETTE.creamLight;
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

function computeTilePose(
  layout: StageLayout,
  item: DeskItem,
  opts: {
    readonly isFloating: boolean;
    readonly isPressed: boolean;
    readonly isShakingBlocker: boolean;
    readonly bump: BlockedBumpTween | null;
    readonly nowMs: number;
    readonly reducedMotion: boolean;
  },
): { readonly cx: number; readonly cy: number; readonly scale: number } {
  const base = getGridCellCenter(layout, item.col, item.row);
  const bumpProgress =
    opts.bump && opts.bump.itemId === item.id
      ? Math.min(1, (opts.nowMs - opts.bump.startMs) / opts.bump.durationMs)
      : 1;
  const bumpOff = sampleBumpOffset(item.direction, bumpProgress, opts.reducedMotion);
  const blockerShake =
    opts.isShakingBlocker && !opts.reducedMotion ? Math.sin(opts.nowMs * 0.06) * 3.5 : 0;
  const bob =
    opts.isFloating && !opts.reducedMotion
      ? Math.sin(opts.nowMs * 0.004 + item.col * 0.9 + item.row * 1.3) * 1.3
      : 0;
  const lift = opts.isFloating ? 4.5 + bob : 0;
  const scale = opts.isPressed ? 1.08 : opts.isFloating ? 1.02 : 0.96;

  return {
    cx: base.x + item.jitterX + bumpOff.dx + blockerShake,
    cy: base.y + item.jitterY + bumpOff.dy - lift,
    scale,
  };
}

function drawTileCardBacking(
  ctx: CanvasRenderingContext2D,
  cardSize: number,
  isFloating: boolean,
): void {
  const shadowOffX = isFloating ? 3.5 : 1.5;
  const shadowOffY = isFloating ? 6.5 : 2.2;
  drawRoundedRect(
    ctx,
    -cardSize / 2 + shadowOffX,
    -cardSize / 2 + shadowOffY,
    cardSize,
    cardSize,
    15,
  );
  ctx.fillStyle = isFloating ? ANIME_PALETTE.shadowWarm : ANIME_PALETTE.shadowContact;
  ctx.fill();

  drawRoundedRect(ctx, -cardSize / 2, -cardSize / 2, cardSize, cardSize, 15);
  ctx.fillStyle = isFloating ? ANIME_PALETTE.creamLight : ANIME_PALETTE.paperBlocked;
  ctx.fill();
  ctx.lineWidth = isFloating ? 2.1 : 1.4;
  ctx.strokeStyle = isFloating ? ANIME_PALETTE.lineBrown : ANIME_PALETTE.lineMuted;
  ctx.stroke();
}

export function drawDeskItemTile(
  ctx: CanvasRenderingContext2D,
  art: ArtRegistry,
  layout: StageLayout,
  item: DeskItem,
  opts: {
    readonly isFloating: boolean;
    readonly isPressed: boolean;
    readonly isShakingBlocker: boolean;
    readonly bump: BlockedBumpTween | null;
    readonly nowMs: number;
    readonly reducedMotion: boolean;
  },
): void {
  const pose = computeTilePose(layout, item, opts);
  const cardSize = layout.deskCellSize - 7;

  ctx.save();
  ctx.translate(pose.cx, pose.cy);
  ctx.rotate((item.jitterAngleDeg * Math.PI) / 180);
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
      1,
      cardSize * 0.82,
      opts.isFloating ? 1 : 0.82,
    );
  }

  drawDirectionBadge(
    ctx,
    item.direction,
    cardSize,
    opts.isFloating,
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

const BADGE_POSE: Readonly<
  Record<SlideDirection, { readonly ax: number; readonly ay: number; readonly rot: number }>
> = {
  UP: { ax: 0, ay: -1, rot: -Math.PI / 2 },
  DOWN: { ax: 0, ay: 1, rot: Math.PI / 2 },
  LEFT: { ax: -1, ay: 0, rot: Math.PI },
  RIGHT: { ax: 1, ay: 0, rot: 0 },
};

function drawDirectionBadge(
  ctx: CanvasRenderingContext2D,
  dir: SlideDirection,
  cardSize: number,
  isFloating: boolean,
  nowMs: number,
  reducedMotion: boolean,
): void {
  const nudge = isFloating && !reducedMotion ? Math.sin(nowMs * 0.006) * 1.4 : 0;
  const dist = cardSize / 2 - 3 + nudge;
  const spec = BADGE_POSE[dir];

  ctx.save();
  ctx.translate(spec.ax * dist, spec.ay * dist);
  ctx.rotate(spec.rot);

  ctx.beginPath();
  ctx.arc(0, 0, isFloating ? 9.5 : 7, 0, Math.PI * 2);
  ctx.fillStyle = isFloating ? ANIME_PALETTE.ctaCoral : "rgba(150, 123, 106, 0.55)";
  ctx.fill();

  if (isFloating) {
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = ANIME_PALETTE.creamLight;
    ctx.stroke();
  }

  const a = isFloating ? 3.6 : 2.6;
  ctx.beginPath();
  ctx.moveTo(-a * 0.6, -a);
  ctx.lineTo(a * 0.8, 0);
  ctx.lineTo(-a * 0.6, a);
  ctx.strokeStyle = ANIME_PALETTE.creamLight;
  ctx.lineWidth = isFloating ? 2.2 : 1.6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();

  ctx.restore();
}

export function drawBlockedRayOverlay(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  bump: BlockedBumpTween | null,
  startCol: number,
  startRow: number,
  nowMs: number,
): void {
  if (!bump || !bump.blockerCell) return;
  const progress = (nowMs - bump.startMs) / bump.durationMs;
  if (progress < 0 || progress >= 1) return;

  const alpha = (1 - progress) * 0.85;
  const from = getGridCellCenter(layout, startCol, startRow);
  const to = getGridCellCenter(layout, bump.blockerCell.col, bump.blockerCell.row);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.setLineDash([6, 5]);
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.strokeStyle = ANIME_PALETTE.ctaCoral;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.stroke();

  ctx.setLineDash([]);
  const r = layout.deskCellSize * 0.44;
  drawRoundedRect(ctx, to.x - r, to.y - r, r * 2, r * 2, 16);
  ctx.strokeStyle = ANIME_PALETTE.ctaCoral;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}
