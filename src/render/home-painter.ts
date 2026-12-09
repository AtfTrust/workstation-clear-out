import type { CopyCatalog, ItemId, SaveV2, TrinketConfig } from "../configs/types";
import type { StageProgressInfo } from "../core/meta";
import { type ArtRegistry, getCatSpriteRect } from "./assets";
import { drawCoverImage, drawItemSpriteFromAtlas, drawTopIconChip } from "./desk-painter";
import { drawChevronIcon, drawGearIcon, drawSpeakerIcon } from "./icons";
import type { HitRegion, StageLayout } from "./layout";
import {
  ANIME_PALETTE,
  FONT_SIZES,
  drawPaperButton,
  drawRoundedRect,
  drawSoftText,
} from "./typography";

export interface HomeSceneViewState {
  readonly save: SaveV2;
  readonly stageInfo: StageProgressInfo;
  readonly canSelectPrevStage: boolean;
  readonly canSelectNextStage: boolean;
  readonly copy: CopyCatalog;
  readonly trinkets: readonly TrinketConfig[];
  readonly selectedTrinketId: ItemId | null;
  readonly catPettedUntilMs: number;
  readonly todayIsoDate: string;
  readonly nowMs: number;
}

export function drawWorkstationHomeScene(
  ctx: CanvasRenderingContext2D,
  art: ArtRegistry,
  layout: StageLayout,
  view: HomeSceneViewState,
  hitRegions: HitRegion[],
): void {
  ctx.fillStyle = "#3B281E";
  ctx.fillRect(0, 0, layout.winW, layout.winH);

  if (art.isHomeBgReady() && art.homeBg) {
    drawCoverImage(
      ctx,
      art.homeBg as unknown as CanvasImageSource,
      art.homeBg.width,
      art.homeBg.height,
      layout.stageLeft,
      0,
      layout.stageW,
      layout.winH,
    );
  } else {
    ctx.fillStyle = "#E4C9A4";
    ctx.fillRect(layout.stageLeft, 0, layout.stageW, layout.winH);
  }

  drawHomeTopControls(ctx, layout, view, hitRegions);
  drawHomeStageBannerCard(ctx, layout, view, hitRegions);
  drawMonitorDailySticky(ctx, layout, view, hitRegions);
  drawHomeDeskCompanionAndTrinkets(ctx, art, layout, view, hitRegions);
  drawSelectedTrinketNoteBubble(ctx, layout, view);
  drawHomeStartButton(ctx, layout, view, hitRegions);
}

function drawHomeTopControls(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  view: HomeSceneViewState,
  hitRegions: HitRegion[],
): void {
  const s = 42;
  const x0 = layout.stageLeft + 16;
  const y = layout.topY;

  ctx.save();
  drawTopIconChip(ctx, x0, y, s, ANIME_PALETTE.creamLight);
  drawGearIcon(ctx, x0 + s / 2, y + s / 2, s * 0.6);
  ctx.restore();
  hitRegions.push({ id: "HOME_OPEN_SETTINGS", x: x0 - 3, y: y - 3, w: s + 6, h: s + 6 });

  const x1 = x0 + s + 10;
  const audioActive = view.save.bgmEnabled || view.save.soundEnabled;
  ctx.save();
  drawTopIconChip(
    ctx,
    x1,
    y,
    s,
    audioActive ? ANIME_PALETTE.stickyYellow : ANIME_PALETTE.creamLight,
  );
  drawSpeakerIcon(ctx, x1 + s / 2, y + s / 2, s * 0.62, !audioActive);
  ctx.restore();
  hitRegions.push({
    id: "QUICK_TOGGLE_MASTER_AUDIO",
    x: x1 - 3,
    y: y - 3,
    w: s + 6,
    h: s + 6,
  });
}

