import type {
  ActiveSessionRecord,
  AsciiLevelConfig,
  AudioCueId,
  CozyAtlasManifest,
  DeskItem,
  FacilitiesCatalog,
  FontMetricsTable,
  ItemId,
  LayoutRect,
  PropKind,
  SaveV4,
} from "../configs/types";
import type { CozyLayoutRects } from "../core/cozy-layout";
import {
  type ClearingBatchState,
  type SessionAction,
  type SessionEvent,
  type SessionState,
  createInitialSession,
  exportSessionTelemetry,
  getPropStageStatus,
  isSessionBusy,
  reduceSession,
} from "../core/session-reducer";
import {
  type StageVictorySettlement,
  applyStageVictoryToSave,
  consumePropFromSave,
  evaluatePurePropPayment,
  purchasePropWithCurrency,
  resolvePureAdOrTicketPropUse,
} from "../core/teashop-meta";
import type { TraySlot } from "../core/tray/tray-machine";
import type {
  Match3ClearingTrioRender,
  Match3ViewRenderOptions,
} from "../render/match3-view-painter";
import type { StageClearModalSummary } from "../render/overlay-painter";
import { COZY_TWEEN_MS, type FlyingItemTween, type MatchBurstTween } from "../render/tween";

interface ActiveClearAnimation {
  readonly itemType: ItemId;
  readonly slotIndices: readonly number[];
  readonly startMs: number;
  readonly durationMs: number;
}

export interface PlayTickEffects {
  readonly cues: readonly { readonly cueId: AudioCueId; readonly comboStep?: number }[];
  readonly boxFullTriggered: boolean;
  readonly stageClearedTriggered: boolean;
  readonly triosClearedDelta: number;
}

export interface ToolInvokeOutcome {
  readonly ok: boolean;
  readonly reason?: "TOOL_BUSY" | "STAGE_LIMIT_REACHED" | "UNUSABLE" | "NO_FUNDS" | "AD_CANCELLED";
  readonly usedSource?: "FREE_PROTECTED" | "TICKET" | "REWARDED_AD" | "COINS";
  readonly nextSave: SaveV4;
  readonly cueId: AudioCueId;
}

function findTileOriginPosition(
  item: DeskItem,
  layout: CozyLayoutRects,
): { readonly x: number; readonly y: number } {
  if (item.zone === "board") {
    const found = layout.match3.boardTiles.find((bt) => bt.id === item.id);
    if (found) {
      return { x: found.rect.left, y: found.rect.top };
    }
  }
  return {
    x: layout.stageRect.left + item.x * layout.uScale,
    y: layout.stageRect.top + item.y * layout.vScale,
  };
}

function resolveSlotTargetOrigin(
  slotIndex: number,
  layout: CozyLayoutRects,
): { readonly toX: number; readonly toY: number } {
  const m3 = layout.match3;
  const clampedIdx = Math.max(0, Math.min(m3.tray.slotTileRects.length - 1, slotIndex));
  const slotRect: LayoutRect | undefined = m3.tray.slotTileRects[clampedIdx];
  if (!slotRect) {
    return { toX: m3.tray.containerRect.left + 8, toY: m3.tray.containerRect.top + 6 };
  }
  const cx = slotRect.left + slotRect.width / 2;
  const cy = slotRect.top + slotRect.height / 2;
  return {
    toX: cx - m3.tileWidth / 2,
    toY: cy - m3.tileHeight / 2,
  };
}

function resolveLandingCueForItem(itemType: ItemId, catalog: FacilitiesCatalog): AudioCueId {
  const cfg = catalog.items.find((it) => it.id === itemType);
  return cfg?.foleyCue ?? "land_soft";
}

function collectMatchingSlotIndices(
  prevTray: readonly TraySlot[],
  batch: ClearingBatchState,
): readonly number[] {
  const idSet = new Set(batch.itemIds);
  const indices: number[] = [];
  for (let i = 0; i < prevTray.length; i++) {
    const slot = prevTray[i];
    if (slot && idSet.has(slot.itemId)) {
      indices.push(i);
    }
  }
  if (indices.length > 0) return indices;
  return [
    Math.max(0, batch.centerSlotIndex - 1),
    batch.centerSlotIndex,
    Math.min(6, batch.centerSlotIndex + 1),
  ];
}

