import { TRAY_CAPACITY } from "../core/tray/tray-machine";
import type { WindowMetrics } from "../infra/interfaces/platform-adapter";

export interface HitRegion {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface StageLayout {
  readonly winW: number;
  readonly winH: number;
  readonly dpr: number;
  readonly stageLeft: number;
  readonly stageW: number;
  readonly topY: number;
  readonly topH: number;
  readonly topMaxRightX: number;
  readonly subHudY: number;
  readonly deskAreaTop: number;
  readonly deskAreaBottom: number;
  readonly deskCellSize: number;
  readonly deskOriginX: number;
  readonly deskOriginY: number;
  readonly trayCapacity: number;
  readonly trayX: number;
  readonly trayY: number;
  readonly trayW: number;
  readonly trayH: number;
  readonly slotSize: number;
  readonly slotGap: number;
  readonly toolBarY: number;
  readonly toolBtnW: number;
  readonly toolBtnH: number;
  readonly toolGap: number;
}

export function computeStageLayout(
  metrics: WindowMetrics,
  gridCols = 4,
  gridRows = 5,
  trayCapacity = TRAY_CAPACITY,
): StageLayout {
  const winW = metrics.windowWidth;
  const winH = metrics.windowHeight;
  const dpr = Math.min(2.5, Math.max(1, metrics.pixelRatio));

  const stageW = metrics.isDesktopWide ? Math.min(winW, Math.round(winH * (9 / 16))) : winW;
  const stageLeft = Math.round((winW - stageW) / 2);

  const topY = Math.max(metrics.safeArea.top + 2, metrics.capsuleRect.top);
  const topH = Math.max(40, metrics.capsuleRect.height);
  const topMaxRightX = metrics.isDesktopWide
    ? stageLeft + stageW - 12
    : Math.min(stageLeft + stageW - 12, metrics.capsuleRect.left - 8);

  const subHudY = topY + topH + 5;
  const safeBottom = Math.min(winH - 8, metrics.safeArea.bottom);
  const toolBtnH = 48;
  const toolGap = 6;
  const toolBtnW = Math.min(74, Math.floor((stageW - 22 - toolGap * 4) / 5));
  const toolBarY = safeBottom - toolBtnH - 2;

  const cap = Math.max(7, trayCapacity);
  const trayH = 68;
  const trayW = stageW - 18;
  const trayX = stageLeft + 9;
  const trayY = toolBarY - 10 - trayH;

  const slotGap = cap >= 8 ? 3.5 : 5;
  const slotSize = Math.min(48, Math.floor((trayW - 16 - slotGap * (cap - 1)) / cap));

  const deskAreaTop = subHudY + 28;
  const deskAreaBottom = trayY - 14;
  const availW = stageW - 14;
  const availH = Math.max(210, deskAreaBottom - deskAreaTop);

  const maxCellW = Math.floor(availW / Math.max(3, gridCols));
  const maxCellH = Math.floor((availH - 10) / Math.max(3, gridRows));
  const deskCellSize = Math.max(46, Math.min(82, maxCellW, maxCellH));

  const gridPixelW = deskCellSize * gridCols;
  const gridPixelH = deskCellSize * gridRows;
  const deskOriginX = Math.round(stageLeft + (stageW - gridPixelW) / 2);
  const deskOriginY = Math.round(deskAreaTop + (availH - gridPixelH) / 2 + 4);

  return {
    winW,
    winH,
    dpr,
    stageLeft,
    stageW,
    topY,
    topH,
    topMaxRightX,
    subHudY,
    deskAreaTop,
    deskAreaBottom,
    deskCellSize,
    deskOriginX,
    deskOriginY,
    trayCapacity: cap,
    trayX,
    trayY,
    trayW,
    trayH,
    slotSize,
    slotGap,
    toolBarY,
    toolBtnW,
    toolBtnH,
    toolGap,
  };
}

export function getHalfGridCenter(
  layout: StageLayout,
  hx: number,
  hy: number,
  layer = 0,
): { readonly x: number; readonly y: number } {
  return {
    x: layout.deskOriginX + (hx * 0.5 + 0.5) * layout.deskCellSize,
    y: layout.deskOriginY + (hy * 0.5 + 0.5) * layout.deskCellSize - layer * 4.5,
  };
}

export function getTraySlotCenter(
  layout: StageLayout,
  slotIndex: number,
  trayCapacity = layout.trayCapacity,
): { readonly x: number; readonly y: number } {
  const cap = Math.max(7, trayCapacity);
  const gap = cap >= 8 ? 3.5 : layout.slotGap;
  const slotS = Math.min(48, Math.floor((layout.trayW - 16 - gap * (cap - 1)) / cap));
  const totalSlotsW = cap * slotS + (cap - 1) * gap;
  const startX = layout.trayX + (layout.trayW - totalSlotsW) / 2;
  return {
    x: startX + slotIndex * (slotS + gap) + slotS / 2,
    y: layout.trayY + layout.trayH / 2 + 1.5,
  };
}
