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
  readonly isBoss: boolean;
  readonly hasNextStage: boolean;
  readonly stepsUsed: number;
  readonly optimalSteps: number;
  readonly maxCombo: number;
  readonly starsEarned: 1 | 2 | 3;
  readonly clockText: string;
  readonly isOvertime: boolean;
  readonly baseSalary: number;
  readonly onTimeBonus: number;
  readonly comboBonus: number;
  readonly totalCoinsAwarded: number;
  readonly bossGiftGranted: boolean;
}

export interface BoxFullModalProps {
  readonly copy: CopyCatalog;
  readonly adProtected: boolean;
  readonly walletCoins: number;
  readonly coinRescueCost: number;
  readonly showTutorialHint: boolean;
}

export function drawWarmPaperBackdrop(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  cardH: number,
  tapeLabel = "工位手账",
): { readonly cardX: number; readonly cardY: number; readonly cardW: number } {
  ctx.save();
  ctx.fillStyle = "rgba(44, 26, 16, 0.56)";
  ctx.fillRect(0, 0, layout.winW, layout.winH);

  const cardW = Math.min(344, layout.stageW - 24);
  const cardX = layout.stageLeft + Math.round((layout.stageW - cardW) / 2);
  const cardY = Math.round((layout.winH - cardH) / 2);

  drawRoundedRect(ctx, cardX + 2, cardY + 7, cardW, cardH, 22);
  ctx.fillStyle = "rgba(32, 18, 10, 0.32)";
  ctx.fill();

  drawRoundedRect(ctx, cardX, cardY + 3.5, cardW, cardH, 22);
  ctx.fillStyle = "#CBB08E";
  ctx.fill();

  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 22);
  const bgGrad = ctx.createLinearGradient(0, cardY, 0, cardY + cardH);
  bgGrad.addColorStop(0, "#FFFDF9");
  bgGrad.addColorStop(1, ANIME_PALETTE.creamWarm);
  ctx.fillStyle = bgGrad;
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  const tapeW = Math.max(92, tapeLabel.length * 13 + 24);
  drawRoundedRect(ctx, cardX + (cardW - tapeW) / 2, cardY - 9, tapeW, 18, 5);
  ctx.fillStyle = ANIME_PALETTE.stickyYellow;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();
  drawSoftText(ctx, tapeLabel, cardX + cardW / 2, cardY + 0.5, {
    size: 11,
    weight: "900",
    color: ANIME_PALETTE.inkDark,
  });
  ctx.restore();

  return { cardX, cardY, cardW };
}

