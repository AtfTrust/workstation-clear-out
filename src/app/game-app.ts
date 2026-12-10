import {
  type AsciiLevelConfig,
  type AudioCueId,
  type BgmMood,
  type CopyCatalog,
  type CozyAtlasManifest,
  type CozyViewId,
  type DailyTaskId,
  type DecorId,
  type FacilitiesCatalog,
  type FacilityId,
  type FilterCategoryId,
  type FontMetricsTable,
  PROP_PRICES,
  type PropKind,
  type SaveV4,
} from "../configs/types";
import {
  type CozyBoardTileInput,
  type CozyLayoutInput,
  type CozyLayoutRects,
  computeCozyLayout,
} from "../core/cozy-layout";
import { generateDailyDesk } from "../core/daily";
import { type SessionState, isSessionBusy, replayActionLog } from "../core/session-reducer";
import {
  claimShopPassiveRevenue,
  computePendingShopRevenue,
  ensureShopRevenueAnchor,
  formatCompactCurrency,
  isAnyDailyTaskClaimable,
  isDailyCheckInClaimable,
} from "../core/teashop-meta";
import { DANGER_SLOT_THRESHOLD } from "../core/tray/tray-machine";
import type { PlatformAdapter } from "../infra/interfaces/platform-adapter";
import type { CozyArtRegistry } from "../render/assets";
import { type HitRegion, findTopHitRegion, pushHitRegion } from "../render/jelly-components";
import { drawMatch3View } from "../render/match3-view-painter";
import {
  drawBoxFullModal,
  drawCheckInModal,
  drawDailyTasksModal,
  drawPauseModal,
  drawShelfCatalogModal,
  drawStageClearModal,
  drawStageMapModal,
} from "../render/overlay-painter";
import { drawShopView } from "../render/shop-view-painter";
import { drawUnlockModalView } from "../render/unlock-modal-painter";
import { drawUpgradeDrawerView } from "../render/upgrade-drawer-painter";
import { type OverlayId, OverlayStack } from "./overlay-stack";
import { PlayController } from "./play-controller";
import { ShopController } from "./shop-controller";
import { TutorialDirector } from "./tutorial-director";

export type PrimarySceneId = "SHOP" | "MATCH3";

export interface ViewportBufferMetrics {
  readonly winW: number;
  readonly winH: number;
  readonly dpr: number;
}

export interface GameAppOptions {
  readonly platform: PlatformAdapter;
  readonly art: CozyArtRegistry;
  readonly levels: readonly AsciiLevelConfig[];
  readonly catalog: FacilitiesCatalog;
  readonly copy: CopyCatalog;
  readonly fontMetrics: FontMetricsTable;
  readonly manifest?: CozyAtlasManifest | null;
  readonly renderMockCapsule?: boolean;
  readonly todayIsoProvider?: () => string;
}

const DRAG_SCROLL_THRESHOLD_PX = 10;

function defaultTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function buildFallbackLevel(): AsciiLevelConfig {
  return {
    id: "stage-001",
    index: 0,
    chapter: 1,
    stageNumber: 1,
    title: "云朵初开张",
    adProtected: true,
    cols: 3,
    rows: 3,
    layers: [["A B C", "A B C", "A B C"]],
    legend: {
      A: "cloud_milktea",
      B: "warm_bento",
      C: "gulu_water",
    },
    difficultyBand: { minBotWinRate: 0.5, maxBotWinRate: 1 },
  };
}

function extractBoardInputsFromSession(session: SessionState): {
  readonly boardTiles: readonly CozyBoardTileInput[];
  readonly boardObstacles: readonly CozyBoardTileInput[];
  readonly leftStackCount: number;
  readonly rightStackCount: number;
  readonly holdCount: number;
} {
  const boardTiles: CozyBoardTileInput[] = [];
  let leftStackCount = 0;
  let rightStackCount = 0;
  let holdCount = 0;

  for (const item of session.desk.items) {
    if (item.zone === "board") {
      boardTiles.push({ id: item.id, x: item.x, y: item.y });
    } else if (item.zone === "stack") {
      if (item.stackSide === "left") leftStackCount += 1;
      else rightStackCount += 1;
    } else if (item.zone === "hold") {
      holdCount += 1;
    }
  }

  const boardObstacles: CozyBoardTileInput[] = session.desk.obstacles.map((obs) => ({
    id: obs.id,
    x: obs.x,
    y: obs.y,
  }));

  return { boardTiles, boardObstacles, leftStackCount, rightStackCount, holdCount };
}

export class GameApp {
  private readonly platform: PlatformAdapter;
  private readonly art: CozyArtRegistry;
  private readonly levels: readonly AsciiLevelConfig[];
  private readonly catalog: FacilitiesCatalog;
  private readonly copy: CopyCatalog;
  private readonly fontMetrics: FontMetricsTable;
  private readonly manifest: CozyAtlasManifest | null;
  private readonly renderMockCapsule: boolean;
  private readonly todayIsoProvider: () => string;

