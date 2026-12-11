import { COZY_TOKENS } from "../configs/theme-tokens";
import {
  type AsciiLevelConfig,
  type DeskItem,
  type DeskState,
  ITEM_CATEGORY_MAP,
  type ItemId,
  PROP_STAGE_LIMITS,
  type PropKind,
  type SessionTelemetrySnapshot,
  type TeashopCategoryId,
} from "../configs/types";
import { countAllWaveItems, parseAsciiLevel } from "./level-parser";
import {
  type PickEvaluation,
  decrementNappingDucks,
  evaluateItemPick,
  listFloatingItemIds,
  revealFloatingStickyNotes,
  shufflePlayfieldItems,
} from "./rules";
import {
  DANGER_SLOT_THRESHOLD,
  TRAY_CAPACITY,
  type TraySlot,
  type TrayTripletMatch,
  extractLandedTriplet,
  hasFlyingSlots,
  insertIntoTray,
  landSlotInTray,
} from "./tray/tray-machine";

export const MAX_EXPANDED_TRAY_CAPACITY = 8;

export type SessionPhase = "PLAYING" | "BOX_FULL" | "CLEARED";

export interface ClearingBatchState {
  readonly itemType: ItemId;
  readonly itemIds: readonly string[];
  readonly centerSlotIndex: number;
}

export interface CoreHistoryEntry {
  readonly itemId: string;
  readonly prevItem: DeskItem;
}

export interface PropStageStatus {
  readonly usable: boolean;
  readonly stageLimitReached: boolean;
  readonly usedCount: number;
  readonly maxPerStage: number | null;
}

export type SessionEvent =
  | {
      readonly type: "ITEM_BLOCKED";
      readonly item: DeskItem;
      readonly evaluation: PickEvaluation;
    }
  | { readonly type: "SLOT_LOCKED_FULL"; readonly itemId: string }
  | { readonly type: "TOOL_BUSY"; readonly tool: PropKind }
  | {
      readonly type: "ITEM_SLID";
      readonly item: DeskItem;
      readonly targetSlotIndex: number;
      readonly twoPhase: boolean;
    }
  | { readonly type: "ITEM_LANDED"; readonly itemId: string; readonly slotIndex: number }
  | { readonly type: "CLEAR_BATCH_STARTED"; readonly batch: ClearingBatchState }
  | {
      readonly type: "TRIPLET_CLEARED";
      readonly itemType: ItemId;
      readonly clearedItemIds: readonly string[];
      readonly clearedSlotIndex: number;
      readonly comboStreak: number;
      readonly coinsEarned: number;
    }
  | {
      readonly type: "CATEGORY_COMBO_BONUS";
      readonly category: TeashopCategoryId;
      readonly streak: number;
      readonly bonusCoins: number;
    }
  | { readonly type: "CLUTCH_RESCUE"; readonly bonusCoins: number }
  | {
      readonly type: "BOSS_WAVE_ARRIVED";
      readonly waveNumber: number;
      readonly totalWaves: number;
      readonly bonusCoins: number;
    }
  | { readonly type: "STICKY_PEELED"; readonly itemIds: readonly string[] }
  | { readonly type: "DUCK_WOKE"; readonly duckIds: readonly string[] }
  | { readonly type: "UNDO_APPLIED"; readonly restoredItem: DeskItem | null }
  | { readonly type: "SHUFFLE_APPLIED" }
  | { readonly type: "MOVE_OUT_APPLIED"; readonly movedItems: readonly DeskItem[] }
  | { readonly type: "SLOT_EXPANDED"; readonly trayCapacity: number }
  | {
      readonly type: "PAIR_TRIO_ELIMINATED";
      readonly itemType: ItemId;
      readonly eliminatedItemIds: readonly string[];
      readonly fromTrayCount: number;
      readonly fromDeskCount: number;
    }
  | { readonly type: "REWIND_APPLIED"; readonly restoredItems: readonly DeskItem[] }
  | { readonly type: "BOX_FULL" }
  | { readonly type: "DESK_CLEARED" };

export type SessionAction =
  | { readonly type: "TAP_ITEM"; readonly itemId: string; readonly twoPhase?: boolean }
  | { readonly type: "LAND_ITEM"; readonly itemId: string }
  | { readonly type: "FINISH_CLEAR" }
  | { readonly type: "UNDO"; readonly useFreeQuota?: boolean }
  | { readonly type: "SHUFFLE"; readonly useFreeQuota?: boolean }
  | { readonly type: "MOVE_OUT"; readonly useFreeQuota?: boolean }
  | { readonly type: "EXPAND_SLOT" }
  | { readonly type: "ELIMINATE_PAIR" }
  | { readonly type: "GRANT_AD_UNDOS"; readonly source: "COMPLETED" | "NO_FILL_FREE_FALLBACK" }
  | { readonly type: "GRANT_AD_SHUFFLE"; readonly source: "COMPLETED" | "NO_FILL_FREE_FALLBACK" }
  | { readonly type: "GRANT_AD_MOVE_OUT"; readonly source: "COMPLETED" | "NO_FILL_FREE_FALLBACK" }
  | { readonly type: "REWIND_THREE"; readonly source: "COMPLETED" | "NO_FILL_FREE_FALLBACK" }
  | { readonly type: "TICK_ELAPSED"; readonly deltaMs: number }
  | { readonly type: "RESTART" };

