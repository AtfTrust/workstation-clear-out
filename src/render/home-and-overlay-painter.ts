import type { CopyCatalog, ItemId, SaveV2, TrinketConfig } from "../configs/types";
import type { ClockDisplayInfo } from "../core/meta";
import { type ArtRegistry, getCatSpriteRect } from "./assets";
import { drawCoverImage, drawItemSpriteFromAtlas } from "./desk-painter";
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
  readonly clockInfo: ClockDisplayInfo;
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

  drawHomeHeaderWallClock(ctx, layout, view, hitRegions);
  drawMonitorDailySticky(ctx, layout, view, hitRegions);
  drawHomeDeskCompanionAndTrinkets(ctx, art, layout, view, hitRegions);
  drawSelectedTrinketNoteBubble(ctx, layout, view);
  drawHomeStartButton(ctx, layout, view, hitRegions);
}

function drawHomeHeaderWallClock(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  view: HomeSceneViewState,
  hitRegions: HitRegion[],
): void {
  const gearSize = 42;
  const gearX = layout.stageLeft + 16;
  const gearY = layout.topY;

  ctx.save();
  drawRoundedRect(ctx, gearX, gearY + 3, gearSize, gearSize, 14);
  ctx.fillStyle = ANIME_PALETTE.shadowContact;
  ctx.fill();
  drawRoundedRect(ctx, gearX, gearY, gearSize, gearSize, 14);
  ctx.fillStyle = ANIME_PALETTE.creamLight;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  drawSoftText(ctx, "≡", gearX + gearSize / 2, gearY + gearSize / 2 + 1, {
    size: FONT_SIZES.title,
    weight: "700",
  });
  ctx.restore();

  hitRegions.push({
    id: "HOME_OPEN_SETTINGS",
    x: gearX - 4,
    y: gearY - 4,
    w: gearSize + 8,
    h: gearSize + 8,
  });

  const clockCx = layout.stageLeft + 74;
  const clockCy = layout.topY + 106;
  drawAnalogWallClock(ctx, clockCx, clockCy, 38, view.clockInfo.clockText);

  const titleX = clockCx + 54;
  drawSoftText(ctx, view.copy.gameTitle, titleX, clockCy - 14, {
    size: FONT_SIZES.hero - 2,
    weight: "700",
    align: "left",
  });

  const subText = view.clockInfo.allCampaignFinished
    ? view.copy.allDoneBanner
    : `${view.clockInfo.dayLabel} · ${view.clockInfo.clockText}`;
  drawSoftText(ctx, subText, titleX, clockCy + 18, {
    size: FONT_SIZES.clock,
    weight: "600",
    color: ANIME_PALETTE.inkSoft,
    align: "left",
  });
}

function drawAnalogWallClock(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  clockText: string,
): void {
  const parts = clockText.split(":");
  const hour = Number.parseInt(parts[0] ?? "9", 10) || 9;
  const minute = Number.parseInt(parts[1] ?? "0", 10) || 0;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx + 2, cy + 4, radius, 0, Math.PI * 2);
  ctx.fillStyle = ANIME_PALETTE.shadowWarm;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = "#C89867";
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, radius - 6, 0, Math.PI * 2);
  ctx.fillStyle = ANIME_PALETTE.creamLight;
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.stroke();

  for (let i = 0; i < 12; i += 1) {
    const a = (i * Math.PI) / 6;
    ctx.beginPath();
    ctx.arc(
      cx + Math.cos(a) * (radius - 12),
      cy + Math.sin(a) * (radius - 12),
      1.6,
      0,
      Math.PI * 2,
    );
    ctx.fillStyle = ANIME_PALETTE.inkSoft;
    ctx.fill();
  }

  const hAngle = (((hour % 12) + minute / 60) * Math.PI) / 6 - Math.PI / 2;
  const mAngle = (minute * Math.PI) / 30 - Math.PI / 2;

  ctx.strokeStyle = ANIME_PALETTE.inkDark;
  ctx.lineCap = "round";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(hAngle) * (radius * 0.44), cy + Math.sin(hAngle) * (radius * 0.44));
  ctx.stroke();

  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(mAngle) * (radius * 0.62), cy + Math.sin(mAngle) * (radius * 0.62));
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 3, 0, Math.PI * 2);
  ctx.fillStyle = ANIME_PALETTE.ctaCoral;
  ctx.fill();
  ctx.restore();
}

