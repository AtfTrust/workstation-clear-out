import type { CopyCatalog, ItemId, SaveV2, TrinketConfig, WorkstationTier } from "../configs/types";
import { type StageProgressInfo, WORKSTATION_TIERS } from "../core/meta";
import { type ArtRegistry, getCatSpriteRect } from "./assets";
import { drawCoverImage, drawItemSpriteFromAtlas, drawTopIconChip } from "./desk-painter";
import {
  drawChevronIcon,
  drawCrownBadgeIcon,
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

function drawWorkstationTierDecor(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  tier: WorkstationTier,
): void {
  if (tier <= 1) return;
  ctx.save();
  const matW = Math.min(286, layout.stageW * 0.74);
  const matH = 82;
  const mx = layout.stageLeft + (layout.stageW - matW) / 2 - 14;
  const my = layout.winH * 0.65;

  drawRoundedRect(ctx, mx, my, matW, matH, 16);
  ctx.fillStyle =
    tier >= 4
      ? "rgba(92, 62, 42, 0.24)"
      : tier === 3
        ? "rgba(74, 118, 92, 0.2)"
        : "rgba(248, 224, 174, 0.28)";
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = tier >= 4 ? "rgba(245, 201, 107, 0.55)" : "rgba(92, 64, 51, 0.26)";
  ctx.stroke();

  if (tier >= 3) {
    const plateW = 104;
    const plateH = 22;
    const px = layout.stageLeft + layout.stageW * 0.54;
    const py = layout.winH * 0.565;
    drawRoundedRect(ctx, px, py, plateW, plateH, 7);
    ctx.fillStyle = tier >= 4 ? "#F5D076" : "#EFE2C8";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();
    drawSoftText(ctx, WORKSTATION_TIERS[tier].title, px + plateW / 2, py + plateH / 2 + 0.5, {
      size: 11,
      weight: "900",
      color: ANIME_PALETTE.inkDark,
    });
  }
  ctx.restore();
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

  drawWorkstationTierDecor(ctx, layout, view.save.workstationTier);
  drawHomeTopControls(ctx, layout, view, hitRegions);
  drawHomePaperTitleCard(ctx, layout, view, hitRegions);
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
  const s = 40;
  const x0 = layout.stageLeft + 14;
  const y = layout.topY;

  ctx.save();
  drawTopIconChip(ctx, x0, y, s, ANIME_PALETTE.creamLight);
  drawGearIcon(ctx, x0 + s / 2, y + s / 2, s * 0.58);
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
  drawSpeakerIcon(ctx, x1 + s / 2, y + s / 2, s * 0.6, !audioActive);
  ctx.restore();
  hitRegions.push({
    id: "QUICK_TOGGLE_MASTER_AUDIO",
    x: x1 - 3,
    y: y - 3,
    w: s + 6,
    h: s + 6,
  });

  const pillX = x1 + s + 8;
  const pillW = Math.min(184, Math.max(118, layout.topMaxRightX - pillX));
  if (pillW >= 114) {
    drawTopSalaryPill(ctx, pillX, y + 2, pillW, s - 4, view, hitRegions);
  }
}

function drawTopSalaryPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  view: HomeSceneViewState,
  hitRegions: HitRegion[],
): void {
  ctx.save();
  drawRoundedRect(ctx, x, y + 2, w, h, h / 2);
  ctx.fillStyle = ANIME_PALETTE.shadowContact;
  ctx.fill();

  drawRoundedRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = ANIME_PALETTE.creamLight;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  const summary = `薪水 ¥${view.save.coins} · 摆件 ${view.save.placedTrinkets.length}/24`;
  drawSoftText(ctx, summary, x + w / 2, y + h / 2 + 0.5, {
    size: 12,
    weight: "800",
    color: ANIME_PALETTE.inkDark,
  });
  ctx.restore();

  hitRegions.push({ id: "OPEN_STAGE_MAP", x, y, w, h });
}

