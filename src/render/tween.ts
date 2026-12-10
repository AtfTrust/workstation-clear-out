import { COZY_TOKENS } from "../configs/theme-tokens";
import type { ItemId } from "../configs/types";

export const COZY_TWEEN_MS = {
  press: 80,
  jellyBounce: 220,
  flight: 380,
  popBurst: 340,
  burstParticles: 550,
  shuffleFlip: 320,
  wobble: 500,
  toolShake: 450,
  tagFloatPeriod: 3200,
  unlockSpinPeriod: 26000,
  unlockBobPeriod: 3200,
  unlockCheerPeriod: 1600,
  sparkleTwinklePeriod: 2400,
} as const;

export interface FlyingItemTween {
  readonly itemId: string;
  readonly itemType: ItemId;
  readonly fromX: number;
  readonly fromY: number;
  readonly toX: number;
  readonly toY: number;
  readonly startMs: number;
  readonly durationMs: number;
}

export interface BlockedBumpTween {
  readonly itemId: string;
  readonly blockerItemIds: readonly string[];
  readonly blockerObstacleIds: readonly string[];
  readonly startMs: number;
  readonly durationMs: number;
}

export interface MatchBurstTween {
  readonly x: number;
  readonly y: number;
  readonly startMs: number;
  readonly durationMs: number;
}

export interface SampledBurstParticle {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly alpha: number;
  readonly color: string;
}

function sampleBezierCoord(a1: number, a2: number, s: number): number {
  const inv = 1 - s;
  return 3 * inv * inv * s * a1 + 3 * inv * s * s * a2 + s * s * s;
}

function solveBezierParameter(x1: number, x2: number, targetX: number): number {
  let lo = 0;
  let hi = 1;
  let mid = targetX;
  for (let i = 0; i < 10; i++) {
    mid = (lo + hi) * 0.5;
    const est = sampleBezierCoord(x1, x2, mid);
    if (est < targetX) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return mid;
}

export function evaluateCubicBezier(
  p1x: number,
  p1y: number,
  p2x: number,
  p2y: number,
  t: number,
): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const s = solveBezierParameter(p1x, p2x, t);
  return sampleBezierCoord(p1y, p2y, s);
}

export function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - (1 - c) ** 3;
}

export function easeJellyBounce(t: number): number {
  return evaluateCubicBezier(0.34, 1.56, 0.64, 1, t);
}

export function easeTileFlight(t: number): number {
  return evaluateCubicBezier(0.3, 1.25, 0.5, 1, t);
}

export function easeBurstParticle(t: number): number {
  return evaluateCubicBezier(0.2, 0.8, 0.3, 1, t);
}

export function sampleButtonPressScale(
  pressed: boolean,
  releaseElapsedMs: number | null,
  reducedMotion: boolean,
): number {
  if (pressed) return 0.93;
  if (reducedMotion || releaseElapsedMs === null || releaseElapsedMs >= COZY_TWEEN_MS.jellyBounce) {
    return 1;
  }
  const p = Math.max(0, releaseElapsedMs / COZY_TWEEN_MS.jellyBounce);
  return 0.93 + 0.07 * easeJellyBounce(p);
}

export function sampleFlyingItem(
  tween: FlyingItemTween,
  nowMs: number,
  reducedMotion: boolean,
  targetScale = COZY_TOKENS.layout390x844.match3.tile.slotScale,
): {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly done: boolean;
} {
  const duration = Math.max(1, tween.durationMs || COZY_TWEEN_MS.flight);
  const rawT = (nowMs - tween.startMs) / duration;
  if (rawT >= 1 || reducedMotion) {
    return { x: tween.toX, y: tween.toY, scale: targetScale, done: rawT >= 1 };
  }
  const t = Math.max(0, rawT);
  const p = easeTileFlight(t);
  return {
    x: tween.fromX + (tween.toX - tween.fromX) * p,
    y: tween.fromY + (tween.toY - tween.fromY) * p,
    scale: 1 + (targetScale - 1) * p,
    done: false,
  };
}

