import type {
  AsciiLevelConfig,
  ChapterId,
  CopyCatalog,
  DeskItem,
  ItemId,
  SaveV2,
  TrinketConfig,
} from "../configs/types";
import { generateDailyDesk } from "../core/daily";
import {
  applyLevelVictoryToSave,
  claimTrinketChoice,
  getStageProgressForIndex,
  movePlacedTrinket,
} from "../core/meta";
import { findSmartHintItemIds } from "../core/rules";
import {
  type SessionEvent,
  type SessionState,
  createInitialSession,
  reduceSession,
  replayActionLog,
} from "../core/session-reducer";
import type { IPlatformAdapter } from "../infra/interfaces/platform-adapter";
import type { ArtRegistry } from "../render/assets";
import { drawWorkstationHomeScene } from "../render/home-painter";
import {
  type HitRegion,
  type StageLayout,
  computeStageLayout,
  getHalfGridCenter,
  getTraySlotCenter,
} from "../render/layout";
import {
  drawBoxFullOverlay,
  drawClockOutTrinketOverlay,
  drawPauseOverlay,
  drawStageClearOverlay,
} from "../render/overlay-painter";
import { drawStageMapOverlay } from "../render/stage-map-painter";
import type {
  BlockedBumpTween,
  FlyingItemTween,
  MatchBurstTween,
  StickyPeelTween,
} from "../render/tween";
import { ANIME_PALETTE, FONT_SIZES, drawRoundedRect, drawSoftText } from "../render/typography";
import { CheatsheetController } from "./cheatsheet-controller";
import { renderPlayDeskScene } from "./play-scene-renderer";
import { TutorialDirector } from "./tutorial-director";

export type AppScene = "HOME" | "PLAY";
export type ActiveOverlay =
  | "NONE"
  | "PAUSE"
  | "BOX_FULL"
  | "STAGE_CLEAR"
  | "CLOCK_OUT"
  | "STAGE_MAP";

export interface GameAppDeps {
  readonly platform: IPlatformAdapter;
  readonly art: ArtRegistry;
  readonly levels: readonly AsciiLevelConfig[];
  readonly trinkets: readonly TrinketConfig[];
  readonly copy: CopyCatalog;
  readonly getTodayIsoDate?: () => string;
}

const COMBO_BANNER_DURATION_MS = 4500;

function isTileToken(tok: string): boolean {
  return Boolean(tok) && tok !== "." && tok !== "#" && tok !== "@" && !tok.startsWith("Z");
}

function countConfigTiles(cfg: AsciiLevelConfig): number {
  const allTokens = cfg.layers.flat().flatMap((line) => line.trim().split(/\s+/));
  return allTokens.filter(isTileToken).length;
}

export class GameApp {
  private readonly platform: IPlatformAdapter;
  private readonly art: ArtRegistry;
  private readonly levels: readonly AsciiLevelConfig[];
  private readonly trinkets: readonly TrinketConfig[];
  private readonly copy: CopyCatalog;
  private readonly getTodayIso: () => string;
  private readonly tutorial = new TutorialDirector();
  private readonly cheatsheet = new CheatsheetController();
  private readonly tileCountByLevelId = new Map<string, number>();

  private save: SaveV2;
  private selectedHomeStageIdx: number;
  private stageMapChapter: ChapterId = 1;
  private scene: AppScene = "HOME";
  private overlay: ActiveOverlay = "NONE";
  private session: SessionState;
  private activeDailyDate: string | null = null;
  private dailyOptimalSteps = 54;
  private layout: StageLayout;
  private hitRegions: HitRegion[] = [];

  private flights: FlyingItemTween[] = [];
  private peels: StickyPeelTween[] = [];
  private bursts: MatchBurstTween[] = [];
  private uncoverStartById = new Map<string, number>();
  private bump: BlockedBumpTween | null = null;
  private hintedIds: ReadonlySet<string> = new Set();
  private hintUntilMs = 0;
  private shuffleAnimStartMs = 0;
  private boxJumpUntilMs = 0;
  private comboBannerUntilMs = 0;
  private comboBannerStreak = 0;

  private pressedItemId: string | null = null;
  private pressStartPt: { x: number; y: number } = { x: 0, y: 0 };
  private draggingTrinketId: ItemId | null = null;
  private trinketDragMoved = false;
  private selectedTrinketId: ItemId | null = null;
  private catPettedUntilMs = 0;

  private toastText = "";
  private toastUntilMs = 0;
  private saveFlushDueMs = 0;
  private lastTickMs = 0;

