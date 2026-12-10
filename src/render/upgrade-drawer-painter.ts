import { COZY_TOKENS } from "../configs/theme-tokens";
import type {
  CozyAtlasManifest,
  CozySpriteId,
  DecorId,
  FontMetricsTable,
  LayoutRect,
} from "../configs/types";
import type {
  CozyLayoutRects,
  UpgradeCardLayout,
  UpgradeFilterChipLayout,
  UpgradeViewLayout,
} from "../core/cozy-layout";
import { type CozyArtRegistry, drawCozySprite } from "./assets";
import {
  type CozyIconId,
  type HitRegion,
  drawCookieCloseButton,
  drawCozyIcon,
  drawJellyButton,
  drawMockWeChatCapsule,
  drawPolkaDotPanel,
  fillInsetCrescent,
  pushBoxHitRegion,
  pushHitRegion,
} from "./jelly-components";
import { drawShopView } from "./shop-view-painter";
import { drawCozyStrokeText } from "./stroke-text-cache";
import { buildRoundedRectPath, drawPlainCozyText } from "./typography";

export interface UpgradeCardRenderMeta {
  readonly id: string;
  readonly spriteId?: CozySpriteId;
  readonly iconId?: CozyIconId;
  readonly accentHex?: string;
  readonly tagLine?: string;
  readonly currencyKind?: "coin" | "sugar_gem" | "none";
  readonly buttonVariant?: "mint" | "honey" | "peach" | "sky";
  readonly hideSegments?: boolean;
}

export interface UpgradeDrawerRenderOptions {
  readonly activeTab?: "upgrade" | "decor";
  readonly scrollOffsetPx?: number;
  readonly pressedId?: string | null;
  readonly nowMs?: number;
  readonly reducedMotion?: boolean;
  readonly renderShopBackdrop?: boolean;
  readonly renderMockCapsule?: boolean;
  readonly equippedDecorIds?: readonly DecorId[];
  readonly cardMetaById?: Readonly<Record<string, UpgradeCardRenderMeta>>;
  readonly manifest?: CozyAtlasManifest | null;
  readonly fontMetrics?: FontMetricsTable | null;
}

const FACILITY_SPRITE_FALLBACK: Readonly<Record<string, CozySpriteId>> = {
  teabar: "facility_teabar",
  bento: "facility_bento",
  water: "facility_water",
  cooler: "facility_cooler",
  dessert: "facility_dessert",
  snack: "facility_snack",
};

function buildTopRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.max(0, Math.min(r, w / 2, h));
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + rad);
  ctx.arcTo(x, y, x + rad, y, rad);
  ctx.lineTo(x + w - rad, y);
  ctx.arcTo(x + w, y, x + w, y + rad, rad);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
}

function drawIdlePeachTab(
  ctx: CanvasRenderingContext2D,
  upgrade: UpgradeViewLayout,
  pressed: boolean,
  fontMetrics?: FontMetricsTable | null,
): void {
  const r = upgrade.tabIdleRect;
  const bw = COZY_TOKENS.strokes.panel;
  const topR = COZY_TOKENS.radii.tabIdleTop * upgrade.vScale;
  const rotateRad = (COZY_TOKENS.layout390x844.drawer.tabIdle.rotateDeg * Math.PI) / 180;

  ctx.save();
  ctx.translate(r.right, r.bottom);
  ctx.rotate(rotateRad);
  if (pressed) {
    ctx.scale(0.95, 0.95);
  }
  ctx.translate(-r.right, -r.bottom);

  const ix = r.left + bw;
  const iy = r.top + bw;
  const iw = Math.max(0, r.width - bw * 2);
  const ih = Math.max(0, r.height - bw);

  ctx.save();
  buildTopRoundedRectPath(ctx, ix, iy, iw, ih, Math.max(0, topR - bw));
  ctx.clip();
  ctx.fillStyle = COZY_TOKENS.colors.peach;
  ctx.fillRect(ix - 1, iy - 1, iw + 2, ih + 2);
  fillInsetCrescent(
    ctx,
    ix,
    iy,
    iw,
    ih + 12,
    Math.max(0, topR - bw),
    3,
    "rgba(255, 255, 255, 0.4)",
  );
  ctx.fillStyle = "rgba(212, 114, 136, 0.35)";
  ctx.fillRect(ix, r.bottom - 10 * upgrade.vScale, iw, 12 * upgrade.vScale);
  ctx.restore();

  buildTopRoundedRectPath(
    ctx,
    r.left + bw / 2,
    r.top + bw / 2,
    r.width - bw,
    r.height - bw / 2,
    Math.max(0, topR - bw / 2),
  );
  ctx.lineWidth = bw;
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.stroke();

  drawCozyStrokeText(
    ctx,
    upgrade.tabIdleTextRect.left + upgrade.tabIdleTextRect.width / 2,
    upgrade.tabIdleTextRect.top + upgrade.tabIdleTextRect.height / 2,
    {
      text: upgrade.tabIdleLabel,
      fontSize: upgrade.tabIdleTextBox.fontSize,
      strokeWidth: upgrade.tabIdleTextBox.strokeW,
      ...(fontMetrics ? { fontMetrics } : {}),
    },
  );
  ctx.restore();
}

