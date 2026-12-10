import {
  type ActiveSessionRecord,
  type AsciiLevelConfig,
  type BgmMood,
  type CopyCatalog,
  type DeskItem,
  type ItemId,
  PROP_PRICES,
  type PropKind,
  type SaveV2,
  type TrinketConfig,
} from "../configs/types";
import { generateDailyDesk } from "../core/daily";
import {
  SUITE_CHEER_LINES,
  type VictorySettlement,
  applyLevelVictoryToSave,
  computeWorkClockStatus,
  consumePropFromSave,
  purchasePropWithCoins,
} from "../core/meta";
import { extractMagnetTriplet, findSmartHintItemIds } from "../core/rules";
import {
  type SessionEvent,
  type SessionState,
  createInitialSession,
  getEffectiveTrayCapacity,
  reduceSession,
  replayActionLog,
} from "../core/session-reducer";
import { EXPANDED_TRAY_CAPACITY } from "../core/tray/tray-machine";
import type { IPlatformAdapter } from "../infra/interfaces/platform-adapter";
import { type StageLayout, getHalfGridCenter, getTraySlotCenter } from "../render/layout";
import type {
  BlockedBumpTween,
  FlyingItemTween,
  MatchBurstTween,
  StickyPeelTween,
} from "../render/tween";
import type { TutorialDirector } from "./tutorial-director";

export const COMBO_BANNER_DURATION_MS = 4500;
export const CHEER_BANNER_DURATION_MS = 2800;
export const COIN_REWIND_PRICE = 180;

export type PlayClearModalOutcome = "NONE" | "BOX_FULL" | "STAGE_CLEAR" | "CLOCK_OUT";

export class PlayController {
  public session: SessionState;
  public activeDailyDate: string | null = null;
  public dailyOptimalSteps = 72;
  public lastSettlement: VictorySettlement | null = null;

  public flights: FlyingItemTween[] = [];
  public peels: StickyPeelTween[] = [];
  public bursts: MatchBurstTween[] = [];
  public uncoverStartById = new Map<string, number>();
  public bump: BlockedBumpTween | null = null;
  public hintedIds: ReadonlySet<string> = new Set();
  public hintUntilMs = 0;
  public shuffleAnimStartMs = 0;
  public boxJumpUntilMs = 0;
  public comboBannerUntilMs = 0;
  public comboBannerStreak = 0;
  public cheerBannerText = "";
  public cheerBannerUntilMs = 0;
  public pendingPurchaseProp: PropKind | null = null;
  public lastActionMs = 0;
  private lastHeartbeatBucket = -1;

  public constructor(initialLevel: AsciiLevelConfig, cumulativeMs: number) {
    this.session = createInitialSession(initialLevel, cumulativeMs);
  }

  public resetVisualQueues(nowMs: number): void {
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
    this.cheerBannerText = "";
    this.cheerBannerUntilMs = 0;
    this.pendingPurchaseProp = null;
    this.lastActionMs = nowMs;
    this.lastHeartbeatBucket = -1;
  }

  public startCampaign(cfg: AsciiLevelConfig, cumulativeMs: number, nowMs: number): void {
    this.activeDailyDate = null;
    this.lastSettlement = null;
    this.session = createInitialSession(cfg, cumulativeMs);
    this.resetVisualQueues(nowMs);
  }

  public startDaily(todayIso: string, cumulativeMs: number, nowMs: number): void {
    const daily = generateDailyDesk(todayIso);
    this.activeDailyDate = todayIso;
    this.dailyOptimalSteps = daily.optimalSteps;
    this.lastSettlement = null;
    this.session = createInitialSession(daily.config, cumulativeMs);
    this.resetVisualQueues(nowMs);
  }

