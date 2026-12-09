import type { CopyCatalog, ItemId } from "../configs/types";
import { DANGER_SLOT_THRESHOLD, TRAY_CAPACITY, type TraySlot } from "../core/tray/tray-machine";
import { type ArtRegistry, getCatSpriteRect } from "./assets";
import { drawItemSpriteFromAtlas } from "./desk-painter";
import { drawShuffleArrowsIcon, drawSparkleHintIcon, drawUndoArrowIcon } from "./icons";
import { type HitRegion, type StageLayout, getTraySlotCenter } from "./layout";
import {
  type FlyingItemTween,
  type MatchBurstTween,
  type StickyPeelTween,
  sampleFlyingItem,
} from "./tween";
import {
  ANIME_PALETTE,
  FONT_SIZES,
  drawGameTitleText,
  drawPaperButton,
  drawRoundedRect,
  drawSoftText,
} from "./typography";

export interface ToolbarRenderState {
  readonly copy: CopyCatalog;
  readonly freeUndos: number;
  readonly freeShuffles: number;
  readonly adProtected: boolean;
  readonly canUndo: boolean;
  readonly canShuffle: boolean;
  readonly undoFlutterOffset: number;
}

export function drawLiveComboBanner(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  comboStreak: number,
  comboRemainRatio: number,
): void {
  if (comboStreak < 1 || comboRemainRatio <= 0) return;

  const pillW = 148;
  const pillH = 20;
  const px = layout.trayX + 12;
  const py = layout.trayY - pillH - 4;

  ctx.save();
  drawRoundedRect(ctx, px, py, pillW, pillH, 10);
  ctx.fillStyle = "rgba(62, 38, 24, 0.84)";
  ctx.fill();

  const barX = px + 66;
  const barW = pillW - 74;
  const barH = 8;
  const barY = py + (pillH - barH) / 2;
  drawRoundedRect(ctx, barX, barY, barW, barH, 4);
  ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
  ctx.fill();

  const fillW = Math.max(6, barW * Math.min(1, comboRemainRatio));
  drawRoundedRect(ctx, barX, barY, fillW, barH, 4);
  ctx.fillStyle = comboStreak >= 3 ? ANIME_PALETTE.ctaCoralTop : ANIME_PALETTE.goldBright;
  ctx.fill();

  drawSoftText(ctx, `连击 ×${comboStreak}`, px + 34, py + pillH / 2 + 0.5, {
    size: 12,
    weight: "900",
    displayFont: true,
    color: "#FFE999",
  });
  ctx.restore();
}

export function drawCardboardOrganizerBox(
  ctx: CanvasRenderingContext2D,
  art: ArtRegistry,
  layout: StageLayout,
  slots: readonly TraySlot[],
  inFlightItemIds: ReadonlySet<string>,
  boxJumpOffset: number,
  nowMs: number,
  reducedMotion: boolean,
): void {
  const dangerLevel = slots.length >= 6 ? 2 : slots.length >= DANGER_SLOT_THRESHOLD ? 1 : 0;
  const pulse = dangerLevel === 2 && !reducedMotion ? Math.sin(nowMs * 0.014) * 1.8 : 0;

  const bx = layout.trayX + pulse * 0.5;
  const by = layout.trayY - boxJumpOffset;
  const bw = layout.trayW;
  const bh = layout.trayH;

  if (dangerLevel >= 1 && art.isCatReady() && art.catAtlas) {
    const catRect = getCatSpriteRect("curious", art.catAtlas.width, art.catAtlas.height);
    const catSize = 60;
    ctx.drawImage(
      art.catAtlas as unknown as CanvasImageSource,
      catRect.sx,
      catRect.sy,
      catRect.sw,
      catRect.sh,
      bx + bw - catSize - 8,
      by - catSize * 0.68,
      catSize,
      catSize,
    );
  }

  ctx.save();
  drawRoundedRect(ctx, bx, by + 5.5, bw, bh, 18);
  ctx.fillStyle = ANIME_PALETTE.shadowWarm;
  ctx.fill();

  drawRoundedRect(ctx, bx, by + 3, bw, bh, 18);
  ctx.fillStyle = "#AD8252";
  ctx.fill();

  drawRoundedRect(ctx, bx, by, bw, bh, 18);
  const outerGrad = ctx.createLinearGradient(0, by, 0, by + bh);
  outerGrad.addColorStop(0, "#E2BC8E");
  outerGrad.addColorStop(1, ANIME_PALETTE.kraftOuter);
  ctx.fillStyle = outerGrad;
  ctx.fill();
  ctx.lineWidth = 2.3;
  ctx.strokeStyle = dangerLevel === 2 ? ANIME_PALETTE.tapeDanger : ANIME_PALETTE.lineBrown;
  ctx.stroke();

  drawRoundedRect(ctx, bx + 6, by + 6, bw - 12, bh - 12, 13);
  ctx.fillStyle = ANIME_PALETTE.kraftInner;
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = ANIME_PALETTE.kraftDivider;
  ctx.stroke();

  drawMaskingTapeCorner(ctx, bx - 3, by + 6, -0.25, dangerLevel);
  drawMaskingTapeCorner(ctx, bx + bw - 21, by + 6, 0.25, dangerLevel);

  drawTrayCompartments(ctx, art, layout, slots, inFlightItemIds, boxJumpOffset);
  ctx.restore();
}

