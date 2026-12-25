/**
 * Procedural fallbacks for patisserie obstacle overlays and gouache cat
 * characters (used only when the baked atlases are missing a frame).
 */
import { type NumPalette, numToCss } from "./palette";
import { type Ctx2D, TILE_FRAME_H, TILE_FRAME_W, makeCanvas, squirclePath } from "./procedural";

type PropDraw = (c: Ctx2D, w: number, h: number, pal: NumPalette) => void;

function tileCover(c: Ctx2D, w: number, h: number) {
  squirclePath(c, 6, 6, w - 12, h - 21);
}

function shell(hits: number): PropDraw {
  return (c, w, h) => {
    tileCover(c, w, h);
    c.fillStyle = `rgba(217,122,43,${0.32 + hits * 0.1})`;
    c.fill();
    c.strokeStyle = "rgba(255,236,190,0.95)";
    c.lineWidth = 3;
    c.stroke();
    c.save();
    c.clip();
    c.strokeStyle = "rgba(255,248,220,0.85)";
    c.lineWidth = 2;
    for (let i = 0; i < 4 - hits; i++) {
      c.beginPath();
      c.moveTo(w * (0.2 + i * 0.2), h * 0.1);
      c.lineTo(w * (0.35 + i * 0.12), h * 0.45);
      c.lineTo(w * (0.25 + i * 0.18), h * 0.85);
      c.stroke();
    }
    c.fillStyle = "rgba(255,255,255,0.45)";
    c.beginPath();
    c.ellipse(w * 0.35, h * 0.25, w * 0.2, h * 0.06, -0.5, 0, Math.PI * 2);
    c.fill();
    c.restore();
  };
}