  public tryRestore(
    rec: ActiveSessionRecord | null,
    levels: readonly AsciiLevelConfig[],
    cumulativeMs: number,
    nowMs: number,
  ): "NONE" | "PLAYING" | "BOX_FULL" {
    if (!rec || rec.actionLog.length === 0) return "NONE";
    if (rec.dailyDate) {
      const daily = generateDailyDesk(rec.dailyDate);
      this.activeDailyDate = rec.dailyDate;
      this.dailyOptimalSteps = daily.optimalSteps;
      this.session = replayActionLog(daily.config, rec.actionLog, cumulativeMs);
    } else {
      const cfg = levels.find((l) => l.id === rec.levelId);
      if (!cfg) return "NONE";
      this.activeDailyDate = null;
      this.session = replayActionLog(cfg, rec.actionLog, cumulativeMs);
    }
    if (this.session.phase === "CLEARED" || this.session.stepCount === 0) {
      return "NONE";
    }
    this.resetVisualQueues(nowMs);
    return this.session.phase === "BOX_FULL" ? "BOX_FULL" : "PLAYING";
  }

  public restart(nowMs: number): void {
    this.resetVisualQueues(nowMs);
    this.lastSettlement = null;
    this.session = reduceSession(this.session, { type: "RESTART" }).state;
  }

  public resolveBgmMood(): BgmMood {
    if (this.session.config.isBoss) return "boss";
    const clock = computeWorkClockStatus(
      this.session.elapsedMs,
      this.session.config.parTimeSec ?? 120,
    );
    const effCap = getEffectiveTrayCapacity(this.session);
    if (clock.phase === "rush" || this.session.tray.length >= effCap - 2) {
      return "rush";
    }
    return "calm";
  }

  public tick(
    dtMs: number,
    nowMs: number,
    isActivelyPlaying: boolean,
    platform: IPlatformAdapter,
  ): void {
    this.flights = this.flights.filter((f) => nowMs - f.startMs < f.durationMs);
    this.peels = this.peels.filter((p) => nowMs - p.startMs < p.durationMs);
    this.bursts = this.bursts.filter((b) => nowMs - b.startMs < b.durationMs);
    if (this.hintUntilMs > 0 && nowMs >= this.hintUntilMs) {
      this.hintedIds = new Set();
      this.hintUntilMs = 0;
    }
    if (!isActivelyPlaying) return;

    this.session = reduceSession(this.session, { type: "TICK_ELAPSED", deltaMs: dtMs }).state;
    const clock = computeWorkClockStatus(
      this.session.elapsedMs,
      this.session.config.parTimeSec ?? 120,
    );
    if (clock.phase === "rush" && clock.remainingSec <= 15) {
      const bucket = Math.floor(clock.remainingSec / 5);
      if (bucket !== this.lastHeartbeatBucket) {
        this.lastHeartbeatBucket = bucket;
        platform.playCue("heartbeat_warn");
      }
    }
  }

  private showCheer(text: string, nowMs: number): void {
    this.cheerBannerText = text;
    this.cheerBannerUntilMs = nowMs + CHEER_BANNER_DURATION_MS;
  }

  private recordNewlyUncovered(prevFloating: ReadonlySet<string>, nowMs: number): void {
    for (const id of this.session.floatingIds) {
      if (!prevFloating.has(id)) {
        this.uncoverStartById.set(id, nowMs);
      }
    }
  }

  public executeDeskTap(
    itemId: string,
    save: SaveV2,
    levels: readonly AsciiLevelConfig[],
    trinkets: readonly TrinketConfig[],
    layout: StageLayout,
    platform: IPlatformAdapter,
    tutorial: TutorialDirector,
    nowMs: number,
  ): { readonly nextSave: SaveV2; readonly modal: PlayClearModalOutcome } {
    this.lastActionMs = nowMs;
    this.pendingPurchaseProp = null;
    const beforeItems = this.session.desk.items;
    const prevFloating = this.session.floatingIds;
    const outcome = reduceSession(this.session, { type: "TAP_ITEM", itemId });
    this.session = outcome.state;
    this.hintedIds = new Set();
    this.recordNewlyUncovered(prevFloating, nowMs);

    return this.applyOutcomeEvents(
      outcome.events,
      beforeItems,
      save,
      levels,
      trinkets,
      layout,
      platform,
      tutorial,
      nowMs,
    );
  }

