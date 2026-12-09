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
  drawPaperButton,
  drawRoundedRect,
  drawSoftText,
} from "./typography";

export interface CatPawActorState {
  readonly visible: boolean;
  readonly targetX: number;
  readonly targetY: number;
  readonly pressProgress: number;
}

export interface ToolbarRenderState {
  readonly copy: CopyCatalog;
  readonly freeUndos: number;
  readonly freeShuffles: number;
  readonly adProtected: boolean;
  readonly canUndo: boolean;
  readonly canShuffle: boolean;
  readonly undoFlutterOffset: number;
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
    const catSize = 62;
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
  drawRoundedRect(ctx, bx, by + 5, bw, bh, 18);
  ctx.fillStyle = ANIME_PALETTE.shadowWarm;
  ctx.fill();

  drawRoundedRect(ctx, bx, by, bw, bh, 18);
  ctx.fillStyle = ANIME_PALETTE.kraftOuter;
  ctx.fill();
  ctx.lineWidth = 2.2;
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
  ctx.strokeStyle = "rgba(92, 64, 51, 0.4)";
  ctx.lineWidth = 1;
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
  drawRoundedRect(ctx, cx - size / 2 + 2, cy - size / 2 + 2, size - 4, size - 4, 10);
  ctx.fillStyle = isPairReady ? "#FFF6D6" : ANIME_PALETTE.creamLight;
  ctx.fill();
  ctx.lineWidth = isPairReady ? 2.1 : 1.6;
  ctx.strokeStyle = isPairReady ? ANIME_PALETTE.hintGold : ANIME_PALETTE.lineBrown;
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
      i >= DANGER_SLOT_THRESHOLD ? "rgba(229, 122, 100, 0.12)" : "rgba(184, 142, 96, 0.16)";
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = "rgba(150, 115, 82, 0.38)";
    ctx.stroke();

    const entry = slots[i];
    if (entry && !inFlightItemIds.has(entry.itemId)) {
      drawFilledSlotTile(
        ctx,
        art,
        center.x,
        cy,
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
  drawUndoArrowIcon(ctx, startX + 20, uy + h / 2, 18);
  drawSoftText(ctx, undoText, startX + w / 2 + 10, uy + h / 2 + 0.5, {
    size: FONT_SIZES.caption + 1,
    weight: "700",
  });
  ctx.restore();
  hitRegions.push({ id: "ACTION_UNDO", x: startX - 3, y: y - 3, w: w + 6, h: h + 8 });

  const shuffleX = startX + w + layout.toolGap;
  ctx.save();
  ctx.globalAlpha = toolbar.canShuffle ? 1 : 0.62;
  drawPaperButton(ctx, shuffleX, y, w, h, "", "cream");
  drawShuffleArrowsIcon(ctx, shuffleX + 20, y + h / 2, 18);
  drawSoftText(ctx, shuffleText, shuffleX + w / 2 + 10, y + h / 2 + 0.5, {
    size: FONT_SIZES.caption + 1,
    weight: "700",
  });
  ctx.restore();
  hitRegions.push({ id: "ACTION_SHUFFLE", x: shuffleX - 3, y: y - 3, w: w + 6, h: h + 8 });

  const hintX = shuffleX + w + layout.toolGap;
  drawPaperButton(ctx, hintX, y, w, h, "", "green");
  drawSparkleHintIcon(ctx, hintX + 22, y + h / 2, 17);
  drawSoftText(ctx, toolbar.copy.hintLabel, hintX + w / 2 + 9, y + h / 2 + 0.5, {
    size: FONT_SIZES.caption + 2,
    weight: "700",
    color: ANIME_PALETTE.creamLight,
    haloColor: "rgba(62, 40, 28, 0.45)",
    haloWidth: 2.5,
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
  const floatY = burst.y - 26 - p * 34;

  ctx.save();
  ctx.globalAlpha = p < 0.75 ? 1 : 1 - (p - 0.75) / 0.25;
  drawSoftText(ctx, label, burst.x, floatY, {
    size: isCombo ? FONT_SIZES.cta : FONT_SIZES.button,
    weight: "700",
    color: isCombo ? ANIME_PALETTE.ctaCoralDark : ANIME_PALETTE.ctaGreenDark,
    haloWidth: 4,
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
    const radius = 10 + p * 48 * (i % 2 === 0 ? 1 : 0.72);
    const px = burst.x + Math.cos(angle) * radius;
    const py = burst.y + Math.sin(angle) * radius - p * 12;
    const r = (1 - p * 0.6) * (i % 2 === 0 ? 5.2 : 3.6);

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

    drawRoundedRect(ctx, -s / 2 + 3, -s / 2 + 6, s, s, 12);
    ctx.fillStyle = ANIME_PALETTE.shadowWarm;
    ctx.fill();

    drawRoundedRect(ctx, -s / 2, -s / 2, s, s, 12);
    ctx.fillStyle = ANIME_PALETTE.creamLight;
    ctx.fill();
    ctx.lineWidth = 1.8;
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

export function drawCatPawOverlay(
  ctx: CanvasRenderingContext2D,
  art: ArtRegistry,
  paw: CatPawActorState,
): void {
  if (!paw.visible) return;
  const pawSize = 132;
  const pressShift = Math.sin(paw.pressProgress * Math.PI) * 14;
  const drawX = paw.targetX - pawSize * 0.22 - pressShift * 0.4;
  const drawY = paw.targetY - pawSize * 0.78 + pressShift;

  ctx.save();
  if (art.isCatReady() && art.catAtlas) {
    const rect = getCatSpriteRect("paw", art.catAtlas.width, art.catAtlas.height);
    ctx.drawImage(
      art.catAtlas as unknown as CanvasImageSource,
      rect.sx,
      rect.sy,
      rect.sw,
      rect.sh,
      drawX,
      drawY,
      pawSize,
      pawSize,
    );
  } else {
    ctx.beginPath();
    ctx.arc(paw.targetX, paw.targetY, 18, 0, Math.PI * 2);
    ctx.fillStyle = "#F5B971";
    ctx.fill();
  }
  ctx.restore();
}
