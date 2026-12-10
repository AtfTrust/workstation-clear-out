import { COZY_TOKENS } from "../configs/theme-tokens";
import type { CozyAtlasManifest, CozyViewId, FontMetricsTable } from "../configs/types";
import type {
  CozyLayoutRects,
  ShelfTagLayout,
  ShopDockItemLayout,
  ShopEntryItemLayout,
  ShopHudLayout,
  ShopViewLayout,
} from "../core/cozy-layout";
import { type CozyArtRegistry, drawCozySprite, getImageHeight, getImageWidth } from "./assets";
import {
  type CozyIconId,
  type HitRegion,
  drawCozyIcon,
  drawJellyButton,
  drawMapleWoodBar,
  drawMockWeChatCapsule,
  fillInsetCrescent,
  pushHitRegion,
} from "./jelly-components";
import { drawCozyStrokeText } from "./stroke-text-cache";
import { sampleTagFloatOffsetY } from "./tween";
import { buildRoundedRectPath, drawPlainCozyText } from "./typography";

export interface ShopViewRenderOptions {
  readonly activeView?: CozyViewId;
  readonly nowMs?: number;
  readonly reducedMotion?: boolean;
  readonly pressedId?: string | null;
  readonly interactive?: boolean;
  readonly renderMockCapsule?: boolean;
  readonly showBottomControls?: boolean;
  readonly showShelfTags?: boolean;
  readonly showHudAndEntries?: boolean;
  readonly manifest?: CozyAtlasManifest | null;
  readonly fontMetrics?: FontMetricsTable | null;
}

function drawShopBackgroundAndOpenSign(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  layout: CozyLayoutRects,
  manifest: CozyAtlasManifest | null | undefined,
): void {
  const { stageRect, viewport, shop } = layout;
  ctx.save();
  ctx.fillStyle = COZY_TOKENS.colors.maple;
  ctx.fillRect(0, 0, viewport.width, viewport.height);

  ctx.beginPath();
  ctx.rect(stageRect.left, stageRect.top, stageRect.width, stageRect.height);
  ctx.clip();

  if (art.isShopBgReady() && art.shopBg2x) {
    const srcW = getImageWidth(art.shopBg2x);
    const srcH = getImageHeight(art.shopBg2x);
    ctx.drawImage(
      art.shopBg2x as unknown as CanvasImageSource,
      0,
      0,
      srcW,
      srcH,
      shop.bgRect.left,
      shop.bgRect.top,
      shop.bgRect.width,
      shop.bgRect.height,
    );
  }

  const open = shop.openSign;
  const [m0, m1, m2, m3] = open.matrix;
  ctx.save();
  ctx.translate(open.anchorX, open.anchorY);
  ctx.transform(m0, m1, m2, m3, 0, 0);
  drawCozySprite(
    ctx,
    art,
    manifest,
    "open_chalk",
    -open.rect.width / 2,
    -open.rect.height / 2,
    open.rect.width,
    open.rect.height,
    { contain: false },
  );
  ctx.restore();
  ctx.restore();
}

function drawOneShelfTag(ctx: CanvasRenderingContext2D, tag: ShelfTagLayout, floatY: number): void {
  const { left: x, width: w, height: h } = tag.rect;
  const y = tag.rect.top + floatY;
  const bottom = y + h;
  const bw = COZY_TOKENS.strokes.tag;
  const r = COZY_TOKENS.radii.tag;
  const outerA = COZY_TOKENS.layout390x844.tags.outerArrow;
  const innerA = COZY_TOKENS.layout390x844.tags.innerArrow;
  const tipX = tag.arrowTipX;

  ctx.save();
  buildRoundedRectPath(ctx, x, y + 2, w, h, r);
  ctx.fillStyle = COZY_TOKENS.colors.cocoaTagShadow;
  ctx.fill();

  buildRoundedRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = COZY_TOKENS.colors.tagBg;
  ctx.fill();
  buildRoundedRectPath(ctx, x + bw / 2, y + bw / 2, w - bw, h - bw, Math.max(0, r - bw / 2));
  ctx.lineWidth = bw;
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(tipX - outerA.halfW, bottom - 0.5);
  ctx.lineTo(tipX + outerA.halfW, bottom - 0.5);
  ctx.lineTo(tipX, bottom + outerA.h);
  ctx.closePath();
  ctx.fillStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(tipX - innerA.halfW, bottom - bw - 0.5);
  ctx.lineTo(tipX + innerA.halfW, bottom - bw - 0.5);
  ctx.lineTo(tipX, bottom - 1 + innerA.h);
  ctx.closePath();
  ctx.fillStyle = COZY_TOKENS.colors.tagBg;
  ctx.fill();

  drawPlainCozyText(ctx, tag.label, x + w / 2, y + h / 2 - 0.5, {
    size: tag.fontSize,
    color: COZY_TOKENS.colors.tagText,
  });
  ctx.restore();
}