function buildPropAction(prop: PropKind): SessionAction {
  switch (prop) {
    case "undo":
      return { type: "UNDO", useFreeQuota: false };
    case "shuffle":
      return { type: "SHUFFLE", useFreeQuota: false };
    case "moveOut":
      return { type: "MOVE_OUT", useFreeQuota: false };
    case "expandSlot":
      return { type: "EXPAND_SLOT" };
    case "eliminatePair":
      return { type: "ELIMINATE_PAIR" };
  }
}

function spendOrBuyOneProp(
  save: SaveV4,
  prop: PropKind,
  adProtected: boolean,
): { readonly ok: boolean; readonly nextSave: SaveV4 } {
  if (adProtected) {
    return { ok: true, nextSave: save };
  }
  if (save.inventory[prop] > 0) {
    return consumePropFromSave(save, prop);
  }
  const boughtCoins = purchasePropWithCurrency(save, prop, "coins");
  if (boughtCoins.ok) {
    return consumePropFromSave(boughtCoins.nextSave, prop);
  }
  return { ok: false, nextSave: save };
}

const TOOL_CUE_BY_PROP: Readonly<Record<PropKind, AudioCueId>> = {
  undo: "undo_pop",
  shuffle: "shuffle_cards",
  moveOut: "move_out_pop",
  expandSlot: "sugar_chime",
  eliminatePair: "match_drawer",
};

export class PlayController {
  private session: SessionState;
  private dailyDate: string | null = null;
  private flyingTweens: FlyingItemTween[] = [];
  private activeClear: ActiveClearAnimation | null = null;
  private burstTweens: MatchBurstTween[] = [];
  private shuffleStartMs: number | null = null;
  private trayWobbleStartMs: number | null = null;
  private busyShake: { readonly tool: PropKind; readonly startMs: number } | null = null;
  private blockedFeedback: { readonly itemId: string; readonly startMs: number } | null = null;
  private lastClearSummary: StageClearModalSummary | null = null;
  private victorySettled = false;

  public constructor(initialLevel: AsciiLevelConfig, priorCumulativeMs = 0) {
    this.session = createInitialSession(initialLevel, priorCumulativeMs);
  }

  public getSession(): SessionState {
    return this.session;
  }

  public getDailyDate(): string | null {
    return this.dailyDate;
  }

  public getLastClearSummary(): StageClearModalSummary | null {
    return this.lastClearSummary;
  }

  public getFlyingCount(): number {
    return this.flyingTweens.length;
  }

  public isClearing(): boolean {
    return this.activeClear !== null;
  }

  public getBusyShakeTool(): PropKind | null {
    return this.busyShake?.tool ?? null;
  }

  private clearTransientAnimations(): void {
    this.flyingTweens = [];
    this.activeClear = null;
    this.burstTweens = [];
    this.shuffleStartMs = null;
    this.trayWobbleStartMs = null;
    this.busyShake = null;
    this.blockedFeedback = null;
    this.lastClearSummary = null;
    this.victorySettled = false;
  }

  public startCampaignStage(config: AsciiLevelConfig, priorCumulativeMs: number): void {
    this.clearTransientAnimations();
    this.dailyDate = null;
    this.session = createInitialSession(config, priorCumulativeMs);
  }

  public startDailyStage(
    config: AsciiLevelConfig,
    isoDate: string,
    priorCumulativeMs: number,
  ): void {
    this.clearTransientAnimations();
    this.dailyDate = isoDate;
    this.session = createInitialSession(config, priorCumulativeMs);
  }

  public restoreReplayedSession(session: SessionState, dailyDate: string | null): void {
    this.clearTransientAnimations();
    this.dailyDate = dailyDate;
    this.session = session;
  }

  public restartCurrentStage(): void {
    this.clearTransientAnimations();
    this.session = reduceSession(this.session, { type: "RESTART" }).state;
  }

  public buildActiveSessionRecord(): ActiveSessionRecord | null {
    if (this.session.phase !== "PLAYING" || this.session.actionLog.length === 0) {
      return null;
    }
    return {
      levelId: this.session.config.id,
      dailyDate: this.dailyDate,
      actionLog: this.session.actionLog,
    };
  }

