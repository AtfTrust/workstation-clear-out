/**
 * Studio-Grade Cozy Patisserie Asset Baker (`@napi-rs/canvas` + `sharp`):
 * 1. Extracts all 32 studio hand-illustrated French pastries from the 4x4 sheets
 *    (BFS flood-fill white background removal + smooth alpha edge feathering + tight trim),
 *    and mounts all 60 pastries onto warm cozy ivory porcelain tiles (`pastries-atlas.webp`).
 * 2. Packs ALL hand-drawn `sunny-cat` bakery furniture & sunlit park/pond/tree PNGs
 *    into `stations-atlas.webp` (excluding ugly AC units / traffic signs / trash bins).
 * 3. Packs ALL 10 hand-drawn `sunny-cat` cat staff & patron PNGs into `characters-atlas.webp`.
 * 4. Bakes warm sunlit honey-maple plank board & cozy cream surfaces (`materialUrls`).
 */
import fs from "node:fs";
import path from "node:path";
import { type Canvas, createCanvas, loadImage, type SKRSContext2D } from "@napi-rs/canvas";
import sharp from "sharp";
import { PASTRIES } from "../src/configs";
import type { AtlasFrameRect, GeneratedAssetManifest, PastryDef } from "../src/contracts/types";

const ROOT = process.cwd();
const RAW_DIR = path.join(ROOT, "subapps/jysjd-patisserie/raw-assets");
const SUNNY_DIR = path.join(RAW_DIR, "sunny-cat");
const SHEETS_DIR = path.join(RAW_DIR, "pastry-sheets");
const OUT_DIR = path.join(ROOT, "web-subapps/jysjd-patisserie/assets/generated");

const CELL_W = 192;
const CELL_H = 200;

/** Maps each of the 60 PastryIds (1..60) to one of the 32 illustrated cells (0..31). */
const PASTRY_ID_TO_ART_INDEX: readonly number[] = [
  // 1..5 Viennoiserie
  0, 1, 2, 0, 3,
  // 6..10 Macarons & Petits Fours
  4, 5, 6, 7, 28,
  // 11..15 Espresso & Salon Infusions
  20, 21, 22, 23, 24,
  // 16..20 Tartelettes
  8, 9, 10, 8, 11,
  // 21..25 Eclairs & Choux
  12, 13, 14, 13, 15,
  // 26..30 Entremets
  16, 17, 18, 19, 18,
  // 31..35 Chocolaterie
  25, 17, 12, 25, 30,
  // 36..40 Fruit Tisanes
  26, 26, 21, 21, 24,
  // 41..45 Kyoto Wagashi
  27, 27, 28, 17, 6,
  // 46..50 Savory Bites
  29, 13, 0, 1, 16,
  // 51..55 Glacerie Parfaits
  30, 26, 11, 20, 30,
  // 56..60 Maison Gift Tins
  31, 31, 31, 31, 31,
];

