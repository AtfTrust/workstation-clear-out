import type { CopyCatalog, ItemId, SaveV2, TrinketConfig } from "../configs/types";
import { type ArtRegistry, getCatSpriteRect } from "./assets";
import { drawItemSpriteFromAtlas } from "./desk-painter";
import { drawBellIcon, drawMusicBeamIcon, drawPlumpStarIcon } from "./icons";
import type { HitRegion, StageLayout } from "./layout";
import {
  ANIME_PALETTE,
  FONT_SIZES,
  drawGameTitleText,
  drawPaperButton,
  drawRoundedRect,
  drawSoftText,
} from "./typography";

export interface StageClearSummary {
  readonly stageNumber: number;
  readonly stageTitle: string;
  readonly chapterTitle: string;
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
  ctx.fillStyle = "rgba(44, 26, 16, 0.58)";
  ctx.fillRect(0, 0, layout.winW, layout.winH);

  const cardW = Math.min(346, layout.stageW - 26);
  const cardX = layout.stageLeft + Math.round((layout.stageW - cardW) / 2);
  const cardY = Math.round((layout.winH - cardH) / 2);

  drawRoundedRect(ctx, cardX + 2, cardY + 8, cardW, cardH, 24);
  ctx.fillStyle = "rgba(32, 18, 10, 0.36)";
  ctx.fill();