export function drawBoxFullOverlay(
  ctx: CanvasRenderingContext2D,
  art: ArtRegistry,
  layout: StageLayout,
  props: BoxFullModalProps,
  hitRegions: HitRegion[],
): void {
  const canCoinRescue = !props.adProtected && props.walletCoins >= props.coinRescueCost;
  const baseH = props.showTutorialHint ? 276 : 248;
  const cardH = canCoinRescue ? baseH + 58 : baseH;
  const { cardX, cardY, cardW } = drawWarmPaperBackdrop(ctx, layout, cardH, "收纳盒告急");

  if (art.isCatReady() && art.catAtlas) {
    const rect = getCatSpriteRect("curious", art.catAtlas.width, art.catAtlas.height);
    ctx.drawImage(
      art.catAtlas as unknown as CanvasImageSource,
      rect.sx,
      rect.sy,
      rect.sw,
      rect.sh,
      cardX + cardW - 76,
      cardY - 40,
      70,
      70,
    );
  }

  drawGameTitleText(ctx, props.copy.boxFullTitle, cardX + cardW / 2, cardY + 44, {
    size: FONT_SIZES.hero - 3,
    topColor: ANIME_PALETTE.inkDark,
    strokeColor: "#FFFDF7",
    strokeWidth: 3.5,
  });

  if (props.showTutorialHint) {
    drawSoftText(ctx, props.copy.trayFullLessonHint, cardX + cardW / 2, cardY + 80, {
      size: FONT_SIZES.body,
      weight: "700",
      color: ANIME_PALETTE.inkSoft,
    });
  }

  const btnX = cardX + 22;
  const btnW = cardW - 44;
  let curY = props.showTutorialHint ? cardY + 108 : cardY + 84;

  const rewindLabel = props.adProtected ? "免广退三步" : "救急退三步";
  drawPaperButton(ctx, btnX, curY, btnW, 50, rewindLabel, "green", false, FONT_SIZES.cta);
  hitRegions.push({ id: "MODAL_REWIND", x: btnX, y: curY, w: btnW, h: 54 });
  curY += 60;

  if (canCoinRescue) {
    drawPaperButton(
      ctx,
      btnX,
      curY,
      btnW,
      46,
      `花 ¥${props.coinRescueCost} 退三步`,
      "sticky",
      false,
      FONT_SIZES.button,
    );
    hitRegions.push({ id: "MODAL_COIN_REWIND", x: btnX, y: curY, w: btnW, h: 50 });
    curY += 56;
  }

  const halfW = Math.floor((btnW - 10) / 2);
  drawPaperButton(
    ctx,
    btnX,
    curY,
    halfW,
    46,
    props.copy.restartNow,
    "cream",
    false,
    FONT_SIZES.button,
  );
  hitRegions.push({ id: "MODAL_RESTART", x: btnX, y: curY, w: halfW, h: 50 });

  const homeX = btnX + halfW + 10;
  drawPaperButton(
    ctx,
    homeX,
    curY,
    halfW,
    46,
    props.copy.backToDesk,
    "cream",
    false,
    FONT_SIZES.button,
  );
  hitRegions.push({ id: "PAUSE_GO_HOME", x: homeX, y: curY, w: halfW, h: 50 });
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
  const h = 44;
  drawPaperButton(ctx, spec.x, spec.y, spec.w, h, "", spec.on ? "sticky" : "cream");

  const iconColor = spec.on ? ANIME_PALETTE.inkDark : ANIME_PALETTE.inkMuted;
  let textLeft = spec.x + 12;
  if (spec.iconKind === "music") {
    drawMusicBeamIcon(ctx, spec.x + 18, spec.y + h / 2, 16, iconColor);
    textLeft = spec.x + 31;
  } else if (spec.iconKind === "bell") {
    drawBellIcon(ctx, spec.x + 18, spec.y + h / 2, 16, iconColor);
    textLeft = spec.x + 31;
  }

  drawSoftText(ctx, spec.label, textLeft, spec.y + h / 2 + 0.5, {
    size: 13.5,
    weight: "800",
    color: iconColor,
    align: "left",
  });

  drawSoftText(ctx, stateText, spec.x + spec.w - 12, spec.y + h / 2 + 0.5, {
    size: 13,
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
  const cardH = inPlayScene ? 416 : 318;
  const { cardX, cardY, cardW } = drawWarmPaperBackdrop(ctx, layout, cardH, "工位偏好");

  drawGameTitleText(ctx, copy.pauseTitle, cardX + cardW / 2, cardY + 38, {
    size: FONT_SIZES.title,
    topColor: ANIME_PALETTE.inkDark,
    strokeColor: "#FFFDF7",
    strokeWidth: 3.5,
  });

  const padX = cardX + 20;
  const innerW = cardW - 40;
  const halfW = Math.floor((innerW - 10) / 2);
  const row1Y = cardY + 68;
  const row2Y = row1Y + 54;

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
    hitRegions.push({ id: t.id, x: t.x, y: t.y, w: t.w, h: 48 });
  }

  let curY = row2Y + 60;
  drawPaperButton(ctx, padX, curY, innerW, 48, copy.resumeWork, "green", false, FONT_SIZES.cta);
  hitRegions.push({ id: "PAUSE_RESUME", x: padX, y: curY, w: innerW, h: 52 });
  curY += 58;

  drawPaperButton(ctx, padX, curY, innerW, 46, copy.howToPlay, "sticky", false, FONT_SIZES.button);
  hitRegions.push({ id: "OPEN_CHEATSHEET", x: padX, y: curY, w: innerW, h: 50 });
  curY += 56;

  if (inPlayScene) {
    drawPaperButton(ctx, padX, curY, halfW, 46, copy.restartNow, "cream", false, FONT_SIZES.button);
    hitRegions.push({ id: "MODAL_RESTART", x: padX, y: curY, w: halfW, h: 50 });

    drawPaperButton(
      ctx,
      padX + halfW + 10,
      curY,
      halfW,
      46,
      copy.backToDesk,
      "cream",
      false,
      FONT_SIZES.button,
    );
    hitRegions.push({ id: "PAUSE_GO_HOME", x: padX + halfW + 10, y: curY, w: halfW, h: 50 });
  }
}

function drawSalarySlipPanel(
  ctx: CanvasRenderingContext2D,
  cardX: number,
  cardY: number,
  cardW: number,
  summary: StageClearSummary,
  copy: CopyCatalog,
): void {
  const cx = cardX + cardW / 2;
  const extraBossH = summary.bossGiftGranted ? 26 : 0;
  drawRoundedRect(ctx, cardX + 20, cardY + 100, cardW - 40, 82 + extraBossH, 13);
  ctx.fillStyle = "rgba(184, 142, 96, 0.16)";
  ctx.fill();

  const subTitle = summary.isDaily
    ? `今日72块悬赏完成 · ${copy.dailyStepsLabel} ${summary.stepsUsed}`
    : `${summary.chapterTitle} · ${summary.stageTitle}`;
  drawSoftText(ctx, subTitle, cx, cardY + 117, {
    size: 12.5,
    weight: "800",
    color: ANIME_PALETTE.inkSoft,
  });

  const salaryBreakdown = `底薪+¥${summary.baseSalary} · 准点+¥${summary.onTimeBonus} · 连消+¥${summary.comboBonus}`;
  drawSoftText(ctx, salaryBreakdown, cx, cardY + 140, {
    size: 12,
    weight: "800",
    color: ANIME_PALETTE.inkDark,
  });

  drawSoftText(ctx, `实发薪水 +¥${summary.totalCoinsAwarded}`, cx, cardY + 164, {
    size: 15,
    weight: "900",
    color: ANIME_PALETTE.ctaGreenStroke,
  });

  if (summary.bossGiftGranted) {
    drawSoftText(ctx, "晋升礼包：赠道具补给已入库！", cx, cardY + 188, {
      size: 12,
      weight: "900",
      color: ANIME_PALETTE.ctaCoralDark,
    });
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
  const extraBossH = summary.bossGiftGranted ? 26 : 0;
  const cardH = (showTwoButtons ? 354 : 298) + extraBossH;
  const tapeTag = `${summary.clockText} ${summary.isOvertime ? "加班打卡" : "准点下班"}`;
  const { cardX, cardY, cardW } = drawWarmPaperBackdrop(ctx, layout, cardH, tapeTag);

  if (art.isCatReady() && art.catAtlas) {
    const rect = getCatSpriteRect("happy", art.catAtlas.width, art.catAtlas.height);
    ctx.drawImage(
      art.catAtlas as unknown as CanvasImageSource,
      rect.sx,
      rect.sy,
      rect.sw,
      rect.sh,
      cardX + cardW - 78,
      cardY - 42,
      74,
      74,
    );
  }

  const title = summary.isDaily
    ? `${copy.dailyDesk} · ${copy.stageClearTitle}`
    : `第 ${summary.stageNumber} 关 · ${copy.stageClearTitle}`;
  drawGameTitleText(ctx, title, cardX + cardW / 2, cardY + 40, {
    size: FONT_SIZES.title,
    topColor: ANIME_PALETTE.inkDark,
    strokeColor: "#FFFDF7",
    strokeWidth: 3.5,
  });

  const cx = cardX + cardW / 2;
  drawPlumpStarIcon(ctx, cx - 42, cardY + 76, 13, summary.starsEarned >= 1);
  drawPlumpStarIcon(ctx, cx, cardY + 72, 16, summary.starsEarned >= 2);
  drawPlumpStarIcon(ctx, cx + 42, cardY + 76, 13, summary.starsEarned >= 3);

  drawSalarySlipPanel(ctx, cardX, cardY, cardW, summary, copy);

  const bx = cardX + 24;
  const bw = cardW - 48;
  const btnTop = cardY + 198 + extraBossH;
  if (showTwoButtons) {
    drawPaperButton(ctx, bx, btnTop, bw, 50, copy.nextStage, "green", false, FONT_SIZES.cta);
    hitRegions.push({ id: "NEXT_STAGE_NOW", x: bx, y: btnTop, w: bw, h: 54 });
    drawPaperButton(
      ctx,
      bx,
      btnTop + 62,
      bw,
      46,
      copy.backToDesk,
      "cream",
      false,
      FONT_SIZES.button,
    );
    hitRegions.push({ id: "PAUSE_GO_HOME", x: bx, y: btnTop + 62, w: bw, h: 50 });
  } else {
    drawPaperButton(ctx, bx, btnTop + 4, bw, 50, copy.backToDesk, "green", false, FONT_SIZES.cta);
    hitRegions.push({ id: "PAUSE_GO_HOME", x: bx, y: btnTop + 4, w: bw, h: 54 });
  }
}

export function drawClockOutTrinketOverlay(
  ctx: CanvasRenderingContext2D,
  art: ArtRegistry,
  layout: StageLayout,
  copy: CopyCatalog,
  choices: readonly ItemId[],
  trinkets: readonly TrinketConfig[],
  hasNextStage: boolean,
  hitRegions: HitRegion[],
): void {
  const cardH = choices.length > 0 ? 318 : 216;
  const { cardX, cardY, cardW } = drawWarmPaperBackdrop(ctx, layout, cardH, "准点下班福利");

  if (art.isCatReady() && art.catAtlas) {
    const rect = getCatSpriteRect("happy", art.catAtlas.width, art.catAtlas.height);
    ctx.drawImage(
      art.catAtlas as unknown as CanvasImageSource,
      rect.sx,
      rect.sy,
      rect.sw,
      rect.sh,
      cardX + cardW / 2 - 38,
      cardY - 52,
      76,
      76,
    );
  }

  drawGameTitleText(ctx, copy.clockOutTitle, cardX + cardW / 2, cardY + 50, {
    size: FONT_SIZES.hero - 3,
    topColor: ANIME_PALETTE.inkDark,
    strokeColor: "#FFFDF7",
    strokeWidth: 3.5,
  });

  if (choices.length === 0) {
    const bx = cardX + 30;
    const actionId = hasNextStage ? "NEXT_STAGE_NOW" : "PAUSE_GO_HOME";
    const label = hasNextStage ? copy.nextStage : copy.backToDesk;
    drawPaperButton(ctx, bx, cardY + 124, cardW - 60, 50, label, "green", false, FONT_SIZES.cta);
    hitRegions.push({ id: actionId, x: bx, y: cardY + 124, w: cardW - 60, h: 54 });
    return;
  }

  drawSoftText(ctx, copy.pickTrinketPrompt, cardX + cardW / 2, cardY + 88, {
    size: FONT_SIZES.body,
    weight: "800",
    color: ANIME_PALETTE.inkSoft,
  });

  const pad = 16;
  const gap = 10;
  const cellW = Math.floor((cardW - pad * 2 - gap * (choices.length - 1)) / choices.length);
  const cellH = 142;
  const cy = cardY + 122;

  choices.forEach((itemId, idx) => {
    const cx = cardX + pad + idx * (cellW + gap);
    const meta = trinkets.find((t) => t.id === itemId);

    ctx.save();
    drawRoundedRect(ctx, cx, cy + 3.5, cellW, cellH, 15);
    ctx.fillStyle = ANIME_PALETTE.tileLip;
    ctx.fill();

    drawRoundedRect(ctx, cx, cy, cellW, cellH, 15);
    ctx.fillStyle = ANIME_PALETTE.creamLight;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();

    drawItemSpriteFromAtlas(ctx, art, itemId, cx + cellW / 2, cy + 52, 60);
    drawSoftText(ctx, meta?.name ?? "", cx + cellW / 2, cy + 112, {
      size: 13,
      weight: "800",
      color: ANIME_PALETTE.inkDark,
    });
    ctx.restore();

    hitRegions.push({ id: `CLAIM_TRINKET_${itemId}`, x: cx, y: cy, w: cellW, h: cellH });
  });
}
