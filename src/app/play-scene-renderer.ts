import type { CopyCatalog, DeskItem, PropInventory, PropKind } from "../configs/types";
import { type StageProgressInfo, computeWorkClockStatus } from "../core/meta";
import { extractMagnetTriplet } from "../core/rules";
import { type SessionState, getEffectiveTrayCapacity } from "../core/session-reducer";
import { EXPANDED_TRAY_CAPACITY } from "../core/tray/tray-machine";
import type { ArtRegistry } from "../render/assets";
import {
  drawDeskItemTile,
  drawDeskObstacle,
  drawDeskStageBackground,
  drawSleepingCatBadges,
  drawTopStageHud,
} from "../render/desk-painter";
import { type HitRegion, type StageLayout, getHalfGridCenter } from "../render/layout";
import {
  drawCardboardOrganizerBox,
  drawFlyingItemsLayer,
  drawLiveComboBanner,
  drawMatchActionToolbar,
  drawMatchBurstsLayer,
  drawPeelingStickiesLayer,
} from "../render/tray-and-cat-painter";
import type {
  BlockedBumpTween,
  FlyingItemTween,
  MatchBurstTween,
  StickyPeelTween,
} from "../render/tween";

export interface PlaySceneRenderParams {
  readonly ctx: CanvasRenderingContext2D;
  readonly art: ArtRegistry;
  readonly layout: StageLayout;
  readonly session: SessionState;
  readonly stageInfo: StageProgressInfo;
  readonly isDaily: boolean;
  readonly audioActive: boolean;
  readonly walletCoins: number;
  readonly inventory: PropInventory;
  readonly pendingPurchaseProp: PropKind | null;
  readonly controlsLocked: boolean;
  readonly idleMs: number;
  readonly copy: CopyCatalog;
  readonly pressedItemId: string | null;
  readonly hintedIds: ReadonlySet<string>;
  readonly uncoverStartById: ReadonlyMap<string, number>;
  readonly bump: BlockedBumpTween | null;
  readonly shuffleProgress: number;
  readonly comboStreak: number;
  readonly comboRemainRatio: number;
  readonly cheerBannerText: string;
  readonly cheerRemainRatio: number;
  readonly flights: readonly FlyingItemTween[];
  readonly peels: readonly StickyPeelTween[];
  readonly bursts: readonly MatchBurstTween[];
  readonly boxJumpOffset: number;
  readonly undoFlutterOffset: number;
  readonly nowMs: number;
  readonly reducedMotion: boolean;
  readonly hitRegions: HitRegion[];
}

const UNCOVER_POP_DURATION_MS = 240;

function sortItemsBottomToTop(items: readonly DeskItem[]): DeskItem[] {
  return [...items].sort((a, b) => a.layer - b.layer || a.hy - b.hy || a.hx - b.hx);
}

function resolveUncoverProgress(
  uncoverStartById: ReadonlyMap<string, number>,
  itemId: string,
  nowMs: number,
): number {
  const started = uncoverStartById.get(itemId);
  if (started === undefined) return 1;
  return Math.max(0, Math.min(1, (nowMs - started) / UNCOVER_POP_DURATION_MS));
}

function paintSingleBoardTile(
  p: PlaySceneRenderParams,
  item: DeskItem,
  maxLayer: number,
  activeBump: BlockedBumpTween | null,
  blockerItemSet: ReadonlySet<string>,
): void {
  const isFloating = p.session.floatingIds.has(item.id);
  drawDeskItemTile(p.ctx, p.art, p.layout, item, {
    isFloating,
    isPressed: !p.controlsLocked && p.pressedItemId === item.id,
    isHighlightedBlocker: blockerItemSet.has(item.id),
    isHinted: !p.controlsLocked && p.hintedIds.has(item.id),
    maxLayer,
    uncoverPopProgress: isFloating
      ? resolveUncoverProgress(p.uncoverStartById, item.id, p.nowMs)
      : 1,
    bump: activeBump,
    shuffleProgress: p.shuffleProgress,
    nowMs: p.nowMs,
    reducedMotion: p.reducedMotion,
  });

  if (!p.controlsLocked) {
    const pt = getHalfGridCenter(p.layout, item.hx, item.hy, item.layer);
    const hitSize = isFloating ? p.layout.deskCellSize - 2 : p.layout.deskCellSize - 10;
    p.hitRegions.push({
      id: `TILE_${item.id}`,
      x: pt.x - hitSize / 2,
      y: pt.y - hitSize / 2,
      w: hitSize,
      h: hitSize,
    });
  }
}

function drawItemsAtLayer(
  p: PlaySceneRenderParams,
  sortedItems: readonly DeskItem[],
  layer: number,
  activeBump: BlockedBumpTween | null,
  blockerItemSet: ReadonlySet<string>,
): void {
  const maxLayer = Math.max(0, p.session.desk.maxLayer);
  for (const item of sortedItems) {
    if (item.layer === layer) {
      paintSingleBoardTile(p, item, maxLayer, activeBump, blockerItemSet);
    }
  }
}