  private save: SaveV4;
  private scene: PrimarySceneId = "SHOP";
  private readonly overlays = new OverlayStack();
  private readonly shop = new ShopController();
  private readonly play: PlayController;
  private readonly tutorial = new TutorialDirector();

  private viewportMetrics: ViewportBufferMetrics = { winW: 390, winH: 844, dpr: 2 };
  private cozyLayout: CozyLayoutRects;
  private hitRegions: HitRegion[] = [];
  private pressedHitId: string | null = null;
  private pointerDownY = 0;
  private lastDragY = 0;
  private isDraggingDrawer = false;
  private dragExceededThreshold = false;
  private lastTickMs: number | null = null;
  private adRescuePending = false;

  public constructor(options: GameAppOptions) {
    this.platform = options.platform;
    this.art = options.art;
    this.levels = options.levels.length > 0 ? options.levels : [buildFallbackLevel()];
    this.catalog = options.catalog;
    this.copy = options.copy;
    this.fontMetrics = options.fontMetrics;
    this.manifest = options.manifest ?? options.art.manifest ?? null;
    this.renderMockCapsule = options.renderMockCapsule === true;
    this.todayIsoProvider = options.todayIsoProvider ?? defaultTodayIso;

    this.save = this.platform.loadSave();
    this.shop.syncWithSave(this.save, this.levels.length);

    const firstLevel =
      this.levels[this.shop.getSelectedStageIndex()] ?? this.levels[0] ?? buildFallbackLevel();
    this.play = new PlayController(firstLevel, this.save.cumulativeActiveMs);

    this.tryRestoreActiveSession();
    this.cozyLayout = this.computeCurrentLayout();
    this.refreshLayout();
  }

  private tryRestoreActiveSession(): void {
    const active = this.save.activeSession;
    if (!active || active.actionLog.length === 0) return;

    const targetConfig = active.dailyDate
      ? generateDailyDesk(active.dailyDate).config
      : this.levels.find((lvl) => lvl.id === active.levelId);
    if (!targetConfig) return;

    const replayed = replayActionLog(targetConfig, active.actionLog, this.save.cumulativeActiveMs);
    if (replayed.phase === "PLAYING" && replayed.stepCount > 0) {
      this.play.restoreReplayedSession(replayed, active.dailyDate);
      this.scene = "MATCH3";
      return;
    }

    if (replayed.phase === "BOX_FULL") {
      this.play.restoreReplayedSession(replayed, active.dailyDate);
      this.scene = "MATCH3";
      this.overlays.push("BOX_FULL");
    }
  }

  public getScene(): PrimarySceneId {
    return this.scene;
  }

  public getTopOverlay(): OverlayId | null {
    return this.overlays.top();
  }

  public getOverlayStack(): readonly OverlayId[] {
    return this.overlays.list();
  }

  public getSave(): SaveV4 {
    return this.save;
  }

  public getSession(): SessionState {
    return this.play.getSession();
  }

  public getLayout(): ViewportBufferMetrics {
    return this.viewportMetrics;
  }

  public getCozyLayout(): CozyLayoutRects {
    return this.cozyLayout;
  }

  public getHitRegions(): readonly HitRegion[] {
    return this.hitRegions;
  }

  private resolveActiveCozyView(): CozyViewId {
    const top = this.overlays.top();
    if (top === "UNLOCK_MODAL") return "unlock";
    if (top === "UPGRADE_DRAWER") return "upgrade";
    return this.scene === "MATCH3" ? "match3" : "shop";
  }

  private computeCurrentLayout(): CozyLayoutRects {
    const win = this.platform.getWindowMetrics();
    const capsule = this.platform.getMenuButtonRect();
    this.viewportMetrics = {
      winW: win.windowWidth,
      winH: win.windowHeight,
      dpr: win.pixelRatio,
    };

    const drawerVm = this.shop.buildUpgradeDrawerViewModel(this.save, this.catalog, this.copy);
    const session = this.play.getSession();
    const field = extractBoardInputsFromSession(session);
    const isDaily = this.play.getDailyDate() !== null;
    const stageNum = Math.max(1, session.config.stageNumber || session.config.index + 1);

    const input: CozyLayoutInput = {
      activeView: this.resolveActiveCozyView(),
      shopLevel: this.save.shopLevel,
      coinsLabel: formatCompactCurrency(this.save.coins),
      sugarGemsLabel: formatCompactCurrency(this.save.sugarGems),
      activeDrawerTab: this.shop.getActiveDrawerTab(),
      activeFilter: this.shop.getActiveFilter(),
      upgradeCards: drawerVm.cards,
      stageNumber: stageNum,
      levelLabel: isDaily ? this.copy.dailySpecial : `第${stageNum}关`,
      boardTiles: field.boardTiles,
      boardObstacles: field.boardObstacles,
      leftStackCount: field.leftStackCount,
      rightStackCount: field.rightStackCount,
      holdCount: field.holdCount,
      unlockTitle: this.copy.unlockTitle,
      unlockItemLabel: this.shop.getUnlockItemDisplayName(this.catalog),
      unlockConfirmLabel: this.copy.unlockAccept,
    };

    return computeCozyLayout(
      { width: win.windowWidth, height: win.windowHeight },
      capsule,
      input,
      this.fontMetrics,
    );
  }