function drawShelfTagsLayer(
  ctx: CanvasRenderingContext2D,
  tags: readonly ShelfTagLayout[],
  opts: ShopViewRenderOptions,
  hitRegions: HitRegion[],
  interactive: boolean,
): void {
  const nowMs = opts.nowMs ?? 0;
  const reduced = opts.reducedMotion === true;
  for (let i = 0; i < tags.length; i++) {
    const tag = tags[i];
    if (!tag) continue;
    const floatY = sampleTagFloatOffsetY(nowMs, i, reduced);
    drawOneShelfTag(ctx, tag, floatY);
    if (interactive) {
      pushHitRegion(hitRegions, `SHELF_TAG_${tag.id}`, tag.rect);
    }
  }
}

function drawWalletBar(
  ctx: CanvasRenderingContext2D,
  hud: ShopHudLayout,
  pressedId: string | null,
  fontMetrics?: FontMetricsTable | null,
): void {
  const wRect = hud.walletRect;
  const bw = COZY_TOKENS.strokes.panel;
  const r = COZY_TOKENS.radii.wallet;
  const ix = wRect.left + bw;
  const iy = wRect.top + bw;
  const iw = Math.max(0, wRect.width - bw * 2);
  const ih = Math.max(0, wRect.height - bw * 2);
  const ir = Math.max(0, r - bw);

  ctx.save();
  buildRoundedRectPath(ctx, wRect.left, wRect.top + 3, wRect.width, wRect.height, r);
  ctx.fillStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.fill();

  ctx.save();
  buildRoundedRectPath(ctx, ix, iy, iw, ih, ir);
  ctx.clip();
  const grad = ctx.createLinearGradient(0, iy, 0, iy + ih);
  grad.addColorStop(0, COZY_TOKENS.colors.panelTop);
  grad.addColorStop(1, COZY_TOKENS.colors.panelBg);
  ctx.fillStyle = grad;
  ctx.fillRect(ix - 1, iy - 1, iw + 2, ih + 2);
  fillInsetCrescent(ctx, ix, iy, iw, ih, ir, 2, COZY_TOKENS.colors.tileHi);
  fillInsetCrescent(ctx, ix, iy, iw, ih, ir, -3, COZY_TOKENS.colors.panelLip);
  ctx.restore();

  buildRoundedRectPath(
    ctx,
    wRect.left + bw / 2,
    wRect.top + bw / 2,
    wRect.width - bw,
    wRect.height - bw,
    Math.max(0, r - bw / 2),
  );
  ctx.lineWidth = bw;
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.stroke();

  drawCozyIcon(ctx, "coin", hud.coinIconRect.left, hud.coinIconRect.top, hud.coinIconRect.width);
  drawCozyStrokeText(
    ctx,
    hud.coinTextRect.left + hud.coinTextRect.width / 2,
    hud.coinTextRect.top + hud.coinTextRect.height / 2,
    {
      text: hud.coinText,
      fontSize: hud.walletFontSize,
      strokeWidth: hud.walletStrokeW,
      ...(fontMetrics ? { fontMetrics } : {}),
    },
  );

  buildRoundedRectPath(
    ctx,
    hud.dividerRect.left,
    hud.dividerRect.top,
    hud.dividerRect.width,
    hud.dividerRect.height,
    1,
  );
  ctx.fillStyle = COZY_TOKENS.colors.cocoaDivider;
  ctx.fill();

  drawCozyIcon(ctx, "sugar_gem", hud.gemIconRect.left, hud.gemIconRect.top, hud.gemIconRect.width);
  drawCozyStrokeText(
    ctx,
    hud.gemTextRect.left + hud.gemTextRect.width / 2,
    hud.gemTextRect.top + hud.gemTextRect.height / 2,
    {
      text: hud.gemText,
      fontSize: hud.walletFontSize,
      strokeWidth: hud.walletStrokeW,
      ...(fontMetrics ? { fontMetrics } : {}),
    },
  );

  const plus = hud.plusBtnRect;
  const plusPressed = pressedId === "SHOP_WALLET_PLUS";
  drawJellyButton(ctx, {
    x: plus.left,
    y: plus.top,
    w: plus.width,
    h: plus.height,
    radius: plus.width / 2,
    variant: "mint",
    borderWidth: COZY_TOKENS.strokes.pill,
    lipHeight: 3,
    highlightTier: "miniPlus",
    dropShadowY: 0,
    pressed: plusPressed,
  });
  const plusIconSize = Math.round(plus.width * (14 / 24));
  drawCozyIcon(
    ctx,
    "plus",
    plus.left + (plus.width - plusIconSize) / 2,
    plus.top + (plus.height - plusIconSize) / 2 - 0.5,
    plusIconSize,
  );
  ctx.restore();
}

