import {
  type AsciiLevelConfig,
  type DeskItem,
  type DeskState,
  ITEM_SUITE_MAP,
  type ItemId,
  type ItemSuiteId,
  type SessionTelemetrySnapshot,
} from "../configs/types";
import { countAllWaveItems, parseAsciiLevel } from "./level-parser";
import {
  type PickEvaluation,
  decrementSleepingCats,
  evaluateItemPick,
  extractMagnetTriplet,
  listFloatingItemIds,
  revealFloatingStickyNotes,
  shuffleDeskItems,
  updateUrgentDeskItems,
} from "./rules";
import {
  EXPANDED_TRAY_CAPACITY,
  TRAY_CAPACITY,
  type TraySlot,
  insertIntoTray,
} from "./tray/tray-machine";

export type SessionPhase = "PLAYING" | "BOX_FULL" | "CLEARED";

export interface CoreHistoryEntry {
  readonly desk: DeskState;
  readonly tray: readonly TraySlot[];
  readonly waveIndex: number;
  readonly clearedTriplets: number;
  readonly stepCount: number;
  readonly comboStreak: number;
  readonly lastClearedSuite: ItemSuiteId | null;
  readonly suiteStreak: number;
  readonly earnedCoins: number;
  readonly sealedSlots: number;
  readonly sealStepsRemaining: number;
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
    }
  | {
      readonly type: "TRIPLET_CLEARED";
      readonly itemType: ItemId;
      readonly clearedItemIds: readonly string[];
      readonly clearedSlotIndex: number;
      readonly comboStreak: number;
      readonly coinsEarned: number;
    }
  | {
      readonly type: "SUITE_COMBO_BONUS";
      readonly suite: ItemSuiteId;
      readonly streak: number;
      readonly bonusCoins: number;
    }
  | { readonly type: "URGENT_ACTIVATED"; readonly itemIds: readonly string[] }
  | { readonly type: "URGENT_RESOLVED"; readonly itemId: string; readonly bonusCoins: number }
  | { readonly type: "TRAY_SEALED"; readonly sealSteps: number }
  | { readonly type: "CLUTCH_RESCUE"; readonly bonusCoins: number }
  | {
      readonly type: "BOSS_WAVE_ARRIVED";
      readonly waveNumber: number;
      readonly totalWaves: number;
      readonly bonusCoins: number;
    }
  | { readonly type: "STICKY_PEELED"; readonly itemIds: readonly string[] }
  | { readonly type: "CAT_WOKE"; readonly catIds: readonly string[] }
  | { readonly type: "UNDO_APPLIED"; readonly restoredItem: DeskItem | null }
  | { readonly type: "SHUFFLE_APPLIED" }
  | {
      readonly type: "MAGNET_APPLIED";
      readonly itemType: ItemId;
      readonly removedItems: readonly DeskItem[];
    }
  | { readonly type: "EXPAND_APPLIED"; readonly newCapacity: number }
  | { readonly type: "REWIND_APPLIED"; readonly restoredItems: readonly DeskItem[] }
  | { readonly type: "BOX_FULL" }
  | { readonly type: "DESK_CLEARED" };

export type SessionAction =
  | { readonly type: "TAP_ITEM"; readonly itemId: string }
  | { readonly type: "UNDO"; readonly useFreeQuota?: boolean }
  | { readonly type: "SHUFFLE"; readonly useFreeQuota?: boolean }
  | { readonly type: "MAGNET" }
  | { readonly type: "EXPAND" }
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
  readonly trayCapacity: number;
  readonly sealedSlots: number;
  readonly sealStepsRemaining: number;
  readonly waveIndex: number;
  readonly totalWaves: number;
  readonly phase: SessionPhase;
  readonly totalItems: number;
  readonly clearedTriplets: number;
  readonly stepCount: number;
  readonly comboStreak: number;
  readonly maxComboStreak: number;
  readonly lastClearStep: number;
  readonly lastClearedSuite: ItemSuiteId | null;
  readonly suiteStreak: number;
  readonly earnedCoins: number;
  readonly revivesUsed: number;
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

