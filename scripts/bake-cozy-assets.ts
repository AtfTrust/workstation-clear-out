import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import sharp from "sharp";
import { COZY_TOKENS } from "../src/configs/theme-tokens";
import type {
  AtlasFrameKind,
  AtlasFrameRect,
  CozyAtlasId,
  CozyAtlasManifest,
  CozySpriteId,
} from "../src/configs/types";

interface RawRgbaImage {
  readonly data: Uint8Array;
  readonly width: number;
  readonly height: number;
}

interface CutoutSpec {
  readonly id: CozySpriteId;
  readonly atlas: CozyAtlasId;
  readonly kind: AtlasFrameKind;
  readonly sx: number;
  readonly sy: number;
  readonly sw: number;
  readonly sh: number;
  readonly alphaKeyWhiteBg: boolean;
  readonly trimToAlpha: boolean;
  readonly sourceProbes?: readonly (readonly [number, number])[];
  readonly holes?: readonly (readonly [number, number])[];
}

interface ExtractedSprite {
  readonly id: CozySpriteId;
  readonly atlas: CozyAtlasId;
  readonly kind: AtlasFrameKind;
  readonly width: number;
  readonly height: number;
  readonly rgba: Buffer;
  readonly probes: readonly (readonly [number, number])[];
}

interface PlacedSprite extends ExtractedSprite {
  readonly x: number;
  readonly y: number;
}

const COCOA_RGB = [90, 58, 40] as const;
const COCOA_LUMA = 0.299 * 90 + 0.587 * 58 + 0.114 * 40;
const ATLAS_GUTTER = 4;
const DEFAULT_BRAIN_QA_PATH =
  "/Users/lifemm/.gemini/antigravity/brain/416cde86-229f-46b0-9191-0fb466f55096/sticker_qa_3bg.png";

function isWhiteBgPixel(r: number, g: number, b: number): boolean {
  const mn = Math.min(r, g, b);
  const mx = Math.max(r, g, b);
  return (r > 238 && g > 238 && b > 238) || (mn > 222 && mx - mn < 16);
}

function hasTransparentCardinalNeighbor(
  d: Uint8Array,
  w: number,
  h: number,
  x: number,
  y: number,
  i: number,
): boolean {
  return (
    (x > 0 && d[i - 1] === 0) ||
    (x < w - 1 && d[i + 7] === 0) ||
    (y > 0 && d[i - (w << 2) + 3] === 0) ||
    (y < h - 1 && d[i + (w << 2) + 3] === 0)
  );
}

function enqueueIfUnseen(seen: Uint8Array, q: Int32Array, tail: number, idx: number): number {
  if (seen[idx]) return tail;
  seen[idx] = 1;
  q[tail] = idx;
  return tail + 1;
}

function expandCardinalFlood(
  seen: Uint8Array,
  q: Int32Array,
  tail: number,
  p: number,
  w: number,
  h: number,
): number {
  const x = p % w;
  let nextTail = tail;
  if (x > 0) nextTail = enqueueIfUnseen(seen, q, nextTail, p - 1);
  if (x < w - 1) nextTail = enqueueIfUnseen(seen, q, nextTail, p + 1);
  if (p >= w) nextTail = enqueueIfUnseen(seen, q, nextTail, p - w);
  if (p < w * (h - 1)) nextTail = enqueueIfUnseen(seen, q, nextTail, p + w);
  return nextTail;
}

function seedFloodQueue(
  w: number,
  h: number,
  seeds: readonly (readonly [number, number])[],
  seen: Uint8Array,
  q: Int32Array,
): number {
  let tail = 0;
  for (const [x, y] of seeds) {
    if (x >= 0 && y >= 0 && x < w && y < h) {
      tail = enqueueIfUnseen(seen, q, tail, y * w + x);
    }
  }
  return tail;
}

function floodClearWhiteBg(
  d: Uint8Array,
  w: number,
  h: number,
  seeds: readonly (readonly [number, number])[],
  seen: Uint8Array,
): void {
  const q = new Int32Array(w * h);
  let head = 0;
  let tail = seedFloodQueue(w, h, seeds, seen, q);
  while (head < tail) {
    const p = q[head] ?? 0;
    head += 1;
    const i = p << 2;
    if (!isWhiteBgPixel(d[i] ?? 0, d[i + 1] ?? 0, d[i + 2] ?? 0)) continue;
    d[i + 3] = 0;
    tail = expandCardinalFlood(seen, q, tail, p, w, h);
  }
}