function traceSculptedTabCurve(ctx: CanvasRenderingContext2D): void {
  ctx.moveTo(0, 45.5);
  ctx.arc(0, 33.5, 12, Math.PI / 2, 0, true);
  ctx.lineTo(12, 19.5);
  ctx.arc(30, 19.5, 18, Math.PI, Math.PI * 1.5, false);
  ctx.lineTo(114, 1.5);
  ctx.arc(114, 15.5, 14, -Math.PI / 2, 0, false);
  ctx.lineTo(128, 33.5);
  ctx.arc(140, 33.5, 12, Math.PI, Math.PI / 2, true);
}

function drawActiveHoneyTab(
  ctx: CanvasRenderingContext2D,
  upgrade: UpgradeViewLayout,
  fontMetrics?: FontMetricsTable | null,
): void {
  const r = upgrade.tabActiveRect;
  const sx = r.width / 140;
  const sy = r.height / 52;

  ctx.save();
  ctx.translate(r.left, r.top);
  ctx.scale(sx, sy);

  ctx.beginPath();
  traceSculptedTabCurve(ctx);
  ctx.lineTo(140, 47.5);
  ctx.lineTo(0, 47.5);
  ctx.closePath();
  ctx.fillStyle = COZY_TOKENS.colors.honey;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(30, 6.5);
  ctx.lineTo(112, 6.5);
  ctx.lineCap = "round";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
  ctx.stroke();

  ctx.beginPath();
  traceSculptedTabCurve(ctx);
  ctx.lineJoin = "round";
  ctx.lineWidth = 3;
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.stroke();
  ctx.restore();

  drawCozyStrokeText(
    ctx,
    upgrade.tabActiveTextRect.left + upgrade.tabActiveTextRect.width / 2,
    upgrade.tabActiveTextRect.top + upgrade.tabActiveTextRect.height / 2,
    {
      text: upgrade.tabActiveLabel,
      fontSize: upgrade.tabActiveTextBox.fontSize,
      strokeWidth: upgrade.tabActiveTextBox.strokeW,
      ...(fontMetrics ? { fontMetrics } : {}),
    },
  );
}