  private applyOutcomeEvents(
    events: readonly SessionEvent[],
    beforeItems: readonly DeskItem[],
    save: SaveV2,
    levels: readonly AsciiLevelConfig[],
    trinkets: readonly TrinketConfig[],
    layout: StageLayout,
    platform: IPlatformAdapter,
    tutorial: TutorialDirector,
    nowMs: number,
  ): { readonly nextSave: SaveV2; readonly modal: PlayClearModalOutcome } {
    let curSave = save;
    let modal: PlayClearModalOutcome = "NONE";

    for (const ev of events) {
      const res = this.processSingleEvent(
        ev,
        beforeItems,
        curSave,
        levels,
        trinkets,
        layout,
        platform,
        tutorial,
        nowMs,
      );
      curSave = res.nextSave;
      if (res.modal !== "NONE") modal = res.modal;
    }
    return { nextSave: curSave, modal };
  }

  private processThrillBonusEvent(
    ev: SessionEvent,
    platform: IPlatformAdapter,
    nowMs: number,
  ): boolean {
    switch (ev.type) {
      case "SUITE_COMBO_BONUS":
        platform.playCue("combo_cheer");
        platform.playCue("coin_chime");
        this.showCheer(`${SUITE_CHEER_LINES[ev.suite]} +¥${ev.bonusCoins}`, nowMs);
        return true;
      case "URGENT_ACTIVATED":
        platform.playCue("urgent_stamp");
        this.showCheer("老板塞急件！限8步清掉", nowMs);
        return true;
      case "URGENT_RESOLVED":
        platform.playCue("coin_chime");
        this.showCheer(`加急件办妥！红包 +¥${ev.bonusCoins}`, nowMs);
        return true;
      case "TRAY_SEALED":
        platform.playCue("box_warn");
        this.showCheer(`急件超时！封1格${ev.sealSteps}步`, nowMs);
        return true;
      case "CLUTCH_RESCUE":
        platform.playCue("combo_cheer");
        this.showCheer(`绝地清场！救急奖 +¥${ev.bonusCoins}`, nowMs);
        return true;
      case "BOSS_WAVE_ARRIVED":
        platform.playCue("boss_wave");
        this.showCheer(`第${ev.waveNumber}/${ev.totalWaves}波急件到！+¥${ev.bonusCoins}`, nowMs);
        return true;
      default:
        return false;
    }
  }

  private processSingleEvent(
    ev: SessionEvent,
    beforeItems: readonly DeskItem[],
    save: SaveV2,
    levels: readonly AsciiLevelConfig[],
    trinkets: readonly TrinketConfig[],
    layout: StageLayout,
    platform: IPlatformAdapter,
    tutorial: TutorialDirector,
    nowMs: number,
  ): { readonly nextSave: SaveV2; readonly modal: PlayClearModalOutcome } {
    if (this.processThrillBonusEvent(ev, platform, nowMs)) {
      return { nextSave: save, modal: "NONE" };
    }
    switch (ev.type) {
      case "ITEM_BLOCKED":
        platform.playCue("blocked_wood");
        this.bump = {
          itemId: ev.item.id,
          blockerItemIds: ev.evaluation.blockerItemIds,
          blockerObstacleIds: ev.evaluation.blockerObstacleIds,
          startMs: nowMs,
          durationMs: 440,
        };
        return { nextSave: save, modal: "NONE" };
      case "ITEM_SLID":
        this.enqueueFlight(ev.item, ev.targetSlotIndex, trinkets, layout, platform, nowMs);
        tutorial.notifyUnmatchedTrayLand(this.session, nowMs);
        if (this.session.tray.length >= getEffectiveTrayCapacity(this.session) - 1) {
          platform.playCue("heartbeat_warn");
        }
        return { nextSave: save, modal: "NONE" };
      case "TRIPLET_CLEARED":
        this.enqueueMatchBurst(
          ev.itemType,
          ev.clearedSlotIndex,
          ev.comboStreak,
          trinkets,
          layout,
          platform,
          nowMs,
        );
        return { nextSave: save, modal: "NONE" };
      case "STICKY_PEELED":
        this.enqueueStickyPeels(ev.itemIds, beforeItems, layout, platform, nowMs);
        return { nextSave: save, modal: "NONE" };
      case "CAT_WOKE":
        platform.playCue("cat_purr");
        return { nextSave: save, modal: "NONE" };
      case "BOX_FULL":
        return { nextSave: save, modal: this.handleBoxFull(platform) };
      case "DESK_CLEARED":
        return this.settleVictory(save, levels, trinkets, platform);
      default:
        return { nextSave: save, modal: "NONE" };
    }
  }

