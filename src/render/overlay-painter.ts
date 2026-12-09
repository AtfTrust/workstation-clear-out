import type { CopyCatalog, ItemId, SaveV2, TrinketConfig } from "../configs/types";
import { type ArtRegistry, getCatSpriteRect } from "./assets";
import { drawItemSpriteFromAtlas } from "./desk-painter";
import { drawBellIcon, drawMusicBeamIcon, drawPlumpStarIcon } from "./icons";
import type { HitRegion, StageLayout } from "./layout";
import {
  ANIME_PALETTE,
  FONT_SIZES,
  drawPaperButton,
  drawRoundedRect,
  drawSoftText,
} from "./typography";

export interface StageClearSummary {
  readonly stageNumber: number;
  readonly stageTitle: string;
  readonly isDaily: boolean;
  readonly hasNextStage: boolean;
  readonly stepsUsed: number;
  readonly optimalSteps: number;
  readonly maxCombo: number;
}

export function drawWarmPaperBackdrop(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  cardH: number,
): { readonly cardX: number; readonly cardY: number; readonly cardW: number } {
  ctx.save();
  ctx.fillStyle = "rgba(56, 36, 24, 0.52)";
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

interface SettingToggleSpec {
  readonly id: string;
  readonly label: string;
  readonly on: boolean;
  readonly iconKind: "music" | "bell" | "none";
  readonly x: number;
  readonly y: number;
  readonly w: number;
}

function drawSettingSwitchTile(
  ctx: CanvasRenderingContext2D,
  spec: SettingToggleSpec,
  stateText: string,
): void {
  const h = 46;
  drawPaperButton(ctx, spec.x, spec.y, spec.w, h, "", spec.on ? "sticky" : "cream");

  const iconColor = spec.on ? ANIME_PALETTE.inkDark : ANIME_PALETTE.inkMuted;
  let textLeft = spec.x + 14;
  if (spec.iconKind === "music") {
    drawMusicBeamIcon(ctx, spec.x + 20, spec.y + h / 2, 18, iconColor);
    textLeft = spec.x + 34;
  } else if (spec.iconKind === "bell") {
    drawBellIcon(ctx, spec.x + 20, spec.y + h / 2, 18, iconColor);
    textLeft = spec.x + 34;
  }

  drawSoftText(ctx, spec.label, textLeft, spec.y + h / 2 + 0.5, {
    size: FONT_SIZES.caption + 1,
    weight: "700",
    color: iconColor,
    align: "left",
  });

  drawSoftText(ctx, stateText, spec.x + spec.w - 14, spec.y + h / 2 + 0.5, {
    size: FONT_SIZES.caption,
    weight: "700",
    color: spec.on ? ANIME_PALETTE.ctaGreenDark : ANIME_PALETTE.inkMuted,
    align: "right",
  });
}

export function drawPauseOverlay(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  copy: CopyCatalog,
  save: SaveV2,
  inPlayScene: boolean,
  hitRegions: HitRegion[],
): void {
  const cardH = inPlayScene ? 430 : 324;
  const { cardX, cardY, cardW } = drawWarmPaperBackdrop(ctx, layout, cardH);

  drawSoftText(ctx, copy.pauseTitle, cardX + cardW / 2, cardY + 38, {
    size: FONT_SIZES.title + 2,
    weight: "700",
  });

  const padX = cardX + 20;
  const innerW = cardW - 40;
  const halfW = Math.floor((innerW - 10) / 2);
  const row1Y = cardY + 70;
  const row2Y = row1Y + 56;

  const toggles: readonly SettingToggleSpec[] = [
    {
      id: "TOGGLE_BGM",
      label: copy.bgmToggle,
      on: save.bgmEnabled,
      iconKind: "music",
      x: padX,
      y: row1Y,
      w: halfW,
    },
    {
      id: "TOGGLE_SOUND",
      label: copy.soundToggle,
      on: save.soundEnabled,
      iconKind: "bell",
      x: padX + halfW + 10,
      y: row1Y,
      w: halfW,
    },
    {
      id: "TOGGLE_VIBRATE",
      label: copy.vibrationToggle,
      on: save.vibrationEnabled,
      iconKind: "none",
      x: padX,
      y: row2Y,
      w: halfW,
    },
    {
      id: "TOGGLE_MOTION",
      label: copy.reducedMotionToggle,
      on: save.reducedMotion,
      iconKind: "none",
      x: padX + halfW + 10,
      y: row2Y,
      w: halfW,
    },
  ];

  for (const t of toggles) {
    drawSettingSwitchTile(ctx, t, t.on ? copy.stateOn : copy.stateOff);
    hitRegions.push({ id: t.id, x: t.x, y: t.y, w: t.w, h: 50 });
  }

  let curY = row2Y + 64;
  drawPaperButton(ctx, padX, curY, innerW, 50, copy.resumeWork, "green", false, FONT_SIZES.cta - 2);
  hitRegions.push({ id: "PAUSE_RESUME", x: padX, y: curY, w: innerW, h: 54 });
  curY += 60;

  drawPaperButton(ctx, padX, curY, innerW, 48, copy.howToPlay, "sticky", false, FONT_SIZES.button);
  hitRegions.push({ id: "OPEN_CHEATSHEET", x: padX, y: curY, w: innerW, h: 52 });
  curY += 58;

  if (inPlayScene) {
    drawPaperButton(ctx, padX, curY, halfW, 48, copy.restartNow, "cream", false, FONT_SIZES.button);
    hitRegions.push({ id: "MODAL_RESTART", x: padX, y: curY, w: halfW, h: 52 });

    drawPaperButton(
      ctx,
      padX + halfW + 10,
      curY,
      halfW,
      48,
      copy.backToDesk,
      "cream",
      false,
      FONT_SIZES.button,
    );
    hitRegions.push({ id: "PAUSE_GO_HOME", x: padX + halfW + 10, y: curY, w: halfW, h: 52 });
  }
}

export function drawStageClearOverlay(
  ctx: CanvasRenderingContext2D,
  art: ArtRegistry,
  layout: StageLayout,
  summary: StageClearSummary,
  copy: CopyCatalog,
  hitRegions: HitRegion[],
): void {
  const showTwoButtons = !summary.isDaily && summary.hasNextStage;
  const cardH = showTwoButtons ? 294 : 240;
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
      cardY - 48,
      80,
      80,
    );
  }

  const title = summary.isDaily
    ? `${copy.dailyDesk} · ${copy.stageClearTitle}`
    : `第 ${summary.stageNumber} 关 · ${copy.stageClearTitle}`;
  drawSoftText(ctx, title, cardX + cardW / 2, cardY + 46, {
    size: FONT_SIZES.title + 1,
    weight: "700",
  });

  const cx = cardX + cardW / 2;
  drawPlumpStarIcon(ctx, cx - 38, cardY + 86, 13);
  drawPlumpStarIcon(ctx, cx, cardY + 82, 16);
  drawPlumpStarIcon(ctx, cx + 38, cardY + 86, 13);

  const stats = summary.isDaily
    ? `${copy.dailyStepsLabel} ${summary.stepsUsed}  ·  ${copy.dailyOptimalLabel} ${summary.optimalSteps}`
    : `步数 ${summary.stepsUsed}  ·  最高连击 ×${Math.max(1, summary.maxCombo)}`;
  drawSoftText(ctx, stats, cx, cardY + 124, {
    size: FONT_SIZES.body,
    weight: "600",
    color: ANIME_PALETTE.inkSoft,
  });

  const bx = cardX + 26;
  const bw = cardW - 52;
  if (showTwoButtons) {
    drawPaperButton(ctx, bx, cardY + 158, bw, 54, copy.nextStage, "green", false, FONT_SIZES.cta);
    hitRegions.push({ id: "NEXT_STAGE_NOW", x: bx, y: cardY + 158, w: bw, h: 58 });

    drawPaperButton(
      ctx,
      bx,
      cardY + 224,
      bw,
      46,
      copy.backToDesk,
      "cream",
      false,
      FONT_SIZES.button,
    );
    hitRegions.push({ id: "PAUSE_GO_HOME", x: bx, y: cardY + 224, w: bw, h: 50 });
  } else {
    drawPaperButton(
      ctx,
      bx,
      cardY + 160,
      bw,
      54,
      copy.backToDesk,
      "green",
      false,
      FONT_SIZES.cta - 1,
    );
    hitRegions.push({ id: "PAUSE_GO_HOME", x: bx, y: cardY + 160, w: bw, h: 58 });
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

    hitRegions.push({ id: `CLAIM_TRINKET_${itemId}`, x: cx, y: cy, w: cellW, h: cellH });
  });
}