function drawObstaclesAtLayer(
  p: PlaySceneRenderParams,
  layer: number,
  blockerObsSet: ReadonlySet<string>,
): void {
  for (const obs of p.session.desk.obstacles) {
    if (obs.layer !== layer) continue;
    drawDeskObstacle(
      p.ctx,
      p.art,
      p.layout,
      obs,
      blockerObsSet.has(obs.id),
      p.nowMs,
      p.reducedMotion,
    );
  }
}

function drawLayeredBoardEntities(p: PlaySceneRenderParams): void {
  const activeBump = p.bump && p.nowMs - p.bump.startMs < p.bump.durationMs ? p.bump : null;
  const blockerItemSet = new Set(activeBump ? activeBump.blockerItemIds : []);
  const blockerObsSet = new Set(activeBump ? activeBump.blockerObstacleIds : []);

  const sortedItems = sortItemsBottomToTop(p.session.desk.items);
  const maxLayer = Math.max(p.session.desk.maxLayer, 0);

  for (let layer = 0; layer <= maxLayer; layer += 1) {
    drawItemsAtLayer(p, sortedItems, layer, activeBump, blockerItemSet);
    drawObstaclesAtLayer(p, layer, blockerObsSet);
  }

  drawSleepingCatBadges(p.ctx, p.layout, p.session.desk.obstacles);
}

export function renderPlayDeskScene(p: PlaySceneRenderParams): void {
  drawDeskStageBackground(p.ctx, p.art, p.layout);
  const clock = computeWorkClockStatus(p.session.elapsedMs, p.session.config.parTimeSec ?? 120);

  drawTopStageHud(
    p.ctx,
    p.layout,
    {
      stageInfo: p.stageInfo,
      isDaily: p.isDaily,
      clearedItems: p.session.clearedTriplets * 3,
      totalItems: p.session.totalItems,
      waveNumber: p.session.waveIndex + 1,
      totalWaves: p.session.totalWaves,
      clock,
      walletCoins: p.walletCoins,
      sessionCoins: p.session.earnedCoins,
      audioActive: p.audioActive,
      controlsLocked: p.controlsLocked,
      nowMs: p.nowMs,
    },
    p.hitRegions,
  );

  drawLayeredBoardEntities(p);

  drawLiveComboBanner(
    p.ctx,
    p.layout,
    p.comboStreak,
    p.comboRemainRatio,
    p.cheerBannerText,
    p.cheerRemainRatio,
  );

  const hasBoardCat = p.session.desk.obstacles.some(
    (o) => o.kind === "sleeping_cat" && o.remainingZzz > 0,
  );
  const inFlightIds = new Set(p.flights.map((f) => f.itemId));
  drawCardboardOrganizerBox(p.ctx, p.art, p.layout, {
    slots: p.session.tray,
    trayCapacity: p.session.trayCapacity,
    sealedSlots: p.session.sealedSlots,
    sealStepsRemaining: p.session.sealStepsRemaining,
    hasBoardCat,
    inFlightItemIds: inFlightIds,
    boxJumpOffset: p.boxJumpOffset,
    cheerBannerText: p.cheerBannerText,
    cheerRemainRatio: p.cheerRemainRatio,
    nowMs: p.nowMs,
    reducedMotion: p.reducedMotion,
  });

  const effCap = getEffectiveTrayCapacity(p.session);
  const trayDanger = p.session.tray.length >= effCap - 2;
  const idleStuck = p.idleMs >= 5000 && p.session.desk.items.length > 0;
  const crisisReason = trayDanger
    ? "盒快满了！可用道具救急"
    : idleStuck
      ? "卡住了？试试凑三或洗牌"
      : "";
  const canMagnet =
    p.session.desk.items.length > 0 &&
    extractMagnetTriplet(p.session.desk, p.session.tray, p.session.floatingIds) !== null;

  drawMatchActionToolbar(
    p.ctx,
    p.layout,
    {
      copy: p.copy,
      inventory: p.inventory,
      coins: p.walletCoins,
      adProtected: p.session.config.adProtected,
      canUndo: p.session.history.length > 0,
      canShuffle: p.session.desk.items.length > 1,
      canMagnet,
      canExpand: p.session.trayCapacity < EXPANDED_TRAY_CAPACITY,
      crisisActive: trayDanger || idleStuck,
      crisisReason,
      pendingPurchaseProp: p.pendingPurchaseProp,
      controlsLocked: p.controlsLocked,
      undoFlutterOffset: p.undoFlutterOffset,
      nowMs: p.nowMs,
      reducedMotion: p.reducedMotion,
    },
    p.session.trayCapacity,
    p.hitRegions,
  );

  drawPeelingStickiesLayer(p.ctx, p.peels, p.nowMs, p.reducedMotion);
  drawFlyingItemsLayer(p.ctx, p.art, p.layout, p.flights, p.nowMs, p.reducedMotion);
  drawMatchBurstsLayer(p.ctx, p.bursts, p.nowMs, p.reducedMotion);
}
