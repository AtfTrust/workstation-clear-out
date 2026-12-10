import type {
  AsciiLevelConfig,
  CopyCatalog,
  ItemId,
  PropKind,
  SaveV2,
  TrinketConfig,
} from "../configs/types";
import { countAllWaveItems } from "../core/level-parser";
import { claimTrinketChoice, computeWorkClockStatus, getStageProgressForIndex } from "../core/meta";
import { type SessionState, reduceSession } from "../core/session-reducer";
import { TRAY_CAPACITY } from "../core/tray/tray-machine";
import type { IPlatformAdapter } from "../infra/interfaces/platform-adapter";
import type { ArtRegistry } from "../render/assets";
import { drawWorkstationHomeScene } from "../render/home-painter";
import { type HitRegion, type StageLayout, computeStageLayout } from "../render/layout";
import {
  drawBoxFullOverlay,
  drawClockOutTrinketOverlay,
  drawPauseOverlay,
  drawStageClearOverlay,
} from "../render/overlay-painter";
import { drawStageMapOverlay } from "../render/stage-map-painter";
import { ANIME_PALETTE, FONT_SIZES, drawRoundedRect, drawSoftText } from "../render/typography";
import { CheatsheetController } from "./cheatsheet-controller";
import { HomeController } from "./home-controller";
import { type ActiveOverlay, OverlayStack } from "./overlay-stack";
import {
  CHEER_BANNER_DURATION_MS,
  COIN_REWIND_PRICE,
  COMBO_BANNER_DURATION_MS,
  type PlayClearModalOutcome,
  PlayController,
} from "./play-controller";
import { renderPlayDeskScene } from "./play-scene-renderer";
import { TutorialDirector } from "./tutorial-director";

export type AppScene = "HOME" | "PLAY";
export type { ActiveOverlay } from "./overlay-stack";

export interface GameAppDeps {
  readonly platform: IPlatformAdapter;
  readonly art: ArtRegistry;
  readonly levels: readonly AsciiLevelConfig[];
  readonly trinkets: readonly TrinketConfig[];
  readonly copy: CopyCatalog;
  readonly getTodayIsoDate?: () => string;
}

const TOGGLE_SETTING_FIELDS = {
  TOGGLE_BGM: "bgmEnabled",
  TOGGLE_SOUND: "soundEnabled",
  TOGGLE_VIBRATE: "vibrationEnabled",
  TOGGLE_MOTION: "reducedMotion",
} as const;

export class GameApp {
  private readonly platform: IPlatformAdapter;
  private readonly art: ArtRegistry;
  private readonly levels: readonly AsciiLevelConfig[];
  private readonly trinkets: readonly TrinketConfig[];
  private readonly copy: CopyCatalog;
  private readonly getTodayIso: () => string;
  private readonly tutorial = new TutorialDirector();
  private readonly cheatsheet = new CheatsheetController();
  private readonly overlays = new OverlayStack();
  private readonly home: HomeController;
  private readonly play: PlayController;
  private readonly tileCountByLevelId = new Map<string, number>();