function roundedRect(
  ctx: SKRSContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Flood-fills near-white outer background pixels of a sliced pastry cell to transparent
 * while preserving white highlights/cream inside the pastry's warm cocoa outline!
 */
async function sliceAndCutoutSheet(sheetPath: string): Promise<Buffer[]> {
  const meta = await sharp(sheetPath).metadata();
  const sw = meta.width ?? 1024;
  const sh = meta.height ?? 1024;
  const cellW = Math.floor(sw / 4);
  const cellH = Math.floor(sh / 4);
  const results: Buffer[] = [];

  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const { data, info } = await sharp(sheetPath)
        .extract({ left: col * cellW, top: row * cellH, width: cellW, height: cellH })
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });

      const w = info.width;
      const h = info.height;
      const visited = new Uint8Array(w * h);
      const queue = new Int32Array(w * h);
      let head = 0;
      let tail = 0;

      const isBg = (idx4: number): boolean => {
        const r = data[idx4]!;
        const g = data[idx4 + 1]!;
        const b = data[idx4 + 2]!;
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        return lum > 236 && sat < 22;
      };

      const push = (x: number, y: number) => {
        const p = y * w + x;
        if (visited[p]) return;
        if (!isBg(p * 4)) return;
        visited[p] = 1;
        queue[tail++] = p;
      };

      for (let x = 0; x < w; x += 1) {
        push(x, 0);
        push(x, h - 1);
      }
      for (let y = 0; y < h; y += 1) {
        push(0, y);
        push(w - 1, y);
      }

      while (head < tail) {
        const p = queue[head++]!;
        const x = p % w;
        const y = (p - x) / w;
        data[p * 4 + 3] = 0;
        if (x > 0) push(x - 1, y);
        if (x + 1 < w) push(x + 1, y);
        if (y > 0) push(x, y - 1);
        if (y + 1 < h) push(x, y + 1);
      }

      // Softly feather 1px rim pixels touching transparent background to prevent white fringe
      let minX = w;
      let minY = h;
      let maxX = 0;
      let maxY = 0;
      for (let y = 1; y < h - 1; y += 1) {
        for (let x = 1; x < w - 1; x += 1) {
          const p = y * w + x;
          const i4 = p * 4;
          if (data[i4 + 3] === 0) continue;
          const touchesBg =
            data[(p - 1) * 4 + 3] === 0 ||
            data[(p + 1) * 4 + 3] === 0 ||
            data[(p - w) * 4 + 3] === 0 ||
            data[(p + w) * 4 + 3] === 0;
          if (touchesBg) {
            const lum = (data[i4]! + data[i4 + 1]! + data[i4 + 2]!) / 3;
            if (lum > 210) {
              data[i4 + 3] = Math.round(data[i4 + 3]! * 0.35);
            }
          }
          if (data[i4 + 3]! > 25) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      const pad = 4;
      const cx0 = Math.max(0, minX - pad);
      const cy0 = Math.max(0, minY - pad);
      const cw = Math.max(16, Math.min(w - cx0, maxX - minX + 1 + pad * 2));
      const ch = Math.max(16, Math.min(h - cy0, maxY - minY + 1 + pad * 2));

      const png = await sharp(data, { raw: { width: w, height: h, channels: 4 } })
        .extract({ left: cx0, top: cy0, width: cw, height: ch })
        .png()
        .toBuffer();
      results.push(png);
    }
  }
  return results;
}