function drawAvatarAndLevelPill(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  hud: ShopHudLayout,
  manifest?: CozyAtlasManifest | null,
  fontMetrics?: FontMetricsTable | null,
): void {
  const av = hud.avatarRect;
  const cx = av.left + av.width / 2;
  const cy = av.top + av.height / 2;
  const outerR = av.width / 2;
  const bw = COZY_TOKENS.strokes.panel;
  const innerR = Math.max(2, outerR - bw);

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy + 3, outerR, 0, Math.PI * 2);
  ctx.fillStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
  ctx.clip();

  const grad = ctx.createRadialGradient(
    av.left + av.width * 0.4,
    av.top + av.height * 0.35,
    0,
    cx,
    cy,
    outerR * 0.85,
  );
  grad.addColorStop(0, COZY_TOKENS.colors.avatarBgCenter);
  grad.addColorStop(1, COZY_TOKENS.colors.avatarBgEdge);
  ctx.fillStyle = grad;
  ctx.fillRect(av.left, av.top, av.width, av.height);

  drawCozySprite(
    ctx,
    art,
    manifest,
    "avatar_duck",
    av.left + bw,
    av.top + bw,
    av.width - bw * 2,
    av.height - bw * 2,
    { contain: false },
  );

  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(1, innerR - 1.25), 0, Math.PI * 2);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = COZY_TOKENS.colors.avatarInnerRing;
  ctx.stroke();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx, cy, outerR - bw / 2, 0, Math.PI * 2);
  ctx.lineWidth = bw;
  ctx.strokeStyle = COZY_TOKENS.colors.cocoaStroke;
  ctx.stroke();

  const pill = hud.lvPillRect;
  drawJellyButton(ctx, {
    x: pill.left,
    y: pill.top,
    w: pill.width,
    h: pill.height,
    radius: COZY_TOKENS.radii.lvPill,
    variant: "mint",
    borderWidth: COZY_TOKENS.strokes.pill,
    lipHeight: 3,
    highlightTier: "none",
    dropShadowY: 2,
    dropShadowColor: COZY_TOKENS.colors.cocoaStroke,
  });
  drawCozyStrokeText(
    ctx,
    hud.lvTextRect.left + hud.lvTextRect.width / 2,
    hud.lvTextRect.top + hud.lvTextRect.height / 2,
    {
      text: hud.lvText,
      fontSize: hud.lvTextBox.fontSize,
      strokeWidth: hud.lvTextBox.strokeW,
      ...(fontMetrics ? { fontMetrics } : {}),
    },
  );
  ctx.restore();
}

function drawEntryButton(
  ctx: CanvasRenderingContext2D,
  entry: ShopEntryItemLayout,
  variant: "honey" | "peach",
  iconId: CozyIconId,
  pressed: boolean,
  fontMetrics?: FontMetricsTable | null,
): void {
  const b = entry.buttonRect;
  drawJellyButton(ctx, {
    x: b.left,
    y: b.top,
    w: b.width,
    h: b.height,
    radius: COZY_TOKENS.radii.entry,
    variant,
    lipHeight: 5,
    topHighlightHeight: 2,
    topHighlightColor: "rgba(255, 255, 255, 0.55)",
    highlightTier: "none",
    dropShadowY: 3,
    pressed,
  });
  drawCozyIcon(ctx, iconId, entry.iconRect.left, entry.iconRect.top + 3, entry.iconRect.width, {
    dropShadowY: 1.5,
    dropShadowColor: "rgba(90, 58, 40, 0.3)",
  });
  drawCozyStrokeText(
    ctx,
    entry.labelRect.left + entry.labelRect.width / 2,
    entry.labelRect.top + entry.labelRect.height / 2,
    {
      text: entry.label,
      fontSize: entry.labelBox.fontSize,
      strokeWidth: entry.labelBox.strokeW,
      ...(fontMetrics ? { fontMetrics } : {}),
    },
  );
}

