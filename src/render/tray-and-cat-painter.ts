import {
  type CopyCatalog,
  type ItemId,
  PROP_PRICES,
  type PropInventory,
  type PropKind,
} from "../configs/types";
import {
  DANGER_SLOT_THRESHOLD,
  EXPANDED_TRAY_CAPACITY,
  type TraySlot,
} from "../core/tray/tray-machine";
import { type ArtRegistry, getCatSpriteRect } from "./assets";
import { drawItemSpriteFromAtlas } from "./desk-painter";
import {
  drawExpandBoxIcon,
  drawLockIcon,
  drawMagnetIcon,
  drawShuffleArrowsIcon,
  drawSparkleHintIcon,
  drawUndoArrowIcon,
} from "./icons";
import { type HitRegion, type StageLayout, getTraySlotCenter } from "./layout";
import {
  type FlyingItemTween,
  type MatchBurstTween,
  type StickyPeelTween,
  sampleFlyingItem,
} from "./tween";
import {
  ANIME_PALETTE,
  type ButtonVariant,
  FONT_SIZES,
  drawGameTitleText,
  drawPaperButton,
  drawRoundedRect,
  drawSoftText,
} from "./typography";

export interface ToolbarRenderState {
  readonly copy: CopyCatalog;
  readonly inventory: PropInventory;
  readonly coins: number;
  readonly adProtected: boolean;
  readonly canUndo: boolean;
  readonly canShuffle: boolean;
  readonly canMagnet: boolean;
  readonly canExpand: boolean;
  readonly crisisActive: boolean;
  readonly crisisReason: string;
  readonly pendingPurchaseProp: PropKind | null;
  readonly controlsLocked: boolean;
  readonly undoFlutterOffset: number;
  readonly nowMs: number;
  readonly reducedMotion: boolean;
}

export interface TrayBoxRenderState {
  readonly slots: readonly TraySlot[];
  readonly trayCapacity: number;
  readonly sealedSlots: number;
  readonly sealStepsRemaining: number;
  readonly hasBoardCat: boolean;
  readonly inFlightItemIds: ReadonlySet<string>;
  readonly boxJumpOffset: number;
  readonly cheerBannerText: string;
  readonly cheerRemainRatio: number;
  readonly nowMs: number;
  readonly reducedMotion: boolean;
}

export function drawLiveComboBanner(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  comboStreak: number,
  comboRemainRatio: number,
  cheerBannerText = "",
  cheerRemainRatio = 0,
): void {
  if (comboStreak >= 1 && comboRemainRatio > 0) {
    const pillW = 132;
    const pillH = 20;
    const px = layout.trayX + 8;
    const py = layout.trayY - pillH - 4;

    ctx.save();
    drawRoundedRect(ctx, px, py, pillW, pillH, 10);
    ctx.fillStyle = "rgba(59, 36, 23, 0.88)";
    ctx.fill();

    const barX = px + 62;
    const barW = pillW - 70;
    drawRoundedRect(ctx, barX, py + 6, barW, 8, 4);
    ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
    ctx.fill();

    const fillW = Math.max(6, barW * Math.min(1, comboRemainRatio));
    drawRoundedRect(ctx, barX, py + 6, fillW, 8, 4);
    ctx.fillStyle = comboStreak >= 3 ? ANIME_PALETTE.ctaCoralTop : ANIME_PALETTE.goldBright;
    ctx.fill();

    drawSoftText(ctx, `连击×${comboStreak}`, px + 32, py + pillH / 2 + 0.5, {
      size: 11.5,
      weight: "900",
      color: "#FFE999",
    });
    ctx.restore();
  }

  if (cheerBannerText && cheerRemainRatio > 0) {
    const cw = Math.min(224, layout.trayW - 16);
    const ch = 22;
    const cx = layout.trayX + layout.trayW - cw - 8;
    const cy = layout.trayY - ch - 4;
    ctx.save();
    ctx.globalAlpha = Math.min(1, cheerRemainRatio * 2.5);
    drawRoundedRect(ctx, cx, cy, cw, ch, 11);
    ctx.fillStyle = "#FFF4C7";
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();
    drawSoftText(ctx, cheerBannerText, cx + cw / 2, cy + ch / 2 + 0.5, {
      size: 11.5,
      weight: "900",
      color: ANIME_PALETTE.inkDark,
    });
    ctx.restore();
  }
}

