import { describe, expect, it } from "vitest";
import facilitiesJson from "../assets/configs/facilities.json";
import ch1LevelsJson from "../assets/levels/ch1.json";
import ch4LevelsJson from "../assets/levels/ch4.json";
import { PlayController } from "../src/app/play-controller";
import {
  ALL_DUNGEON_MISSION_IDS,
  ALL_ITEM_IDS,
  ALL_PROP_KINDS,
  type AsciiLevelConfig,
  type DungeonMissionId,
  type FacilitiesCatalog,
  type ItemId,
  type SaveV4,
} from "../src/configs/types";
import {
  DUNGEON_CYCLE_CLEAR_SUGAR_GEMS,
  DUNGEON_MISSIONS,
  buildDungeonMissionLevel,
  resolveDungeonProgress,
  settleDungeonMissionClear,
} from "../src/core/dungeon";
import { SeededPRNG } from "../src/core/prng/seeded-prng";
import { createDefaultSaveV4, parseEnvelope, wrapSaveEnvelope } from "../src/core/save";
import {
  MAX_EXPANDED_TRAY_CAPACITY,
  type SessionState,
  createInitialSession,
  getPropStageStatus,
  reduceSession,
  replayActionLog,
} from "../src/core/session-reducer";
import { solveLevel } from "../src/core/solver";
import {
  MAX_IDLE_REVENUE_MINUTES,
  MIN_OFFLINE_PROMPT_MS,
  evaluateLoginOfflineEarnings,
  settleLoginOfflineEarnings,
  touchSaveActiveTimestamp,
} from "../src/core/teashop-meta";

const CATALOG = facilitiesJson as unknown as FacilitiesCatalog;
const CH1_LEVELS = ch1LevelsJson as unknown as AsciiLevelConfig[];
const CH4_LEVELS = ch4LevelsJson as unknown as AsciiLevelConfig[];

const NINE_TYPE_STRESS_LEVEL: AsciiLevelConfig = {
  id: "v5-nine-type-stress",
  index: 17,
  chapter: 2,
  stageNumber: 18,
  title: "九味下午茶",
  adProtected: false,
  cols: 6,
  rows: 5,
  layers: [["A B C D E F", "G H I A B C", "D E F G H I", "A B C D E F", "G H I . . ."]],
  legend: {
    A: "cloud_milktea",
    B: "warm_bento",
    C: "gulu_water",
    D: "star_cake",
    E: "crisp_snack",
    F: "duck_badge",
    G: "pearl_latte",
    H: "lemon_tea",
    I: "mint_soda",
  },
  difficultyBand: { minBotWinRate: 0.3, maxBotWinRate: 0.9 },
};

function assertMod3Counts(state: SessionState): void {
  if (state.clearingBatch !== null) return;
  const counts = new Map<ItemId, number>();
  for (const item of state.desk.items) {
    counts.set(item.itemType, (counts.get(item.itemType) ?? 0) + 1);
  }
  for (const slot of state.tray) {
    counts.set(slot.itemType, (counts.get(slot.itemType) ?? 0) + 1);
  }
  for (const itemType of ALL_ITEM_IDS) {
    expect((counts.get(itemType) ?? 0) % 3).toBe(0);
  }
}

function assertUniversalMod3AndHistoryInvariants(state: SessionState): void {
  assertMod3Counts(state);
  const trayIdSet = new Set(state.tray.map((s) => s.itemId));
  for (const h of state.history) {
    expect(trayIdSet.has(h.itemId)).toBe(true);
  }
  expect(state.trayCapacity).toBeGreaterThanOrEqual(7);
  expect(state.trayCapacity).toBeLessThanOrEqual(MAX_EXPANDED_TRAY_CAPACITY);
  expect(state.moveOutUsedCount).toBeLessThanOrEqual(1);
  expect(state.expandSlotUsedCount).toBeLessThanOrEqual(1);
}

function collectOneIdPerDistinctType(state: SessionState): string[] {
  const distinctIds: string[] = [];
  const seenTypes = new Set<ItemId>();
  for (const item of state.desk.items) {
    if (!seenTypes.has(item.itemType)) {
      seenTypes.add(item.itemType);
      distinctIds.push(item.id);
    }
  }
  return distinctIds;
}

function tapSequence(initial: SessionState, ids: readonly string[]): SessionState {
  let s = initial;
  for (const id of ids) {
    s = reduceSession(s, { type: "TAP_ITEM", itemId: id }).state;
  }
  return s;
}