  public constructor(deps: Readonly<GameAppDeps>) {
    this.platform = deps.platform;
    this.art = deps.art;
    this.levels = deps.levels;
    this.trinkets = deps.trinkets;
    this.copy = deps.copy;
    this.getTodayIso = deps.getTodayIsoDate ?? (() => new Date().toISOString().slice(0, 10));

    for (const lvl of deps.levels) {
      this.tileCountByLevelId.set(lvl.id, countConfigTiles(lvl));
    }

    this.save = this.platform.loadSave();
    this.selectedHomeStageIdx = Math.min(deps.levels.length - 1, this.save.unlockedLevelIndex);
    this.stageMapChapter = (Math.floor(this.selectedHomeStageIdx / 20) + 1) as ChapterId;
    const firstLevel = this.levels[0];
    if (!firstLevel) {
      throw new Error("GameApp requires at least 1 level");
    }
    this.session = createInitialSession(firstLevel, this.save.cumulativeActiveMs);
    this.layout = computeStageLayout(
      this.platform.getWindowMetrics(),
      firstLevel.cols,
      firstLevel.rows,
    );
    this.bootstrapInitialRoute(Date.now());
  }

  private bootstrapInitialRoute(nowMs: number): void {
    if (this.save.pendingTrinketChoices.length > 0) {
      this.scene = "HOME";
      this.overlay = "CLOCK_OUT";
      return;
    }
    if (this.tryRestoreActiveSession(nowMs)) {
      return;
    }
    if (!this.save.tutorialCompleted && this.save.unlockedLevelIndex === 0) {
      this.startCampaignLevel(0, nowMs);
      return;
    }
    this.scene = "HOME";
    this.overlay = "NONE";
  }

  private tryRestoreActiveSession(nowMs: number): boolean {
    const rec = this.save.activeSession;
    if (!rec || rec.actionLog.length === 0) return false;

    if (rec.dailyDate) {
      const daily = generateDailyDesk(rec.dailyDate);
      this.activeDailyDate = rec.dailyDate;
      this.dailyOptimalSteps = daily.optimalSteps;
      this.session = replayActionLog(daily.config, rec.actionLog, this.save.cumulativeActiveMs);
    } else {
      const cfg = this.levels.find((l) => l.id === rec.levelId);
      if (!cfg) {
        this.save = { ...this.save, activeSession: null };
        this.platform.writeSave(this.save);
        return false;
      }
      this.activeDailyDate = null;
      this.session = replayActionLog(cfg, rec.actionLog, this.save.cumulativeActiveMs);
    }

    if (this.session.phase === "CLEARED" || this.session.stepCount === 0) {
      return false;
    }
    this.scene = "PLAY";
    this.overlay = this.session.phase === "BOX_FULL" ? "BOX_FULL" : "NONE";
    this.tutorial.resetForLevel(nowMs);
    this.refreshLayout();
    return true;
  }

  public refreshLayout(): void {
    const cols = this.scene === "PLAY" ? this.session.desk.cols : 4;
    const rows = this.scene === "PLAY" ? this.session.desk.rows : 5;
    this.layout = computeStageLayout(this.platform.getWindowMetrics(), cols, rows);
  }

  public getLayout(): StageLayout {
    return this.layout;
  }

  public getScene(): AppScene {
    return this.scene;
  }

  public getOverlay(): ActiveOverlay {
    return this.overlay;
  }

  public getSession(): SessionState {
    return this.session;
  }

  public startCampaignLevel(levelIdx: number, nowMs: number): void {
    const clamped = Math.max(0, Math.min(this.levels.length - 1, levelIdx));
    const cfg = this.levels[clamped];
    if (!cfg) return;
    this.selectedHomeStageIdx = clamped;
    this.stageMapChapter = cfg.chapter;
    this.activeDailyDate = null;
    this.session = createInitialSession(cfg, this.save.cumulativeActiveMs);
    this.scene = "PLAY";
    this.overlay = "NONE";
    this.clearVisualQueues();
    this.tutorial.resetForLevel(nowMs);
    this.refreshLayout();
    this.persistActiveSessionImmediate();
    this.platform.reportEvent("level_start", { levelId: cfg.id, stage: cfg.stageNumber });
  }

  public startDailyDesk(nowMs: number): void {
    const today = this.getTodayIso();
    const daily = generateDailyDesk(today);
    this.activeDailyDate = today;
    this.dailyOptimalSteps = daily.optimalSteps;
    this.session = createInitialSession(daily.config, this.save.cumulativeActiveMs);
    this.scene = "PLAY";
    this.overlay = "NONE";
    this.clearVisualQueues();
    this.tutorial.resetForLevel(nowMs);
    this.refreshLayout();
    this.persistActiveSessionImmediate();
    this.platform.reportEvent("daily_start", { date: today });
  }

  public openCheatsheet(nowMs: number): void {
    this.cheatsheet.open(nowMs);
  }