export interface SessionState {
  readonly config: AsciiLevelConfig;
  readonly desk: DeskState;
  readonly floatingIds: ReadonlySet<string>;
  readonly tray: readonly TraySlot[];
  readonly trayCapacity: number;
  readonly clearingBatch: ClearingBatchState | null;
  readonly maxSlotOccupancy: number;
  readonly waveIndex: number;
  readonly totalWaves: number;
  readonly phase: SessionPhase;
  readonly totalItems: number;
  readonly clearedTriplets: number;
  readonly stepCount: number;
  readonly comboStreak: number;
  readonly maxComboStreak: number;
  readonly lastClearStep: number;
  readonly lastClearedCategory: TeashopCategoryId | null;
  readonly categoryStreak: number;
  readonly earnedCoins: number;
  readonly revivesUsed: number;
  readonly moveOutUsedCount: number;
  readonly expandSlotUsedCount: number;
  readonly freeUndosRemaining: number;
  readonly freeShufflesRemaining: number;
  readonly freeMoveOutsRemaining: number;
  readonly shuffleCount: number;
  readonly elapsedMs: number;
  readonly priorCumulativeMs: number;
  readonly firstCrisisRatio: number | null;
  readonly rewardedAdStatus: "NONE" | "COMPLETED" | "NO_FILL_FREE_FALLBACK" | "CANCELLED";
  readonly history: readonly CoreHistoryEntry[];
  readonly actionLog: readonly string[];
}

export interface ReduceOutcome {
  readonly state: SessionState;
  readonly events: readonly SessionEvent[];
}

const THREE_MIN_MS = 180_000;
const COMBO_MAX_STEP_GAP = 3;

export function isSessionBusy(state: Pick<SessionState, "tray" | "clearingBatch">): boolean {
  return hasFlyingSlots(state.tray) || state.clearingBatch !== null;
}

export function getEffectiveTrayCapacity(state: Pick<SessionState, "trayCapacity">): number {
  return Math.max(4, state.trayCapacity);
}

function prepareWaveDesk(
  config: AsciiLevelConfig,
  waveIndex: number,
): {
  readonly desk: DeskState;
  readonly floatingIds: ReadonlySet<string>;
} {
  const parsed = parseAsciiLevel(config, waveIndex);
  const revealed = revealFloatingStickyNotes(parsed);
  const floatingIds = new Set(listFloatingItemIds(revealed.desk));
  return { desk: revealed.desk, floatingIds };
}

export function createInitialSession(
  config: AsciiLevelConfig,
  priorCumulativeMs = 0,
): SessionState {
  const wave0 = prepareWaveDesk(config, 0);
  const totalWaves = 1 + (config.extraWaves?.length ?? 0);

  return {
    config,
    desk: wave0.desk,
    floatingIds: wave0.floatingIds,
    tray: [],
    trayCapacity: TRAY_CAPACITY,
    clearingBatch: null,
    maxSlotOccupancy: 0,
    waveIndex: 0,
    totalWaves,
    phase: "PLAYING",
    totalItems: countAllWaveItems(config),
    clearedTriplets: 0,
    stepCount: 0,
    comboStreak: 0,
    maxComboStreak: 0,
    lastClearStep: -99,
    lastClearedCategory: null,
    categoryStreak: 0,
    earnedCoins: 0,
    revivesUsed: 0,
    moveOutUsedCount: 0,
    expandSlotUsedCount: 0,
    freeUndosRemaining: 2,
    freeShufflesRemaining: 1,
    freeMoveOutsRemaining: 1,
    shuffleCount: 0,
    elapsedMs: 0,
    priorCumulativeMs,
    firstCrisisRatio: null,
    rewardedAdStatus: "NONE",
    history: [],
    actionLog: [],
  };
}

function refreshBoardState(
  desk: DeskState,
  didClearTriplet: boolean,
  events: SessionEvent[],
): {
  readonly desk: DeskState;
  readonly floatingIds: ReadonlySet<string>;
} {
  let nextDesk = desk;
  if (didClearTriplet) {
    const duckOut = decrementNappingDucks(nextDesk);
    nextDesk = duckOut.desk;
    if (duckOut.wokenDuckIds.length > 0) {
      events.push({ type: "DUCK_WOKE", duckIds: duckOut.wokenDuckIds });
    }
  }

  const peeled = revealFloatingStickyNotes(nextDesk);
  nextDesk = peeled.desk;
  if (peeled.peeledItemIds.length > 0) {
    events.push({ type: "STICKY_PEELED", itemIds: peeled.peeledItemIds });
  }

  return {
    desk: nextDesk,
    floatingIds: new Set(listFloatingItemIds(nextDesk)),
  };
}

interface ComboRewardResult {
  readonly comboStreak: number;
  readonly maxComboStreak: number;
  readonly lastClearStep: number;
  readonly lastClearedCategory: TeashopCategoryId;
  readonly categoryStreak: number;
  readonly coinsDelta: number;
}

function awardTripletClearRewards(
  state: SessionState,
  batch: ClearingBatchState,
  stepAtClear: number,
  wasClutch: boolean,
  events: SessionEvent[],
): ComboRewardResult {
  const withinWindow = stepAtClear - state.lastClearStep <= COMBO_MAX_STEP_GAP;
  const comboStreak = withinWindow ? state.comboStreak + 1 : 1;
  const maxComboStreak = Math.max(state.maxComboStreak, comboStreak);
  const baseCoins = 6 + comboStreak * 4;
  let coinsDelta = baseCoins;

  events.push({
    type: "TRIPLET_CLEARED",
    itemType: batch.itemType,
    clearedItemIds: batch.itemIds,
    clearedSlotIndex: batch.centerSlotIndex,
    comboStreak,
    coinsEarned: baseCoins,
  });

  const category = ITEM_CATEGORY_MAP[batch.itemType];
  const categoryStreak = state.lastClearedCategory === category ? state.categoryStreak + 1 : 1;
  if (categoryStreak >= 2) {
    const catBonus = 24 + Math.min(24, (categoryStreak - 2) * 8);
    coinsDelta += catBonus;
    events.push({
      type: "CATEGORY_COMBO_BONUS",
      category,
      streak: categoryStreak,
      bonusCoins: catBonus,
    });
  }

  if (wasClutch) {
    coinsDelta += 25;
    events.push({ type: "CLUTCH_RESCUE", bonusCoins: 25 });
  }

  return {
    comboStreak,
    maxComboStreak,
    lastClearStep: stepAtClear,
    lastClearedCategory: category,
    categoryStreak,
    coinsDelta,
  };
}