function drawMaskingTapeCorner(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  dangerLevel: number,
): void {
  ctx.save();
  ctx.translate(x + 12, y + 5);
  ctx.rotate(angle);
  drawRoundedRect(ctx, -12, -5, 24, 10, 3);
  ctx.fillStyle =
    dangerLevel === 2
      ? ANIME_PALETTE.tapeDanger
      : dangerLevel === 1
        ? ANIME_PALETTE.tapeAmber
        : ANIME_PALETTE.tapeCream;
  ctx.fill();
  ctx.strokeStyle = "rgba(92, 64, 51, 0.45)";
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.restore();
}

function collectPairedTypes(slots: readonly TraySlot[]): Set<ItemId> {
  const counts = new Map<ItemId, number>();
  for (const s of slots) {
    counts.set(s.itemType, (counts.get(s.itemType) ?? 0) + 1);
  }
  const paired = new Set<ItemId>();
  for (const [k, c] of counts.entries()) {
    if (c >= 2) paired.add(k);
  }
  return paired;
}

function drawFilledSlotTile(
  ctx: CanvasRenderingContext2D,
  art: ArtRegistry,
  cx: number,
  cy: number,
  size: number,
  itemType: ItemId,
  isPairReady: boolean,
): void {
  const boxS = size - 3;
  drawRoundedRect(ctx, cx - boxS / 2, cy - boxS / 2 + 2.5, boxS, boxS, 10);
  ctx.fillStyle = isPairReady ? "#E3A734" : ANIME_PALETTE.tileLip;
  ctx.fill();

  drawRoundedRect(ctx, cx - boxS / 2, cy - boxS / 2, boxS, boxS, 10);
  ctx.fillStyle = isPairReady ? "#FFF6D1" : ANIME_PALETTE.creamLight;
  ctx.fill();
  ctx.lineWidth = isPairReady ? 2.2 : 1.7;
  ctx.strokeStyle = isPairReady ? ANIME_PALETTE.goldDeep : ANIME_PALETTE.lineBrown;
  ctx.stroke();

  drawItemSpriteFromAtlas(ctx, art, itemType, cx, cy, size * 0.8);
}