  private retargetActiveFlights(layout: CozyLayoutRects): void {
    this.flyingTweens = this.flyingTweens.map((ft) => {
      const idx = this.session.tray.findIndex((s) => s.itemId === ft.itemId);
      if (idx < 0) return ft;
      const target = resolveSlotTargetOrigin(idx, layout);
      return { ...ft, toX: target.toX, toY: target.toY };
    });
  }

  public tapTile(
    itemId: string,
    layout: CozyLayoutRects,
    nowMs: number,
  ): {
    readonly accepted: boolean;
    readonly cues: readonly AudioCueId[];
    readonly vibrate: boolean;
  } {
    const targetItem = this.session.desk.items.find((i) => i.id === itemId);
    const origin = targetItem ? findTileOriginPosition(targetItem, layout) : { x: 171, y: 240 };

    const outcome = reduceSession(this.session, {
      type: "TAP_ITEM",
      itemId,
      twoPhase: true,
    });
    this.session = outcome.state;

    const cues: AudioCueId[] = [];
    let accepted = false;
    let vibrate = false;

    for (const ev of outcome.events) {
      if (ev.type === "ITEM_BLOCKED") {
        this.blockedFeedback = { itemId, startMs: nowMs };
        cues.push("blocked_wood");
      } else if (ev.type === "SLOT_LOCKED_FULL") {
        this.trayWobbleStartMs = nowMs;
        cues.push("box_warn");
      } else if (ev.type === "ITEM_SLID") {
        accepted = true;
        vibrate = true;
        cues.push("tap_float");
        this.retargetActiveFlights(layout);
        const dest = resolveSlotTargetOrigin(ev.targetSlotIndex, layout);
        this.flyingTweens.push({
          itemId: ev.item.id,
          itemType: ev.item.itemType,
          fromX: origin.x,
          fromY: origin.y,
          toX: dest.toX,
          toY: dest.toY,
          startMs: nowMs,
          durationMs: COZY_TWEEN_MS.flight,
        });
      } else if (ev.type === "STICKY_PEELED") {
        cues.push("sticky_peel");
      }
    }

    return { accepted, cues, vibrate };
  }

  private startClearVisualAndBurst(
    prevTray: readonly TraySlot[],
    batch: ClearingBatchState,
    layout: CozyLayoutRects,
    nowMs: number,
  ): void {
    const slotIndices = collectMatchingSlotIndices(prevTray, batch);
    this.activeClear = {
      itemType: batch.itemType,
      slotIndices,
      startMs: nowMs,
      durationMs: COZY_TWEEN_MS.popBurst,
    };

    const m3 = layout.match3;
    const midSlot = m3.tray.slotTileRects[batch.centerSlotIndex];
    const cx = midSlot
      ? midSlot.left + midSlot.width / 2
      : m3.tray.containerRect.left + m3.tray.containerRect.width / 2;
    const cy = midSlot
      ? midSlot.top + midSlot.height / 2
      : m3.tray.containerRect.top + m3.tray.containerRect.height / 2;

    this.burstTweens.push({
      x: cx,
      y: cy,
      startMs: nowMs,
      durationMs: COZY_TWEEN_MS.burstParticles,
    });
  }

  private collectPostEvents(
    events: readonly SessionEvent[],
    prevTray: readonly TraySlot[],
    layout: CozyLayoutRects,
    nowMs: number,
    cues: { readonly cueId: AudioCueId; readonly comboStep?: number }[],
  ): {
    readonly boxFull: boolean;
    readonly stageCleared: boolean;
    readonly triosDelta: number;
  } {
    let boxFull = false;
    let stageCleared = false;
    let triosDelta = 0;

    for (const ev of events) {
      this.applyOnePostEvent(ev, prevTray, layout, nowMs, cues);
      if (ev.type === "TRIPLET_CLEARED") triosDelta += 1;
      if (ev.type === "BOX_FULL") boxFull = true;
      if (ev.type === "DESK_CLEARED") stageCleared = true;
    }
    return { boxFull, stageCleared, triosDelta };
  }