function groupBoardIdsByType(state: SessionState): Map<ItemId, string[]> {
  const byType = new Map<ItemId, string[]>();
  for (const item of state.desk.items) {
    const list = byType.get(item.itemType) ?? [];
    list.push(item.id);
    byType.set(item.itemType, list);
  }
  return byType;
}

function buildEightNonTripletIds(
  byType: ReadonlyMap<ItemId, readonly string[]>,
  types: readonly ItemId[],
): string[] {
  const fillIds: string[] = [];
  for (const t of types.slice(0, 6)) {
    const secondId = byType.get(t)?.[1];
    if (secondId) fillIds.push(secondId);
  }
  const pairType = types[6] as ItemId;
  fillIds.push(byType.get(pairType)?.[0] ?? "", byType.get(pairType)?.[1] ?? "");
  return fillIds;
}

function stepRandomFuzzAction(state: SessionState, rng: SeededPRNG): SessionState {
  if (state.phase === "BOX_FULL") {
    return reduceSession(state, { type: "REWIND_THREE", source: "COMPLETED" }).state;
  }
  const roll = rng.nextFloat();
  if (roll < 0.62) {
    const floating = [...state.floatingIds];
    const pickId = floating[Math.floor(rng.nextFloat() * floating.length)];
    return pickId ? reduceSession(state, { type: "TAP_ITEM", itemId: pickId }).state : state;
  }
  if (roll < 0.72) return reduceSession(state, { type: "UNDO" }).state;
  if (roll < 0.8) return reduceSession(state, { type: "SHUFFLE" }).state;
  if (roll < 0.86) return reduceSession(state, { type: "MOVE_OUT" }).state;
  if (roll < 0.91) return reduceSession(state, { type: "EXPAND_SLOT" }).state;
  return reduceSession(state, { type: "ELIMINATE_PAIR" }).state;
}

function runFuzzStepsOnLevel(lvl: AsciiLevelConfig, rng: SeededPRNG, maxSteps: number): number {
  let s = createInitialSession(lvl);
  assertUniversalMod3AndHistoryInvariants(s);
  let steps = 0;
  for (let i = 0; i < maxSteps && s.phase !== "CLEARED"; i += 1) {
    s = stepRandomFuzzAction(s, rng);
    assertUniversalMod3AndHistoryInvariants(s);
    steps += 1;
  }
  return steps;
}

function claimOneDungeonMissionAndVerify(
  save: SaveV4,
  missionId: DungeonMissionId,
  isFinalInCycle: boolean,
): SaveV4 {
  const beforeInv = { ...save.inventory };
  const out = settleDungeonMissionClear(save, missionId, {
    phase: "CLEARED",
    maxSlotOccupancy: 5,
    revivesUsed: 0,
    maxComboStreak: 4,
  });
  expect(out.ok).toBe(true);
  if (out.rewardPropGranted) {
    expect(out.nextSave.inventory[out.rewardPropGranted]).toBe(
      beforeInv[out.rewardPropGranted] + 1,
    );
  }
  if (!isFinalInCycle) {
    expect(out.cycleAdvanced).toBe(false);
    const dup = settleDungeonMissionClear(out.nextSave, missionId, {
      phase: "CLEARED",
      maxSlotOccupancy: 4,
      revivesUsed: 0,
      maxComboStreak: 5,
    });
    expect(dup.reason).toBe("ALREADY_CLAIMED");
  } else {
    expect(out.cycleAdvanced).toBe(true);
    expect(out.cycleBonusSugarGems).toBe(DUNGEON_CYCLE_CLEAR_SUGAR_GEMS);
  }
  return out.nextSave;
}

