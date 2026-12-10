import type { AsciiLevelConfig, ChapterId } from "../configs/types";
import { CHAPTER_TITLES } from "../core/meta";
import { drawTopIconChip } from "./desk-painter";
import { drawCloseCrossIcon, drawCrownBadgeIcon, drawLockIcon, drawPlumpStarIcon } from "./icons";
import type { HitRegion, StageLayout } from "./layout";
import { drawWarmPaperBackdrop } from "./overlay-painter";
import {
  ANIME_PALETTE,
  FONT_SIZES,
  drawGameTitleText,
  drawPaperButton,
  drawRoundedRect,
  drawSoftText,
} from "./typography";

export interface StageMapViewState {
  readonly levels: readonly AsciiLevelConfig[];
  readonly activeChapter: ChapterId;
  readonly unlockedLevelIndex: number;
  readonly selectedStageIndex: number;
  readonly bestStarsByLevel: Readonly<Record<string, 1 | 2 | 3>>;
}

const CHAPTER_SHORT_LABELS: Readonly<Record<1 | 2 | 3 | 4 | 5, string>> = {
  1: "实习",
  2: "项目",
  3: "摸鱼",
  4: "冲刺",
  5: "景观",
};

function drawChapterTabRow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  activeChapter: 1 | 2 | 3 | 4 | 5,
  hitRegions: HitRegion[],
): void {
  const gap = 6;
  const tabW = Math.floor((w - gap * 4) / 5);
  const tabH = 34;

  for (const ch of [1, 2, 3, 4, 5] as const) {
    const tx = x + (ch - 1) * (tabW + gap);
    const isSel = ch === activeChapter;
    drawPaperButton(
      ctx,
      tx,
      y,
      tabW,
      tabH,
      CHAPTER_SHORT_LABELS[ch],
      isSel ? "sticky" : "cream",
      false,
      13.5,
    );
    hitRegions.push({
      id: `SELECT_MAP_CHAPTER_${ch}`,
      x: tx,
      y,
      w: tabW,
      h: tabH + 4,
    });
  }
}

function drawThreeMiniStars(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  stars: 1 | 2 | 3,
): void {
  drawPlumpStarIcon(ctx, cx - 13, cy, 5.2, stars >= 1);
  drawPlumpStarIcon(ctx, cx, cy - 1, 5.6, stars >= 2);
  drawPlumpStarIcon(ctx, cx + 13, cy, 5.2, stars >= 3);
}

function drawClearedStageCell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  stageNum: number,
  stars: 1 | 2 | 3,
  isBoss: boolean,
): void {
  drawRoundedRect(ctx, x, y + 2.5, w, h, 12);
  ctx.fillStyle = "#8EB782";
  ctx.fill();

  drawRoundedRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = isBoss ? "#FFF4D2" : "#F3FBE9";
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = isBoss ? ANIME_PALETTE.goldDeep : "#4A7840";
  ctx.stroke();

  if (isBoss) {
    drawCrownBadgeIcon(ctx, x + w - 12, y + 11, 11);
  }
  drawSoftText(ctx, String(stageNum), x + w / 2, y + h * 0.38, {
    size: 16,
    weight: "900",
    color: "#2B5724",
  });
  drawThreeMiniStars(ctx, x + w / 2, y + h * 0.76, stars);
}

function drawFrontierStageCell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  stageNum: number,
  isBoss: boolean,
): void {
  drawPaperButton(ctx, x, y, w, h, "", isBoss ? "coral" : "green", false, 16);
  if (isBoss) {
    drawCrownBadgeIcon(ctx, x + w - 12, y + 11, 11);
  }
  drawSoftText(ctx, String(stageNum), x + w / 2, y + h * 0.38, {
    size: 17,
    weight: "900",
    color: "#FFFDF8",
  });
  drawSoftText(ctx, isBoss ? "晋升战" : "当前", x + w / 2, y + h * 0.75, {
    size: 10.5,
    weight: "800",
    color: "#FFFDF6",
  });
}

function drawLockedStageCell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  stageNum: number,
  isBoss: boolean,
): void {
  drawRoundedRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = "#E8DAC6";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#BCA58C";
  ctx.stroke();

  if (isBoss) {
    drawCrownBadgeIcon(ctx, x + w - 12, y + 11, 10);
  }
  drawSoftText(ctx, String(stageNum), x + w / 2, y + h * 0.36, {
    size: 14,
    weight: "700",
    color: ANIME_PALETTE.inkMuted,
  });
  drawLockIcon(ctx, x + w / 2, y + h * 0.72, 12, "#9E846E");
}