function drawFilterChip(
  ctx: CanvasRenderingContext2D,
  chip: UpgradeFilterChipLayout,
  dy = 0,
): void {
  const { left: x, width: w, height: h } = chip.rect;
  const y = chip.rect.top + dy;
  const r = Math.min(COZY_TOKENS.radii.chip, h / 2);
  const bw = COZY_TOKENS.strokes.chip;

  ctx.save();
  if (chip.active) {
    drawJellyButton(ctx, {
      x,
      y,
      w,
      h,
      radius: r,
      variant: "honey",
      borderWidth: bw,
      lipHeight: 3,
      highlightTier: "none",
      dropShadowY: 2,
      dropShadowColor: "rgba(90, 58, 40, 0.25)",
    });
    drawPlainCozyText(ctx, chip.label, x + w / 2, y + h / 2 - 0.5, {
      size: chip.fontSize,
      color: COZY_TOKENS.colors.cocoaStroke,
    });
  } else {
    buildRoundedRectPath(ctx, x, y + 2, w, h, r);
    ctx.fillStyle = COZY_TOKENS.colors.cardLip;
    ctx.fill();

    buildRoundedRectPath(ctx, x, y, w, h, r);
    ctx.fillStyle = COZY_TOKENS.colors.cardBg;
    ctx.fill();
    buildRoundedRectPath(ctx, x + bw / 2, y + bw / 2, w - bw, h - bw, Math.max(0, r - bw / 2));
    ctx.lineWidth = bw;
    ctx.strokeStyle = COZY_TOKENS.colors.cardLine;
    ctx.stroke();

    drawPlainCozyText(ctx, chip.label, x + w / 2, y + h / 2 - 0.5, {
      size: chip.fontSize,
      color: COZY_TOKENS.colors.cinnamon,
    });
  }
  ctx.restore();
}

function drawCardArtAndLvBadge(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  card: UpgradeCardLayout,
  dy: number,
  meta: UpgradeCardRenderMeta | undefined,
  manifest?: CozyAtlasManifest | null,
  fontMetrics?: FontMetricsTable | null,
): void {
  const a = card.artRect;
  const ay = a.top + dy;
  const ar = COZY_TOKENS.radii.facilityArt;

  ctx.save();
  buildRoundedRectPath(ctx, a.left - 1, ay - 1, a.width + 2, a.height + 2, ar + 1);
  ctx.lineWidth = 2;
  ctx.strokeStyle = COZY_TOKENS.colors.facilityArtRing;
  ctx.stroke();

  ctx.save();
  buildRoundedRectPath(ctx, a.left, ay, a.width, a.height, ar);
  ctx.clip();
  const grad = ctx.createRadialGradient(
    a.left + a.width * 0.45,
    ay + a.height * 0.38,
    0,
    a.left + a.width * 0.5,
    ay + a.height * 0.5,
    a.width * 0.75,
  );
  grad.addColorStop(0, COZY_TOKENS.colors.facilityArtCenter);
  grad.addColorStop(1, COZY_TOKENS.colors.facilityArtEdge);
  ctx.fillStyle = grad;
  ctx.fillRect(a.left, ay, a.width, a.height);
  fillInsetCrescent(ctx, a.left, ay, a.width, a.height, ar, -3, COZY_TOKENS.colors.facilityArtLip);
  ctx.restore();

  const spriteId = meta?.spriteId ?? FACILITY_SPRITE_FALLBACK[card.id];
  const img = card.artImgRect;
  if (spriteId) {
    drawCozySprite(ctx, art, manifest, spriteId, img.left, img.top + dy, img.width, img.height, {
      contain: true,
    });
  } else {
    drawCozyIcon(
      ctx,
      meta?.iconId ?? "dock_decor",
      img.left + img.width * 0.14,
      img.top + dy + img.height * 0.14,
      img.width * 0.72,
      { dropShadowY: 2 },
    );
  }

  const lv = card.lvBadgeRect;
  const lvy = lv.top + dy;
  const lvCx = lv.left + lv.width / 2;
  const lvCy = lvy + lv.height / 2;
  const rotRad = (COZY_TOKENS.layout390x844.drawer.card.lvRotateDeg * Math.PI) / 180;

  ctx.save();
  ctx.translate(lvCx, lvCy);
  ctx.rotate(rotRad);
  ctx.translate(-lvCx, -lvCy);
  drawJellyButton(ctx, {
    x: lv.left,
    y: lvy,
    w: lv.width,
    h: lv.height,
    radius: COZY_TOKENS.radii.uLvBadge,
    variant: "sky",
    borderWidth: COZY_TOKENS.strokes.pill,
    lipHeight: 3,
    highlightTier: "none",
    dropShadowY: 2,
    dropShadowColor: COZY_TOKENS.colors.cocoaStroke,
  });
  drawCozyStrokeText(ctx, lvCx, lvCy - 0.5, {
    text: card.levelLabel,
    fontSize: card.lvTextBox.fontSize,
    strokeWidth: card.lvTextBox.strokeW,
    ...(fontMetrics ? { fontMetrics } : {}),
  });
  ctx.restore();
  ctx.restore();
}