  private applyOnePostEvent(
    ev: SessionEvent,
    prevTray: readonly TraySlot[],
    layout: CozyLayoutRects,
    nowMs: number,
    cues: { readonly cueId: AudioCueId; readonly comboStep?: number }[],
  ): void {
    switch (ev.type) {
      case "CLEAR_BATCH_STARTED":
        this.startClearVisualAndBurst(prevTray, ev.batch, layout, nowMs);
        cues.push({ cueId: "match_drawer", comboStep: this.session.comboStreak + 1 });
        return;
      case "TRIPLET_CLEARED":
        if (ev.comboStreak >= 2) {
          cues.push({ cueId: "combo_cheer", comboStep: ev.comboStreak });
        }
        return;
      case "DUCK_WOKE":
        cues.push({ cueId: "duck_quack" });
        return;
      case "STICKY_PEELED":
        cues.push({ cueId: "sticky_peel" });
        return;
      case "BOSS_WAVE_ARRIVED":
        cues.push({ cueId: "boss_wave" });
        return;
      case "BOX_FULL":
        this.trayWobbleStartMs = nowMs;
        cues.push({ cueId: "box_warn" });
        return;
      case "DESK_CLEARED":
        cues.push({ cueId: "stage_clear" });
        return;
      default:
        return;
    }
  }

  private stepLandedFlights(
    nowMs: number,
    layout: CozyLayoutRects,
    catalog: FacilitiesCatalog,
    cues: { readonly cueId: AudioCueId; readonly comboStep?: number }[],
  ): { readonly boxFull: boolean; readonly stageCleared: boolean; readonly triosDelta: number } {
    const due: FlyingItemTween[] = [];
    const remaining: FlyingItemTween[] = [];
    for (const ft of this.flyingTweens) {
      if (nowMs - ft.startMs >= ft.durationMs) {
        due.push(ft);
      } else {
        remaining.push(ft);
      }
    }
    this.flyingTweens = remaining;

    let boxFull = false;
    let stageCleared = false;
    let triosDelta = 0;

    for (const ft of due) {
      const prevTray = this.session.tray;
      const out = reduceSession(this.session, { type: "LAND_ITEM", itemId: ft.itemId });
      this.session = out.state;
      cues.push({ cueId: resolveLandingCueForItem(ft.itemType, catalog) });
      const res = this.collectPostEvents(out.events, prevTray, layout, nowMs, cues);
      boxFull = boxFull || res.boxFull;
      stageCleared = stageCleared || res.stageCleared;
      triosDelta += res.triosDelta;
    }

    return { boxFull, stageCleared, triosDelta };
  }

  private pruneExpiredVisuals(nowMs: number): void {
    this.burstTweens = this.burstTweens.filter((b) => nowMs - b.startMs < b.durationMs);
    if (this.shuffleStartMs !== null && nowMs - this.shuffleStartMs >= COZY_TWEEN_MS.shuffleFlip) {
      this.shuffleStartMs = null;
    }
    if (this.trayWobbleStartMs !== null && nowMs - this.trayWobbleStartMs >= COZY_TWEEN_MS.wobble) {
      this.trayWobbleStartMs = null;
    }
    if (this.busyShake !== null && nowMs - this.busyShake.startMs >= COZY_TWEEN_MS.toolShake) {
      this.busyShake = null;
    }
    if (
      this.blockedFeedback !== null &&
      nowMs - this.blockedFeedback.startMs >= COZY_TWEEN_MS.wobble
    ) {
      this.blockedFeedback = null;
    }
  }

  public tick(
    deltaMs: number,
    nowMs: number,
    layout: CozyLayoutRects,
    catalog: FacilitiesCatalog,
  ): PlayTickEffects {
    if (deltaMs > 0 && this.session.phase === "PLAYING") {
      this.session = reduceSession(this.session, { type: "TICK_ELAPSED", deltaMs }).state;
    }

    const cues: { readonly cueId: AudioCueId; readonly comboStep?: number }[] = [];
    const flightRes = this.stepLandedFlights(nowMs, layout, catalog, cues);
    let boxFullTriggered = flightRes.boxFull;
    let stageClearedTriggered = flightRes.stageCleared;
    let triosClearedDelta = flightRes.triosDelta;

    if (this.activeClear && nowMs - this.activeClear.startMs >= this.activeClear.durationMs) {
      const prevTray = this.session.tray;
      this.activeClear = null;
      const out = reduceSession(this.session, { type: "FINISH_CLEAR" });
      this.session = out.state;
      const res = this.collectPostEvents(out.events, prevTray, layout, nowMs, cues);
      boxFullTriggered = boxFullTriggered || res.boxFull;
      stageClearedTriggered = stageClearedTriggered || res.stageCleared;
      triosClearedDelta += res.triosDelta;
    }

    this.pruneExpiredVisuals(nowMs);

    return {
      cues,
      boxFullTriggered,
      stageClearedTriggered,
      triosClearedDelta,
    };
  }