export function sampleTilePopBurst(
  elapsedMs: number,
  reducedMotion: boolean,
  durationMs: number = COZY_TWEEN_MS.popBurst,
): { readonly scale: number; readonly alpha: number; readonly done: boolean } {
  const rawT = elapsedMs / Math.max(1, durationMs);
  if (rawT >= 1) return { scale: 0, alpha: 0, done: true };
  if (reducedMotion || rawT <= 0) return { scale: 0.9, alpha: 1, done: false };
  if (rawT < 0.4) {
    const k = easeJellyBounce(rawT / 0.4);
    return { scale: 0.9 + 0.3 * k, alpha: 1, done: false };
  }
  const k = (rawT - 0.4) / 0.6;
  return {
    scale: Math.max(0, 1.2 * (1 - k)),
    alpha: Math.max(0, 1 - k),
    done: false,
  };
}

export function sampleBurstParticles(
  burst: MatchBurstTween,
  nowMs: number,
  reducedMotion: boolean,
): readonly SampledBurstParticle[] {
  if (reducedMotion) return [];
  const duration = Math.max(1, burst.durationMs || COZY_TWEEN_MS.burstParticles);
  const rawT = (nowMs - burst.startMs) / duration;
  if (rawT <= 0 || rawT >= 1) return [];

  const p = easeBurstParticle(rawT);
  const palette = COZY_TOKENS.colors.burstPalette;
  const count = palette.length;
  const out: SampledBurstParticle[] = [];

  for (let k = 0; k < count; k++) {
    const angle = (k / count) * Math.PI * 2 + 0.3;
    const color = palette[k] ?? COZY_TOKENS.colors.honey;
    out.push({
      x: burst.x + Math.cos(angle) * 34 * p,
      y: burst.y + Math.sin(angle) * 30 * p,
      scale: Math.max(0, 0.6 * (1 - p)),
      alpha: Math.max(0, 1 - p),
      color,
    });
  }
  return out;
}

export function sampleShuffleFlip(
  elapsedMs: number,
  reducedMotion: boolean,
  durationMs: number = COZY_TWEEN_MS.shuffleFlip,
): { readonly scaleX: number; readonly swapped: boolean; readonly done: boolean } {
  const rawT = elapsedMs / Math.max(1, durationMs);
  if (rawT >= 1) return { scaleX: 1, swapped: true, done: true };
  if (reducedMotion || rawT <= 0) return { scaleX: 1, swapped: rawT >= 0.5, done: false };
  const eased = 0.5 - 0.5 * Math.cos(Math.PI * rawT);
  return {
    scaleX: Math.max(0.04, Math.abs(Math.cos(Math.PI * eased))),
    swapped: rawT >= 0.5,
    done: false,
  };
}

const WOBBLE_STOPS: readonly (readonly [number, number])[] = [
  [0, 0],
  [0.2, -7],
  [0.4, 6],
  [0.6, -4],
  [0.8, 2],
  [1, 0],
];

export function sampleWobbleDeg(
  elapsedMs: number,
  reducedMotion: boolean,
  durationMs: number = COZY_TWEEN_MS.wobble,
): number {
  if (reducedMotion || elapsedMs <= 0 || elapsedMs >= durationMs) return 0;
  const p = elapsedMs / Math.max(1, durationMs);
  for (let i = 0; i < WOBBLE_STOPS.length - 1; i++) {
    const cur = WOBBLE_STOPS[i];
    const nxt = WOBBLE_STOPS[i + 1];
    if (cur && nxt && p >= cur[0] && p <= nxt[0]) {
      const local = (p - cur[0]) / Math.max(0.001, nxt[0] - cur[0]);
      const smooth = 0.5 - 0.5 * Math.cos(Math.PI * local);
      return cur[1] + (nxt[1] - cur[1]) * smooth;
    }
  }
  return 0;
}

export function sampleTagFloatOffsetY(
  nowMs: number,
  tagIndex: number,
  reducedMotion: boolean,
): number {
  if (reducedMotion || nowMs <= 0) return 0;
  const oneBased = tagIndex + 1;
  const delayMs = oneBased % 3 === 0 ? -2200 : oneBased % 2 === 0 ? -1100 : 0;
  const period = COZY_TWEEN_MS.tagFloatPeriod;
  const phase = (((nowMs - delayMs) % period) + period) % period;
  const norm = phase / period;
  return -1 * (1 - Math.cos(norm * Math.PI * 2));
}