  private clearVisualQueues(): void {
    this.flights = [];
    this.peels = [];
    this.bursts = [];
    this.uncoverStartById.clear();
    this.bump = null;
    this.hintedIds = new Set();
    this.hintUntilMs = 0;
    this.shuffleAnimStartMs = 0;
    this.comboBannerUntilMs = 0;
    this.comboBannerStreak = 0;
  }

  public tick(nowMs: number): void {
    const dt = this.lastTickMs > 0 ? Math.min(100, nowMs - this.lastTickMs) : 16;
    this.lastTickMs = nowMs;
    this.flushPendingSaveIfDue(nowMs);

    const duckBgm = this.overlay !== "NONE" || this.cheatsheet.isOpen();
    this.platform.pumpBgm(duckBgm);

    if (this.cheatsheet.isOpen()) {
      this.cheatsheet.tick(nowMs, this.platform);
      return;
    }

    this.flights = this.flights.filter((f) => nowMs - f.startMs < f.durationMs);
    this.peels = this.peels.filter((p) => nowMs - p.startMs < p.durationMs);
    this.bursts = this.bursts.filter((b) => nowMs - b.startMs < b.durationMs);
    if (this.hintUntilMs > 0 && nowMs >= this.hintUntilMs) {
      this.hintedIds = new Set();
      this.hintUntilMs = 0;
    }

    if (this.scene === "PLAY" && this.overlay === "NONE") {
      this.session = reduceSession(this.session, { type: "TICK_ELAPSED", deltaMs: dt }).state;
    }
  }

  private flushPendingSaveIfDue(nowMs: number): void {
    if (this.saveFlushDueMs > 0 && nowMs >= this.saveFlushDueMs) {
      this.saveFlushDueMs = 0;
      this.platform.writeSave(this.save);
    }
  }

  public handlePointerDown(x: number, y: number, nowMs: number): void {
    this.platform.unlockAudio();
    this.pressStartPt = { x, y };
    const hit = this.findHitRegion(x, y);

    if (this.cheatsheet.isOpen()) {
      if (hit) this.cheatsheet.handleAction(hit.id, nowMs, this.platform);
      return;
    }
    if (hit?.id.startsWith("TRINKET_") && this.overlay === "NONE") {
      this.draggingTrinketId = hit.id.replace("TRINKET_", "") as ItemId;
      this.trinketDragMoved = false;
      return;
    }
    if (this.scene === "PLAY" && this.overlay === "NONE" && hit?.id.startsWith("TILE_")) {
      this.pressedItemId = hit.id.slice(5);
      this.platform.vibrateLight(nowMs);
    }
  }

  public handlePointerMove(x: number, y: number): void {
    if (this.draggingTrinketId) {
      const dist = Math.hypot(x - this.pressStartPt.x, y - this.pressStartPt.y);
      if (dist > 6) {
        this.trinketDragMoved = true;
        const xRatio = (x - this.layout.stageLeft) / Math.max(1, this.layout.stageW);
        const yRatio = y / Math.max(1, this.layout.winH);
        this.save = movePlacedTrinket(this.save, this.draggingTrinketId, xRatio, yRatio);
      }
      return;
    }
    if (this.pressedItemId) {
      const dist = Math.hypot(x - this.pressStartPt.x, y - this.pressStartPt.y);
      if (dist > 28) {
        this.pressedItemId = null;
      }
    }
  }

  private completeTrinketPointerUp(id: ItemId): void {
    if (this.trinketDragMoved) {
      this.platform.writeSave(this.save);
      return;
    }
    this.selectedTrinketId = this.selectedTrinketId === id ? null : id;
    const meta = this.trinkets.find((t) => t.id === id);
    this.platform.playCue(meta?.foleyCue ?? "tap_float");
  }

  public handlePointerUp(x: number, y: number, nowMs: number): void {
    this.platform.unlockAudio();
    if (this.cheatsheet.isOpen()) return;

    if (this.draggingTrinketId) {
      const id = this.draggingTrinketId;
      this.draggingTrinketId = null;
      this.completeTrinketPointerUp(id);
      return;
    }
    if (this.pressedItemId) {
      const targetId = this.pressedItemId;
      this.pressedItemId = null;
      this.tutorial.notifyPlayerTap(nowMs);
      this.executeDeskTap(targetId, nowMs);
      return;
    }

    const hit = this.findHitRegion(x, y);
    if (hit) {
      this.dispatchUiAction(hit.id, nowMs);
    } else if (this.scene === "HOME" && this.overlay === "NONE") {
      this.selectedTrinketId = null;
    }
  }

  public handlePointerCancel(): void {
    this.pressedItemId = null;
    this.draggingTrinketId = null;
  }