function isRelaxEdgePixel(d: Uint8Array, w: number, h: number, p: number): boolean {
  const i = p << 2;
  if (d[i + 3] === 0) return false;
  const x = p % w;
  const y = Math.trunc(p / w);
  if (!hasTransparentCardinalNeighbor(d, w, h, x, y, i)) return false;
  const mn = Math.min(d[i] ?? 0, d[i + 1] ?? 0, d[i + 2] ?? 0);
  const mx = Math.max(d[i] ?? 0, d[i + 1] ?? 0, d[i + 2] ?? 0);
  return mn > 212 && mx - mn < 30;
}

function collectRelaxTargets(d: Uint8Array, w: number, h: number): number[] {
  const targets: number[] = [];
  const total = w * h;
  for (let p = 0; p < total; p += 1) {
    if (isRelaxEdgePixel(d, w, h, p)) targets.push(p << 2);
  }
  return targets;
}

function relaxWhiteRing(d: Uint8Array, w: number, h: number, depth: number): void {
  for (let pass = 0; pass < depth; pass += 1) {
    const kill = collectRelaxTargets(d, w, h);
    if (kill.length === 0) return;
    for (const i of kill) {
      d[i + 3] = 0;
    }
  }
}

function applyCocoaFeatherEdit(d: Uint8Array, i: number, alphaRatio: number): void {
  if (alphaRatio >= 0.92) return;
  if (alphaRatio < 0.05) {
    d[i + 3] = 0;
    return;
  }
  for (let c = 0; c < 3; c += 1) {
    const srcC = d[i + c] ?? 0;
    const unmixed = (srcC - (1 - alphaRatio) * 255) / alphaRatio;
    const blended = (COCOA_RGB[c] ?? 0) * 0.55 + unmixed * 0.45;
    d[i + c] = Math.round(Math.max(0, Math.min(255, blended)));
  }
  d[i + 3] = Math.round(alphaRatio * 255);
}

function computeFeatherEditRatio(d: Uint8Array, w: number, h: number, p: number): number | null {
  const i = p << 2;
  if (d[i + 3] === 0) return null;
  const x = p % w;
  const y = Math.trunc(p / w);
  if (!hasTransparentCardinalNeighbor(d, w, h, x, y, i)) return null;
  const luma = 0.299 * (d[i] ?? 0) + 0.587 * (d[i + 1] ?? 0) + 0.114 * (d[i + 2] ?? 0);
  return Math.max(0, Math.min(1, (255 - luma) / (255 - COCOA_LUMA)));
}

function featherCocoaEdge(d: Uint8Array, w: number, h: number): void {
  const edits: number[] = [];
  const total = w * h;
  for (let p = 0; p < total; p += 1) {
    const ratio = computeFeatherEditRatio(d, w, h, p);
    if (ratio !== null) edits.push(p << 2, ratio);
  }
  for (let k = 0; k < edits.length; k += 2) {
    applyCocoaFeatherEdit(d, edits[k] ?? 0, edits[k + 1] ?? 1);
  }
}

function clampNonZeroRgb(d: Uint8Array): void {
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3] ?? 0;
    if (a === 0) {
      d[i] = 0;
      d[i + 1] = 0;
      d[i + 2] = 0;
    } else if (d[i] === 0 && d[i + 1] === 0 && d[i + 2] === 0) {
      d[i] = COCOA_RGB[0];
      d[i + 1] = COCOA_RGB[1];
      d[i + 2] = COCOA_RGB[2];
    }
  }
}