function veil(n: number): PropDraw {
  return (c, w, h) => {
    tileCover(c, w, h);
    c.save();
    c.clip();
    for (let i = 0; i < 60 * n; i++) {
      const x = ((i * 73) % 97) / 97;
      const y = ((i * 41) % 89) / 89;
      c.fillStyle = `rgba(255,255,255,${0.35 + n * 0.2})`;
      c.beginPath();
      c.arc(x * w, y * h, 6 + (i % 5) * 3, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  };
}

const ribbon: PropDraw = (c, w, h, pal) => {
  c.fillStyle = numToCss(pal.rose);
  c.strokeStyle = numToCss(pal.ink);
  c.lineWidth = 2;
  c.fillRect(w * 0.44, 8, w * 0.12, h - 24);
  c.strokeRect(w * 0.44, 8, w * 0.12, h - 24);
  c.beginPath();
  c.ellipse(w * 0.38, h * 0.2, w * 0.12, h * 0.07, -0.4, 0, Math.PI * 2);
  c.ellipse(w * 0.62, h * 0.2, w * 0.12, h * 0.07, 0.4, 0, Math.PI * 2);
  c.fill();
  c.stroke();
};

const key: PropDraw = (c, w, h, pal) => {
  c.save();
  c.translate(w * 0.78, h * 0.2);
  c.rotate(-0.6);
  c.fillStyle = numToCss(pal.brass);
  c.strokeStyle = numToCss(pal.ink);
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, 0, 12, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillRect(-3, 10, 6, 30);
  c.fillRect(3, 30, 8, 5);
  c.restore();
};

const cloche: PropDraw = (c, w, h, pal) => {
  const g = c.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, "#8d949c");
  g.addColorStop(0.35, "#f4f6f8");
  g.addColorStop(1, "#7a8088");
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(w / 2, h * 0.82, w * 0.46, h * 0.12, 0, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.moveTo(w * 0.06, h * 0.8);
  c.bezierCurveTo(w * 0.06, h * 0.1, w * 0.94, h * 0.1, w * 0.94, h * 0.8);
  c.closePath();
  c.fill();
  c.strokeStyle = numToCss(pal.ink);
  c.lineWidth = 3;
  c.stroke();
  c.fillStyle = numToCss(pal.brass);
  c.beginPath();
  c.arc(w / 2, h * 0.24, w * 0.05, 0, Math.PI * 2);
  c.fill();
  c.stroke();
};

function linen(closed: boolean): PropDraw {
  return (c, w, h) => {
    const top = closed ? 6 : 6;
    const bottom = closed ? h - 15 : h * 0.3;
    c.save();
    tileCover(c, w, h);
    c.clip();
    for (let y = top; y < bottom; y += 16) {
      for (let x = 0; x < w; x += 16) {
        const dark = ((x + y) / 16) % 2 === 0;
        c.fillStyle = dark ? "rgba(201,59,78,0.82)" : "rgba(250,244,234,0.92)";
        c.fillRect(x, y, 16, 16);
      }
    }
    c.restore();
  };
}

const kraft: PropDraw = (c, w, h, pal) => {
  c.fillStyle = "#c49a6c";
  c.strokeStyle = numToCss(pal.ink);
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(w * 0.2, h * 0.25);
  c.lineTo(w * 0.8, h * 0.25);
  c.lineTo(w * 0.86, h * 0.82);
  c.lineTo(w * 0.14, h * 0.82);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = numToCss(pal.brass);
  c.fillRect(w * 0.3, h * 0.2, w * 0.4, h * 0.08);
};

function coffret(open: boolean): PropDraw {
  return (c, w, h, pal) => {
    c.fillStyle = open ? "rgba(242,198,206,0.55)" : numToCss(pal.rose);
    c.strokeStyle = numToCss(pal.brass);
    c.lineWidth = 6;
    c.fillRect(6, 6, w - 12, h - 12);
    c.strokeRect(6, 6, w - 12, h - 12);
    if (!open) {
      c.fillStyle = numToCss(pal.gold);
      c.fillRect(w * 0.46, 6, w * 0.08, h - 12);
      c.fillRect(6, h * 0.46, w - 12, h * 0.08);
    }
  };
}

function turntable(slots: number): PropDraw {
  return (c, w, h, pal) => {
    c.fillStyle = "#efe8de";
    c.strokeStyle = numToCss(pal.brass);
    c.lineWidth = 8;
    c.beginPath();
    c.arc(w / 2, h / 2, w * 0.46, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.lineWidth = 2;
    for (let i = 0; i < slots; i++) {
      const a = (i / slots) * Math.PI * 2;
      c.beginPath();
      c.moveTo(w / 2, h / 2);
      c.lineTo(w / 2 + Math.cos(a) * w * 0.44, h / 2 + Math.sin(a) * h * 0.44);
      c.stroke();
    }
  };
}

function mold(down: boolean): PropDraw {
  return (c, w, h, pal) => {
    c.fillStyle = "#b8643a";
    c.strokeStyle = numToCss(pal.ink);
    c.lineWidth = 3;
    if (down) {
      tileCover(c, w, h);
      c.fill();
      c.stroke();
      c.fillStyle = "rgba(255,210,170,0.4)";
      c.beginPath();
      c.ellipse(w / 2, h * 0.42, w * 0.3, h * 0.26, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = "#8a4422";
    c.fillRect(0, h * 0.4, 12, h * 0.16);
    c.fillRect(w - 12, h * 0.4, 12, h * 0.16);
  };
}

const ovenTimer: PropDraw = (c, w, h, pal) => {
  c.save();
  c.translate(w * 0.8, h * 0.78);
  c.fillStyle = numToCss(pal.cream);
  c.strokeStyle = numToCss(pal.brass);
  c.lineWidth = 5;
  c.beginPath();
  c.arc(0, 0, 20, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.restore();
};

const PROP_DRAW: Record<string, PropDraw> = {
  obs_sugar_shell_3: shell(3),
  obs_sugar_shell_2: shell(2),
  obs_sugar_shell_1: shell(1),
  obs_satin_ribbon: ribbon,
  obs_sugar_veil_2: veil(2),
  obs_sugar_veil_1: veil(1),
  obs_brass_key: key,
  obs_silver_cloche: cloche,
  obs_linen_open: linen(false),
  obs_linen_closed: linen(true),
  obs_kraft_dispenser: kraft,
  obs_coffret_closed_2: coffret(false),
  obs_coffret_open_2: coffret(true),
  obs_coffret_closed_3: coffret(false),
  obs_coffret_open_3: coffret(true),
  obs_turntable_4: turntable(4),
  obs_turntable_6: turntable(6),
  obs_copper_mold_up: mold(false),
  obs_copper_mold_down: mold(true),
  obs_oven_timer: ovenTimer,
};

export function drawObstacleProp(key: string, pal: NumPalette): HTMLCanvasElement | null {
  const fn = PROP_DRAW[key];
  if (!fn) return null;
  const square = key.includes("cloche") || key.includes("coffret") || key.includes("turntable");
  const w = square ? 256 : TILE_FRAME_W;
  const h = square ? 256 : TILE_FRAME_H;
  const { canvas, ctx } = makeCanvas(w, h);
  fn(ctx, w, h, pal);
  return canvas;
}

// ---------------------------------------------------------------------------
// Gouache cats (Head Chef 主厨麦麦 + patrons)
// ---------------------------------------------------------------------------

export type CatMood = "idle" | "cheer" | "flambe" | "alert";

export interface CatLook {
  readonly fur: string;
  readonly accent: string;
  readonly toque: boolean;
  readonly mood: CatMood;
}

export function drawCat(look: CatLook, pal: NumPalette, size = 160): HTMLCanvasElement {
  const { canvas, ctx: c } = makeCanvas(size, size);
  const s = size;
  c.lineWidth = s * 0.025;
  c.strokeStyle = numToCss(pal.ink);
  c.fillStyle = look.fur;
  // ears
  for (const dir of [-1, 1]) {
    c.beginPath();
    c.moveTo(s / 2 + dir * s * 0.32, s * 0.42);
    c.lineTo(s / 2 + dir * s * 0.3, s * 0.16);
    c.lineTo(s / 2 + dir * s * 0.1, s * 0.32);
    c.closePath();
    c.fill();
    c.stroke();
  }
  c.beginPath();
  c.ellipse(s / 2, s * 0.55, s * 0.36, s * 0.3, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  drawCatFace(c, s, look, pal);
  if (look.toque) drawToque(c, s, pal);
  return canvas;
}

function drawCatFace(c: Ctx2D, s: number, look: CatLook, pal: NumPalette) {
  c.fillStyle = numToCss(pal.ink);
  const eyeY = s * 0.52;
  if (look.mood === "cheer") {
    c.beginPath();
    c.arc(s * 0.38, eyeY + 4, s * 0.05, Math.PI, 0);
    c.arc(s * 0.62, eyeY + 4, s * 0.05, Math.PI, 0);
    c.stroke();
  } else {
    const r = look.mood === "alert" ? s * 0.045 : s * 0.035;
    c.beginPath();
    c.arc(s * 0.38, eyeY, r, 0, Math.PI * 2);
    c.arc(s * 0.62, eyeY, r, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = look.accent;
  c.beginPath();
  c.ellipse(s * 0.3, s * 0.64, s * 0.05, s * 0.03, 0, 0, Math.PI * 2);
  c.ellipse(s * 0.7, s * 0.64, s * 0.05, s * 0.03, 0, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.moveTo(s * 0.47, s * 0.62);
  c.quadraticCurveTo(s * 0.5, s * 0.68, s * 0.53, s * 0.62);
  c.stroke();
  if (look.mood === "flambe") {
    c.fillStyle = numToCss(pal.candle);
    c.globalAlpha = 0.35;
    c.fillRect(0, s * 0.3, s, s * 0.6);
    c.globalAlpha = 1;
  }
}

function drawToque(c: Ctx2D, s: number, pal: NumPalette) {
  c.fillStyle = "#fffdf6";
  c.beginPath();
  c.arc(s * 0.38, s * 0.14, s * 0.12, 0, Math.PI * 2);
  c.arc(s * 0.5, s * 0.08, s * 0.14, 0, Math.PI * 2);
  c.arc(s * 0.62, s * 0.14, s * 0.12, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillRect(s * 0.32, s * 0.16, s * 0.36, s * 0.12);
  c.strokeRect(s * 0.32, s * 0.16, s * 0.36, s * 0.12);
  c.fillStyle = numToCss(pal.brass);
  c.fillRect(s * 0.32, s * 0.24, s * 0.36, s * 0.04);
}
