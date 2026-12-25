/**
 * Procedural Canvas2D material & sprite recipes (boot-time fallbacks + derived
 * shape textures). Everything here is deterministic and allocation-bounded:
 * results are cached by `TextureBank`, never regenerated per frame.
 */
import type { PastryDef, SilhouetteClass } from "../../contracts/types";
import { type NumPalette, numToCss } from "./palette";

export const TILE_FRAME_W = 192;
export const TILE_FRAME_H = 200;
export const DERIVED_PAD = 14;

export type Ctx2D = CanvasRenderingContext2D;

export function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: Ctx2D } {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(w));
  canvas.height = Math.max(1, Math.ceil(h));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas2D unavailable");
  return { canvas, ctx };
}

/** Deterministic hash noise (no allocations). */
export function hash2(x: number, y: number, seed = 0): number {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function valueNoise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, seed);
  const b = hash2(xi + 1, yi, seed);
  const c = hash2(xi, yi + 1, seed);
  const d = hash2(xi + 1, yi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fbm(x: number, y: number, seed: number, octaves = 5): number {
  let amp = 0.5;
  let freq = 1;
  let sum = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise(x * freq, y * freq, seed + i * 17);
    freq *= 2.03;
    amp *= 0.5;
  }
  return sum;
}

export function squirclePath(ctx: Ctx2D, x: number, y: number, w: number, h: number, rPct = 0.21) {
  const r = Math.min(w, h) * rPct;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.bezierCurveTo(x + w - r * 0.35, y, x + w, y + r * 0.35, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.bezierCurveTo(x + w, y + h - r * 0.35, x + w - r * 0.35, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.bezierCurveTo(x + r * 0.35, y + h, x, y + h - r * 0.35, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.bezierCurveTo(x, y + r * 0.35, x + r * 0.35, y, x + r, y);
  ctx.closePath();
}

// ---------------------------------------------------------------------------
// Calacatta Viola marble, brushed brass, linen, limestone cobbles
// ---------------------------------------------------------------------------

export function drawMarble(size: number, pal: NumPalette, seed = 7): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(size, size);
  const img = ctx.createImageData(size, size);
  const base = [250, 244, 234];
  const vein = [118, 92, 112]; // viola vein
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = x / size;
      const ny = y / size;
      const warp = fbm(nx * 3, ny * 3, seed) * 6.5;
      const v = Math.abs(Math.sin((nx * 2.2 + ny * 1.3) * Math.PI * 2 + warp));
      const veinAmt = (1 - v) ** 9 * 0.85 + (1 - v) ** 40 * 0.15;
      const cloud = fbm(nx * 6, ny * 6, seed + 3) * 0.08;
      const i = (y * size + x) * 4;
      for (let c = 0; c < 3; c++) {
        const b = (base[c] ?? 250) * (1 - cloud);
        img.data[i + c] = b + ((vein[c] ?? 100) - b) * veinAmt;
      }
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  ctx.globalAlpha = 0.06;
  ctx.fillStyle = numToCss(pal.rose);
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

export function drawBrass(w: number, h: number, pal: NumPalette): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(w, h);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, numToCss(pal.gold));
  g.addColorStop(0.45, numToCss(pal.brass));
  g.addColorStop(0.55, "#9c7426");
  g.addColorStop(1, numToCss(pal.brass));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 0.18;
  for (let y = 0; y < h; y++) {
    const n = hash2(0, y, 5);
    ctx.fillStyle = n > 0.5 ? "#fff6d0" : "#5a3d10";
    ctx.fillRect(0, y, w, 1);
  }
  return canvas;
}

export function drawCobbles(size: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(size, size);
  ctx.fillStyle = "#cdbb9c";
  ctx.fillRect(0, 0, size, size);
  const cell = size / 8;
  for (let gy = 0; gy < 8; gy++) {
    for (let gx = 0; gx < 8; gx++) {
      const off = gy % 2 ? cell / 2 : 0;
      const n = hash2(gx, gy, 11);
      const l = 214 + Math.round(n * 26);
      ctx.fillStyle = `rgb(${l},${l - 12},${l - 34})`;
      ctx.beginPath();
      const x = gx * cell + off;
      const y = gy * cell;
      ctx.ellipse(x + cell / 2, y + cell / 2, cell * 0.44, cell * 0.4, n, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return canvas;
}

export function drawLinen(size: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(size, size);
  ctx.fillStyle = "#efe6d6";
  ctx.fillRect(0, 0, size, size);
  ctx.globalAlpha = 0.08;
  for (let i = 0; i < size; i += 2) {
    ctx.fillStyle = "#6b5a40";
    ctx.fillRect(i, 0, 1, size);
    ctx.fillRect(0, i, size, 1);
  }
  return canvas;
}

// ---------------------------------------------------------------------------
// Porcelain plinth + gouache pastry fallback tile
// ---------------------------------------------------------------------------

export function drawPlinth(ctx: Ctx2D, pal: NumPalette, w: number, h: number): void {
  const m = 6;
  const lip = 9;
  squirclePath(ctx, m, m + lip * 0.5, w - m * 2, h - m * 2 - lip * 0.5);
  ctx.fillStyle = numToCss(pal.plinthLip);
  ctx.fill();
  squirclePath(ctx, m, m, w - m * 2, h - m * 2 - lip);
  const g = ctx.createLinearGradient(m, m, w - m, h - m);
  g.addColorStop(0, numToCss(pal.plinthTop));
  g.addColorStop(1, numToCss(pal.plinthBottom));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = numToCss(pal.ink);
  ctx.stroke();
  // crisp top-left porcelain rim bevel
  ctx.save();
  ctx.clip();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255,253,246,0.95)";
  squirclePath(ctx, m + 4, m + 4, w - m * 2 - 4, h - m * 2 - lip - 4);
  ctx.stroke();
  ctx.restore();
}

function drawHallmarks(ctx: Ctx2D, def: PastryDef | undefined, w: number, h: number): void {
  if (!def) return;
  ctx.fillStyle = def.hallmarkColorHex;
  ctx.font = `700 ${Math.round(w * 0.12)}px serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(def.hallmarkSymbol, w * 0.17, h * 0.15);
  ctx.save();
  ctx.translate(w * 0.83, h * 0.8);
  ctx.rotate(Math.PI);
  ctx.fillText(def.hallmarkSymbol, 0, 0);
  ctx.restore();
}

type ShapeFn = (ctx: Ctx2D, r: number) => void;

const SHAPES: Record<SilhouetteClass, ShapeFn> = {
  crescent: (c, r) => {
    c.beginPath();
    c.arc(0, r * 0.15, r, Math.PI * 1.05, Math.PI * 1.95, false);
    c.arc(0, r * 0.6, r * 0.75, Math.PI * 1.9, Math.PI * 1.1, true);
    c.closePath();
  },
  bolster: (c, r) => roundRectPath(c, -r, -r * 0.5, r * 2, r, r * 0.3),
  cylinder_tall: (c, r) => roundRectPath(c, -r * 0.55, -r, r * 1.1, r * 2, r * 0.2),
  rosette_round: (c, r) => {
    c.beginPath();
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const rr = i % 2 ? r * 0.82 : r;
      c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    c.closePath();
  },
  ingot_rect: (c, r) => {
    c.beginPath();
    c.moveTo(-r * 0.7, -r * 0.5);
    c.lineTo(r * 0.7, -r * 0.5);
    c.lineTo(r, r * 0.5);
    c.lineTo(-r, r * 0.5);
    c.closePath();
  },
  wedge_triangle: (c, r) => {
    c.beginPath();
    c.moveTo(-r, r * 0.6);
    c.lineTo(r, r * 0.6);
    c.lineTo(r * 0.2, -r);
    c.closePath();
  },
  ring_wheel: (c, r) => {
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.arc(0, 0, r * 0.45, 0, Math.PI * 2, true);
  },
  baton_long: (c, r) => roundRectPath(c, -r * 1.1, -r * 0.32, r * 2.2, r * 0.64, r * 0.32),
  dome_hemisphere: (c, r) => {
    c.beginPath();
    c.arc(0, r * 0.35, r, Math.PI, 0);
    c.closePath();
  },
  teacup_vessel: (c, r) => {
    c.beginPath();
    c.moveTo(-r * 0.85, -r * 0.4);
    c.lineTo(r * 0.85, -r * 0.4);
    c.quadraticCurveTo(r * 0.8, r * 0.7, 0, r * 0.7);
    c.quadraticCurveTo(-r * 0.8, r * 0.7, -r * 0.85, -r * 0.4);
    c.closePath();
  },
  goblet_tall: (c, r) => {
    c.beginPath();
    c.moveTo(-r * 0.7, -r);
    c.lineTo(r * 0.7, -r);
    c.quadraticCurveTo(r * 0.6, 0, r * 0.1, r * 0.2);
    c.lineTo(r * 0.1, r * 0.75);
    c.lineTo(r * 0.5, r);
    c.lineTo(-r * 0.5, r);
    c.lineTo(-r * 0.1, r * 0.75);
    c.lineTo(-r * 0.1, r * 0.2);
    c.quadraticCurveTo(-r * 0.6, 0, -r * 0.7, -r);
    c.closePath();
  },
  gift_tin: (c, r) => roundRectPath(c, -r * 0.85, -r * 0.7, r * 1.7, r * 1.4, r * 0.12),
};

function roundRectPath(c: Ctx2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

export function drawPastryTile(pal: NumPalette, def: PastryDef | undefined): HTMLCanvasElement {
  const w = TILE_FRAME_W;
  const h = TILE_FRAME_H;
  const { canvas, ctx } = makeCanvas(w, h);
  drawPlinth(ctx, pal, w, h);
  drawHallmarks(ctx, def, w, h);
  const shape = SHAPES[def?.silhouette ?? "rosette_round"];
  const r = w * 0.27;
  ctx.save();
  ctx.translate(w / 2, h * 0.47);
  shape(ctx, r);
  const g = ctx.createRadialGradient(-r * 0.4, -r * 0.5, r * 0.1, 0, 0, r * 1.2);
  g.addColorStop(0, def?.accentColorHex ?? "#f7e39c");
  g.addColorStop(1, def?.primaryColorHex ?? "#d97a2b");
  ctx.fillStyle = g;
  ctx.fill("evenodd");
  ctx.lineWidth = 4.4;
  ctx.strokeStyle = numToCss(pal.ink);
  ctx.stroke();
  // mirror-glaze highlight band (glaçage)
  ctx.clip("evenodd");
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = "#fffaf0";
  ctx.beginPath();
  ctx.ellipse(-r * 0.35, -r * 0.45, r * 0.5, r * 0.14, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return canvas;
}

// ---------------------------------------------------------------------------
// Derived alpha-exact shape textures (silhouette / shadow / AO ring / rim)
// ---------------------------------------------------------------------------

export type DrawableSource = CanvasImageSource;

export interface SourceRect {
  readonly src: DrawableSource;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** White silhouette of the source alpha, scaled into `outW × outH` + pad. */
export function deriveSilhouette(s: SourceRect, outW: number, outH: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(outW + DERIVED_PAD * 2, outH + DERIVED_PAD * 2);
  ctx.drawImage(s.src, s.x, s.y, s.w, s.h, DERIVED_PAD, DERIVED_PAD, outW, outH);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Soft blurred silhouette via the shadowBlur trick (works in every browser). */
export function deriveShadow(sil: HTMLCanvasElement, blur: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(sil.width, sil.height);
  const far = sil.width * 3;
  ctx.shadowColor = "#ffffff";
  ctx.shadowBlur = blur;
  ctx.shadowOffsetX = far;
  ctx.drawImage(sil, -far, 0);
  return canvas;
}

/** Outer contour ring of `width` px around the silhouette alpha. */
export function deriveRing(sil: HTMLCanvasElement, width: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(sil.width, sil.height);
  const steps = 16;
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    ctx.drawImage(sil, Math.cos(a) * width, Math.sin(a) * width);
  }
  ctx.globalCompositeOperation = "destination-out";
  ctx.drawImage(sil, 0, 0);
  return canvas;
}

// ---------------------------------------------------------------------------
// Particles
// ---------------------------------------------------------------------------

export type ParticleTexKind = "crumb" | "puff" | "leaf" | "spark" | "steam" | "shard" | "confetti";

export function drawParticle(kind: ParticleTexKind): HTMLCanvasElement {
  const s = 32;
  const { canvas, ctx } = makeCanvas(s, s);
  PARTICLE_DRAW[kind](ctx, s);
  return canvas;
}

const PARTICLE_DRAW: Record<ParticleTexKind, (c: Ctx2D, s: number) => void> = {
  crumb: (c, s) => {
    c.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const r = s * (0.28 + hash2(i, 3, 9) * 0.18);
      c.lineTo(s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r);
    }
    c.closePath();
    const g = c.createLinearGradient(0, 0, s, s);
    g.addColorStop(0, "#f6d27c");
    g.addColorStop(1, "#b9732a");
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = "rgba(90,50,18,0.6)";
    c.lineWidth = 1.5;
    c.stroke();
  },
  puff: (c, s) => radial(c, s, "rgba(255,255,255,0.95)", "rgba(255,255,255,0)"),
  steam: (c, s) => radial(c, s, "rgba(250,246,240,0.7)", "rgba(250,246,240,0)"),
  leaf: (c, s) => {
    const g = c.createLinearGradient(0, 0, s, s);
    g.addColorStop(0, "#fff4c2");
    g.addColorStop(0.5, "#e8c058");
    g.addColorStop(1, "#a87a1c");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(s * 0.2, s * 0.3);
    c.lineTo(s * 0.8, s * 0.18);
    c.lineTo(s * 0.72, s * 0.75);
    c.lineTo(s * 0.26, s * 0.82);
    c.closePath();
    c.fill();
  },
  spark: (c, s) => {
    c.fillStyle = "#fff9e2";
    c.beginPath();
    const m = s / 2;
    c.moveTo(m, 0);
    c.quadraticCurveTo(m, m, s, m);
    c.quadraticCurveTo(m, m, m, s);
    c.quadraticCurveTo(m, m, 0, m);
    c.quadraticCurveTo(m, m, m, 0);
    c.fill();
  },
  shard: (c, s) => {
    c.fillStyle = "rgba(232,150,52,0.9)";
    c.beginPath();
    c.moveTo(s * 0.5, s * 0.05);
    c.lineTo(s * 0.85, s * 0.9);
    c.lineTo(s * 0.2, s * 0.7);
    c.closePath();
    c.fill();
    c.strokeStyle = "rgba(255,240,200,0.9)";
    c.stroke();
  },
  confetti: (c, s) => {
    c.fillStyle = "#ffffff";
    c.fillRect(s * 0.25, s * 0.38, s * 0.5, s * 0.24);
  },
};

function radial(c: Ctx2D, s: number, inner: string, outer: string) {
  const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  c.fillStyle = g;
  c.fillRect(0, 0, s, s);
}