function drawCardSegmentBar(
  ctx: CanvasRenderingContext2D,
  card: UpgradeCardLayout,
  dy: number,
  meta: UpgradeCardRenderMeta | undefined,
): void {
  if (meta?.hideSegments && meta.tagLine) {
    drawPlainCozyText(
      ctx,
      meta.tagLine,
      card.segTrackRect.left,
      card.segTrackRect.top + dy + card.segTrackRect.height / 2,
      {
        size: Math.max(12, card.nameFontSize - 3),
        color: COZY_TOKENS.colors.cinnamon,
        align: "left",
      },
    );
    return;
  }

  const tr = card.segTrackRect;
  const ty = tr.top + dy;
  const bw = COZY_TOKENS.strokes.segTrack;
  const r = COZY_TOKENS.radii.segTrack;
  const ix = tr.left + bw;
  const iy = ty + bw;
  const iw = Math.max(0, tr.width - bw * 2);
  const ih = Math.max(0, tr.height - bw * 2);

  ctx.save();
  buildRoundedRectPath(ctx, ix, iy, iw, ih, Math.max(0, r - bw));
  ctx.clip();
  ctx.fillStyle = COZY_TOKENS.colors.segTrackBg;
  ctx.fillRect(ix - 1, iy - 1, iw + 2, ih + 2);
  fillInsetCrescent(ctx, ix, iy, iw, ih, Math.max(0, r - bw), 2, "rgba(184, 137, 88, 0.25)");
  ctx.restore();

  buildRoundedRectPath(
    ctx,
    tr.left + bw / 2,
    ty + bw / 2,
    tr.width - bw,
    tr.height - bw,
    Math.max(0, r - bw / 2),
  );
  ctx.lineWidth = bw;
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.stroke();

  const segR = COZY_TOKENS.radii.segItem;
  for (let i = 0; i < card.segmentRects.length; i++) {
    const seg = card.segmentRects[i];
    if (!seg) continue;
    const sy = seg.top + dy;
    ctx.save();
    buildRoundedRectPath(ctx, seg.left, sy, seg.width, seg.height, segR);
    ctx.clip();
    if (i < card.segmentsLit) {
      ctx.fillStyle = COZY_TOKENS.colors.mint;
      ctx.fillRect(seg.left, sy, seg.width, seg.height);
      fillInsetCrescent(
        ctx,
        seg.left,
        sy,
        seg.width,
        seg.height,
        segR,
        1.5,
        "rgba(255, 255, 255, 0.6)",
      );
      fillInsetCrescent(
        ctx,
        seg.left,
        sy,
        seg.width,
        seg.height,
        segR,
        -2,
        COZY_TOKENS.colors.mintLip,
      );
    } else {
      ctx.fillStyle = COZY_TOKENS.colors.segEmptyBg;
      ctx.fillRect(seg.left, sy, seg.width, seg.height);
    }
    ctx.restore();
  }
}

function drawCardPriceRow(
  ctx: CanvasRenderingContext2D,
  card: UpgradeCardLayout,
  dy: number,
  currency: "coin" | "sugar_gem",
  fontMetrics?: FontMetricsTable | null,
): void {
  const iconId: CozyIconId = currency === "sugar_gem" ? "sugar_gem" : "coin_mini";
  drawCozyIcon(
    ctx,
    iconId,
    card.miniCoinRect.left,
    card.miniCoinRect.top + dy,
    card.miniCoinRect.width,
  );
  drawCozyStrokeText(
    ctx,
    card.btnPriceRect.left + card.btnPriceRect.width / 2,
    card.btnPriceRect.top + dy + card.btnPriceRect.height / 2,
    {
      text: card.priceLabel,
      fontSize: card.btnPriceBox.fontSize,
      strokeWidth: card.btnPriceBox.strokeW,
      ...(fontMetrics ? { fontMetrics } : {}),
    },
  );
}

