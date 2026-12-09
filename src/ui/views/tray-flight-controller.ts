export const FLIGHT_DURATION_MS = 180;
export const SLOT_SHIFT_DURATION_MS = 110;
export const REVIVE_CLOSE_BTN_MIN_PT = 32;

export interface Point2D {
  readonly x: number;
  readonly y: number;
}

export interface FlightSample {
  readonly x: number;
  readonly y: number;
  readonly scaleX: number;
  readonly scaleY: number;
  readonly completed: boolean;
}

function cubicBezier(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
}

export function sampleFlightTrajectory(
  from: Readonly<Point2D>,
  to: Readonly<Point2D>,
  elapsedMs: number
): FlightSample {
  const totalBounceMs = FLIGHT_DURATION_MS + 90;
  if (elapsedMs < FLIGHT_DURATION_MS) {
    const t = Math.max(0, Math.min(1, elapsedMs / FLIGHT_DURATION_MS));
    const midX = (from.x + to.x) / 2;
    const liftY = Math.min(from.y, to.y) - 72;
    const x = cubicBezier(from.x, from.x * 0.65 + midX * 0.35, to.x * 0.75 + midX * 0.25, to.x, t);
    const y = cubicBezier(from.y, liftY, liftY + 24, to.y, t);
    return { x, y, scaleX: 1.04, scaleY: 1.04, completed: false };
  }

  if (elapsedMs < totalBounceMs) {
    const bt = (elapsedMs - FLIGHT_DURATION_MS) / 90;
    const scale = bt < 0.45 ? 1.08 - (0.14 * bt) / 0.45 : 0.94 + (0.06 * (bt - 0.45)) / 0.55;
    return {
      x: to.x,
      y: to.y,
      scaleX: scale,
      scaleY: 2 - scale,
      completed: false
    };
  }

  return { x: to.x, y: to.y, scaleX: 1, scaleY: 1, completed: true };
}

export function sampleSlotShiftOffset(fromX: number, toX: number, elapsedMs: number): number {
  const t = Math.max(0, Math.min(1, elapsedMs / SLOT_SHIFT_DURATION_MS));
  const easeOut = 1 - (1 - t) * (1 - t);
  return fromX + (toX - fromX) * easeOut;
}