function computeAlphaBounds(
  d: Uint8Array,
  w: number,
  h: number,
): { readonly x0: number; readonly y0: number; readonly tw: number; readonly th: number } {
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  const total = w * h;
  for (let p = 0; p < total; p += 1) {
    if ((d[(p << 2) + 3] ?? 0) <= 8) continue;
    const x = p % w;
    const y = Math.trunc(p / w);
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  if (maxX < minX) return { x0: 0, y0: 0, tw: w, th: h };
  const x0 = Math.max(0, minX - 1);
  const y0 = Math.max(0, minY - 1);
  return {
    x0,
    y0,
    tw: Math.min(w, maxX + 2) - x0,
    th: Math.min(h, maxY + 2) - y0,
  };
}

function copyRgbaSubRect(
  src: Uint8Array,
  srcW: number,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
): Buffer {
  const out = Buffer.alloc(sw * sh * 4);
  for (let y = 0; y < sh; y += 1) {
    const srcStart = ((sy + y) * srcW + sx) << 2;
    const dstStart = (y * sw) << 2;
    out.set(src.subarray(srcStart, srcStart + (sw << 2)), dstStart);
  }
  return out;
}

function isDistinctOpaquePoint(
  rgba: Uint8Array,
  w: number,
  h: number,
  px: number,
  py: number,
  minAlpha: number,
  found: readonly (readonly [number, number])[],
): boolean {
  if (px < 2 || py < 2 || px >= w - 2 || py >= h - 2) return false;
  if ((rgba[((py * w + px) << 2) + 3] ?? 0) < minAlpha) return false;
  return !found.some(([fx, fy]) => Math.abs(fx - px) + Math.abs(fy - py) < 6);
}

function findOpaqueProbes(
  rgba: Uint8Array,
  w: number,
  h: number,
  minAlpha = 255,
): (readonly [number, number])[] {
  const cx = Math.floor(w / 2);
  const cy = Math.floor(h / 2);
  const found: (readonly [number, number])[] = [];
  const limit = Math.max(w, h);
  for (let r = 0; r < limit && found.length < 2; r += 1) {
    const candidates: readonly (readonly [number, number])[] = [
      [cx, cy],
      [cx + r, cy],
      [cx - r, cy],
      [cx, cy + r],
      [cx, cy - r],
    ];
    for (const [px, py] of candidates) {
      if (found.length < 2 && isDistinctOpaquePoint(rgba, w, h, px, py, minAlpha, found)) {
        found.push([px, py]);
      }
    }
  }
  return found;
}

function extractStickerFromImage(img: RawRgbaImage, spec: CutoutSpec): ExtractedSprite {
  const cell = copyRgbaSubRect(img.data, img.width, spec.sx, spec.sy, spec.sw, spec.sh);
  if (spec.alphaKeyWhiteBg) {
    const seen = new Uint8Array(spec.sw * spec.sh);
    floodClearWhiteBg(
      cell,
      spec.sw,
      spec.sh,
      [
        [0, 0],
        [spec.sw - 1, 0],
        [0, spec.sh - 1],
        [spec.sw - 1, spec.sh - 1],
      ],
      seen,
    );
    if (spec.holes && spec.holes.length > 0) {
      const localHoles = spec.holes.map(([hx, hy]) => [hx - spec.sx, hy - spec.sy] as const);
      floodClearWhiteBg(cell, spec.sw, spec.sh, localHoles, seen);
    }
    relaxWhiteRing(cell, spec.sw, spec.sh, 2);
    featherCocoaEdge(cell, spec.sw, spec.sh);
  }
  clampNonZeroRgb(cell);

  const bounds = spec.trimToAlpha
    ? computeAlphaBounds(cell, spec.sw, spec.sh)
    : { x0: 0, y0: 0, tw: spec.sw, th: spec.sh };
  const trimmed = copyRgbaSubRect(cell, spec.sw, bounds.x0, bounds.y0, bounds.tw, bounds.th);

  const mappedProbes = (spec.sourceProbes ?? [])
    .map(([px, py]) => [px - spec.sx - bounds.x0, py - spec.sy - bounds.y0] as const)
    .filter(
      ([lx, ly]) =>
        lx >= 0 &&
        ly >= 0 &&
        lx < bounds.tw &&
        ly < bounds.th &&
        trimmed[((ly * bounds.tw + lx) << 2) + 3] === 255,
    );
  const minProbeAlpha = spec.kind === "chalk" ? 180 : 255;
  const probes =
    mappedProbes.length > 0
      ? mappedProbes
      : findOpaqueProbes(trimmed, bounds.tw, bounds.th, minProbeAlpha);

  return {
    id: spec.id,
    atlas: spec.atlas,
    kind: spec.kind,
    width: bounds.tw,
    height: bounds.th,
    rgba: trimmed,
    probes,
  };
}

function writeAvatarRimPixel(rgba: Buffer, i: number, dist: number): void {
  const outerR = 78.5;
  const innerRimR = 73.5;
  if (dist > outerR + 0.6) {
    rgba[i] = 0;
    rgba[i + 1] = 0;
    rgba[i + 2] = 0;
    rgba[i + 3] = 0;
    return;
  }
  if (dist < innerRimR) return;
  const edgeAlpha = dist > outerR - 0.6 ? Math.max(0, outerR + 0.6 - dist) / 1.2 : 1;
  rgba[i] = COCOA_RGB[0];
  rgba[i + 1] = COCOA_RGB[1];
  rgba[i + 2] = COCOA_RGB[2];
  rgba[i + 3] = edgeAlpha < 0.12 ? 0 : Math.round(edgeAlpha * 255);
}

function applyCircularAvatarRim(rgba: Buffer, size: number): void {
  const center = (size - 1) / 2;
  const total = size * size;
  for (let p = 0; p < total; p += 1) {
    const x = p % size;
    const y = Math.trunc(p / size);
    writeAvatarRimPixel(rgba, p << 2, Math.hypot(x - center, y - center));
  }
}

async function buildAvatarDuckSprite(mascot: ExtractedSprite): Promise<ExtractedSprite> {
  const side = Math.round(mascot.width * 0.74);
  const top = Math.round(mascot.width * 0.03);
  const left = Math.max(0, Math.round(mascot.width / 2 - side / 2));
  const cropW = Math.min(side, mascot.width - left);
  const cropH = Math.min(side, mascot.height - top);

  const cropped = await sharp(mascot.rgba, {
    raw: { width: mascot.width, height: mascot.height, channels: 4 },
  })
    .extract({ left, top, width: cropW, height: cropH })
    .resize(160, 160, { fit: "fill", kernel: "lanczos3" })
    .ensureAlpha()
    .raw()
    .toBuffer();

  const buf = Buffer.from(cropped);
  applyCircularAvatarRim(buf, 160);
  clampNonZeroRgb(buf);

  return {
    id: "avatar_duck",
    atlas: "ui",
    kind: "avatar_crop",
    width: 160,
    height: 160,
    rgba: buf,
    probes: [
      [80, 80],
      [80, 44],
    ],
  };
}

async function loadRawImage(filePath: string): Promise<RawRgbaImage> {
  const { data, info } = await sharp(filePath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

function packShelfSprites(
  sprites: readonly ExtractedSprite[],
  targetWidth: number,
): { readonly width: number; readonly height: number; readonly placed: readonly PlacedSprite[] } {
  const sorted = [...sprites].sort((a, b) => b.height - a.height);
  let cursorX = ATLAS_GUTTER;
  let cursorY = ATLAS_GUTTER;
  let rowH = 0;
  let maxRight = 0;
  const placed: PlacedSprite[] = [];

  for (const sp of sorted) {
    if (cursorX + sp.width + ATLAS_GUTTER > targetWidth && cursorX > ATLAS_GUTTER) {
      cursorX = ATLAS_GUTTER;
      cursorY += rowH + ATLAS_GUTTER;
      rowH = 0;
    }
    placed.push({ ...sp, x: cursorX, y: cursorY });
    cursorX += sp.width + ATLAS_GUTTER;
    if (sp.height > rowH) rowH = sp.height;
    if (cursorX > maxRight) maxRight = cursorX;
  }

  return {
    width: Math.max(maxRight, 64),
    height: cursorY + rowH + ATLAS_GUTTER,
    placed,
  };
}

function blitPlacedSprites(
  placed: readonly PlacedSprite[],
  sheetW: number,
  sheetH: number,
): Buffer {
  const sheet = Buffer.alloc(sheetW * sheetH * 4);
  for (const sp of placed) {
    for (let y = 0; y < sp.height; y += 1) {
      const srcOff = (y * sp.width) << 2;
      const dstOff = ((sp.y + y) * sheetW + sp.x) << 2;
      sheet.set(sp.rgba.subarray(srcOff, srcOff + (sp.width << 2)), dstOff);
    }
  }
  return sheet;
}

function rewritePlteZeroEntries(out: Buffer, dataStart: number, dataEnd: number): void {
  for (let p = dataStart; p + 2 < dataEnd; p += 3) {
    if (out[p] === 0 && out[p + 1] === 0 && out[p + 2] === 0) {
      out[p] = COCOA_RGB[0];
      out[p + 1] = COCOA_RGB[1];
      out[p + 2] = COCOA_RGB[2];
    }
  }
}

function clampTrnsNearOpaqueEntries(out: Buffer, dataStart: number, dataEnd: number): void {
  for (let p = dataStart; p < dataEnd; p += 1) {
    if ((out[p] ?? 0) >= 250) {
      out[p] = 255;
    }
  }
}

function patchPngPaletteZeroRgb(pngBuf: Buffer): Buffer {
  const out = Buffer.from(pngBuf);
  let offset = 8;
  while (offset + 12 <= out.length) {
    const len = out.readUInt32BE(offset);
    const chunkType = out.toString("ascii", offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + len;
    if (dataEnd + 4 > out.length) break;
    if (chunkType === "PLTE") {
      rewritePlteZeroEntries(out, dataStart, dataEnd);
      out.writeUInt32BE(zlib.crc32(out.subarray(offset + 4, dataEnd)) >>> 0, dataEnd);
    } else if (chunkType === "tRNS") {
      clampTrnsNearOpaqueEntries(out, dataStart, dataEnd);
      out.writeUInt32BE(zlib.crc32(out.subarray(offset + 4, dataEnd)) >>> 0, dataEnd);
    }
    offset = dataEnd + 4;
  }
  return out;
}

async function writeCleanAtlasPng(
  rgba: Buffer,
  width: number,
  height: number,
  outPath: string,
  pngQuality: number,
): Promise<void> {
  const quantizedBuf = await sharp(rgba, {
    raw: { width, height, channels: 4 },
  })
    .png({
      palette: true,
      colors: 256,
      quality: pngQuality,
      effort: 10,
      compressionLevel: 9,
      adaptiveFiltering: false,
      dither: 0,
    })
    .toBuffer();

  const patchedBuf = patchPngPaletteZeroRgb(quantizedBuf);
  fs.writeFileSync(outPath, patchedBuf);
}

async function renderQaContactSheet(
  sprites: readonly ExtractedSprite[],
  outPaths: readonly string[],
): Promise<void> {
  const cols = 5;
  const rows = Math.ceil(sprites.length / cols);
  const swatchSize = 132;
  const cardW = swatchSize * 3 + 24;
  const cardH = swatchSize + 44;
  const pad = 24;
  const sheetW = pad * 2 + cols * cardW + (cols - 1) * 16;
  const sheetH = pad * 2 + rows * cardH + (rows - 1) * 16;

  const bgSwatches = [
    COZY_TOKENS.colors.maple,
    COZY_TOKENS.colors.mint,
    COZY_TOKENS.colors.cocoaStroke,
  ] as const;

  const cardSvgs: string[] = [];
  const overlays: sharp.OverlayOptions[] = [];

  for (let idx = 0; idx < sprites.length; idx += 1) {
    const sp = sprites[idx];
    if (!sp) continue;
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cx = pad + col * (cardW + 16);
    const cy = pad + row * (cardH + 16);

    cardSvgs.push(
      `<rect x="${cx}" y="${cy}" width="${cardW}" height="${cardH}" rx="16" fill="#FCF9F2" stroke="#DFCBB5" stroke-width="2"/>`,
      `<text x="${cx + 12}" y="${cy + 23}" font-family="monospace" font-size="14" font-weight="700" fill="#5A3A28">${sp.id} (${sp.width}x${sp.height})</text>`,
    );

    const fitBox = swatchSize - 16;
    const resized = await sharp(sp.rgba, {
      raw: { width: sp.width, height: sp.height, channels: 4 },
    })
      .resize(fitBox, fitBox, { fit: "inside", kernel: "lanczos3" })
      .png()
      .toBuffer({ resolveWithObject: true });

    for (let b = 0; b < bgSwatches.length; b += 1) {
      const sx = cx + 8 + b * (swatchSize + 4);
      const sy = cy + 32;
      cardSvgs.push(
        `<rect x="${sx}" y="${sy}" width="${swatchSize}" height="${swatchSize}" rx="12" fill="${bgSwatches[b]}"/>`,
      );
      overlays.push({
        input: resized.data,
        left: sx + Math.round((swatchSize - resized.info.width) / 2),
        top: sy + Math.round((swatchSize - resized.info.height) / 2),
      });
    }
  }

  const baseSvg = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${sheetW}" height="${sheetH}" viewBox="0 0 ${sheetW} ${sheetH}">
      <rect width="${sheetW}" height="${sheetH}" fill="#F7F1E5"/>
      ${cardSvgs.join("\n")}
    </svg>`,
  );

  const finalPng = await sharp(baseSvg).composite(overlays).png({ compressionLevel: 9 }).toBuffer();

  for (const target of outPaths) {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, finalPng);
  }
}

function buildCoreTileSpecs(imgW: number, imgH: number): CutoutSpec[] {
  const cx = (c: number): number => Math.round((c * imgW) / 3);
  const cy = (r: number): number => Math.round((r * imgH) / 2);
  const defs: ReadonlyArray<{
    readonly id: CozySpriteId;
    readonly probes: readonly (readonly [number, number])[];
    readonly holes?: readonly (readonly [number, number])[];
  }> = [
    { id: "cloud_milktea", probes: [[190, 330]] },
    { id: "warm_bento", probes: [[420, 300]] },
    { id: "gulu_water", probes: [[835, 300]] },
    { id: "star_cake", probes: [[200, 760]] },
    { id: "crisp_snack", probes: [[510, 760]] },
    {
      id: "duck_badge",
      probes: [
        [877, 800],
        [770, 760],
      ],
      holes: [
        [777, 624],
        [914, 642],
      ],
    },
  ];
  return defs.map((d, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const base: CutoutSpec = {
      id: d.id,
      atlas: "tiles",
      kind: "sticker",
      sx: cx(col),
      sy: cy(row),
      sw: cx(col + 1) - cx(col),
      sh: cy(row + 1) - cy(row),
      alphaKeyWhiteBg: true,
      trimToAlpha: true,
      sourceProbes: d.probes,
      ...(d.holes ? { holes: d.holes } : {}),
    };
    return base;
  });
}

function buildExpandedTileSpecs(): CutoutSpec[] {
  const ids: readonly CozySpriteId[] = [
    "pearl_latte",
    "lemon_tea",
    "mint_soda",
    "rice_ball",
    "egg_sandwich",
    "curry_box",
    "milk_pudding",
    "cream_puff",
    "honey_waffle",
    "cheese_cookie",
    "seaweed_roll",
    "sugar_cube",
  ];
  return ids.map((id, idx) => ({
    id,
    atlas: "tiles",
    kind: "sticker",
    sx: (idx % 4) * 342,
    sy: Math.floor(idx / 4) * 342,
    sw: 342,
    sh: 342,
    alphaKeyWhiteBg: false,
    trimToAlpha: true,
  }));
}

function buildFacility2x2Specs(half: number): CutoutSpec[] {
  return [
    {
      id: "facility_teabar",
      atlas: "ui",
      kind: "sticker",
      sx: 0,
      sy: 0,
      sw: half,
      sh: half,
      alphaKeyWhiteBg: true,
      trimToAlpha: true,
      sourceProbes: [
        [350, 325],
        [230, 320],
      ],
    },
    {
      id: "facility_bento",
      atlas: "ui",
      kind: "sticker",
      sx: half,
      sy: 0,
      sw: half,
      sh: half,
      alphaKeyWhiteBg: true,
      trimToAlpha: true,
      sourceProbes: [
        [708, 185],
        [760, 400],
      ],
    },
    {
      id: "facility_water",
      atlas: "ui",
      kind: "sticker",
      sx: 0,
      sy: half,
      sw: half,
      sh: half,
      alphaKeyWhiteBg: true,
      trimToAlpha: true,
      sourceProbes: [
        [262, 640],
        [300, 850],
      ],
    },
    {
      id: "unlock_ribbon_milktea",
      atlas: "ui",
      kind: "sticker",
      sx: half,
      sy: half,
      sw: half,
      sh: half,
      alphaKeyWhiteBg: true,
      trimToAlpha: true,
      sourceProbes: [
        [760, 690],
        [745, 850],
      ],
    },
  ];
}

function buildSupplementalSpecs(): CutoutSpec[] {
  const defs: ReadonlyArray<{ readonly id: CozySpriteId; readonly atlas: CozyAtlasId }> = [
    { id: "facility_cooler", atlas: "ui" },
    { id: "facility_dessert", atlas: "ui" },
    { id: "facility_snack", atlas: "ui" },
    { id: "napping_duck", atlas: "tiles" },
    { id: "cream_lid", atlas: "tiles" },
  ];
  return defs.map((d, idx) => ({
    id: d.id,
    atlas: d.atlas,
    kind: "sticker",
    sx: (idx % 3) * 512,
    sy: Math.floor(idx / 3) * 512,
    sw: 512,
    sh: 512,
    alphaKeyWhiteBg: false,
    trimToAlpha: true,
  }));
}

async function bakeBackground2x(previewAssetsDir: string, imagesOutDir: string): Promise<void> {
  const srcBg = path.join(previewAssetsDir, "bg_office_shop.png");
  const outBg = path.join(imagesOutDir, "bg_office_shop_2x.jpg");
  await sharp(srcBg)
    .resize(COZY_TOKENS.shopSource.bakedWidth, COZY_TOKENS.shopSource.bakedHeight, {
      kernel: "lanczos3",
    })
    .sharpen({ sigma: 0.85, m1: 0.35, m2: 1.4 })
    .jpeg({ mozjpeg: true, quality: 78 })
    .toFile(outBg);
}

async function collectAllSprites(
  previewAssetsDir: string,
  rawStickersDir: string,
): Promise<ExtractedSprite[]> {
  const [facImg, coreTilesImg, mascotImg, expTilesImg, suppImg, openImg] = await Promise.all([
    loadRawImage(path.join(previewAssetsDir, "facilities_2x2.png")),
    loadRawImage(path.join(previewAssetsDir, "match_tiles_3x2.png")),
    loadRawImage(path.join(previewAssetsDir, "mascot_mint_duck.png")),
    loadRawImage(path.join(rawStickersDir, "expanded_tiles_4x3.png")),
    loadRawImage(path.join(rawStickersDir, "supplemental_ui_3x2.png")),
    loadRawImage(path.join(rawStickersDir, "open_chalk.png")),
  ]);

  const sprites: ExtractedSprite[] = [];
  for (const spec of buildCoreTileSpecs(coreTilesImg.width, coreTilesImg.height)) {
    sprites.push(extractStickerFromImage(coreTilesImg, spec));
  }
  for (const spec of buildExpandedTileSpecs()) {
    sprites.push(extractStickerFromImage(expTilesImg, spec));
  }
  for (const spec of buildFacility2x2Specs(Math.floor(facImg.width / 2))) {
    sprites.push(extractStickerFromImage(facImg, spec));
  }
  for (const spec of buildSupplementalSpecs()) {
    sprites.push(extractStickerFromImage(suppImg, spec));
  }

  const mascot = extractStickerFromImage(mascotImg, {
    id: "mascot_peek_duck",
    atlas: "ui",
    kind: "sticker",
    sx: 0,
    sy: 0,
    sw: mascotImg.width,
    sh: mascotImg.height,
    alphaKeyWhiteBg: true,
    trimToAlpha: true,
    sourceProbes: [
      [512, 700],
      [512, 470],
      [240, 790],
    ],
  });
  sprites.push(mascot);
  sprites.push(await buildAvatarDuckSprite(mascot));

  const openSprite = extractStickerFromImage(openImg, {
    id: "open_chalk",
    atlas: "ui",
    kind: "chalk",
    sx: 0,
    sy: 0,
    sw: COZY_TOKENS.shopSource.openSign.bakedW,
    sh: COZY_TOKENS.shopSource.openSign.bakedH,
    alphaKeyWhiteBg: false,
    trimToAlpha: false,
  });
  sprites.push(openSprite);
  return sprites;
}

async function main(): Promise<void> {
  const root = process.cwd();
  const previewAssetsDir = path.join(root, "example/cloud-duck-teashop/design-preview/assets");
  const rawStickersDir = path.join(root, "assets/raw-stickers");
  const imagesOutDir = path.join(root, "assets/images");
  const configsOutDir = path.join(root, "assets/configs");

  fs.mkdirSync(imagesOutDir, { recursive: true });
  fs.mkdirSync(configsOutDir, { recursive: true });

  await bakeBackground2x(previewAssetsDir, imagesOutDir);
  const allSprites = await collectAllSprites(previewAssetsDir, rawStickersDir);

  const tilePacked = packShelfSprites(
    allSprites.filter((s) => s.atlas === "tiles"),
    1120,
  );
  const uiPacked = packShelfSprites(
    allSprites.filter((s) => s.atlas === "ui"),
    1200,
  );

  const tilesOutPath = path.join(imagesOutDir, "cozy_tiles_atlas.png");
  const uiOutPath = path.join(imagesOutDir, "cozy_ui_atlas.png");

  await writeCleanAtlasPng(
    blitPlacedSprites(tilePacked.placed, tilePacked.width, tilePacked.height),
    tilePacked.width,
    tilePacked.height,
    tilesOutPath,
    54,
  );
  await writeCleanAtlasPng(
    blitPlacedSprites(uiPacked.placed, uiPacked.width, uiPacked.height),
    uiPacked.width,
    uiPacked.height,
    uiOutPath,
    68,
  );

  const framesRecord = {} as Record<CozySpriteId, AtlasFrameRect>;
  for (const p of [...tilePacked.placed, ...uiPacked.placed]) {
    framesRecord[p.id] = {
      atlas: p.atlas,
      x: p.x,
      y: p.y,
      w: p.width,
      h: p.height,
      kind: p.kind,
      probes: p.probes,
    };
  }

  const manifest: CozyAtlasManifest = {
    version: 4,
    backgroundShop2x: {
      file: "bg_office_shop_2x.jpg",
      width: COZY_TOKENS.shopSource.bakedWidth,
      height: COZY_TOKENS.shopSource.bakedHeight,
    },
    sheets: {
      tiles: { file: "cozy_tiles_atlas.png", width: tilePacked.width, height: tilePacked.height },
      ui: { file: "cozy_ui_atlas.png", width: uiPacked.width, height: uiPacked.height },
    },
    frames: framesRecord,
  };

  const manifestPath = path.join(configsOutDir, "cozy-atlas.json");
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  const biomeBin = path.join(root, "node_modules/@biomejs/biome/bin/biome");
  if (fs.existsSync(biomeBin)) {
    execFileSync(process.execPath, [biomeBin, "format", "--write", manifestPath], {
      stdio: "ignore",
    });
  }

  const qaTargets = [path.join(root, "build/qa/sticker_qa_3bg.png")];
  const brainDir = path.dirname(DEFAULT_BRAIN_QA_PATH);
  if (fs.existsSync(brainDir)) {
    qaTargets.push(DEFAULT_BRAIN_QA_PATH);
  }
  await renderQaContactSheet(allSprites, qaTargets);

  const bgKb = (fs.statSync(path.join(imagesOutDir, "bg_office_shop_2x.jpg")).size / 1024).toFixed(
    1,
  );
  const tilesKb = (fs.statSync(tilesOutPath).size / 1024).toFixed(1);
  const uiKb = (fs.statSync(uiOutPath).size / 1024).toFixed(1);
  const totalKb = (Number(bgKb) + Number(tilesKb) + Number(uiKb)).toFixed(1);

  process.stdout.write(
    `[assets:bake] PASS — bg_office_shop_2x.jpg=${bgKb} KB, cozy_tiles_atlas.png=${tilesKb} KB (${tilePacked.width}x${tilePacked.height}), cozy_ui_atlas.png=${uiKb} KB (${uiPacked.width}x${uiPacked.height}), total=${totalKb} KB (${allSprites.length} frames).\n`,
  );
}

void main();