const DOCK_ICON_BY_ID: Readonly<Record<ShopDockItemLayout["id"], CozyIconId>> = {
  decor: "dock_decor",
  upgrade: "dock_upgrade",
  shelf: "dock_shelf",
};

const DOCK_HIT_ID: Readonly<Record<ShopDockItemLayout["id"], string>> = {
  decor: "SHOP_DOCK_DECOR",
  upgrade: "SHOP_DOCK_UPGRADE",
  shelf: "SHOP_DOCK_SHELF",
};

function drawDockDivider(
  ctx: CanvasRenderingContext2D,
  prev: ShopDockItemLayout | undefined,
  item: ShopDockItemLayout,
): void {
  const divX = prev ? (prev.itemRect.right + item.itemRect.left) / 2 - 1 : item.itemRect.left - 4;
  const divY = item.itemRect.top + (item.itemRect.height - 30) / 2;
  buildRoundedRectPath(ctx, divX, divY, 2, 30, 1);
  ctx.fillStyle = "rgba(184, 137, 88, 0.45)";
  ctx.fill();
  ctx.fillStyle = "rgba(255, 246, 230, 0.7)";
  ctx.fillRect(divX + 2, divY, 1, 30);
}

function drawOneDockItem(
  ctx: CanvasRenderingContext2D,
  item: ShopDockItemLayout,
  isPressed: boolean,
  fontMetrics?: FontMetricsTable | null,
): void {
  ctx.save();
  if (isPressed) {
    const cx = item.itemRect.left + item.itemRect.width / 2;
    const cy = item.itemRect.top + item.itemRect.height / 2;
    ctx.translate(cx, cy);
    ctx.scale(0.9, 0.9);
    ctx.translate(-cx, -cy);
  }
  drawCozyIcon(
    ctx,
    DOCK_ICON_BY_ID[item.id],
    item.iconRect.left,
    item.iconRect.top,
    item.iconRect.width,
    { dropShadowY: 2, dropShadowColor: "rgba(90, 58, 40, 0.32)" },
  );
  drawCozyStrokeText(
    ctx,
    item.labelRect.left + item.labelRect.width / 2,
    item.labelRect.top + item.labelRect.height / 2 - 1,
    {
      text: item.label,
      fontSize: item.labelBox.fontSize,
      strokeWidth: item.labelBox.strokeW,
      ...(fontMetrics ? { fontMetrics } : {}),
    },
  );
  ctx.restore();
}

function drawMapleDock(
  ctx: CanvasRenderingContext2D,
  dock: ShopViewLayout["dock"],
  pressedId: string | null,
  hitRegions: HitRegion[],
  interactive: boolean,
  fontMetrics?: FontMetricsTable | null,
): void {
  const dRect = dock.containerRect;
  drawMapleWoodBar(ctx, {
    x: dRect.left,
    y: dRect.top,
    w: dRect.width,
    h: dRect.height,
    radius: COZY_TOKENS.radii.dockAndCta,
    grainPitchPx: COZY_TOKENS.wood.dockGrainPitchPx,
    grainAlpha: 0.12,
  });

  for (let i = 0; i < dock.items.length; i++) {
    const item = dock.items[i];
    if (!item) continue;
    if (i > 0) {
      drawDockDivider(ctx, dock.items[i - 1], item);
    }
    const hitId = DOCK_HIT_ID[item.id];
    drawOneDockItem(ctx, item, pressedId === hitId, fontMetrics);
    if (interactive) {
      pushHitRegion(hitRegions, hitId, item.itemRect);
    }
  }
}