function drawTrayCompartments(
  ctx: CanvasRenderingContext2D,
  art: ArtRegistry,
  layout: StageLayout,
  slots: readonly TraySlot[],
  inFlightItemIds: ReadonlySet<string>,
  boxJumpOffset: number,
): void {
  const s = layout.slotSize;
  const pairedTypes = collectPairedTypes(slots);

  for (let i = 0; i < TRAY_CAPACITY; i += 1) {
    const center = getTraySlotCenter(layout, i);
    const cy = center.y - boxJumpOffset;

    drawRoundedRect(ctx, center.x - s / 2, cy - s / 2, s, s, 11);
    ctx.fillStyle =
      i >= DANGER_SLOT_THRESHOLD ? "rgba(229, 101, 82, 0.14)" : "rgba(184, 142, 96, 0.18)";
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = "rgba(150, 115, 82, 0.42)";
    ctx.stroke();

    const entry = slots[i];
    if (entry && !inFlightItemIds.has(entry.itemId)) {
      drawFilledSlotTile(
        ctx,
        art,
        center.x,
        cy - 1,
        s,
        entry.itemType,
        pairedTypes.has(entry.itemType),
      );
    }
  }
}

function formatQuotaLabel(base: string, freeCount: number, adProtected: boolean): string {
  if (adProtected) return base;
  return freeCount > 0 ? `${base}×${freeCount}` : `${base}+`;
}

export function drawMatchActionToolbar(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  toolbar: ToolbarRenderState,
  hitRegions: HitRegion[],
): void {
  const totalW = layout.toolBtnW * 3 + layout.toolGap * 2;
  const startX = layout.stageLeft + Math.round((layout.stageW - totalW) / 2);
  const y = layout.toolBarY;
  const w = layout.toolBtnW;
  const h = layout.toolBtnH;

  const undoText = formatQuotaLabel(toolbar.copy.undoLabel, toolbar.freeUndos, toolbar.adProtected);
  const shuffleText = formatQuotaLabel(
    toolbar.copy.shuffleLabel,
    toolbar.freeShuffles,
    toolbar.adProtected,
  );

  ctx.save();
  ctx.globalAlpha = toolbar.canUndo ? 1 : 0.62;
  const uy = y - toolbar.undoFlutterOffset;
  drawPaperButton(ctx, startX, uy, w, h, "", "sticky");
  drawUndoArrowIcon(ctx, startX + 21, uy + h / 2, 18);
  drawSoftText(ctx, undoText, startX + w / 2 + 10, uy + h / 2 + 0.5, {
    size: 15.5,
    weight: "800",
    color: ANIME_PALETTE.inkDark,
  });
  ctx.restore();
  hitRegions.push({ id: "ACTION_UNDO", x: startX - 3, y: y - 3, w: w + 6, h: h + 8 });

  const shuffleX = startX + w + layout.toolGap;
  ctx.save();
  ctx.globalAlpha = toolbar.canShuffle ? 1 : 0.62;
  drawPaperButton(ctx, shuffleX, y, w, h, "", "cream");
  drawShuffleArrowsIcon(ctx, shuffleX + 21, y + h / 2, 18);
  drawSoftText(ctx, shuffleText, shuffleX + w / 2 + 10, y + h / 2 + 0.5, {
    size: 15.5,
    weight: "800",
    color: ANIME_PALETTE.inkDark,
  });
  ctx.restore();
  hitRegions.push({ id: "ACTION_SHUFFLE", x: shuffleX - 3, y: y - 3, w: w + 6, h: h + 8 });

  const hintX = shuffleX + w + layout.toolGap;
  drawPaperButton(ctx, hintX, y, w, h, "", "green");
  drawSparkleHintIcon(ctx, hintX + 23, y + h / 2, 17);
  drawGameTitleText(ctx, toolbar.copy.hintLabel, hintX + w / 2 + 10, y + h / 2 + 0.5, {
    size: 17,
    topColor: "#FFFFFF",
    bottomColor: "#FFF6DC",
    strokeColor: ANIME_PALETTE.ctaGreenStroke,
    strokeWidth: 3.4,
    extrudeColor: ANIME_PALETTE.ctaGreenStroke,
    extrudeY: 1.6,
  });
  hitRegions.push({ id: "ACTION_HINT", x: hintX - 3, y: y - 3, w: w + 6, h: h + 8 });
}