  private enqueueFlight(
    item: DeskItem,
    slotIndex: number,
    trinkets: readonly TrinketConfig[],
    layout: StageLayout,
    platform: IPlatformAdapter,
    nowMs: number,
  ): void {
    const start = getHalfGridCenter(layout, item.hx, item.hy, item.layer);
    const cap = this.session.trayCapacity;
    const dest = getTraySlotCenter(layout, Math.max(0, Math.min(cap - 1, slotIndex)), cap);
    const meta = trinkets.find((t) => t.id === item.itemType);
    platform.playCue("tap_float");
    platform.playCue(meta?.foleyCue ?? "land_soft");
    this.flights.push({
      itemId: item.id,
      itemType: item.itemType,
      fromX: start.x,
      fromY: start.y,
      toX: dest.x,
      toY: dest.y,
      startMs: nowMs,
      durationMs: 260,
    });
  }

  private enqueueStickyPeels(
    peeledIds: readonly string[],
    beforeItems: readonly DeskItem[],
    layout: StageLayout,
    platform: IPlatformAdapter,
    nowMs: number,
  ): void {
    platform.playCue("sticky_peel");
    for (const id of peeledIds) {
      const found = beforeItems.find((i) => i.id === id);
      if (found) {
        const pt = getHalfGridCenter(layout, found.hx, found.hy, found.layer);
        this.peels.push({ x: pt.x, y: pt.y, startMs: nowMs, durationMs: 420 });
      }
    }
  }

  private enqueueMatchBurst(
    itemType: ItemId,
    slotIndex: number,
    comboStreak: number,
    trinkets: readonly TrinketConfig[],
    layout: StageLayout,
    platform: IPlatformAdapter,
    nowMs: number,
  ): void {
    this.boxJumpUntilMs = nowMs + 250;
    this.comboBannerStreak = comboStreak;
    this.comboBannerUntilMs = nowMs + COMBO_BANNER_DURATION_MS;
    platform.playCue("match_drawer", comboStreak);
    const meta = trinkets.find((t) => t.id === itemType);
    const cap = this.session.trayCapacity;
    const pt = getTraySlotCenter(layout, Math.max(0, Math.min(cap - 1, slotIndex)), cap);
    this.bursts.push({
      x: pt.x,
      y: pt.y,
      accentHex: meta?.accentHex ?? "#F29E4C",
      comboStreak,
      startMs: nowMs,
      durationMs: 620,
    });
  }

  private handleBoxFull(platform: IPlatformAdapter): PlayClearModalOutcome {
    platform.playCue("box_warn");
    const autoReset =
      this.session.config.tutorialMode === "first_match" ||
      this.session.config.tutorialMode === "blocker_lesson";
    if (autoReset) {
      this.session = reduceSession(this.session, { type: "RESTART" }).state;
      return "NONE";
    }
    return "BOX_FULL";
  }