  private findHitRegion(x: number, y: number): HitRegion | null {
    let fallbackTile: HitRegion | null = null;
    for (let i = this.hitRegions.length - 1; i >= 0; i -= 1) {
      const r = this.hitRegions[i];
      if (!r || x < r.x || x > r.x + r.w || y < r.y || y > r.y + r.h) continue;
      if (!r.id.startsWith("TILE_")) return r;
      const itemId = r.id.slice(5);
      if (this.session.floatingIds.has(itemId)) return r;
      if (!fallbackTile) fallbackTile = r;
    }
    return fallbackTile;
  }

  private recordNewlyUncovered(prevFloating: ReadonlySet<string>, nowMs: number): void {
    for (const id of this.session.floatingIds) {
      if (!prevFloating.has(id)) {
        this.uncoverStartById.set(id, nowMs);
      }
    }
  }

  private executeDeskTap(itemId: string, nowMs: number): void {
    const beforeDesk = this.session.desk;
    const prevFloating = this.session.floatingIds;
    const outcome = reduceSession(this.session, { type: "TAP_ITEM", itemId });
    this.session = outcome.state;
    this.hintedIds = new Set();
    this.recordNewlyUncovered(prevFloating, nowMs);

    for (const ev of outcome.events) {
      this.processSessionEvent(ev, beforeDesk.items, nowMs);
    }

    this.scheduleActiveSessionSave(nowMs);
  }

  private enqueueStickyPeels(
    peeledIds: readonly string[],
    beforeItems: readonly DeskItem[],
    nowMs: number,
  ): void {
    this.platform.playCue("sticky_peel");
    for (const id of peeledIds) {
      const found = beforeItems.find((i) => i.id === id);
      if (found) {
        const pt = getHalfGridCenter(this.layout, found.hx, found.hy, found.layer);
        this.peels.push({ x: pt.x, y: pt.y, startMs: nowMs, durationMs: 440 });
      }
    }
  }

  private handleBoxFullEvent(): void {
    this.platform.playCue("box_warn");
    const autoReset =
      this.session.config.tutorialMode === "first_match" ||
      this.session.config.tutorialMode === "blocker_lesson";
    if (autoReset) {
      this.session = reduceSession(this.session, { type: "RESTART" }).state;
    } else {
      this.overlay = "BOX_FULL";
    }
  }

  private enqueueMatchBurst(
    itemType: ItemId,
    slotIndex: number,
    comboStreak: number,
    nowMs: number,
  ): void {
    this.boxJumpUntilMs = nowMs + 260;
    this.comboBannerStreak = comboStreak;
    this.comboBannerUntilMs = nowMs + COMBO_BANNER_DURATION_MS;
    this.platform.playCue("match_drawer", comboStreak);
    const meta = this.trinkets.find((t) => t.id === itemType);
    const pt = getTraySlotCenter(this.layout, Math.max(0, Math.min(6, slotIndex)));
    this.bursts.push({
      x: pt.x,
      y: pt.y,
      accentHex: meta?.accentHex ?? "#F29E4C",
      comboStreak,
      startMs: nowMs,
      durationMs: 640,
    });
  }

  private processSessionEvent(
    ev: SessionEvent,
    beforeItems: readonly DeskItem[],
    nowMs: number,
  ): void {
    switch (ev.type) {
      case "ITEM_BLOCKED":
        this.platform.playCue("blocked_wood");
        this.bump = {
          itemId: ev.item.id,
          blockerItemIds: ev.evaluation.blockerItemIds,
          blockerObstacleIds: ev.evaluation.blockerObstacleIds,
          startMs: nowMs,
          durationMs: 440,
        };
        return;
      case "ITEM_SLID":
        this.enqueueFlight(ev.item, ev.targetSlotIndex, nowMs);
        this.tutorial.notifyUnmatchedTrayLand(this.session, nowMs);
        if (this.session.tray.length === 6) this.platform.playCue("box_warn");
        return;
      case "TRIPLET_CLEARED":
        this.enqueueMatchBurst(ev.itemType, ev.clearedSlotIndex, ev.comboStreak, nowMs);
        return;
      case "STICKY_PEELED":
        this.enqueueStickyPeels(ev.itemIds, beforeItems, nowMs);
        return;
      case "CAT_WOKE":
        this.platform.playCue("cat_purr");
        return;
      case "BOX_FULL":
        this.handleBoxFullEvent();
        return;
      case "DESK_CLEARED":
        this.handleLevelCleared();
        return;
      default:
        return;
    }
  }