  private precheckToolInvoke(
    prop: PropKind,
    nowMs: number,
    save: SaveV4,
  ): ToolInvokeOutcome | null {
    const action = buildPropAction(prop);
    if (isSessionBusy(this.session)) {
      reduceSession(this.session, action);
      this.busyShake = { tool: prop, startMs: nowMs };
      return { ok: false, reason: "TOOL_BUSY", nextSave: save, cueId: "blocked_wood" };
    }
    const status = getPropStageStatus(this.session, prop);
    if (status.stageLimitReached) {
      this.busyShake = { tool: prop, startMs: nowMs };
      return { ok: false, reason: "STAGE_LIMIT_REACHED", nextSave: save, cueId: "blocked_wood" };
    }
    if (!status.usable) {
      this.busyShake = { tool: prop, startMs: nowMs };
      return { ok: false, reason: "UNUSABLE", nextSave: save, cueId: "blocked_wood" };
    }
    return null;
  }

  public useTool(prop: PropKind, nowMs: number, save: SaveV4): ToolInvokeOutcome {
    const blocked = this.precheckToolInvoke(prop, nowMs, save);
    if (blocked) return blocked;

    const payment = spendOrBuyOneProp(save, prop, this.session.config.adProtected);
    if (!payment.ok) {
      this.busyShake = { tool: prop, startMs: nowMs };
      return { ok: false, reason: "NO_FUNDS", nextSave: save, cueId: "blocked_wood" };
    }

    const out = reduceSession(this.session, buildPropAction(prop));
    this.session = out.state;
    if (prop === "shuffle") {
      this.shuffleStartMs = nowMs;
    }
    return {
      ok: true,
      nextSave: payment.nextSave,
      cueId: TOOL_CUE_BY_PROP[prop],
    };
  }

  public async useToolPureAdOrTicket(
    prop: PropKind,
    nowMs: number,
    save: SaveV4,
    requestAd: () => Promise<{ readonly granted: boolean }>,
  ): Promise<ToolInvokeOutcome> {
    const blocked = this.precheckToolInvoke(prop, nowMs, save);
    if (blocked) return blocked;

    const adProtected = this.session.config.adProtected;
    const gate = evaluatePurePropPayment(save, prop, adProtected);
    let adGranted = false;
    if (gate.mode === "AD_REQUIRED") {
      const adRes = await requestAd();
      adGranted = adRes.granted;
      if (!adGranted) {
        this.busyShake = { tool: prop, startMs: nowMs };
        return { ok: false, reason: "AD_CANCELLED", nextSave: save, cueId: "blocked_wood" };
      }
      const postAdBlocked = this.precheckToolInvoke(prop, nowMs, save);
      if (postAdBlocked) return postAdBlocked;
    }

    const settled = resolvePureAdOrTicketPropUse(save, prop, { adProtected, adGranted });
    if (!settled.ok) {
      this.busyShake = { tool: prop, startMs: nowMs };
      return { ok: false, reason: "AD_CANCELLED", nextSave: save, cueId: "blocked_wood" };
    }

    const out = reduceSession(this.session, buildPropAction(prop));
    this.session = out.state;
    if (prop === "shuffle") {
      this.shuffleStartMs = nowMs;
    }
    return {
      ok: true,
      usedSource: settled.usedSource === "REJECTED" ? "REWARDED_AD" : settled.usedSource,
      nextSave: settled.nextSave,
      cueId: TOOL_CUE_BY_PROP[prop],
    };
  }