function resolveWaveOrEndPhase(
  state: SessionState,
  desk: DeskState,
  floatingIds: ReadonlySet<string>,
  tray: readonly TraySlot[],
  clearingBatch: ClearingBatchState | null,
  events: SessionEvent[],
): {
  readonly desk: DeskState;
  readonly floatingIds: ReadonlySet<string>;
  readonly waveIndex: number;
  readonly phase: SessionPhase;
  readonly waveBonus: number;
} {
  const flying = hasFlyingSlots(tray);
  if (desk.items.length === 0 && !flying && clearingBatch === null) {
    if (state.waveIndex + 1 < state.totalWaves) {
      const nextWaveIdx = state.waveIndex + 1;
      const nextWave = prepareWaveDesk(state.config, nextWaveIdx);
      events.push({
        type: "BOSS_WAVE_ARRIVED",
        waveNumber: nextWaveIdx + 1,
        totalWaves: state.totalWaves,
        bonusCoins: 60,
      });
      return {
        desk: nextWave.desk,
        floatingIds: nextWave.floatingIds,
        waveIndex: nextWaveIdx,
        phase: "PLAYING",
        waveBonus: 60,
      };
    }
    if (tray.length === 0) {
      events.push({ type: "DESK_CLEARED" });
      return { desk, floatingIds, waveIndex: state.waveIndex, phase: "CLEARED", waveBonus: 0 };
    }
  }

  if (!flying && clearingBatch === null && tray.length >= state.trayCapacity) {
    events.push({ type: "BOX_FULL" });
    return { desk, floatingIds, waveIndex: state.waveIndex, phase: "BOX_FULL", waveBonus: 0 };
  }

  return { desk, floatingIds, waveIndex: state.waveIndex, phase: "PLAYING", waveBonus: 0 };
}

function resolveFirstCrisisRatio(
  state: SessionState,
  nextClearedTriplets: number,
  occupiedCount: number,
): number | null {
  if (state.firstCrisisRatio !== null || occupiedCount < DANGER_SLOT_THRESHOLD) {
    return state.firstCrisisRatio;
  }
  return (nextClearedTriplets * 3) / Math.max(1, state.totalItems);
}

function filterHistoryExcludingIds(
  history: readonly CoreHistoryEntry[],
  excludedIds: ReadonlySet<string>,
): readonly CoreHistoryEntry[] {
  return history.filter((entry) => !excludedIds.has(entry.itemId));
}

function handleTapItemTwoPhase(
  state: SessionState,
  target: DeskItem,
  events: SessionEvent[],
): ReduceOutcome {
  const trayOut = insertIntoTray(
    state.tray,
    { itemId: target.id, itemType: target.itemType, flightState: "flying" },
    state.trayCapacity,
  );
  if (trayOut.rejectedFull) {
    return { state, events: [{ type: "SLOT_LOCKED_FULL", itemId: target.id }] };
  }

  events.push({
    type: "ITEM_SLID",
    item: target,
    targetSlotIndex: trayOut.insertedAtIndex,
    twoPhase: true,
  });

  const removedDesk: DeskState = {
    ...state.desk,
    items: state.desk.items.filter((i) => i.id !== target.id),
  };
  const board = refreshBoardState(removedDesk, false, events);
  const nextOccupancy = Math.max(state.maxSlotOccupancy, trayOut.slots.length);

  return {
    state: {
      ...state,
      desk: board.desk,
      floatingIds: board.floatingIds,
      tray: trayOut.slots,
      maxSlotOccupancy: nextOccupancy,
      stepCount: state.stepCount + 1,
      firstCrisisRatio: resolveFirstCrisisRatio(state, state.clearedTriplets, trayOut.slots.length),
      history: [...state.history, { itemId: target.id, prevItem: target }],
      actionLog: [...state.actionLog, `TAP:${target.id}`],
    },
    events,
  };
}

function handleTapItemInstant(
  state: SessionState,
  target: DeskItem,
  events: SessionEvent[],
): ReduceOutcome {
  const peakBeforeClear = Math.min(state.trayCapacity, state.tray.length + 1);
  const wasClutch = state.tray.length >= state.trayCapacity - 1;
  const trayOut = insertIntoTray(
    state.tray,
    { itemId: target.id, itemType: target.itemType, flightState: "landed" },
    state.trayCapacity,
  );
  if (trayOut.rejectedFull) {
    return { state, events: [{ type: "SLOT_LOCKED_FULL", itemId: target.id }] };
  }

  events.push({
    type: "ITEM_SLID",
    item: target,
    targetSlotIndex: trayOut.insertedAtIndex,
    twoPhase: false,
  });

  const nextStep = state.stepCount + 1;
  const removedDesk: DeskState = {
    ...state.desk,
    items: state.desk.items.filter((i) => i.id !== target.id),
  };
  const didClear = trayOut.clearedItemType !== null;
  let nextHistory: readonly CoreHistoryEntry[] = [
    ...state.history,
    { itemId: target.id, prevItem: target },
  ];

  let comboStreak = state.comboStreak;
  let maxComboStreak = state.maxComboStreak;
  let lastClearStep = state.lastClearStep;
  let lastClearedCategory = state.lastClearedCategory;
  let categoryStreak = state.categoryStreak;
  let coinsDelta = 0;

  if (trayOut.clearedItemType !== null) {
    const rew = awardTripletClearRewards(
      state,
      {
        itemType: trayOut.clearedItemType,
        itemIds: trayOut.clearedItemIds,
        centerSlotIndex: trayOut.clearedCenterSlotIndex,
      },
      nextStep,
      wasClutch,
      events,
    );
    comboStreak = rew.comboStreak;
    maxComboStreak = rew.maxComboStreak;
    lastClearStep = rew.lastClearStep;
    lastClearedCategory = rew.lastClearedCategory;
    categoryStreak = rew.categoryStreak;
    coinsDelta = rew.coinsDelta;
    nextHistory = filterHistoryExcludingIds(nextHistory, new Set(trayOut.clearedItemIds));
  }

  const board = refreshBoardState(removedDesk, didClear, events);
  const nextCleared = state.clearedTriplets + (didClear ? 1 : 0);
  const waveCheck = resolveWaveOrEndPhase(
    state,
    board.desk,
    board.floatingIds,
    trayOut.slots,
    null,
    events,
  );

  return {
    state: {
      ...state,
      desk: waveCheck.desk,
      floatingIds: waveCheck.floatingIds,
      tray: trayOut.slots,
      maxSlotOccupancy: Math.max(state.maxSlotOccupancy, peakBeforeClear),
      waveIndex: waveCheck.waveIndex,
      phase: waveCheck.phase,
      clearedTriplets: nextCleared,
      stepCount: nextStep,
      comboStreak,
      maxComboStreak,
      lastClearStep,
      lastClearedCategory,
      categoryStreak,
      earnedCoins: state.earnedCoins + coinsDelta + waveCheck.waveBonus,
      firstCrisisRatio: resolveFirstCrisisRatio(state, nextCleared, trayOut.slots.length),
      history: nextHistory,
      actionLog: [...state.actionLog, `TAP:${target.id}`],
    },
    events,
  };
}