  public refreshLayout(): void {
    this.cozyLayout = this.computeCurrentLayout();
  }

  private persistSave(nextSave: SaveV4): void {
    this.save = nextSave;
    this.platform.writeSave(this.save);
  }

  private ensureRevenueClockStarted(nowMs: number): void {
    if (nowMs <= 0) return;
    const anchored = ensureShopRevenueAnchor(this.save, nowMs);
    if (anchored !== this.save) {
      this.persistSave(anchored);
    }
  }

  private syncActiveSessionToSave(): void {
    const activeSession = this.scene === "MATCH3" ? this.play.buildActiveSessionRecord() : null;
    if (this.save.activeSession === activeSession) return;
    this.persistSave({ ...this.save, activeSession });
  }

  private playCues(
    cues: readonly (AudioCueId | { readonly cueId: AudioCueId; readonly comboStep?: number })[],
  ): void {
    for (const entry of cues) {
      if (typeof entry === "string") {
        this.platform.playCue(entry);
      } else {
        this.platform.playCue(entry.cueId, entry.comboStep);
      }
    }
  }

  private resolveCurrentBgmMood(): BgmMood {
    if (this.scene === "SHOP") return "shop";
    const session = this.play.getSession();
    if (session.config.isBoss) return "boss";
    if (session.tray.length >= DANGER_SLOT_THRESHOLD) return "rush";
    return "calm";
  }

  public startCampaignStage(levelIndex: number): void {
    const clamped = Math.max(0, Math.min(this.levels.length - 1, levelIndex));
    const maxUnlocked = Math.min(this.levels.length - 1, this.save.unlockedLevelIndex);
    const allowedIdx = Math.min(clamped, maxUnlocked);
    const target = this.levels[allowedIdx] ?? this.levels[0] ?? buildFallbackLevel();

    this.shop.selectStageIndex(allowedIdx, this.save, this.levels.length);
    this.overlays.clear();
    this.scene = "MATCH3";
    this.tutorial.resetActivity();
    this.play.startCampaignStage(target, this.save.cumulativeActiveMs);
    this.persistSave({ ...this.save, activeSession: null });
    this.refreshLayout();
  }

  public startDailySpecial(isoDate = this.todayIsoProvider()): void {
    const bundle = generateDailyDesk(isoDate);
    this.overlays.clear();
    this.scene = "MATCH3";
    this.tutorial.resetActivity();
    this.play.startDailyStage(bundle.config, isoDate, this.save.cumulativeActiveMs);
    this.persistSave({ ...this.save, activeSession: null });
    this.refreshLayout();
  }

  public returnToShop(): void {
    this.overlays.clear();
    this.scene = "SHOP";
    this.tutorial.resetActivity();
    this.shop.syncWithSave(this.save, this.levels.length);
    this.persistSave({ ...this.save, activeSession: null });
    this.refreshLayout();
  }

  private restartCurrentMatch3Stage(): void {
    this.overlays.clear();
    this.tutorial.resetActivity();
    this.play.restartCurrentStage();
    this.persistSave({ ...this.save, activeSession: null });
    this.refreshLayout();
  }

  public tick(nowMs: number): void {
    const deltaMs =
      this.lastTickMs === null ? 0 : Math.max(0, Math.min(250, nowMs - this.lastTickMs));
    this.lastTickMs = nowMs;
    this.ensureRevenueClockStarted(nowMs);

    const ducked = !this.overlays.isEmpty();
    this.platform.pumpBgm(ducked, this.resolveCurrentBgmMood());

    if (this.scene !== "MATCH3") return;

    const effects = this.play.tick(deltaMs, nowMs, this.cozyLayout, this.catalog);
    this.playCues(effects.cues);

    if (effects.triosClearedDelta > 0) {
      const nextWithTrios = this.shop.recordTriosMatched(
        this.save,
        this.todayIsoProvider(),
        effects.triosClearedDelta,
      );
      this.persistSave(nextWithTrios);
    }

    if (effects.boxFullTriggered && !this.overlays.has("BOX_FULL")) {
      this.overlays.push("BOX_FULL");
      this.syncActiveSessionToSave();
    }

    if (effects.stageClearedTriggered || this.play.getSession().phase === "CLEARED") {
      this.finalizeMatch3Victory();
    }

    const session = this.play.getSession();
    const isIdlePlay =
      this.overlays.isEmpty() && session.phase === "PLAYING" && !isSessionBusy(session);
    this.tutorial.tick(
      deltaMs,
      session.config.stageNumber,
      isIdlePlay,
      session.desk,
      session.floatingIds,
      session.tray,
    );
  }

