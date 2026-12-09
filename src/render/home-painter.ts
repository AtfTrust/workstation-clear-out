import type { CopyCatalog, ItemId, SaveV2, TrinketConfig } from "../configs/types";
import type { StageProgressInfo } from "../core/meta";
import { type ArtRegistry, getCatSpriteRect } from "./assets";
import { drawCoverImage, drawItemSpriteFromAtlas, drawTopIconChip } from "./desk-painter";
import {
  drawChevronIcon,
  drawGearIcon,
  drawMapGridIcon,
  drawSparkleHintIcon,
  drawSpeakerIcon,
} from "./icons";
import type { HitRegion, StageLayout } from "./layout";
import {
  ANIME_PALETTE,
  FONT_SIZES,
  drawGameTitleText,
  drawPaperButton,
  drawRoundedRect,
  drawSoftText,
} from "./typography";

export interface HomeSceneViewState {
  readonly save: SaveV2;
  readonly stageInfo: StageProgressInfo;
  readonly stageTileCount: number;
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
  drawHomeLogoPlaque(ctx, layout, view, hitRegions);
  drawMonitorDailySticky(ctx, layout, view, hitRegions);
  drawHomeDeskCompanionAndTrinkets(ctx, art, layout, view, hitRegions);
  drawSelectedTrinketNoteBubble(ctx, layout, view);
  drawHomeBottomDock(ctx, layout, view, hitRegions);
}

function drawHomeTopControls(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  view: HomeSceneViewState,
  hitRegions: HitRegion[],
): void {
  const s = 42;
  const x0 = layout.stageLeft + 14;
  const y = layout.topY;

  ctx.save();
  drawTopIconChip(ctx, x0, y, s, ANIME_PALETTE.creamLight);
  drawGearIcon(ctx, x0 + s / 2, y + s / 2, s * 0.6);
  ctx.restore();
  hitRegions.push({ id: "HOME_OPEN_SETTINGS", x: x0 - 3, y: y - 3, w: s + 6, h: s + 6 });

  const x1 = x0 + s + 8;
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

  const pillX = x1 + s + 10;
  const pillW = Math.min(188, Math.max(126, layout.topMaxRightX - pillX));
  if (pillW >= 120) {
    drawTopProgressPill(ctx, pillX, y + 3, pillW, s - 6, view, hitRegions);
  }
}

function drawTopProgressPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  view: HomeSceneViewState,
  hitRegions: HitRegion[],
): void {
  ctx.save();
  drawRoundedRect(ctx, x, y + 2.5, w, h, h / 2);
  ctx.fillStyle = ANIME_PALETTE.shadowContact;
  ctx.fill();

  drawRoundedRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = "rgba(255, 252, 245, 0.94)";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  const summary = `已通 ${view.stageInfo.completedCount}/${view.stageInfo.totalStages} · 摆件 ${view.save.placedTrinkets.length}/${view.trinkets.length}`;
  drawSoftText(ctx, summary, x + w / 2, y + h / 2 + 0.5, {
    size: 12.5,
    weight: "800",
    color: ANIME_PALETTE.inkDark,
  });
  ctx.restore();

  hitRegions.push({ id: "OPEN_STAGE_MAP", x, y, w, h });
}

