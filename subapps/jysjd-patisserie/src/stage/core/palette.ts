/**
 * Colour utilities for the Belle Époque stage: hex parsing, RGB mixing,
 * black-body Kelvin approximation (6200K daylight -> 3400K candlelit flambé)
 * and Δz tier tint derivation.
 */
import type { DeltaZTier, ThemeMaterialPack } from "../../contracts/types";

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export function hexToNum(hex: string): number {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.slice(0, 6);
  const n = Number.parseInt(full, 16);
  return Number.isFinite(n) ? n : 0xffffff;
}

export function numToRgb(n: number): Rgb {
  return { r: (n >> 16) & 0xff, g: (n >> 8) & 0xff, b: n & 0xff };
}

export function rgbToNum(c: Rgb): number {
  const r = clamp255(c.r);
  const g = clamp255(c.g);
  const b = clamp255(c.b);
  return (r << 16) | (g << 8) | b;
}

function clamp255(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

export function mixNum(a: number, b: number, t: number): number {
  const ca = numToRgb(a);
  const cb = numToRgb(b);
  return rgbToNum({
    r: ca.r + (cb.r - ca.r) * t,
    g: ca.g + (cb.g - ca.g) * t,
    b: ca.b + (cb.b - ca.b) * t,
  });
}

export function cssRgba(hex: string, alpha: number): string {
  const c = numToRgb(hexToNum(hex));
  return `rgba(${c.r},${c.g},${c.b},${alpha})`;
}

/** Parses `rgba(r, g, b, a)` / `#rrggbb` into a colour number + alpha. */
export function parseRgba(input: string): { color: number; alpha: number } {
  const m = /rgba?\(([^)]+)\)/i.exec(input);
  if (!m?.[1]) {
    return { color: hexToNum(input), alpha: 1 };
  }
  const parts = m[1].split(",").map((p) => Number.parseFloat(p.trim()));
  return {
    color: rgbToNum({ r: parts[0] ?? 0, g: parts[1] ?? 0, b: parts[2] ?? 0 }),
    alpha: parts[3] ?? 1,
  };
}

/**
 * Tanner-Helland black-body approximation, normalised so 6500K ≈ (1,1,1).
 * Returns linear-ish multipliers in 0..1.
 */
export function kelvinToRgb01(kelvin: number): [number, number, number] {
  const t = kelvin / 100;
  const r = t <= 66 ? 255 : 329.698727446 * (t - 60) ** -0.1332047592;
  const g =
    t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * (t - 60) ** -0.0755148492;
  let b = 255;
  if (t < 66) {
    b = t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  }
  return [clamp255(r) / 255, clamp255(g) / 255, clamp255(b) / 255];
}

/** Δz tier visual parameters resolved from the theme (fallback to frozen spec constants). */
export interface TierTint {
  readonly tint: number; // multiply tint on the tile sprite (luminance)
  readonly veilColor: number;
  readonly veilAlpha: number;
  readonly specular: number;
  readonly zOffsetPx: number;
}

const FALLBACK_TIERS: readonly TierTint[] = [
  { tint: 0xffffff, veilColor: 0x2e1d24, veilAlpha: 0, specular: 1, zOffsetPx: 3.5 },
  { tint: 0xc2c2c2, veilColor: 0x2e1d24, veilAlpha: 0.26, specular: 0.15, zOffsetPx: 0 },
  { tint: 0x8c8c8c, veilColor: 0x24161a, veilAlpha: 0.48, specular: 0, zOffsetPx: 0 },
  { tint: 0x616161, veilColor: 0x1a1012, veilAlpha: 0.68, specular: 0, zOffsetPx: 0 },
];

export function resolveTierTints(theme: ThemeMaterialPack): TierTint[] {
  return theme.deltaZTiers.map((spec, i) => {
    const fb = FALLBACK_TIERS[i] ?? FALLBACK_TIERS[0];
    const veil = parseRgba(spec.veilRgba);
    const lum = Math.max(0, Math.min(1, spec.luminance > 1 ? spec.luminance / 100 : spec.luminance));
    const g = Math.round(255 * (Number.isFinite(lum) && lum > 0 ? lum : 1));
    return {
      tint: (g << 16) | (g << 8) | g,
      veilColor: veil.color,
      veilAlpha: Number.isFinite(veil.alpha) ? veil.alpha : (fb?.veilAlpha ?? 0),
      specular: spec.specularGain,
      zOffsetPx: spec.zOffsetPx,
    };
  });
}

export function tierOf(dz: number): DeltaZTier {
  if (dz <= 0) return 0;
  if (dz === 1) return 1;
  if (dz === 2) return 2;
  return 3;
}

/** Resolved numeric palette for fast Graphics fills. */
export interface NumPalette {
  readonly cream: number;
  readonly marble: number;
  readonly celadon: number;
  readonly wainscot: number;
  readonly rose: number;
  readonly brass: number;
  readonly gold: number;
  readonly ink: number;
  readonly umber: number;
  readonly danger: number;
  readonly amber: number;
  readonly candle: number;
  readonly plinthTop: number;
  readonly plinthBottom: number;
  readonly plinthLip: number;
}

export function resolvePalette(theme: ThemeMaterialPack): NumPalette {
  const p = theme.palette;
  return {
    cream: hexToNum(p.surfacePrimary),
    marble: hexToNum(p.surfaceSecondary),
    celadon: hexToNum(p.salonBoiserie),
    wainscot: hexToNum(p.salonWainscot),
    rose: hexToNum(p.mendlRose),
    brass: hexToNum(p.burnishedBrass),
    gold: hexToNum(p.specularGoldFoil),
    ink: hexToNum(p.espressoInk),
    umber: hexToNum(p.umberShadow),
    danger: hexToNum(p.dangerCoulis),
    amber: hexToNum(p.caramelAmber),
    candle: hexToNum(p.flambeCandlelight),
    plinthTop: hexToNum(p.plinthFaceTop),
    plinthBottom: hexToNum(p.plinthFaceBottom),
    plinthLip: hexToNum(p.plinthLip),
  };
}

export function numToCss(n: number): string {
  return `#${n.toString(16).padStart(6, "0")}`;
}