  drawRoundedRect(ctx, cardX, cardY + 4, cardW, cardH, 24);
  ctx.fillStyle = "#CDB292";
  ctx.fill();

  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 24);
  const bgGrad = ctx.createLinearGradient(0, cardY, 0, cardY + cardH);
  bgGrad.addColorStop(0, "#FFFDF8");
  bgGrad.addColorStop(1, ANIME_PALETTE.creamWarm);
  ctx.fillStyle = bgGrad;
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  drawRoundedRect(ctx, cardX + cardW / 2 - 36, cardY - 7, 72, 15, 5);
  ctx.fillStyle = ANIME_PALETTE.tapeAmber;
  ctx.fill();
  ctx.lineWidth = 1.5;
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
  const cardH = showTutorialHint ? 282 : 254;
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

  drawGameTitleText(ctx, copy.boxFullTitle, cardX + cardW / 2, cardY + 46, {
    size: FONT_SIZES.hero - 2,
    topColor: "#FFFDF6",
    bottomColor: "#FFD280",
    strokeColor: ANIME_PALETTE.woodDark,
    strokeWidth: 5,
  });

  if (showTutorialHint) {
    drawSoftText(ctx, copy.trayFullLessonHint, cardX + cardW / 2, cardY + 86, {
      size: FONT_SIZES.body,
      weight: "700",
      color: ANIME_PALETTE.inkSoft,
    });
  }

  const btnX = cardX + 24;
  const btnW = cardW - 48;
  const rY = showTutorialHint ? cardY + 120 : cardY + 96;

  drawPaperButton(ctx, btnX, rY, btnW, 54, copy.rewindThree, "green", false, FONT_SIZES.cta);
  hitRegions.push({ id: "MODAL_REWIND", x: btnX, y: rY, w: btnW, h: 58 });

  const sY = rY + 70;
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
    size: 14.5,
    weight: "800",
    color: iconColor,
    align: "left",
  });

  drawSoftText(ctx, stateText, spec.x + spec.w - 14, spec.y + h / 2 + 0.5, {
    size: 13.5,
    weight: "800",
    color: spec.on ? ANIME_PALETTE.ctaGreenStroke : ANIME_PALETTE.inkMuted,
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
  const cardH = inPlayScene ? 436 : 330;
  const { cardX, cardY, cardW } = drawWarmPaperBackdrop(ctx, layout, cardH);

  drawGameTitleText(ctx, copy.pauseTitle, cardX + cardW / 2, cardY + 38, {
    size: FONT_SIZES.title + 2,
    topColor: "#FFFDF6",
    bottomColor: "#FFE184",
    strokeColor: ANIME_PALETTE.woodDark,
    strokeWidth: 4.8,
  });

  const padX = cardX + 20;
  const innerW = cardW - 40;
  const halfW = Math.floor((innerW - 10) / 2);
  const row1Y = cardY + 72;
  const row2Y = row1Y + 58;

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

  let curY = row2Y + 66;
  drawPaperButton(ctx, padX, curY, innerW, 50, copy.resumeWork, "green", false, FONT_SIZES.cta - 1);
  hitRegions.push({ id: "PAUSE_RESUME", x: padX, y: curY, w: innerW, h: 54 });
  curY += 62;

  drawPaperButton(ctx, padX, curY, innerW, 48, copy.howToPlay, "sticky", false, FONT_SIZES.button);
  hitRegions.push({ id: "OPEN_CHEATSHEET", x: padX, y: curY, w: innerW, h: 52 });
  curY += 60;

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
  const cardH = showTwoButtons ? 324 : 268;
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
  drawGameTitleText(ctx, title, cardX + cardW / 2, cardY + 42, {
    size: FONT_SIZES.title + 1,
    topColor: "#FFFDF6",
    bottomColor: "#FFE284",
    strokeColor: ANIME_PALETTE.woodDark,
    strokeWidth: 4.8,
  });

  const cx = cardX + cardW / 2;
  drawPlumpStarIcon(ctx, cx - 44, cardY + 82, 14);
  drawPlumpStarIcon(ctx, cx, cardY + 77, 18);
  drawPlumpStarIcon(ctx, cx + 44, cardY + 82, 14);

  const panelX = cardX + 24;
  const panelW = cardW - 48;
  drawRoundedRect(ctx, panelX, cardY + 108, panelW, 56, 14);
  ctx.fillStyle = "rgba(184, 142, 96, 0.16)";
  ctx.fill();

  const subTitle = summary.isDaily
    ? "今日54块挑战完成"
    : `${summary.chapterTitle} · ${summary.stageTitle}`;
  drawSoftText(ctx, subTitle, cx, cardY + 124, {
    size: 13,
    weight: "800",
    color: ANIME_PALETTE.ctaGreenStroke,
  });

  const stats = summary.isDaily
    ? `${copy.dailyStepsLabel} ${summary.stepsUsed}  ·  ${copy.dailyOptimalLabel} ${summary.optimalSteps}`
    : `消除 ${summary.stepsUsed} 块  ·  最高连击 ×${Math.max(1, summary.maxCombo)}`;
  drawSoftText(ctx, stats, cx, cardY + 147, {
    size: 14.5,
    weight: "800",
    color: ANIME_PALETTE.inkDark,
  });

  const bx = cardX + 26;
  const bw = cardW - 52;
  if (showTwoButtons) {
    drawPaperButton(ctx, bx, cardY + 182, bw, 54, copy.nextStage, "green", false, FONT_SIZES.cta);
    hitRegions.push({ id: "NEXT_STAGE_NOW", x: bx, y: cardY + 182, w: bw, h: 58 });

    drawPaperButton(
      ctx,
      bx,
      cardY + 250,
      bw,
      48,
      copy.backToDesk,
      "cream",
      false,
      FONT_SIZES.button,
    );
    hitRegions.push({ id: "PAUSE_GO_HOME", x: bx, y: cardY + 250, w: bw, h: 52 });
  } else {
    drawPaperButton(ctx, bx, cardY + 186, bw, 54, copy.backToDesk, "green", false, FONT_SIZES.cta);
    hitRegions.push({ id: "PAUSE_GO_HOME", x: bx, y: cardY + 186, w: bw, h: 58 });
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
  const cardH = choices.length > 0 ? 312 : 216;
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

  drawGameTitleText(ctx, copy.clockOutTitle, cardX + cardW / 2, cardY + 52, {
    size: FONT_SIZES.hero - 2,
    topColor: "#FFFDF6",
    bottomColor: "#FFE284",
    strokeColor: ANIME_PALETTE.woodDark,
    strokeWidth: 5,
  });

  if (choices.length === 0) {
    const bx = cardX + 32;
    drawPaperButton(
      ctx,
      bx,
      cardY + 124,
      cardW - 64,
      54,
      copy.backToDesk,
      "green",
      false,
      FONT_SIZES.cta,
    );
    hitRegions.push({ id: "PAUSE_GO_HOME", x: bx, y: cardY + 124, w: cardW - 64, h: 58 });
    return;
  }

  drawSoftText(ctx, copy.pickTrinketPrompt, cardX + cardW / 2, cardY + 94, {
    size: FONT_SIZES.body,
    weight: "700",
    color: ANIME_PALETTE.inkSoft,
  });

  const pad = 18;
  const gap = 10;
  const cellW = Math.floor((cardW - pad * 2 - gap * (choices.length - 1)) / choices.length);
  const cellH = 140;
  const cy = cardY + 132;

  choices.forEach((itemId, idx) => {
    const cx = cardX + pad + idx * (cellW + gap);
    const meta = trinkets.find((t) => t.id === itemId);

    ctx.save();
    drawRoundedRect(ctx, cx, cy + 4, cellW, cellH, 16);
    ctx.fillStyle = ANIME_PALETTE.tileLip;
    ctx.fill();

    drawRoundedRect(ctx, cx, cy, cellW, cellH, 16);
    ctx.fillStyle = ANIME_PALETTE.creamLight;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();

    drawItemSpriteFromAtlas(ctx, art, itemId, cx + cellW / 2, cy + 52, 62);
    drawSoftText(ctx, meta?.name ?? "", cx + cellW / 2, cy + 112, {
      size: 14,
      weight: "800",
      color: ANIME_PALETTE.inkDark,
    });
    ctx.restore();

    hitRegions.push({ id: `CLAIM_TRINKET_${itemId}`, x: cx, y: cy, w: cellW, h: cellH });
  });
}
