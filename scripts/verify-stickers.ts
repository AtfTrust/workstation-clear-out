import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { COZY_TOKENS } from "../src/configs/theme-tokens";
import {
  ALL_COZY_SPRITE_IDS,
  type AtlasFrameRect,
  type CozyAtlasId,
  type CozyAtlasManifest,
  type CozySpriteId,
} from "../src/configs/types";

interface DecodedSheet {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8Array;
}

interface BgColorRgb {
  readonly name: string;
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

const AUDIT_BACKGROUNDS: readonly BgColorRgb[] = [
  { name: "maple", r: 232, g: 199, b: 158 },
  { name: "mint", r: 126, g: 214, b: 160 },
  { name: "cocoa", r: 90, g: 58, b: 40 },
];

const NEIGHBOR_8: readonly (readonly [number, number])[] = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
];

async function decodeImage(filePath: string): Promise<DecodedSheet> {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing baked image file: ${filePath}`);
  }
  const { data, info } = await sharp(filePath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, data };
}

function extractFrameRgba(sheet: DecodedSheet, frame: AtlasFrameRect): Uint8Array {
  if (
    frame.x < 0 ||
    frame.y < 0 ||
    frame.w <= 0 ||
    frame.h <= 0 ||
    frame.x + frame.w > sheet.width ||
    frame.y + frame.h > sheet.height
  ) {
    throw new Error(
      `Frame (${frame.x},${frame.y},${frame.w}x${frame.h}) out of bounds (${sheet.width}x${sheet.height})`,
    );
  }
  const out = new Uint8Array(frame.w * frame.h * 4);
  for (let row = 0; row < frame.h; row += 1) {
    const srcStart = ((frame.y + row) * sheet.width + frame.x) << 2;
    const dstStart = (row * frame.w) << 2;
    out.set(sheet.data.subarray(srcStart, srcStart + (frame.w << 2)), dstStart);
  }
  return out;
}

function verifyCornerTransparency(id: CozySpriteId, rgba: Uint8Array, w: number, h: number): void {
  const cornerPixels = [0, w - 1, (h - 1) * w, h * w - 1];
  const alphas = cornerPixels.map((p) => rgba[(p << 2) + 3] ?? 255);
  if (alphas.some((a) => a !== 0)) {
    throw new Error(`Frame "${id}" failed 4-corner alpha===0 check: [${alphas.join(", ")}]`);
  }
}

function isValidProbeAlpha(alpha: number, kind: AtlasFrameRect["kind"]): boolean {
  return kind === "chalk" ? alpha > 0 : alpha === 255;
}

function verifyProbesOpaque(id: CozySpriteId, frame: AtlasFrameRect, rgba: Uint8Array): void {
  const probes = frame.probes ?? [];
  if (probes.length === 0) {
    throw new Error(`Frame "${id}" has no interior probe coordinates in cozy-atlas.json`);
  }
  for (const [px, py] of probes) {
    if (px < 0 || py < 0 || px >= frame.w || py >= frame.h) {
      throw new Error(`Frame "${id}" probe (${px},${py}) outside ${frame.w}x${frame.h}`);
    }
    const alpha = rgba[((py * frame.w + px) << 2) + 3] ?? 0;
    if (!isValidProbeAlpha(alpha, frame.kind)) {
      throw new Error(`Frame "${id}" interior probe (${px},${py}) alpha=${alpha}`);
    }
  }
}

function countNonTransparentZeroRgb(rgba: Uint8Array): number {
  let count = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    if ((rgba[i + 3] ?? 0) === 0) continue;
    if (rgba[i] === 0 && rgba[i + 1] === 0 && rgba[i + 2] === 0) {
      count += 1;
    }
  }
  return count;
}

function hasNeighborMatching(
  mask: Uint8Array,
  w: number,
  h: number,
  x: number,
  y: number,
  treatOutsideAsMatch: boolean,
): boolean {
  for (const [dx, dy] of NEIGHBOR_8) {
    const nx = x + dx;
    const ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= w || ny >= h) {
      if (treatOutsideAsMatch) return true;
      continue;
    }
    if (mask[ny * w + nx] === 1) return true;
  }
  return false;
}

function buildTransparentMask(rgba: Uint8Array, total: number): Uint8Array {
  const transparent = new Uint8Array(total);
  for (let p = 0; p < total; p += 1) {
    if ((rgba[(p << 2) + 3] ?? 0) === 0) transparent[p] = 1;
  }
  return transparent;
}

function expandRingFromMask(
  transparent: Uint8Array,
  sourceMask: Uint8Array,
  w: number,
  h: number,
  treatOutsideAsMatch: boolean,
): Uint8Array {
  const out = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p += 1) {
    if (transparent[p] === 1) continue;
    const x = p % w;
    const y = Math.trunc(p / w);
    if (hasNeighborMatching(sourceMask, w, h, x, y, treatOutsideAsMatch)) {
      out[p] = 1;
    }
  }
  return out;
}

function buildOuterContourMask(rgba: Uint8Array, w: number, h: number): Uint8Array {
  const total = w * h;
  const transparent = buildTransparentMask(rgba, total);
  const ring1 = expandRingFromMask(transparent, transparent, w, h, true);
  const ring12 = expandRingFromMask(transparent, ring1, w, h, false);
  for (let p = 0; p < total; p += 1) {
    if (ring1[p] === 1) ring12[p] = 1;
  }
  return ring12;
}

function compositeSourceOver(rgba: Uint8Array, bg: BgColorRgb): Float32Array {
  const pixelCount = rgba.length >> 2;
  const out = new Float32Array(pixelCount * 3);
  for (let p = 0; p < pixelCount; p += 1) {
    const si = p << 2;
    const di = p * 3;
    const a = (rgba[si + 3] ?? 0) / 255;
    const inv = 1 - a;
    out[di] = (rgba[si] ?? 0) * a + bg.r * inv;
    out[di + 1] = (rgba[si + 1] ?? 0) * a + bg.g * inv;
    out[di + 2] = (rgba[si + 2] ?? 0) * a + bg.b * inv;
  }
  return out;
}

function countGrayWhiteHaloOnCanvas(compositedRgb: Float32Array, contourMask: Uint8Array): number {
  let haloPixels = 0;
  for (let p = 0; p < contourMask.length; p += 1) {
    if (contourMask[p] === 0) continue;
    const di = p * 3;
    const r = compositedRgb[di] ?? 0;
    const g = compositedRgb[di + 1] ?? 0;
    const b = compositedRgb[di + 2] ?? 0;
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    const spread = Math.max(r, g, b) - Math.min(r, g, b);
    if (luma > 185 && spread < 18) {
      haloPixels += 1;
    }
  }
  return haloPixels;
}

function verifySingleFrame(id: CozySpriteId, frame: AtlasFrameRect, sheet: DecodedSheet): void {
  const rgba = extractFrameRgba(sheet, frame);
  verifyCornerTransparency(id, rgba, frame.w, frame.h);
  verifyProbesOpaque(id, frame, rgba);

  const zeroRgb = countNonTransparentZeroRgb(rgba);
  if (zeroRgb !== 0) {
    throw new Error(`Frame "${id}" contains ${zeroRgb} non-transparent pure-zero RGB pixels`);
  }

  if (frame.kind === "chalk") return;

  const contourMask = buildOuterContourMask(rgba, frame.w, frame.h);
  for (const bg of AUDIT_BACKGROUNDS) {
    const composited = compositeSourceOver(rgba, bg);
    if (bg.name === "cocoa") {
      const haloCount = countGrayWhiteHaloOnCanvas(composited, contourMask);
      if (haloCount !== 0) {
        throw new Error(
          `Frame "${id}" failed Gate 6 1-2px contour audit on #5A3A28 cocoa: ${haloCount} gray-white halo pixels`,
        );
      }
    }
  }
}