  private enqueueFlight(item: DeskItem, slotIndex: number, nowMs: number): void {
    const start = getHalfGridCenter(this.layout, item.hx, item.hy, item.layer);
    const dest = getTraySlotCenter(this.layout, Math.max(0, Math.min(6, slotIndex)));
    const meta = this.trinkets.find((t) => t.id === item.itemType);

    this.platform.playCue("tap_float");
    this.platform.playCue(meta?.foleyCue ?? "land_soft");

    this.flights.push({
      itemId: item.id,
      itemType: item.itemType,
      fromX: start.x,
      fromY: start.y,
      toX: dest.x,
      toY: dest.y,
      startMs: nowMs,
      durationMs: 280,
    });
  }

  private handleLevelCleared(): void {
    const victory = applyLevelVictoryToSave(
      this.save,
      this.session.config,
      this.levels,
      this.trinkets,
      this.activeDailyDate,
      this.session.stepCount,
    );
    this.save = {
      ...victory.nextSave,
      cumulativeActiveMs: this.save.cumulativeActiveMs + this.session.elapsedMs,
    };
    this.selectedHomeStageIdx = Math.min(this.levels.length - 1, this.save.unlockedLevelIndex);
    this.stageMapChapter = (Math.floor(this.selectedHomeStageIdx / 20) + 1) as ChapterId;
    this.platform.writeSave(this.save);

    if (victory.triggeredClockOut) {
      this.platform.playCue("clock_out");
      this.overlay = "CLOCK_OUT";
      return;
    }

    this.platform.playCue("clock_tick");
    this.overlay = "STAGE_CLEAR";
  }

  private dispatchStageMapAction(actionId: string, nowMs: number): boolean {
    if (actionId === "OPEN_STAGE_MAP") {
      this.stageMapChapter = (Math.floor(this.selectedHomeStageIdx / 20) + 1) as ChapterId;
      this.overlay = "STAGE_MAP";
      this.platform.playCue("tap_float");
      return true;
    }
    if (actionId === "CLOSE_STAGE_MAP") {
      this.overlay = "NONE";
      this.platform.playCue("tap_float");
      return true;
    }
    if (actionId.startsWith("SELECT_MAP_CHAPTER_")) {
      const ch = Number.parseInt(actionId.replace("SELECT_MAP_CHAPTER_", ""), 10);
      if (ch >= 1 && ch <= 5) {
        this.stageMapChapter = ch as ChapterId;
        this.platform.playCue("tap_float");
      }
      return true;
    }
    if (actionId.startsWith("PICK_STAGE_")) {
      const idx = Number.parseInt(actionId.replace("PICK_STAGE_", ""), 10);
      const maxAllowed = Math.min(this.levels.length - 1, this.save.unlockedLevelIndex);
      if (Number.isFinite(idx) && idx >= 0 && idx <= maxAllowed) {
        this.platform.playCue("tap_float");
        this.startCampaignLevel(idx, nowMs);
      }
      return true;
    }
    return false;
  }

  private dispatchNavigationAction(actionId: string, nowMs: number): boolean {
    if (this.dispatchStageMapAction(actionId, nowMs)) return true;
    if (actionId === "START_CAMPAIGN") {
      this.startCampaignLevel(this.selectedHomeStageIdx, nowMs);
      return true;
    }
    if (actionId === "START_DAILY") {
      this.startDailyDesk(nowMs);
      return true;
    }
    if (actionId === "NEXT_STAGE_NOW") {
      const nextIdx = this.session.config.index + 1;
      if (nextIdx < this.levels.length) {
        this.startCampaignLevel(nextIdx, nowMs);
      } else {
        this.scene = "HOME";
        this.overlay = "NONE";
        this.refreshLayout();
      }
      return true;
    }
    if (actionId === "PAUSE_GO_HOME") {
      this.scene = "HOME";
      this.overlay = "NONE";
      this.refreshLayout();
      return true;
    }
    return this.dispatchHomeStageStepper(actionId);
  }

  private dispatchHomeStageStepper(actionId: string): boolean {
    const maxAllowed = Math.min(this.levels.length - 1, this.save.unlockedLevelIndex);
    if (actionId === "HOME_PREV_STAGE" && this.selectedHomeStageIdx > 0) {
      this.selectedHomeStageIdx -= 1;
      this.platform.playCue("tap_float");
      return true;
    }
    if (actionId === "HOME_NEXT_STAGE" && this.selectedHomeStageIdx < maxAllowed) {
      this.selectedHomeStageIdx += 1;
      this.platform.playCue("tap_float");
      return true;
    }
    return false;
  }