function drawSingleMapStageSlot(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  cellW: number,
  cellH: number,
  stageIdx: number,
  view: StageMapViewState,
  hitRegions: HitRegion[],
): void {
  const lvl = view.levels[stageIdx];
  const stageNum = lvl?.stageNumber ?? stageIdx + 1;
  const isBoss = lvl?.isBoss === true || stageNum % 16 === 0;

  if (stageIdx < view.unlockedLevelIndex) {
    const stars = (lvl ? view.bestStarsByLevel[lvl.id] : undefined) ?? 1;
    drawClearedStageCell(ctx, cx, cy, cellW, cellH, stageNum, stars, isBoss);
    hitRegions.push({ id: `PICK_STAGE_${stageIdx}`, x: cx, y: cy, w: cellW, h: cellH });
  } else if (stageIdx === view.unlockedLevelIndex) {
    drawFrontierStageCell(ctx, cx, cy, cellW, cellH, stageNum, isBoss);
    hitRegions.push({ id: `PICK_STAGE_${stageIdx}`, x: cx, y: cy, w: cellW, h: cellH });
  } else {
    drawLockedStageCell(ctx, cx, cy, cellW, cellH, stageNum, isBoss);
  }
}

function drawChapterStageGrid(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  chapter: 1 | 2 | 3 | 4 | 5,
  view: StageMapViewState,
  hitRegions: HitRegion[],
): void {
  const cols = 4;
  const gap = 10;
  const cellW = Math.floor((w - gap * (cols - 1)) / cols);
  const cellH = 54;
  const baseIdx = (chapter - 1) * 16;

  for (let i = 0; i < 16; i += 1) {
    const cx = x + (i % cols) * (cellW + gap);
    const cy = y + Math.floor(i / cols) * (cellH + gap);
    drawSingleMapStageSlot(ctx, cx, cy, cellW, cellH, baseIdx + i, view, hitRegions);
  }
}

export function drawStageMapOverlay(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  view: StageMapViewState,
  hitRegions: HitRegion[],
): void {
  const ch = Math.max(1, Math.min(5, view.activeChapter || 1)) as 1 | 2 | 3 | 4 | 5;
  const cardH = 426;
  const { cardX, cardY, cardW } = drawWarmPaperBackdrop(ctx, layout, cardH, "职场晋升路线");

  drawGameTitleText(ctx, "八十关晋升地图", cardX + cardW / 2, cardY + 34, {
    size: FONT_SIZES.title,
    topColor: ANIME_PALETTE.inkDark,
    strokeColor: "#FFFDF7",
    strokeWidth: 3.5,
  });

  const closeS = 34;
  const closeX = cardX + cardW - closeS - 14;
  const closeY = cardY + 16;
  drawTopIconChip(ctx, closeX, closeY, closeS, ANIME_PALETTE.creamLight);
  drawCloseCrossIcon(ctx, closeX + closeS / 2, closeY + closeS / 2, closeS * 0.72);
  hitRegions.push({
    id: "CLOSE_STAGE_MAP",
    x: closeX - 4,
    y: closeY - 4,
    w: closeS + 8,
    h: closeS + 8,
  });

  const padX = cardX + 18;
  const innerW = cardW - 36;
  drawChapterTabRow(ctx, padX, cardY + 62, innerW, ch, hitRegions);

  const chStart = (ch - 1) * 16;
  const chCleared = Math.max(0, Math.min(16, view.unlockedLevelIndex - chStart));
  let chStars = 0;
  for (let i = 0; i < chCleared; i += 1) {
    const lvl = view.levels[chStart + i];
    if (lvl) chStars += view.bestStarsByLevel[lvl.id] ?? 1;
  }

  const bannerY = cardY + 108;
  drawRoundedRect(ctx, padX, bannerY, innerW, 28, 10);
  ctx.fillStyle = "rgba(184, 142, 96, 0.18)";
  ctx.fill();

  drawSoftText(ctx, CHAPTER_TITLES[ch], padX + 10, bannerY + 14.5, {
    size: 13,
    weight: "800",
    color: ANIME_PALETTE.inkDark,
    align: "left",
  });
  drawSoftText(ctx, `已通 ${chCleared}/16 · ★${chStars}/48`, padX + innerW - 10, bannerY + 14.5, {
    size: 12,
    weight: "800",
    color: ANIME_PALETTE.ctaGreenStroke,
    align: "right",
  });

  drawChapterStageGrid(ctx, padX, cardY + 148, innerW, ch, view, hitRegions);
}