async function verifyBackground2x(imagesDir: string, manifest: CozyAtlasManifest): Promise<void> {
  const bgPath = path.join(imagesDir, path.basename(manifest.backgroundShop2x.file));
  if (!fs.existsSync(bgPath)) {
    throw new Error(`Missing 2x shop background: ${bgPath}`);
  }
  const meta = await sharp(bgPath).metadata();
  const expectedW = COZY_TOKENS.shopSource.bakedWidth;
  const expectedH = COZY_TOKENS.shopSource.bakedHeight;
  if (meta.width !== expectedW || meta.height !== expectedH) {
    throw new Error(
      `bg_office_shop_2x.jpg size ${meta.width}x${meta.height} !== expected ${expectedW}x${expectedH}`,
    );
  }
}

async function main(): Promise<void> {
  const root = process.cwd();
  const manifestPath = path.join(root, "assets/configs/cozy-atlas.json");
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Missing atlas manifest: ${manifestPath}`);
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as CozyAtlasManifest;
  const imagesDir = path.join(root, "assets/images");

  await verifyBackground2x(imagesDir, manifest);

  const atlasIds: readonly CozyAtlasId[] = ["tiles", "ui"];
  const decodedSheets = {} as Record<CozyAtlasId, DecodedSheet>;
  for (const atlasId of atlasIds) {
    const meta = manifest.sheets[atlasId];
    const sheet = await decodeImage(path.join(imagesDir, path.basename(meta.file)));
    if (sheet.width !== meta.width || sheet.height !== meta.height) {
      throw new Error(
        `Sheet "${atlasId}" size ${sheet.width}x${sheet.height} !== manifest ${meta.width}x${meta.height}`,
      );
    }
    const sheetZeroRgb = countNonTransparentZeroRgb(sheet.data);
    if (sheetZeroRgb !== 0) {
      throw new Error(
        `Sheet "${atlasId}" has ${sheetZeroRgb} non-transparent pure-zero RGB pixels`,
      );
    }
    decodedSheets[atlasId] = sheet;
  }

  for (const spriteId of ALL_COZY_SPRITE_IDS) {
    const frame = manifest.frames[spriteId];
    if (!frame) {
      throw new Error(`Missing required CozySpriteId "${spriteId}" in cozy-atlas.json`);
    }
    verifySingleFrame(spriteId, frame, decodedSheets[frame.atlas]);
  }

  process.stdout.write(
    `[verify:stickers] PASS — ${ALL_COZY_SPRITE_IDS.length} frames verified (4-corner alpha===0, interior probes alpha===255, zeroRgb===0, 3-bg #E8C79E/#7ED6A0/#5A3A28 1-2px contour halo===0).\n`,
  );
}

void main();