  private dispatchModalOrGameplayAction(actionId: string, nowMs: number): boolean {
    switch (actionId) {
      case "PET_HOME_CAT":
        this.catPettedUntilMs = nowMs + 1600;
        this.platform.playCue("cat_purr");
        return true;
      case "HOME_OPEN_SETTINGS":
      case "OPEN_PAUSE":
        this.overlay = "PAUSE";
        return true;
      case "PAUSE_RESUME":
        this.overlay = "NONE";
        return true;
      case "OPEN_CHEATSHEET":
        this.overlay = "NONE";
        this.cheatsheet.open(nowMs);
        return true;
      case "MODAL_RESTART":
        this.restartCurrentSession(nowMs);
        return true;
      case "MODAL_REWIND":
        this.handleRewindRequest(nowMs);
        return true;
      case "ACTION_UNDO":
        this.handleUndoRequest(nowMs);
        return true;
      case "ACTION_SHUFFLE":
        this.handleShuffleRequest(nowMs);
        return true;
      case "ACTION_HINT":
        this.handleHintRequest(nowMs);
        return true;
      default:
        return false;
    }
  }

  private restartCurrentSession(nowMs: number): void {
    this.overlay = "NONE";
    this.clearVisualQueues();
    this.session = reduceSession(this.session, { type: "RESTART" }).state;
    this.tutorial.resetForLevel(nowMs);
    this.persistActiveSessionImmediate();
  }

  private dispatchUiAction(actionId: string, nowMs: number): void {
    if (this.dispatchNavigationAction(actionId, nowMs)) return;
    if (this.dispatchModalOrGameplayAction(actionId, nowMs)) return;

    if (actionId.startsWith("CLAIM_TRINKET_")) {
      const itemId = actionId.replace("CLAIM_TRINKET_", "") as ItemId;
      this.save = claimTrinketChoice(this.save, itemId, this.trinkets);
      this.selectedTrinketId = itemId;
      this.platform.playCue("cat_purr");
      this.platform.writeSave(this.save);
      this.scene = "HOME";
      this.overlay = "NONE";
      this.refreshLayout();
      return;
    }
    this.handleSettingToggle(actionId);
  }

  private toggleMasterAudio(): void {
    const currentlyActive = this.save.bgmEnabled || this.save.soundEnabled;
    const nextState = !currentlyActive;
    this.save = { ...this.save, bgmEnabled: nextState, soundEnabled: nextState };
    this.platform.writeSave(this.save);
    this.platform.pumpBgm(this.overlay !== "NONE");
    if (nextState) {
      this.platform.playCue("tap_float");
    }
  }

  private handleSettingToggle(actionId: string): void {
    if (actionId === "QUICK_TOGGLE_MASTER_AUDIO") {
      this.toggleMasterAudio();
    } else if (actionId === "TOGGLE_BGM") {
      this.save = { ...this.save, bgmEnabled: !this.save.bgmEnabled };
      this.platform.writeSave(this.save);
      this.platform.pumpBgm(this.overlay !== "NONE");
    } else if (actionId === "TOGGLE_SOUND") {
      this.save = { ...this.save, soundEnabled: !this.save.soundEnabled };
      this.platform.writeSave(this.save);
      if (this.save.soundEnabled) this.platform.playCue("tap_float");
    } else if (actionId === "TOGGLE_VIBRATE") {
      this.save = { ...this.save, vibrationEnabled: !this.save.vibrationEnabled };
      this.platform.writeSave(this.save);
    } else if (actionId === "TOGGLE_MOTION") {
      this.save = { ...this.save, reducedMotion: !this.save.reducedMotion };
      this.platform.writeSave(this.save);
    }
  }

  private handleUndoRequest(nowMs: number): void {
    if (this.session.phase !== "PLAYING" || this.session.history.length === 0) return;

    if (this.session.config.adProtected || this.session.freeUndosRemaining > 0) {
      this.session = reduceSession(this.session, { type: "UNDO", useFreeQuota: true }).state;
      this.platform.playCue("undo_pop");
      this.scheduleActiveSessionSave(nowMs);
      return;
    }

    void this.platform.requestRewardedAd(this.getTodayIso()).then((res) => {
      if (res.granted) {
        this.session = reduceSession(this.session, {
          type: "GRANT_AD_UNDOS",
          source: res.source,
        }).state;
        this.session = reduceSession(this.session, { type: "UNDO", useFreeQuota: true }).state;
        this.platform.playCue("undo_pop");
        this.persistActiveSessionImmediate();
      } else {
        this.showToast(this.copy.adFallbackExhausted, Date.now());
      }
    });
  }

