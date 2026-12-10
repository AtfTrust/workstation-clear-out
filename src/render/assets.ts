import { COZY_TOKENS } from "../configs/theme-tokens";
import type { CozyAtlasManifest, CozySpriteId } from "../configs/types";

export interface ImageLike {
  src: string;
  readonly width: number;
  readonly height: number;
  readonly naturalWidth?: number;
  readonly naturalHeight?: number;
  readonly complete?: boolean;
  onload: (() => void) | null;
  onerror: (() => void) | null;
}

export interface CozyArtRegistry {
  readonly shopBg2x: ImageLike | null;
  readonly tilesAtlas: ImageLike | null;
  readonly uiAtlas: ImageLike | null;
  readonly manifest: CozyAtlasManifest | null;
  isShopBgReady(): boolean;
  isTilesReady(): boolean;
  isUiReady(): boolean;
  isAllReady(): boolean;
}

export type ArtRegistry = CozyArtRegistry;

interface InlineAssetGlobal {
  readonly __WCO_INLINE_IMAGES__?: Readonly<Record<string, string>>;
}

export interface PreloadedArtSources {
  readonly shopBg2x: ImageLike | null;
  readonly tilesAtlas: ImageLike | null;
  readonly uiAtlas: ImageLike | null;
  readonly manifest: CozyAtlasManifest | null;
}

export interface DrawCozySpriteOptions {
  readonly contain?: boolean;
  readonly shadowOffsetY?: number;
  readonly shadowColor?: string;
  readonly alpha?: number;
}

export function getImageWidth(img: ImageLike | null): number {
  if (!img) return 0;
  return img.naturalWidth && img.naturalWidth > 0 ? img.naturalWidth : img.width;
}

export function getImageHeight(img: ImageLike | null): number {
  if (!img) return 0;
  return img.naturalHeight && img.naturalHeight > 0 ? img.naturalHeight : img.height;
}

function isImageUsable(img: ImageLike | null, loadedFlag: boolean): boolean {
  if (!img) return false;
  const ready = loadedFlag || img.complete !== false;
  return ready && getImageWidth(img) > 0 && getImageHeight(img) > 0;
}

export function createPreloadedArtRegistry(sources: PreloadedArtSources): CozyArtRegistry {
  return {
    shopBg2x: sources.shopBg2x,
    tilesAtlas: sources.tilesAtlas,
    uiAtlas: sources.uiAtlas,
    manifest: sources.manifest,
    isShopBgReady: () => isImageUsable(sources.shopBg2x, true),
    isTilesReady: () => isImageUsable(sources.tilesAtlas, true),
    isUiReady: () => isImageUsable(sources.uiAtlas, true),
    isAllReady: () =>
      isImageUsable(sources.shopBg2x, true) &&
      isImageUsable(sources.tilesAtlas, true) &&
      isImageUsable(sources.uiAtlas, true),
  };
}

export function loadArtRegistry(
  imageFactory: () => ImageLike,
  manifest: CozyAtlasManifest | null = null,
  basePath = "images",
): CozyArtRegistry {
  let shopBgLoaded = false;
  let tilesLoaded = false;
  let uiLoaded = false;
  const inlineMap = (globalThis as unknown as InlineAssetGlobal).__WCO_INLINE_IMAGES__;

  const loadOne = (file: string, onDone: () => void): ImageLike => {
    const img = imageFactory();
    img.onload = onDone;
    img.onerror = () => {};
    img.src = inlineMap?.[file] ?? `${basePath}/${file}`;
    return img;
  };

  const bgFile = manifest?.backgroundShop2x.file ?? "bg_office_shop_2x.jpg";
  const tilesFile = manifest?.sheets.tiles.file ?? "cozy_tiles_atlas.png";
  const uiFile = manifest?.sheets.ui.file ?? "cozy_ui_atlas.png";

  const shopBg2x = loadOne(bgFile, () => {
    shopBgLoaded = true;
  });
  const tilesAtlas = loadOne(tilesFile, () => {
    tilesLoaded = true;
  });
  const uiAtlas = loadOne(uiFile, () => {
    uiLoaded = true;
  });

  return {
    shopBg2x,
    tilesAtlas,
    uiAtlas,
    manifest,
    isShopBgReady: () => isImageUsable(shopBg2x, shopBgLoaded),
    isTilesReady: () => isImageUsable(tilesAtlas, tilesLoaded),
    isUiReady: () => isImageUsable(uiAtlas, uiLoaded),
    isAllReady: () =>
      isImageUsable(shopBg2x, shopBgLoaded) &&
      isImageUsable(tilesAtlas, tilesLoaded) &&
      isImageUsable(uiAtlas, uiLoaded),
  };
}