function drawPlayCtaWithDuck(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  play: ShopViewLayout["play"],
  pressed: boolean,
  hitRegions: HitRegion[],
  interactive: boolean,
  manifest?: CozyAtlasManifest | null,
  fontMetrics?: FontMetricsTable | null,
): void {
  const b = play.btnRect;
  drawJellyButton(ctx, {
    x: b.left,
    y: b.top,
    w: b.width,
    h: b.height,
    radius: COZY_TOKENS.radii.dockAndCta,
    variant: "mint",
    lipHeight: 6,
    topHighlightHeight: 2,
    topHighlightColor: "rgba(255, 255, 255, 0.5)",
    gradient: "linear",
    highlightTier: "ctaLarge",
    dropShadowY: 4,
    ambientShadow: true,
    pressed,
  });
  drawCozyStrokeText(
    ctx,
    play.textRect.left + play.textRect.width / 2,
    play.textRect.top + play.textRect.height / 2 - 2,
    {
      text: play.label,
      fontSize: play.textBox.fontSize,
      strokeWidth: play.textBox.strokeW,
      ...(fontMetrics ? { fontMetrics } : {}),
    },
  );
  drawCozySprite(
    ctx,
    art,
    manifest,
    "mascot_peek_duck",
    play.peekDuckRect.left,
    play.peekDuckRect.top,
    play.peekDuckRect.width,
    play.peekDuckRect.height,
    { contain: true },
  );
  if (interactive) {
    pushHitRegion(hitRegions, "SHOP_PLAY_CTA", play.btnRect);
  }
}

function pushHudAndEntryHits(shop: ShopViewLayout, hitRegions: HitRegion[]): void {
  pushHitRegion(hitRegions, "SHOP_AVATAR", shop.hud.avatarRect);
  pushHitRegion(hitRegions, "SHOP_WALLET_PLUS", shop.hud.plusBtnRect);
  pushHitRegion(hitRegions, "SHOP_ENTRY_CHECK_IN", shop.entries.checkIn.buttonRect);
  pushHitRegion(hitRegions, "SHOP_ENTRY_TASK", shop.entries.task.buttonRect);
}

function resolveShopLayerVisibility(
  activeView: CozyViewId,
  opts: ShopViewRenderOptions,
): {
  readonly showShelfTags: boolean;
  readonly showHudAndEntries: boolean;
  readonly showBottomControls: boolean;
} {
  const defaultTagsAndBottom = activeView === "shop" || activeView === "unlock";
  return {
    showShelfTags: opts.showShelfTags ?? defaultTagsAndBottom,
    showHudAndEntries: opts.showHudAndEntries ?? activeView !== "match3",
    showBottomControls: opts.showBottomControls ?? defaultTagsAndBottom,
  };
}

function drawHudAndEntriesGroup(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  shop: ShopViewLayout,
  pressedId: string | null,
  interactive: boolean,
  hitRegions: HitRegion[],
  manifest?: CozyAtlasManifest | null,
  fontMetrics?: FontMetricsTable | null,
): void {
  drawWalletBar(ctx, shop.hud, pressedId, fontMetrics);
  drawAvatarAndLevelPill(ctx, art, shop.hud, manifest, fontMetrics);
  drawEntryButton(
    ctx,
    shop.entries.checkIn,
    "honey",
    "check_in",
    pressedId === "SHOP_ENTRY_CHECK_IN",
    fontMetrics,
  );
  drawEntryButton(
    ctx,
    shop.entries.task,
    "peach",
    "task",
    pressedId === "SHOP_ENTRY_TASK",
    fontMetrics,
  );
  if (interactive) {
    pushHudAndEntryHits(shop, hitRegions);
  }
}

export function drawShopView(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  layout: CozyLayoutRects,
  hitRegions: HitRegion[],
  opts: ShopViewRenderOptions = {},
): void {
  const activeView = opts.activeView ?? "shop";
  const interactive = opts.interactive !== false && activeView === "shop";
  const pressedId = opts.pressedId ?? null;
  const manifest = opts.manifest ?? art.manifest;
  const fontMetrics = opts.fontMetrics ?? null;
  const vis = resolveShopLayerVisibility(activeView, opts);

  drawShopBackgroundAndOpenSign(ctx, art, layout, manifest);

  if (vis.showShelfTags) {
    drawShelfTagsLayer(ctx, layout.shop.shelfTags, opts, hitRegions, interactive);
  }

  if (vis.showBottomControls) {
    drawMapleDock(ctx, layout.shop.dock, pressedId, hitRegions, interactive, fontMetrics);
    drawPlayCtaWithDuck(
      ctx,
      art,
      layout.shop.play,
      pressedId === "SHOP_PLAY_CTA",
      hitRegions,
      interactive,
      manifest,
      fontMetrics,
    );
  }

  if (vis.showHudAndEntries) {
    drawHudAndEntriesGroup(
      ctx,
      art,
      layout.shop,
      pressedId,
      interactive,
      hitRegions,
      manifest,
      fontMetrics,
    );
  }

  if (opts.renderMockCapsule === true) {
    drawMockWeChatCapsule(ctx, layout.capsuleRect);
  }
}