function drawHomePaperTitleCard(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  view: HomeSceneViewState,
  hitRegions: HitRegion[],
): void {
  const cardW = Math.min(296, layout.stageW - 44);
  const cardH = 84;
  const cardX = layout.stageLeft + Math.round((layout.stageW - cardW) / 2);
  const cardY = layout.topY + 48;

  ctx.save();
  drawRoundedRect(ctx, cardX + 1.5, cardY + 5, cardW, cardH, 18);
  ctx.fillStyle = ANIME_PALETTE.shadowWarm;
  ctx.fill();

  drawRoundedRect(ctx, cardX, cardY + 2.5, cardW, cardH, 18);
  ctx.fillStyle = "#CBB08E";
  ctx.fill();

  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 18);
  const paperGrad = ctx.createLinearGradient(0, cardY, 0, cardY + cardH);
  paperGrad.addColorStop(0, "#FFFDF9");
  paperGrad.addColorStop(1, ANIME_PALETTE.creamWarm);
  ctx.fillStyle = paperGrad;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  const tapeW = 114;
  drawRoundedRect(ctx, cardX + (cardW - tapeW) / 2, cardY - 8, tapeW, 17, 5);
  ctx.fillStyle = ANIME_PALETTE.stickyYellow;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();
  drawSoftText(
    ctx,
    WORKSTATION_TIERS[view.save.workstationTier].title,
    cardX + cardW / 2,
    cardY + 0.5,
    {
      size: 11,
      weight: "900",
      color: ANIME_PALETTE.inkDark,
    },
  );

  drawGameTitleText(ctx, view.copy.gameTitle, cardX + cardW / 2, cardY + 33, {
    size: 27,
    topColor: ANIME_PALETTE.inkDark,
    strokeColor: "#FFFDF7",
    strokeWidth: 4,
    extrudeColor: "rgba(92, 64, 51, 0.16)",
    extrudeY: 1.5,
  });

  const sub = `${view.stageInfo.chapterTitle} · 已通 ${view.stageInfo.completedCount}/${view.stageInfo.totalStages}`;
  drawSoftText(ctx, sub, cardX + cardW / 2, cardY + 64, {
    size: 12.5,
    weight: "800",
    color: ANIME_PALETTE.ctaGreenStroke,
  });
  ctx.restore();

  hitRegions.push({
    id: "OPEN_STAGE_MAP",
    x: cardX,
    y: cardY,
    w: cardW,
    h: cardH,
  });
}