export function getCozySpriteHeightForWidth(
  manifest: CozyAtlasManifest | null | undefined,
  spriteId: CozySpriteId,
  targetWidth: number,
  fallbackHeightRatio = 0.897,
): number {
  const frame = manifest?.frames[spriteId];
  if (!frame || frame.w <= 0) {
    return targetWidth * fallbackHeightRatio;
  }
  return targetWidth * (frame.h / frame.w);
}

export function getCozySpriteWidthForHeight(
  manifest: CozyAtlasManifest | null | undefined,
  spriteId: CozySpriteId,
  targetHeight: number,
  fallbackWidthRatio = 0.65,
): number {
  const frame = manifest?.frames[spriteId];
  if (!frame || frame.h <= 0) {
    return targetHeight * fallbackWidthRatio;
  }
  return targetHeight * (frame.w / frame.h);
}

function resolveAtlasSheet(
  art: CozyArtRegistry,
  atlasId: "tiles" | "ui",
): { readonly sheet: ImageLike | null; readonly ready: boolean } {
  if (atlasId === "tiles") {
    return { sheet: art.tilesAtlas, ready: art.isTilesReady() };
  }
  return { sheet: art.uiAtlas, ready: art.isUiReady() };
}

function computeTargetBox(
  sw: number,
  sh: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  contain: boolean,
): { readonly tx: number; readonly ty: number; readonly tw: number; readonly th: number } {
  if (!contain || sw <= 0 || sh <= 0) {
    return { tx: dx, ty: dy, tw: dw, th: dh };
  }
  const scale = Math.min(dw / sw, dh / sh);
  const tw = sw * scale;
  const th = sh * scale;
  return {
    tx: dx + (dw - tw) / 2,
    ty: dy + (dh - th) / 2,
    tw,
    th,
  };
}

function applySpriteEffects(
  ctx: CanvasRenderingContext2D,
  opts: DrawCozySpriteOptions | undefined,
): boolean {
  if (!opts) return false;
  let mutated = false;
  if (opts.alpha !== undefined && opts.alpha < 1) {
    ctx.save();
    mutated = true;
    ctx.globalAlpha *= Math.max(0, opts.alpha);
  }
  if (opts.shadowOffsetY !== undefined && opts.shadowOffsetY !== 0) {
    if (!mutated) {
      ctx.save();
      mutated = true;
    }
    const m = ctx.getTransform();
    const scaleY = Math.hypot(m.c, m.d) || 1;
    ctx.shadowColor = opts.shadowColor ?? COZY_TOKENS.colors.cocoaDropShadow;
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = opts.shadowOffsetY * scaleY;
  }
  return mutated;
}

export function drawCozySprite(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  manifest: CozyAtlasManifest | null | undefined,
  spriteId: CozySpriteId,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  opts?: DrawCozySpriteOptions,
): boolean {
  const activeManifest = manifest ?? art.manifest;
  const frame = activeManifest?.frames[spriteId];
  if (!frame || dw <= 0 || dh <= 0) return false;

  const { sheet, ready } = resolveAtlasSheet(art, frame.atlas);
  if (!ready || !sheet) return false;

  const box = computeTargetBox(frame.w, frame.h, dx, dy, dw, dh, opts?.contain !== false);
  const saved = applySpriteEffects(ctx, opts);
  ctx.drawImage(
    sheet as unknown as CanvasImageSource,
    frame.x,
    frame.y,
    frame.w,
    frame.h,
    box.tx,
    box.ty,
    box.tw,
    box.th,
  );
  if (saved) ctx.restore();
  return true;
}