const THREE_MIN_MS = 180_000;
const COMBO_MAX_STEP_GAP = 3;

export function getEffectiveTrayCapacity(
  state: Pick<SessionState, "trayCapacity" | "sealedSlots">,
): number {
  return Math.max(5, state.trayCapacity - state.sealedSlots);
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
  const floatSet = new Set(listFloatingItemIds(revealed.desk));
  const urg = updateUrgentDeskItems(revealed.desk, floatSet, false);
  return { desk: urg.desk, floatingIds: floatSet };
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
    sealedSlots: 0,
    sealStepsRemaining: 0,
    waveIndex: 0,
    totalWaves,
    phase: "PLAYING",
    totalItems: countAllWaveItems(config),
    clearedTriplets: 0,
    stepCount: 0,
    comboStreak: 0,
    maxComboStreak: 0,
    lastClearStep: -99,
    lastClearedSuite: null,
    suiteStreak: 0,
    earnedCoins: 0,
    revivesUsed: 0,
    freeUndosRemaining: 2,
    freeShufflesRemaining: 1,
    shuffleCount: 0,
    elapsedMs: 0,
    priorCumulativeMs,
    firstCrisisRatio: null,
    rewardedAdStatus: "NONE",
    history: [],
    actionLog: [],
  };
}

function buildSnapshot(state: SessionState): CoreHistoryEntry {
  return {
    desk: state.desk,
    tray: state.tray,
    waveIndex: state.waveIndex,
    clearedTriplets: state.clearedTriplets,
    stepCount: state.stepCount,
    comboStreak: state.comboStreak,
    lastClearedSuite: state.lastClearedSuite,
    suiteStreak: state.suiteStreak,
    earnedCoins: state.earnedCoins,
    sealedSlots: state.sealedSlots,
    sealStepsRemaining: state.sealStepsRemaining,
  };
}

interface ComboProgressUpdate {
  readonly comboStreak: number;
  readonly maxComboStreak: number;
  readonly lastClearStep: number;
  readonly lastClearedSuite: ItemSuiteId | null;
  readonly suiteStreak: number;
  readonly coinsDelta: number;
}

function computeTripletClearRewards(
  prevState: SessionState,
  clearedType: ItemId | null,
  nextStep: number,
  wasDangerClutch: boolean,
  events: SessionEvent[],
  clearedIds: readonly string[],
  clearedSlotIdx: number,
): ComboProgressUpdate {
  if (!clearedType) {
    return {
      comboStreak: prevState.comboStreak,
      maxComboStreak: prevState.maxComboStreak,
      lastClearStep: prevState.lastClearStep,
      lastClearedSuite: prevState.lastClearedSuite,
      suiteStreak: prevState.suiteStreak,
      coinsDelta: 0,
    };
  }
  const withinWindow = nextStep - prevState.lastClearStep <= COMBO_MAX_STEP_GAP;
  const comboStreak = withinWindow ? prevState.comboStreak + 1 : 1;
  const maxComboStreak = Math.max(prevState.maxComboStreak, comboStreak);
  const baseCoins = 6 + comboStreak * 4;
  let coinsDelta = baseCoins;

  events.push({
    type: "TRIPLET_CLEARED",
    itemType: clearedType,
    clearedItemIds: clearedIds,
    clearedSlotIndex: clearedSlotIdx,
    comboStreak,
    coinsEarned: baseCoins,
  });

  const suite = ITEM_SUITE_MAP[clearedType];
  const suiteStreak = prevState.lastClearedSuite === suite ? prevState.suiteStreak + 1 : 1;
  if (suiteStreak >= 2) {
    const suiteBonus = 30 + Math.min(30, (suiteStreak - 2) * 10);
    coinsDelta += suiteBonus;
    events.push({
      type: "SUITE_COMBO_BONUS",
      suite,
      streak: suiteStreak,
      bonusCoins: suiteBonus,
    });
  }

  if (wasDangerClutch) {
    coinsDelta += 30;
    events.push({ type: "CLUTCH_RESCUE", bonusCoins: 30 });
  }

  return {
    comboStreak,
    maxComboStreak,
    lastClearStep: nextStep,
    lastClearedSuite: suite,
    suiteStreak,
    coinsDelta,
  };
}

