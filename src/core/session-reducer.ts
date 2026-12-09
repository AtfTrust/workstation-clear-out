import type {
  AsciiLevelConfig,
  DeskItem,
  DeskState,
  ItemId,
  SessionTelemetrySnapshot,
} from "../configs/types";
import { parseAsciiLevel } from "./level-parser";
import {
  type PickEvaluation,
  decrementSleepingCats,
  evaluateItemPick,
  listFloatingItemIds,
  revealFloatingStickyNotes,
  shuffleDeskItems,
} from "./rules";
import { type TraySlot, insertIntoTray } from "./tray/tray-machine";

export type SessionPhase = "PLAYING" | "BOX_FULL" | "CLEARED";

export interface CoreHistoryEntry {
  readonly desk: DeskState;
  readonly tray: readonly TraySlot[];
  readonly clearedTriplets: number;
  readonly stepCount: number;
  readonly comboStreak: number;
}

export type SessionEvent =
  | {
      readonly type: "ITEM_BLOCKED";
      readonly item: DeskItem;
      readonly evaluation: PickEvaluation;
    }
  | {
      readonly type: "ITEM_SLID";
      readonly item: DeskItem;
      readonly targetSlotIndex: number;
      readonly swipedByCat: boolean;
    }
  | {
      readonly type: "TRIPLET_CLEARED";
      readonly itemType: ItemId;
      readonly clearedItemIds: readonly string[];
      readonly clearedSlotIndex: number;
      readonly comboStreak: number;
    }
  | { readonly type: "STICKY_PEELED"; readonly itemIds: readonly string[] }
  | { readonly type: "CAT_WOKE"; readonly catIds: readonly string[] }
  | { readonly type: "UNDO_APPLIED"; readonly restoredItem: DeskItem | null }
  | { readonly type: "SHUFFLE_APPLIED" }
  | { readonly type: "REWIND_APPLIED"; readonly restoredItems: readonly DeskItem[] }
  | { readonly type: "BOX_FULL" }
  | { readonly type: "DESK_CLEARED" };

export type SessionAction =
  | { readonly type: "TAP_ITEM"; readonly itemId: string; readonly swipedByCat?: boolean }
  | { readonly type: "UNDO"; readonly useFreeQuota: boolean }
  | { readonly type: "SHUFFLE"; readonly useFreeQuota: boolean }
  | { readonly type: "GRANT_AD_UNDOS"; readonly source: "COMPLETED" | "NO_FILL_FREE_FALLBACK" }
  | { readonly type: "GRANT_AD_SHUFFLE"; readonly source: "COMPLETED" | "NO_FILL_FREE_FALLBACK" }
  | { readonly type: "REWIND_THREE"; readonly source: "COMPLETED" | "NO_FILL_FREE_FALLBACK" }
  | { readonly type: "TICK_ELAPSED"; readonly deltaMs: number }
  | { readonly type: "RESTART" };