  private save: SaveV2;
  private scene: AppScene = "HOME";
  private layout: StageLayout;
  private hitRegions: HitRegion[] = [];
  private pressedItemId: string | null = null;
  private pressStartPt: { x: number; y: number } = { x: 0, y: 0 };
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
      this.tileCountByLevelId.set(lvl.id, countAllWaveItems(lvl));
    }

    this.save = this.platform.loadSave();
    this.home = new HomeController(deps.levels.length, this.save.unlockedLevelIndex);
    const firstLevel = this.levels[0];
    if (!firstLevel) {
      throw new Error("GameApp requires at least 1 level");
    }
    this.play = new PlayController(firstLevel, this.save.cumulativeActiveMs);
    this.layout = computeStageLayout(
      this.platform.getWindowMetrics(),
      firstLevel.cols,
      firstLevel.rows,
      TRAY_CAPACITY,
    );
    this.bootstrapInitialRoute(Date.now());
  }

  private bootstrapInitialRoute(nowMs: number): void {
    if (this.save.pendingTrinketChoices.length > 0) {
      this.scene = "HOME";
      this.overlays.replaceAll("CLOCK_OUT");
      return;
    }
    const restored = this.play.tryRestore(
      this.save.activeSession,
      this.levels,
      this.save.cumulativeActiveMs,
      nowMs,
    );
    if (restored !== "NONE") {
      this.scene = "PLAY";
      this.overlays.replaceAll(restored === "BOX_FULL" ? "BOX_FULL" : "NONE");
      this.tutorial.resetForLevel(nowMs);
      this.refreshLayout();
      return;
    }
    if (!this.save.tutorialCompleted && this.save.unlockedLevelIndex === 0) {
      this.startCampaignLevel(0, nowMs);
      return;
    }
    this.scene = "HOME";
    this.overlays.clear();
  }

  public refreshLayout(): void {
    const cols = this.scene === "PLAY" ? this.play.session.desk.cols : 4;
    const rows = this.scene === "PLAY" ? this.play.session.desk.rows : 5;
    const cap = this.scene === "PLAY" ? this.play.session.trayCapacity : TRAY_CAPACITY;
    this.layout = computeStageLayout(this.platform.getWindowMetrics(), cols, rows, cap);
  }

  public getLayout(): StageLayout {
    return this.layout;
  }

  public getScene(): AppScene {
    return this.scene;
  }

  public getOverlay(): ActiveOverlay {
    return this.overlays.top();
  }

  public getOverlayStack(): readonly string[] {
    return this.overlays.snapshot();
  }

  public getSession(): SessionState {
    return this.play.session;
  }

  public getSave(): SaveV2 {
    return this.save;
  }

  public startCampaignLevel(levelIdx: number, nowMs: number): void {
    const clamped = Math.max(0, Math.min(this.levels.length - 1, levelIdx));
    const cfg = this.levels[clamped];
    if (!cfg) return;
    this.home.syncStageAndChapter(clamped, this.levels.length);
    this.play.startCampaign(cfg, this.save.cumulativeActiveMs, nowMs);
    this.scene = "PLAY";
    this.overlays.clear();
    this.cheatsheet.close();
    this.tutorial.resetForLevel(nowMs);
    this.refreshLayout();
    this.persistActiveSessionImmediate();
    this.platform.reportEvent("level_start", { levelId: cfg.id, stage: cfg.stageNumber });
  }

  public startDailyDesk(nowMs: number): void {
    const today = this.getTodayIso();
    this.play.startDaily(today, this.save.cumulativeActiveMs, nowMs);
    this.scene = "PLAY";
    this.overlays.clear();
    this.cheatsheet.close();
    this.tutorial.resetForLevel(nowMs);
    this.refreshLayout();
    this.persistActiveSessionImmediate();
    this.platform.reportEvent("daily_start", { date: today });
  }

  public openCheatsheet(nowMs: number): void {
    this.cheatsheet.open(nowMs);
    this.overlays.push("CHEATSHEET");
  }

  public tick(nowMs: number): void {
    const dt = this.lastTickMs > 0 ? Math.min(100, nowMs - this.lastTickMs) : 16;
    this.lastTickMs = nowMs;
    if (this.saveFlushDueMs > 0 && nowMs >= this.saveFlushDueMs) {
      this.saveFlushDueMs = 0;
      this.platform.writeSave(this.save);
    }

    const topOverlay = this.overlays.top();
    const mood = this.scene === "PLAY" ? this.play.resolveBgmMood() : "calm";
    this.platform.pumpBgm(topOverlay !== "NONE", mood);

    if (topOverlay === "CHEATSHEET") {
      this.cheatsheet.tick(nowMs, this.platform);
      return;
    }

    const activelyPlaying =
      this.scene === "PLAY" && topOverlay === "NONE" && this.play.session.phase === "PLAYING";
    this.play.tick(dt, nowMs, activelyPlaying, this.platform);
  }

  private handleCheatsheetPointerDown(hit: HitRegion | null, nowMs: number): void {
    if (!hit) return;
    if (this.cheatsheet.handleAction(hit.id, nowMs, this.platform) && !this.cheatsheet.isOpen()) {
      this.overlays.remove("CHEATSHEET");
    }
  }

  public handlePointerDown(x: number, y: number, nowMs: number): void {
    this.platform.unlockAudio();
    this.pressStartPt = { x, y };
    const hit = this.findHitRegion(x, y);
    const topOverlay = this.overlays.top();

    if (topOverlay === "CHEATSHEET") {
      this.handleCheatsheetPointerDown(hit, nowMs);
      return;
    }
    if (topOverlay !== "NONE" || !hit) return;

    if (hit.id.startsWith("TRINKET_")) {
      this.home.beginTrinketDrag(hit.id.replace("TRINKET_", "") as ItemId);
    } else if (this.scene === "PLAY" && hit.id.startsWith("TILE_")) {
      this.pressedItemId = hit.id.slice(5);
      this.platform.vibrateLight(nowMs);
    }
  }

  public handlePointerMove(x: number, y: number): void {
    if (this.home.draggingTrinketId) {
      this.save = this.home.moveTrinketDrag(this.save, this.layout, this.pressStartPt, x, y);
      return;
    }
    if (this.pressedItemId && Math.hypot(x - this.pressStartPt.x, y - this.pressStartPt.y) > 28) {
      this.pressedItemId = null;
    }
  }

  public handlePointerUp(x: number, y: number, nowMs: number): void {
    this.platform.unlockAudio();
    if (this.overlays.top() === "CHEATSHEET") return;

    if (this.home.draggingTrinketId) {
      this.home.finishTrinketPointerUp(this.save, this.trinkets, this.platform);
      return;
    }
    if (this.pressedItemId) {
      const targetId = this.pressedItemId;
      this.pressedItemId = null;
      this.tutorial.notifyPlayerTap(nowMs);
      const res = this.play.executeDeskTap(
        targetId,
        this.save,
        this.levels,
        this.trinkets,
        this.layout,
        this.platform,
        this.tutorial,
        nowMs,
      );
      this.save = res.nextSave;
      this.applyPlayModalOutcome(res.modal);
      this.scheduleActiveSessionSave(nowMs);
      return;
    }

    const hit = this.findHitRegion(x, y);
    if (hit) {
      this.dispatchUiAction(hit.id, nowMs);
    } else if (this.scene === "HOME" && this.overlays.isEmpty()) {
      this.home.selectedTrinketId = null;
    }
  }

  public handlePointerCancel(): void {
    this.pressedItemId = null;
    this.home.cancelDrag();
  }

  private findHitRegion(x: number, y: number): HitRegion | null {
    let fallbackTile: HitRegion | null = null;
    for (let i = this.hitRegions.length - 1; i >= 0; i -= 1) {
      const r = this.hitRegions[i];
      if (!r || x < r.x || x > r.x + r.w || y < r.y || y > r.y + r.h) continue;
      if (!r.id.startsWith("TILE_")) return r;
      const itemId = r.id.slice(5);
      if (this.play.session.floatingIds.has(itemId)) return r;
      if (!fallbackTile) fallbackTile = r;
    }
    return fallbackTile;
  }

  private applyPlayModalOutcome(modal: PlayClearModalOutcome): void {
    if (modal === "NONE") return;
    if (modal === "STAGE_CLEAR" || modal === "CLOCK_OUT") {
      this.home.syncStageAndChapter(this.save.unlockedLevelIndex, this.levels.length);
    }
    this.overlays.replaceAll(modal);
  }

  private dispatchNavigationAction(actionId: string, nowMs: number): boolean {
    if (actionId === "OPEN_STAGE_MAP") {
      this.home.syncStageAndChapter(this.home.selectedStageIdx, this.levels.length);
      this.overlays.push("STAGE_MAP");
      this.platform.playCue("tap_float");
      return true;
    }
    if (actionId === "CLOSE_STAGE_MAP") {
      this.overlays.remove("STAGE_MAP");
      this.platform.playCue("tap_float");
      return true;
    }
    if (actionId.startsWith("SELECT_MAP_CHAPTER_")) {
      const ch = Number.parseInt(actionId.replace("SELECT_MAP_CHAPTER_", ""), 10);
      this.home.selectMapChapter(ch, this.platform);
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
    return this.dispatchRouteSwitch(actionId, nowMs);
  }

  private advanceToNextStageOrHome(nowMs: number): void {
    const nextIdx = this.play.session.config.index + 1;
    if (nextIdx < this.levels.length) {
      this.startCampaignLevel(nextIdx, nowMs);
    } else {
      this.goHome();
    }
  }

  private dispatchRouteSwitch(actionId: string, nowMs: number): boolean {
    switch (actionId) {
      case "START_CAMPAIGN":
        this.startCampaignLevel(this.home.selectedStageIdx, nowMs);
        return true;
      case "START_DAILY":
        this.startDailyDesk(nowMs);
        return true;
      case "NEXT_STAGE_NOW":
        this.advanceToNextStageOrHome(nowMs);
        return true;
      case "PAUSE_GO_HOME":
        this.goHome();
        return true;
      case "HOME_PREV_STAGE":
      case "HOME_NEXT_STAGE":
        this.home.stepSelectedStage(
          actionId === "HOME_PREV_STAGE" ? -1 : 1,
          this.levels.length,
          this.save.unlockedLevelIndex,
          this.platform,
        );
        return true;
      default:
        return false;
    }
  }

  private goHome(): void {
    this.scene = "HOME";
    this.overlays.clear();
    this.cheatsheet.close();
    this.refreshLayout();
  }

  private applyPropExecutionResult(
    res: ReturnType<PlayController["handlePropTap"]>,
    nowMs: number,
  ): void {
    this.save = res.nextSave;
    if (res.layoutChanged) this.refreshLayout();
    if (res.toast) this.showToast(res.toast, nowMs);
    this.applyPlayModalOutcome(res.modal);
    this.persistActiveSessionImmediate();
  }

  private dispatchPropOrModalAction(actionId: string, nowMs: number): boolean {
    if (actionId.startsWith("ACTION_PROP_")) {
      const prop = actionId.replace("ACTION_PROP_", "") as PropKind;
      this.applyPropExecutionResult(
        this.play.handlePropTap(
          prop,
          this.save,
          this.levels,
          this.trinkets,
          this.layout,
          this.platform,
          this.tutorial,
          nowMs,
        ),
        nowMs,
      );
      return true;
    }
    if (actionId.startsWith("CONFIRM_BUY_PROP_")) {
      const prop = actionId.replace("CONFIRM_BUY_PROP_", "") as PropKind;
      this.applyPropExecutionResult(
        this.play.confirmPropPurchaseAndUse(
          prop,
          this.save,
          this.levels,
          this.trinkets,
          this.layout,
          this.platform,
          this.tutorial,
          nowMs,
        ),
        nowMs,
      );
      return true;
    }
    if (actionId === "CANCEL_BUY_PROP") {
      this.play.pendingPurchaseProp = null;
      this.platform.playCue("tap_float");
      return true;
    }
    return this.dispatchCoreModalButtons(actionId, nowMs);
  }

  private dispatchCoreModalButtons(actionId: string, nowMs: number): boolean {
    switch (actionId) {
      case "HOME_UPGRADE_DESK": {
        const upg = this.home.tryUpgradeWorkstation(this.save, this.platform, nowMs);
        this.save = upg.nextSave;
        this.showToast(upg.toast, nowMs);
        return true;
      }
      case "PET_HOME_CAT":
        this.home.catPettedUntilMs = nowMs + 1600;
        this.platform.playCue("cat_purr");
        return true;
      case "HOME_OPEN_SETTINGS":
      case "OPEN_PAUSE":
        this.overlays.push("PAUSE");
        return true;
      case "PAUSE_RESUME":
        this.overlays.remove("PAUSE");
        return true;
      case "OPEN_CHEATSHEET":
        this.openCheatsheet(nowMs);
        return true;
      case "MODAL_RESTART":
        this.overlays.clear();
        this.play.restart(nowMs);
        this.tutorial.resetForLevel(nowMs);
        this.refreshLayout();
        this.persistActiveSessionImmediate();
        return true;
      case "MODAL_REWIND":
        this.handleRewindRequest(nowMs, false);
        return true;
      case "MODAL_COIN_REWIND":
        this.handleRewindRequest(nowMs, true);
        return true;
      case "ACTION_HINT":
        this.play.triggerSmartHint(this.copy, this.platform, nowMs);
        return true;
      default:
        return false;
    }
  }

  private dispatchUiAction(actionId: string, nowMs: number): void {
    if (this.dispatchNavigationAction(actionId, nowMs)) return;
    if (this.dispatchPropOrModalAction(actionId, nowMs)) return;

    if (actionId.startsWith("CLAIM_TRINKET_")) {
      const itemId = actionId.replace("CLAIM_TRINKET_", "") as ItemId;
      this.save = claimTrinketChoice(this.save, itemId, this.trinkets);
      this.home.selectedTrinketId = itemId;
      this.platform.playCue("cat_purr");
      this.platform.writeSave(this.save);
      this.goHome();
      return;
    }
    this.handleSettingToggle(actionId);
  }

  private handleSettingToggle(actionId: string): void {
    if (actionId === "QUICK_TOGGLE_MASTER_AUDIO") {
      const nextState = !(this.save.bgmEnabled || this.save.soundEnabled);
      this.save = { ...this.save, bgmEnabled: nextState, soundEnabled: nextState };
      this.platform.writeSave(this.save);
      this.platform.pumpBgm(!this.overlays.isEmpty(), this.play.resolveBgmMood());
      if (nextState) this.platform.playCue("tap_float");
      return;
    }
    const field = TOGGLE_SETTING_FIELDS[actionId as keyof typeof TOGGLE_SETTING_FIELDS];
    if (!field) return;

    const nextVal = !this.save[field];
    this.save = { ...this.save, [field]: nextVal };
    if (field === "soundEnabled" && nextVal) {
      this.platform.playCue("tap_float");
    }
    this.platform.writeSave(this.save);
    this.platform.pumpBgm(!this.overlays.isEmpty(), this.play.resolveBgmMood());
  }

  private handleRewindRequest(nowMs: number, useCoins: boolean): void {
    if (useCoins) {
      if (this.save.coins < COIN_REWIND_PRICE) {
        this.showToast("薪水不足", nowMs);
        return;
      }
      this.save = { ...this.save, coins: this.save.coins - COIN_REWIND_PRICE };
      this.play.session = reduceSession(this.play.session, {
        type: "REWIND_THREE",
        source: "COMPLETED",
      }).state;
      this.overlays.remove("BOX_FULL");
      this.platform.playCue("coin_chime");
      this.platform.playCue("undo_pop");
      this.persistActiveSessionImmediate();
      return;
    }

    if (this.play.session.config.adProtected) {
      this.play.session = reduceSession(this.play.session, {
        type: "REWIND_THREE",
        source: "COMPLETED",
      }).state;
      this.overlays.remove("BOX_FULL");
      this.platform.playCue("undo_pop");
      this.scheduleActiveSessionSave(nowMs);
      return;
    }

    void this.platform.requestRewardedAd(this.getTodayIso()).then((res) => {
      if (res.granted) {
        this.play.session = reduceSession(this.play.session, {
          type: "REWIND_THREE",
          source: res.source,
        }).state;
        this.overlays.remove("BOX_FULL");
        this.platform.playCue("undo_pop");
        this.persistActiveSessionImmediate();
      } else {
        this.showToast(this.copy.adFallbackExhausted, Date.now());
      }
    });
  }

  private showToast(msg: string, nowMs: number): void {
    this.toastText = msg;
    this.toastUntilMs = nowMs + 1800;
  }

  private buildActiveSessionRecord(): SaveV2["activeSession"] {
    if (this.play.session.phase === "CLEARED") return null;
    return {
      levelId: this.play.session.config.id,
      dailyDate: this.play.activeDailyDate,
      actionLog: this.play.session.actionLog,
    };
  }

  private scheduleActiveSessionSave(nowMs: number): void {
    if (this.play.session.phase === "CLEARED") return;
    this.save = { ...this.save, activeSession: this.buildActiveSessionRecord() };
    this.saveFlushDueMs = nowMs + 300;
  }

  private persistActiveSessionImmediate(): void {
    this.saveFlushDueMs = 0;
    this.save = { ...this.save, activeSession: this.buildActiveSessionRecord() };
    this.platform.writeSave(this.save);
  }

  public render(ctx: CanvasRenderingContext2D, nowMs: number): void {
    this.hitRegions = [];
    const reducedMotion = this.platform.prefersReducedMotion();
    const activeIdx =
      this.scene === "PLAY" && this.play.activeDailyDate === null
        ? this.play.session.config.index
        : this.home.selectedStageIdx;
    const stageInfo = getStageProgressForIndex(
      this.levels,
      activeIdx,
      this.save.unlockedLevelIndex,
    );

    if (this.scene === "HOME") {
      const maxAllowed = Math.min(this.levels.length - 1, this.save.unlockedLevelIndex);
      const selCfg = this.levels[this.home.selectedStageIdx];
      const stageTileCount = selCfg ? (this.tileCountByLevelId.get(selCfg.id) ?? 42) : 42;
      drawWorkstationHomeScene(
        ctx,
        this.art,
        this.layout,
        {
          save: this.save,
          stageInfo,
          stageTileCount,
          canSelectPrevStage: this.home.selectedStageIdx > 0,
          canSelectNextStage: this.home.selectedStageIdx < maxAllowed,
          copy: this.copy,
          trinkets: this.trinkets,
          selectedTrinketId: this.home.selectedTrinketId,
          catPettedUntilMs: this.home.catPettedUntilMs,
          todayIsoDate: this.getTodayIso(),
          nowMs,
        },
        this.hitRegions,
      );
    } else {
      this.renderActivePlayScene(ctx, stageInfo, nowMs, reducedMotion);
    }

    this.renderTopOverlay(ctx, stageInfo.chapterTitle, nowMs, reducedMotion);
    this.renderToastPill(ctx, nowMs);
  }

  private renderActivePlayScene(
    ctx: CanvasRenderingContext2D,
    stageInfo: ReturnType<typeof getStageProgressForIndex>,
    nowMs: number,
    reducedMotion: boolean,
  ): void {
    const p = this.play;
    const boxJump =
      !reducedMotion && nowMs < p.boxJumpUntilMs
        ? Math.sin(((p.boxJumpUntilMs - nowMs) / 250) * Math.PI) * 5
        : 0;
    const shuffleProgress =
      p.shuffleAnimStartMs > 0 ? Math.min(1, (nowMs - p.shuffleAnimStartMs) / 420) : 0;
    const comboRemainRatio =
      nowMs < p.comboBannerUntilMs ? (p.comboBannerUntilMs - nowMs) / COMBO_BANNER_DURATION_MS : 0;
    const cheerRemainRatio =
      nowMs < p.cheerBannerUntilMs ? (p.cheerBannerUntilMs - nowMs) / CHEER_BANNER_DURATION_MS : 0;

    const guidedIds = this.tutorial.resolveGuidedTileIds(p.session, nowMs);
    const mergedHints =
      guidedIds.length > 0 ? new Set([...p.hintedIds, ...guidedIds]) : p.hintedIds;
    const controlsLocked = !this.overlays.isEmpty() || p.session.phase !== "PLAYING";

    renderPlayDeskScene({
      ctx,
      art: this.art,
      layout: this.layout,
      session: p.session,
      stageInfo,
      isDaily: p.activeDailyDate !== null,
      audioActive: this.save.bgmEnabled || this.save.soundEnabled,
      walletCoins: this.save.coins,
      inventory: this.save.inventory,
      pendingPurchaseProp: p.pendingPurchaseProp,
      controlsLocked,
      idleMs: Math.max(0, nowMs - p.lastActionMs),
      copy: this.copy,
      pressedItemId: this.pressedItemId,
      hintedIds: mergedHints,
      uncoverStartById: p.uncoverStartById,
      bump: p.bump,
      shuffleProgress,
      comboStreak: comboRemainRatio > 0 ? p.comboBannerStreak : 0,
      comboRemainRatio,
      cheerBannerText: cheerRemainRatio > 0 ? p.cheerBannerText : "",
      cheerRemainRatio,
      flights: p.flights,
      peels: p.peels,
      bursts: p.bursts,
      boxJumpOffset: boxJump,
      undoFlutterOffset: this.tutorial.getUndoFlutterOffset(nowMs, reducedMotion),
      nowMs,
      reducedMotion,
      hitRegions: this.hitRegions,
    });
  }

  private renderStageClearModal(ctx: CanvasRenderingContext2D, chapterTitle: string): void {
    const s = this.play.session;
    const clock = computeWorkClockStatus(s.elapsedMs, s.config.parTimeSec ?? 120);
    const settle = this.play.lastSettlement;
    drawStageClearOverlay(
      ctx,
      this.art,
      this.layout,
      {
        stageNumber: s.config.stageNumber,
        stageTitle: s.config.title,
        chapterTitle,
        isDaily: this.play.activeDailyDate !== null,
        isBoss: s.config.isBoss === true,
        hasNextStage: s.config.index + 1 < this.levels.length,
        stepsUsed: s.stepCount,
        optimalSteps: this.play.dailyOptimalSteps,
        maxCombo: s.maxComboStreak,
        starsEarned: settle?.starsEarned ?? 3,
        clockText: clock.clockText,
        isOvertime: clock.phase === "overtime",
        baseSalary: settle?.baseSalary ?? 95,
        onTimeBonus: settle?.onTimeBonus ?? clock.onTimeBonusCoins,
        comboBonus: s.earnedCoins,
        totalCoinsAwarded: settle?.totalCoinsAwarded ?? 95 + clock.onTimeBonusCoins + s.earnedCoins,
        bossGiftGranted: settle?.bossGiftGranted ?? false,
      },
      this.copy,
      this.hitRegions,
    );
  }

  private renderTopOverlay(
    ctx: CanvasRenderingContext2D,
    chapterTitle: string,
    nowMs: number,
    reducedMotion: boolean,
  ): void {
    switch (this.overlays.top()) {
      case "NONE":
        return;
      case "CHEATSHEET":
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
      case "STAGE_MAP":
        drawStageMapOverlay(
          ctx,
          this.layout,
          {
            levels: this.levels,
            activeChapter: this.home.stageMapChapter,
            unlockedLevelIndex: this.save.unlockedLevelIndex,
            selectedStageIndex: this.home.selectedStageIdx,
            bestStarsByLevel: this.save.bestStarsByLevel,
          },
          this.hitRegions,
        );
        return;
      case "BOX_FULL":
        drawBoxFullOverlay(
          ctx,
          this.art,
          this.layout,
          {
            copy: this.copy,
            adProtected: this.play.session.config.adProtected,
            walletCoins: this.save.coins,
            coinRescueCost: COIN_REWIND_PRICE,
            showTutorialHint: this.play.session.config.tutorialMode === "tray_pressure",
          },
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
        this.renderStageClearModal(ctx, chapterTitle);
        return;
      case "CLOCK_OUT":
        drawClockOutTrinketOverlay(
          ctx,
          this.art,
          this.layout,
          this.copy,
          this.save.pendingTrinketChoices,
          this.trinkets,
          this.play.session.config.index + 1 < this.levels.length,
          this.hitRegions,
        );
        return;
    }
  }

  private renderToastPill(ctx: CanvasRenderingContext2D, nowMs: number): void {
    if (!this.toastText || nowMs >= this.toastUntilMs) return;
    const w = Math.min(284, Math.max(196, this.toastText.length * 14 + 34));
    const h = 40;
    const x = this.layout.stageLeft + (this.layout.stageW - w) / 2;
    const y = this.layout.topY + this.layout.topH + 34;

    ctx.save();
    drawRoundedRect(ctx, x, y + 2, w, h, 20);
    ctx.fillStyle = ANIME_PALETTE.shadowWarm;
    ctx.fill();
    drawRoundedRect(ctx, x, y, w, h, 20);
    ctx.fillStyle = ANIME_PALETTE.creamLight;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ANIME_PALETTE.lineBrown;
    ctx.stroke();
    drawSoftText(ctx, this.toastText, x + w / 2, y + h / 2 + 0.5, {
      size: FONT_SIZES.caption + 0.5,
      weight: "800",
      color: ANIME_PALETTE.inkDark,
    });
    ctx.restore();
  }
}