function drawHomeStageBannerCard(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  view: HomeSceneViewState,
  hitRegions: HitRegion[],
): void {
  const cardW = Math.min(336, layout.stageW - 32);
  const cardH = 114;
  const cardX = layout.stageLeft + Math.round((layout.stageW - cardW) / 2);
  const cardY = layout.topY + 56;

  ctx.save();
  drawRoundedRect(ctx, cardX + 2, cardY + 5, cardW, cardH, 20);
  ctx.fillStyle = ANIME_PALETTE.shadowWarm;
  ctx.fill();

  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 20);
  ctx.fillStyle = "rgba(255, 252, 244, 0.94)";
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  drawSoftText(ctx, view.copy.gameTitle, cardX + cardW / 2, cardY + 30, {
    size: FONT_SIZES.hero - 2,
    weight: "700",
  });

  const stageLine = view.stageInfo.allCampaignFinished
    ? `${view.copy.allDoneBanner} · 第${view.stageInfo.stageNumber}关`
    : `第 ${view.stageInfo.stageNumber} 关 · ${view.stageInfo.stageTitle}`;
  drawSoftText(ctx, stageLine, cardX + cardW / 2, cardY + 64, {
    size: FONT_SIZES.clock - 1,
    weight: "700",
    color: ANIME_PALETTE.ctaGreenDark,
  });

  const metaLine = `已通 ${view.stageInfo.completedCount}/${view.stageInfo.totalStages} 关  ·  桌面摆件 ${view.save.placedTrinkets.length}/${view.trinkets.length}`;
  drawSoftText(ctx, metaLine, cardX + cardW / 2, cardY + 92, {
    size: FONT_SIZES.caption,
    weight: "600",
    color: ANIME_PALETTE.inkSoft,
  });
  ctx.restore();

  drawStageArrowButtons(ctx, cardX, cardY + 46, cardW, view, hitRegions);
}

function drawStageArrowButtons(
  ctx: CanvasRenderingContext2D,
  cardX: number,
  rowY: number,
  cardW: number,
  view: HomeSceneViewState,
  hitRegions: HitRegion[],
): void {
  const s = 34;
  if (view.canSelectPrevStage) {
    const lx = cardX + 12;
    ctx.save();
    drawTopIconChip(ctx, lx, rowY, s, ANIME_PALETTE.creamLight);
    drawChevronIcon(ctx, lx + s / 2, rowY + s / 2, s, "left");
    ctx.restore();
    hitRegions.push({ id: "HOME_PREV_STAGE", x: lx - 4, y: rowY - 4, w: s + 8, h: s + 8 });
  }
  if (view.canSelectNextStage) {
    const rx = cardX + cardW - 12 - s;
    ctx.save();
    drawTopIconChip(ctx, rx, rowY, s, ANIME_PALETTE.creamLight);
    drawChevronIcon(ctx, rx + s / 2, rowY + s / 2, s, "right");
    ctx.restore();
    hitRegions.push({ id: "HOME_NEXT_STAGE", x: rx - 4, y: rowY - 4, w: s + 8, h: s + 8 });
  }
}

function drawMonitorDailySticky(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  view: HomeSceneViewState,
  hitRegions: HitRegion[],
): void {
  const cx = layout.stageLeft + layout.stageW * 0.31;
  const cy = layout.winH * 0.48;
  const w = 108;
  const h = 84;
  const bestSteps = view.save.dailyBestStepsByDate[view.todayIsoDate];

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.05);

  drawRoundedRect(ctx, -w / 2 + 3, -h / 2 + 5, w, h, 8);
  ctx.fillStyle = ANIME_PALETTE.shadowWarm;
  ctx.fill();

  drawRoundedRect(ctx, -w / 2, -h / 2, w, h, 8);
  ctx.fillStyle = ANIME_PALETTE.stickyYellow;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  drawRoundedRect(ctx, -16, -h / 2 - 5, 32, 11, 3);
  ctx.fillStyle = ANIME_PALETTE.ctaCoral;
  ctx.fill();

  drawSoftText(ctx, view.copy.dailyDesk, 0, bestSteps ? -9 : 2, {
    size: FONT_SIZES.button,
    weight: "700",
  });

  if (bestSteps !== undefined) {
    drawSoftText(ctx, `${bestSteps}步已通`, 0, 18, {
      size: FONT_SIZES.caption,
      weight: "600",
      color: ANIME_PALETTE.ctaGreenDark,
    });
  }
  ctx.restore();

  hitRegions.push({
    id: "START_DAILY",
    x: cx - w / 2 - 6,
    y: cy - h / 2 - 6,
    w: w + 12,
    h: h + 12,
  });
}