function drawBrassRivets(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  ctx.fillStyle = "#F5C96B";
  ctx.strokeStyle = "#3E2416";
  ctx.lineWidth = 1.2;
  for (const [rx, ry] of [
    [x + 11, y + 11],
    [x + w - 11, y + 11],
    [x + 11, y + h - 11],
    [x + w - 11, y + h - 11],
  ] as const) {
    ctx.beginPath();
    ctx.arc(rx, ry, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawHomeLogoPlaque(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  view: HomeSceneViewState,
  hitRegions: HitRegion[],
): void {
  const plaqueW = Math.min(284, layout.stageW - 52);
  const plaqueH = 62;
  const plaqueX = layout.stageLeft + Math.round((layout.stageW - plaqueW) / 2);
  const plaqueY = layout.topY + 48;

  ctx.save();
  drawRoundedRect(ctx, plaqueX + 2, plaqueY + 6, plaqueW, plaqueH, 18);
  ctx.fillStyle = "rgba(42, 24, 13, 0.34)";
  ctx.fill();

  drawRoundedRect(ctx, plaqueX, plaqueY, plaqueW, plaqueH, 18);
  const woodGrad = ctx.createLinearGradient(0, plaqueY, 0, plaqueY + plaqueH);
  woodGrad.addColorStop(0, "#7C4E33");
  woodGrad.addColorStop(1, "#52311E");
  ctx.fillStyle = woodGrad;
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = "#351E11";
  ctx.stroke();

  drawRoundedRect(ctx, plaqueX + 4, plaqueY + 4, plaqueW - 8, plaqueH - 8, 14);
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = "rgba(247, 206, 126, 0.55)";
  ctx.stroke();

  drawBrassRivets(ctx, plaqueX, plaqueY, plaqueW, plaqueH);

  drawGameTitleText(ctx, view.copy.gameTitle, plaqueX + plaqueW / 2, plaqueY + 27, {
    size: 28,
    topColor: "#FFFDF6",
    bottomColor: "#FFE184",
    strokeColor: "#351D10",
    strokeWidth: 5,
    extrudeColor: "#221108",
    extrudeY: 2.5,
  });

  const ribbonW = Math.min(186, plaqueW - 44);
  const ribbonH = 23;
  const ribbonX = plaqueX + (plaqueW - ribbonW) / 2;
  const ribbonY = plaqueY + plaqueH - 11;
  drawRoundedRect(ctx, ribbonX, ribbonY, ribbonW, ribbonH, 11.5);
  ctx.fillStyle = ANIME_PALETTE.creamWarm;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  drawSoftText(
    ctx,
    view.stageInfo.chapterTitle,
    ribbonX + ribbonW / 2,
    ribbonY + ribbonH / 2 + 0.5,
    {
      size: 12.5,
      weight: "800",
      color: ANIME_PALETTE.inkDark,
    },
  );
  ctx.restore();

  hitRegions.push({
    id: "OPEN_STAGE_MAP",
    x: plaqueX,
    y: plaqueY,
    w: plaqueW,
    h: plaqueH + 14,
  });
}

function drawMonitorDailySticky(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  view: HomeSceneViewState,
  hitRegions: HitRegion[],
): void {
  const cx = layout.stageLeft + layout.stageW * 0.296;
  const cy = layout.winH * 0.486;
  const w = 94;
  const h = 68;
  const bestSteps = view.save.dailyBestStepsByDate[view.todayIsoDate];

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.045);

  drawRoundedRect(ctx, -w / 2 + 2, -h / 2 + 4, w, h, 9);
  ctx.fillStyle = "rgba(56, 33, 18, 0.22)";
  ctx.fill();

  drawRoundedRect(ctx, -w / 2, -h / 2, w, h, 9);
  const noteGrad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  noteGrad.addColorStop(0, "#FFF099");
  noteGrad.addColorStop(1, "#F8D15B");
  ctx.fillStyle = noteGrad;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  drawRoundedRect(ctx, -15, -h / 2 - 4.5, 30, 9, 3);
  ctx.fillStyle = ANIME_PALETTE.ctaCoral;
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  drawSoftText(ctx, view.copy.dailyDesk, 0, -8, {
    size: 16.5,
    weight: "900",
    displayFont: true,
    color: ANIME_PALETTE.inkDark,
  });

  const subLabel = bestSteps !== undefined ? `${bestSteps}步已通` : "54块 · 挑战";
  drawRoundedRect(ctx, -36, 6, 72, 18, 9);
  ctx.fillStyle = bestSteps !== undefined ? "rgba(91, 182, 92, 0.22)" : "rgba(255, 253, 246, 0.72)";
  ctx.fill();
  drawSoftText(ctx, subLabel, 0, 15.5, {
    size: 11.5,
    weight: "800",
    color: bestSteps !== undefined ? ANIME_PALETTE.ctaGreenStroke : ANIME_PALETTE.inkSoft,
  });
  ctx.restore();

  hitRegions.push({
    id: "START_DAILY",
    x: cx - w / 2 - 8,
    y: cy - h / 2 - 8,
    w: w + 16,
    h: h + 16,
  });
}

function drawSelectedTrinketAura(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  tSize: number,
  nowMs: number,
): void {
  const pulse = 0.88 + Math.sin(nowMs * 0.006) * 0.12;
  const r = tSize * 0.62 * pulse;
  const grad = ctx.createRadialGradient(tx, ty + 4, 4, tx, ty + 4, r);
  grad.addColorStop(0, "rgba(255, 232, 132, 0.78)");
  grad.addColorStop(0.65, "rgba(255, 210, 96, 0.28)");
  grad.addColorStop(1, "rgba(255, 210, 96, 0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(tx, ty + 4, r, 0, Math.PI * 2);
  ctx.fill();

  drawSparkleHintIcon(ctx, tx - tSize * 0.44, ty - tSize * 0.34, 13, "#FFE47A");
  drawSparkleHintIcon(ctx, tx + tSize * 0.44, ty - tSize * 0.24, 11, "#FFFDF5");
}

function drawHomeDeskCat(
  ctx: CanvasRenderingContext2D,
  art: ArtRegistry,
  layout: StageLayout,
  view: HomeSceneViewState,
  hitRegions: HitRegion[],
): void {
  const catX = layout.stageLeft + layout.stageW * 0.77;
  const catY = layout.winH * 0.7;
  const catSize = 96;
  const isPetted = view.nowMs < view.catPettedUntilMs;

  if (art.isCatReady() && art.catAtlas) {
    const pose = isPetted ? "happy" : "sleeping";
    const rect = getCatSpriteRect(pose, art.catAtlas.width, art.catAtlas.height);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(catX, catY + 18, 38, 15, 0, 0, Math.PI * 2);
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
}

function drawHomeDeskCompanionAndTrinkets(
  ctx: CanvasRenderingContext2D,
  art: ArtRegistry,
  layout: StageLayout,
  view: HomeSceneViewState,
  hitRegions: HitRegion[],
): void {
  drawHomeDeskCat(ctx, art, layout, view, hitRegions);
  const tSize = 60;
  for (const placed of view.save.placedTrinkets) {
    const tx = layout.stageLeft + placed.xRatio * layout.stageW;
    const ty = placed.yRatio * layout.winH;
    const isSel = view.selectedTrinketId === placed.id;
    const bobY = isSel ? -4 + Math.sin(view.nowMs * 0.006) * 2.2 : 0;

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(tx, ty + tSize * 0.34, tSize * 0.36, tSize * 0.14, 0, 0, Math.PI * 2);
    ctx.fillStyle = ANIME_PALETTE.shadowWarm;
    ctx.fill();
    if (isSel) drawSelectedTrinketAura(ctx, tx, ty + bobY, tSize, view.nowMs);
    drawItemSpriteFromAtlas(ctx, art, placed.id, tx, ty + bobY, isSel ? tSize * 1.1 : tSize);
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

function drawBubblePointerTail(
  ctx: CanvasRenderingContext2D,
  tailX: number,
  by: number,
  boxH: number,
  placeBelow: boolean,
): void {
  const baseEdgeY = placeBelow ? by + 1 : by + boxH - 1;
  const tipY = placeBelow ? by - 8 : by + boxH + 8;

  ctx.beginPath();
  ctx.moveTo(tailX - 8, baseEdgeY);
  ctx.lineTo(tailX, tipY);
  ctx.lineTo(tailX + 8, baseEdgeY);
  ctx.closePath();
  ctx.fillStyle = "rgba(255, 253, 247, 0.97)";
  ctx.fill();

  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tailX - 8, baseEdgeY);
  ctx.lineTo(tailX, tipY);
  ctx.lineTo(tailX + 8, baseEdgeY);
  ctx.stroke();
}

function drawSelectedTrinketNoteBubble(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  view: HomeSceneViewState,
): void {
  if (!view.selectedTrinketId) return;
  const meta = view.trinkets.find((t) => t.id === view.selectedTrinketId);
  const placed = view.save.placedTrinkets.find((p) => p.id === view.selectedTrinketId);
  if (!meta || !placed) return;

  const anchorX = layout.stageLeft + placed.xRatio * layout.stageW;
  const anchorY = placed.yRatio * layout.winH;
  const placeBelow = anchorY < layout.winH * 0.67;
  const boxW = Math.min(296, layout.stageW - 28);
  const boxH = 58;
  const minX = layout.stageLeft + 14;
  const maxX = layout.stageLeft + layout.stageW - 14 - boxW;
  const bx = Math.max(minX, Math.min(maxX, Math.round(anchorX - boxW / 2)));
  const rawY = placeBelow ? anchorY + 38 : anchorY - 38 - boxH - 10;
  const by = Math.max(layout.topY + 140, Math.min(layout.winH - 160, Math.round(rawY)));
  const tailX = Math.max(bx + 22, Math.min(bx + boxW - 22, anchorX));

  ctx.save();
  drawRoundedRect(ctx, bx + 1, by + 4, boxW, boxH, 15);
  ctx.fillStyle = ANIME_PALETTE.shadowWarm;
  ctx.fill();

  drawRoundedRect(ctx, bx, by, boxW, boxH, 15);
  ctx.fillStyle = "rgba(255, 253, 247, 0.97)";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  drawBubblePointerTail(ctx, tailX, by, boxH, placeBelow);

  drawRoundedRect(ctx, bx + 12, by + 9, 86, 20, 10);
  ctx.fillStyle = ANIME_PALETTE.stickyYellow;
  ctx.fill();
  drawSoftText(ctx, meta.name, bx + 55, by + 19.5, {
    size: 12.5,
    weight: "800",
    color: ANIME_PALETTE.inkDark,
  });

  drawSoftText(ctx, meta.note, bx + 14, by + 42, {
    size: 13.5,
    weight: "700",
    color: ANIME_PALETTE.inkSoft,
    align: "left",
  });
  ctx.restore();
}

function drawStageFloatingTag(
  ctx: CanvasRenderingContext2D,
  btnX: number,
  btnY: number,
  btnW: number,
  view: HomeSceneViewState,
  hitRegions: HitRegion[],
): void {
  const tagW = Math.min(btnW - 8, 206);
  const tagH = 25;
  const tx = btnX + Math.round((btnW - tagW) / 2);
  const ty = btnY - 17;

  ctx.save();
  drawRoundedRect(ctx, tx, ty, tagW, tagH, 12.5);
  ctx.fillStyle = ANIME_PALETTE.creamLight;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  const label = `第 ${view.stageInfo.stageNumber} 关 · ${view.stageInfo.stageTitle} (${view.stageTileCount}块)`;
  drawSoftText(ctx, label, tx + tagW / 2, ty + tagH / 2 + 0.5, {
    size: 12,
    weight: "800",
    color: ANIME_PALETTE.ctaGreenStroke,
  });

  if (view.canSelectPrevStage) {
    drawChevronIcon(ctx, tx + 11, ty + tagH / 2, 16, "left");
    hitRegions.push({ id: "HOME_PREV_STAGE", x: tx - 6, y: ty - 6, w: 30, h: tagH + 12 });
  }
  if (view.canSelectNextStage) {
    drawChevronIcon(ctx, tx + tagW - 11, ty + tagH / 2, 16, "right");
    hitRegions.push({
      id: "HOME_NEXT_STAGE",
      x: tx + tagW - 24,
      y: ty - 6,
      w: 30,
      h: tagH + 12,
    });
  }
  ctx.restore();
}

function drawHomeBottomDock(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  view: HomeSceneViewState,
  hitRegions: HitRegion[],
): void {
  const dockW = Math.min(336, layout.stageW - 28);
  const dockX = layout.stageLeft + Math.round((layout.stageW - dockW) / 2);
  const dockY = Math.min(layout.winH - 78, layout.toolBarY - 12);
  const btnH = 56;
  const mapBtnW = 96;
  const gap = 12;
  const startBtnW = dockW - mapBtnW - gap;
  const startBtnX = dockX + mapBtnW + gap;

  drawPaperButton(ctx, dockX, dockY, mapBtnW, btnH, "", "sticky");
  drawMapGridIcon(ctx, dockX + 24, dockY + btnH / 2, 19);
  drawSoftText(ctx, view.copy.stageSelect, dockX + 60, dockY + btnH / 2 + 0.5, {
    size: FONT_SIZES.button,
    weight: "900",
    displayFont: true,
    color: ANIME_PALETTE.inkDark,
  });
  hitRegions.push({
    id: "OPEN_STAGE_MAP",
    x: dockX - 2,
    y: dockY - 2,
    w: mapBtnW + 4,
    h: btnH + 8,
  });

  drawPaperButton(
    ctx,
    startBtnX,
    dockY,
    startBtnW,
    btnH,
    view.copy.startWork,
    "green",
    false,
    FONT_SIZES.title,
  );
  hitRegions.push({
    id: "START_CAMPAIGN",
    x: startBtnX,
    y: dockY + 8,
    w: startBtnW,
    h: btnH,
  });

  drawStageFloatingTag(ctx, startBtnX, dockY, startBtnW, view, hitRegions);
}
