import type { ItemId, SlideDirection } from "../configs/types";
import type { GridPoint } from "../core/rules";

export interface FlyingItemTween {
  readonly itemId: string;
  readonly itemType: ItemId;
  readonly fromX: number;
  readonly fromY: number;
  readonly exitX: number;
  readonly exitY: number;
  readonly toX: number;
  readonly toY: number;
  readonly startMs: number;
  readonly durationMs: number;
  readonly swipedByCat: boolean;
}

export interface BlockedBumpTween {
  readonly itemId: string;
  readonly blockerItemId: string | null;
  readonly blockerObstacleId: string | null;
  readonly direction: SlideDirection;
  readonly rayCells: readonly GridPoint[];
  readonly blockerCell: GridPoint | null;
  readonly startMs: number;
  readonly durationMs: number;
}

export interface StickyPeelTween {
  readonly x: number;
  readonly y: number;
  readonly startMs: number;
  readonly durationMs: number;
}

export interface TrayPopTween {
  readonly slotIndex: number;
  readonly itemType: ItemId;
  readonly x: number;
  readonly y: number;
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

  if (rawT < 0.36) {
    const p = easeOutCubic(rawT / 0.36);
    return {
      x: tween.fromX + (tween.exitX - tween.fromX) * p,
      y: tween.fromY + (tween.exitY - tween.fromY) * p,
      scaleX: 1.04,
      scaleY: 0.96,
      done: false,
    };
  }

  const p = easeOutCubic((rawT - 0.36) / 0.64);
  const arcLift = Math.sin(p * Math.PI) * 18;
  const landSquash = p > 0.84 ? Math.sin(((p - 0.84) / 0.16) * Math.PI) * 0.11 : 0;

  return {
    x: tween.exitX + (tween.toX - tween.exitX) * p,
    y: tween.exitY + (tween.toY - tween.exitY) * p - arcLift,
    scaleX: 1 + landSquash,
    scaleY: 1 - landSquash * 0.85,
    done: false,
  };
}

export function sampleBumpOffset(
  direction: SlideDirection,
  progress: number,
  reducedMotion: boolean,
): { readonly dx: number; readonly dy: number } {
  if (reducedMotion || progress >= 1) return { dx: 0, dy: 0 };
  const amp = Math.sin(progress * Math.PI) * (1 - progress * 0.4) * 8;
  switch (direction) {
    case "UP":
      return { dx: 0, dy: -amp };
    case "DOWN":
      return { dx: 0, dy: amp };
    case "LEFT":
      return { dx: -amp, dy: 0 };
    case "RIGHT":
      return { dx: amp, dy: 0 };
  }
}
