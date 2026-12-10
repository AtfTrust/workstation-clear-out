import { COZY_TOKENS } from "../configs/theme-tokens";
import type {
  CozyViewId,
  FacilityId,
  FilterCategoryId,
  FontMetricsTable,
  LayoutRect,
  ViewportSize,
} from "../configs/types";

export const PEEK_DUCK_ASPECT_RATIO = 0.897;

export interface StrokeTextBox {
  readonly width: number;
  readonly height: number;
  readonly pad: number;
  readonly fontSize: number;
  readonly strokeW: number;
  readonly totalOuterStrokeW: number;
  readonly glyphWidth: number;
}

export interface MeasuredTextHostItem {
  readonly id: string;
  readonly view: CozyViewId;
  readonly text: string;
  readonly textRect: LayoutRect;
  readonly hostRect: LayoutRect;
  readonly fontSize: number;
  readonly strokeW: number;
  readonly outerExtraStrokeW: number;
}

export interface CozyUpgradeCardInput {
  readonly id: string;
  readonly name: string;
  readonly levelLabel: string;
  readonly segmentsLit: number;
  readonly actionLabel: string;
  readonly priceLabel: string;
}

export interface CozyBoardTileInput {
  readonly id: string;
  readonly x: number;
  readonly y: number;
}

export interface CozyLayoutInput {
  readonly activeView?: CozyViewId;
  readonly shopLevel?: number;
  readonly coinsLabel?: string;
  readonly sugarGemsLabel?: string;
  readonly activeDrawerTab?: "upgrade" | "decor";
  readonly activeFilter?: FilterCategoryId;
  readonly upgradeCards?: readonly CozyUpgradeCardInput[];
  readonly stageNumber?: number;
  readonly levelLabel?: string;
  readonly boardTiles?: readonly CozyBoardTileInput[];
  readonly boardObstacles?: readonly CozyBoardTileInput[];
  readonly leftStackCount?: number;
  readonly rightStackCount?: number;
  readonly holdCount?: number;
  readonly unlockTitle?: string;
  readonly unlockItemLabel?: string;
  readonly unlockConfirmLabel?: string;
}

export interface ShelfTagLayout {
  readonly id: FacilityId;
  readonly label: string;
  readonly anchorX: number;
  readonly anchorY: number;
  readonly anchorRatioX: number;
  readonly arrowTipX: number;
  readonly arrowTipY: number;
  readonly fontSize: number;
  readonly rect: LayoutRect;
}

export interface ShopHudLayout {
  readonly containerRect: LayoutRect;
  readonly avatarRect: LayoutRect;
  readonly lvPillRect: LayoutRect;
  readonly lvText: string;
  readonly lvTextBox: StrokeTextBox;
  readonly lvTextRect: LayoutRect;
  readonly walletRect: LayoutRect;
  readonly coinIconRect: LayoutRect;
  readonly coinText: string;
  readonly coinTextBox: StrokeTextBox;
  readonly coinTextRect: LayoutRect;
  readonly dividerRect: LayoutRect;
  readonly gemIconRect: LayoutRect;
  readonly gemText: string;
  readonly gemTextBox: StrokeTextBox;
  readonly gemTextRect: LayoutRect;
  readonly plusBtnRect: LayoutRect;
  readonly walletFontSize: number;
  readonly walletStrokeW: number;
  readonly capsuleGapPx: number;
}

export interface ShopEntryItemLayout {
  readonly id: "checkIn" | "task";
  readonly label: string;
  readonly buttonRect: LayoutRect;
  readonly iconRect: LayoutRect;
  readonly labelBox: StrokeTextBox;
  readonly labelRect: LayoutRect;
}

export interface ShopDockItemLayout {
  readonly id: "decor" | "upgrade" | "shelf";
  readonly label: string;
  readonly itemRect: LayoutRect;
  readonly iconRect: LayoutRect;
  readonly labelBox: StrokeTextBox;
  readonly labelRect: LayoutRect;
}

export interface ShopViewLayout {
  readonly bgRect: LayoutRect;
  readonly openSign: {
    readonly rect: LayoutRect;
    readonly anchorX: number;
    readonly anchorY: number;
    readonly matrix: readonly [number, number, number, number];
  };
  readonly duckFaces: Readonly<Record<keyof typeof COZY_TOKENS.shopSource.duckFaces, LayoutRect>>;
  readonly shelfTags: readonly ShelfTagLayout[];
  readonly hud: ShopHudLayout;
  readonly entries: {
    readonly containerRect: LayoutRect;
    readonly checkIn: ShopEntryItemLayout;
    readonly task: ShopEntryItemLayout;
  };
  readonly dock: {
    readonly containerRect: LayoutRect;
    readonly items: readonly [ShopDockItemLayout, ShopDockItemLayout, ShopDockItemLayout];
  };
  readonly play: {
    readonly containerRect: LayoutRect;
    readonly btnRect: LayoutRect;
    readonly label: string;
    readonly textBox: StrokeTextBox;
    readonly textRect: LayoutRect;
    readonly peekDuckRect: LayoutRect;
  };
}

export interface UpgradeFilterChipLayout {
  readonly id: FilterCategoryId;
  readonly label: string;
  readonly active: boolean;
  readonly fontSize: number;
  readonly rect: LayoutRect;
  readonly textRect: LayoutRect;
}

export interface UpgradeCardLayout {
  readonly id: string;
  readonly name: string;
  readonly levelLabel: string;
  readonly segmentsLit: number;
  readonly actionLabel: string;
  readonly priceLabel: string;
  readonly cardRect: LayoutRect;
  readonly artRect: LayoutRect;
  readonly artImgRect: LayoutRect;
  readonly lvBadgeRect: LayoutRect;
  readonly lvTextBox: StrokeTextBox;
  readonly lvTextRect: LayoutRect;
  readonly nameFontSize: number;
  readonly nameRect: LayoutRect;
  readonly segTrackRect: LayoutRect;
  readonly segmentRects: readonly LayoutRect[];
  readonly btnRect: LayoutRect;
  readonly btnTitleBox: StrokeTextBox;
  readonly btnTitleRect: LayoutRect;
  readonly miniCoinRect: LayoutRect;
  readonly btnPriceBox: StrokeTextBox;
  readonly btnPriceRect: LayoutRect;
}

export interface UpgradeViewLayout {
  readonly vScale: number;
  readonly panelRect: LayoutRect;
  readonly tabIdleRect: LayoutRect;
  readonly tabIdleLabel: string;
  readonly tabIdleTextBox: StrokeTextBox;
  readonly tabIdleTextRect: LayoutRect;
  readonly tabActiveRect: LayoutRect;
  readonly tabActiveLabel: string;
  readonly tabActiveTextHostRect: LayoutRect;
  readonly tabActiveTextBox: StrokeTextBox;
  readonly tabActiveTextRect: LayoutRect;
  readonly peekDuckRect: LayoutRect;
  readonly closeBtnRect: LayoutRect;
  readonly chipsRowRect: LayoutRect;
  readonly chips: readonly UpgradeFilterChipLayout[];
  readonly listRect: LayoutRect;
  readonly cards: readonly UpgradeCardLayout[];
  readonly drawerTopPx: number;
  readonly shopkeeperFaceBottomPx: number;
  readonly shopkeeperClearancePx: number;
}

export interface Match3ToolLayout {
  readonly id: "undo" | "shuffle" | "moveOut";
  readonly label: string;
  readonly variant: "mint" | "honey" | "peach";
  readonly btnRect: LayoutRect;
  readonly iconRect: LayoutRect;
  readonly textBox: StrokeTextBox;
  readonly textRect: LayoutRect;
}

export interface Match3ViewLayout {
  readonly stitchRect: LayoutRect;
  readonly topBar: {
    readonly containerRect: LayoutRect;
    readonly backBtnRect: LayoutRect;
    readonly levelPlateRect: LayoutRect;
    readonly levelLabel: string;
    readonly levelTextBox: StrokeTextBox;
    readonly levelTextRect: LayoutRect;
    readonly capsuleGapPx: number;
  };
  readonly matRect: LayoutRect;
  readonly tileWidth: number;
  readonly tileHeight: number;
  readonly boardScale: number;
  readonly boardTiles: readonly { readonly id: string; readonly rect: LayoutRect }[];
  readonly boardObstacles: readonly { readonly id: string; readonly rect: LayoutRect }[];
  readonly stack: {
    readonly y: number;
    readonly leftRects: readonly LayoutRect[];
    readonly rightRects: readonly LayoutRect[];
  };
  readonly hold: {
    readonly y: number;
    readonly baseSlotRects: readonly [LayoutRect, LayoutRect, LayoutRect];
    readonly activeSlotRects: readonly LayoutRect[];
  };
  readonly tray: {
    readonly containerRect: LayoutRect;
    readonly slotWells: readonly LayoutRect[];
    readonly slotTileRects: readonly LayoutRect[];
    readonly peekDuckRect: LayoutRect;
  };
  readonly tools: readonly [Match3ToolLayout, Match3ToolLayout, Match3ToolLayout];
}

