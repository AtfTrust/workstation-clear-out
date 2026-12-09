import type { ItemId } from "../configs/types";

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

export interface StickyPeelTween {
  readonly x: number;
  readonly y: number;
  readonly startMs: number;
  readonly durationMs: number;
}

export interface MatchBurstTween {
  readonly x: number;
  readonly y: number;
  readonly accentHex: string;
  readonly comboStreak: number;
  readonly startMs: number;
  readonly durationMs: number;
}

export function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - (1 - clamped) ** 3;
}

export function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const clamped = Math.max(0, Math.min(1, t));
  return 1 + c3 * (clamped - 1) ** 3 + c1 * (clamped - 1) ** 2;
}

export function sampleFlyingItem(
  tween: FlyingItemTween,
  nowMs: number,
  reducedMotion: boolean,
): {
  readonly x: number;
  readonly y: number;
  readonly scaleX: number;
  readonly scaleY: number;
  readonly done: boolean;
} {
  const rawT = (nowMs - tween.startMs) / Math.max(1, tween.durationMs);
  if (rawT >= 1 || reducedMotion) {
    return { x: tween.toX, y: tween.toY, scaleX: 1, scaleY: 1, done: rawT >= 1 };
  }

  const p = easeOutCubic(rawT);
  const arcLift = Math.sin(p * Math.PI) * 36;
  const popScale = rawT < 0.24 ? 1 + Math.sin((rawT / 0.24) * Math.PI) * 0.14 : 1;
  const landSquash = p > 0.84 ? Math.sin(((p - 0.84) / 0.16) * Math.PI) * 0.13 : 0;

  return {
    x: tween.fromX + (tween.toX - tween.fromX) * p,
    y: tween.fromY + (tween.toY - tween.fromY) * p - arcLift,
    scaleX: popScale + landSquash,
    scaleY: popScale - landSquash * 0.85,
    done: false,
  };
}

export function sampleCoveredWiggle(progress: number, reducedMotion: boolean): number {
  if (reducedMotion || progress <= 0 || progress >= 1) return 0;
  return Math.sin(progress * Math.PI * 3) * (1 - progress) * 6;
}

export function sampleUncoverPop(progress: number, reducedMotion: boolean): number {
  if (reducedMotion || progress <= 0 || progress >= 1) return 1;
  return 0.86 + 0.14 * easeOutBack(progress);
}

export function sampleOrbitalShuffle(
  shuffleProgress: number,
  phaseSeed: number,
  reducedMotion: boolean,
): {
  readonly dx: number;
  readonly dy: number;
  readonly scaleDelta: number;
  readonly rotRad: number;
} {
  if (reducedMotion || shuffleProgress <= 0 || shuffleProgress >= 1) {
    return { dx: 0, dy: 0, scaleDelta: 0, rotRad: 0 };
  }
  const env = Math.sin(shuffleProgress * Math.PI);
  const angle = shuffleProgress * Math.PI * 2 + phaseSeed;
  return {
    dx: Math.cos(angle) * env * 12,
    dy: Math.sin(angle) * env * 9,
    scaleDelta: env * 0.14,
    rotRad: Math.sin(angle) * env * 0.22,
  };
}