function handleTapItem(state: SessionState, itemId: string, twoPhase = false): ReduceOutcome {
  if (state.phase !== "PLAYING") return { state, events: [] };
  if (state.tray.length >= state.trayCapacity) {
    return { state, events: [{ type: "SLOT_LOCKED_FULL", itemId }] };
  }

  const target = state.desk.items.find((i) => i.id === itemId);
  if (!target) return { state, events: [] };

  const evalRes = evaluateItemPick(state.desk, itemId);
  if (!evalRes.canPick) {
    return { state, events: [{ type: "ITEM_BLOCKED", item: target, evaluation: evalRes }] };
  }

  const events: SessionEvent[] = [];
  return twoPhase
    ? handleTapItemTwoPhase(state, target, events)
    : handleTapItemInstant(state, target, events);
}

function startClearBatchFromTriplet(
  tray: readonly TraySlot[],
  history: readonly CoreHistoryEntry[],
  triplet: TrayTripletMatch,
  events: SessionEvent[],
): {
  readonly nextTray: readonly TraySlot[];
  readonly nextHistory: readonly CoreHistoryEntry[];
  readonly batch: ClearingBatchState;
} {
  const clearSet = new Set(triplet.matchedIds);
  const batch: ClearingBatchState = {
    itemType: triplet.itemType,
    itemIds: triplet.matchedIds,
    centerSlotIndex: triplet.centerSlotIndex,
  };
  events.push({ type: "CLEAR_BATCH_STARTED", batch });
  return {
    nextTray: tray.filter((s) => !clearSet.has(s.itemId)),
    nextHistory: filterHistoryExcludingIds(history, clearSet),
    batch,
  };
}

function handleLandItem(state: SessionState, itemId: string): ReduceOutcome {
  if (state.phase !== "PLAYING") return { state, events: [] };
  const landed = landSlotInTray(state.tray, itemId);
  if (landed.landedSlotIndex < 0) return { state, events: [] };

  const events: SessionEvent[] = [
    { type: "ITEM_LANDED", itemId, slotIndex: landed.landedSlotIndex },
  ];

  if (state.clearingBatch === null && landed.triplet !== null) {
    const started = startClearBatchFromTriplet(landed.slots, state.history, landed.triplet, events);
    return {
      state: {
        ...state,
        tray: started.nextTray,
        clearingBatch: started.batch,
        history: started.nextHistory,
      },
      events,
    };
  }

  const waveCheck = resolveWaveOrEndPhase(
    state,
    state.desk,
    state.floatingIds,
    landed.slots,
    state.clearingBatch,
    events,
  );

  return {
    state: {
      ...state,
      desk: waveCheck.desk,
      floatingIds: waveCheck.floatingIds,
      tray: landed.slots,
      waveIndex: waveCheck.waveIndex,
      phase: waveCheck.phase,
      earnedCoins: state.earnedCoins + waveCheck.waveBonus,
    },
    events,
  };
}

function handleFinishClear(state: SessionState): ReduceOutcome {
  const activeBatch = state.clearingBatch;
  if (!activeBatch) return { state, events: [] };

  const events: SessionEvent[] = [];
  const wasClutch = state.tray.length + 3 >= state.trayCapacity;
  const rew = awardTripletClearRewards(state, activeBatch, state.stepCount, wasClutch, events);
  const board = refreshBoardState(state.desk, true, events);
  const nextCleared = state.clearedTriplets + 1;

  let nextTray = state.tray;
  let nextHistory = state.history;
  let nextBatch: ClearingBatchState | null = null;

  const chainedTriplet = extractLandedTriplet(nextTray);
  if (chainedTriplet) {
    const started = startClearBatchFromTriplet(nextTray, nextHistory, chainedTriplet, events);
    nextTray = started.nextTray;
    nextHistory = started.nextHistory;
    nextBatch = started.batch;
  }

  const waveCheck = resolveWaveOrEndPhase(
    state,
    board.desk,
    board.floatingIds,
    nextTray,
    nextBatch,
    events,
  );

  return {
    state: {
      ...state,
      desk: waveCheck.desk,
      floatingIds: waveCheck.floatingIds,
      tray: nextTray,
      clearingBatch: nextBatch,
      waveIndex: waveCheck.waveIndex,
      phase: waveCheck.phase,
      clearedTriplets: nextCleared,
      comboStreak: rew.comboStreak,
      maxComboStreak: rew.maxComboStreak,
      lastClearStep: rew.lastClearStep,
      lastClearedCategory: rew.lastClearedCategory,
      categoryStreak: rew.categoryStreak,
      earnedCoins: state.earnedCoins + rew.coinsDelta + waveCheck.waveBonus,
      history: nextHistory,
    },
    events,
  };
}