function refreshBoardAfterRemoval(
  desk: DeskState,
  didClearTriplet: boolean,
  tickUrgent: boolean,
  events: SessionEvent[],
): {
  readonly desk: DeskState;
  readonly floatingIds: ReadonlySet<string>;
  readonly urgentExpired: boolean;
} {
  let nextDesk = desk;
  if (didClearTriplet) {
    const catOut = decrementSleepingCats(nextDesk);
    nextDesk = catOut.desk;
    if (catOut.wokenCatIds.length > 0) {
      events.push({ type: "CAT_WOKE", catIds: catOut.wokenCatIds });
    }
  }

  const peeled = revealFloatingStickyNotes(nextDesk);
  nextDesk = peeled.desk;
  if (peeled.peeledItemIds.length > 0) {
    events.push({ type: "STICKY_PEELED", itemIds: peeled.peeledItemIds });
  }

  const floatingIds = new Set(listFloatingItemIds(nextDesk));
  const urg = updateUrgentDeskItems(nextDesk, floatingIds, tickUrgent);
  if (urg.activatedIds.length > 0) {
    events.push({ type: "URGENT_ACTIVATED", itemIds: urg.activatedIds });
  }
  return {
    desk: urg.desk,
    floatingIds,
    urgentExpired: urg.expiredIds.length > 0,
  };
}

function advanceSealState(
  prevSealed: number,
  prevRemain: number,
  didClearTriplet: boolean,
  urgentExpired: boolean,
  events: SessionEvent[],
): { readonly sealedSlots: number; readonly sealStepsRemaining: number } {
  if (urgentExpired) {
    events.push({ type: "TRAY_SEALED", sealSteps: 4 });
    return { sealedSlots: 1, sealStepsRemaining: 4 };
  }
  if (didClearTriplet || prevSealed === 0) {
    return { sealedSlots: 0, sealStepsRemaining: 0 };
  }
  const nextRem = prevRemain - 1;
  return nextRem <= 0
    ? { sealedSlots: 0, sealStepsRemaining: 0 }
    : { sealedSlots: prevSealed, sealStepsRemaining: nextRem };
}