  private handleShuffleRequest(nowMs: number): void {
    if (this.session.phase !== "PLAYING" || this.session.desk.items.length <= 1) return;

    if (this.session.config.adProtected || this.session.freeShufflesRemaining > 0) {
      this.session = reduceSession(this.session, { type: "SHUFFLE", useFreeQuota: true }).state;
      this.shuffleAnimStartMs = nowMs;
      this.hintedIds = new Set();
      this.platform.playCue("shuffle_cards");
      this.scheduleActiveSessionSave(nowMs);
      return;
    }

    void this.platform.requestRewardedAd(this.getTodayIso()).then((res) => {
      if (res.granted) {
        this.session = reduceSession(this.session, {
          type: "GRANT_AD_SHUFFLE",
          source: res.source,
        }).state;
        this.session = reduceSession(this.session, { type: "SHUFFLE", useFreeQuota: true }).state;
        this.shuffleAnimStartMs = Date.now();
        this.hintedIds = new Set();
        this.platform.playCue("shuffle_cards");
        this.persistActiveSessionImmediate();
      } else {
        this.showToast(this.copy.adFallbackExhausted, Date.now());
      }
    });
  }

  private handleHintRequest(nowMs: number): void {
    if (this.session.phase !== "PLAYING" || this.session.desk.items.length === 0) return;
    const trayTypes = this.session.tray.map((s) => s.itemType);
    const ids = findSmartHintItemIds(this.session.desk, this.session.floatingIds, trayTypes);
    if (ids.length === 0) return;
    this.hintedIds = new Set(ids);
    this.hintUntilMs = nowMs + 2600;
    this.platform.playCue("hint_sparkle");
  }

  private handleRewindRequest(nowMs: number): void {
    if (this.session.config.adProtected) {
      this.session = reduceSession(this.session, {
        type: "REWIND_THREE",
        source: "COMPLETED",
      }).state;
      this.overlay = "NONE";
      this.platform.playCue("undo_pop");
      this.scheduleActiveSessionSave(nowMs);
      return;
    }

    void this.platform.requestRewardedAd(this.getTodayIso()).then((res) => {
      if (res.granted) {
        this.session = reduceSession(this.session, {
          type: "REWIND_THREE",
          source: res.source,
        }).state;
        this.overlay = "NONE";
        this.platform.playCue("undo_pop");
        this.persistActiveSessionImmediate();
      } else {
        this.showToast(this.copy.adFallbackExhausted, Date.now());
      }
    });
  }

  private showToast(msg: string, nowMs: number): void {
    this.toastText = msg;
    this.toastUntilMs = nowMs + 1600;
  }

  private scheduleActiveSessionSave(nowMs: number): void {
    this.save = {
      ...this.save,
      activeSession:
        this.session.phase === "CLEARED"
          ? null
          : {
              levelId: this.session.config.id,
              dailyDate: this.activeDailyDate,
              actionLog: this.session.actionLog,
            },
    };
    this.saveFlushDueMs = nowMs + 300;
  }

  private persistActiveSessionImmediate(): void {
    this.saveFlushDueMs = 0;
    this.save = {
      ...this.save,
      activeSession:
        this.session.phase === "CLEARED"
          ? null
          : {
              levelId: this.session.config.id,
              dailyDate: this.activeDailyDate,
              actionLog: this.session.actionLog,
            },
    };
    this.platform.writeSave(this.save);
  }

  public render(ctx: CanvasRenderingContext2D, nowMs: number): void {
    this.hitRegions = [];
    const reducedMotion = this.platform.prefersReducedMotion();
    const activeIdx =
      this.scene === "PLAY" && this.activeDailyDate === null
        ? this.session.config.index
        : this.selectedHomeStageIdx;
    const stageInfo = getStageProgressForIndex(
      this.levels,
      activeIdx,
      this.save.unlockedLevelIndex,
    );

    if (this.scene === "HOME") {
      const maxAllowed = Math.min(this.levels.length - 1, this.save.unlockedLevelIndex);
      const selCfg = this.levels[this.selectedHomeStageIdx];
      const stageTileCount = selCfg ? (this.tileCountByLevelId.get(selCfg.id) ?? 30) : 30;
      drawWorkstationHomeScene(
        ctx,
        this.art,
        this.layout,
        {
          save: this.save,
          stageInfo,
          stageTileCount,
          canSelectPrevStage: this.selectedHomeStageIdx > 0,
          canSelectNextStage: this.selectedHomeStageIdx < maxAllowed,
          copy: this.copy,
          trinkets: this.trinkets,
          selectedTrinketId: this.selectedTrinketId,
          catPettedUntilMs: this.catPettedUntilMs,
          todayIsoDate: this.getTodayIso(),
          nowMs,
        },
        this.hitRegions,
      );
    } else {
      this.renderActivePlayScene(ctx, stageInfo, nowMs, reducedMotion);
    }

    this.renderActiveOverlay(ctx, stageInfo.chapterTitle, nowMs, reducedMotion);
    this.renderToastPill(ctx, nowMs);
  }