  private finalizeMatch3Victory(): void {
    const settlement = this.play.settleVictoryIfNeeded(this.save, this.levels.length, this.catalog);
    if (!settlement) return;

    const today = this.todayIsoProvider();
    const saveAfterTask = this.shop.recordStageCleared(settlement.nextSave, today);
    const updatedSave: SaveV4 = {
      ...saveAfterTask,
      cumulativeActiveMs: this.save.cumulativeActiveMs + this.play.getSession().elapsedMs,
    };
    this.persistSave(updatedSave);
    this.shop.syncWithSave(this.save, this.levels.length);
    this.overlays.replaceAll("STAGE_CLEAR");

    const telemetry = this.play.getTelemetrySnapshot();
    this.platform.reportEvent("stage_cleared", {
      levelId: telemetry.levelId,
      steps: telemetry.stepCount,
      stars: settlement.starsEarned,
      maxSlots: telemetry.maxSlotOccupancy,
    });
  }

  private buildLiveShopBadges(nowMs: number): {
    readonly equippedDecorIds: readonly DecorId[];
    readonly pendingRevenueCoins: number;
    readonly checkInBadgeDot: boolean;
    readonly taskBadgeDot: boolean;
  } {
    const today = this.todayIsoProvider();
    return {
      equippedDecorIds: this.save.equippedDecorIds,
      pendingRevenueCoins: computePendingShopRevenue(this.save, nowMs, this.catalog),
      checkInBadgeDot: isDailyCheckInClaimable(this.save, today),
      taskBadgeDot: isAnyDailyTaskClaimable(this.save, today),
    };
  }

  private drawUnderlyingSceneBackdrop(
    ctx: CanvasRenderingContext2D,
    topOverlay: OverlayId,
    nowMs: number,
    reducedMotion: boolean,
  ): void {
    const ignoredHits: HitRegion[] = [];
    if (this.scene === "MATCH3") {
      const m3Opts = this.play.buildMatch3RenderOptions({
        save: this.save,
        highlightedItemId: null,
        nowMs,
        reducedMotion,
        pressedId: null,
        renderMockCapsule: false,
        manifest: this.manifest,
        fontMetrics: this.fontMetrics,
      });
      drawMatch3View(ctx, this.art, this.cozyLayout, m3Opts, ignoredHits);
      return;
    }

    if (topOverlay === "UNLOCK_MODAL" && this.overlays.has("UPGRADE_DRAWER")) {
      const drawerVm = this.shop.buildUpgradeDrawerViewModel(this.save, this.catalog, this.copy);
      drawUpgradeDrawerView(ctx, this.art, this.cozyLayout, ignoredHits, {
        activeTab: this.shop.getActiveDrawerTab(),
        scrollOffsetPx: this.shop.getDrawerScrollOffsetPx(),
        nowMs,
        reducedMotion,
        renderShopBackdrop: true,
        renderMockCapsule: false,
        equippedDecorIds: this.save.equippedDecorIds,
        cardMetaById: drawerVm.cardMetaById,
        manifest: this.manifest,
        fontMetrics: this.fontMetrics,
      });
      return;
    }

    const liveBadges = this.buildLiveShopBadges(nowMs);
    drawShopView(ctx, this.art, this.cozyLayout, ignoredHits, {
      activeView: topOverlay === "UNLOCK_MODAL" ? "unlock" : "shop",
      nowMs,
      reducedMotion,
      interactive: false,
      renderMockCapsule: false,
      ...liveBadges,
      manifest: this.manifest,
      fontMetrics: this.fontMetrics,
    });
  }

  private renderActiveOverlay(
    ctx: CanvasRenderingContext2D,
    overlayId: OverlayId,
    nowMs: number,
    reducedMotion: boolean,
    hits: HitRegion[],
  ): void {
    if (overlayId === "UPGRADE_DRAWER") {
      const drawerVm = this.shop.buildUpgradeDrawerViewModel(this.save, this.catalog, this.copy);
      drawUpgradeDrawerView(ctx, this.art, this.cozyLayout, hits, {
        activeTab: this.shop.getActiveDrawerTab(),
        scrollOffsetPx: this.shop.getDrawerScrollOffsetPx(),
        pressedId: this.pressedHitId,
        nowMs,
        reducedMotion,
        renderShopBackdrop: true,
        renderMockCapsule: this.renderMockCapsule,
        equippedDecorIds: this.save.equippedDecorIds,
        cardMetaById: drawerVm.cardMetaById,
        manifest: this.manifest,
        fontMetrics: this.fontMetrics,
      });
      return;
    }

    this.drawUnderlyingSceneBackdrop(ctx, overlayId, nowMs, reducedMotion);

    if (overlayId === "UNLOCK_MODAL") {
      drawUnlockModalView(ctx, this.art, this.cozyLayout, hits, {
        itemId: this.shop.getPendingUnlockItemId(),
        nowMs,
        reducedMotion,
        pressedId: this.pressedHitId,
        renderShopBackdrop: false,
        renderMockCapsule: this.renderMockCapsule,
        equippedDecorIds: this.save.equippedDecorIds,
        manifest: this.manifest,
        fontMetrics: this.fontMetrics,
      });
      return;
    }

    this.renderSecondaryModal(ctx, overlayId, hits);
  }

