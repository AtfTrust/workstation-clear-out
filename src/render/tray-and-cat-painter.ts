import { DANGER_SLOT_THRESHOLD, TRAY_CAPACITY, type TraySlot } from "../core/tray/tray-machine";
import { type ArtRegistry, getCatSpriteRect } from "./assets";
import { drawItemSpriteFromAtlas } from "./desk-painter";
import { type HitRegion, type StageLayout, getTraySlotCenter } from "./layout";
import { type FlyingItemTween, type StickyPeelTween, sampleFlyingItem } from "./tween";
import { ANIME_PALETTE, FONT_SIZES, drawRoundedRect, drawSoftText } from "./typography";

export interface CatPawActorState {
  readonly visible: boolean;
  readonly targetX: number;
  readonly targetY: number;
  readonly pressProgress: number;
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

function drawTrayCompartments(
  ctx: CanvasRenderingContext2D,
  art: ArtRegistry,
  layout: StageLayout,
  slots: readonly TraySlot[],
  inFlightItemIds: ReadonlySet<string>,
  boxJumpOffset: number,
): void {
  const s = layout.slotSize;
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
      drawRoundedRect(ctx, center.x - s / 2 + 2, cy - s / 2 + 2, s - 4, s - 4, 10);
      ctx.fillStyle = ANIME_PALETTE.creamLight;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = ANIME_PALETTE.lineBrown;
      ctx.stroke();
      drawItemSpriteFromAtlas(ctx, art, entry.itemType, center.x, cy, s * 0.8);
    }
  }
}

export function drawUndoStickyNote(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  undoLabel: string,
  freeUndos: number,
  adProtected: boolean,
  canUndo: boolean,
  flutterOffset: number,
  hitRegions: HitRegion[],
): void {
  const { undoX, undoY, undoW, undoH } = layout;
  ctx.save();
  ctx.translate(undoX + undoW / 2, undoY + undoH / 2 - flutterOffset);
  ctx.rotate(-0.035);
  ctx.globalAlpha = canUndo ? 1 : 0.62;

  drawRoundedRect(ctx, -undoW / 2 + 2, -undoH / 2 + 4, undoW, undoH, 10);
  ctx.fillStyle = ANIME_PALETTE.shadowContact;
  ctx.fill();

  drawRoundedRect(ctx, -undoW / 2, -undoH / 2, undoW, undoH, 10);
  ctx.fillStyle = ANIME_PALETTE.stickyYellow;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  const text = adProtected
    ? undoLabel
    : freeUndos > 0
      ? `${undoLabel} ×${freeUndos}`
      : `${undoLabel} +`;

  drawSoftText(ctx, text, 0, 1, {
    size: FONT_SIZES.button,
    weight: "700",
    color: ANIME_PALETTE.inkDark,
  });

  ctx.restore();

  hitRegions.push({
    id: "ACTION_UNDO",
    x: undoX - 4,
    y: undoY - 4,
    w: undoW + 8,
    h: undoH + 8,
  });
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
  // In cat_atlas cell (0,0), the paw pad is in the lower-left quadrant of the 220x220 cell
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