function drawMonitorDailySticky(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  view: HomeSceneViewState,
  hitRegions: HitRegion[],
): void {
  const cx = layout.stageLeft + layout.stageW * 0.31;
  const cy = layout.winH * 0.48;
  const w = 104;
  const h = 84;
  const bestSteps = view.save.dailyBestStepsByDate[view.todayIsoDate];

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.06);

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
    drawSoftText(ctx, `✓ ${bestSteps}步`, 0, 18, {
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

  hitRegions.push({
    id: "PET_HOME_CAT",
    x: catX - 46,
    y: catY - 46,
    w: 92,
    h: 92,
  });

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
  const btnW = Math.min(224, layout.stageW - 64);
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

export function drawWarmPaperBackdrop(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  cardH: number,
): { readonly cardX: number; readonly cardY: number; readonly cardW: number } {
  ctx.save();
  ctx.fillStyle = "rgba(56, 36, 24, 0.5)";
  ctx.fillRect(0, 0, layout.winW, layout.winH);

  const cardW = Math.min(340, layout.stageW - 32);
  const cardX = layout.stageLeft + (layout.stageW - cardW) / 2;
  const cardY = Math.round((layout.winH - cardH) / 2);

  drawRoundedRect(ctx, cardX + 3, cardY + 7, cardW, cardH, 22);
  ctx.fillStyle = "rgba(42, 26, 16, 0.3)";
  ctx.fill();

  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 22);
  ctx.fillStyle = ANIME_PALETTE.creamWarm;
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  drawRoundedRect(ctx, cardX + cardW / 2 - 32, cardY - 7, 64, 15, 4);
  ctx.fillStyle = ANIME_PALETTE.tapeAmber;
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();
  ctx.restore();

  return { cardX, cardY, cardW };
}

export function drawBoxFullOverlay(
  ctx: CanvasRenderingContext2D,
  art: ArtRegistry,
  layout: StageLayout,
  copy: CopyCatalog,
  showTutorialHint: boolean,
  hitRegions: HitRegion[],
): void {
  const cardH = showTutorialHint ? 276 : 248;
  const { cardX, cardY, cardW } = drawWarmPaperBackdrop(ctx, layout, cardH);

  if (art.isCatReady() && art.catAtlas) {
    const rect = getCatSpriteRect("curious", art.catAtlas.width, art.catAtlas.height);
    ctx.drawImage(
      art.catAtlas as unknown as CanvasImageSource,
      rect.sx,
      rect.sy,
      rect.sw,
      rect.sh,
      cardX + cardW - 86,
      cardY - 46,
      78,
      78,
    );
  }

  drawSoftText(ctx, copy.boxFullTitle, cardX + cardW / 2, cardY + 46, {
    size: FONT_SIZES.hero - 2,
    weight: "700",
  });

  if (showTutorialHint) {
    drawSoftText(ctx, copy.trayFullLessonHint, cardX + cardW / 2, cardY + 84, {
      size: FONT_SIZES.body + 1,
      weight: "600",
      color: ANIME_PALETTE.inkSoft,
    });
  }

  const btnX = cardX + 24;
  const btnW = cardW - 48;
  const rY = showTutorialHint ? cardY + 118 : cardY + 94;

  drawPaperButton(ctx, btnX, rY, btnW, 54, copy.rewindThree, "green", false, FONT_SIZES.cta - 1);
  hitRegions.push({ id: "MODAL_REWIND", x: btnX, y: rY, w: btnW, h: 58 });

  const sY = rY + 68;
  drawPaperButton(ctx, btnX, sY, btnW, 50, copy.restartNow, "cream", false, FONT_SIZES.button);
  hitRegions.push({ id: "MODAL_RESTART", x: btnX, y: sY, w: btnW, h: 54 });
}

export function drawPauseOverlay(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  copy: CopyCatalog,
  save: SaveV2,
  inPlayScene: boolean,
  hitRegions: HitRegion[],
): void {
  const cardH = inPlayScene ? 378 : 268;
  const { cardX, cardY, cardW } = drawWarmPaperBackdrop(ctx, layout, cardH);

  drawSoftText(ctx, copy.pauseTitle, cardX + cardW / 2, cardY + 40, {
    size: FONT_SIZES.title + 2,
    weight: "700",
  });

  const padX = cardX + 22;
  const innerW = cardW - 44;
  const pillW = Math.floor((innerW - 16) / 3);
  const pillY = cardY + 74;

  const toggles: ReadonlyArray<{
    readonly id: string;
    readonly label: string;
    readonly on: boolean;
  }> = [
    { id: "TOGGLE_SOUND", label: copy.soundToggle, on: save.soundEnabled },
    { id: "TOGGLE_VIBRATE", label: copy.vibrationToggle, on: save.vibrationEnabled },
    { id: "TOGGLE_MOTION", label: copy.reducedMotionToggle, on: save.reducedMotion },
  ];

  toggles.forEach((t, idx) => {
    const px = padX + idx * (pillW + 8);
    drawPaperButton(
      ctx,
      px,
      pillY,
      pillW,
      44,
      `${t.label} ${t.on ? copy.stateOn : copy.stateOff}`,
      t.on ? "sticky" : "cream",
      false,
      FONT_SIZES.caption + 1,
    );
    hitRegions.push({ id: t.id, x: px, y: pillY, w: pillW, h: 48 });
  });

  let curY = pillY + 64;
  drawPaperButton(ctx, padX, curY, innerW, 50, copy.resumeWork, "green", false, FONT_SIZES.cta - 2);
  hitRegions.push({ id: "PAUSE_RESUME", x: padX, y: curY, w: innerW, h: 54 });
  curY += 62;

  drawPaperButton(ctx, padX, curY, innerW, 48, copy.howToPlay, "sticky", false, FONT_SIZES.button);
  hitRegions.push({ id: "OPEN_CHEATSHEET", x: padX, y: curY, w: innerW, h: 52 });
  curY += 60;

  if (inPlayScene) {
    const halfW = Math.floor((innerW - 12) / 2);
    drawPaperButton(ctx, padX, curY, halfW, 48, copy.restartNow, "cream", false, FONT_SIZES.button);
    hitRegions.push({ id: "MODAL_RESTART", x: padX, y: curY, w: halfW, h: 52 });

    drawPaperButton(
      ctx,
      padX + halfW + 12,
      curY,
      halfW,
      48,
      copy.backToDesk,
      "cream",
      false,
      FONT_SIZES.button,
    );
    hitRegions.push({
      id: "PAUSE_GO_HOME",
      x: padX + halfW + 12,
      y: curY,
      w: halfW,
      h: 52,
    });
  }
}

export function drawClockFlipOverlay(
  ctx: CanvasRenderingContext2D,
  art: ArtRegistry,
  layout: StageLayout,
  dayLabel: string,
  nextClockText: string,
  isDaily: boolean,
  stepsUsed: number,
  optimalSteps: number,
  copy: CopyCatalog,
  hitRegions: HitRegion[],
): void {
  const cardH = isDaily ? 236 : 186;
  const { cardX, cardY, cardW } = drawWarmPaperBackdrop(ctx, layout, cardH);

  if (art.isCatReady() && art.catAtlas) {
    const rect = getCatSpriteRect("happy", art.catAtlas.width, art.catAtlas.height);
    ctx.drawImage(
      art.catAtlas as unknown as CanvasImageSource,
      rect.sx,
      rect.sy,
      rect.sw,
      rect.sh,
      cardX + cardW - 84,
      cardY - 46,
      78,
      78,
    );
  }

  if (isDaily) {
    drawSoftText(ctx, `${copy.dailyStepsLabel}  ${stepsUsed}`, cardX + cardW / 2, cardY + 58, {
      size: FONT_SIZES.hero - 2,
      weight: "700",
    });
    drawSoftText(
      ctx,
      `${copy.dailyOptimalLabel}  ${optimalSteps}`,
      cardX + cardW / 2,
      cardY + 100,
      {
        size: FONT_SIZES.body + 1,
        weight: "600",
        color: ANIME_PALETTE.inkMuted,
      },
    );
    const bx = cardX + 32;
    const bw = cardW - 64;
    drawPaperButton(
      ctx,
      bx,
      cardY + 148,
      bw,
      52,
      copy.backToDesk,
      "green",
      false,
      FONT_SIZES.cta - 2,
    );
    hitRegions.push({ id: "PAUSE_GO_HOME", x: bx, y: cardY + 148, w: bw, h: 56 });
  } else {
    drawSoftText(ctx, dayLabel, cardX + cardW / 2, cardY + 58, {
      size: FONT_SIZES.clock,
      weight: "600",
      color: ANIME_PALETTE.inkSoft,
    });
    drawSoftText(ctx, nextClockText, cardX + cardW / 2, cardY + 114, {
      size: 44,
      weight: "700",
    });
    hitRegions.push({
      id: "SKIP_CLOCK_FLIP",
      x: 0,
      y: 0,
      w: layout.winW,
      h: layout.winH,
    });
  }
}

export function drawClockOutTrinketOverlay(
  ctx: CanvasRenderingContext2D,
  art: ArtRegistry,
  layout: StageLayout,
  copy: CopyCatalog,
  choices: readonly ItemId[],
  trinkets: readonly TrinketConfig[],
  hitRegions: HitRegion[],
): void {
  const cardH = choices.length > 0 ? 304 : 210;
  const { cardX, cardY, cardW } = drawWarmPaperBackdrop(ctx, layout, cardH);

  if (art.isCatReady() && art.catAtlas) {
    const rect = getCatSpriteRect("happy", art.catAtlas.width, art.catAtlas.height);
    ctx.drawImage(
      art.catAtlas as unknown as CanvasImageSource,
      rect.sx,
      rect.sy,
      rect.sw,
      rect.sh,
      cardX + cardW / 2 - 42,
      cardY - 58,
      84,
      84,
    );
  }

  drawSoftText(ctx, copy.clockOutTitle, cardX + cardW / 2, cardY + 56, {
    size: FONT_SIZES.hero - 1,
    weight: "700",
  });

  if (choices.length === 0) {
    const bx = cardX + 32;
    drawPaperButton(
      ctx,
      bx,
      cardY + 122,
      cardW - 64,
      54,
      copy.backToDesk,
      "green",
      false,
      FONT_SIZES.cta - 1,
    );
    hitRegions.push({ id: "PAUSE_GO_HOME", x: bx, y: cardY + 122, w: cardW - 64, h: 58 });
    return;
  }

  drawSoftText(ctx, copy.pickTrinketPrompt, cardX + cardW / 2, cardY + 96, {
    size: FONT_SIZES.body,
    weight: "600",
    color: ANIME_PALETTE.inkSoft,
  });

  const pad = 18;
  const gap = 10;
  const cellW = Math.floor((cardW - pad * 2 - gap * (choices.length - 1)) / choices.length);
  const cellH = 136;
  const cy = cardY + 132;

  choices.forEach((itemId, idx) => {
    const cx = cardX + pad + idx * (cellW + gap);
    const meta = trinkets.find((t) => t.id === itemId);

    ctx.save();
    drawRoundedRect(ctx, cx, cy + 3, cellW, cellH, 16);
    ctx.fillStyle = ANIME_PALETTE.shadowContact;
    ctx.fill();

    drawRoundedRect(ctx, cx, cy, cellW, cellH, 16);
    ctx.fillStyle = ANIME_PALETTE.creamLight;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();

    drawItemSpriteFromAtlas(ctx, art, itemId, cx + cellW / 2, cy + 50, 62);
    drawSoftText(ctx, meta?.name ?? "", cx + cellW / 2, cy + 108, {
      size: FONT_SIZES.caption + 1,
      weight: "700",
    });
    ctx.restore();

    hitRegions.push({
      id: `CLAIM_TRINKET_${itemId}`,
      x: cx,
      y: cy,
      w: cellW,
      h: cellH,
    });
  });
}