function checkWaveOrClearTransition(
  state: SessionState,
  desk: DeskState,
  floatingIds: ReadonlySet<string>,
  tray: readonly TraySlot[],
  isDeadlock: boolean,
  events: SessionEvent[],
): {
  readonly desk: DeskState;
  readonly floatingIds: ReadonlySet<string>;
  readonly waveIndex: number;
  readonly phase: SessionPhase;
  readonly waveBonus: number;
} {
  if (desk.items.length === 0 && state.waveIndex + 1 < state.totalWaves) {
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

  if (desk.items.length === 0 && tray.length === 0) {
    events.push({ type: "DESK_CLEARED" });
    return { desk, floatingIds, waveIndex: state.waveIndex, phase: "CLEARED", waveBonus: 0 };
  }

  if (isDeadlock) {
    events.push({ type: "BOX_FULL" });
    return { desk, floatingIds, waveIndex: state.waveIndex, phase: "BOX_FULL", waveBonus: 0 };
  }

  return { desk, floatingIds, waveIndex: state.waveIndex, phase: "PLAYING", waveBonus: 0 };
}

function resolveUrgentPickBonus(target: DeskItem, events: SessionEvent[]): number {
  if ((target.urgentSteps ?? 0) <= 0) return 0;
  events.push({ type: "URGENT_RESOLVED", itemId: target.id, bonusCoins: 45 });
  return 45;
}

function resolveFirstCrisisRatio(
  state: SessionState,
  nextClearedTriplets: number,
  isDangerZone: boolean,
): number | null {
  if (state.firstCrisisRatio !== null || !isDangerZone) return state.firstCrisisRatio;
  return (nextClearedTriplets * 3) / Math.max(1, state.totalItems);
}

function handleTapItem(state: SessionState, itemId: string): ReduceOutcome {
  if (state.phase !== "PLAYING") return { state, events: [] };
  const target = state.desk.items.find((i) => i.id === itemId);
  if (!target) return { state, events: [] };

  const evalRes = evaluateItemPick(state.desk, itemId);
  if (!evalRes.canPick) {
    return { state, events: [{ type: "ITEM_BLOCKED", item: target, evaluation: evalRes }] };
  }

  const events: SessionEvent[] = [];
  const urgBonus = resolveUrgentPickBonus(target, events);
  const effCap = getEffectiveTrayCapacity(state);
  const trayOut = insertIntoTray(
    state.tray,
    { itemId: target.id, itemType: target.itemType },
    effCap,
  );
  events.push({ type: "ITEM_SLID", item: target, targetSlotIndex: trayOut.insertedAtIndex });

  const nextStep = state.stepCount + 1;
  const removedDesk: DeskState = {
    ...state.desk,
    items: state.desk.items.filter((i) => i.id !== itemId),
  };
  const didClear = trayOut.clearedItemType !== null;
  const rew = computeTripletClearRewards(
    state,
    trayOut.clearedItemType,
    nextStep,
    state.tray.length >= effCap - 1,
    events,
    trayOut.clearedItemIds,
    trayOut.insertedAtIndex,
  );

  const board = refreshBoardAfterRemoval(removedDesk, didClear, true, events);
  const seal = advanceSealState(
    state.sealedSlots,
    state.sealStepsRemaining,
    didClear,
    board.urgentExpired,
    events,
  );
  const nextCap = Math.max(5, state.trayCapacity - seal.sealedSlots);
  const isDeadlock = trayOut.isFullDeadlock || (!didClear && trayOut.slots.length >= nextCap);
  const waveCheck = checkWaveOrClearTransition(
    state,
    board.desk,
    board.floatingIds,
    trayOut.slots,
    isDeadlock,
    events,
  );
  const nextCleared = state.clearedTriplets + (didClear ? 1 : 0);

  return {
    state: {
      ...state,
      desk: waveCheck.desk,
      floatingIds: waveCheck.floatingIds,
      tray: trayOut.slots,
      sealedSlots: seal.sealedSlots,
      sealStepsRemaining: seal.sealStepsRemaining,
      waveIndex: waveCheck.waveIndex,
      phase: waveCheck.phase,
      clearedTriplets: nextCleared,
      stepCount: nextStep,
      comboStreak: rew.comboStreak,
      maxComboStreak: rew.maxComboStreak,
      lastClearStep: rew.lastClearStep,
      lastClearedSuite: rew.lastClearedSuite,
      suiteStreak: rew.suiteStreak,
      earnedCoins: state.earnedCoins + urgBonus + rew.coinsDelta + waveCheck.waveBonus,
      firstCrisisRatio: resolveFirstCrisisRatio(state, nextCleared, trayOut.isDangerZone),
      history: [...state.history.slice(-14), buildSnapshot(state)],
      actionLog: [...state.actionLog, `TAP:${itemId}`],
    },
    events,
  };
}

function findNewlyRestoredItems(beforeDesk: DeskState, afterDesk: DeskState): DeskItem[] {
  const beforeIds = new Set(beforeDesk.items.map((item) => item.id));
  return afterDesk.items.filter((item) => !beforeIds.has(item.id));
}

function handleUndo(state: SessionState, useFreeQuota = false): ReduceOutcome {
  if (state.phase !== "PLAYING" || state.history.length === 0) {
    return { state, events: [] };
  }
  if (useFreeQuota && !state.config.adProtected && state.freeUndosRemaining <= 0) {
    return { state, events: [] };
  }
  const prev = state.history[state.history.length - 1];
  if (!prev) return { state, events: [] };

  const restored = findNewlyRestoredItems(state.desk, prev.desk);
  const nextFree =
    useFreeQuota && !state.config.adProtected
      ? Math.max(0, state.freeUndosRemaining - 1)
      : state.freeUndosRemaining;

  return {
    state: {
      ...state,
      desk: prev.desk,
      floatingIds: new Set(listFloatingItemIds(prev.desk)),
      tray: prev.tray,
      waveIndex: prev.waveIndex,
      clearedTriplets: prev.clearedTriplets,
      stepCount: prev.stepCount,
      comboStreak: prev.comboStreak,
      lastClearedSuite: prev.lastClearedSuite,
      suiteStreak: prev.suiteStreak,
      earnedCoins: prev.earnedCoins,
      sealedSlots: prev.sealedSlots,
      sealStepsRemaining: prev.sealStepsRemaining,
      freeUndosRemaining: nextFree,
      history: state.history.slice(0, -1),
      actionLog: [...state.actionLog, "UNDO"],
    },
    events: [{ type: "UNDO_APPLIED", restoredItem: restored[0] ?? null }],
  };
}

function handleShuffle(state: SessionState, useFreeQuota = false): ReduceOutcome {
  if (state.phase !== "PLAYING" || state.desk.items.length <= 1) {
    return { state, events: [] };
  }
  if (useFreeQuota && !state.config.adProtected && state.freeShufflesRemaining <= 0) {
    return { state, events: [] };
  }
  const nextShuffleCount = state.shuffleCount + 1;
  const seed =
    ((state.config.index + 19) * 7919 + nextShuffleCount * 104729 + state.stepCount * 31) >>> 0;
  const shuffledDesk = shuffleDeskItems(state.desk, seed);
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

function handleMagnet(state: SessionState): ReduceOutcome {
  if (state.phase !== "PLAYING" || state.desk.items.length === 0) {
    return { state, events: [] };
  }
  const extracted = extractMagnetTriplet(state.desk, state.tray, state.floatingIds);
  if (!extracted) return { state, events: [] };

  const events: SessionEvent[] = [
    {
      type: "MAGNET_APPLIED",
      itemType: extracted.itemType,
      removedItems: extracted.removedDeskItems,
    },
  ];
  const nextStep = state.stepCount + 1;
  const rew = computeTripletClearRewards(
    state,
    extracted.itemType,
    nextStep,
    state.tray.length >= getEffectiveTrayCapacity(state) - 1,
    events,
    extracted.removedDeskItems.map((i) => i.id),
    Math.max(0, extracted.nextTray.length),
  );
  const board = refreshBoardAfterRemoval(extracted.nextDesk, true, false, events);
  const waveCheck = checkWaveOrClearTransition(
    state,
    board.desk,
    board.floatingIds,
    extracted.nextTray,
    false,
    events,
  );

  return {
    state: {
      ...state,
      desk: waveCheck.desk,
      floatingIds: waveCheck.floatingIds,
      tray: extracted.nextTray,
      sealedSlots: 0,
      sealStepsRemaining: 0,
      waveIndex: waveCheck.waveIndex,
      phase: waveCheck.phase,
      clearedTriplets: state.clearedTriplets + 1,
      stepCount: nextStep,
      comboStreak: rew.comboStreak,
      maxComboStreak: rew.maxComboStreak,
      lastClearStep: nextStep,
      lastClearedSuite: rew.lastClearedSuite,
      suiteStreak: rew.suiteStreak,
      earnedCoins: state.earnedCoins + rew.coinsDelta + waveCheck.waveBonus,
      history: [...state.history.slice(-14), buildSnapshot(state)],
      actionLog: [...state.actionLog, "MAGNET"],
    },
    events,
  };
}

function handleExpandTray(state: SessionState): ReduceOutcome {
  if (state.trayCapacity >= EXPANDED_TRAY_CAPACITY) {
    return { state, events: [] };
  }
  const nextPhase: SessionPhase = state.phase === "BOX_FULL" ? "PLAYING" : state.phase;
  return {
    state: {
      ...state,
      trayCapacity: EXPANDED_TRAY_CAPACITY,
      sealedSlots: 0,
      sealStepsRemaining: 0,
      phase: nextPhase,
      actionLog: [...state.actionLog, "EXPAND"],
    },
    events: [{ type: "EXPAND_APPLIED", newCapacity: EXPANDED_TRAY_CAPACITY }],
  };
}

function handleRewindThree(
  state: SessionState,
  source: "COMPLETED" | "NO_FILL_FREE_FALLBACK",
): ReduceOutcome {
  if (state.history.length === 0) return { state, events: [] };
  const targetIdx = Math.max(0, state.history.length - 3);
  const snap = state.history[targetIdx];
  if (!snap) return { state, events: [] };

  const restored = findNewlyRestoredItems(state.desk, snap.desk);
  return {
    state: {
      ...state,
      desk: snap.desk,
      floatingIds: new Set(listFloatingItemIds(snap.desk)),
      tray: snap.tray,
      waveIndex: snap.waveIndex,
      phase: "PLAYING",
      clearedTriplets: snap.clearedTriplets,
      stepCount: snap.stepCount,
      comboStreak: 0,
      lastClearedSuite: snap.lastClearedSuite,
      suiteStreak: snap.suiteStreak,
      sealedSlots: 0,
      sealStepsRemaining: 0,
      revivesUsed: state.revivesUsed + 1,
      rewardedAdStatus: source,
      history: state.history.slice(0, targetIdx),
      actionLog: [...state.actionLog, "REWIND_THREE"],
    },
    events: [{ type: "REWIND_APPLIED", restoredItems: restored }],
  };
}

export function reduceSession(state: SessionState, action: SessionAction): ReduceOutcome {
  switch (action.type) {
    case "TAP_ITEM":
      return handleTapItem(state, action.itemId);
    case "UNDO":
      return handleUndo(state, action.useFreeQuota ?? false);
    case "SHUFFLE":
      return handleShuffle(state, action.useFreeQuota ?? false);
    case "MAGNET":
      return handleMagnet(state);
    case "EXPAND":
      return handleExpandTray(state);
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

function replaySingleToken(session: SessionState, token: string): SessionState {
  if (token.startsWith("TAP:")) {
    return reduceSession(session, { type: "TAP_ITEM", itemId: token.slice(4) }).state;
  }
  switch (token) {
    case "UNDO":
      return reduceSession(session, { type: "UNDO", useFreeQuota: false }).state;
    case "SHUFFLE":
      return reduceSession(session, { type: "SHUFFLE", useFreeQuota: false }).state;
    case "MAGNET":
      return reduceSession(session, { type: "MAGNET" }).state;
    case "EXPAND":
      return reduceSession(session, { type: "EXPAND" }).state;
    case "AD_UNDO":
      return reduceSession(session, { type: "GRANT_AD_UNDOS", source: "COMPLETED" }).state;
    case "AD_SHUFFLE":
      return reduceSession(session, { type: "GRANT_AD_SHUFFLE", source: "COMPLETED" }).state;
    case "REWIND_THREE":
      return reduceSession(session, { type: "REWIND_THREE", source: "COMPLETED" }).state;
    default:
      return session;
  }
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
    threeMinActiveReached: totalActive >= THREE_MIN_MS,
    firstCrisisProgressRatio: state.firstCrisisRatio,
    rewardedAdStatus: state.rewardedAdStatus,
  };
}
