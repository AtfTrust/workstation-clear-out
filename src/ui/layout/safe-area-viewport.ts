import type { WindowMetrics } from "../../infra/interfaces/platform-adapter";

export interface SafeViewportLayout {
  readonly viewportLeft: number;
  readonly viewportTop: number;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  readonly headerTopY: number;
  readonly headerMaxRightX: number;
  readonly trayBottomY: number;
  readonly sideDeskMatWidth: number;
  readonly enableMouseHover: boolean;
}

export const MIN_CAPSULE_GAP_PX = 8;
export const MIN_HOME_INDICATOR_GAP_PX = 12;
const TARGET_ASPECT = 9 / 16;

export function computeSafeViewportLayout(metrics: Readonly<WindowMetrics>): SafeViewportLayout {
  const winW = Math.max(320, metrics.windowWidth);
  const winH = Math.max(568, metrics.windowHeight);

  let viewportWidth = winW;
  const viewportHeight = winH;
  let viewportLeft = 0;

  if (metrics.isDesktopWide) {
    viewportWidth = Math.round(winH * TARGET_ASPECT);
    viewportLeft = Math.round((winW - viewportWidth) / 2);
  }

  const sideDeskMatWidth = Math.max(0, viewportLeft);
  const headerTopY = Math.max(metrics.safeArea.top + MIN_CAPSULE_GAP_PX, metrics.capsuleRect.top);
  const capsuleRelativeLeft = metrics.capsuleRect.left - viewportLeft;
  const headerMaxRightX = metrics.isDesktopWide
    ? viewportWidth - 16
    : Math.min(viewportWidth - 16, capsuleRelativeLeft - MIN_CAPSULE_GAP_PX);

  const safeBottom = Math.min(winH, metrics.safeArea.bottom);
  const trayBottomY = safeBottom - MIN_HOME_INDICATOR_GAP_PX;

  return {
    viewportLeft,
    viewportTop: 0,
    viewportWidth,
    viewportHeight,
    headerTopY,
    headerMaxRightX,
    trayBottomY,
    sideDeskMatWidth,
    enableMouseHover: metrics.isDesktopWide
  };
}
