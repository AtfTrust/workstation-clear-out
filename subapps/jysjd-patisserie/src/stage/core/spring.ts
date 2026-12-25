/**
 * Analytical (closed-form) damped harmonic oscillator.
 *
 *   m·ẍ = -k·(x - target) - c·ẋ
 *
 * Each step integrates the exact solution over `dt`, so motion is
 * frame-rate independent (identical at 60Hz / 120Hz / dropped frames) and
 * unconditionally stable for any stiffness. Zero allocations per step.
 */
import type { SpringPreset } from "../../contracts/types";

export const SPRING_PRESETS = {
  hoverLift: { stiffness: 540, damping: 28, mass: 1 },
  platterLand: { stiffness: 680, damping: 24, mass: 1 },
  slotShift: { stiffness: 620, damping: 30, mass: 1 },
  trayGroup: { stiffness: 420, damping: 28, mass: 1 },
  shudder: { stiffness: 680, damping: 24, mass: 1 },
  camera: { stiffness: 90, damping: 19, mass: 1 },
  soft: { stiffness: 160, damping: 22, mass: 1 },
} as const satisfies Record<string, SpringPreset>;

const EPS = 1e-4;

export class Spring {
  x: number;
  v = 0;
  target: number;
  k: number;
  c: number;
  m: number;

  constructor(initial: number, preset: SpringPreset = SPRING_PRESETS.soft) {
    this.x = initial;
    this.target = initial;
    this.k = preset.stiffness;
    this.c = preset.damping;
    this.m = preset.mass;
  }

  setPreset(preset: SpringPreset): void {
    this.k = preset.stiffness;
    this.c = preset.damping;
    this.m = preset.mass;
  }

  snap(value: number): void {
    this.x = value;
    this.target = value;
    this.v = 0;
  }

  impulse(velocity: number): void {
    this.v += velocity;
  }

  get settled(): boolean {
    return Math.abs(this.x - this.target) < EPS && Math.abs(this.v) < EPS;
  }

  step(dt: number): number {
    if (dt <= 0 || this.settled) {
      if (this.settled) this.x = this.target;
      return this.x;
    }
    const y0 = this.x - this.target;
    const out = solveSpring(y0, this.v, this.k, this.c, this.m, dt);
    this.x = this.target + out.y;
    this.v = out.v;
    return this.x;
  }
}

const scratch = { y: 0, v: 0 };

/** Exact solution of the homogeneous oscillator after `t` seconds. Reuses a scratch object. */
export function solveSpring(
  y0: number,
  v0: number,
  k: number,
  c: number,
  m: number,
  t: number,
): { y: number; v: number } {
  const w0 = Math.sqrt(k / m);
  const zeta = c / (2 * Math.sqrt(k * m));
  if (zeta < 1 - 1e-6) return underdamped(y0, v0, w0, zeta, t);
  if (zeta > 1 + 1e-6) return overdamped(y0, v0, w0, zeta, t);
  return critical(y0, v0, w0, t);
}

function underdamped(y0: number, v0: number, w0: number, zeta: number, t: number) {
  const wd = w0 * Math.sqrt(1 - zeta * zeta);
  const a = y0;
  const b = (v0 + zeta * w0 * y0) / wd;
  const e = Math.exp(-zeta * w0 * t);
  const cs = Math.cos(wd * t);
  const sn = Math.sin(wd * t);
  scratch.y = e * (a * cs + b * sn);
  scratch.v = e * ((b * wd - zeta * w0 * a) * cs - (a * wd + zeta * w0 * b) * sn);
  return scratch;
}

function critical(y0: number, v0: number, w0: number, t: number) {
  const a = y0;
  const b = v0 + w0 * y0;
  const e = Math.exp(-w0 * t);
  scratch.y = (a + b * t) * e;
  scratch.v = (b - w0 * (a + b * t)) * e;
  return scratch;
}

function overdamped(y0: number, v0: number, w0: number, zeta: number, t: number) {
  const s = Math.sqrt(zeta * zeta - 1);
  const r1 = -w0 * (zeta - s);
  const r2 = -w0 * (zeta + s);
  const c1 = (v0 - r2 * y0) / (r1 - r2);
  const c2 = y0 - c1;
  const e1 = Math.exp(r1 * t);
  const e2 = Math.exp(r2 * t);
  scratch.y = c1 * e1 + c2 * e2;
  scratch.v = c1 * r1 * e1 + c2 * r2 * e2;
  return scratch;
}

/** 2D convenience pair. */
export class Spring2 {
  readonly x: Spring;
  readonly y: Spring;
  constructor(x: number, y: number, preset: SpringPreset = SPRING_PRESETS.soft) {
    this.x = new Spring(x, preset);
    this.y = new Spring(y, preset);
  }
  setTarget(x: number, y: number): void {
    this.x.target = x;
    this.y.target = y;
  }
  snap(x: number, y: number): void {
    this.x.snap(x);
    this.y.snap(y);
  }
  setPreset(preset: SpringPreset): void {
    this.x.setPreset(preset);
    this.y.setPreset(preset);
  }
  step(dt: number): void {
    this.x.step(dt);
    this.y.step(dt);
  }
}

/**
 * Registry stepping many springs with a single call (owned by the renderer).
 * Springs are registered once (no per-frame allocation) and removed on view disposal.
 */
export class SpringSystem {
  private readonly springs = new Set<Spring>();

  create(initial: number, preset: SpringPreset = SPRING_PRESETS.soft): Spring {
    const s = new Spring(initial, preset);
    this.springs.add(s);
    return s;
  }

  adopt(spring: Spring): Spring {
    this.springs.add(spring);
    return spring;
  }

  release(spring: Spring): void {
    this.springs.delete(spring);
  }

  stepAll(dt: number): void {
    for (const s of this.springs) s.step(dt);
  }

  get size(): number {
    return this.springs.size;
  }
}

/** Damped horizontal micro-shudder (blocked tap): ±amp px over durationMs. */
export function shudderOffset(elapsedMs: number, durationMs: number, ampPx: number): number {
  if (elapsedMs < 0 || elapsedMs >= durationMs) return 0;
  const t = elapsedMs / durationMs;
  return Math.sin(t * Math.PI * 6) * ampPx * (1 - t) * (1 - t);
}

export function easeOutCubic(t: number): number {
  const u = 1 - Math.min(1, Math.max(0, t));
  return 1 - u * u * u;
}

export function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * Math.min(1, Math.max(0, t))) - 1) / 2;
}

export function clamp01(t: number): number {
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Frame-rate independent exponential smoothing factor. */
export function expAlpha(rate: number, dt: number): number {
  return 1 - Math.exp(-rate * dt);
}