function drawCardActionBtn(
  ctx: CanvasRenderingContext2D,
  card: UpgradeCardLayout,
  dy: number,
  pressed: boolean,
  meta: UpgradeCardRenderMeta | undefined,
  fontMetrics?: FontMetricsTable | null,
): void {
  const b = card.btnRect;
  const by = b.top + dy;
  const variant = meta?.buttonVariant ?? "mint";
  const currency = meta?.currencyKind ?? "coin";

  drawJellyButton(ctx, {
    x: b.left,
    y: by,
    w: b.width,
    h: b.height,
    radius: COZY_TOKENS.radii.jellyBtn,
    variant,
    lipHeight: 5,
    highlightTier: "jellyStd",
    dropShadowY: 3,
    pressed,
  });

  ctx.save();
  if (pressed) {
    const cx = b.left + b.width / 2;
    const cy = by + b.height / 2;
    ctx.translate(cx, cy);
    ctx.scale(0.93, 0.93);
    ctx.translate(-cx, -cy);
  }

  const hasPrice = currency !== "none" && card.priceLabel.length > 0;
  const titleCy = hasPrice
    ? card.btnTitleRect.top + dy + card.btnTitleRect.height / 2
    : by + b.height / 2 - 2;

  drawCozyStrokeText(ctx, b.left + b.width / 2, titleCy, {
    text: card.actionLabel,
    fontSize: card.btnTitleBox.fontSize,
    strokeWidth: card.btnTitleBox.strokeW,
    ...(fontMetrics ? { fontMetrics } : {}),
  });

  if (currency !== "none" && card.priceLabel.length > 0) {
    drawCardPriceRow(ctx, card, dy, currency, fontMetrics);
  }
  ctx.restore();
}

function drawFacilityCard(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  card: UpgradeCardLayout,
  dy: number,
  pressed: boolean,
  meta: UpgradeCardRenderMeta | undefined,
  manifest?: CozyAtlasManifest | null,
  fontMetrics?: FontMetricsTable | null,
): void {
  const c = card.cardRect;
  const cy = c.top + dy;
  const r = COZY_TOKENS.radii.facilityCard;
  const bw = COZY_TOKENS.strokes.card;

  ctx.save();
  buildRoundedRectPath(ctx, c.left, cy + 3, c.width, c.height, r);
  ctx.fillStyle = COZY_TOKENS.colors.cardLip;
  ctx.fill();

  buildRoundedRectPath(ctx, c.left, cy, c.width, c.height, r);
  ctx.fillStyle = COZY_TOKENS.colors.cardBg;
  ctx.fill();
  buildRoundedRectPath(ctx, c.left + bw / 2, cy + bw / 2, c.width - bw, c.height - bw, r - bw / 2);
  ctx.lineWidth = bw;
  ctx.strokeStyle = COZY_TOKENS.colors.cardLine;
  ctx.stroke();

  drawCardArtAndLvBadge(ctx, art, card, dy, meta, manifest, fontMetrics);
  drawPlainCozyText(
    ctx,
    card.name,
    card.nameRect.left,
    card.nameRect.top + dy + card.nameRect.height / 2,
    {
      size: card.nameFontSize,
      color: COZY_TOKENS.colors.facilityName,
      align: "left",
    },
  );
  drawCardSegmentBar(ctx, card, dy, meta);
  drawCardActionBtn(ctx, card, dy, pressed, meta, fontMetrics);
  ctx.restore();
}

function isBtnVisibleInList(btnRect: LayoutRect, dy: number, listRect: LayoutRect): boolean {
  const top = btnRect.top + dy;
  const bottom = btnRect.bottom + dy;
  return bottom > listRect.top + 8 && top < listRect.bottom - 8;
}