describe("V5 Formal Game-Logic Invariants: 5-Prop Pure IAA, Offline Login Earnings & Side Dungeon", () => {
  it("enforces 1-per-stage grey-out locks on EXPAND_SLOT (7->8) & MOVE_OUT even after hold empties, while UNDO/SHUFFLE/ELIMINATE_PAIR stay unlimited", () => {
    let s = createInitialSession(NINE_TYPE_STRESS_LEVEL);
    expect(getPropStageStatus(s, "expandSlot").usable).toBe(true);

    const exp1 = reduceSession(s, { type: "EXPAND_SLOT" });
    s = exp1.state;
    expect(s.trayCapacity).toBe(8);
    expect(getPropStageStatus(s, "expandSlot").stageLimitReached).toBe(true);
    expect(reduceSession(s, { type: "EXPAND_SLOT" }).events).toEqual([]);

    const distinctIds = collectOneIdPerDistinctType(s);
    s = tapSequence(s, distinctIds.slice(0, 7));
    expect(s.tray.length).toBe(7);
    expect(s.phase).toBe("PLAYING");

    s = reduceSession(s, { type: "MOVE_OUT" }).state;
    expect(getPropStageStatus(s, "moveOut").stageLimitReached).toBe(true);

    const holdIds = s.desk.items.filter((i) => i.zone === "hold").map((i) => i.id);
    s = tapSequence(s, holdIds);
    expect(s.desk.items.filter((i) => i.zone === "hold").length).toBe(0);
    expect(reduceSession(s, { type: "MOVE_OUT" }).events).toEqual([]);

    s = reduceSession(s, { type: "UNDO" }).state;
    const targetPairType = s.tray[0]?.itemType ?? "cloud_milktea";
    const matchingOnBoard = s.desk.items.find((i) => i.itemType === targetPairType);
    s = reduceSession(s, { type: "TAP_ITEM", itemId: matchingOnBoard?.id ?? "" }).state;

    const elim1 = reduceSession(s, { type: "ELIMINATE_PAIR" });
    s = elim1.state;
    expect(elim1.events[0]).toMatchObject({
      type: "PAIR_TRIO_ELIMINATED",
      itemType: targetPairType,
      fromTrayCount: 2,
      fromDeskCount: 1,
    });
    assertUniversalMod3AndHistoryInvariants(s);

    for (let step = 0; step < 8; step += 1) {
      s = reduceSession(s, { type: "ELIMINATE_PAIR" }).state;
      assertUniversalMod3AndHistoryInvariants(s);
    }
    expect(s.phase).toBe("CLEARED");

    const replayed = replayActionLog(NINE_TYPE_STRESS_LEVEL, s.actionLog);
    expect(replayed.phase).toBe("CLEARED");
    expect(replayed.trayCapacity).toBe(8);

    const restarted = reduceSession(s, { type: "RESTART" }).state;
    expect(restarted.trayCapacity).toBe(7);
    expect(restarted.expandSlotUsedCount).toBe(0);
    expect(restarted.moveOutUsedCount).toBe(0);
  });

  it("guarantees 100% infallible BOX_FULL Ad Revive even when EXPAND_SLOT=8, MOVE_OUT=1/1, and all 3 hold slots are already full", () => {
    const controller = new PlayController(NINE_TYPE_STRESS_LEVEL);
    const save = createDefaultSaveV4();

    expect(controller.useTool("expandSlot", 100, save).ok).toBe(true);
    const byType = groupBoardIdsByType(controller.getSession());
    const types = [...byType.keys()];
    const firstThree = types.slice(0, 3).map((t) => byType.get(t)?.[0] ?? "");
    controller.restoreReplayedSession(tapSequence(controller.getSession(), firstThree), null);

    expect(controller.useTool("moveOut", 200, save).ok).toBe(true);
    expect(controller.getSession().desk.items.filter((i) => i.zone === "hold")).toHaveLength(3);

    const fillIds = buildEightNonTripletIds(byType, types);
    const fullState = tapSequence(controller.getSession(), fillIds);
    controller.restoreReplayedSession({ ...fullState, history: [] }, null);
    expect(controller.getSession().phase).toBe("BOX_FULL");
    expect(controller.getSession().tray).toHaveLength(8);

    expect(controller.rescueFromBoxFull("COMPLETED")).toBe(true);
    expect(controller.getSession().phase).toBe("PLAYING");
    expect(controller.getSession().tray).toHaveLength(5);
    assertUniversalMod3AndHistoryInvariants(controller.getSession());
  });

  it("maintains universal mod-3 zero-orphan and undo-history invariants across 3000 randomized action steps", () => {
    const rng = new SeededPRNG(20261211);
    const sampleLevels = [
      ...CH1_LEVELS.slice(0, 8),
      ...CH4_LEVELS.slice(0, 8),
      NINE_TYPE_STRESS_LEVEL,
    ];
    let totalVerifiedTransitions = 0;
    for (const lvl of sampleLevels) {
      totalVerifiedTransitions += runFuzzStepsOnLevel(lvl, rng, 180);
    }
    expect(totalVerifiedTransitions).toBeGreaterThan(1500);
  });

  it("enforces pure IAA zero-pay prop rules: ticket first -> rewarded ad on 0 tickets -> zero ad call on 1/1 locked prop", async () => {
    const controller = new PlayController(NINE_TYPE_STRESS_LEVEL);
    let adCallCount = 0;
    let shouldGrantAd = false;
    const requestAd = async () => {
      adCallCount += 1;
      return { granted: shouldGrantAd };
    };

    const baseSave = {
      ...createDefaultSaveV4(),
      coins: 999,
      sugarGems: 88,
      inventory: { undo: 0, shuffle: 0, moveOut: 0, expandSlot: 1, eliminatePair: 0 },
    };

    const r1 = await controller.useToolPureAdOrTicket("expandSlot", 100, baseSave, requestAd);
    expect(r1.ok).toBe(true);
    expect(r1.usedSource).toBe("TICKET");
    expect(r1.nextSave.inventory.expandSlot).toBe(0);
    expect(adCallCount).toBe(0);

    shouldGrantAd = true;
    const r2 = await controller.useToolPureAdOrTicket("expandSlot", 200, r1.nextSave, requestAd);
    expect(r2.reason).toBe("STAGE_LIMIT_REACHED");
    expect(adCallCount).toBe(0);

    shouldGrantAd = false;
    const r3 = await controller.useToolPureAdOrTicket("eliminatePair", 300, r1.nextSave, requestAd);
    expect(r3.reason).toBe("AD_CANCELLED");
    expect(adCallCount).toBe(1);
    expect(controller.getSession().clearedTriplets).toBe(0);

    shouldGrantAd = true;
    const r4 = await controller.useToolPureAdOrTicket("eliminatePair", 400, r1.nextSave, requestAd);
    expect(r4.ok).toBe(true);
    expect(r4.usedSource).toBe("REWARDED_AD");
    expect(adCallCount).toBe(2);
    expect(r4.nextSave.coins).toBe(999);
    expect(r4.nextSave.sugarGems).toBe(88);
  });

  it("settles login offline earnings idempotently with clock-skew immunity, 3h cap, and 2x rewarded ad option", () => {
    const t0 = 1_000_000;
    const save0 = touchSaveActiveTimestamp(createDefaultSaveV4(), t0);
    expect(evaluateLoginOfflineEarnings(save0, t0 - 60_000, CATALOG)).toBeNull();
    expect(evaluateLoginOfflineEarnings(save0, t0 + MIN_OFFLINE_PROMPT_MS - 1, CATALOG)).toBeNull();

    const t10h = t0 + 10 * 60 * 60_000;
    const snap = evaluateLoginOfflineEarnings(save0, t10h, CATALOG);
    expect(snap).not.toBeNull();
    if (!snap) return;
    expect(snap.capped).toBe(true);
    expect(snap.effectiveMinutes).toBe(MAX_IDLE_REVENUE_MINUTES);

    const claim1 = settleLoginOfflineEarnings(save0, snap, t10h + 5_000, 2);
    expect(claim1.ok).toBe(true);
    expect(claim1.coinsGranted).toBe(snap.doubleAdCoins);

    const replayAttack = settleLoginOfflineEarnings(claim1.nextSave, snap, t10h + 6_000, 2);
    expect(replayAttack.ok).toBe(false);
    expect(replayAttack.coinsGranted).toBe(0);
  });

  it("verifies Side Dungeon 5-mission 1-to-1 prop bijection, zero-prop DFS solvability, condition checks, and cycle advancement", () => {
    expect(DUNGEON_MISSIONS).toHaveLength(5);
    expect(new Set(DUNGEON_MISSIONS.map((m) => m.rewardProp))).toEqual(new Set(ALL_PROP_KINDS));

    for (const missionId of ALL_DUNGEON_MISSION_IDS) {
      const level = buildDungeonMissionLevel(missionId, 1);
      const report = solveLevel(level, 25_000);
      expect(report.solvable).toBe(true);
    }

    let save = createDefaultSaveV4();
    expect(
      settleDungeonMissionClear(save, "fresh_rush", {
        phase: "CLEARED",
        maxSlotOccupancy: 7,
        revivesUsed: 0,
        maxComboStreak: 4,
      }).reason,
    ).toBe("CONDITION_FAILED");

    ALL_DUNGEON_MISSION_IDS.forEach((mId, idx) => {
      save = claimOneDungeonMissionAndVerify(save, mId, idx === ALL_DUNGEON_MISSION_IDS.length - 1);
    });

    expect(resolveDungeonProgress(save)).toEqual({ cycle: 2, claimedMissions: [] });
    const parsed = parseEnvelope(wrapSaveEnvelope(save, 9));
    expect(parsed?.save.dungeonProgress).toEqual({ cycle: 2, claimedMissions: [] });
    expect(parsed?.save.inventory.expandSlot).toBe(2);
    expect(parsed?.save.inventory.eliminatePair).toBe(2);
  });
});