  private renderActivePlayScene(
    ctx: CanvasRenderingContext2D,
    stageInfo: ReturnType<typeof getStageProgressForIndex>,
    nowMs: number,
    reducedMotion: boolean,
  ): void {
    const boxJump =
      !reducedMotion && nowMs < this.boxJumpUntilMs
        ? Math.sin(((this.boxJumpUntilMs - nowMs) / 260) * Math.PI) * 5
        : 0;
    const shuffleProgress =
      this.shuffleAnimStartMs > 0 ? Math.min(1, (nowMs - this.shuffleAnimStartMs) / 420) : 0;
    const comboRemainRatio =
      nowMs < this.comboBannerUntilMs
        ? (this.comboBannerUntilMs - nowMs) / COMBO_BANNER_DURATION_MS
        : 0;

    const guidedIds = this.tutorial.resolveGuidedTileIds(this.session, nowMs);
    const mergedHints =
      guidedIds.length > 0 ? new Set([...this.hintedIds, ...guidedIds]) : this.hintedIds;

    renderPlayDeskScene({
      ctx,
      art: this.art,
      layout: this.layout,
      session: this.session,
      stageInfo,
      isDaily: this.activeDailyDate !== null,
      audioActive: this.save.bgmEnabled || this.save.soundEnabled,
      copy: this.copy,
      pressedItemId: this.pressedItemId,
      hintedIds: mergedHints,
      uncoverStartById: this.uncoverStartById,
      bump: this.bump,
      shuffleProgress,
      comboStreak: comboRemainRatio > 0 ? this.comboBannerStreak : 0,
      comboRemainRatio,
      flights: this.flights,
      peels: this.peels,
      bursts: this.bursts,
      boxJumpOffset: boxJump,
      undoFlutterOffset: this.tutorial.getUndoFlutterOffset(nowMs, reducedMotion),
      nowMs,
      reducedMotion,
      hitRegions: this.hitRegions,
    });
  }

  private renderActiveOverlay(
    ctx: CanvasRenderingContext2D,
    chapterTitle: string,
    nowMs: number,
    reducedMotion: boolean,
  ): void {
    if (this.cheatsheet.isOpen()) {
      this.cheatsheet.render(
        ctx,
        this.art,
        this.layout,
        this.copy,
        nowMs,
        reducedMotion,
        this.hitRegions,
      );
      return;
    }

    switch (this.overlay) {
      case "STAGE_MAP":
        drawStageMapOverlay(
          ctx,
          this.layout,
          {
            levels: this.levels,
            activeChapter: this.stageMapChapter,
            unlockedLevelIndex: this.save.unlockedLevelIndex,
            selectedStageIndex: this.selectedHomeStageIdx,
          },
          this.hitRegions,
        );
        return;
      case "BOX_FULL":
        drawBoxFullOverlay(
          ctx,
          this.art,
          this.layout,
          this.copy,
          this.session.config.tutorialMode === "tray_pressure",
          this.hitRegions,
        );
        return;
      case "PAUSE":
        drawPauseOverlay(
          ctx,
          this.layout,
          this.copy,
          this.save,
          this.scene === "PLAY",
          this.hitRegions,
        );
        return;
      case "STAGE_CLEAR":
        drawStageClearOverlay(
          ctx,
          this.art,
          this.layout,
          {
            stageNumber: this.session.config.stageNumber,
            stageTitle: this.session.config.title,
            chapterTitle,
            isDaily: this.activeDailyDate !== null,
            hasNextStage: this.session.config.index + 1 < this.levels.length,
            stepsUsed: this.session.stepCount,
            optimalSteps: this.dailyOptimalSteps,
            maxCombo: this.session.maxComboStreak,
          },
          this.copy,
          this.hitRegions,
        );
        return;
      case "CLOCK_OUT":
        drawClockOutTrinketOverlay(
          ctx,
          this.art,
          this.layout,
          this.copy,
          this.save.pendingTrinketChoices,
          this.trinkets,
          this.hitRegions,
        );
        return;
      default:
        return;
    }
  }

  private renderToastPill(ctx: CanvasRenderingContext2D, nowMs: number): void {
    if (!this.toastText || nowMs >= this.toastUntilMs) return;
    const w = 196;
    const h = 42;
    const x = this.layout.stageLeft + (this.layout.stageW - w) / 2;
    const y = this.layout.topY + this.layout.topH + 14;

    ctx.save();
    drawRoundedRect(ctx, x, y, w, h, 21);
    ctx.fillStyle = ANIME_PALETTE.creamLight;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();
    drawSoftText(ctx, this.toastText, x + w / 2, y + h / 2 + 0.5, {
      size: FONT_SIZES.caption + 1,
      weight: "800",
    });
    ctx.restore();
  }
}