function restoreDeskItemSafely(desk: DeskState, prevItem: DeskItem): DeskItem | null {
  if (prevItem.zone !== "hold") {
    return { ...prevItem, stickyCovered: false };
  }
  const holdSpecs = COZY_TOKENS.layout390x844.match3.hold;
  const occupiedSlots = new Set(
    desk.items.filter((i) => i.zone === "hold").map((i) => i.holdSlotIndex ?? 0),
  );
  if (occupiedSlots.size >= 3) return null;

  const desiredIdx = prevItem.holdSlotIndex ?? 0;
  const freeIdx = !occupiedSlots.has(desiredIdx)
    ? desiredIdx
    : ([0, 1, 2].find((idx) => !occupiedSlots.has(idx)) ?? 0);
  return {
    ...prevItem,
    holdSlotIndex: freeIdx,
    x: occupiedSlots.size === 0 ? prevItem.x : (holdSpecs.slotX[freeIdx] ?? 171),
    y: holdSpecs.y,
    stickyCovered: false,
  };
}

function handleUndo(state: SessionState, useFreeQuota = false): ReduceOutcome {
  if (state.phase !== "PLAYING") return { state, events: [] };
  if (isSessionBusy(state)) {
    return { state, events: [{ type: "TOOL_BUSY", tool: "undo" }] };
  }
  if (state.history.length === 0) return { state, events: [] };
  if (useFreeQuota && !state.config.adProtected && state.freeUndosRemaining <= 0) {
    return { state, events: [] };
  }

  const lastEntry = state.history[state.history.length - 1];
  if (!lastEntry || !state.tray.some((s) => s.itemId === lastEntry.itemId)) {
    return { state, events: [] };
  }

  const restored = restoreDeskItemSafely(state.desk, lastEntry.prevItem);
  if (!restored) return { state, events: [] };

  const nextDesk: DeskState = { ...state.desk, items: [...state.desk.items, restored] };
  const nextFree =
    useFreeQuota && !state.config.adProtected
      ? Math.max(0, state.freeUndosRemaining - 1)
      : state.freeUndosRemaining;

  return {
    state: {
      ...state,
      desk: nextDesk,
      floatingIds: new Set(listFloatingItemIds(nextDesk)),
      tray: state.tray.filter((s) => s.itemId !== lastEntry.itemId),
      freeUndosRemaining: nextFree,
      history: state.history.slice(0, -1),
      actionLog: [...state.actionLog, "UNDO"],
    },
    events: [{ type: "UNDO_APPLIED", restoredItem: restored }],
  };
}

function handleShuffle(state: SessionState, useFreeQuota = false): ReduceOutcome {
  if (state.phase !== "PLAYING") return { state, events: [] };
  if (isSessionBusy(state)) {
    return { state, events: [{ type: "TOOL_BUSY", tool: "shuffle" }] };
  }
  if (state.desk.items.length <= 1) return { state, events: [] };
  if (useFreeQuota && !state.config.adProtected && state.freeShufflesRemaining <= 0) {
    return { state, events: [] };
  }

  const nextShuffleCount = state.shuffleCount + 1;
  const seed =
    ((state.config.index + 19) * 7919 + nextShuffleCount * 104729 + state.stepCount * 31) >>> 0;
  const shuffledDesk = shufflePlayfieldItems(state.desk, seed);
  const nextFree =
    useFreeQuota && !state.config.adProtected
      ? Math.max(0, state.freeShufflesRemaining - 1)
      : state.freeShufflesRemaining;

  return {
    state: {
      ...state,
      desk: shuffledDesk,
      floatingIds: new Set(listFloatingItemIds(shuffledDesk)),
      shuffleCount: nextShuffleCount,
      freeShufflesRemaining: nextFree,
      actionLog: [...state.actionLog, "SHUFFLE"],
    },
    events: [{ type: "SHUFFLE_APPLIED" }],
  };
}

function buildMovedOutHoldItems(movedSlots: readonly TraySlot[]): DeskItem[] {
  const holdSpecs = COZY_TOKENS.layout390x844.match3.hold;
  const count = movedSlots.length;
  const shift = (3 - count) * holdSpecs.centerShiftStepPx;

  return movedSlots.map((slot, idx) => ({
    id: slot.itemId,
    itemType: slot.itemType,
    zone: "hold",
    holdSlotIndex: idx,
    x: (holdSpecs.slotX[idx] ?? 119) + shift,
    y: holdSpecs.y,
    zIndex: 120 + idx,
    hx: -30 - idx,
    hy: -30,
    layer: 50,
    stickyCovered: false,
    folderDepth: 0,
    folderTotal: 1,
    jitterAngleDeg: 0,
    jitterX: 0,
    jitterY: 0,
  }));
}

function isMoveOutQuotaBlocked(state: SessionState, useFreeQuota: boolean): boolean {
  if (state.moveOutUsedCount >= 1) return true;
  return useFreeQuota && !state.config.adProtected && state.freeMoveOutsRemaining <= 0;
}