function shouldPeekCuriousTrayCat(
  art: ArtRegistry,
  state: TrayBoxRenderState,
  danger: number,
): boolean {
  return Boolean(
    danger >= 1 && !state.hasBoardCat && !state.cheerBannerText && art.isCatReady() && art.catAtlas,
  );
}

export function drawCardboardOrganizerBox(
  ctx: CanvasRenderingContext2D,
  art: ArtRegistry,
  layout: StageLayout,
  state: TrayBoxRenderState,
): void {
  const effCap = Math.max(5, state.trayCapacity - state.sealedSlots);
  const dangerLevel =
    state.slots.length >= effCap - 1 ? 2 : state.slots.length >= DANGER_SLOT_THRESHOLD ? 1 : 0;
  const pulse = dangerLevel === 2 && !state.reducedMotion ? Math.sin(state.nowMs * 0.014) * 1.6 : 0;

  const bx = layout.trayX + pulse * 0.5;
  const by = layout.trayY - state.boxJumpOffset;
  const bw = layout.trayW;
  const bh = layout.trayH;

  if (shouldPeekCuriousTrayCat(art, state, dangerLevel) && art.catAtlas) {
    const catRect = getCatSpriteRect("curious", art.catAtlas.width, art.catAtlas.height);
    const catSize = 54;
    ctx.drawImage(
      art.catAtlas as unknown as CanvasImageSource,
      catRect.sx,
      catRect.sy,
      catRect.sw,
      catRect.sh,
      bx + bw - catSize - 6,
      by - catSize * 0.66,
      catSize,
      catSize,
    );
  }

  ctx.save();
  drawRoundedRect(ctx, bx, by + 4.5, bw, bh, 16);
  ctx.fillStyle = ANIME_PALETTE.shadowWarm;
  ctx.fill();

  drawRoundedRect(ctx, bx, by + 2.5, bw, bh, 16);
  ctx.fillStyle = "#AD8252";
  ctx.fill();

  drawRoundedRect(ctx, bx, by, bw, bh, 16);
  const outerGrad = ctx.createLinearGradient(0, by, 0, by + bh);
  outerGrad.addColorStop(0, "#E2BC8E");
  outerGrad.addColorStop(1, ANIME_PALETTE.kraftOuter);
  ctx.fillStyle = outerGrad;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = dangerLevel === 2 ? ANIME_PALETTE.tapeDanger : ANIME_PALETTE.lineBrown;
  ctx.stroke();

  drawRoundedRect(ctx, bx + 5, by + 5, bw - 10, bh - 10, 12);
  ctx.fillStyle = ANIME_PALETTE.kraftInner;
  ctx.fill();
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = ANIME_PALETTE.kraftDivider;
  ctx.stroke();

  drawMaskingTapeCorner(ctx, bx - 2, by + 5, -0.24, dangerLevel);
  drawMaskingTapeCorner(ctx, bx + bw - 20, by + 5, 0.24, dangerLevel);

  drawTrayCompartments(ctx, art, layout, state);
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
  ctx.translate(x + 11, y + 4.5);
  ctx.rotate(angle);
  drawRoundedRect(ctx, -11, -4.5, 22, 9, 2.5);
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

function drawSealedSlotOverlay(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  remainSteps: number,
): void {
  ctx.save();
  drawRoundedRect(ctx, cx - size / 2, cy - size / 2, size, size, 10);
  ctx.fillStyle = "rgba(217, 67, 54, 0.22)";
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = ANIME_PALETTE.urgentRed;
  ctx.stroke();

  drawSoftText(ctx, "封条", cx, cy - 6, {
    size: 10.5,
    weight: "900",
    color: ANIME_PALETTE.urgentRed,
  });
  drawSoftText(ctx, `${remainSteps}步`, cx, cy + 8, {
    size: 10,
    weight: "800",
    color: ANIME_PALETTE.inkDark,
  });
  ctx.restore();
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
  const boxS = size - 2.5;
  drawRoundedRect(ctx, cx - boxS / 2, cy - boxS / 2 + 2, boxS, boxS, 9);
  ctx.fillStyle = isPairReady ? "#DF9E2C" : ANIME_PALETTE.tileLip;
  ctx.fill();

  drawRoundedRect(ctx, cx - boxS / 2, cy - boxS / 2, boxS, boxS, 9);
  ctx.fillStyle = isPairReady ? "#FFF6D1" : ANIME_PALETTE.creamLight;
  ctx.fill();
  ctx.lineWidth = isPairReady ? 2 : 1.6;
  ctx.strokeStyle = isPairReady ? ANIME_PALETTE.goldDeep : ANIME_PALETTE.lineBrown;
  ctx.stroke();

  drawItemSpriteFromAtlas(ctx, art, itemType, cx, cy, size * 0.8);
}

function drawTrayCompartments(
  ctx: CanvasRenderingContext2D,
  art: ArtRegistry,
  layout: StageLayout,
  state: TrayBoxRenderState,
): void {
  const cap = state.trayCapacity;
  const effCap = Math.max(5, cap - state.sealedSlots);
  const s = layout.slotSize;
  const pairedTypes = collectPairedTypes(state.slots);

  for (let i = 0; i < cap; i += 1) {
    const center = getTraySlotCenter(layout, i, cap);
    const cy = center.y - state.boxJumpOffset;
    if (i >= effCap) {
      drawSealedSlotOverlay(ctx, center.x, cy, s, state.sealStepsRemaining);
      continue;
    }

    drawRoundedRect(ctx, center.x - s / 2, cy - s / 2, s, s, 10);
    ctx.fillStyle = i >= effCap - 2 ? "rgba(223, 94, 75, 0.14)" : "rgba(184, 142, 96, 0.18)";
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = "rgba(150, 115, 82, 0.44)";
    ctx.stroke();

    const entry = state.slots[i];
    if (entry && !state.inFlightItemIds.has(entry.itemId)) {
      drawFilledSlotTile(
        ctx,
        art,
        center.x,
        cy - 0.5,
        s,
        entry.itemType,
        pairedTypes.has(entry.itemType),
      );
    }
  }
}

interface PropSlotSpec {
  readonly prop: PropKind;
  readonly actionId: string;
  readonly label: string;
  readonly stock: number;
  readonly usableNow: boolean;
  readonly alreadyMaxed?: boolean;
  readonly baseVariant: ButtonVariant;
  readonly extraBounce: number;
}

function drawPropButtonIcon(
  ctx: CanvasRenderingContext2D,
  prop: PropKind,
  cx: number,
  cy: number,
  color: string,
): void {
  switch (prop) {
    case "undo":
      drawUndoArrowIcon(ctx, cx, cy, 15, color);
      return;
    case "shuffle":
      drawShuffleArrowsIcon(ctx, cx, cy, 15, color);
      return;
    case "magnet":
      drawMagnetIcon(ctx, cx, cy, 15, color);
      return;
    case "expand":
      drawExpandBoxIcon(ctx, cx, cy, 15, color);
      return;
  }
}

function formatPropStockSubtext(
  spec: PropSlotSpec,
  adProtected: boolean,
  hasStock: boolean,
): string {
  if (spec.alreadyMaxed) return "已8格";
  if (adProtected) return "免";
  return hasStock ? `库存×${spec.stock}` : `0 · ¥${PROP_PRICES[spec.prop]}`;
}

function computePropVisualMode(
  spec: PropSlotSpec,
  toolbar: ToolbarRenderState,
  x: number,
): {
  readonly hasStock: boolean;
  readonly shouldGlow: boolean;
  readonly dy: number;
  readonly variant: ButtonVariant;
  readonly alpha: number;
} {
  const hasStock = toolbar.adProtected || spec.stock > 0;
  const shouldGlow = Boolean(
    !toolbar.controlsLocked && toolbar.crisisActive && hasStock && spec.usableNow,
  );
  const wave =
    shouldGlow && !toolbar.reducedMotion
      ? Math.abs(Math.sin(toolbar.nowMs * 0.008 + x * 0.02)) * 4
      : 0;
  const variant: ButtonVariant =
    toolbar.controlsLocked || !hasStock || spec.alreadyMaxed ? "disabled" : spec.baseVariant;
  const alpha = toolbar.controlsLocked ? 0.46 : !spec.usableNow && hasStock ? 0.65 : 1;
  return { hasStock, shouldGlow, dy: wave + spec.extraBounce, variant, alpha };
}

function drawSinglePropButton(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: PropSlotSpec,
  toolbar: ToolbarRenderState,
  hitRegions: HitRegion[],
): void {
  const mode = computePropVisualMode(spec, toolbar, x);
  const by = y - mode.dy;
  const textColor =
    mode.variant === "disabled" ? ANIME_PALETTE.disabledText : ANIME_PALETTE.inkDark;

  ctx.save();
  ctx.globalAlpha = mode.alpha;
  drawPaperButton(ctx, x, by, w, h, "", mode.variant);

  if (mode.shouldGlow) {
    drawRoundedRect(ctx, x - 2, by - 2, w + 4, h + 4, 15);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = ANIME_PALETTE.hintGold;
    ctx.stroke();
  }

  if (!mode.hasStock && !spec.alreadyMaxed) {
    drawLockIcon(ctx, x + 15, by + 16, 12, ANIME_PALETTE.disabledText);
  } else {
    drawPropButtonIcon(ctx, spec.prop, x + 16, by + 16, textColor);
  }

  drawSoftText(ctx, spec.label, x + w / 2 + 7, by + 16, {
    size: 13,
    weight: "900",
    color: textColor,
  });

  drawSoftText(
    ctx,
    formatPropStockSubtext(spec, toolbar.adProtected, mode.hasStock),
    x + w / 2,
    by + 35,
    {
      size: 10.5,
      weight: "800",
      color: mode.hasStock ? ANIME_PALETTE.inkSoft : ANIME_PALETTE.disabledText,
    },
  );
  ctx.restore();

  if (!toolbar.controlsLocked && !spec.alreadyMaxed) {
    hitRegions.push({ id: spec.actionId, x: x - 2, y: y - 4, w: w + 4, h: h + 8 });
  }
}

function drawPurchaseConfirmStrip(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  prop: PropKind,
  copy: CopyCatalog,
  hitRegions: HitRegion[],
): void {
  const labels: Readonly<Record<PropKind, string>> = {
    undo: copy.undoLabel,
    shuffle: copy.shuffleLabel,
    magnet: copy.magnetLabel,
    expand: copy.expandLabel,
  };
  const price = PROP_PRICES[prop];
  const barW = Math.min(324, layout.stageW - 22);
  const barH = 38;
  const bx = layout.stageLeft + Math.round((layout.stageW - barW) / 2);
  const by = layout.toolBarY - barH - 8;

  ctx.save();
  drawRoundedRect(ctx, bx, by + 3, barW, barH, 14);
  ctx.fillStyle = ANIME_PALETTE.shadowWarm;
  ctx.fill();

  drawRoundedRect(ctx, bx, by, barW, barH, 14);
  ctx.fillStyle = "#FFF9E6";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  drawSoftText(ctx, `花 ¥${price} 补1次${labels[prop]}？`, bx + 12, by + barH / 2 + 0.5, {
    size: 12.5,
    weight: "800",
    align: "left",
    color: ANIME_PALETTE.inkDark,
  });

  const buyX = bx + barW - 116;
  drawPaperButton(ctx, buyX, by + 5, 56, 26, "买1次", "green", false, 12);
  hitRegions.push({ id: `CONFIRM_BUY_PROP_${prop}`, x: buyX - 2, y: by, w: 60, h: barH });

  const cancelX = bx + barW - 54;
  drawPaperButton(ctx, cancelX, by + 5, 46, 26, "取消", "cream", false, 12);
  hitRegions.push({ id: "CANCEL_BUY_PROP", x: cancelX - 2, y: by, w: 50, h: barH });
  ctx.restore();
}

function hasAnyUsableOwnedProp(toolbar: ToolbarRenderState): boolean {
  if (toolbar.adProtected) return true;
  const inv = toolbar.inventory;
  return (
    (inv.undo > 0 && toolbar.canUndo) ||
    (inv.shuffle > 0 && toolbar.canShuffle) ||
    (inv.magnet > 0 && toolbar.canMagnet) ||
    (inv.expand > 0 && toolbar.canExpand)
  );
}

function drawCrisisPropReminderBubble(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  toolbar: ToolbarRenderState,
): void {
  if (toolbar.controlsLocked || toolbar.pendingPurchaseProp || !toolbar.crisisActive) return;
  if (!toolbar.crisisReason || !hasAnyUsableOwnedProp(toolbar)) return;

  const bw = 186;
  const bh = 22;
  const bx = layout.stageLeft + Math.round((layout.stageW - bw) / 2);
  const by = layout.toolBarY - bh - 5;

  ctx.save();
  drawRoundedRect(ctx, bx, by, bw, bh, 11);
  ctx.fillStyle = ANIME_PALETTE.stickyYellow;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();
  drawSoftText(ctx, toolbar.crisisReason, bx + bw / 2, by + bh / 2 + 0.5, {
    size: 11,
    weight: "900",
    color: ANIME_PALETTE.inkDark,
  });
  ctx.restore();
}

export function drawMatchActionToolbar(
  ctx: CanvasRenderingContext2D,
  layout: StageLayout,
  toolbar: ToolbarRenderState,
  trayCapacity: number,
  hitRegions: HitRegion[],
): void {
  const w = layout.toolBtnW;
  const h = layout.toolBtnH;
  const gap = layout.toolGap;
  const totalW = w * 5 + gap * 4;
  const startX = layout.stageLeft + Math.round((layout.stageW - totalW) / 2);
  const y = layout.toolBarY;

  const propSpecs: readonly PropSlotSpec[] = [
    {
      prop: "undo",
      actionId: "ACTION_PROP_undo",
      label: toolbar.copy.undoLabel,
      stock: toolbar.inventory.undo,
      usableNow: toolbar.canUndo,
      baseVariant: "sticky",
      extraBounce: toolbar.undoFlutterOffset,
    },
    {
      prop: "shuffle",
      actionId: "ACTION_PROP_shuffle",
      label: toolbar.copy.shuffleLabel,
      stock: toolbar.inventory.shuffle,
      usableNow: toolbar.canShuffle,
      baseVariant: "cream",
      extraBounce: 0,
    },
    {
      prop: "magnet",
      actionId: "ACTION_PROP_magnet",
      label: toolbar.copy.magnetLabel,
      stock: toolbar.inventory.magnet,
      usableNow: toolbar.canMagnet,
      baseVariant: "sticky",
      extraBounce: 0,
    },
    {
      prop: "expand",
      actionId: "ACTION_PROP_expand",
      label: toolbar.copy.expandLabel,
      stock: toolbar.inventory.expand,
      usableNow: toolbar.canExpand,
      alreadyMaxed: trayCapacity >= EXPANDED_TRAY_CAPACITY,
      baseVariant: "cream",
      extraBounce: 0,
    },
  ];

  propSpecs.forEach((spec, idx) => {
    const bx = startX + idx * (w + gap);
    drawSinglePropButton(ctx, bx, y, w, h, spec, toolbar, hitRegions);
  });

  const hintX = startX + 4 * (w + gap);
  const locked = toolbar.controlsLocked;
  ctx.save();
  if (locked) ctx.globalAlpha = 0.46;
  drawPaperButton(ctx, hintX, y, w, h, "", locked ? "disabled" : "green");
  drawSparkleHintIcon(
    ctx,
    hintX + 15,
    y + 16,
    14,
    locked ? ANIME_PALETTE.disabledText : ANIME_PALETTE.creamLight,
  );
  drawSoftText(ctx, toolbar.copy.hintLabel, hintX + w / 2 + 7, y + 16, {
    size: 13,
    weight: "900",
    color: locked ? ANIME_PALETTE.disabledText : "#FFFDF8",
  });
  drawSoftText(ctx, "免费", hintX + w / 2, y + 35, {
    size: 10.5,
    weight: "800",
    color: locked ? ANIME_PALETTE.disabledText : "rgba(255,253,248,0.9)",
  });
  ctx.restore();

  if (!locked) {
    hitRegions.push({ id: "ACTION_HINT", x: hintX - 2, y: y - 4, w: w + 4, h: h + 8 });
  }

  if (toolbar.pendingPurchaseProp && !locked) {
    drawPurchaseConfirmStrip(ctx, layout, toolbar.pendingPurchaseProp, toolbar.copy, hitRegions);
  } else {
    drawCrisisPropReminderBubble(ctx, layout, toolbar);
  }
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
  ctx.globalAlpha = p < 0.76 ? 1 : 1 - (p - 0.76) / 0.24;
  drawGameTitleText(ctx, label, burst.x, floatY, {
    size: isCombo ? FONT_SIZES.cta + 1 : FONT_SIZES.button + 1,
    topColor: "#FFFDF7",
    strokeColor: isCombo ? ANIME_PALETTE.ctaCoralStroke : ANIME_PALETTE.ctaGreenStroke,
    strokeWidth: 3.8,
    extrudeY: 1.5,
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

    drawRoundedRect(ctx, -s / 2 + 1.5, -s / 2 + 5, s, s, 11);
    ctx.fillStyle = ANIME_PALETTE.shadowWarm;
    ctx.fill();

    drawRoundedRect(ctx, -s / 2, -s / 2 + 2.5, s, s, 11);
    ctx.fillStyle = ANIME_PALETTE.tileLip;
    ctx.fill();

    drawRoundedRect(ctx, -s / 2, -s / 2, s, s, 11);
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