function drawHomeDeskCompanionAndTrinkets(
  ctx: CanvasRenderingContext2D,
  art: ArtRegistry,
  layout: StageLayout,
  view: HomeSceneViewState,
  hitRegions: HitRegion[],
): void {
  const catX = layout.stageLeft + layout.stageW * 0.77;
  const catY = layout.winH * 0.71;
  const catSize = 98;
  const isPetted = view.nowMs < view.catPettedUntilMs;

  if (art.isCatReady() && art.catAtlas) {
    const pose = isPetted ? "happy" : "sleeping";
    const rect = getCatSpriteRect(pose, art.catAtlas.width, art.catAtlas.height);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(catX, catY + 18, 38, 16, 0, 0, Math.PI * 2);
    ctx.fillStyle = ANIME_PALETTE.shadowWarm;
    ctx.fill();
    ctx.drawImage(
      art.catAtlas as unknown as CanvasImageSource,
      rect.sx,
      rect.sy,
      rect.sw,
      rect.sh,
      catX - catSize / 2,
      catY - catSize / 2,
      catSize,
      catSize,
    );
    ctx.restore();
  }

  hitRegions.push({ id: "PET_HOME_CAT", x: catX - 46, y: catY - 46, w: 92, h: 92 });

  const tSize = 62;
  for (const placed of view.save.placedTrinkets) {
    const tx = layout.stageLeft + placed.xRatio * layout.stageW;
    const ty = placed.yRatio * layout.winH;
    const isSel = view.selectedTrinketId === placed.id;

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(tx, ty + tSize * 0.34, tSize * 0.38, tSize * 0.16, 0, 0, Math.PI * 2);
    ctx.fillStyle = ANIME_PALETTE.shadowWarm;
    ctx.fill();

    if (isSel) {
      ctx.beginPath();
      ctx.arc(tx, ty, tSize * 0.52, 0, Math.PI * 2);
      ctx.strokeStyle = ANIME_PALETTE.creamLight;
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    drawItemSpriteFromAtlas(ctx, art, placed.id, tx, ty, isSel ? tSize * 1.08 : tSize);
    ctx.restore();

    hitRegions.push({
      id: `TRINKET_${placed.id}`,
      x: tx - tSize / 2,
      y: ty - tSize / 2,
      w: tSize,
      h: tSize,
    });
  }
}

function drawSelectedTrinketNoteBubble(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  view: HomeSceneViewState,
): void {
  if (!view.selectedTrinketId) return;
  const meta = view.trinkets.find((t) => t.id === view.selectedTrinketId);
  if (!meta) return;

  const boxW = Math.min(326, layout.stageW - 36);
  const boxH = 66;
  const bx = layout.stageLeft + (layout.stageW - boxW) / 2;
  const by = layout.winH - 166;

  ctx.save();
  drawRoundedRect(ctx, bx, by + 4, boxW, boxH, 16);
  ctx.fillStyle = ANIME_PALETTE.shadowWarm;
  ctx.fill();

  drawRoundedRect(ctx, bx, by, boxW, boxH, 16);
  ctx.fillStyle = ANIME_PALETTE.creamLight;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  drawSoftText(ctx, meta.name, bx + 18, by + 21, {
    size: FONT_SIZES.body,
    weight: "700",
    align: "left",
  });
  drawSoftText(ctx, meta.note, bx + 18, by + 45, {
    size: FONT_SIZES.caption + 1,
    weight: "500",
    color: ANIME_PALETTE.inkSoft,
    align: "left",
  });
  ctx.restore();
}

function drawHomeStartButton(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  view: HomeSceneViewState,
  hitRegions: HitRegion[],
): void {
  const btnW = Math.min(236, layout.stageW - 64);
  const btnH = 58;
  const bx = layout.stageLeft + (layout.stageW - btnW) / 2;
  const by = layout.winH - 86;

  drawPaperButton(ctx, bx, by, btnW, btnH, view.copy.startWork, "green", false, FONT_SIZES.title);

  hitRegions.push({
    id: "START_CAMPAIGN",
    x: bx,
    y: by,
    w: btnW,
    h: btnH + 4,
  });
}