function drawDrawerCardList(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  upgrade: UpgradeViewLayout,
  opts: UpgradeDrawerRenderOptions,
  hitRegions: HitRegion[],
): void {
  const scrollY = -(opts.scrollOffsetPx ?? 0);
  const list = upgrade.listRect;
  const manifest = opts.manifest ?? art.manifest ?? null;
  const fontMetrics = opts.fontMetrics ?? null;

  ctx.save();
  ctx.beginPath();
  ctx.rect(list.left - 4, list.top - 2, list.width + 8, list.height + 6);
  ctx.clip();

  for (const card of upgrade.cards) {
    const hitId = `UPGRADE_CARD_BTN_${card.id}`;
    const meta = opts.cardMetaById?.[card.id];
    drawFacilityCard(
      ctx,
      art,
      card,
      scrollY,
      opts.pressedId === hitId,
      meta,
      manifest,
      fontMetrics,
    );
    if (isBtnVisibleInList(card.btnRect, scrollY, list)) {
      pushBoxHitRegion(
        hitRegions,
        hitId,
        card.btnRect.left,
        card.btnRect.top + scrollY,
        card.btnRect.width,
        card.btnRect.height,
      );
    }
  }
  ctx.restore();
}

function drawDrawerShopBackdrop(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  layout: CozyLayoutRects,
  hitRegions: HitRegion[],
  opts: UpgradeDrawerRenderOptions,
  manifest: CozyAtlasManifest | null,
  fontMetrics: FontMetricsTable | null,
): void {
  if (opts.renderShopBackdrop === false) return;
  drawShopView(ctx, art, layout, hitRegions, {
    activeView: "upgrade",
    nowMs: opts.nowMs ?? 0,
    reducedMotion: opts.reducedMotion === true,
    pressedId: opts.pressedId ?? null,
    interactive: false,
    renderMockCapsule: false,
    ...(opts.equippedDecorIds ? { equippedDecorIds: opts.equippedDecorIds } : {}),
    manifest,
    fontMetrics,
  });
}

function drawUpgradeChipsRow(
  ctx: CanvasRenderingContext2D,
  chips: readonly UpgradeFilterChipLayout[],
  hitRegions: HitRegion[],
): void {
  for (const chip of chips) {
    drawFilterChip(ctx, chip, 0);
    pushBoxHitRegion(
      hitRegions,
      `UPGRADE_FILTER_${chip.id}`,
      chip.rect.left,
      chip.rect.top,
      chip.rect.width,
      chip.rect.height,
    );
  }
}

export function drawUpgradeDrawerView(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  layout: CozyLayoutRects,
  hitRegions: HitRegion[],
  opts: UpgradeDrawerRenderOptions = {},
): void {
  const manifest = opts.manifest ?? art.manifest ?? null;
  const fontMetrics = opts.fontMetrics ?? null;
  const pressedId = opts.pressedId ?? null;
  const activeTab = opts.activeTab ?? "upgrade";

  drawDrawerShopBackdrop(ctx, art, layout, hitRegions, opts, manifest, fontMetrics);

  const up = layout.upgrade;
  drawIdlePeachTab(ctx, up, pressedId === "DRAWER_TAB_IDLE", fontMetrics);
  pushHitRegion(hitRegions, "DRAWER_TAB_IDLE", up.tabIdleRect);

  drawPolkaDotPanel(
    ctx,
    up.panelRect.left,
    up.panelRect.top,
    up.panelRect.width,
    up.panelRect.height,
    COZY_TOKENS.radii.drawerPanel,
  );
  pushHitRegion(hitRegions, "DRAWER_PANEL_SCROLL", up.listRect);

  if (activeTab === "upgrade") {
    drawUpgradeChipsRow(ctx, up.chips, hitRegions);
  }

  drawDrawerCardList(ctx, art, up, opts, hitRegions);
  drawActiveHoneyTab(ctx, up, fontMetrics);
  pushHitRegion(hitRegions, "DRAWER_TAB_ACTIVE", up.tabActiveRect);

  drawCozySprite(
    ctx,
    art,
    manifest,
    "mascot_peek_duck",
    up.peekDuckRect.left,
    up.peekDuckRect.top,
    up.peekDuckRect.width,
    up.peekDuckRect.height,
    { contain: true },
  );

  drawCookieCloseButton(
    ctx,
    up.closeBtnRect.left,
    up.closeBtnRect.top,
    up.closeBtnRect.width,
    pressedId === "DRAWER_CLOSE",
  );
  pushHitRegion(hitRegions, "DRAWER_CLOSE", up.closeBtnRect);

  if (opts.renderMockCapsule === true) {
    drawMockWeChatCapsule(ctx, layout.capsuleRect);
  }
}
