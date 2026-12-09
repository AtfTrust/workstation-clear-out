import type { CopyCatalog, DeskItem } from "../configs/types";
import type { StageProgressInfo } from "../core/meta";
import type { SessionState } from "../core/session-reducer";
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
  readonly copy: CopyCatalog;
  readonly pressedItemId: string | null;
  readonly hintedIds: ReadonlySet<string>;
  readonly uncoverStartById: ReadonlyMap<string, number>;
  readonly bump: BlockedBumpTween | null;
  readonly shuffleProgress: number;
  readonly comboStreak: number;
  readonly comboRemainRatio: number;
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

function drawItemsAtLayer(
  p: PlaySceneRenderParams,
  sortedItems: readonly DeskItem[],
  layer: number,
  activeBump: BlockedBumpTween | null,
  blockerItemSet: ReadonlySet<string>,
): void {
  const maxLayer = Math.max(0, p.session.desk.maxLayer);
  for (const item of sortedItems) {
    if (item.layer !== layer) continue;
    const isFloating = p.session.floatingIds.has(item.id);
    drawDeskItemTile(p.ctx, p.art, p.layout, item, {
      isFloating,
      isPressed: p.pressedItemId === item.id,
      isHighlightedBlocker: blockerItemSet.has(item.id),
      isHinted: p.hintedIds.has(item.id),
      maxLayer,
      uncoverPopProgress: isFloating
        ? resolveUncoverProgress(p.uncoverStartById, item.id, p.nowMs)
        : 1,
      bump: activeBump,
      shuffleProgress: p.shuffleProgress,
      nowMs: p.nowMs,
      reducedMotion: p.reducedMotion,
    });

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
  drawTopStageHud(
    p.ctx,
    p.layout,
    p.stageInfo,
    p.isDaily,
    p.session.clearedTriplets * 3,
    p.session.totalItems,
    p.audioActive,
    p.hitRegions,
  );

  drawLayeredBoardEntities(p);

  drawLiveComboBanner(p.ctx, p.layout, p.comboStreak, p.comboRemainRatio);

  const inFlightIds = new Set(p.flights.map((f) => f.itemId));
  drawCardboardOrganizerBox(
    p.ctx,
    p.art,
    p.layout,
    p.session.tray,
    inFlightIds,
    p.boxJumpOffset,
    p.nowMs,
    p.reducedMotion,
  );

  drawMatchActionToolbar(
    p.ctx,
    p.layout,
    {
      copy: p.copy,
      freeUndos: p.session.freeUndosRemaining,
      freeShuffles: p.session.freeShufflesRemaining,
      adProtected: p.session.config.adProtected,
      canUndo: p.session.history.length > 0,
      canShuffle: p.session.desk.items.length > 1,
      undoFlutterOffset: p.undoFlutterOffset,
    },
    p.hitRegions,
  );

  drawPeelingStickiesLayer(p.ctx, p.peels, p.nowMs, p.reducedMotion);
  drawFlyingItemsLayer(p.ctx, p.art, p.layout, p.flights, p.nowMs, p.reducedMotion);
  drawMatchBurstsLayer(p.ctx, p.art ? p.bursts : p.bursts, p.nowMs, p.reducedMotion);
}
