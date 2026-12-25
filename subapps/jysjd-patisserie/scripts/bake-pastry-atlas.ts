/**
 * Offline Belle Époque Bakery Asset Baker (`@napi-rs/canvas` + `sharp`):
 * - Bakes 60 high-craft French pastries on sculpted Limoges porcelain plinths (`pastries-atlas.webp`)
 * - Bakes 24 stations x 3 visual ranks (`stations-atlas.webp`)
 * - Bakes Calacatta marble, brushed brass, linen folio, and Parisian limestone textures
 * - Emits `web-subapps/jysjd-patisserie/assets/generated/assets-manifest.json`
 */
import fs from "node:fs";
import path from "node:path";
import { type Canvas, createCanvas, type SKRSContext2D } from "@napi-rs/canvas";
import sharp from "sharp";
import { PASTRIES, STATIONS } from "../src/configs";
import type {
  AtlasFrameRect,
  GeneratedAssetManifest,
  PastryDef,
  StationDef,
} from "../src/contracts/types";

const OUT_DIR = path.resolve(process.cwd(), "web-subapps/jysjd-patisserie/assets/generated");
const CELL_W = 192;
const CELL_H = 200;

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

function drawPorcelainPlinth(ctx: SKRSContext2D, ox: number, oy: number): void {
  ctx.save();
  ctx.translate(ox, oy);
  // Extruded porcelain bottom lip
  roundedRect(ctx, 10, 22, CELL_W - 20, CELL_H - 28, 34);
  ctx.fillStyle = "#D8C8B4";
  ctx.fill();
  ctx.strokeStyle = "#8C6F52";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Ivory porcelain top face
  const grad = ctx.createLinearGradient(0, 10, 0, CELL_H - 18);
  grad.addColorStop(0, "#FFFDF9");
  grad.addColorStop(0.7, "#F9F1E4");
  grad.addColorStop(1, "#EFE3D0");
  roundedRect(ctx, 10, 10, CELL_W - 20, CELL_H - 32, 34);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = "#C89B3C";
  ctx.lineWidth = 3.2;
  ctx.stroke();

  // Inner embossed gold fillet
  roundedRect(ctx, 18, 18, CELL_W - 36, CELL_H - 48, 26);
  ctx.strokeStyle = "rgba(200, 155, 60, 0.36)";
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Specular upper-left ivory highlight
  ctx.beginPath();
  ctx.ellipse(54, 34, 34, 9, -0.25, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
  ctx.fill();
  ctx.restore();
}

function drawPastryArt(ctx: SKRSContext2D, p: PastryDef, ox: number, oy: number): void {
  ctx.save();
  ctx.translate(ox + CELL_W / 2, oy + CELL_H / 2 - 4);
  const ink = "#2B1A12";
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4.2;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // Soft contact shadow under pastry on porcelain
  ctx.beginPath();
  ctx.ellipse(0, 34, 46, 12, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(43, 26, 18, 0.16)";
  ctx.fill();

  const fill = p.primaryColorHex;
  const acc = p.accentColorHex;

  switch (p.silhouette) {
    case "crescent": {
      ctx.beginPath();
      ctx.moveTo(-54, 24);
      ctx.bezierCurveTo(-50, -34, 50, -34, 54, 24);
      ctx.bezierCurveTo(36, 10, 26, 12, 18, 22);
      ctx.bezierCurveTo(10, -2, -10, -2, -18, 22);
      ctx.bezierCurveTo(-26, 12, -36, 10, -54, 24);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-22, -18);
      ctx.quadraticCurveTo(-26, 4, -18, 20);
      ctx.moveTo(22, -18);
      ctx.quadraticCurveTo(26, 4, 18, 20);
      ctx.strokeStyle = acc;
      ctx.lineWidth = 3.5;
      ctx.stroke();
      break;
    }
    case "rosette_round": {
      // Layered macaron / tartelette
      ctx.beginPath();
      ctx.ellipse(0, 16, 48, 20, 0, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
      roundedRect(ctx, -46, -6, 92, 18, 9);
      ctx.fillStyle = acc;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -10, 48, 22, 0, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
      break;
    }
    case "baton_long": {
      roundedRect(ctx, -56, -20, 112, 42, 21);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
      roundedRect(ctx, -50, -18, 100, 18, 12);
      ctx.fillStyle = acc;
      ctx.fill();
      ctx.stroke();
      break;
    }
    case "dome_hemisphere": {
      ctx.beginPath();
      ctx.ellipse(0, 24, 50, 12, 0, 0, Math.PI * 2);
      ctx.fillStyle = acc;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 22, 48, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
      // Top pearl/gold leaf accent
      ctx.beginPath();
      ctx.arc(0, -28, 7, 0, Math.PI * 2);
      ctx.fillStyle = "#F7E39C";
      ctx.fill();
      ctx.stroke();
      break;
    }
    case "wedge_triangle": {
      ctx.beginPath();
      ctx.moveTo(-50, 26);
      ctx.lineTo(38, -32);
      ctx.lineTo(52, 26);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-30, 14);
      ctx.lineTo(44, -6);
      ctx.moveTo(-38, 21);
      ctx.lineTo(48, 10);
      ctx.strokeStyle = acc;
      ctx.lineWidth = 6;
      ctx.stroke();
      break;
    }
    case "ring_wheel": {
      ctx.beginPath();
      ctx.ellipse(0, 4, 50, 32, 0, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 2, 20, 11, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#FAF4EA";
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -2, 38, 22, 0, 0, Math.PI * 2);
      ctx.strokeStyle = acc;
      ctx.lineWidth = 5;
      ctx.setLineDash([8, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }
    case "teacup_vessel": {
      ctx.beginPath();
      ctx.ellipse(-4, 28, 48, 12, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#FAF4EA";
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-38, -14);
      ctx.lineTo(30, -14);
      ctx.quadraticCurveTo(28, 26, -4, 26);
      ctx.quadraticCurveTo(-36, 26, -38, -14);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(33, 4, 13, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-4, -14, 34, 9, 0, 0, Math.PI * 2);
      ctx.fillStyle = acc;
      ctx.fill();
      ctx.stroke();
      break;
    }
    case "goblet_tall": {
      ctx.beginPath();
      ctx.moveTo(-36, -24);
      ctx.lineTo(36, -24);
      ctx.quadraticCurveTo(32, 12, 0, 14);
      ctx.quadraticCurveTo(-32, 12, -36, -24);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -26, 22, Math.PI, 0);
      ctx.fillStyle = acc;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.lineTo(0, 34);
      ctx.moveTo(-22, 34);
      ctx.lineTo(22, 34);
      ctx.stroke();
      break;
    }
    case "gift_tin": {
      roundedRect(ctx, -40, -12, 80, 46, 8);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
      roundedRect(ctx, -44, -24, 88, 18, 6);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = acc;
      ctx.fillRect(-7, -24, 14, 58);
      ctx.strokeRect(-7, -24, 14, 58);
      break;
    }
    case "cylinder_tall": {
      ctx.beginPath();
      ctx.moveTo(-28, 30);
      ctx.lineTo(-24, -28);
      ctx.quadraticCurveTo(0, -38, 24, -28);
      ctx.lineTo(28, 30);
      ctx.quadraticCurveTo(0, 40, -28, 30);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -28, 24, 9, 0, 0, Math.PI * 2);
      ctx.fillStyle = acc;
      ctx.fill();
      ctx.stroke();
      break;
    }
    default: {
      // ingot_rect & bolster
      roundedRect(ctx, -46, -22, 92, 50, 16);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
      roundedRect(ctx, -38, -14, 76, 16, 8);
      ctx.fillStyle = acc;
      ctx.fill();
      ctx.stroke();
      break;
    }
  }

  // Mirror glaze specular slash
  ctx.beginPath();
  ctx.ellipse(-18, -14, 18, 6, -0.45, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 255, 255, 0.44)";
  ctx.fill();

  // Corner archetype hallmark medallion (colorblind-safe & delta-z=1 readable)
  ctx.translate(54, -56);
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fillStyle = "#FFFDF9";
  ctx.fill();
  ctx.strokeStyle = "#C89B3C";
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.fillStyle = p.hallmarkColorHex;
  ctx.font = "bold 20px serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(p.hallmarkSymbol, 0, 1);
  ctx.restore();
}

function drawStationRankSprite(
  ctx: SKRSContext2D,
  def: StationDef,
  rank: 1 | 2 | 3,
  ox: number,
  oy: number,
): void {
  const sw = 160;
  const sh = 144;
  ctx.save();
  ctx.translate(ox + sw / 2, oy + sh * 0.72);

  const bodyFill = rank === 1 ? "#D9A873" : rank === 2 ? "#A8C8B8" : "#E5C166";
  const trimStroke = rank === 1 ? "#7A4B2A" : rank === 2 ? "#2E4A43" : "#7C5818";
  const topFill = rank === 1 ? "#FAF4EA" : rank === 2 ? "#FFFDF9" : "#FFF6D6";

  // Isometric shadow
  ctx.beginPath();
  ctx.ellipse(3, 18, 56, 22, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(30, 19, 16, 0.24)";
  ctx.fill();

  // Cabinet front body
  roundedRect(ctx, -52, -32, 104, 48, 12);
  ctx.fillStyle = bodyFill;
  ctx.fill();
  ctx.strokeStyle = trimStroke;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Decorative wainscoting panels
  roundedRect(ctx, -40, -20, 34, 24, 5);
  roundedRect(ctx, 6, -20, 34, 24, 5);
  ctx.strokeStyle = rank === 3 ? "#FFF3B8" : "rgba(255,255,255,0.45)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Calacatta Marble counter top
  roundedRect(ctx, -58, -42, 116, 18, 8);
  ctx.fillStyle = topFill;
  ctx.fill();
  ctx.strokeStyle = "#C89B3C";
  ctx.lineWidth = 3;
  ctx.stroke();

  if (def.role === "showcase") {
    // Glass cloche display dome
    ctx.beginPath();
    ctx.arc(0, -42, 42, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = "rgba(255, 255, 255, 0.48)";
    ctx.fill();
    ctx.strokeStyle = "#C89B3C";
    ctx.lineWidth = 2.8;
    ctx.stroke();
    // Brass finial knob
    ctx.beginPath();
    ctx.arc(0, -86, 6, 0, Math.PI * 2);
    ctx.fillStyle = "#F7E39C";
    ctx.fill();
    ctx.stroke();
  } else if (def.id === 1) {
    // Antique brass cash register
    roundedRect(ctx, -28, -72, 56, 32, 8);
    ctx.fillStyle = "#C89B3C";
    ctx.fill();
    ctx.strokeStyle = "#5C3E10";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#2B1A12";
    ctx.fillRect(-20, -64, 40, 12);
  } else if (def.role === "tea_table") {
    // Tea service set on table
    ctx.beginPath();
    ctx.ellipse(-16, -48, 12, 8, 0, 0, Math.PI * 2);
    ctx.ellipse(16, -48, 12, 8, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#FAF4EA";
    ctx.fill();
    ctx.strokeStyle = "#C89B3C";
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    // Brass candelabra / rose urn ornament
    ctx.beginPath();
    ctx.arc(0, -58, 18, 0, Math.PI * 2);
    ctx.fillStyle = rank === 3 ? "#F7E39C" : "#F2C6CE";
    ctx.fill();
    ctx.strokeStyle = trimStroke;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // Rank crown stars
  ctx.fillStyle = "#F7E39C";
  ctx.strokeStyle = "#6E4F16";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < rank; i += 1) {
    const sx = (i - (rank - 1) / 2) * 14;
    ctx.beginPath();
    ctx.arc(sx, 6, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

async function saveWebp(canvas: Canvas, outPath: string, quality = 86): Promise<void> {
  const pngBuf = canvas.toBuffer("image/png");
  await sharp(pngBuf).webp({ quality, effort: 5 }).toFile(outPath);
}

async function bakeMaterials(): Promise<GeneratedAssetManifest["materialUrls"]> {
  // 1. Calacatta Cream Veined Marble
  const marble = createCanvas(256, 256);
  const mc = marble.getContext("2d");
  mc.fillStyle = "#FAF4EA";
  mc.fillRect(0, 0, 256, 256);
  mc.strokeStyle = "rgba(182, 166, 152, 0.22)";
  for (let i = 0; i < 14; i += 1) {
    mc.lineWidth = 1 + (i % 3);
    mc.beginPath();
    mc.moveTo(0, i * 20);
    mc.bezierCurveTo(85, i * 20 + 24, 170, i * 20 - 22, 256, (i * 20 + 18) % 256);
    mc.stroke();
  }
  await saveWebp(marble, path.join(OUT_DIR, "marble-calacatta.webp"), 84);

  // 2. Brushed Brass
  const brass = createCanvas(128, 128);
  const bc = brass.getContext("2d");
  const bg = bc.createLinearGradient(0, 0, 128, 128);
  bg.addColorStop(0, "#E9CB76");
  bg.addColorStop(0.5, "#C89B3C");
  bg.addColorStop(1, "#9A7226");
  bc.fillStyle = bg;
  bc.fillRect(0, 0, 128, 128);
  await saveWebp(brass, path.join(OUT_DIR, "brass-brushed.webp"), 84);

  // 3. Linen Folio
  const linen = createCanvas(128, 128);
  const lc = linen.getContext("2d");
  lc.fillStyle = "#F5ECDC";
  lc.fillRect(0, 0, 128, 128);
  lc.fillStyle = "rgba(140, 112, 82, 0.06)";
  for (let y = 0; y < 128; y += 4) lc.fillRect(0, y, 128, 1);
  for (let x = 0; x < 128; x += 4) lc.fillRect(x, 0, 1, 128);
  await saveWebp(linen, path.join(OUT_DIR, "linen-folio.webp"), 84);

  // 4. Sunlit Parisian Limestone Cobbles
  const cob = createCanvas(256, 256);
  const cc = cob.getContext("2d");
  cc.fillStyle = "#D8C9B6";
  cc.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const x = col * 32 + (row % 2) * 16 - 8;
      const y = row * 32;
      roundedRect(cc, x + 2, y + 2, 28, 28, 6);
      cc.fillStyle = (row + col) % 2 === 0 ? "#EFE4D3" : "#E5D7C3";
      cc.fill();
      cc.strokeStyle = "rgba(130, 108, 84, 0.28)";
      cc.lineWidth = 1.2;
      cc.stroke();
    }
  }
  await saveWebp(cob, path.join(OUT_DIR, "cobblestone-salon.webp"), 84);

  return {
    marbleCalacatta: "./assets/generated/marble-calacatta.webp",
    brassBrushed: "./assets/generated/brass-brushed.webp",
    linenFolio: "./assets/generated/linen-folio.webp",
    cobblestoneSalon: "./assets/generated/cobblestone-salon.webp",
  };
}

async function main(): Promise<void> {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  // 1. Bake 60 French Pastries Atlas (10 cols x 6 rows = 1920x1200)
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
    drawPorcelainPlinth(pCtx, ox, oy);
    drawPastryArt(pCtx, p, ox, oy);
    pastryFrames[p.atlasFrame] = { x: ox, y: oy, w: CELL_W, h: CELL_H, anchorX: 0.5, anchorY: 0.5 };
  });
  await saveWebp(pCanvas, path.join(OUT_DIR, "pastries-atlas.webp"), 88);

  // 2. Bake 24 Stations x 3 Ranks = 72 Isometric Station Sprites (9 cols x 8 rows)
  const sCols = 9;
  const sRows = 8;
  const sW = 160;
  const sH = 144;
  const sCanvas = createCanvas(sCols * sW, sRows * sH);
  const sCtx = sCanvas.getContext("2d");
  const stationFrames: Record<string, AtlasFrameRect> = {};

  let sIdx = 0;
  for (const st of STATIONS) {
    for (const rSpec of st.ranks) {
      const col = sIdx % sCols;
      const row = Math.floor(sIdx / sCols);
      const ox = col * sW;
      const oy = row * sH;
      drawStationRankSprite(sCtx, st, rSpec.rank, ox, oy);
      stationFrames[rSpec.spriteKey] = { x: ox, y: oy, w: sW, h: sH, anchorX: 0.5, anchorY: 0.78 };
      sIdx += 1;
    }
  }
  await saveWebp(sCanvas, path.join(OUT_DIR, "stations-atlas.webp"), 86);

  // 3. Bake Materials
  const materialUrls = await bakeMaterials();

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
      width: sCols * sW,
      height: sRows * sH,
      frames: stationFrames,
    },
    characterAtlas: { imageUrl: "", width: 0, height: 0, frames: {} },
    materialUrls,
  };

  fs.writeFileSync(
    path.join(OUT_DIR, "assets-manifest.json"),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );
  process.stdout.write(
    `[bake-pastry-atlas] PASS — baked 60 pastries + 72 station ranks + 4 materials into ${OUT_DIR}\n`,
  );
}

void main();