function handleMoveOut(state: SessionState, useFreeQuota = false): ReduceOutcome {
  if (state.phase !== "PLAYING" && state.phase !== "BOX_FULL") {
    return { state, events: [] };
  }
  if (isSessionBusy(state)) {
    return { state, events: [{ type: "TOOL_BUSY", tool: "moveOut" }] };
  }
  if (isMoveOutQuotaBlocked(state, useFreeQuota)) {
    return { state, events: [] };
  }

  const hasHoldItems = state.desk.items.some((item) => item.zone === "hold");
  const landedSlots = state.tray.filter((slot) => slot.flightState === "landed");
  if (hasHoldItems || landedSlots.length === 0) {
    return { state, events: [] };
  }

  const movedSlots = landedSlots.slice(0, 3);
  const movedIdSet = new Set(movedSlots.map((s) => s.itemId));
  const movedItems = buildMovedOutHoldItems(movedSlots);
  const nextDesk: DeskState = {
    ...state.desk,
    items: [...state.desk.items, ...movedItems],
  };
  const wasBoxFullRescue = state.phase === "BOX_FULL";
  const nextFree =
    useFreeQuota && !state.config.adProtected
      ? Math.max(0, state.freeMoveOutsRemaining - 1)
      : state.freeMoveOutsRemaining;

  return {
    state: {
      ...state,
      desk: nextDesk,
      floatingIds: new Set(listFloatingItemIds(nextDesk)),
      tray: state.tray.filter((s) => !movedIdSet.has(s.itemId)),
      phase: "PLAYING",
      revivesUsed: state.revivesUsed + (wasBoxFullRescue ? 1 : 0),
      moveOutUsedCount: state.moveOutUsedCount + 1,
      freeMoveOutsRemaining: nextFree,
      history: filterHistoryExcludingIds(state.history, movedIdSet),
      actionLog: [...state.actionLog, "MOVE_OUT"],
    },
    events: [{ type: "MOVE_OUT_APPLIED", movedItems }],
  };
}

function handleExpandSlot(state: SessionState): ReduceOutcome {
  if (state.phase !== "PLAYING") return { state, events: [] };
  if (isSessionBusy(state)) {
    return { state, events: [{ type: "TOOL_BUSY", tool: "expandSlot" }] };
  }
  if (state.expandSlotUsedCount >= 1 || state.trayCapacity >= MAX_EXPANDED_TRAY_CAPACITY) {
    return { state, events: [] };
  }

  const nextCapacity = Math.min(MAX_EXPANDED_TRAY_CAPACITY, state.trayCapacity + 1);
  return {
    state: {
      ...state,
      trayCapacity: nextCapacity,
      expandSlotUsedCount: state.expandSlotUsedCount + 1,
      actionLog: [...state.actionLog, "EXPAND_SLOT"],
    },
    events: [{ type: "SLOT_EXPANDED", trayCapacity: nextCapacity }],
  };
}

interface EliminationPlan {
  readonly itemType: ItemId;
  readonly trayIds: readonly string[];
  readonly deskIds: readonly string[];
}

function rankDeskCandidatesForElimination(items: readonly DeskItem[], itemType: ItemId): string[] {
  const zoneWeight = (zone: DeskItem["zone"]): number =>
    zone === "hold" ? 0 : zone === "stack" ? 1 : 2;
  return items
    .filter((i) => i.itemType === itemType)
    .slice()
    .sort((a, b) => zoneWeight(a.zone) - zoneWeight(b.zone) || a.layer - b.layer)
    .map((i) => i.id);
}

function groupLandedTrayIdsByType(tray: readonly TraySlot[]): Map<ItemId, string[]> {
  const trayByType = new Map<ItemId, string[]>();
  for (const slot of tray) {
    if (slot.flightState !== "landed") continue;
    const list = trayByType.get(slot.itemType) ?? [];
    list.push(slot.itemId);
    trayByType.set(slot.itemType, list);
  }
  return trayByType;
}

function findTrayPlanForCount(
  items: readonly DeskItem[],
  trayByType: ReadonlyMap<ItemId, string[]>,
  targetTrayCount: 1 | 2,
): EliminationPlan | null {
  const neededDesk = 3 - targetTrayCount;
  for (const [itemType, tIds] of trayByType.entries()) {
    if (tIds.length !== targetTrayCount) continue;
    const deskIds = rankDeskCandidatesForElimination(items, itemType);
    if (deskIds.length >= neededDesk) {
      return { itemType, trayIds: tIds, deskIds: deskIds.slice(0, neededDesk) };
    }
  }
  return null;
}

function findMostPopulousDeskTrioType(items: readonly DeskItem[]): ItemId | null {
  const deskCounts = new Map<ItemId, number>();
  let bestType: ItemId | null = null;
  let bestCount = 2;
  for (const item of items) {
    const next = (deskCounts.get(item.itemType) ?? 0) + 1;
    deskCounts.set(item.itemType, next);
    if (next > bestCount) {
      bestCount = next;
      bestType = item.itemType;
    }
  }
  return bestType;
}

function buildEliminationPlan(state: SessionState): EliminationPlan | null {
  const trayByType = groupLandedTrayIdsByType(state.tray);
  const pairPlan = findTrayPlanForCount(state.desk.items, trayByType, 2);
  if (pairPlan) return pairPlan;

  const singlePlan = findTrayPlanForCount(state.desk.items, trayByType, 1);
  if (singlePlan) return singlePlan;

  const bestType = findMostPopulousDeskTrioType(state.desk.items);
  if (!bestType) return null;
  const deskIds = rankDeskCandidatesForElimination(state.desk.items, bestType).slice(0, 3);
  return deskIds.length === 3 ? { itemType: bestType, trayIds: [], deskIds } : null;
}

