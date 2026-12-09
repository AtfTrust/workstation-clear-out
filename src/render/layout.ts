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
  readonly deskAreaTop: number;
  readonly deskAreaBottom: number;
  readonly deskCellSize: number;
  readonly deskOriginX: number;
  readonly deskOriginY: number;
  readonly trayX: number;
  readonly trayY: number;
  readonly trayW: number;
  readonly trayH: number;
  readonly slotSize: number;
  readonly slotGap: number;
  readonly undoX: number;
  readonly undoY: number;
  readonly undoW: number;
  readonly undoH: number;
}

export function computeStageLayout(
  metrics: WindowMetrics,
  gridCols = 5,
  gridRows = 6,
): StageLayout {
  const winW = metrics.windowWidth;
  const winH = metrics.windowHeight;
  const dpr = Math.min(2.5, Math.max(1, metrics.pixelRatio));

  const stageW = metrics.isDesktopWide ? Math.min(winW, Math.round(winH * (9 / 16))) : winW;
  const stageLeft = Math.round((winW - stageW) / 2);

  const topY = Math.max(metrics.safeArea.top + 4, metrics.capsuleRect.top);
  const topH = Math.max(40, metrics.capsuleRect.height);
  const topMaxRightX = metrics.isDesktopWide
    ? stageLeft + stageW - 14
    : Math.min(stageLeft + stageW - 14, metrics.capsuleRect.left - 10);

  const safeBottom = Math.min(winH - 10, metrics.safeArea.bottom);
  const undoH = 48;
  const undoW = 122;
  const undoY = safeBottom - undoH - 4;
  const undoX = stageLeft + stageW - 16 - undoW;

  const trayH = 74;
  const trayW = stageW - 28;
  const trayX = stageLeft + 14;
  const trayY = undoY - 12 - trayH;

  const slotGap = 5;
  const slotSize = Math.min(
    48,
    Math.floor((trayW - 22 - slotGap * (TRAY_CAPACITY - 1)) / TRAY_CAPACITY),
  );

  const deskAreaTop = topY + topH + 14;
  const deskAreaBottom = trayY - 16;
  const availW = stageW - 32;
  const availH = Math.max(200, deskAreaBottom - deskAreaTop);

  const maxCellW = Math.floor(availW / Math.max(3, gridCols));
  const maxCellH = Math.floor(availH / Math.max(3, gridRows));
  const deskCellSize = Math.max(48, Math.min(76, maxCellW, maxCellH));

  const gridPixelW = deskCellSize * gridCols;
  const gridPixelH = deskCellSize * gridRows;
  const deskOriginX = Math.round(stageLeft + (stageW - gridPixelW) / 2);
  const deskOriginY = Math.round(deskAreaTop + (availH - gridPixelH) / 2);

  return {
    winW,
    winH,
    dpr,
    stageLeft,
    stageW,
    topY,
    topH,
    topMaxRightX,
    deskAreaTop,
    deskAreaBottom,
    deskCellSize,
    deskOriginX,
    deskOriginY,
    trayX,
    trayY,
    trayW,
    trayH,
    slotSize,
    slotGap,
    undoX,
    undoY,
    undoW,
    undoH,
  };
}

export function getGridCellCenter(
  layout: StageLayout,
  col: number,
  row: number,
): { readonly x: number; readonly y: number } {
  return {
    x: layout.deskOriginX + (col + 0.5) * layout.deskCellSize,
    y: layout.deskOriginY + (row + 0.5) * layout.deskCellSize,
  };
}

export function getTraySlotCenter(
  layout: StageLayout,
  slotIndex: number,
): { readonly x: number; readonly y: number } {
  const totalSlotsW = TRAY_CAPACITY * layout.slotSize + (TRAY_CAPACITY - 1) * layout.slotGap;
  const startX = layout.trayX + (layout.trayW - totalSlotsW) / 2;
  return {
    x: startX + slotIndex * (layout.slotSize + layout.slotGap) + layout.slotSize / 2,
    y: layout.trayY + layout.trayH / 2 + 2,
  };
}
