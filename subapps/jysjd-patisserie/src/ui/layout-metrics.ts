/**
 * Shared HUD geometry so the Diegetic Craft Layer (DOM) and the PixiJS stage agree
 * on exactly where the marble slab / salon may draw. The app shell should call
 * `computeViewportMetrics()` on every resize and pass the result to both
 * `IStageRenderer.resize()` and (via the view model) `IDiegeticUI.update()`.
 */
import type { ActiveScreenMode, ResponsiveLayoutMode, ViewportMetrics } from "../contracts/types";

export interface SafeAreaInsets {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

const ZERO_INSETS: SafeAreaInsets = { top: 0, right: 0, bottom: 0, left: 0 };

/** CSS-px heights of fixed diegetic furniture. Mirrored as CSS vars in `tokens.css`. */
export const HUD_METRICS = {
  desktopBreakpointPx: 1024,
  desktopMinHeightPx: 560,
  railHeightMobile: 64,
  railHeightDesktop: 76,
  utensilRackHeightMobile: 98,
  utensilRackHeightDesktop: 108,
  salonDockHeightMobile: 112,
  salonDockHeightDesktop: 120,
  salonRegisterHeightMobile: 70,
  triptychGutterPx: 14,
  stageMarginPx: 8,
} as const;

export function resolveLayoutMode(widthCss: number, heightCss: number): ResponsiveLayoutMode {
  return widthCss >= HUD_METRICS.desktopBreakpointPx && heightCss >= HUD_METRICS.desktopMinHeightPx
    ? "DESKTOP_TRIPTYCH"
    : "MOBILE_PORTRAIT";
}

export function triptychWingWidths(widthCss: number): { left: number; right: number } {
  const left = Math.round(Math.min(380, Math.max(272, widthCss * 0.235)));
  const right = Math.round(Math.min(360, Math.max(264, widthCss * 0.215)));
  return { left, right };
}

interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

function rect(x: number, y: number, width: number, height: number): Rect {
  return { x, y, width: Math.max(0, width), height: Math.max(0, height) };
}

function puzzleDesktopRects(w: number, h: number, inset: SafeAreaInsets) {
  const m = HUD_METRICS;
  const wings = triptychWingWidths(w);
  const top = inset.top + m.railHeightDesktop + m.triptychGutterPx;
  const bottom = h - inset.bottom - m.utensilRackHeightDesktop - m.stageMarginPx;
  const left = inset.left + wings.left + m.triptychGutterPx * 2;
  const right = w - inset.right - wings.right - m.triptychGutterPx * 2;
  const salonX = inset.left + m.triptychGutterPx;
  const salonY = top;
  return {
    stage: rect(left, top, right - left, bottom - top),
    salon: rect(salonX + 12, salonY + 44, wings.left - 24, Math.max(200, bottom - top - 102)),
  };
}

function puzzleMobileRect(w: number, h: number, inset: SafeAreaInsets): Rect {
  const m = HUD_METRICS;
  const top = inset.top + m.railHeightMobile + m.stageMarginPx;
  const bottom = h - inset.bottom - m.utensilRackHeightMobile - m.stageMarginPx;
  return rect(inset.left + m.stageMarginPx, top, w - inset.left - inset.right - m.stageMarginPx * 2, bottom - top);
}

function salonRect(w: number, h: number, inset: SafeAreaInsets, desktop: boolean): Rect {
  const m = HUD_METRICS;
  const top = inset.top + (desktop ? 0 : m.salonRegisterHeightMobile);
  const dock = desktop ? m.salonDockHeightDesktop : m.salonDockHeightMobile;
  const bottom = h - inset.bottom - dock * 0.55;
  return rect(inset.left, top, w - inset.left - inset.right, bottom - top);
}

export function computeViewportMetrics(
  widthCss: number,
  heightCss: number,
  dpr: number,
  mode: ActiveScreenMode,
  insets: SafeAreaInsets = ZERO_INSETS,
): ViewportMetrics {
  const layoutMode = resolveLayoutMode(widthCss, heightCss);
  const desktop = layoutMode === "DESKTOP_TRIPTYCH";
  const base = { widthCssPx: widthCss, heightCssPx: heightCss, dpr, layoutMode };
  if (mode === "SALON") {
    return { ...base, stageSafeRect: salonRect(widthCss, heightCss, insets, desktop), triptychLeftSalonRect: null };
  }
  if (desktop) {
    const rects = puzzleDesktopRects(widthCss, heightCss, insets);
    return { ...base, stageSafeRect: rects.stage, triptychLeftSalonRect: rects.salon };
  }
  return { ...base, stageSafeRect: puzzleMobileRect(widthCss, heightCss, insets), triptychLeftSalonRect: null };
}

/** Reads `env(safe-area-inset-*)` via a probe element (browser only). */
export function readSafeAreaInsets(): SafeAreaInsets {
  if (typeof document === "undefined") return ZERO_INSETS;
  const probe = document.createElement("div");
  probe.style.cssText =
    "position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)";
  document.body.appendChild(probe);
  const cs = getComputedStyle(probe);
  const insets: SafeAreaInsets = {
    top: Number.parseFloat(cs.paddingTop) || 0,
    right: Number.parseFloat(cs.paddingRight) || 0,
    bottom: Number.parseFloat(cs.paddingBottom) || 0,
    left: Number.parseFloat(cs.paddingLeft) || 0,
  };
  probe.remove();
  return insets;
}