export interface UnlockSparkleLayout {
  readonly rect: LayoutRect;
  readonly fill: string;
}

export interface UnlockViewLayout {
  readonly titleText: string;
  readonly titleTextBox: StrokeTextBox;
  readonly titleRect: LayoutRect;
  readonly raysRect: LayoutRect;
  readonly heroItemRect: LayoutRect;
  readonly sparkles: readonly UnlockSparkleLayout[];
  readonly plateWrapRect: LayoutRect;
  readonly plateRect: LayoutRect;
  readonly leftRibbonRect: LayoutRect;
  readonly rightRibbonRect: LayoutRect;
  readonly itemLabel: string;
  readonly plateTextBox: StrokeTextBox;
  readonly plateTextRect: LayoutRect;
  readonly cheerDuckRect: LayoutRect;
  readonly confirmLabel: string;
  readonly confirmBtnRect: LayoutRect;
  readonly confirmTextBox: StrokeTextBox;
  readonly confirmTextRect: LayoutRect;
  readonly capsuleGapPx: number;
}

export interface CozyLayoutRects {
  readonly viewport: ViewportSize;
  readonly stageRect: LayoutRect;
  readonly capsuleRect: LayoutRect;
  readonly isDesktopWide: boolean;
  readonly uScale: number;
  readonly vScale: number;
  readonly scaleS: number;
  readonly bgOffX: number;
  readonly bgOffY: number;
  readonly shop: ShopViewLayout;
  readonly upgrade: UpgradeViewLayout;
  readonly match3: Match3ViewLayout;
  readonly unlock: UnlockViewLayout;
  readonly textHosts: readonly MeasuredTextHostItem[];
}

const DEFAULT_UPGRADE_CARDS: readonly CozyUpgradeCardInput[] = [
  {
    id: "teabar",
    name: "云朵奶茶吧",
    levelLabel: "Lv.12",
    segmentsLit: 4,
    actionLabel: "升级",
    priceLabel: "1.5K",
  },
  {
    id: "bento",
    name: "暖暖便当柜",
    levelLabel: "Lv.9",
    segmentsLit: 3,
    actionLabel: "升级",
    priceLabel: "980",
  },
  {
    id: "water",
    name: "咕噜矿泉水",
    levelLabel: "Lv.5",
    segmentsLit: 2,
    actionLabel: "升级",
    priceLabel: "690",
  },
];

const FILTER_CHIP_SPECS: readonly { readonly id: FilterCategoryId; readonly label: string }[] = [
  { id: "all", label: "全部" },
  { id: "drink", label: "饮品" },
  { id: "bento", label: "便当" },
  { id: "dessert", label: "甜品" },
  { id: "snack", label: "零食" },
];

export function makeLayoutRect(
  left: number,
  top: number,
  width: number,
  height: number,
): LayoutRect {
  return {
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
  };
}

export function centerRectInHost(host: LayoutRect, width: number, height: number): LayoutRect {
  return makeLayoutRect(
    host.left + (host.width - width) / 2,
    host.top + (host.height - height) / 2,
    width,
    height,
  );
}

export function rectsIntersect(a: LayoutRect, b: LayoutRect, margin = 0): boolean {
  return (
    a.left < b.right - margin &&
    a.right > b.left + margin &&
    a.top < b.bottom - margin &&
    a.bottom > b.top + margin
  );
}