function handleEliminatePair(state: SessionState): ReduceOutcome {
  if (state.phase !== "PLAYING") return { state, events: [] };
  if (isSessionBusy(state)) {
    return { state, events: [{ type: "TOOL_BUSY", tool: "eliminatePair" }] };
  }

  const plan = buildEliminationPlan(state);
  if (!plan) return { state, events: [] };

  const allEliminatedIds = [...plan.trayIds, ...plan.deskIds];
  const eliminatedSet = new Set(allEliminatedIds);
  const events: SessionEvent[] = [
    {
      type: "PAIR_TRIO_ELIMINATED",
      itemType: plan.itemType,
      eliminatedItemIds: allEliminatedIds,
      fromTrayCount: plan.trayIds.length,
      fromDeskCount: plan.deskIds.length,
    },
  ];

  const wasClutch = state.tray.length >= state.trayCapacity - 1 && plan.trayIds.length > 0;
  const rew = awardTripletClearRewards(
    state,
    { itemType: plan.itemType, itemIds: allEliminatedIds, centerSlotIndex: 1 },
    state.stepCount,
    wasClutch,
    events,
  );

  const nextTray = state.tray.filter((s) => !eliminatedSet.has(s.itemId));
  const prunedDesk: DeskState = {
    ...state.desk,
    items: state.desk.items.filter((i) => !eliminatedSet.has(i.id)),
  };
  const board = refreshBoardState(prunedDesk, true, events);
  const nextCleared = state.clearedTriplets + 1;
  const waveCheck = resolveWaveOrEndPhase(
    state,
    board.desk,
    board.floatingIds,
    nextTray,
    null,
    events,
  );

  return {
    state: {
      ...state,
      desk: waveCheck.desk,
      floatingIds: waveCheck.floatingIds,
      tray: nextTray,
      waveIndex: waveCheck.waveIndex,
      phase: waveCheck.phase,
      clearedTriplets: nextCleared,
      comboStreak: rew.comboStreak,
      maxComboStreak: rew.maxComboStreak,
      lastClearStep: rew.lastClearStep,
      lastClearedCategory: rew.lastClearedCategory,
      categoryStreak: rew.categoryStreak,
      earnedCoins: state.earnedCoins + rew.coinsDelta + waveCheck.waveBonus,
      history: filterHistoryExcludingIds(state.history, eliminatedSet),
      actionLog: [...state.actionLog, "ELIMINATE_PAIR"],
    },
    events,
  };
}

function rewindUpToThreeFromHistory(
  desk: DeskState,
  tray: readonly TraySlot[],
  history: readonly CoreHistoryEntry[],
): {
  readonly nextDesk: DeskState;
  readonly restoredItems: DeskItem[];
  readonly removedFromTray: Set<string>;
} {
  const trayIds = new Set(tray.map((s) => s.itemId));
  let nextDesk = desk;
  const restoredItems: DeskItem[] = [];
  const removedFromTray = new Set<string>();

  for (let idx = history.length - 1; idx >= 0 && restoredItems.length < 3; idx -= 1) {
    const entry = history[idx];
    if (!entry || !trayIds.has(entry.itemId)) continue;
    const restored = restoreDeskItemSafely(nextDesk, entry.prevItem);
    if (!restored) continue;
    nextDesk = { ...nextDesk, items: [...nextDesk.items, restored] };
    restoredItems.push(restored);
    removedFromTray.add(entry.itemId);
  }
  return { nextDesk, restoredItems, removedFromTray };
}

function buildElevatedRescueBoardItems(
  desk: DeskState,
  rescueSlots: readonly TraySlot[],
  reviveSeq: number,
): DeskItem[] {
  const topLayer = desk.maxLayer + 2 + reviveSeq;
  return rescueSlots.map((slot, idx) => ({
    id: slot.itemId,
    itemType: slot.itemType,
    zone: "board",
    x: 115 + idx * 56,
    y: 138,
    zIndex: 200 + reviveSeq * 10 + idx,
    hx: -60 - reviveSeq * 6 - idx * 2,
    hy: -60,
    layer: topLayer,
    stickyCovered: false,
    folderDepth: 0,
    folderTotal: 1,
    jitterAngleDeg: 0,
    jitterX: 0,
    jitterY: 0,
  }));
}

function handleRewindThree(
  state: SessionState,
  source: "COMPLETED" | "NO_FILL_FREE_FALLBACK",
): ReduceOutcome {
  if (isSessionBusy(state) || state.tray.length === 0) return { state, events: [] };

  const targetRescueCount = Math.min(3, state.tray.length);
  let { nextDesk, restoredItems, removedFromTray } = rewindUpToThreeFromHistory(
    state.desk,
    state.tray,
    state.history,
  );

  if (restoredItems.length < targetRescueCount) {
    const deficit = targetRescueCount - restoredItems.length;
    const remainingSlots = state.tray
      .filter((s) => !removedFromTray.has(s.itemId))
      .slice(0, deficit);

    if (remainingSlots.length > 0) {
      const hasHold = nextDesk.items.some((i) => i.zone === "hold");
      const extraItems = !hasHold
        ? buildMovedOutHoldItems(remainingSlots)
        : buildElevatedRescueBoardItems(nextDesk, remainingSlots, state.revivesUsed + 1);
      nextDesk = {
        ...nextDesk,
        maxLayer: Math.max(nextDesk.maxLayer, ...extraItems.map((i) => i.layer)),
        items: [...nextDesk.items, ...extraItems],
      };
      restoredItems = [...restoredItems, ...extraItems];
      removedFromTray = new Set([...removedFromTray, ...remainingSlots.map((s) => s.itemId)]);
    }
  }

  return {
    state: {
      ...state,
      desk: nextDesk,
      floatingIds: new Set(listFloatingItemIds(nextDesk)),
      tray: state.tray.filter((s) => !removedFromTray.has(s.itemId)),
      phase: "PLAYING",
      comboStreak: 0,
      revivesUsed: state.revivesUsed + 1,
      rewardedAdStatus: source,
      history: filterHistoryExcludingIds(state.history, removedFromTray),
      actionLog: [...state.actionLog, "REWIND_THREE"],
    },
    events: [{ type: "REWIND_APPLIED", restoredItems }],
  };
}

function isUndoCurrentlyUsable(state: SessionState): boolean {
  const last = state.history[state.history.length - 1];
  if (!last || !state.tray.some((s) => s.itemId === last.itemId)) return false;
  if (last.prevItem.zone === "hold") {
    const holdCount = state.desk.items.filter((i) => i.zone === "hold").length;
    return holdCount < 3;
  }
  return true;
}