  private renderSecondaryModal(
    ctx: CanvasRenderingContext2D,
    overlayId: Exclude<OverlayId, "UPGRADE_DRAWER" | "UNLOCK_MODAL">,
    hits: HitRegion[],
  ): void {
    const today = this.todayIsoProvider();
    const baseOpts = {
      copy: this.copy,
      pressedId: this.pressedHitId,
      manifest: this.manifest,
      fontMetrics: this.fontMetrics,
    };

    switch (overlayId) {
      case "CHECK_IN":
        drawCheckInModal(
          ctx,
          this.art,
          this.cozyLayout,
          { ...baseOpts, save: this.save, todayIso: today },
          hits,
        );
        return;
      case "DAILY_TASKS":
        drawDailyTasksModal(
          ctx,
          this.art,
          this.cozyLayout,
          {
            ...baseOpts,
            save: this.save,
            todayIso: today,
            progress: this.shop.getDailyTaskProgress(this.save, today),
          },
          hits,
        );
        return;
      case "SHELF_CATALOG":
        drawShelfCatalogModal(
          ctx,
          this.art,
          this.cozyLayout,
          {
            ...baseOpts,
            save: this.save,
            items: this.catalog.items,
            activeFilter: this.shop.getShelfCatalogFilter(),
            pageIndex: this.shop.getShelfCatalogPage(),
          },
          hits,
        );
        return;
      case "STAGE_MAP":
        drawStageMapModal(
          ctx,
          this.art,
          this.cozyLayout,
          {
            ...baseOpts,
            save: this.save,
            levels: this.levels,
            selectedLevelIndex: this.shop.getSelectedStageIndex(),
            pageIndex: this.shop.getStageMapPage(),
          },
          hits,
        );
        return;
      case "PAUSE":
        drawPauseModal(
          ctx,
          this.art,
          this.cozyLayout,
          { ...baseOpts, save: this.save, inPlayScene: this.scene === "MATCH3" },
          hits,
        );
        return;
      case "BOX_FULL": {
        const freeTodayUsed =
          this.save.lastFreeFallbackDate === today ? this.save.freeFallbackUsedCount : 0;
        drawBoxFullModal(
          ctx,
          this.art,
          this.cozyLayout,
          {
            ...baseOpts,
            adProtected: this.play.getSession().config.adProtected,
            walletCoins: this.save.coins,
            coinRescueCost: PROP_PRICES.moveOut,
            canFreeRescue: freeTodayUsed < 1,
          },
          hits,
        );
        return;
      }
      case "STAGE_CLEAR": {
        const summary = this.play.getLastClearSummary() ?? {
          stageNumber: 1,
          stageTitle: this.copy.gameTitle,
          isDaily: false,
          hasNextStage: true,
          starsEarned: 3 as const,
          coinsAwarded: 110,
          sugarGemsAwarded: 8,
        };
        drawStageClearModal(ctx, this.art, this.cozyLayout, { ...baseOpts, summary }, hits);
        return;
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, nowMs: number): void {
    this.ensureRevenueClockStarted(nowMs);
    this.cozyLayout = this.computeCurrentLayout();
    const reducedMotion = this.platform.prefersReducedMotion();
    const hits: HitRegion[] = [];
    const topOverlay = this.overlays.top();

    if (topOverlay !== null) {
      this.renderActiveOverlay(ctx, topOverlay, nowMs, reducedMotion, hits);
      this.hitRegions = hits;
      return;
    }

    if (this.scene === "MATCH3") {
      const m3Opts = this.play.buildMatch3RenderOptions({
        save: this.save,
        highlightedItemId: this.tutorial.getHighlightedItemId(),
        nowMs,
        reducedMotion,
        pressedId: this.pressedHitId,
        renderMockCapsule: this.renderMockCapsule,
        manifest: this.manifest,
        fontMetrics: this.fontMetrics,
      });
      drawMatch3View(ctx, this.art, this.cozyLayout, m3Opts, hits);
      pushHitRegion(hits, "M3_LEVEL_PLATE", this.cozyLayout.match3.topBar.levelPlateRect);
      this.hitRegions = hits;
      return;
    }

    const liveBadges = this.buildLiveShopBadges(nowMs);
    drawShopView(ctx, this.art, this.cozyLayout, hits, {
      activeView: "shop",
      nowMs,
      reducedMotion,
      pressedId: this.pressedHitId,
      interactive: true,
      renderMockCapsule: this.renderMockCapsule,
      ...liveBadges,
      manifest: this.manifest,
      fontMetrics: this.fontMetrics,
    });
    this.hitRegions = hits;
  }

  public handleWheel(deltaY: number): void {
    if (this.overlays.top() !== "UPGRADE_DRAWER") return;
    const vm = this.shop.buildUpgradeDrawerViewModel(this.save, this.catalog, this.copy);
    this.shop.scrollDrawerBy(
      deltaY,
      vm.cards.length,
      this.cozyLayout.upgrade.listRect.height,
      this.cozyLayout.vScale,
    );
  }

  public handlePointerDown(x: number, y: number, nowMs: number): void {
    this.platform.unlockAudio();
    this.pointerDownY = y;
    this.lastDragY = y;
    this.dragExceededThreshold = false;

    const listRect = this.cozyLayout.upgrade.listRect;
    this.isDraggingDrawer =
      this.overlays.top() === "UPGRADE_DRAWER" &&
      x >= listRect.left &&
      x <= listRect.right &&
      y >= listRect.top &&
      y <= listRect.bottom;

    const hit = findTopHitRegion(this.hitRegions, x, y);
    this.pressedHitId = hit?.id ?? null;
    if (hit) {
      this.platform.vibrateLight(nowMs);
    }
  }

  public handlePointerMove(x: number, y: number): void {
    if (this.isDraggingDrawer) {
      const dy = this.lastDragY - y;
      this.lastDragY = y;
      if (Math.abs(y - this.pointerDownY) > DRAG_SCROLL_THRESHOLD_PX) {
        this.dragExceededThreshold = true;
        this.pressedHitId = null;
      }
      if (this.dragExceededThreshold && dy !== 0) {
        this.handleWheel(dy);
      }
      return;
    }

    if (!this.pressedHitId) return;
    const hit = findTopHitRegion(this.hitRegions, x, y);
    if (hit?.id !== this.pressedHitId) {
      this.pressedHitId = null;
    }
  }

  public handlePointerCancel(): void {
    this.pressedHitId = null;
    this.isDraggingDrawer = false;
    this.dragExceededThreshold = false;
  }

  public handlePointerUp(x: number, y: number, nowMs: number): void {
    const activePressed = this.pressedHitId;
    const wasDragging = this.dragExceededThreshold;
    this.handlePointerCancel();

    if (wasDragging) return;
    const hit = findTopHitRegion(this.hitRegions, x, y);
    if (!hit) return;
    if (activePressed !== null && hit.id !== activePressed) return;

    this.dispatchHitAction(hit.id, nowMs);
  }

  public dispatchHitAction(hitId: string, nowMs = Date.now()): void {
    if (this.overlays.top() !== null) {
      this.handleOverlayHit(hitId, nowMs);
      return;
    }
    if (this.scene === "MATCH3") {
      this.handleMatch3Hit(hitId, nowMs);
      return;
    }
    this.handleShopHit(hitId, nowMs);
  }

  private handleShopHit(hitId: string, nowMs: number): void {
    if (hitId === "SHOP_CLAIM_REVENUE") {
      const claim = claimShopPassiveRevenue(this.save, nowMs, this.catalog);
      if (claim.ok) {
        this.persistSave(claim.nextSave);
        this.platform.playCue("coin_chime");
        return;
      }
      this.platform.playCue("blocked_wood");
      return;
    }

    if (hitId.startsWith("SHELF_TAG_")) {
      const facId = hitId.slice("SHELF_TAG_".length) as FacilityId;
      const cfg = this.catalog.facilities.find((f) => f.id === facId);
      this.shop.setActiveDrawerTab("upgrade");
      this.shop.setActiveFilter(cfg?.category ?? "all");
      this.overlays.push("UPGRADE_DRAWER");
      this.platform.playCue("tap_float");
      return;
    }

    const routeMap: Readonly<Record<string, () => void>> = {
      SHOP_AVATAR: () => {
        this.overlays.push("PAUSE");
      },
      SHOP_WALLET_PLUS: () => {
        this.overlays.push("DAILY_TASKS");
      },
      SHOP_ENTRY_CHECK_IN: () => {
        this.overlays.push("CHECK_IN");
      },
      SHOP_ENTRY_TASK: () => {
        this.overlays.push("DAILY_TASKS");
      },
      SHOP_DOCK_DECOR: () => {
        this.shop.setActiveDrawerTab("decor");
        this.overlays.push("UPGRADE_DRAWER");
      },
      SHOP_DOCK_UPGRADE: () => {
        this.shop.setActiveDrawerTab("upgrade");
        this.overlays.push("UPGRADE_DRAWER");
      },
      SHOP_DOCK_SHELF: () => {
        this.overlays.push("SHELF_CATALOG");
      },
      SHOP_PLAY_CTA: () => {
        this.shop.syncWithSave(this.save, this.levels.length);
        this.overlays.push("STAGE_MAP");
      },
    };

    const handler = routeMap[hitId];
    if (handler) {
      handler();
      this.platform.playCue("tap_float");
    }
  }

  private handleMatch3Hit(hitId: string, nowMs: number): void {
    this.tutorial.resetActivity();
    if (hitId === "M3_BACK") {
      this.overlays.push("PAUSE");
      this.platform.playCue("tap_float");
      return;
    }
    if (hitId === "M3_LEVEL_PLATE") {
      this.shop.syncWithSave(this.save, this.levels.length);
      this.overlays.push("STAGE_MAP");
      this.platform.playCue("tap_float");
      return;
    }
    if (hitId.startsWith("TILE_")) {
      const itemId = hitId.slice("TILE_".length);
      const res = this.play.tapTile(itemId, this.cozyLayout, nowMs);
      this.playCues(res.cues);
      if (res.vibrate) {
        this.platform.vibrateLight(nowMs);
      }
      this.syncActiveSessionToSave();
      return;
    }
    const toolMap: Readonly<Record<string, PropKind>> = {
      TOOL_UNDO: "undo",
      TOOL_SHUFFLE: "shuffle",
      TOOL_MOVE_OUT: "moveOut",
    };
    const prop = toolMap[hitId];
    if (prop) {
      const out = this.play.useTool(prop, nowMs, this.save);
      this.platform.playCue(out.cueId);
      if (out.ok) {
        this.persistSave({
          ...out.nextSave,
          activeSession: this.play.buildActiveSessionRecord(),
        });
      }
    }
  }

  private handleOverlayHit(hitId: string, nowMs: number): void {
    const top = this.overlays.top();
    if (!top) return;

    if (hitId === "MODAL_CLOSE" || hitId === "DRAWER_CLOSE" || hitId === "PAUSE_RESUME") {
      this.overlays.pop();
      this.platform.playCue("tap_float");
      return;
    }
    if (hitId === "UNLOCK_CONFIRM") {
      this.overlays.pop();
      this.platform.playCue("coin_chime");
      return;
    }
    if (hitId === "PAUSE_GO_SHOP") {
      this.returnToShop();
      this.platform.playCue("tap_float");
      return;
    }
    if (hitId === "MODAL_RESTART") {
      this.restartCurrentMatch3Stage();
      this.platform.playCue("shuffle_cards");
      return;
    }

    this.dispatchSpecificOverlayHit(top, hitId, nowMs);
  }

  private dispatchSpecificOverlayHit(top: OverlayId, hitId: string, nowMs: number): void {
    switch (top) {
      case "UPGRADE_DRAWER":
        this.handleUpgradeDrawerHit(hitId, nowMs);
        return;
      case "CHECK_IN":
        this.handleCheckInHit(hitId);
        return;
      case "DAILY_TASKS":
        this.handleDailyTasksHit(hitId);
        return;
      case "SHELF_CATALOG":
        this.handleShelfCatalogHit(hitId);
        return;
      case "STAGE_MAP":
        this.handleStageMapHit(hitId);
        return;
      case "PAUSE":
        this.handlePauseToggleHit(hitId);
        return;
      case "BOX_FULL":
        this.handleBoxFullHit(hitId);
        return;
      case "STAGE_CLEAR":
        this.handleStageClearHit(hitId);
        return;
      case "UNLOCK_MODAL":
        return;
    }
  }

  private handleDecorCardButton(decorId: DecorId): void {
    const decOut = this.shop.handleDecorCardAction(this.save, decorId, this.catalog);
    if (!decOut.ok) {
      this.platform.playCue("blocked_wood");
      return;
    }
    this.persistSave(decOut.nextSave);
    this.platform.playCue(decOut.action === "unlocked" ? "sugar_chime" : "tap_float");
  }

  private handleFacilityCardButton(facilityId: FacilityId, nowMs: number): void {
    const upOut = this.shop.upgradeFacility(
      this.save,
      facilityId,
      this.catalog,
      this.todayIsoProvider(),
    );
    if (!upOut.ok) {
      this.platform.playCue("blocked_wood");
      return;
    }
    this.persistSave(upOut.nextSave);
    this.platform.vibrateLight(nowMs);
    if (upOut.triggeredUnlockItemId) {
      this.overlays.push("UNLOCK_MODAL");
      this.platform.playCue("unlock_fanfare");
      return;
    }
    this.platform.playCue(upOut.leveledUp ? "sugar_chime" : "coin_chime");
  }

  private handleUpgradeDrawerHit(hitId: string, nowMs: number): void {
    if (hitId === "DRAWER_TAB_IDLE") {
      this.shop.toggleDrawerTab();
      this.platform.playCue("tap_float");
      return;
    }
    if (hitId.startsWith("UPGRADE_FILTER_")) {
      const filter = hitId.slice("UPGRADE_FILTER_".length) as FilterCategoryId;
      this.shop.setActiveFilter(filter);
      this.platform.playCue("tap_float");
      return;
    }
    if (!hitId.startsWith("UPGRADE_CARD_BTN_")) return;

    const cardId = hitId.slice("UPGRADE_CARD_BTN_".length);
    if (this.shop.getActiveDrawerTab() === "decor") {
      this.handleDecorCardButton(cardId as DecorId);
      return;
    }
    this.handleFacilityCardButton(cardId as FacilityId, nowMs);
  }

  private handleCheckInHit(hitId: string): void {
    if (hitId !== "CHECK_IN_CLAIM") return;
    const out = this.shop.handleCheckInClaim(this.save, this.todayIsoProvider());
    if (!out.ok) {
      this.platform.playCue("blocked_wood");
      return;
    }
    this.persistSave(out.nextSave);
    this.platform.playCue("sugar_chime");
  }

  private handleDailyTasksHit(hitId: string): void {
    if (!hitId.startsWith("TASK_ACTION_")) return;
    const taskId = hitId.slice("TASK_ACTION_".length) as DailyTaskId;
    const res = this.shop.handleDailyTaskClaim(this.save, taskId, this.todayIsoProvider());
    if (res.outcome.ok) {
      this.persistSave(res.outcome.nextSave);
      this.platform.playCue("sugar_chime");
      return;
    }
    if (!res.ready) {
      if (taskId === "upgrade_2_segs") {
        this.shop.setActiveDrawerTab("upgrade");
        this.overlays.replaceAll("UPGRADE_DRAWER");
      } else {
        this.startCampaignStage(this.shop.getSelectedStageIndex());
      }
      this.platform.playCue("tap_float");
    }
  }

  private handleShelfCatalogHit(hitId: string): void {
    if (hitId.startsWith("SHELF_FILTER_")) {
      const filter = hitId.slice("SHELF_FILTER_".length) as FilterCategoryId;
      this.shop.setShelfCatalogFilter(filter);
      this.platform.playCue("tap_float");
      return;
    }
    if (hitId === "SHELF_PAGE_PREV") {
      this.shop.stepShelfCatalogPage(this.catalog, -1);
      this.platform.playCue("tap_float");
      return;
    }
    if (hitId === "SHELF_PAGE_NEXT") {
      this.shop.stepShelfCatalogPage(this.catalog, 1);
      this.platform.playCue("tap_float");
    }
  }

  private handleStageMapHit(hitId: string): void {
    if (hitId === "STAGE_PAGE_PREV") {
      this.shop.stepStageMapPage(-1, this.levels.length);
      this.platform.playCue("tap_float");
      return;
    }
    if (hitId === "STAGE_PAGE_NEXT") {
      this.shop.stepStageMapPage(1, this.levels.length);
      this.platform.playCue("tap_float");
      return;
    }
    if (hitId.startsWith("STAGE_SELECT_")) {
      const idx = Number.parseInt(hitId.slice("STAGE_SELECT_".length), 10);
      if (Number.isFinite(idx) && this.shop.selectStageIndex(idx, this.save, this.levels.length)) {
        this.platform.playCue("tap_float");
      }
      return;
    }
    if (hitId === "START_SELECTED_STAGE") {
      this.startCampaignStage(this.shop.getSelectedStageIndex());
      this.platform.playCue("tea_bubble");
      return;
    }
    if (hitId === "START_DAILY_SPECIAL") {
      this.startDailySpecial();
      this.platform.playCue("tea_bubble");
    }
  }

  private handlePauseToggleHit(hitId: string): void {
    const toggleMap: Readonly<
      Record<
        string,
        keyof Pick<SaveV4, "bgmEnabled" | "soundEnabled" | "vibrationEnabled" | "reducedMotion">
      >
    > = {
      TOGGLE_BGM: "bgmEnabled",
      TOGGLE_SOUND: "soundEnabled",
      TOGGLE_VIBRATE: "vibrationEnabled",
      TOGGLE_MOTION: "reducedMotion",
    };
    const field = toggleMap[hitId];
    if (!field) return;
    this.persistSave({ ...this.save, [field]: !this.save[field] });
    this.platform.playCue("tap_float");
  }

  private handleBoxFullHit(hitId: string): void {
    if (hitId === "MODAL_RESCUE_MOVE_OUT") {
      void this.executeAdOrFreeBoxRescue();
      return;
    }
    if (hitId === "MODAL_COIN_RESCUE") {
      const cost = PROP_PRICES.moveOut;
      if (this.save.coins < cost) {
        this.platform.playCue("blocked_wood");
        return;
      }
      if (this.play.rescueFromBoxFull("COMPLETED")) {
        this.overlays.remove("BOX_FULL");
        this.persistSave({
          ...this.save,
          coins: this.save.coins - cost,
          activeSession: this.play.buildActiveSessionRecord(),
        });
        this.platform.playCue("move_out_pop");
      }
    }
  }

  public async executeAdOrFreeBoxRescue(): Promise<boolean> {
    if (this.adRescuePending) return false;
    const session = this.play.getSession();

    if (session.config.adProtected) {
      const ok = this.play.rescueFromBoxFull("NO_FILL_FREE_FALLBACK");
      if (ok) {
        this.overlays.remove("BOX_FULL");
        this.syncActiveSessionToSave();
        this.platform.playCue("move_out_pop");
      }
      return ok;
    }

    this.adRescuePending = true;
    try {
      const adRes = await this.platform.requestRewardedAd(this.todayIsoProvider());
      this.save = this.platform.loadSave();
      if (!adRes.granted) {
        this.platform.playCue("blocked_wood");
        return false;
      }
      const ok = this.play.rescueFromBoxFull(adRes.source);
      if (ok) {
        this.overlays.remove("BOX_FULL");
        this.syncActiveSessionToSave();
        this.platform.playCue("move_out_pop");
      }
      return ok;
    } finally {
      this.adRescuePending = false;
    }
  }

  private handleStageClearHit(hitId: string): void {
    if (hitId !== "NEXT_STAGE_NOW") return;
    const nextIdx = Math.min(this.levels.length - 1, this.play.getSession().config.index + 1);
    this.startCampaignStage(nextIdx);
    this.platform.playCue("tea_bubble");
  }
}