  public rescueFromBoxFull(source: "COMPLETED" | "NO_FILL_FREE_FALLBACK"): boolean {
    const hasHold = this.session.desk.items.some((i) => i.zone === "hold");
    if (!hasHold && this.session.moveOutUsedCount < 1 && this.session.tray.length > 0) {
      const moved = reduceSession(this.session, { type: "MOVE_OUT", useFreeQuota: false });
      if (moved.state.phase === "PLAYING") {
        this.session = moved.state;
        return true;
      }
    }
    const rewound = reduceSession(this.session, { type: "REWIND_THREE", source });
    if (rewound.state.phase === "PLAYING") {
      this.session = rewound.state;
      return true;
    }
    return false;
  }

  public settleVictoryIfNeeded(
    save: SaveV4,
    totalCampaignLevels: number,
    catalog: FacilitiesCatalog,
  ): StageVictorySettlement | null {
    if (this.session.phase !== "CLEARED" || this.victorySettled) {
      return null;
    }
    this.victorySettled = true;

    const settlement = applyStageVictoryToSave(save, {
      clearedLevel: this.session.config,
      totalCampaignLevels,
      dailyDate: this.dailyDate,
      stepsUsed: this.session.stepCount,
      sessionCoins: this.session.earnedCoins,
      revivesUsed: this.session.revivesUsed,
      maxSlotOccupancy: this.session.maxSlotOccupancy,
      catalog,
    });

    const isDaily = this.dailyDate !== null;
    const hasNextStage = !isDaily && this.session.config.index + 1 < totalCampaignLevels;
    this.lastClearSummary = {
      stageNumber: this.session.config.stageNumber || this.session.config.index + 1,
      stageTitle: this.session.config.title,
      isDaily,
      hasNextStage,
      starsEarned: settlement.starsEarned,
      coinsAwarded: settlement.totalCoinsAwarded,
      sugarGemsAwarded: settlement.sugarGemsAwarded,
    };

    return settlement;
  }

  public getTelemetrySnapshot() {
    return exportSessionTelemetry(this.session);
  }

  public buildMatch3RenderOptions(params: {
    readonly save: SaveV4;
    readonly highlightedItemId: string | null;
    readonly nowMs: number;
    readonly reducedMotion: boolean;
    readonly pressedId: string | null;
    readonly renderMockCapsule: boolean;
    readonly manifest: CozyAtlasManifest | null;
    readonly fontMetrics: FontMetricsTable;
  }): Match3ViewRenderOptions {
    const lockedIds = new Set<string>();
    for (const item of this.session.desk.items) {
      if (!this.session.floatingIds.has(item.id)) {
        lockedIds.add(item.id);
      }
    }

    const clearingTrio: Match3ClearingTrioRender | null = this.activeClear
      ? {
          itemType: this.activeClear.itemType,
          slotIndices: this.activeClear.slotIndices,
          elapsedMs: Math.max(0, params.nowMs - this.activeClear.startMs),
        }
      : null;

    return {
      desk: this.session.desk,
      tray: this.session.tray,
      lockedItemIds: lockedIds,
      flyingTweens: this.flyingTweens,
      clearingTrio,
      burstTweens: this.burstTweens,
      shuffleElapsedMs:
        this.shuffleStartMs !== null ? Math.max(0, params.nowMs - this.shuffleStartMs) : null,
      trayWobbleElapsedMs:
        this.trayWobbleStartMs !== null ? Math.max(0, params.nowMs - this.trayWobbleStartMs) : null,
      busyShake: this.busyShake
        ? {
            tool: this.busyShake.tool,
            elapsedMs: Math.max(0, params.nowMs - this.busyShake.startMs),
          }
        : null,
      blockedItemId: this.blockedFeedback?.itemId ?? null,
      blockedElapsedMs: this.blockedFeedback
        ? Math.max(0, params.nowMs - this.blockedFeedback.startMs)
        : 0,
      highlightedItemId: params.highlightedItemId,
      inventory: params.save.inventory,
      showToolBadges: !this.session.config.adProtected,
      pressedId: params.pressedId,
      nowMs: params.nowMs,
      reducedMotion: params.reducedMotion,
      renderMockCapsule: params.renderMockCapsule,
      manifest: params.manifest,
      fontMetrics: params.fontMetrics,
    };
  }
}