export function getPropStageStatus(state: SessionState, prop: PropKind): PropStageStatus {
  const maxPerStage = PROP_STAGE_LIMITS[prop];
  const usedCount =
    prop === "moveOut"
      ? state.moveOutUsedCount
      : prop === "expandSlot"
        ? state.expandSlotUsedCount
        : 0;
  const stageLimitReached = maxPerStage !== null && usedCount >= maxPerStage;

  if (state.phase !== "PLAYING" || stageLimitReached) {
    return { usable: false, stageLimitReached, usedCount, maxPerStage };
  }

  let usable = false;
  switch (prop) {
    case "undo":
      usable = isUndoCurrentlyUsable(state);
      break;
    case "shuffle":
      usable = state.desk.items.length > 1;
      break;
    case "moveOut": {
      const hasHold = state.desk.items.some((i) => i.zone === "hold");
      const hasLanded = state.tray.some((s) => s.flightState === "landed");
      usable = !hasHold && hasLanded;
      break;
    }
    case "expandSlot":
      usable = state.trayCapacity < MAX_EXPANDED_TRAY_CAPACITY;
      break;
    case "eliminatePair":
      usable = buildEliminationPlan(state) !== null;
      break;
  }

  return { usable, stageLimitReached, usedCount, maxPerStage };
}

function reduceAdGrantAction(
  state: SessionState,
  action: Extract<
    SessionAction,
    { readonly type: "GRANT_AD_UNDOS" | "GRANT_AD_SHUFFLE" | "GRANT_AD_MOVE_OUT" }
  >,
): ReduceOutcome {
  if (action.type === "GRANT_AD_UNDOS") {
    return {
      state: {
        ...state,
        freeUndosRemaining: state.freeUndosRemaining + 2,
        rewardedAdStatus: action.source,
        actionLog: [...state.actionLog, "AD_UNDO"],
      },
      events: [],
    };
  }
  if (action.type === "GRANT_AD_SHUFFLE") {
    return {
      state: {
        ...state,
        freeShufflesRemaining: state.freeShufflesRemaining + 1,
        rewardedAdStatus: action.source,
        actionLog: [...state.actionLog, "AD_SHUFFLE"],
      },
      events: [],
    };
  }
  return {
    state: {
      ...state,
      freeMoveOutsRemaining: state.freeMoveOutsRemaining + 1,
      rewardedAdStatus: action.source,
      actionLog: [...state.actionLog, "AD_MOVE_OUT"],
    },
    events: [],
  };
}

export function reduceSession(state: SessionState, action: SessionAction): ReduceOutcome {
  switch (action.type) {
    case "TAP_ITEM":
      return handleTapItem(state, action.itemId, action.twoPhase ?? false);
    case "LAND_ITEM":
      return handleLandItem(state, action.itemId);
    case "FINISH_CLEAR":
      return handleFinishClear(state);
    case "UNDO":
      return handleUndo(state, action.useFreeQuota ?? false);
    case "SHUFFLE":
      return handleShuffle(state, action.useFreeQuota ?? false);
    case "MOVE_OUT":
      return handleMoveOut(state, action.useFreeQuota ?? false);
    case "EXPAND_SLOT":
      return handleExpandSlot(state);
    case "ELIMINATE_PAIR":
      return handleEliminatePair(state);
    case "GRANT_AD_UNDOS":
    case "GRANT_AD_SHUFFLE":
    case "GRANT_AD_MOVE_OUT":
      return reduceAdGrantAction(state, action);
    case "REWIND_THREE":
      return handleRewindThree(state, action.source);
    case "TICK_ELAPSED":
      return {
        state:
          state.phase === "PLAYING"
            ? { ...state, elapsedMs: state.elapsedMs + Math.max(0, action.deltaMs) }
            : state,
        events: [],
      };
    case "RESTART":
      return { state: createInitialSession(state.config, state.priorCumulativeMs), events: [] };
  }
}

const REPLAY_STATIC_ACTIONS: Readonly<Record<string, SessionAction>> = {
  UNDO: { type: "UNDO", useFreeQuota: false },
  SHUFFLE: { type: "SHUFFLE", useFreeQuota: false },
  MOVE_OUT: { type: "MOVE_OUT", useFreeQuota: false },
  EXPAND_SLOT: { type: "EXPAND_SLOT" },
  ELIMINATE_PAIR: { type: "ELIMINATE_PAIR" },
  AD_UNDO: { type: "GRANT_AD_UNDOS", source: "COMPLETED" },
  AD_SHUFFLE: { type: "GRANT_AD_SHUFFLE", source: "COMPLETED" },
  AD_MOVE_OUT: { type: "GRANT_AD_MOVE_OUT", source: "COMPLETED" },
  REWIND_THREE: { type: "REWIND_THREE", source: "COMPLETED" },
};

function replaySingleToken(session: SessionState, token: string): SessionState {
  if (token.startsWith("TAP:")) {
    return reduceSession(session, { type: "TAP_ITEM", itemId: token.slice(4) }).state;
  }
  const mapped = REPLAY_STATIC_ACTIONS[token];
  return mapped ? reduceSession(session, mapped).state : session;
}

export function replayActionLog(
  config: AsciiLevelConfig,
  actionLog: readonly string[],
  priorCumulativeMs = 0,
): SessionState {
  let session = createInitialSession(config, priorCumulativeMs);
  for (const token of actionLog) {
    session = replaySingleToken(session, token);
  }
  return session;
}

export function exportSessionTelemetry(state: SessionState): SessionTelemetrySnapshot {
  const totalActive = state.priorCumulativeMs + state.elapsedMs;
  return {
    levelId: state.config.id,
    elapsedMs: state.elapsedMs,
    stepCount: state.stepCount,
    maxSlotOccupancy: state.maxSlotOccupancy,
    reviveCount: state.revivesUsed,
    threeMinActiveReached: totalActive >= THREE_MIN_MS,
    firstCrisisProgressRatio: state.firstCrisisRatio,
    rewardedAdStatus: state.rewardedAdStatus,
  };
}
