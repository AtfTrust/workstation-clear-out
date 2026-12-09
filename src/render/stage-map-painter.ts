import type { AsciiLevelConfig, ChapterId } from "../configs/types";
import { CHAPTER_TITLES } from "../core/meta";
import { drawTopIconChip } from "./desk-painter";
import { drawCloseCrossIcon, drawLockIcon, drawPlumpStarIcon } from "./icons";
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
}

const CHAPTER_SHORT_LABELS: Readonly<Record<1 | 2 | 3 | 4 | 5, string>> = {
  1: "一章",
  2: "二章",
  3: "三章",
  4: "四章",
  5: "五章",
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

function drawClearedStageCell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  stageNum: number,
): void {
  drawRoundedRect(ctx, x, y + 3, w, h, 12);
  ctx.fillStyle = "#8BB87E";
  ctx.fill();

  drawRoundedRect(ctx, x, y, w, h, 12);
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, "#F8FFF2");
  grad.addColorStop(1, "#DFF2D4");
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = "#48783E";
  ctx.stroke();

  drawSoftText(ctx, String(stageNum), x + w / 2, y + h * 0.42, {
    size: 16,
    weight: "900",
    displayFont: true,
    color: "#2C5925",
  });
  drawPlumpStarIcon(ctx, x + w / 2, y + h * 0.76, 6.5);
}

function drawFrontierStageCell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  stageNum: number,
): void {
  drawPaperButton(ctx, x, y, w, h, "", "green", false, 16);
  drawGameTitleText(ctx, String(stageNum), x + w / 2, y + h * 0.42, {
    size: 17,
    topColor: "#FFFFFF",
    bottomColor: "#FFF3C4",
    strokeColor: "#214F25",
    strokeWidth: 3.4,
    extrudeY: 1.5,
  });
  drawSoftText(ctx, "当前", x + w / 2, y + h * 0.76, {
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
): void {
  drawRoundedRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = "#E8DAC6";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#BCA58C";
  ctx.stroke();

  drawSoftText(ctx, String(stageNum), x + w / 2, y + h * 0.38, {
    size: 14,
    weight: "700",
    color: ANIME_PALETTE.inkMuted,
  });
  drawLockIcon(ctx, x + w / 2, y + h * 0.72, 13, "#9E846E");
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
  const rows = 5;
  const gapX = 10;
  const gapY = 10;
  const cellW = Math.floor((w - gapX * (cols - 1)) / cols);
  const cellH = 50;
  const baseIdx = (chapter - 1) * 20;

  for (let i = 0; i < 20; i += 1) {
    const stageIdx = baseIdx + i;
    const stageNum = stageIdx + 1;
    const col = i % cols;
    const row = Math.floor(i / cols);
    if (row >= rows) continue;
    const cx = x + col * (cellW + gapX);
    const cy = y + row * (cellH + gapY);

    if (stageIdx < view.unlockedLevelIndex) {
      drawClearedStageCell(ctx, cx, cy, cellW, cellH, stageNum);
      hitRegions.push({ id: `PICK_STAGE_${stageIdx}`, x: cx, y: cy, w: cellW, h: cellH });
    } else if (stageIdx === view.unlockedLevelIndex) {
      drawFrontierStageCell(ctx, cx, cy, cellW, cellH, stageNum);
      hitRegions.push({ id: `PICK_STAGE_${stageIdx}`, x: cx, y: cy, w: cellW, h: cellH });
    } else {
      drawLockedStageCell(ctx, cx, cy, cellW, cellH, stageNum);
    }
  }
}

export function drawStageMapOverlay(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  view: StageMapViewState,
  hitRegions: HitRegion[],
): void {
  const ch = Math.max(1, Math.min(5, view.activeChapter || 1)) as 1 | 2 | 3 | 4 | 5;
  const cardH = 472;
  const { cardX, cardY, cardW } = drawWarmPaperBackdrop(ctx, layout, cardH);

  drawGameTitleText(ctx, "百关选关地图", cardX + cardW / 2, cardY + 34, {
    size: FONT_SIZES.title + 1,
    topColor: "#FFFDF7",
    bottomColor: "#FFE28A",
    strokeColor: ANIME_PALETTE.woodDark,
    strokeWidth: 4.5,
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
  drawChapterTabRow(ctx, padX, cardY + 64, innerW, ch, hitRegions);

  const chStart = (ch - 1) * 20;
  const chCleared = Math.max(0, Math.min(20, view.unlockedLevelIndex - chStart));
  const bannerY = cardY + 110;
  drawRoundedRect(ctx, padX, bannerY, innerW, 30, 10);
  ctx.fillStyle = "rgba(184, 142, 96, 0.18)";
  ctx.fill();

  drawSoftText(ctx, CHAPTER_TITLES[ch], padX + 12, bannerY + 15.5, {
    size: 13.5,
    weight: "800",
    color: ANIME_PALETTE.inkDark,
    align: "left",
  });
  drawSoftText(ctx, `已通 ${chCleared}/20`, padX + innerW - 12, bannerY + 15.5, {
    size: 12.5,
    weight: "800",
    color: ANIME_PALETTE.ctaGreenStroke,
    align: "right",
  });

  drawChapterStageGrid(ctx, padX, cardY + 152, innerW, ch, view, hitRegions);
}
