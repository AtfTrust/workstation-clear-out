import type { CatPoseId, ItemId } from "../configs/types";
import { ALL_ITEM_IDS } from "../configs/types";

export interface ImageLike {
  src: string;
  readonly width: number;
  readonly height: number;
  readonly complete?: boolean;
  onload: (() => void) | null;
  onerror: (() => void) | null;
}

export interface SpriteRect {
  readonly sx: number;
  readonly sy: number;
  readonly sw: number;
  readonly sh: number;
}

export interface ArtRegistry {
  readonly deskBg: ImageLike | null;
  readonly homeBg: ImageLike | null;
  readonly itemsAtlas: ImageLike | null;
  readonly catAtlas: ImageLike | null;
  isDeskBgReady(): boolean;
  isHomeBgReady(): boolean;
  isItemsReady(): boolean;
  isCatReady(): boolean;
}

interface InlineAssetGlobal {
  readonly __WCO_INLINE_IMAGES__?: Readonly<Record<string, string>>;
}

const ITEM_INDEX_MAP: ReadonlyMap<ItemId, number> = new Map(
  ALL_ITEM_IDS.map((id, idx) => [id, idx]),
);

const CAT_POSE_INDEX: Readonly<Record<CatPoseId, number>> = {
  paw: 0,
  sleeping: 1,
  curious: 2,
  happy: 3,
};

export function getItemSpriteRect(itemId: ItemId, atlasWidth = 640, atlasHeight = 480): SpriteRect {
  const index = ITEM_INDEX_MAP.get(itemId) ?? 0;
  const col = index % 4;
  const row = Math.trunc(index / 4);
  const sw = Math.floor(atlasWidth / 4);
  const sh = Math.floor(atlasHeight / 3);
  return { sx: col * sw, sy: row * sh, sw, sh };
}

export function getCatSpriteRect(pose: CatPoseId, atlasWidth = 440, atlasHeight = 440): SpriteRect {
  const index = CAT_POSE_INDEX[pose];
  const col = index % 2;
  const row = Math.trunc(index / 2);
  const sw = Math.floor(atlasWidth / 2);
  const sh = Math.floor(atlasHeight / 2);
  return { sx: col * sw, sy: row * sh, sw, sh };
}

export function loadArtRegistry(imageFactory: () => ImageLike, basePath = "images"): ArtRegistry {
  let deskReady = false;
  let homeReady = false;
  let itemsReady = false;
  let catReady = false;
  const inlineMap = (globalThis as unknown as InlineAssetGlobal).__WCO_INLINE_IMAGES__;

  const loadOne = (file: string, onDone: () => void): ImageLike => {
    const img = imageFactory();
    img.onload = onDone;
    img.onerror = () => {};
    img.src = inlineMap?.[file] ?? `${basePath}/${file}`;
    return img;
  };

  const deskBg = loadOne("desk_bg.jpg", () => {
    deskReady = true;
  });
  const homeBg = loadOne("home_bg.jpg", () => {
    homeReady = true;
  });
  const itemsAtlas = loadOne("items_atlas.png", () => {
    itemsReady = true;
  });
  const catAtlas = loadOne("cat_atlas.png", () => {
    catReady = true;
  });

  return {
    deskBg,
    homeBg,
    itemsAtlas,
    catAtlas,
    isDeskBgReady: () => (deskReady || deskBg.complete === true) && deskBg.width > 0,
    isHomeBgReady: () => (homeReady || homeBg.complete === true) && homeBg.width > 0,
    isItemsReady: () => (itemsReady || itemsAtlas.complete === true) && itemsAtlas.width > 0,
    isCatReady: () => (catReady || catAtlas.complete === true) && catAtlas.width > 0,
  };
}