export function rectContains(outer: LayoutRect, inner: LayoutRect, tolerance = 0.5): boolean {
  return (
    inner.left >= outer.left - tolerance &&
    inner.right <= outer.right + tolerance &&
    inner.top >= outer.top - tolerance &&
    inner.bottom <= outer.bottom + tolerance
  );
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function resolveCharAdvance(ch: string, fontMetrics: FontMetricsTable): number {
  const mapped = fontMetrics.advanceWidths[ch];
  if (mapped !== undefined) return mapped;
  const code = ch.charCodeAt(0);
  if (code <= 0x7f) {
    return Math.round((fontMetrics.defaultAdvanceWidth ?? fontMetrics.unitsPerEm) * 0.58);
  }
  return fontMetrics.defaultAdvanceWidth ?? fontMetrics.unitsPerEm;
}

export function measurePlainTextWidth(
  text: string,
  fontSize: number,
  fontMetrics: FontMetricsTable,
  letterSpacingPx = 0,
): number {
  const chars = Array.from(text);
  if (chars.length === 0) return 0;
  const unitsPerEm = Math.max(1, fontMetrics.unitsPerEm);
  let sumAdvance = 0;
  for (const ch of chars) {
    sumAdvance += resolveCharAdvance(ch, fontMetrics);
  }
  return (sumAdvance / unitsPerEm) * fontSize + chars.length * letterSpacingPx;
}

export function measureStrokeTextBox(
  text: string,
  fontSize: number,
  strokeW: number,
  fontMetrics: FontMetricsTable,
  outerExtraW = 0,
): StrokeTextBox {
  const ow = outerExtraW > 0 ? strokeW + outerExtraW : 0;
  const pad = Math.ceil(Math.max(strokeW, ow) / 2) + 1;
  const glyphWidth = measurePlainTextWidth(text, fontSize, fontMetrics, 0);
  const width = Math.ceil(glyphWidth + pad * 2);
  const height = Math.ceil(fontSize * 1.18 + pad * 2);
  return {
    width,
    height,
    pad,
    fontSize,
    strokeW,
    totalOuterStrokeW: ow,
    glyphWidth,
  };
}

function computeStageAndBackground(viewport: ViewportSize): {
  readonly stageRect: LayoutRect;
  readonly isDesktopWide: boolean;
  readonly uScale: number;
  readonly vScale: number;
  readonly scaleS: number;
  readonly bgOffX: number;
  readonly bgOffY: number;
} {
  const safeH = Math.max(1, viewport.height);
  const isDesktopWide = viewport.width / safeH > 9 / 16 + 0.06;
  const stageH = safeH;
  const stageW = isDesktopWide ? Math.round((stageH * 9) / 16) : viewport.width;
  const stageLeft = isDesktopWide ? Math.round((viewport.width - stageW) / 2) : 0;
  const stageRect = makeLayoutRect(stageLeft, 0, stageW, stageH);

  const srcW = COZY_TOKENS.shopSource.refWidth;
  const srcH = COZY_TOKENS.shopSource.refHeight;
  const safeSpanW = srcW - COZY_TOKENS.shopSource.safeWindow.x0;
  const isNarrowOrStd = stageW / stageH <= safeSpanW / srcH;

  const scaleS = isNarrowOrStd ? stageH / srcH : Math.max(stageH / srcH, stageW / srcW);
  const bgOffX = isNarrowOrStd
    ? -COZY_TOKENS.shopSource.safeWindow.x0 * scaleS
    : Math.min(0, Math.max(-COZY_TOKENS.shopSource.safeWindow.x0 * scaleS, stageW - srcW * scaleS));

  return {
    stageRect,
    isDesktopWide,
    uScale: Math.min(1, stageW / COZY_TOKENS.layout390x844.refViewport.width),
    vScale: Math.min(1, stageH / COZY_TOKENS.layout390x844.refViewport.height),
    scaleS,
    bgOffX,
    bgOffY: 0,
  };
}

function computeDuckFaceRects(
  stageRect: LayoutRect,
  scaleS: number,
  bgOffX: number,
  bgOffY: number,
): Readonly<Record<keyof typeof COZY_TOKENS.shopSource.duckFaces, LayoutRect>> {
  const mapFace = (f: {
    readonly x0: number;
    readonly y0: number;
    readonly x1: number;
    readonly y1: number;
  }): LayoutRect => {
    const left = round1(stageRect.left + f.x0 * scaleS + bgOffX);
    const top = round1(stageRect.top + f.y0 * scaleS + bgOffY);
    const right = round1(stageRect.left + f.x1 * scaleS + bgOffX);
    const bottom = round1(stageRect.top + f.y1 * scaleS + bgOffY);
    return makeLayoutRect(left, top, round1(right - left), round1(bottom - top));
  };
  const faces = COZY_TOKENS.shopSource.duckFaces;
  return {
    shopkeeper: mapFace(faces.shopkeeper),
    laptopDuck: mapFace(faces.laptopDuck),
    leftDuck: mapFace(faces.leftDuck),
    midDuck: mapFace(faces.midDuck),
    rightDuck: mapFace(faces.rightDuck),
  };
}

interface WalletMetricsSpec {
  readonly padLeft: number;
  readonly padRight: number;
  readonly iconSize: number;
  readonly iconGap: number;
  readonly divMargin: number;
  readonly divW: number;
  readonly plusMargin: number;
  readonly plusSize: number;
  readonly fontSize: number;
  readonly strokeW: number;
}

function selectWalletMetrics(
  walletWidth: number,
  hudWidth: number,
  coinsLabel: string,
  gemsLabel: string,
  fontMetrics: FontMetricsTable,
): WalletMetricsSpec {
  const walletBorder = COZY_TOKENS.strokes.panel;
  const base: WalletMetricsSpec =
    hudWidth >= 242
      ? {
          padLeft: walletBorder + 15,
          padRight: walletBorder + 3,
          iconSize: 22,
          iconGap: 3,
          divMargin: 7,
          divW: 2,
          plusMargin: 3 + 5,
          plusSize: 24,
          fontSize: 15,
          strokeW: 4.5,
        }
      : {
          padLeft: walletBorder + 10,
          padRight: walletBorder + 3,
          iconSize: 19,
          iconGap: 2,
          divMargin: 4,
          divW: 2,
          plusMargin: 5,
          plusSize: 21,
          fontSize: 13.5,
          strokeW: 4,
        };

  const minCoinToDivGap = 1;
  const nonOverlappingChrome =
    base.padLeft +
    base.padRight +
    base.iconSize * 2 +
    base.iconGap * 2 +
    minCoinToDivGap +
    base.divMargin +
    base.divW +
    base.plusMargin +
    base.plusSize;
  const cBox = measureStrokeTextBox(coinsLabel, base.fontSize, base.strokeW, fontMetrics);
  const gBox = measureStrokeTextBox(gemsLabel, base.fontSize, base.strokeW, fontMetrics);
  if (nonOverlappingChrome + cBox.width + gBox.width <= walletWidth) {
    return base;
  }

  const tightLeft = walletBorder + 7;
  const tightRight = walletBorder + 3;
  const tightChrome = tightLeft + tightRight + 17 * 2 + 2 * 2 + 3 * 2 + 2 + 4 + 19;
  const availForText = Math.max(40, walletWidth - tightChrome);
  const rawNeed = Math.max(1, cBox.width + gBox.width);
  const shrunkFont = Math.max(10, Math.floor(base.fontSize * (availForText / rawNeed) * 2) / 2);
  return {
    padLeft: tightLeft,
    padRight: tightRight,
    iconSize: 17,
    iconGap: 2,
    divMargin: 3,
    divW: 2,
    plusMargin: 4,
    plusSize: 19,
    fontSize: shrunkFont,
    strokeW: Math.max(3, round1(shrunkFont * 0.28)),
  };
}

function buildShopHudLayout(
  stageRect: LayoutRect,
  capsuleRect: LayoutRect,
  shopLevel: number,
  coinsLabel: string,
  gemsLabel: string,
  fontMetrics: FontMetricsTable,
  textHosts: MeasuredTextHostItem[],
): ShopHudLayout {
  const hudTokens = COZY_TOKENS.layout390x844.hud;
  const capCenterY = capsuleRect.top + capsuleRect.height / 2;
  const hudTop =
    stageRect.top + Math.max(12, Math.min(48, Math.round(capCenterY - stageRect.top - 26)));
  const hudLeft = stageRect.left + hudTokens.left;
  const capLocalLeft = capsuleRect.left - stageRect.left;
  const hudWidth = Math.max(
    hudTokens.minWidth,
    Math.min(
      hudTokens.maxWidth,
      capLocalLeft - hudTokens.left - COZY_TOKENS.layout390x844.defaultCapsule.minShopGapPx,
    ),
  );

  const containerRect = makeLayoutRect(hudLeft, hudTop, hudWidth, hudTokens.height);
  const avatarRect = makeLayoutRect(hudLeft, hudTop, hudTokens.avatar.size, hudTokens.avatar.size);

  const lvText = `Lv.${shopLevel}`;
  const lvTextBox = measureStrokeTextBox(
    lvText,
    hudTokens.lvPill.fontSize,
    hudTokens.lvPill.strokeW,
    fontMetrics,
  );
  const lvPillW = lvTextBox.width + (hudTokens.lvPill.padX + COZY_TOKENS.strokes.pill) * 2;
  const lvPillRect = makeLayoutRect(
    avatarRect.left + (avatarRect.width - lvPillW) / 2,
    avatarRect.bottom - hudTokens.lvPill.height - hudTokens.lvPill.offsetBottom,
    lvPillW,
    hudTokens.lvPill.height,
  );
  const lvTextRect = centerRectInHost(lvPillRect, lvTextBox.width, lvTextBox.height);

  const walletWidth = hudWidth - hudTokens.wallet.leftOffset;
  const walletRect = makeLayoutRect(
    hudLeft + hudTokens.wallet.leftOffset,
    hudTop + hudTokens.wallet.topOffset,
    walletWidth,
    hudTokens.wallet.height,
  );
  const wm = selectWalletMetrics(walletWidth, hudWidth, coinsLabel, gemsLabel, fontMetrics);
  const coinTextBox = measureStrokeTextBox(coinsLabel, wm.fontSize, wm.strokeW, fontMetrics);
  const gemTextBox = measureStrokeTextBox(gemsLabel, wm.fontSize, wm.strokeW, fontMetrics);

  const midY = walletRect.top + walletRect.height / 2;
  const plusBtnRect = makeLayoutRect(
    walletRect.right - wm.padRight - wm.plusSize,
    midY - wm.plusSize / 2,
    wm.plusSize,
    wm.plusSize,
  );
  const gemTextRect = makeLayoutRect(
    plusBtnRect.left - wm.plusMargin - gemTextBox.width,
    midY - gemTextBox.height / 2,
    gemTextBox.width,
    gemTextBox.height,
  );
  const gemIconRect = makeLayoutRect(
    gemTextRect.left - wm.iconGap - wm.iconSize,
    midY - wm.iconSize / 2,
    wm.iconSize,
    wm.iconSize,
  );
  const dividerRect = makeLayoutRect(
    gemIconRect.left - wm.divMargin - wm.divW,
    midY - 8,
    wm.divW,
    16,
  );
  const coinIconRect = makeLayoutRect(
    walletRect.left + wm.padLeft,
    midY - wm.iconSize / 2,
    wm.iconSize,
    wm.iconSize,
  );
  const coinTextRect = makeLayoutRect(
    coinIconRect.right + wm.iconGap,
    midY - coinTextBox.height / 2,
    coinTextBox.width,
    coinTextBox.height,
  );

  textHosts.push(
    {
      id: "hud.lvPill",
      view: "shop",
      text: lvText,
      textRect: lvTextRect,
      hostRect: lvPillRect,
      fontSize: hudTokens.lvPill.fontSize,
      strokeW: hudTokens.lvPill.strokeW,
      outerExtraStrokeW: 0,
    },
    {
      id: "hud.coins",
      view: "shop",
      text: coinsLabel,
      textRect: coinTextRect,
      hostRect: walletRect,
      fontSize: wm.fontSize,
      strokeW: wm.strokeW,
      outerExtraStrokeW: 0,
    },
    {
      id: "hud.sugarGems",
      view: "shop",
      text: gemsLabel,
      textRect: gemTextRect,
      hostRect: walletRect,
      fontSize: wm.fontSize,
      strokeW: wm.strokeW,
      outerExtraStrokeW: 0,
    },
  );

  return {
    containerRect,
    avatarRect,
    lvPillRect,
    lvText,
    lvTextBox,
    lvTextRect,
    walletRect,
    coinIconRect,
    coinText: coinsLabel,
    coinTextBox,
    coinTextRect,
    dividerRect,
    gemIconRect,
    gemText: gemsLabel,
    gemTextBox,
    gemTextRect,
    plusBtnRect,
    walletFontSize: wm.fontSize,
    walletStrokeW: wm.strokeW,
    capsuleGapPx: round1(capsuleRect.left - containerRect.right),
  };
}

function buildShopEntriesLayout(
  stageRect: LayoutRect,
  hud: ShopHudLayout,
  uScale: number,
  vScale: number,
  fontMetrics: FontMetricsTable,
  textHosts: MeasuredTextHostItem[],
): ShopViewLayout["entries"] {
  const eScale = Math.min(1, uScale, vScale);
  const itemSize = Math.round(50 * eScale);
  const left = stageRect.left + Math.round(10 * eScale);
  const top = Math.max(hud.lvPillRect.bottom + 8, stageRect.top + Math.round(108 * vScale));
  const gap = Math.round(16 * eScale);
  const padBottom = Math.round(12 * eScale);
  const iconSize = Math.round(28 * eScale);
  const fontSize = Math.max(11, Math.round(13 * eScale));
  const strokeW = round1(4.5 * eScale);
  const labelOverhang = Math.round(10 * eScale);

  const containerRect = makeLayoutRect(left, top, itemSize, itemSize * 2 + gap + padBottom);
  const makeEntry = (
    id: "checkIn" | "task",
    label: string,
    itemTop: number,
  ): ShopEntryItemLayout => {
    const buttonRect = makeLayoutRect(left, itemTop, itemSize, itemSize);
    const iconRect = makeLayoutRect(
      left + (itemSize - iconSize) / 2,
      itemTop + Math.round(4 * eScale),
      iconSize,
      iconSize,
    );
    const labelBox = measureStrokeTextBox(label, fontSize, strokeW, fontMetrics);
    const labelRect = makeLayoutRect(
      left + (itemSize - labelBox.width) / 2,
      buttonRect.bottom + labelOverhang - labelBox.height,
      labelBox.width,
      labelBox.height,
    );
    textHosts.push({
      id: `entries.${id}`,
      view: "shop",
      text: label,
      textRect: labelRect,
      hostRect: containerRect,
      fontSize,
      strokeW,
      outerExtraStrokeW: 0,
    });
    return { id, label, buttonRect, iconRect, labelBox, labelRect };
  };

  return {
    containerRect,
    checkIn: makeEntry("checkIn", "签到", top),
    task: makeEntry("task", "任务", top + itemSize + gap),
  };
}

function buildShopBottomLayout(
  stageRect: LayoutRect,
  uScale: number,
  vScale: number,
  fontMetrics: FontMetricsTable,
  textHosts: MeasuredTextHostItem[],
): { readonly dock: ShopViewLayout["dock"]; readonly play: ShopViewLayout["play"] } {
  const barHeight = Math.round(64 * Math.min(1, stageRect.height / 800));
  const bottomOffset = Math.round(24 * vScale);
  const sideMargin = Math.round(12 * uScale);
  const dockW = Math.round(224 * uScale);
  const playW = Math.round(128 * uScale);
  const barTop = stageRect.bottom - bottomOffset - barHeight;

  const dockRect = makeLayoutRect(stageRect.left + sideMargin, barTop, dockW, barHeight);
  const dockBorderAndPadX = COZY_TOKENS.strokes.panel + 6;
  const dockPadBottom = Math.round(4 * Math.min(1, vScale));
  const itemW = Math.round(64 * uScale);
  const itemH = Math.min(
    barHeight - COZY_TOKENS.strokes.panel * 2 - dockPadBottom,
    Math.round(54 * Math.min(uScale, vScale)),
  );
  const iconSize = Math.round(30 * Math.min(uScale, vScale));
  const dockFont = Math.max(11, Math.round(13 * uScale));
  const dockSw = round1(4.5 * uScale);
  const innerSpan = dockW - dockBorderAndPadX * 2;
  const slotStep = innerSpan / 3;

  const buildDockItem = (
    id: "decor" | "upgrade" | "shelf",
    label: string,
    idx: number,
  ): ShopDockItemLayout => {
    const cx = dockRect.left + dockBorderAndPadX + slotStep * (idx + 0.5);
    const itemRect = makeLayoutRect(
      cx - itemW / 2,
      dockRect.top + (barHeight - dockPadBottom - itemH) / 2,
      itemW,
      itemH,
    );
    const labelBox = measureStrokeTextBox(label, dockFont, dockSw, fontMetrics);
    const iconRect = makeLayoutRect(cx - iconSize / 2, itemRect.top + 1, iconSize, iconSize);
    const labelRect = makeLayoutRect(
      cx - labelBox.width / 2,
      itemRect.bottom - labelBox.height,
      labelBox.width,
      labelBox.height,
    );
    textHosts.push({
      id: `dock.${id}`,
      view: "shop",
      text: label,
      textRect: labelRect,
      hostRect: dockRect,
      fontSize: dockFont,
      strokeW: dockSw,
      outerExtraStrokeW: 0,
    });
    return { id, label, itemRect, iconRect, labelBox, labelRect };
  };

  const playRect = makeLayoutRect(stageRect.right - sideMargin - playW, barTop, playW, barHeight);
  const playFont = Math.max(18, Math.round(24 * Math.min(uScale, vScale)));
  const playSw = round1(6 * Math.min(uScale, vScale));
  const playLabel = "消消乐";
  const playBox = measureStrokeTextBox(playLabel, playFont, playSw, fontMetrics);
  const playTextRect = centerRectInHost(playRect, playBox.width, playBox.height);
  textHosts.push({
    id: "play.cta",
    view: "shop",
    text: playLabel,
    textRect: playTextRect,
    hostRect: playRect,
    fontSize: playFont,
    strokeW: playSw,
    outerExtraStrokeW: 0,
  });

  const peekW = Math.round(70 * Math.min(uScale, vScale));
  const peekH = round1(peekW * PEEK_DUCK_ASPECT_RATIO);
  const peekOverlap = Math.round(9 * vScale);
  const peekDuckRect = makeLayoutRect(
    playRect.left + (playRect.width - peekW) / 2,
    playRect.top + peekOverlap - peekH,
    peekW,
    peekH,
  );

  return {
    dock: {
      containerRect: dockRect,
      items: [
        buildDockItem("decor", "装修", 0),
        buildDockItem("upgrade", "升级", 1),
        buildDockItem("shelf", "上架", 2),
      ],
    },
    play: {
      containerRect: playRect,
      btnRect: playRect,
      label: playLabel,
      textBox: playBox,
      textRect: playTextRect,
      peekDuckRect,
    },
  };
}

function buildShelfTagsLayout(
  stageRect: LayoutRect,
  scaleS: number,
  bgOffX: number,
  bgOffY: number,
  vScale: number,
  entriesRect: LayoutRect,
  fontMetrics: FontMetricsTable,
  textHosts: MeasuredTextHostItem[],
): readonly ShelfTagLayout[] {
  const compact = vScale < 0.92;
  const fontSize = compact ? Math.max(10, Math.round(12 * vScale)) : 12;
  const lineHeight = compact ? 14 : 16;
  const padTop = 2;
  const padBottom = compact ? 2 : 3;
  const padX = compact ? 6 : 8;
  const borderW = 2;
  const tipOffset = compact ? 6 : 7;

  return COZY_TOKENS.shopSource.shelfTags.map((spec) => {
    const anchorX = stageRect.left + spec.srcX * scaleS + bgOffX;
    const anchorY = stageRect.top + spec.srcY * scaleS + bgOffY;
    const textW = measurePlainTextWidth(spec.label, fontSize, fontMetrics, 0.5);
    const pillW = Math.ceil(textW + (padX + borderW) * 2);
    const pillH = lineHeight + padTop + padBottom + borderW * 2;
    const top = round1(anchorY - tipOffset - pillH);

    let left = anchorX - spec.anchorRatioX * pillW;
    const candidate = makeLayoutRect(left, top, pillW, pillH);
    if (rectsIntersect(candidate, entriesRect)) {
      left = entriesRect.right + 3;
    }
    left = round1(Math.max(stageRect.left + 4, Math.min(stageRect.right - pillW - 4, left)));
    const rect = makeLayoutRect(left, top, pillW, pillH);
    const arrowTipX = round1(Math.max(rect.left + 8, Math.min(rect.right - 8, anchorX)));
    const arrowTipY = round1(rect.bottom + COZY_TOKENS.layout390x844.tags.outerArrow.h);
    const innerTextRect = centerRectInHost(rect, Math.ceil(textW), lineHeight);

    textHosts.push({
      id: `tag.${spec.id}`,
      view: "shop",
      text: spec.label,
      textRect: innerTextRect,
      hostRect: rect,
      fontSize,
      strokeW: 0,
      outerExtraStrokeW: 0,
    });

    return {
      id: spec.id,
      label: spec.label,
      anchorX: round1(anchorX),
      anchorY: round1(anchorY),
      anchorRatioX: spec.anchorRatioX,
      arrowTipX,
      arrowTipY,
      fontSize,
      rect,
    };
  });
}

function buildUpgradeCardItem(
  card: CozyUpgradeCardInput,
  cardRect: LayoutRect,
  uScale: number,
  vScale: number,
  fontMetrics: FontMetricsTable,
  textHosts: MeasuredTextHostItem[],
): UpgradeCardLayout {
  const ct = COZY_TOKENS.layout390x844.drawer.card;
  const s = Math.min(uScale, vScale);
  const padX = Math.round((ct.padX + COZY_TOKENS.strokes.card) * uScale);
  const gap = Math.round(ct.gap * uScale);
  const artSize = Math.round(ct.artSize * s);
  const artImgSize = Math.round(ct.artImgSize * s);
  const artRect = makeLayoutRect(
    cardRect.left + padX,
    cardRect.top + (cardRect.height - artSize) / 2,
    artSize,
    artSize,
  );
  const artImgRect = centerRectInHost(artRect, artImgSize, artImgSize);

  const lvFont = Math.max(10, Math.round(ct.lvFontSize * s));
  const lvSw = round1(ct.lvStrokeW * s);
  const lvTextBox = measureStrokeTextBox(card.levelLabel, lvFont, lvSw, fontMetrics);
  const lvH = Math.max(Math.round(ct.lvHeight * s), lvTextBox.height);
  const lvW = lvTextBox.width + Math.round((ct.lvPadX + COZY_TOKENS.strokes.pill) * s) * 2;
  const lvBadgeRect = makeLayoutRect(
    Math.max(cardRect.left + 2, artRect.left + Math.round(ct.lvLeft * s)),
    Math.min(cardRect.bottom - lvH - 2, artRect.bottom - lvH - Math.round(ct.lvBottom * s)),
    lvW,
    lvH,
  );
  const lvTextRect = centerRectInHost(lvBadgeRect, lvTextBox.width, lvTextBox.height);

  const btnW = Math.round(ct.btnWidth * uScale);
  const btnH = Math.round(ct.btnHeight * vScale);
  const btnRect = makeLayoutRect(
    cardRect.right - padX - btnW,
    cardRect.top + (cardRect.height - btnH) / 2,
    btnW,
    btnH,
  );

  const btnTitleFont = Math.max(12, Math.round(ct.btnTitleSize * s));
  const btnTitleSw = round1(ct.btnTitleStrokeW * s);
  const btnPriceFont = Math.max(10, Math.round(ct.btnPriceSize * s));
  const btnPriceSw = round1(ct.btnPriceStrokeW * s);
  const btnTitleBox = measureStrokeTextBox(card.actionLabel, btnTitleFont, btnTitleSw, fontMetrics);
  const btnPriceBox = measureStrokeTextBox(card.priceLabel, btnPriceFont, btnPriceSw, fontMetrics);
  const coinSize = Math.round(ct.miniCoinSize * s);
  const priceRowW = coinSize + 2 + btnPriceBox.width;
  const totalStackH = btnTitleBox.height + btnPriceBox.height - Math.round(4 * s);
  const stackTop = btnRect.top + Math.max(1, (btnH - Math.round(5 * s) - totalStackH) / 2);

  const btnTitleRect = makeLayoutRect(
    btnRect.left + (btnW - btnTitleBox.width) / 2,
    stackTop,
    btnTitleBox.width,
    btnTitleBox.height,
  );
  const priceTop = btnTitleRect.bottom - Math.round(4 * s);
  const priceLeft = btnRect.left + (btnW - priceRowW) / 2;
  const miniCoinRect = makeLayoutRect(
    priceLeft,
    priceTop + (btnPriceBox.height - coinSize) / 2,
    coinSize,
    coinSize,
  );
  const btnPriceRect = makeLayoutRect(
    miniCoinRect.right + 2,
    priceTop,
    btnPriceBox.width,
    btnPriceBox.height,
  );

  const midLeft = artRect.right + gap;
  const midWidth = Math.max(48, btnRect.left - gap - midLeft);
  const nameFont = Math.max(13, Math.round(ct.nameFontSize * s));
  const nameLineH = Math.round(22 * s);
  const segH = Math.round(ct.segHeight * vScale);
  const midGap = Math.round(12 * vScale);
  const midTop = cardRect.top + (cardRect.height - (nameLineH + midGap + segH)) / 2;
  const nameW = Math.min(
    midWidth,
    Math.ceil(measurePlainTextWidth(card.name, nameFont, fontMetrics, 0.5)),
  );
  const nameRect = makeLayoutRect(midLeft, midTop, nameW, nameLineH);
  const segTrackRect = makeLayoutRect(midLeft, nameRect.bottom + midGap, midWidth, segH);

  const segPad = ct.segPad;
  const segGap = ct.segGap;
  const innerW = Math.max(10, segTrackRect.width - (segPad + 2) * 2 - segGap * 4);
  const oneSegW = innerW / 5;
  const segmentRects = Array.from({ length: 5 }, (_, idx) =>
    makeLayoutRect(
      segTrackRect.left + 2 + segPad + idx * (oneSegW + segGap),
      segTrackRect.top + 2 + segPad,
      oneSegW,
      Math.max(4, segH - (2 + segPad) * 2),
    ),
  );

  textHosts.push(
    {
      id: `upgrade.card.${card.id}.lv`,
      view: "upgrade",
      text: card.levelLabel,
      textRect: lvTextRect,
      hostRect: cardRect,
      fontSize: lvFont,
      strokeW: lvSw,
      outerExtraStrokeW: 0,
    },
    {
      id: `upgrade.card.${card.id}.name`,
      view: "upgrade",
      text: card.name,
      textRect: nameRect,
      hostRect: cardRect,
      fontSize: nameFont,
      strokeW: 0,
      outerExtraStrokeW: 0,
    },
    {
      id: `upgrade.card.${card.id}.btnTitle`,
      view: "upgrade",
      text: card.actionLabel,
      textRect: btnTitleRect,
      hostRect: btnRect,
      fontSize: btnTitleFont,
      strokeW: btnTitleSw,
      outerExtraStrokeW: 0,
    },
    {
      id: `upgrade.card.${card.id}.btnPrice`,
      view: "upgrade",
      text: card.priceLabel,
      textRect: btnPriceRect,
      hostRect: btnRect,
      fontSize: btnPriceFont,
      strokeW: btnPriceSw,
      outerExtraStrokeW: 0,
    },
  );

  return {
    id: card.id,
    name: card.name,
    levelLabel: card.levelLabel,
    segmentsLit: card.segmentsLit,
    actionLabel: card.actionLabel,
    priceLabel: card.priceLabel,
    cardRect,
    artRect,
    artImgRect,
    lvBadgeRect,
    lvTextBox,
    lvTextRect,
    nameFontSize: nameFont,
    nameRect,
    segTrackRect,
    segmentRects,
    btnRect,
    btnTitleBox,
    btnTitleRect,
    miniCoinRect,
    btnPriceBox,
    btnPriceRect,
  };
}

function buildUpgradeViewLayout(
  stageRect: LayoutRect,
  shopkeeperFace: LayoutRect,
  uScale: number,
  vScale: number,
  state: CozyLayoutInput,
  fontMetrics: FontMetricsTable,
  textHosts: MeasuredTextHostItem[],
): UpgradeViewLayout {
  const dt = COZY_TOKENS.layout390x844.drawer;
  const marginX = dt.marginX;
  const bottomMargin = dt.bottom * vScale;
  const peekW = dt.peekDuck.width * vScale;
  const peekH = peekW * PEEK_DUCK_ASPECT_RATIO;
  const peekOverlap = dt.peekDuck.overlapBottomPx * vScale;
  const shopkeeperBottomExact =
    stageRect.top + COZY_TOKENS.shopSource.duckFaces.shopkeeper.y1 * (stageRect.height / 1344);

  const rawPanelH = dt.height * vScale;
  const minFaceBottom = Math.max(shopkeeperFace.bottom, shopkeeperBottomExact);
  const maxPanelTopForClearance = minFaceBottom + dt.minShopkeeperClearancePx + peekH - peekOverlap;
  const maxAllowedPanelH = stageRect.bottom - bottomMargin - maxPanelTopForClearance;
  const panelH = Math.min(rawPanelH, maxAllowedPanelH);
  const panelTop = stageRect.bottom - bottomMargin - panelH;
  const panelRect = makeLayoutRect(
    stageRect.left + marginX,
    round1(panelTop),
    stageRect.width - marginX * 2,
    round1(panelH),
  );

  const isDecorTab = state.activeDrawerTab === "decor";
  const tabIdleLabel = isDecorTab ? "升级" : "装修";
  const tabActiveLabel = isDecorTab ? "装修" : "升级";

  const tabIdleW = round1(dt.tabIdle.width * uScale);
  const tabIdleH = round1(dt.tabIdle.height * vScale);
  const tabIdleRect = makeLayoutRect(
    panelRect.left + round1(dt.tabIdle.leftOffset * uScale),
    panelRect.top + round1(dt.tabIdle.topOffset * vScale),
    tabIdleW,
    tabIdleH,
  );
  const idleFont = Math.max(13, Math.round(dt.tabIdle.fontSize * Math.min(uScale, vScale)));
  const idleSw = round1(dt.tabIdle.strokeW * Math.min(uScale, vScale));
  const tabIdleTextBox = measureStrokeTextBox(tabIdleLabel, idleFont, idleSw, fontMetrics);
  const tabIdleTextRect = makeLayoutRect(
    tabIdleRect.left + (tabIdleW - tabIdleTextBox.width) / 2,
    tabIdleRect.top +
      (tabIdleH - round1(dt.tabIdle.padBottom * vScale) - tabIdleTextBox.height) / 2,
    tabIdleTextBox.width,
    tabIdleTextBox.height,
  );

  const tabActiveW = round1(dt.tabActive.width * uScale);
  const tabActiveH = round1(dt.tabActive.height * vScale);
  const tabActiveRect = makeLayoutRect(
    panelRect.left + round1(dt.tabActive.leftOffset * uScale),
    panelRect.top + round1(dt.tabActive.topOffset * vScale),
    tabActiveW,
    tabActiveH,
  );
  const tabActiveTextHostRect = makeLayoutRect(
    tabActiveRect.left + round1(dt.tabActive.textLeft * uScale),
    tabActiveRect.top + round1(dt.tabActive.textTop * vScale),
    round1(dt.tabActive.textWidth * uScale),
    round1(dt.tabActive.textHeight * vScale),
  );
  const actFont = Math.max(15, Math.round(dt.tabActive.fontSize * Math.min(uScale, vScale)));
  const actSw = round1(dt.tabActive.strokeW * Math.min(uScale, vScale));
  const tabActiveTextBox = measureStrokeTextBox(tabActiveLabel, actFont, actSw, fontMetrics);
  const tabActiveTextRect = centerRectInHost(
    tabActiveTextHostRect,
    tabActiveTextBox.width,
    tabActiveTextBox.height,
  );

  const peekLeft = Math.min(
    panelRect.right - peekW - 36,
    panelRect.left + round1(dt.peekDuck.leftOffset * uScale),
  );
  const peekTopExact = panelTop + peekOverlap - peekH;
  const peekDuckRect = makeLayoutRect(peekLeft, round1(peekTopExact), round1(peekW), round1(peekH));
  const closeSize = round1(dt.closeBtn.size * Math.min(1, Math.max(uScale, vScale)));
  const closeBtnRect = makeLayoutRect(
    panelRect.right - closeSize - dt.closeBtn.rightOffset,
    panelRect.top + round1(dt.closeBtn.topOffset * vScale),
    closeSize,
    closeSize,
  );

  const panelBorder = COZY_TOKENS.strokes.panel;
  const padTop = round1((dt.padTop + panelBorder) * vScale);
  const padX = round1((dt.padX + panelBorder) * uScale);
  const padBottom = round1((dt.padBottom + panelBorder) * vScale);
  const chipH = round1(dt.chips.height * vScale);
  const chipGap = round1(dt.chips.gap * uScale);
  const chipPadX = Math.max(9, Math.round(dt.chips.padX * uScale));
  const chipFont = Math.max(12, Math.round(dt.chips.fontSize * Math.min(uScale, vScale)));
  const chipsRowRect = makeLayoutRect(
    panelRect.left + padX,
    panelRect.top + padTop,
    panelRect.width - padX * 2,
    chipH,
  );

  const activeFilter = state.activeFilter ?? "all";
  let chipCursorX = chipsRowRect.left;
  const chips: UpgradeFilterChipLayout[] = FILTER_CHIP_SPECS.map((spec) => {
    const textW = Math.ceil(measurePlainTextWidth(spec.label, chipFont, fontMetrics, 0));
    const w = textW + chipPadX * 2 + 4;
    const rect = makeLayoutRect(chipCursorX, chipsRowRect.top, w, chipH);
    const textRect = centerRectInHost(rect, textW, Math.min(chipH - 4, Math.ceil(chipFont * 1.2)));
    chipCursorX += w + chipGap;
    textHosts.push({
      id: `upgrade.chip.${spec.id}`,
      view: "upgrade",
      text: spec.label,
      textRect,
      hostRect: chipsRowRect,
      fontSize: chipFont,
      strokeW: 0,
      outerExtraStrokeW: 0,
    });
    return {
      id: spec.id,
      label: spec.label,
      active: spec.id === activeFilter,
      fontSize: chipFont,
      rect,
      textRect,
    };
  });

  const listTop = isDecorTab
    ? chipsRowRect.top
    : chipsRowRect.bottom + round1(dt.list.marginTop * vScale);
  const listRect = makeLayoutRect(
    panelRect.left + padX,
    listTop,
    panelRect.width - padX * 2,
    Math.max(60, panelRect.bottom - padBottom - listTop),
  );
  const cardH = round1(dt.card.height * vScale);
  const cardGap = round1(dt.list.gap * vScale);
  const cardSpecs = state.upgradeCards ?? DEFAULT_UPGRADE_CARDS;
  const cards = cardSpecs.map((c, idx) =>
    buildUpgradeCardItem(
      c,
      makeLayoutRect(
        listRect.left,
        round1(listRect.top + idx * (cardH + cardGap)),
        listRect.width,
        cardH,
      ),
      uScale,
      vScale,
      fontMetrics,
      textHosts,
    ),
  );

  textHosts.push(
    {
      id: "upgrade.tabIdle",
      view: "upgrade",
      text: tabIdleLabel,
      textRect: tabIdleTextRect,
      hostRect: tabIdleRect,
      fontSize: idleFont,
      strokeW: idleSw,
      outerExtraStrokeW: 0,
    },
    {
      id: "upgrade.tabActive",
      view: "upgrade",
      text: tabActiveLabel,
      textRect: tabActiveTextRect,
      hostRect: tabActiveRect,
      fontSize: actFont,
      strokeW: actSw,
      outerExtraStrokeW: 0,
    },
  );

  const drawerTopExact = Math.min(
    panelTop,
    tabIdleRect.top,
    tabActiveRect.top,
    peekTopExact,
    closeBtnRect.top,
  );
  const drawerTopPx = round1(drawerTopExact);
  const shopkeeperFaceBottomPx = round1(shopkeeperFace.bottom);

  return {
    vScale,
    panelRect,
    tabIdleRect,
    tabIdleLabel,
    tabIdleTextBox,
    tabIdleTextRect,
    tabActiveRect,
    tabActiveLabel,
    tabActiveTextHostRect,
    tabActiveTextBox,
    tabActiveTextRect,
    peekDuckRect,
    closeBtnRect,
    chipsRowRect,
    chips,
    listRect,
    cards,
    drawerTopPx,
    shopkeeperFaceBottomPx,
    shopkeeperClearancePx: round1(drawerTopExact - minFaceBottom),
  };
}

function buildMatch3ViewLayout(
  stageRect: LayoutRect,
  capsuleRect: LayoutRect,
  uScale: number,
  vScale: number,
  state: CozyLayoutInput,
  fontMetrics: FontMetricsTable,
  textHosts: MeasuredTextHostItem[],
): Match3ViewLayout {
  const mt = COZY_TOKENS.layout390x844.match3;
  const s = Math.min(uScale, vScale);
  const stitchRect = makeLayoutRect(
    stageRect.left + mt.stitchInset,
    stageRect.top + mt.stitchInset,
    stageRect.width - mt.stitchInset * 2,
    stageRect.height - mt.stitchInset * 2,
  );

  const capCenterY = capsuleRect.top + capsuleRect.height / 2;
  const topBarY =
    stageRect.top + Math.max(12, Math.min(48, Math.round(capCenterY - stageRect.top - 20)));
  const backSize = mt.topBar.backSize;
  const backBtnRect = makeLayoutRect(stageRect.left + mt.topBar.left, topBarY, backSize, backSize);

  const stageNum = state.stageNumber ?? COZY_TOKENS.prototypeBenchmark.match3StageNumber;
  const levelLabel = state.levelLabel ?? `第${stageNum}关`;
  const levelTextBox = measureStrokeTextBox(
    levelLabel,
    mt.topBar.plateFontSize,
    mt.topBar.plateStrokeW,
    fontMetrics,
  );
  const plateW = levelTextBox.width + (mt.topBar.platePadX + COZY_TOKENS.strokes.panel) * 2;
  const levelPlateRect = makeLayoutRect(
    backBtnRect.right + mt.topBar.gap,
    topBarY + (backSize - mt.topBar.plateHeight) / 2,
    plateW,
    mt.topBar.plateHeight,
  );
  const levelTextRect = centerRectInHost(levelPlateRect, levelTextBox.width, levelTextBox.height);
  const topBarContainer = makeLayoutRect(
    backBtnRect.left,
    topBarY,
    levelPlateRect.right - backBtnRect.left,
    backSize,
  );

  const matW = round1(mt.mat.width * uScale);
  const matH = round1(mt.mat.height * vScale);
  const matRect = makeLayoutRect(
    stageRect.left + (stageRect.width - matW) / 2,
    stageRect.top + round1(mt.mat.top * vScale),
    matW,
    matH,
  );

  const tileWidth = round1(mt.tile.width * s);
  const tileHeight = round1(mt.tile.height * s);
  const mapX = (refX: number): number => round1(stageRect.left + refX * uScale);
  const mapY = (refY: number): number => round1(stageRect.top + refY * vScale);

  const boardTiles = (state.boardTiles ?? []).map((t) => ({
    id: t.id,
    rect: makeLayoutRect(mapX(t.x), mapY(t.y), tileWidth, tileHeight),
  }));
  const boardObstacles = (state.boardObstacles ?? []).map((o) => ({
    id: o.id,
    rect: makeLayoutRect(mapX(o.x), mapY(o.y), tileWidth, tileHeight),
  }));

  const stackY = mapY(mt.stack.y);
  const leftN = state.leftStackCount ?? mt.stack.defaultCountPerSide;
  const rightN = state.rightStackCount ?? mt.stack.defaultCountPerSide;
  const leftRects = Array.from({ length: leftN }, (_, i) =>
    makeLayoutRect(mapX(mt.stack.leftStartX + i * mt.stack.stepX), stackY, tileWidth, tileHeight),
  );
  const rightRects = Array.from({ length: rightN }, (_, i) =>
    makeLayoutRect(mapX(mt.stack.rightStartX - i * mt.stack.stepX), stackY, tileWidth, tileHeight),
  );

  const holdY = mapY(mt.hold.y);
  const baseSlotRects: readonly [LayoutRect, LayoutRect, LayoutRect] = [
    makeLayoutRect(mapX(mt.hold.slotX[0]), holdY, tileWidth, tileHeight),
    makeLayoutRect(mapX(mt.hold.slotX[1]), holdY, tileWidth, tileHeight),
    makeLayoutRect(mapX(mt.hold.slotX[2]), holdY, tileWidth, tileHeight),
  ];
  const holdCount = Math.max(0, Math.min(3, state.holdCount ?? 0));
  const shiftRef = (3 - holdCount) * mt.hold.centerShiftStepPx;
  const activeSlotRects = Array.from({ length: holdCount }, (_, i) =>
    makeLayoutRect(mapX((mt.hold.slotX[i] ?? 119) + shiftRef), holdY, tileWidth, tileHeight),
  );

  const trayW = round1(mt.tray.width * uScale);
  const trayH = round1(mt.tray.height * s);
  const trayLeft = round1(stageRect.left + (stageRect.width - trayW) / 2);
  const trayTop = mapY(mt.tray.top);
  const trayRect = makeLayoutRect(trayLeft, trayTop, trayW, trayH);

  const wellW = round1(mt.tray.slotWidth * uScale);
  const wellH = round1(mt.tray.slotHeight * s);
  const pitchX = round1(mt.tray.slotPitchX * uScale);
  const originX = round1(mt.tray.slotOriginOffsetX * uScale);
  const originY = round1(mt.tray.slotOriginOffsetY * s);
  const slotWells = Array.from({ length: mt.tray.maxSlots }, (_, i) =>
    makeLayoutRect(trayRect.left + originX + i * pitchX, trayRect.top + originY, wellW, wellH),
  );
  const slotTileW = round1(tileWidth * mt.tile.slotScale);
  const slotTileH = round1(tileHeight * mt.tile.slotScale);
  const slotTileRects = slotWells.map((well) => centerRectInHost(well, slotTileW, slotTileH));

  const peekW = round1(mt.trayPeekDuck.width * s);
  const peekH = round1(peekW * PEEK_DUCK_ASPECT_RATIO);
  const peekAnchorY = trayRect.top + round1(8 * s);
  const trayPeekRect = makeLayoutRect(
    mapX(mt.trayPeekDuck.left),
    round1(peekAnchorY - peekH),
    peekW,
    peekH,
  );

  const toolW = round1(mt.tools.width * uScale);
  const toolH = round1(mt.tools.height * s);
  const toolGap = round1(mt.tools.gap * uScale);
  const toolsTotalW = toolW * 3 + toolGap * 2;
  const toolsStartX = stageRect.left + (stageRect.width - toolsTotalW) / 2;
  const toolsTop = mapY(mt.tools.top);
  const toolFont = Math.max(14, Math.round(mt.tools.fontSize * s));
  const toolSw = round1(mt.tools.strokeW * s);
  const toolIconSize = round1(mt.tools.iconSize * s);

  const makeTool = (
    id: "undo" | "shuffle" | "moveOut",
    label: string,
    variant: "mint" | "honey" | "peach",
    idx: number,
  ): Match3ToolLayout => {
    const btnRect = makeLayoutRect(toolsStartX + idx * (toolW + toolGap), toolsTop, toolW, toolH);
    const textBox = measureStrokeTextBox(label, toolFont, toolSw, fontMetrics);
    const contentW = toolIconSize + 4 + textBox.width;
    const startX = btnRect.left + (toolW - contentW) / 2;
    const midY = btnRect.top + (toolH - round1(5 * s)) / 2;
    const iconRect = makeLayoutRect(startX, midY - toolIconSize / 2, toolIconSize, toolIconSize);
    const textRect = makeLayoutRect(
      iconRect.right + 4,
      midY - textBox.height / 2,
      textBox.width,
      textBox.height,
    );
    textHosts.push({
      id: `match3.tool.${id}`,
      view: "match3",
      text: label,
      textRect,
      hostRect: btnRect,
      fontSize: toolFont,
      strokeW: toolSw,
      outerExtraStrokeW: 0,
    });
    return { id, label, variant, btnRect, iconRect, textBox, textRect };
  };

  textHosts.push({
    id: "match3.levelPlate",
    view: "match3",
    text: levelLabel,
    textRect: levelTextRect,
    hostRect: levelPlateRect,
    fontSize: mt.topBar.plateFontSize,
    strokeW: mt.topBar.plateStrokeW,
    outerExtraStrokeW: 0,
  });

  return {
    stitchRect,
    topBar: {
      containerRect: topBarContainer,
      backBtnRect,
      levelPlateRect,
      levelLabel,
      levelTextBox,
      levelTextRect,
      capsuleGapPx: round1(capsuleRect.left - topBarContainer.right),
    },
    matRect,
    tileWidth,
    tileHeight,
    boardScale: s,
    boardTiles,
    boardObstacles,
    stack: { y: stackY, leftRects, rightRects },
    hold: { y: holdY, baseSlotRects, activeSlotRects },
    tray: {
      containerRect: trayRect,
      slotWells,
      slotTileRects,
      peekDuckRect: trayPeekRect,
    },
    tools: [
      makeTool("undo", "撤回", "mint", 0),
      makeTool("shuffle", "洗牌", "honey", 1),
      makeTool("moveOut", "移出", "peach", 2),
    ],
  };
}

function buildUnlockViewLayout(
  stageRect: LayoutRect,
  capsuleRect: LayoutRect,
  uScale: number,
  vScale: number,
  state: CozyLayoutInput,
  fontMetrics: FontMetricsTable,
  textHosts: MeasuredTextHostItem[],
): UnlockViewLayout {
  const ut = COZY_TOKENS.layout390x844.unlock;
  const s = Math.min(uScale, vScale);
  const centerX = stageRect.left + stageRect.width / 2;

  const titleText = state.unlockTitle ?? "新品解锁";
  const titleFont = Math.max(30, Math.round(ut.title.fontSize * s));
  const titleSw = round1(ut.title.innerStrokeW * s);
  const titleOuterExtra = round1(ut.title.outerExtraStrokeW * s);
  const titleTextBox = measureStrokeTextBox(
    titleText,
    titleFont,
    titleSw,
    fontMetrics,
    titleOuterExtra,
  );
  const titleTop = Math.max(capsuleRect.bottom + 18, stageRect.top + round1(ut.title.top * vScale));
  const titleRect = makeLayoutRect(
    centerX - titleTextBox.width / 2,
    titleTop,
    titleTextBox.width,
    titleTextBox.height,
  );

  const raysDia = round1(ut.rays.diameter * s);
  const raysCenterY = stageRect.top + round1(ut.rays.centerY * vScale);
  const raysRect = makeLayoutRect(
    centerX - raysDia / 2,
    raysCenterY - raysDia / 2,
    raysDia,
    raysDia,
  );

  const heroSize = round1(ut.heroItem.height * s);
  const heroItemRect = makeLayoutRect(
    centerX - heroSize / 2,
    raysCenterY + heroSize * ut.heroItem.anchorOffsetRatioY,
    heroSize,
    heroSize,
  );

  const sparkles: readonly UnlockSparkleLayout[] = ut.sparkles.map((sp) => {
    const size = round1(sp.size * s);
    return {
      rect: makeLayoutRect(
        stageRect.left + round1(sp.left * uScale),
        stageRect.top + round1(sp.top * vScale),
        size,
        size,
      ),
      fill: sp.fill,
    };
  });

  const itemLabel = state.unlockItemLabel ?? COZY_TOKENS.prototypeBenchmark.unlockItemLabel;
  const plateFont = Math.max(16, Math.round(ut.plate.fontSize * s));
  const plateSw = round1(ut.plate.strokeW * s);
  const plateTextBox = measureStrokeTextBox(itemLabel, plateFont, plateSw, fontMetrics);
  const platePadX = round1((ut.plate.padX + COZY_TOKENS.strokes.panel) * uScale);
  const plateH = Math.max(round1(ut.plate.height * s), plateTextBox.height + 6);
  const plateW = plateTextBox.width + platePadX * 2;
  const plateTop = stageRect.top + round1(ut.plate.top * vScale);
  const plateRect = makeLayoutRect(centerX - plateW / 2, plateTop, plateW, plateH);
  const plateTextRect = centerRectInHost(plateRect, plateTextBox.width, plateTextBox.height);

  const ribOff = round1(ut.plate.ribbonOffsetX * s);
  const ribTop = plateRect.top + round1(ut.plate.ribbonTop * s);
  const ribW = round1(ut.plate.ribbonW * s);
  const ribH = round1(ut.plate.ribbonH * s);
  const leftRibbonRect = makeLayoutRect(plateRect.left - ribOff, ribTop, ribW, ribH);
  const rightRibbonRect = makeLayoutRect(plateRect.right + ribOff - ribW, ribTop, ribW, ribH);
  const plateWrapRect = makeLayoutRect(
    leftRibbonRect.left,
    plateRect.top,
    rightRibbonRect.right - leftRibbonRect.left,
    Math.max(plateH, ribTop + ribH - plateRect.top),
  );

  const duckW = round1(ut.cheerDuck.width * s);
  const duckH = round1(duckW * PEEK_DUCK_ASPECT_RATIO);
  const cheerDuckRect = makeLayoutRect(
    stageRect.left + round1(ut.cheerDuck.left * uScale),
    stageRect.top + round1(ut.cheerDuck.top * vScale),
    duckW,
    duckH,
  );

  const confirmLabel = state.unlockConfirmLabel ?? "收下";
  const btnW = round1(ut.confirmBtn.width * uScale);
  const btnH = round1(ut.confirmBtn.height * s);
  const confirmBtnRect = makeLayoutRect(
    centerX - btnW / 2,
    stageRect.top + round1(ut.confirmBtn.top * vScale),
    btnW,
    btnH,
  );
  const btnFont = Math.max(18, Math.round(ut.confirmBtn.fontSize * s));
  const btnSw = round1(ut.confirmBtn.strokeW * s);
  const confirmTextBox = measureStrokeTextBox(confirmLabel, btnFont, btnSw, fontMetrics);
  const confirmTextRect = centerRectInHost(
    confirmBtnRect,
    confirmTextBox.width,
    confirmTextBox.height,
  );

  textHosts.push(
    {
      id: "unlock.title",
      view: "unlock",
      text: titleText,
      textRect: titleRect,
      hostRect: stageRect,
      fontSize: titleFont,
      strokeW: titleSw,
      outerExtraStrokeW: titleOuterExtra,
    },
    {
      id: "unlock.plate",
      view: "unlock",
      text: itemLabel,
      textRect: plateTextRect,
      hostRect: plateRect,
      fontSize: plateFont,
      strokeW: plateSw,
      outerExtraStrokeW: 0,
    },
    {
      id: "unlock.confirmBtn",
      view: "unlock",
      text: confirmLabel,
      textRect: confirmTextRect,
      hostRect: confirmBtnRect,
      fontSize: btnFont,
      strokeW: btnSw,
      outerExtraStrokeW: 0,
    },
  );

  const inCapsuleBand =
    titleRect.bottom > capsuleRect.top - 16 &&
    titleRect.top < capsuleRect.bottom + 16 &&
    titleRect.left < capsuleRect.left;
  const contentRight = inCapsuleBand ? titleRect.right : stageRect.left;

  return {
    titleText,
    titleTextBox,
    titleRect,
    raysRect,
    heroItemRect,
    sparkles,
    plateWrapRect,
    plateRect,
    leftRibbonRect,
    rightRibbonRect,
    itemLabel,
    plateTextBox,
    plateTextRect,
    cheerDuckRect,
    confirmLabel,
    confirmBtnRect,
    confirmTextBox,
    confirmTextRect,
    capsuleGapPx: round1(capsuleRect.left - contentRight),
  };
}

export function computeCozyLayout(
  viewport: ViewportSize,
  capsuleRect: LayoutRect,
  state: CozyLayoutInput,
  fontMetrics: FontMetricsTable,
): CozyLayoutRects {
  const { stageRect, isDesktopWide, uScale, vScale, scaleS, bgOffX, bgOffY } =
    computeStageAndBackground(viewport);
  const textHosts: MeasuredTextHostItem[] = [];

  const bgRect = makeLayoutRect(
    stageRect.left + bgOffX,
    stageRect.top + bgOffY,
    COZY_TOKENS.shopSource.refWidth * scaleS,
    COZY_TOKENS.shopSource.refHeight * scaleS,
  );
  const openSpec = COZY_TOKENS.shopSource.openSign;
  const openAnchorX = stageRect.left + openSpec.srcX * scaleS + bgOffX;
  const openAnchorY = stageRect.top + openSpec.srcY * scaleS + bgOffY;
  const openSign = {
    rect: makeLayoutRect(
      openAnchorX - openSpec.w / 2,
      openAnchorY - openSpec.h / 2,
      openSpec.w,
      openSpec.h,
    ),
    anchorX: openAnchorX,
    anchorY: openAnchorY,
    matrix: openSpec.matrix,
  };

  const duckFaces = computeDuckFaceRects(stageRect, scaleS, bgOffX, bgOffY);
  const shopLevel = state.shopLevel ?? COZY_TOKENS.prototypeBenchmark.shopLevel;
  const coinsLabel = state.coinsLabel ?? COZY_TOKENS.prototypeBenchmark.coinsLabel;
  const gemsLabel = state.sugarGemsLabel ?? String(COZY_TOKENS.prototypeBenchmark.sugarGems);

  const hud = buildShopHudLayout(
    stageRect,
    capsuleRect,
    shopLevel,
    coinsLabel,
    gemsLabel,
    fontMetrics,
    textHosts,
  );
  const entries = buildShopEntriesLayout(stageRect, hud, uScale, vScale, fontMetrics, textHosts);
  const { dock, play } = buildShopBottomLayout(stageRect, uScale, vScale, fontMetrics, textHosts);
  const shelfTags = buildShelfTagsLayout(
    stageRect,
    scaleS,
    bgOffX,
    bgOffY,
    vScale,
    entries.containerRect,
    fontMetrics,
    textHosts,
  );

  const shop: ShopViewLayout = {
    bgRect,
    openSign,
    duckFaces,
    shelfTags,
    hud,
    entries,
    dock,
    play,
  };
  const upgrade = buildUpgradeViewLayout(
    stageRect,
    duckFaces.shopkeeper,
    uScale,
    vScale,
    state,
    fontMetrics,
    textHosts,
  );
  const match3 = buildMatch3ViewLayout(
    stageRect,
    capsuleRect,
    uScale,
    vScale,
    state,
    fontMetrics,
    textHosts,
  );
  const unlock = buildUnlockViewLayout(
    stageRect,
    capsuleRect,
    uScale,
    vScale,
    state,
    fontMetrics,
    textHosts,
  );

  return {
    viewport,
    stageRect,
    capsuleRect,
    isDesktopWide,
    uScale,
    vScale,
    scaleS,
    bgOffX,
    bgOffY,
    shop,
    upgrade,
    match3,
    unlock,
    textHosts,
  };
}