  private settleVictory(
    save: SaveV2,
    levels: readonly AsciiLevelConfig[],
    trinkets: readonly TrinketConfig[],
    platform: IPlatformAdapter,
  ): { readonly nextSave: SaveV2; readonly modal: PlayClearModalOutcome } {
    const settlement = applyLevelVictoryToSave(
      save,
      this.session.config,
      levels,
      trinkets,
      this.activeDailyDate,
      this.session.stepCount,
      this.session.elapsedMs,
      this.session.earnedCoins,
      this.session.revivesUsed,
    );
    this.lastSettlement = settlement;
    const nextSave: SaveV2 = {
      ...settlement.nextSave,
      cumulativeActiveMs: save.cumulativeActiveMs + this.session.elapsedMs,
    };
    platform.writeSave(nextSave);
    platform.playCue("coin_chime");

    if (settlement.triggeredClockOut) {
      platform.playCue("clock_out");
      return { nextSave, modal: "CLOCK_OUT" };
    }
    platform.playCue("clock_tick");
    return { nextSave, modal: "STAGE_CLEAR" };
  }

  private isPropUsableInBoard(prop: PropKind): boolean {
    switch (prop) {
      case "undo":
        return this.session.history.length > 0;
      case "shuffle":
        return this.session.desk.items.length > 1;
      case "magnet":
        return (
          this.session.desk.items.length > 0 &&
          extractMagnetTriplet(this.session.desk, this.session.tray, this.session.floatingIds) !==
            null
        );
      case "expand":
        return this.session.trayCapacity < EXPANDED_TRAY_CAPACITY;
    }
  }

  private executeConfirmedProp(
    prop: PropKind,
    save: SaveV2,
    levels: readonly AsciiLevelConfig[],
    trinkets: readonly TrinketConfig[],
    layout: StageLayout,
    platform: IPlatformAdapter,
    tutorial: TutorialDirector,
    nowMs: number,
  ): { readonly nextSave: SaveV2; readonly modal: PlayClearModalOutcome } {
    this.lastActionMs = nowMs;
    this.hintedIds = new Set();
    const beforeItems = this.session.desk.items;
    const prevFloating = this.session.floatingIds;

    if (prop === "undo") {
      this.session = reduceSession(this.session, { type: "UNDO", useFreeQuota: false }).state;
      platform.playCue("undo_pop");
      this.showCheer("已撤回上一步", nowMs);
      return { nextSave: save, modal: "NONE" };
    }
    if (prop === "shuffle") {
      this.session = reduceSession(this.session, { type: "SHUFFLE", useFreeQuota: false }).state;
      this.shuffleAnimStartMs = nowMs;
      platform.playCue("shuffle_cards");
      this.showCheer("桌面已重新洗牌", nowMs);
      return { nextSave: save, modal: "NONE" };
    }
    if (prop === "expand") {
      this.session = reduceSession(this.session, { type: "EXPAND" }).state;
      platform.playCue("combo_cheer");
      this.showCheer("收纳盒扩至 8 格！", nowMs);
      return { nextSave: save, modal: "NONE" };
    }

    const out = reduceSession(this.session, { type: "MAGNET" });
    this.session = out.state;
    this.recordNewlyUncovered(prevFloating, nowMs);
    this.showCheer("同事搭把手！清走一组", nowMs);
    return this.applyOutcomeEvents(
      out.events,
      beforeItems,
      save,
      levels,
      trinkets,
      layout,
      platform,
      tutorial,
      nowMs,
    );
  }