function drawMonitorDailySticky(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  view: HomeSceneViewState,
  hitRegions: HitRegion[],
): void {
  const cx = layout.stageLeft + layout.stageW * 0.255;
  const cy = layout.winH * 0.468;
  const w = 82;
  const h = 58;
  const bestSteps = view.save.dailyBestStepsByDate[view.todayIsoDate];

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.05);

  drawRoundedRect(ctx, -w / 2 + 1.5, -h / 2 + 3.5, w, h, 8);
  ctx.fillStyle = "rgba(56, 33, 18, 0.2)";
  ctx.fill();

  drawRoundedRect(ctx, -w / 2, -h / 2, w, h, 8);
  ctx.fillStyle = ANIME_PALETTE.stickyYellow;
  ctx.fill();
  ctx.lineWidth = 1.9;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  drawRoundedRect(ctx, -13, -h / 2 - 4, 26, 8, 2.5);
  ctx.fillStyle = ANIME_PALETTE.ctaCoral;
  ctx.fill();
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  drawSoftText(ctx, view.copy.dailyDesk, 0, -7, {
    size: 14.5,
    weight: "900",
    color: ANIME_PALETTE.inkDark,
  });

  const subLabel = bestSteps !== undefined ? `${bestSteps}步已通` : "72块·赢道具";
  drawSoftText(ctx, subLabel, 0, 13, {
    size: 10.5,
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
  const pulse = 0.9 + Math.sin(nowMs * 0.006) * 0.1;
  const r = tSize * 0.6 * pulse;
  const grad = ctx.createRadialGradient(tx, ty + 3, 4, tx, ty + 3, r);
  grad.addColorStop(0, "rgba(255, 232, 132, 0.72)");
  grad.addColorStop(1, "rgba(255, 210, 96, 0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(tx, ty + 3, r, 0, Math.PI * 2);
  ctx.fill();

  drawSparkleHintIcon(ctx, tx - tSize * 0.42, ty - tSize * 0.32, 12, "#FFE47A");
}

function drawHomeDeskCat(
  ctx: CanvasRenderingContext2D,
  art: ArtRegistry,
  layout: StageLayout,
  view: HomeSceneViewState,
  hitRegions: HitRegion[],
): void {
  const catX = layout.stageLeft + layout.stageW * 0.77;
  const catY = layout.winH * 0.675;
  const catSize = 90;
  const isPetted = view.nowMs < view.catPettedUntilMs;

  if (art.isCatReady() && art.catAtlas) {
    const pose = isPetted ? "happy" : "sleeping";
    const rect = getCatSpriteRect(pose, art.catAtlas.width, art.catAtlas.height);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(catX, catY + 16, 36, 14, 0, 0, Math.PI * 2);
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
  hitRegions.push({ id: "PET_HOME_CAT", x: catX - 44, y: catY - 44, w: 88, h: 88 });
}

function drawHomeDeskCompanionAndTrinkets(
  ctx: CanvasRenderingContext2D,
  art: ArtRegistry,
  layout: StageLayout,
  view: HomeSceneViewState,
  hitRegions: HitRegion[],
): void {
  drawHomeDeskCat(ctx, art, layout, view, hitRegions);
  const tSize = 56;
  for (const placed of view.save.placedTrinkets) {
    const tx = layout.stageLeft + placed.xRatio * layout.stageW;
    const ty = placed.yRatio * layout.winH;
    const isSel = view.selectedTrinketId === placed.id;
    const bobY = isSel ? -3.5 + Math.sin(view.nowMs * 0.006) * 2 : 0;

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(tx, ty + tSize * 0.34, tSize * 0.35, tSize * 0.13, 0, 0, Math.PI * 2);
    ctx.fillStyle = ANIME_PALETTE.shadowWarm;
    ctx.fill();
    if (isSel) drawSelectedTrinketAura(ctx, tx, ty + bobY, tSize, view.nowMs);
    drawItemSpriteFromAtlas(ctx, art, placed.id, tx, ty + bobY, isSel ? tSize * 1.08 : tSize);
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
  const placed = view.save.placedTrinkets.find((p) => p.id === view.selectedTrinketId);
  if (!meta || !placed) return;

  const anchorX = layout.stageLeft + placed.xRatio * layout.stageW;
  const anchorY = placed.yRatio * layout.winH;
  const boxW = Math.min(292, layout.stageW - 28);
  const boxH = 56;
  const minX = layout.stageLeft + 14;
  const maxX = layout.stageLeft + layout.stageW - 14 - boxW;
  const bx = Math.max(minX, Math.min(maxX, Math.round(anchorX - boxW / 2)));
  const by = Math.max(layout.topY + 142, Math.min(layout.winH - 178, Math.round(anchorY - 82)));

  ctx.save();
  drawRoundedRect(ctx, bx + 1, by + 3.5, boxW, boxH, 14);
  ctx.fillStyle = ANIME_PALETTE.shadowWarm;
  ctx.fill();

  drawRoundedRect(ctx, bx, by, boxW, boxH, 14);
  ctx.fillStyle = "rgba(255, 253, 247, 0.97)";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  drawRoundedRect(ctx, bx + 10, by + 8, 86, 19, 9.5);
  ctx.fillStyle = ANIME_PALETTE.stickyYellow;
  ctx.fill();
  drawSoftText(ctx, meta.name, bx + 53, by + 18, {
    size: 12,
    weight: "800",
    color: ANIME_PALETTE.inkDark,
  });

  drawSoftText(ctx, meta.note, bx + 12, by + 40, {
    size: 13,
    weight: "700",
    color: ANIME_PALETTE.inkSoft,
    align: "left",
  });
  ctx.restore();
}

function drawStageSelectorStrip(
  ctx: CanvasRenderingContext2D,
  dockX: number,
  stripY: number,
  dockW: number,
  view: HomeSceneViewState,
  hitRegions: HitRegion[],
): void {
  const stripH = 30;
  ctx.save();
  drawRoundedRect(ctx, dockX, stripY + 2, dockW, stripH, 15);
  ctx.fillStyle = ANIME_PALETTE.shadowContact;
  ctx.fill();

  drawRoundedRect(ctx, dockX, stripY, dockW, stripH, 15);
  ctx.fillStyle = ANIME_PALETTE.creamLight;
  ctx.fill();
  ctx.lineWidth = 1.9;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  drawChevronIcon(
    ctx,
    dockX + 18,
    stripY + stripH / 2,
    14,
    "left",
    view.canSelectPrevStage ? ANIME_PALETTE.inkDark : "#C7B5A1",
  );
  if (view.canSelectPrevStage) {
    hitRegions.push({ id: "HOME_PREV_STAGE", x: dockX - 4, y: stripY - 4, w: 38, h: stripH + 8 });
  }

  drawChevronIcon(
    ctx,
    dockX + dockW - 18,
    stripY + stripH / 2,
    14,
    "right",
    view.canSelectNextStage ? ANIME_PALETTE.inkDark : "#C7B5A1",
  );
  if (view.canSelectNextStage) {
    hitRegions.push({
      id: "HOME_NEXT_STAGE",
      x: dockX + dockW - 34,
      y: stripY - 4,
      w: 38,
      h: stripH + 8,
    });
  }

  if (view.stageInfo.isBoss) {
    drawCrownBadgeIcon(ctx, dockX + 40, stripY + stripH / 2, 13);
  }
  const bossTag = view.stageInfo.isBoss ? "晋升战·" : "";
  const label = `第 ${view.stageInfo.stageNumber} 关 · ${bossTag}${view.stageInfo.stageTitle} (${view.stageTileCount}块)`;
  drawSoftText(ctx, label, dockX + dockW / 2, stripY + stripH / 2 + 0.5, {
    size: 12.5,
    weight: "800",
    color: ANIME_PALETTE.inkDark,
  });
  ctx.restore();
}

function drawHomeBottomDock(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  view: HomeSceneViewState,
  hitRegions: HitRegion[],
): void {
  const dockW = Math.min(344, layout.stageW - 24);
  const dockX = layout.stageLeft + Math.round((layout.stageW - dockW) / 2);
  const dockY = Math.min(layout.winH - 72, layout.toolBarY - 6);
  const btnH = 54;

  drawStageSelectorStrip(ctx, dockX, dockY - 38, dockW, view, hitRegions);

  const mapBtnW = 74;
  const upgBtnW = 88;
  const gap = 8;
  const startBtnW = dockW - mapBtnW - upgBtnW - gap * 2;

  drawPaperButton(ctx, dockX, dockY, mapBtnW, btnH, "", "cream");
  drawMapGridIcon(ctx, dockX + 19, dockY + btnH / 2, 16);
  drawSoftText(ctx, view.copy.stageSelect, dockX + 48, dockY + btnH / 2 + 0.5, {
    size: 14.5,
    weight: "900",
    color: ANIME_PALETTE.inkDark,
  });
  hitRegions.push({
    id: "OPEN_STAGE_MAP",
    x: dockX - 2,
    y: dockY - 2,
    w: mapBtnW + 4,
    h: btnH + 6,
  });

  const upgX = dockX + mapBtnW + gap;
  const tier = view.save.workstationTier;
  const maxed = tier >= 4;
  const nextCost = maxed ? 0 : WORKSTATION_TIERS[(tier + 1) as WorkstationTier].cost;
  const canAfford = !maxed && view.save.coins >= nextCost;
  drawPaperButton(
    ctx,
    upgX,
    dockY,
    upgBtnW,
    btnH,
    "",
    maxed ? "disabled" : canAfford ? "sticky" : "cream",
  );
  drawSoftText(ctx, maxed ? "总监满级" : view.copy.upgradeDesk, upgX + upgBtnW / 2, dockY + 19, {
    size: 13.5,
    weight: "900",
    color: maxed ? ANIME_PALETTE.disabledText : ANIME_PALETTE.inkDark,
  });
  drawSoftText(ctx, maxed ? `Lv.${tier}` : `¥${nextCost}`, upgX + upgBtnW / 2, dockY + 38, {
    size: 11,
    weight: "800",
    color: canAfford ? ANIME_PALETTE.ctaGreenStroke : ANIME_PALETTE.inkSoft,
  });
  if (!maxed) {
    hitRegions.push({
      id: "HOME_UPGRADE_DESK",
      x: upgX - 2,
      y: dockY - 2,
      w: upgBtnW + 4,
      h: btnH + 6,
    });
  }

  const startBtnX = upgX + upgBtnW + gap;
  drawPaperButton(
    ctx,
    startBtnX,
    dockY,
    startBtnW,
    btnH,
    view.copy.startWork,
    "green",
    false,
    FONT_SIZES.cta,
  );
  hitRegions.push({
    id: "START_CAMPAIGN",
    x: startBtnX,
    y: dockY,
    w: startBtnW,
    h: btnH + 4,
  });
}