/** Draws the cozy ivory bone-china tile plinth matching `v2_match3@3x.png` & `cozy-cream-minigame-ui`. */
function drawCozyPorcelainTile(ctx: SKRSContext2D, ox: number, oy: number): void {
  ctx.save();
  ctx.translate(ox, oy);

  // Cozy warm-oat 3D bottom lip (#D9C2A7) with warm cocoa (#5A3A28) outline
  roundedRect(ctx, 8, 20, CELL_W - 16, CELL_H - 26, 36);
  ctx.fillStyle = "#D9C2A7";
  ctx.fill();
  ctx.strokeStyle = "#5A3A28";
  ctx.lineWidth = 4.5;
  ctx.stroke();

  // Ivory porcelain top face (#FFFDF8 -> #F8EFE1)
  const grad = ctx.createLinearGradient(0, 8, 0, CELL_H - 18);
  grad.addColorStop(0, "#FFFFFF");
  grad.addColorStop(0.65, "#FFFDF8");
  grad.addColorStop(1, "#F6ECDC");
  roundedRect(ctx, 8, 8, CELL_W - 16, CELL_H - 32, 36);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = "#5A3A28";
  ctx.lineWidth = 4.5;
  ctx.stroke();

  // Warm inner milk highlight rim
  roundedRect(ctx, 14, 14, CELL_W - 28, CELL_H - 44, 30);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Soft warm oval cushion shadow under pastry
  ctx.beginPath();
  ctx.ellipse(CELL_W / 2, CELL_H / 2 + 34, 48, 12, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(107, 74, 53, 0.12)";
  ctx.fill();

  ctx.restore();
}

function drawHallmarkPip(ctx: SKRSContext2D, p: PastryDef, ox: number, oy: number): void {
  ctx.save();
  ctx.translate(ox + CELL_W - 34, oy + 34);
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fillStyle = "#FFF9EE";
  ctx.fill();
  ctx.strokeStyle = "#B89068";
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.fillStyle = p.hallmarkColorHex;
  ctx.font = "bold 17px serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(p.hallmarkSymbol, 0, 1);
  ctx.restore();
}

async function saveWebp(canvas: Canvas, outPath: string, quality = 86): Promise<void> {
  const pngBuf = canvas.toBuffer("image/png");
  await sharp(pngBuf).webp({ quality, effort: 5 }).toFile(outPath);
}

/** Shelf-packs an array of named PNG files into a single clean WebP sprite atlas. */
async function packPngDirToAtlas(
  entries: readonly { key: string; filePath: string; maxDim: number; anchorX: number; anchorY: number }[],
  outWebpPath: string,
  maxAtlasWidth: number,
  quality = 86,
): Promise<{ width: number; height: number; frames: Record<string, AtlasFrameRect> }> {
  const prepared: {
    key: string;
    buf: Buffer;
    w: number;
    h: number;
    anchorX: number;
    anchorY: number;
  }[] = [];

  for (const e of entries) {
    if (!fs.existsSync(e.filePath)) continue;
    const resized = await sharp(e.filePath)
      .resize({ width: e.maxDim, height: e.maxDim, fit: "inside", withoutEnlargement: true })
      .png()
      .toBuffer({ resolveWithObject: true });
    prepared.push({
      key: e.key,
      buf: resized.data,
      w: resized.info.width,
      h: resized.info.height,
      anchorX: e.anchorX,
      anchorY: e.anchorY,
    });
  }

  // Sort tallest first for tight shelf packing
  prepared.sort((a, b) => b.h - a.h);
  const pad = 4;
  let curX = pad;
  let curY = pad;
  let rowH = 0;
  let atlasW = 0;
  const placements: { item: (typeof prepared)[number]; x: number; y: number }[] = [];

  for (const item of prepared) {
    if (curX + item.w + pad > maxAtlasWidth && curX > pad) {
      curX = pad;
      curY += rowH + pad;
      rowH = 0;
    }
    placements.push({ item, x: curX, y: curY });
    curX += item.w + pad;
    atlasW = Math.max(atlasW, curX);
    rowH = Math.max(rowH, item.h);
  }
  const atlasH = curY + rowH + pad;

  const canvas = createCanvas(Math.max(16, atlasW), Math.max(16, atlasH));
  const ctx = canvas.getContext("2d");
  const frames: Record<string, AtlasFrameRect> = {};

  for (const pl of placements) {
    const img = await loadImage(pl.item.buf);
    ctx.drawImage(img, pl.x, pl.y, pl.item.w, pl.item.h);
    frames[pl.item.key] = {
      x: pl.x,
      y: pl.y,
      w: pl.item.w,
      h: pl.item.h,
      anchorX: pl.item.anchorX,
      anchorY: pl.item.anchorY,
    };
  }

  await saveWebp(canvas, outWebpPath, quality);
  return { width: canvas.width, height: canvas.height, frames };
}

async function bakeCozyMaterials(): Promise<GeneratedAssetManifest["materialUrls"]> {
  // 1. Warm Honey-Maple Vertical Plank Board (`cozy-cream-minigame-ui` spec!)
  const board = createCanvas(256, 256);
  const bc = board.getContext("2d");
  bc.fillStyle = "#F3DEC0";
  bc.fillRect(0, 0, 256, 256);
  const plankW = 64;
  for (let i = 0; i < 4; i += 1) {
    const x = i * plankW;
    bc.fillStyle = i % 2 === 0 ? "#F5E2C6" : "#EED6B4";
    bc.fillRect(x, 0, plankW, 256);
    // Gentle warm woodgrain curves
    bc.strokeStyle = "rgba(196, 154, 108, 0.20)";
    bc.lineWidth = 1.5;
    for (let g = 0; g < 3; g += 1) {
      bc.beginPath();
      bc.moveTo(x + 14 + g * 18, 0);
      bc.bezierCurveTo(x + 18 + g * 18, 85, x + 10 + g * 18, 170, x + 14 + g * 18, 256);
      bc.stroke();
    }
    // Plank seam groove + warm edge highlight
    bc.fillStyle = "rgba(184, 137, 88, 0.36)";
    bc.fillRect(x + plankW - 2, 0, 1.5, 256);
    bc.fillStyle = "rgba(255, 252, 245, 0.45)";
    bc.fillRect(x + plankW - 0.5, 0, 1, 256);
  }
  await saveWebp(board, path.join(OUT_DIR, "marble-calacatta.webp"), 88);

  // 2. Warm Honey Maple Trim
  const brass = createCanvas(128, 128);
  const brc = brass.getContext("2d");
  const bg = brc.createLinearGradient(0, 0, 128, 128);
  bg.addColorStop(0, "#FFE496");
  bg.addColorStop(0.5, "#F2C058");
  bg.addColorStop(1, "#D89A34");
  brc.fillStyle = bg;
  brc.fillRect(0, 0, 128, 128);
  await saveWebp(brass, path.join(OUT_DIR, "brass-brushed.webp"), 86);

  // 3. Cream Polka-Dot Paper
  const linen = createCanvas(128, 128);
  const lc = linen.getContext("2d");
  lc.fillStyle = "#FFF7EA";
  lc.fillRect(0, 0, 128, 128);
  lc.fillStyle = "rgba(229, 213, 190, 0.48)";
  for (let y = 8; y < 128; y += 16) {
    for (let x = 8; x < 128; x += 16) {
      lc.beginPath();
      lc.arc(x + ((y / 16) % 2) * 8, y, 2.2, 0, Math.PI * 2);
      lc.fill();
    }
  }
  await saveWebp(linen, path.join(OUT_DIR, "linen-folio.webp"), 86);

  // 4. Sunlit Pastel Park Grass Lawn (#B7DB83 / #CBE89E — matching `patisserie-storefront-hud.png`)
  const grass = createCanvas(256, 256);
  const gc = grass.getContext("2d");
  gc.fillStyle = "#B9DC86";
  gc.fillRect(0, 0, 256, 256);
  // Soft sunlit grass tufts & warm speckles
  for (let i = 0; i < 42; i += 1) {
    const gx = (i * 59) % 244 + 6;
    const gy = (i * 97) % 244 + 6;
    gc.fillStyle = i % 2 === 0 ? "rgba(213, 238, 168, 0.55)" : "rgba(155, 196, 102, 0.42)";
    gc.beginPath();
    gc.ellipse(gx, gy, 10 + (i % 6), 4.5, 0, 0, Math.PI * 2);
    gc.fill();
  }
  await saveWebp(grass, path.join(OUT_DIR, "cobblestone-salon.webp"), 86);

  return {
    marbleCalacatta: "./assets/generated/marble-calacatta.webp",
    brassBrushed: "./assets/generated/brass-brushed.webp",
    linenFolio: "./assets/generated/linen-folio.webp",
    cobblestoneSalon: "./assets/generated/cobblestone-salon.webp",
  };
}

async function main(): Promise<void> {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  // 1. Slice & cut out all 32 studio-illustrated French pastries from Sheet 1 & Sheet 2
  const sheet1Path = path.join(SHEETS_DIR, "sheet1.jpg");
  const sheet2Path = path.join(SHEETS_DIR, "sheet2.jpg");
  const cutouts1 = await sliceAndCutoutSheet(sheet1Path);
  const cutouts2 = await sliceAndCutoutSheet(sheet2Path);
  const allCutouts = [...cutouts1, ...cutouts2];
  const cutoutImgs = await Promise.all(allCutouts.map((buf) => loadImage(buf)));

  // Bake 60 Pastry Tiles (10 x 6 = 1920x1200)
  const pCols = 10;
  const pRows = 6;
  const pCanvas = createCanvas(pCols * CELL_W, pRows * CELL_H);
  const pCtx = pCanvas.getContext("2d");
  const pastryFrames: Record<string, AtlasFrameRect> = {};

  PASTRIES.forEach((p, idx) => {
    const col = idx % pCols;
    const row = Math.floor(idx / pCols);
    const ox = col * CELL_W;
    const oy = row * CELL_H;
    drawCozyPorcelainTile(pCtx, ox, oy);

    const artIdx = PASTRY_ID_TO_ART_INDEX[idx] ?? idx % cutoutImgs.length;
    const img = cutoutImgs[artIdx]!;
    const maxArt = 132;
    const scale = Math.min(maxArt / img.width, maxArt / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    pCtx.drawImage(img, ox + (CELL_W - dw) / 2, oy + (CELL_H - 12 - dh) / 2, dw, dh);
    drawHallmarkPip(pCtx, p, ox, oy);

    pastryFrames[p.atlasFrame] = { x: ox, y: oy, w: CELL_W, h: CELL_H, anchorX: 0.5, anchorY: 0.5 };
  });
  await saveWebp(pCanvas, path.join(OUT_DIR, "pastries-atlas.webp"), 82);

  // 2. Pack ALL clean hand-drawn `sunny-cat` furniture + garden/pond/tree sprites into `stations-atlas.webp`
  const stationEntries: { key: string; filePath: string; maxDim: number; anchorX: number; anchorY: number }[] = [];
  const furnitureDir = path.join(SUNNY_DIR, "furniture");
  for (const file of fs.readdirSync(furnitureDir).sort()) {
    if (!file.endsWith(".png")) continue;
    const base = file.replace(/\.png$/, "");
    stationEntries.push({
      key: `sc_${base}`,
      filePath: path.join(furnitureDir, file),
      maxDim: 256,
      anchorX: 0.5,
      anchorY: 0.72,
    });
  }
  // Clean lush outdoor & park props (NO ac_unit, NO street_sign, NO bins_trio, NO rooftops!)
  const parkKeep: readonly { sub: "outdoor" | "park"; name: string; maxDim: number }[] = [
    { sub: "outdoor", name: "pond_bridge_koi", maxDim: 340 },
    { sub: "outdoor", name: "ul_flower_planter", maxDim: 220 },
    { sub: "outdoor", name: "ul_corner_bakery_florist", maxDim: 240 },
    { sub: "outdoor", name: "edge_canopy_cluster", maxDim: 180 },
    { sub: "park", name: "tree_osmanthus", maxDim: 230 },
    { sub: "park", name: "tree_twin_cloud", maxDim: 210 },
    { sub: "park", name: "tree_green", maxDim: 150 },
    { sub: "park", name: "tree_autumn", maxDim: 150 },
    { sub: "park", name: "bush_green", maxDim: 110 },
    { sub: "park", name: "hedge_block", maxDim: 100 },
    { sub: "park", name: "park_bench", maxDim: 120 },
    { sub: "park", name: "wood_fence", maxDim: 110 },
  ];
  for (const item of parkKeep) {
    stationEntries.push({
      key: `sc_${item.name}`,
      filePath: path.join(SUNNY_DIR, item.sub, `${item.name}.png`),
      maxDim: item.maxDim,
      anchorX: 0.5,
      anchorY: 0.78,
    });
  }
  const stationAtlas = await packPngDirToAtlas(
    stationEntries,
    path.join(OUT_DIR, "stations-atlas.webp"),
    1600,
    80,
  );

  // 3. Pack ALL 10 hand-drawn `sunny-cat` cat staff & patrons into `characters-atlas.webp`
  const charDir = path.join(SUNNY_DIR, "characters");
  const charEntries = fs
    .readdirSync(charDir)
    .filter((f) => f.endsWith(".png"))
    .sort()
    .map((file) => ({
      key: `sc_${file.replace(/\.png$/, "")}`,
      filePath: path.join(charDir, file),
      maxDim: 180,
      anchorX: 0.5,
      anchorY: 0.88,
    }));
  const characterAtlas = await packPngDirToAtlas(
    charEntries,
    path.join(OUT_DIR, "characters-atlas.webp"),
    1024,
    88,
  );

  // 4. Bake Cozy Materials
  const materialUrls = await bakeCozyMaterials();

  const manifest: GeneratedAssetManifest = {
    version: 1,
    fontUrl: "./assets/packed/jysjd-rounded.ttf",
    pastryAtlas: {
      imageUrl: "./assets/generated/pastries-atlas.webp",
      width: pCols * CELL_W,
      height: pRows * CELL_H,
      frames: pastryFrames,
    },
    obstacleAtlas: { imageUrl: "", width: 0, height: 0, frames: {} },
    stationAtlas: {
      imageUrl: "./assets/generated/stations-atlas.webp",
      width: stationAtlas.width,
      height: stationAtlas.height,
      frames: stationAtlas.frames,
    },
    characterAtlas: {
      imageUrl: "./assets/generated/characters-atlas.webp",
      width: characterAtlas.width,
      height: characterAtlas.height,
      frames: characterAtlas.frames,
    },
    materialUrls,
  };

  fs.writeFileSync(
    path.join(OUT_DIR, "assets-manifest.json"),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );

  const pKb = (fs.statSync(path.join(OUT_DIR, "pastries-atlas.webp")).size / 1024).toFixed(1);
  const sKb = (fs.statSync(path.join(OUT_DIR, "stations-atlas.webp")).size / 1024).toFixed(1);
  const cKb = (fs.statSync(path.join(OUT_DIR, "characters-atlas.webp")).size / 1024).toFixed(1);
  process.stdout.write(
    `[bake-pastry-atlas] PASS — 60 illustrated pastries (${pKb} KB) + ${Object.keys(stationAtlas.frames).length} sunny-cat furniture/park sprites (${sKb} KB) + ${Object.keys(characterAtlas.frames).length} hand-drawn cat characters (${cKb} KB).\n`,
  );
}

void main();