export interface SessionState {
  readonly config: AsciiLevelConfig;
  readonly desk: DeskState;
  readonly floatingIds: ReadonlySet<string>;
  readonly tray: readonly TraySlot[];
  readonly phase: SessionPhase;
  readonly totalItems: number;
  readonly clearedTriplets: number;
  readonly stepCount: number;
  readonly comboStreak: number;
  readonly maxComboStreak: number;
  readonly freeUndosRemaining: number;
  readonly freeShufflesRemaining: number;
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

const INITIAL_FREE_UNDOS = 2;
const INITIAL_FREE_SHUFFLES = 1;
const THREE_MIN_MS = 180_000;

export function createInitialSession(
  config: AsciiLevelConfig,
  priorCumulativeMs = 0,
): SessionState {
  const parsed = parseAsciiLevel(config);
  const revealed = revealFloatingStickyNotes(parsed);
  const floatingIds = new Set(listFloatingItemIds(revealed.desk));

  return {
    config,
    desk: revealed.desk,
    floatingIds,
    tray: [],
    phase: "PLAYING",
    totalItems: revealed.desk.items.length,
    clearedTriplets: 0,
    stepCount: 0,
    comboStreak: 0,
    maxComboStreak: 0,
    freeUndosRemaining: INITIAL_FREE_UNDOS,
    freeShufflesRemaining: INITIAL_FREE_SHUFFLES,
    shuffleCount: 0,
    elapsedMs: 0,
    priorCumulativeMs,
    firstCrisisRatio: null,
    rewardedAdStatus: "NONE",
    history: [],
    actionLog: [],
  };
}

function findNewlyRestoredItems(beforeDesk: DeskState, afterDesk: DeskState): DeskItem[] {
  const beforeIds = new Set(beforeDesk.items.map((item) => item.id));
  return afterDesk.items.filter((item) => !beforeIds.has(item.id));
}

function handleTapItem(state: SessionState, itemId: string, swipedByCat: boolean): ReduceOutcome {
  if (state.phase !== "PLAYING") {
    return { state, events: [] };
  }
  const item = state.desk.items.find((entry) => entry.id === itemId);
  if (!item) {
    return { state, events: [] };
  }

  const evaluation = evaluateItemPick(state.desk, itemId);
  if (!evaluation.canPick) {
    return {
      state,
      events: [{ type: "ITEM_BLOCKED", item, evaluation }],
    };
  }

  return commitValidPick(state, item, swipedByCat);
}

function resolveNextPhase(
  remainingDeskCount: number,
  trayCount: number,
  isFullDeadlock: boolean,
  events: SessionEvent[],
): SessionPhase {
  if (remainingDeskCount === 0 && trayCount === 0) {
    events.push({ type: "DESK_CLEARED" });
    return "CLEARED";
  }
  if (isFullDeadlock) {
    events.push({ type: "BOX_FULL" });
    return "BOX_FULL";
  }
  return "PLAYING";
}

function applyPostPickBoardUpdates(
  deskAfterRemove: DeskState,
  hadTripletClear: boolean,
  events: SessionEvent[],
): DeskState {
  let nextDesk = deskAfterRemove;
  if (hadTripletClear) {
    const catUpdate = decrementSleepingCats(nextDesk);
    nextDesk = catUpdate.desk;
    if (catUpdate.wokenCatIds.length > 0) {
      events.push({ type: "CAT_WOKE", catIds: catUpdate.wokenCatIds });
    }
  }
  const stickyUpdate = revealFloatingStickyNotes(nextDesk);
  if (stickyUpdate.peeledItemIds.length > 0) {
    events.push({ type: "STICKY_PEELED", itemIds: stickyUpdate.peeledItemIds });
  }
  return stickyUpdate.desk;
}

function commitValidPick(state: SessionState, item: DeskItem, swipedByCat: boolean): ReduceOutcome {
  const snapshot: CoreHistoryEntry = {
    desk: state.desk,
    tray: state.tray,
    clearedTriplets: state.clearedTriplets,
    stepCount: state.stepCount,
    comboStreak: state.comboStreak,
  };

  const events: SessionEvent[] = [];
  const removedDesk: DeskState = {
    ...state.desk,
    items: state.desk.items.filter((entry) => entry.id !== item.id),
  };
  const trayRes = insertIntoTray(state.tray, {
    itemId: item.id,
    itemType: item.itemType,
  });

  events.push({
    type: "ITEM_SLID",
    item,
    targetSlotIndex: trayRes.insertedAtIndex,
    swipedByCat,
  });

  const hadMatch = trayRes.clearedItemType !== null;
  const nextCleared = hadMatch ? state.clearedTriplets + 1 : state.clearedTriplets;
  const nextCombo = hadMatch ? state.comboStreak + 1 : 0;
  const nextMaxCombo = Math.max(state.maxComboStreak, nextCombo);

  if (trayRes.clearedItemType !== null) {
    events.push({
      type: "TRIPLET_CLEARED",
      itemType: trayRes.clearedItemType,
      clearedItemIds: trayRes.clearedItemIds,
      clearedSlotIndex: Math.max(0, trayRes.insertedAtIndex - 1),
      comboStreak: nextCombo,
    });
  }

  const nextDesk = applyPostPickBoardUpdates(removedDesk, hadMatch, events);
  const progressRatio = (nextCleared * 3) / Math.max(1, state.totalItems);
  const firstCrisisRatio =
    state.firstCrisisRatio === null && trayRes.isDangerZone
      ? progressRatio
      : state.firstCrisisRatio;

  const nextPhase = resolveNextPhase(
    nextDesk.items.length,
    trayRes.slots.length,
    trayRes.isFullDeadlock,
    events,
  );

  return {
    state: {
      ...state,
      desk: nextDesk,
      floatingIds: new Set(listFloatingItemIds(nextDesk)),
      tray: trayRes.slots,
      phase: nextPhase,
      clearedTriplets: nextCleared,
      stepCount: state.stepCount + 1,
      comboStreak: nextCombo,
      maxComboStreak: nextMaxCombo,
      firstCrisisRatio,
      history: [...state.history, snapshot],
      actionLog: [...state.actionLog, `TAP:${item.id}`],
    },
    events,
  };
}

function handleUndo(state: SessionState, useFreeQuota: boolean): ReduceOutcome {
  if (state.phase !== "PLAYING" || state.history.length === 0) {
    return { state, events: [] };
  }
  if (useFreeQuota && !state.config.adProtected && state.freeUndosRemaining <= 0) {
    return { state, events: [] };
  }

  const targetSnap = state.history[state.history.length - 1];
  if (!targetSnap) {
    return { state, events: [] };
  }

  const restored = findNewlyRestoredItems(state.desk, targetSnap.desk);
  const nextFree =
    useFreeQuota && !state.config.adProtected
      ? Math.max(0, state.freeUndosRemaining - 1)
      : state.freeUndosRemaining;

  return {
    state: {
      ...state,
      desk: targetSnap.desk,
      floatingIds: new Set(listFloatingItemIds(targetSnap.desk)),
      tray: targetSnap.tray,
      clearedTriplets: targetSnap.clearedTriplets,
      stepCount: targetSnap.stepCount,
      comboStreak: targetSnap.comboStreak,
      freeUndosRemaining: nextFree,
      history: state.history.slice(0, -1),
      actionLog: [...state.actionLog, "UNDO"],
    },
    events: [{ type: "UNDO_APPLIED", restoredItem: restored[0] ?? null }],
  };
}

function handleShuffle(state: SessionState, useFreeQuota: boolean): ReduceOutcome {
  if (state.phase !== "PLAYING" || state.desk.items.length <= 1) {
    return { state, events: [] };
  }
  if (useFreeQuota && !state.config.adProtected && state.freeShufflesRemaining <= 0) {
    return { state, events: [] };
  }

  const nextShuffleCount = state.shuffleCount + 1;
  const seed =
    ((state.config.index + 19) * 7919 + state.stepCount * 131 + nextShuffleCount * 104729) >>> 0;
  const shuffledDesk = shuffleDeskItems(state.desk, seed);
  const nextFree =
    useFreeQuota && !state.config.adProtected
      ? Math.max(0, state.freeShufflesRemaining - 1)
      : state.freeShufflesRemaining;

  const snapshot: CoreHistoryEntry = {
    desk: state.desk,
    tray: state.tray,
    clearedTriplets: state.clearedTriplets,
    stepCount: state.stepCount,
    comboStreak: state.comboStreak,
  };

  return {
    state: {
      ...state,
      desk: shuffledDesk,
      floatingIds: new Set(listFloatingItemIds(shuffledDesk)),
      freeShufflesRemaining: nextFree,
      shuffleCount: nextShuffleCount,
      history: [...state.history, snapshot],
      actionLog: [...state.actionLog, "SHUFFLE"],
    },
    events: [{ type: "SHUFFLE_APPLIED" }],
  };
}

function handleRewindThree(
  state: SessionState,
  source: "COMPLETED" | "NO_FILL_FREE_FALLBACK",
): ReduceOutcome {
  if (state.history.length === 0) {
    return { state, events: [] };
  }
  const rewindSteps = Math.min(3, state.history.length);
  const targetIndex = state.history.length - rewindSteps;
  const targetSnap = state.history[targetIndex];
  if (!targetSnap) {
    return { state, events: [] };
  }

  const restoredItems = findNewlyRestoredItems(state.desk, targetSnap.desk);
  return {
    state: {
      ...state,
      desk: targetSnap.desk,
      floatingIds: new Set(listFloatingItemIds(targetSnap.desk)),
      tray: targetSnap.tray,
      phase: "PLAYING",
      clearedTriplets: targetSnap.clearedTriplets,
      stepCount: targetSnap.stepCount,
      comboStreak: targetSnap.comboStreak,
      rewardedAdStatus: source,
      history: state.history.slice(0, targetIndex),
      actionLog: [...state.actionLog, "REWIND3"],
    },
    events: [{ type: "REWIND_APPLIED", restoredItems }],
  };
}

export function reduceSession(state: SessionState, action: SessionAction): ReduceOutcome {
  switch (action.type) {
    case "TAP_ITEM":
      return handleTapItem(state, action.itemId, action.swipedByCat === true);
    case "UNDO":
      return handleUndo(state, action.useFreeQuota);
    case "SHUFFLE":
      return handleShuffle(state, action.useFreeQuota);
    case "GRANT_AD_UNDOS":
      return {
        state: {
          ...state,
          freeUndosRemaining: state.freeUndosRemaining + 2,
          rewardedAdStatus: action.source,
          actionLog: [...state.actionLog, "AD_UNDO"],
        },
        events: [],
      };
    case "GRANT_AD_SHUFFLE":
      return {
        state: {
          ...state,
          freeShufflesRemaining: state.freeShufflesRemaining + 1,
          rewardedAdStatus: action.source,
          actionLog: [...state.actionLog, "AD_SHUFFLE"],
        },
        events: [],
      };
    case "REWIND_THREE":
      return handleRewindThree(state, action.source);
    case "TICK_ELAPSED":
      return {
        state: {
          ...state,
          elapsedMs: state.elapsedMs + Math.max(0, action.deltaMs),
        },
        events: [],
      };
    case "RESTART":
      return {
        state: createInitialSession(state.config, state.priorCumulativeMs + state.elapsedMs),
        events: [],
      };
  }
}

export function findAutoCatSwipeCandidate(state: SessionState): DeskItem | null {
  if (state.phase !== "PLAYING" || state.desk.items.length !== 1) {
    return null;
  }
  const lastItem = state.desk.items[0];
  if (!lastItem || !state.floatingIds.has(lastItem.id)) {
    return null;
  }
  const matchingInTray = state.tray.filter((slot) => slot.itemType === lastItem.itemType).length;
  return matchingInTray === 2 ? lastItem : null;
}

function applyReplayEntry(state: SessionState, entry: string): SessionState {
  if (entry.startsWith("TAP:")) {
    return reduceSession(state, { type: "TAP_ITEM", itemId: entry.slice(4) }).state;
  }
  switch (entry) {
    case "UNDO":
      return reduceSession(state, { type: "UNDO", useFreeQuota: true }).state;
    case "SHUFFLE":
      return reduceSession(state, { type: "SHUFFLE", useFreeQuota: true }).state;
    case "AD_UNDO":
      return reduceSession(state, { type: "GRANT_AD_UNDOS", source: "COMPLETED" }).state;
    case "AD_SHUFFLE":
      return reduceSession(state, { type: "GRANT_AD_SHUFFLE", source: "COMPLETED" }).state;
    case "REWIND3":
      return reduceSession(state, { type: "REWIND_THREE", source: "COMPLETED" }).state;
    default:
      return state;
  }
}

export function replayActionLog(
  config: AsciiLevelConfig,
  actionLog: readonly string[],
  priorCumulativeMs = 0,
): SessionState {
  let state = createInitialSession(config, priorCumulativeMs);
  for (const entry of actionLog) {
    state = applyReplayEntry(state, entry);
  }
  return state;
}

export function exportSessionTelemetry(state: SessionState): SessionTelemetrySnapshot {
  return {
    levelId: state.config.id,
    elapsedMs: state.elapsedMs,
    stepCount: state.stepCount,
    threeMinActiveReached: state.priorCumulativeMs + state.elapsedMs >= THREE_MIN_MS,
    firstCrisisProgressRatio: state.firstCrisisRatio,
    rewardedAdStatus: state.rewardedAdStatus,
  };
}