  public handlePropTap(
    prop: PropKind,
    save: SaveV2,
    levels: readonly AsciiLevelConfig[],
    trinkets: readonly TrinketConfig[],
    layout: StageLayout,
    platform: IPlatformAdapter,
    tutorial: TutorialDirector,
    nowMs: number,
  ): {
    readonly nextSave: SaveV2;
    readonly modal: PlayClearModalOutcome;
    readonly toast: string;
    readonly layoutChanged: boolean;
  } {
    if (this.session.phase !== "PLAYING") {
      return { nextSave: save, modal: "NONE", toast: "", layoutChanged: false };
    }

    const hasStock = this.session.config.adProtected || save.inventory[prop] > 0;
    if (!hasStock) {
      platform.vibrateLight(nowMs);
      platform.playCue("blocked_wood");
      if (save.coins >= PROP_PRICES[prop]) {
        this.pendingPurchaseProp = prop;
        return { nextSave: save, modal: "NONE", toast: "", layoutChanged: false };
      }
      this.pendingPurchaseProp = null;
      return {
        nextSave: save,
        modal: "NONE",
        toast: "道具已用完，过关赚薪水补充",
        layoutChanged: false,
      };
    }

    if (!this.isPropUsableInBoard(prop)) {
      platform.playCue("blocked_wood");
      return {
        nextSave: save,
        modal: "NONE",
        toast: prop === "undo" ? "当前没有可撤回步骤" : "当前无需使用该道具",
        layoutChanged: false,
      };
    }

    this.pendingPurchaseProp = null;
    const consumed = this.session.config.adProtected
      ? save
      : consumePropFromSave(save, prop).nextSave;
    const exec = this.executeConfirmedProp(
      prop,
      consumed,
      levels,
      trinkets,
      layout,
      platform,
      tutorial,
      nowMs,
    );
    return {
      nextSave: exec.nextSave,
      modal: exec.modal,
      toast: "",
      layoutChanged: prop === "expand",
    };
  }

  public confirmPropPurchaseAndUse(
    prop: PropKind,
    save: SaveV2,
    levels: readonly AsciiLevelConfig[],
    trinkets: readonly TrinketConfig[],
    layout: StageLayout,
    platform: IPlatformAdapter,
    tutorial: TutorialDirector,
    nowMs: number,
  ): {
    readonly nextSave: SaveV2;
    readonly modal: PlayClearModalOutcome;
    readonly toast: string;
    readonly layoutChanged: boolean;
  } {
    this.pendingPurchaseProp = null;
    const bought = purchasePropWithCoins(save, prop);
    if (!bought.ok) {
      platform.playCue("blocked_wood");
      return {
        nextSave: save,
        modal: "NONE",
        toast: "薪水不足，过关领薪水补充",
        layoutChanged: false,
      };
    }
    platform.playCue("coin_chime");
    if (!this.isPropUsableInBoard(prop)) {
      platform.writeSave(bought.nextSave);
      return {
        nextSave: bought.nextSave,
        modal: "NONE",
        toast: "已补充 1 次道具入库",
        layoutChanged: false,
      };
    }
    const consumed = consumePropFromSave(bought.nextSave, prop).nextSave;
    const exec = this.executeConfirmedProp(
      prop,
      consumed,
      levels,
      trinkets,
      layout,
      platform,
      tutorial,
      nowMs,
    );
    return {
      nextSave: exec.nextSave,
      modal: exec.modal,
      toast: "",
      layoutChanged: prop === "expand",
    };
  }

  public triggerSmartHint(copy: CopyCatalog, platform: IPlatformAdapter, nowMs: number): void {
    if (this.session.phase !== "PLAYING" || this.session.desk.items.length === 0) return;
    this.lastActionMs = nowMs;
    const trayTypes = this.session.tray.map((s) => s.itemType);
    const ids = findSmartHintItemIds(this.session.desk, this.session.floatingIds, trayTypes);
    if (ids.length === 0) return;
    this.hintedIds = new Set(ids);
    this.hintUntilMs = nowMs + 2600;
    platform.playCue("hint_sparkle");
    if (!copy.hintLabel) return;
  }
}