function drawSingleMatchBurst(
  ctx: CanvasRenderingContext2D,
  burst: MatchBurstTween,
  p: number,
  reducedMotion: boolean,
): void {
  if (!reducedMotion) {
    drawBurstParticles(ctx, burst, p);
  }
  const isCombo = burst.comboStreak >= 2;
  const label = isCombo ? `连击 ×${burst.comboStreak}` : "三消!";
  const floatY = burst.y - 28 - p * 36;

  ctx.save();
  ctx.globalAlpha = p < 0.76 ? 1 : 1 - (p - 0.76) / 0.24;
  drawGameTitleText(ctx, label, burst.x, floatY, {
    size: isCombo ? FONT_SIZES.cta + 2 : FONT_SIZES.button + 1,
    topColor: "#FFFDF7",
    bottomColor: isCombo ? "#FFD166" : "#D4FC79",
    strokeColor: isCombo ? ANIME_PALETTE.ctaCoralStroke : ANIME_PALETTE.ctaGreenStroke,
    strokeWidth: 4.2,
    extrudeY: 2,
  });
  ctx.restore();
}

export function drawMatchBurstsLayer(
  ctx: CanvasRenderingContext2D,
  bursts: readonly MatchBurstTween[],
  nowMs: number,
  reducedMotion: boolean,
): void {
  for (const burst of bursts) {
    const p = (nowMs - burst.startMs) / Math.max(1, burst.durationMs);
    if (p >= 0 && p < 1) {
      drawSingleMatchBurst(ctx, burst, p, reducedMotion);
    }
  }
}

function drawBurstParticles(
  ctx: CanvasRenderingContext2D,
  burst: MatchBurstTween,
  p: number,
): void {
  ctx.save();
  ctx.globalAlpha = 1 - p;
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * Math.PI * 2 + p * 0.8;
    const radius = 10 + p * 52 * (i % 2 === 0 ? 1 : 0.72);
    const px = burst.x + Math.cos(angle) * radius;
    const py = burst.y + Math.sin(angle) * radius - p * 12;
    const r = (1 - p * 0.6) * (i % 2 === 0 ? 5.5 : 3.8);

    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fillStyle = i % 3 === 0 ? ANIME_PALETTE.stickyYellow : burst.accentHex;
    ctx.fill();
  }
  ctx.restore();
}

export function drawFlyingItemsLayer(
  ctx: CanvasRenderingContext2D,
  art: ArtRegistry,
  layout: StageLayout,
  flights: readonly FlyingItemTween[],
  nowMs: number,
  reducedMotion: boolean,
): void {
  const s = layout.slotSize;
  for (const flight of flights) {
    const pos = sampleFlyingItem(flight, nowMs, reducedMotion);
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.scale(pos.scaleX, pos.scaleY);

    drawRoundedRect(ctx, -s / 2 + 2, -s / 2 + 6, s, s, 12);
    ctx.fillStyle = ANIME_PALETTE.shadowWarm;
    ctx.fill();

    drawRoundedRect(ctx, -s / 2, -s / 2 + 3, s, s, 12);
    ctx.fillStyle = ANIME_PALETTE.tileLip;
    ctx.fill();

    drawRoundedRect(ctx, -s / 2, -s / 2, s, s, 12);
    ctx.fillStyle = ANIME_PALETTE.creamLight;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();

    drawItemSpriteFromAtlas(ctx, art, flight.itemType, 0, 0, s * 0.82);
    ctx.restore();
  }
}

export function drawPeelingStickiesLayer(
  ctx: CanvasRenderingContext2D,
  peels: readonly StickyPeelTween[],
  nowMs: number,
  reducedMotion: boolean,
): void {
  if (reducedMotion) return;
  for (const peel of peels) {
    const p = (nowMs - peel.startMs) / Math.max(1, peel.durationMs);
    if (p < 0 || p >= 1) continue;
    ctx.save();
    ctx.globalAlpha = 1 - p;
    ctx.translate(peel.x + p * 26, peel.y - p * 34);
    ctx.rotate(p * 0.55);
    drawRoundedRect(ctx, -20, -20, 40 * (1 - p * 0.3), 40, 6);
    ctx.fillStyle = ANIME_PALETTE.stickyYellow;
    ctx.fill();
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }
}
