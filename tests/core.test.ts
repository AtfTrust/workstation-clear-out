import { describe, expect, it } from "vitest";
import facilitiesJson from "../assets/configs/facilities.json";
import {
  ALL_SHAPE_MASK_IDS,
  type AsciiLevelConfig,
  CORE_ITEM_IDS,
  type FacilitiesCatalog,
} from "../src/configs/types";
import { buildConstructiveLevel } from "../src/core/constructive-builder";
import { buildFallbackDailyConfig, generateDailyDesk, hashIsoDateSeed } from "../src/core/daily";
import { countAllWaveItems, parseAsciiLevel } from "../src/core/level-parser";
import { SeededPRNG } from "../src/core/prng/seeded-prng";
import {
  decrementNappingDucks,
  evaluateItemPick,
  findSmartHintItemIds,
  shufflePlayfieldItems,
} from "../src/core/rules";
import {
  LEGACY_V1_SAVE_KEY,
  LEGACY_V2_SLOT_A_KEY,
  LEGACY_V2_SLOT_B_KEY,
  SAVE_SLOT_A_KEY,
  SAVE_SLOT_B_KEY,
  computeChecksum,
  createDefaultSaveV4,
  migrateLegacyV2OrV1ToSaveV4,
  parseEnvelope,
  resolveDualSlotLoad,
  wrapSaveEnvelope,
} from "../src/core/save";
import {
  createInitialSession,
  exportSessionTelemetry,
  getEffectiveTrayCapacity,
  isSessionBusy,
  reduceSession,
  replayActionLog,
} from "../src/core/session-reducer";
import { auditLevelDifficulty, simulateBotWinStats, solveLevel } from "../src/core/solver";
import {
  CHAPTER_TITLES,
  applyStageVictoryToSave,
  claimDailyCheckIn,
  claimDailyTask,
  claimShopPassiveRevenue,
  computePendingShopRevenue,
  computeShopCoinsPerMinute,
  computeTeashopStars,
  consumePropFromSave,
  ensureShopRevenueAnchor,
  formatCompactCurrency,
  getFacilityUpgradeCost,
  getStageProgressForIndex,
  grantPropToSave,
  isAnyDailyTaskClaimable,
  isDailyCheckInClaimable,
  purchasePropWithCurrency,
  recordDailyTaskDelta,
  resolveDailyTaskState,
  unlockOrToggleDecor,
  upgradeFacilitySegment,
} from "../src/core/teashop-meta";
import { insertIntoTray, landSlotInTray } from "../src/core/tray/tray-machine";

const CATALOG: FacilitiesCatalog = facilitiesJson as unknown as FacilitiesCatalog;

const EIGHT_DISTINCT_LEVEL: AsciiLevelConfig = {
  id: "test-rapid-8",
  index: 2,
  chapter: 1,
  stageNumber: 3,
  title: "八连点锁槽",
  adProtected: false,
  cols: 4,
  rows: 6,
  layers: [["A B C D", "E F G H", "A B C D", "E F G H", "A B C D", "E F G H"]],
  legend: {
    A: "cloud_milktea",
    B: "warm_bento",
    C: "gulu_water",
    D: "star_cake",
    E: "crisp_snack",
    F: "duck_badge",
    G: "pearl_latte",
    H: "lemon_tea",
  },
  difficultyBand: { minBotWinRate: 0.1, maxBotWinRate: 1 },
};

const DUCK_AND_LID_LEVEL: AsciiLevelConfig = {
  id: "test-duck-lid",
  index: 4,
  chapter: 4,
  stageNumber: 5,
  title: "甜梦小白鸭",
  adProtected: false,
  cols: 3,
  rows: 3,
  layers: [
    ["A A .", ". B? .", "B . B"],
    ["A .", ". Z1"],
  ],
  sideStackCount: 3,
  sideStacks: {
    left: ["A", "A", "A"],
    right: ["B", "B", "B"],
  },
  legend: { A: "cloud_milktea", B: "warm_bento" },
  difficultyBand: { minBotWinRate: 0.1, maxBotWinRate: 1 },
};

describe("Gate 9 · v4.0 Cloud Duck Teashop Core Engine, Concurrency Locks & Meta", () => {
  it("produces deterministic SeededPRNG sequences and guards edge cases", () => {
    const a = new SeededPRNG(20261210);
    const b = new SeededPRNG(20261210);
    expect(a.nextInt(1, 10_000)).toBe(b.nextInt(1, 10_000));
    expect(a.shuffle([1, 2, 3, 4, 5])).toEqual(b.shuffle([1, 2, 3, 4, 5]));
    const zero = new SeededPRNG(0);
    expect(zero.nextInt(5, 5)).toBe(5);
    expect(() => zero.pick([])).toThrow();
  });

  it("enforces 8-tap in-flight lock, real-time flying color grouping, and two-phase batch clear", () => {
    let s = createInitialSession(EIGHT_DISTINCT_LEVEL);
    const eightDistinctIds = [
      "item_0_0_0", // A1
      "item_0_2_0", // B1
      "item_0_0_4", // A2 (groups right after flying A1!)
      "item_0_4_0", // C1
      "item_0_6_0", // D1
      "item_0_0_8", // A3 (3rd flying A - must NOT clear before landing!)
      "item_0_0_2", // E1 -> 7th slot in flight!
      "item_0_2_2", // F1 -> 8th tap MUST reject!
    ];

    for (const id of eightDistinctIds.slice(0, 7)) {
      s = reduceSession(s, { type: "TAP_ITEM", itemId: id, twoPhase: true }).state;
    }

    expect(s.tray.length).toBe(7);
    expect(s.maxSlotOccupancy).toBe(7);
    expect(s.clearingBatch).toBeNull();
    expect(s.tray.slice(0, 3).map((slot) => slot.itemType)).toEqual([
      "cloud_milktea",
      "cloud_milktea",
      "cloud_milktea",
    ]);

    // 8th rapid tap while 7 are in flight is locked out
    const eighth = reduceSession(s, {
      type: "TAP_ITEM",
      itemId: eightDistinctIds[7] ?? "item_0_2_2",
      twoPhase: true,
    });
    expect(eighth.events).toEqual([{ type: "SLOT_LOCKED_FULL", itemId: "item_0_2_2" }]);
    expect(eighth.state.tray.length).toBe(7);
    expect(eighth.state.desk.items.some((i) => i.id === "item_0_2_2")).toBe(true);

    // Race lock rejects UNDO / SHUFFLE / MOVE_OUT while tiles are flying
    expect(reduceSession(s, { type: "UNDO" }).events).toEqual([
      { type: "TOOL_BUSY", tool: "undo" },
    ]);
    expect(reduceSession(s, { type: "SHUFFLE" }).events).toEqual([
      { type: "TOOL_BUSY", tool: "shuffle" },
    ]);
    expect(reduceSession(s, { type: "MOVE_OUT" }).events).toEqual([
      { type: "TOOL_BUSY", tool: "moveOut" },
    ]);

    // Land 2 A's -> not cleared yet; land 3rd A -> starts clearingBatch!
    s = reduceSession(s, { type: "LAND_ITEM", itemId: "item_0_0_0" }).state;
    s = reduceSession(s, { type: "LAND_ITEM", itemId: "item_0_0_4" }).state;
    expect(s.clearingBatch).toBeNull();

    const landThird = reduceSession(s, { type: "LAND_ITEM", itemId: "item_0_0_8" });
    s = landThird.state;
    expect(landThird.events.some((e) => e.type === "CLEAR_BATCH_STARTED")).toBe(true);
    expect(s.clearingBatch?.itemType).toBe("cloud_milktea");
    expect(s.tray.length).toBe(4);
    expect(isSessionBusy(s)).toBe(true);

    // Race lock also rejects tools during 340ms clearingBatch animation
    expect(reduceSession(s, { type: "MOVE_OUT" }).events).toEqual([
      { type: "TOOL_BUSY", tool: "moveOut" },
    ]);

    // Land remaining 4 flying tiles and finish clear
    for (const id of ["item_0_2_0", "item_0_4_0", "item_0_6_0", "item_0_0_2"]) {
      s = reduceSession(s, { type: "LAND_ITEM", itemId: id }).state;
    }
    const finished = reduceSession(s, { type: "FINISH_CLEAR" });
    s = finished.state;
    expect(s.clearingBatch).toBeNull();
    expect(s.clearedTriplets).toBe(1);
    expect(isSessionBusy(s)).toBe(false);
    expect(finished.events.some((e) => e.type === "CLUTCH_RESCUE")).toBe(true);
  });

  it("centers MOVE_OUT 1/2/3 tiles at x = 119 + i*52 + (3-count)*26 and preserves remaining undo history", () => {
    // 1 tile move-out -> x = [171]
    let s1 = createInitialSession(EIGHT_DISTINCT_LEVEL);
    s1 = reduceSession(s1, { type: "TAP_ITEM", itemId: "item_0_0_0" }).state;
    const out1 = reduceSession(s1, { type: "MOVE_OUT", useFreeQuota: true });
    expect(out1.state.freeMoveOutsRemaining).toBe(0);
    expect(out1.state.desk.items.filter((i) => i.zone === "hold").map((i) => i.x)).toEqual([171]);
    expect(out1.state.history.length).toBe(0);
    expect(reduceSession(out1.state, { type: "MOVE_OUT", useFreeQuota: true }).events).toEqual([]);

    // 2 tile move-out -> x = [145, 197]
    let s2 = createInitialSession(EIGHT_DISTINCT_LEVEL);
    s2 = reduceSession(s2, { type: "TAP_ITEM", itemId: "item_0_0_0" }).state;
    s2 = reduceSession(s2, { type: "TAP_ITEM", itemId: "item_0_2_0" }).state;
    const out2 = reduceSession(s2, { type: "MOVE_OUT" });
    expect(out2.state.desk.items.filter((i) => i.zone === "hold").map((i) => i.x)).toEqual([
      145, 197,
    ]);

    // 4 tiles in tray -> MOVE_OUT moves first 3 to [119, 171, 223], leaves 4th undoable!
    let s3 = createInitialSession(EIGHT_DISTINCT_LEVEL);
    for (const id of ["item_0_0_0", "item_0_2_0", "item_0_4_0", "item_0_6_0"]) {
      s3 = reduceSession(s3, { type: "TAP_ITEM", itemId: id }).state;
    }
    s3 = reduceSession(s3, { type: "MOVE_OUT" }).state;
    const holdItems = s3.desk.items.filter((i) => i.zone === "hold");
    expect(holdItems.map((i) => i.x)).toEqual([119, 171, 223]);
    expect(s3.tray.map((t) => t.itemId)).toEqual(["item_0_6_0"]);
    expect(s3.history.map((h) => h.itemId)).toEqual(["item_0_6_0"]);

    // Second MOVE_OUT rejected while hold is occupied
    expect(reduceSession(s3, { type: "MOVE_OUT" }).events).toEqual([]);

    // UNDO returns the 4th tile to board without touching the 3 hold tiles
    s3 = reduceSession(s3, { type: "UNDO", useFreeQuota: true }).state;
    expect(s3.tray.length).toBe(0);
    expect(s3.desk.items.filter((i) => i.zone === "hold").length).toBe(3);

    // Pick a hold tile and UNDO it back into hold
    s3 = reduceSession(s3, { type: "TAP_ITEM", itemId: "item_0_2_0" }).state;
    s3 = reduceSession(s3, { type: "UNDO" }).state;
    expect(s3.desk.items.filter((i) => i.zone === "hold").length).toBe(3);
  });

  it("evaluates 3-zone rules (board + LIFO side stacks + hold), stacked bentos, cream lids, and napping_duck", () => {
    const desk = parseAsciiLevel(DUCK_AND_LID_LEVEL);
    expect(desk.items.length).toBe(12);
    expect(evaluateItemPick(desk, "stack_L_2").canPick).toBe(true);
    expect(evaluateItemPick(desk, "stack_L_1").canPick).toBe(false);
    expect(evaluateItemPick(desk, "stack_R_2").canPick).toBe(true);
    expect(evaluateItemPick(desk, "stack_R_0").canPick).toBe(false);
    expect(evaluateItemPick(desk, "missing_id").canPick).toBe(false);

    let s = createInitialSession(DUCK_AND_LID_LEVEL);
    s = reduceSession(s, { type: "TAP_ITEM", itemId: "item_1_1_1" }).state;
    s = reduceSession(s, { type: "TAP_ITEM", itemId: "item_0_0_0" }).state;
    const woke = reduceSession(s, { type: "TAP_ITEM", itemId: "item_0_2_0" });
    expect(woke.events.some((e) => e.type === "DUCK_WOKE")).toBe(true);
    expect(woke.events.some((e) => e.type === "STICKY_PEELED")).toBe(true);
    expect(decrementNappingDucks(woke.state.desk).wokenDuckIds).toEqual([]);

    const bentoStackCfg: AsciiLevelConfig = {
      id: "test-bento-stack",
      index: 1,
      chapter: 3,
      stageNumber: 2,
      title: "叠放便当盒",
      adProtected: false,
      cols: 3,
      rows: 3,
      layers: [["A+B+A B B", "A . .", ". . ."]],
      legend: { A: "warm_bento", B: "rice_ball" },
      difficultyBand: { minBotWinRate: 0.1, maxBotWinRate: 1 },
    };
    let bs = createInitialSession(bentoStackCfg);
    expect(evaluateItemPick(bs.desk, "item_0_0_0_f2").canPick).toBe(true);
    expect(evaluateItemPick(bs.desk, "item_0_0_0_f1").canPick).toBe(false);
    bs = reduceSession(bs, { type: "TAP_ITEM", itemId: "item_0_0_0_f2" }).state;
    expect(bs.floatingIds.has("item_0_0_0_f1")).toBe(true);
  });

  it("handles BOX_FULL rescue (MOVE_OUT & REWIND_THREE), multi-wave Boss clear, replay, and telemetry", () => {
    let s = createInitialSession(EIGHT_DISTINCT_LEVEL, 120_000);
    const sevenNonMatching = [
      "item_0_0_0",
      "item_0_2_0",
      "item_0_4_0",
      "item_0_6_0",
      "item_0_0_2",
      "item_0_2_2",
      "item_0_4_2",
    ];
    for (const id of sevenNonMatching) {
      s = reduceSession(s, { type: "TAP_ITEM", itemId: id }).state;
    }
    expect(s.phase).toBe("BOX_FULL");
    expect(getEffectiveTrayCapacity(s)).toBe(7);

    // Rescue via REWIND_THREE
    const rewound = reduceSession(s, { type: "REWIND_THREE", source: "COMPLETED" }).state;
    expect(rewound.phase).toBe("PLAYING");
    expect(rewound.revivesUsed).toBe(1);
    expect(rewound.tray.length).toBe(4);

    // Also verify BOX_FULL rescue via MOVE_OUT + actionLog replay
    const rescuedByMove = reduceSession(s, { type: "MOVE_OUT" }).state;
    expect(rescuedByMove.phase).toBe("PLAYING");
    expect(rescuedByMove.revivesUsed).toBe(1);
    expect(rescuedByMove.tray.length).toBe(4);

    let tracked = reduceSession(rescuedByMove, { type: "SHUFFLE", useFreeQuota: true }).state;
    tracked = reduceSession(tracked, { type: "GRANT_AD_UNDOS", source: "COMPLETED" }).state;
    tracked = reduceSession(tracked, { type: "GRANT_AD_SHUFFLE", source: "COMPLETED" }).state;
    tracked = reduceSession(tracked, {
      type: "GRANT_AD_MOVE_OUT",
      source: "NO_FILL_FREE_FALLBACK",
    }).state;
    tracked = reduceSession(tracked, { type: "TICK_ELAPSED", deltaMs: 70_000 }).state;

    const telemetry = exportSessionTelemetry(tracked);
    expect(telemetry.threeMinActiveReached).toBe(true);
    expect(telemetry.maxSlotOccupancy).toBe(7);
    expect(telemetry.reviveCount).toBe(1);

    const replayed = replayActionLog(EIGHT_DISTINCT_LEVEL, [...tracked.actionLog, "UNKNOWN"]);
    expect(replayed.tray).toEqual(tracked.tray);
    expect(replayed.freeMoveOutsRemaining).toBe(tracked.freeMoveOutsRemaining);
    expect(reduceSession(tracked, { type: "RESTART" }).state.tray.length).toBe(0);

    // Multi-wave Boss transition -> CLEARED
    const bossCfg: AsciiLevelConfig = {
      id: "boss-2wave",
      index: 15,
      chapter: 1,
      stageNumber: 16,
      title: "茶铺满堂彩",
      adProtected: false,
      isBoss: true,
      cols: 3,
      rows: 2,
      layers: [["A A A", "B B B"]],
      legend: { A: "cloud_milktea", B: "pearl_latte" },
      extraWaves: [
        {
          layers: [["A A A", ". . ."]],
          legend: { A: "cloud_milktea" },
        },
      ],
      difficultyBand: { minBotWinRate: 0.1, maxBotWinRate: 1 },
    };
    expect(countAllWaveItems(bossCfg)).toBe(9);
    let bs = createInitialSession(bossCfg);
    for (const item of bs.desk.items) {
      bs = reduceSession(bs, { type: "TAP_ITEM", itemId: item.id }).state;
    }
    expect(bs.waveIndex).toBe(1);
    for (const item of bs.desk.items) {
      bs = reduceSession(bs, { type: "TAP_ITEM", itemId: item.id }).state;
    }
    expect(bs.phase).toBe("CLEARED");
  });

  it("validates 6-shelf 5-segment upgrades -> new item unlock, decors, check-in, tasks, and stars", () => {
    expect(formatCompactCurrency(980)).toBe("980");
    expect(formatCompactCurrency(1500)).toBe("1.5K");
    expect(formatCompactCurrency(12_500)).toBe("12.5K");
    expect(formatCompactCurrency(1_500_000)).toBe("1.5M");

    // Verify exact prototype preview costs: 1.5K, 980, 690
    const teabarCfg = CATALOG.facilities.find((f) => f.id === "teabar");
    const bentoCfg = CATALOG.facilities.find((f) => f.id === "bento");
    const waterCfg = CATALOG.facilities.find((f) => f.id === "water");
    if (!teabarCfg || !bentoCfg || !waterCfg) throw new Error("Missing facility configs");

    expect(
      formatCompactCurrency(getFacilityUpgradeCost(teabarCfg, { level: 12, segmentsLit: 4 })),
    ).toBe("1.5K");
    expect(
      formatCompactCurrency(getFacilityUpgradeCost(bentoCfg, { level: 9, segmentsLit: 3 })),
    ).toBe("980");
    expect(
      formatCompactCurrency(getFacilityUpgradeCost(waterCfg, { level: 5, segmentsLit: 2 })),
    ).toBe("690");

    // Upgrade teabar 5 segments -> advances level, grants sugarGems, unlocks pearl_latte!
    let save = { ...createDefaultSaveV4(), coins: 5000 };
    for (let seg = 1; seg <= 4; seg += 1) {
      const step = upgradeFacilitySegment(save, "teabar", CATALOG);
      expect(step.ok).toBe(true);
      expect(step.leveledUp).toBe(false);
      expect(step.triggeredUnlockItemId).toBeNull();
      save = step.nextSave;
    }
    const fifth = upgradeFacilitySegment(save, "teabar", CATALOG);
    expect(fifth.ok).toBe(true);
    expect(fifth.leveledUp).toBe(true);
    expect(fifth.triggeredUnlockItemId).toBe("pearl_latte");
    expect(fifth.sugarGemsGranted).toBe(20);
    expect(fifth.nextSave.facilities.teabar).toEqual({ level: 2, segmentsLit: 0 });
    expect(fifth.nextSave.shopLevel).toBe(2);
    expect(fifth.nextSave.unlockedItems.includes("pearl_latte")).toBe(true);
    save = fifth.nextSave;

    expect(upgradeFacilitySegment({ ...save, coins: 0 }, "teabar", CATALOG).reason).toBe(
      "INSUFFICIENT_COINS",
    );
    const maxedSave = {
      ...save,
      facilities: { ...save.facilities, teabar: { level: 20, segmentsLit: 5 as const } },
    };
    expect(upgradeFacilitySegment(maxedSave, "teabar", CATALOG).reason).toBe("MAX_LEVEL");

    // Decors: toggle equipped default, unlock new decor, reject insufficient
    const toggled = unlockOrToggleDecor(save, "mint_awning", CATALOG);
    expect(toggled.action).toBe("unequipped");
    const reEquipped = unlockOrToggleDecor(toggled.nextSave, "mint_awning", CATALOG);
    expect(reEquipped.action).toBe("equipped");
    const unlockedDecor = unlockOrToggleDecor(reEquipped.nextSave, "daisy_planter", CATALOG);
    expect(unlockedDecor.action).toBe("unlocked");
    expect(unlockOrToggleDecor({ ...save, sugarGems: 0 }, "pond_float", CATALOG).action).toBe(
      "insufficient",
    );

    // 7-day check-in & daily tasks & dual-currency prop shop
    const ci1 = claimDailyCheckIn(unlockedDecor.nextSave, "2026-12-10");
    expect(ci1.ok).toBe(true);
    expect(claimDailyCheckIn(ci1.nextSave, "2026-12-10").ok).toBe(false);
    const ci3 = claimDailyCheckIn({ ...ci1.nextSave, checkInDay: 2 }, "2026-12-11");
    expect(ci3.propGranted).toBe("undo");

    const task1 = claimDailyTask(ci3.nextSave, "clear_1_stage", "2026-12-11");
    expect(task1.ok).toBe(true);
    expect(claimDailyTask(task1.nextSave, "clear_1_stage", "2026-12-11").ok).toBe(false);

    const boughtCoin = purchasePropWithCurrency(task1.nextSave, "moveOut", "coins");
    expect(boughtCoin.ok).toBe(true);
    const boughtGem = purchasePropWithCurrency(boughtCoin.nextSave, "shuffle", "sugarGems");
    expect(boughtGem.ok).toBe(true);
    expect(purchasePropWithCurrency({ ...save, coins: 1 }, "undo", "coins").ok).toBe(false);
    expect(purchasePropWithCurrency({ ...save, sugarGems: 1 }, "undo", "sugarGems").ok).toBe(false);

    const consumed = consumePropFromSave(boughtGem.nextSave, "moveOut");
    expect(consumed.ok).toBe(true);
    expect(
      consumePropFromSave(
        {
          ...save,
          inventory: { undo: 0, shuffle: 0, moveOut: 0, expandSlot: 0, eliminatePair: 0 },
        },
        "moveOut",
      ).ok,
    ).toBe(false);
    expect(grantPropToSave(save, "moveOut", 2).inventory.moveOut).toBe(save.inventory.moveOut + 2);

    // Stars & stage settlement
    expect(computeTeashopStars(0, 4)).toBe(3);
    expect(computeTeashopStars(0, 6)).toBe(2);
    expect(computeTeashopStars(1, 3)).toBe(1);

    const vic1 = applyStageVictoryToSave(save, {
      clearedLevel: EIGHT_DISTINCT_LEVEL,
      stepsUsed: 24,
      maxSlotOccupancy: 4,
      revivesUsed: 0,
      catalog: CATALOG,
    });
    expect(vic1.starsEarned).toBe(3);
    expect(vic1.firstClear).toBe(true);
    const vicRepeat = applyStageVictoryToSave(vic1.nextSave, {
      clearedLevel: EIGHT_DISTINCT_LEVEL,
      stepsUsed: 24,
      maxSlotOccupancy: 6,
    });
    expect(vicRepeat.firstClear).toBe(false);

    const dailyVic = applyStageVictoryToSave(vicRepeat.nextSave, {
      clearedLevel: EIGHT_DISTINCT_LEVEL,
      dailyDate: "2026-12-10",
      stepsUsed: 72,
    });
    expect(dailyVic.nextSave.dailyBestStepsByDate["2026-12-10"]).toBe(72);
    const dailyRepeat = applyStageVictoryToSave(dailyVic.nextSave, {
      clearedLevel: EIGHT_DISTINCT_LEVEL,
      dailyDate: "2026-12-10",
      stepsUsed: 69,
    });
    expect(dailyRepeat.nextSave.dailyBestStepsByDate["2026-12-10"]).toBe(69);

    expect(getStageProgressForIndex([EIGHT_DISTINCT_LEVEL], 0, 1).chapterTitle).toBe(
      CHAPTER_TITLES[1],
    );
    expect(getStageProgressForIndex([], 0).totalStages).toBe(80);
  });

  it("persists dual-slot SaveV4 envelopes and migrates legacy SaveV2 & SaveV1 cleanly", () => {
    expect(SAVE_SLOT_A_KEY).toBe("wco_save_v4_a");
    expect(SAVE_SLOT_B_KEY).toBe("wco_save_v4_b");
    expect(LEGACY_V2_SLOT_A_KEY).toBe("wco_save_v2_a");
    expect(LEGACY_V2_SLOT_B_KEY).toBe("wco_save_v2_b");
    expect(LEGACY_V1_SAVE_KEY).toBe("wco_save_v1");

    const base = createDefaultSaveV4();
    const envA = wrapSaveEnvelope({ ...base, coins: 1200 }, 3);
    const envB = wrapSaveEnvelope({ ...base, coins: 1850 }, 8);
    expect(resolveDualSlotLoad(envA, envB).seq).toBe(8);
    expect(resolveDualSlotLoad(envA, "{corrupt").save.coins).toBe(1200);
    expect(parseEnvelope('{"seq":1,"checksum":999,"payloadJson":"{}"}')).toBeNull();

    // Legacy SaveV2 envelope migration -> SaveV4
    const v2Payload = JSON.stringify({
      schemaVersion: 2,
      unlockedLevelIndex: 12,
      completedLevelIds: ["stage-001", "stage-002"],
      bestStarsByLevel: { "stage-001": 3 },
      coins: 1400,
      workstationTier: 3,
      inventory: { undo: 4, shuffle: 2, magnet: 2, expand: 1 },
      dailyBestStepsByDate: { "2026-12-01": 66 },
    });
    const v2Env = JSON.stringify({
      seq: 5,
      checksum: computeChecksum(v2Payload),
      payloadJson: v2Payload,
    });
    const migratedFromV2 = resolveDualSlotLoad("", "", v2Env, "");
    expect(migratedFromV2.seq).toBe(1);
    expect(migratedFromV2.save.schemaVersion).toBe(4);
    expect(migratedFromV2.save.unlockedLevelIndex).toBe(12);
    expect(migratedFromV2.save.inventory.moveOut).toBe(3);
    expect(migratedFromV2.save.shopLevel).toBeGreaterThan(1);

    // Legacy SaveV1 raw JSON migration -> SaveV4
    const v1Raw = JSON.stringify({
      schemaVersion: 1,
      highestUnlockedLevel: 11,
      soundEnabled: false,
      vibrationEnabled: false,
      cumulativeActiveMs: 45_000,
    });
    const migratedFromV1 = resolveDualSlotLoad("", "", "", "", v1Raw);
    expect(migratedFromV1.save.unlockedLevelIndex).toBe(10);
    expect(migratedFromV1.save.soundEnabled).toBe(false);
    expect(migrateLegacyV2OrV1ToSaveV4("", "", "{bad")).toBeNull();
  });

  it("constructs Stage 18 72-tile benchmark and 72-tile daily desk", () => {
    const stage18 = buildConstructiveLevel({
      id: "stage-018",
      index: 17,
      chapter: 2,
      stageNumber: 18,
      title: "招牌云朵茶",
      adProtected: false,
      exactPyramid: true,
      cols: 6,
      rows: 5,
      layerCount: 3,
      triplets: 24,
      sideStackCount: 5,
      typeCount: 6,
      fixedItemPool: CORE_ITEM_IDS,
      obstacles: [],
      stickyCount: 0,
      interleaveWidth: 3,
      chainDepthBias: 0.72,
      seed: 1818,
    });
    if (!stage18) throw new Error("Failed to build stage-018");
    const parsed18 = parseAsciiLevel(stage18);
    expect(parsed18.items.length).toBe(72);
    expect(parsed18.items.filter((i) => i.zone === "board").length).toBe(62);
    expect(parsed18.items.filter((i) => i.zone === "stack").length).toBe(10);
    expect(solveLevel(stage18).solvable).toBe(true);

    const daily = generateDailyDesk("2026-12-10");
    expect(daily.optimalSteps).toBe(72);
    expect(solveLevel(daily.config).solvable).toBe(true);
  });

  it("constructs and audits all 6 irregular tea-shop masks", () => {
    for (const [idx, shape] of ALL_SHAPE_MASK_IDS.entries()) {
      const built = buildConstructiveLevel({
        id: `mask-${shape}`,
        index: idx,
        chapter: 3,
        stageNumber: idx + 1,
        title: "茶点拼盘",
        adProtected: false,
        shapeMask: shape,
        cols: 6,
        rows: 5,
        layerCount: 3,
        triplets: 12,
        sideStackCount: idx % 3,
        typeCount: 6,
        preferredCategories: ["drink", "dessert"],
        obstacles: ["Z2"],
        stickyCount: 2,
        folderCount: 1,
        interleaveWidth: (idx % 4) + 1,
        mixRatio: 0.65,
        chainDepthBias: 0.65,
        seed: 301 + idx * 41,
      });
      expect(built).not.toBeNull();
      if (built) {
        expect(auditLevelDifficulty(built, 12).solvable).toBe(true);
        expect(simulateBotWinStats(built, 8).totalItems).toBe(36);
      }
    }
  });

  it("verifies fallback side-stack synthesis, smart hints, and parser validation errors", () => {
    const obsDesk = parseAsciiLevel({
      id: "obs-fallback-stacks",
      index: 0,
      chapter: 1,
      stageNumber: 1,
      title: "托盘架测试",
      adProtected: true,
      cols: 3,
      rows: 3,
      sideStackCount: 3,
      layers: [
        ["A . .", ". . .", "A A ."],
        ["# @", ". ."],
      ],
      legend: { A: "cloud_milktea" },
      difficultyBand: { minBotWinRate: 0, maxBotWinRate: 1 },
    });
    expect(obsDesk.items.length).toBe(9);
    expect(
      shufflePlayfieldItems({ ...obsDesk, items: obsDesk.items.slice(0, 1) }, 7).items.length,
    ).toBe(1);
    expect(
      findSmartHintItemIds(obsDesk, new Set(["stack_L_2"]), ["cloud_milktea", "cloud_milktea"]),
    ).toEqual(["stack_L_2"]);
    expect(
      findSmartHintItemIds(obsDesk, new Set(["stack_L_2", "stack_R_2"]), ["cloud_milktea"]),
    ).toEqual(["stack_L_2", "stack_R_2"]);
    expect(findSmartHintItemIds(obsDesk, new Set(["stack_L_2"]), ["warm_bento"])).toEqual([
      "stack_L_2",
    ]);
    expect(findSmartHintItemIds(obsDesk, new Set(), [])).toEqual([]);
    expect(landSlotInTray([], "missing").landedSlotIndex).toBe(-1);
    expect(insertIntoTray([], { itemId: "x", itemType: "cloud_milktea" }).slots.length).toBe(1);

    expect(() => parseAsciiLevel({ ...EIGHT_DISTINCT_LEVEL, layers: [] })).toThrow();
    expect(() => parseAsciiLevel({ ...EIGHT_DISTINCT_LEVEL, rows: 99 })).toThrow();
    expect(() => parseAsciiLevel({ ...EIGHT_DISTINCT_LEVEL, cols: 99 })).toThrow();
    expect(() =>
      parseAsciiLevel({
        ...EIGHT_DISTINCT_LEVEL,
        cols: 2,
        rows: 1,
        layers: [["A A"]],
      }),
    ).toThrow();
    expect(() => parseAsciiLevel(EIGHT_DISTINCT_LEVEL, 3)).toThrow();
  });

  it("covers remaining defensive branches across tray, save sanitization, reducer chains, and parser", () => {
    // 1. Direct tray-machine full rejection
    const fullSlots = Array.from({ length: 7 }, (_, idx) => ({
      itemId: `t_${idx}`,
      itemType: "cloud_milktea" as const,
      flightState: "landed" as const,
    }));
    expect(insertIntoTray(fullSlots, { itemId: "t_8", itemType: "warm_bento" }).rejectedFull).toBe(
      true,
    );

    // 2. Blocked tap, category combo streak, chained clear batch, quota guards, fallback rewind
    let blockedSession = createInitialSession(DUCK_AND_LID_LEVEL);
    expect(
      reduceSession(blockedSession, { type: "TAP_ITEM", itemId: "stack_L_0" }).events[0]?.type,
    ).toBe("ITEM_BLOCKED");
    expect(reduceSession(blockedSession, { type: "TAP_ITEM", itemId: "nope" }).events).toEqual([]);
    expect(reduceSession(blockedSession, { type: "LAND_ITEM", itemId: "nope" }).events).toEqual([]);
    expect(reduceSession(blockedSession, { type: "FINISH_CLEAR" }).events).toEqual([]);

    // Category combo bonus (2 drink triplets: cloud_milktea + gulu_water) & quota exhaustion
    let comboS = createInitialSession(EIGHT_DISTINCT_LEVEL);
    comboS = reduceSession(comboS, { type: "TAP_ITEM", itemId: "item_0_0_0" }).state;
    comboS = reduceSession(comboS, { type: "TAP_ITEM", itemId: "item_0_0_4" }).state;
    comboS = reduceSession(comboS, { type: "TAP_ITEM", itemId: "item_0_0_8" }).state;
    comboS = reduceSession(comboS, { type: "TAP_ITEM", itemId: "item_0_4_0" }).state;
    comboS = reduceSession(comboS, { type: "TAP_ITEM", itemId: "item_0_4_4" }).state;
    const catBonusOut = reduceSession(comboS, { type: "TAP_ITEM", itemId: "item_0_4_8" });
    expect(catBonusOut.events.some((e) => e.type === "CATEGORY_COMBO_BONUS")).toBe(true);

    // Chained 2nd triplet during active clearingBatch
    let chainS = createInitialSession(EIGHT_DISTINCT_LEVEL);
    const sixTwoTriplets = [
      "item_0_0_0",
      "item_0_0_4",
      "item_0_0_8",
      "item_0_2_0",
      "item_0_2_4",
      "item_0_2_8",
    ];
    for (const id of sixTwoTriplets) {
      chainS = reduceSession(chainS, { type: "TAP_ITEM", itemId: id, twoPhase: true }).state;
    }
    for (const id of sixTwoTriplets) {
      chainS = reduceSession(chainS, { type: "LAND_ITEM", itemId: id }).state;
    }
    expect(chainS.clearingBatch?.itemType).toBe("cloud_milktea");
    chainS = reduceSession(chainS, { type: "FINISH_CLEAR" }).state;
    expect(chainS.clearingBatch?.itemType).toBe("warm_bento");
    chainS = reduceSession(chainS, { type: "FINISH_CLEAR" }).state;
    expect(chainS.clearingBatch).toBeNull();

    // Rewind fallback when history is empty & quota guards
    const noHist = {
      ...comboS,
      tray: fullSlots.slice(0, 2),
      history: [],
      freeUndosRemaining: 0,
      freeShufflesRemaining: 0,
    };
    expect(reduceSession(noHist, { type: "UNDO", useFreeQuota: true }).events).toEqual([]);
    expect(reduceSession(noHist, { type: "SHUFFLE", useFreeQuota: true }).events).toEqual([]);
    expect(
      reduceSession(noHist, { type: "REWIND_THREE", source: "NO_FILL_FREE_FALLBACK" }).events[0]
        ?.type,
    ).toBe("REWIND_APPLIED");
    blockedSession = { ...blockedSession, phase: "CLEARED" };
    expect(
      reduceSession(blockedSession, { type: "TICK_ELAPSED", deltaMs: 500 }).state.elapsedMs,
    ).toBe(0);

    // 3. SaveV4 malformed object sanitization & dual legacy V2 comparison
    const malformedPayload = JSON.stringify({
      schemaVersion: 4,
      unlockedLevelIndex: "bad",
      completedLevelIds: ["stage-001", 99],
      bestStarsByLevel: null,
      dailyBestStepsByDate: { "2026-12-01": 50, bad: -2 },
      taskClaimsByDate: { "2026-12-01": ["clear_1_stage", 42] },
      facilities: null,
      inventory: null,
      decorIds: ["mint_awning", "invalid_decor"],
      equippedDecorIds: ["mint_awning"],
      activeSession: { levelId: "stage-001", dailyDate: null, actionLog: ["TAP:a", 7] },
    });
    const malformedEnv = JSON.stringify({
      seq: 11,
      checksum: computeChecksum(malformedPayload),
      payloadJson: malformedPayload,
    });
    expect(resolveDualSlotLoad("", malformedEnv).seq).toBe(11);
    expect(
      resolveDualSlotLoad(
        wrapSaveEnvelope(createDefaultSaveV4(), 9),
        wrapSaveEnvelope(createDefaultSaveV4(), 4),
      ).seq,
    ).toBe(9);
    const rawV2A = JSON.stringify({ schemaVersion: 2, unlockedLevelIndex: 4 });
    const rawV2B = JSON.stringify({ schemaVersion: 3, unlockedLevelIndex: 8 });
    expect(migrateLegacyV2OrV1ToSaveV4(rawV2A, rawV2B)?.unlockedLevelIndex).toBe(4);
    expect(migrateLegacyV2OrV1ToSaveV4("", rawV2B)?.unlockedLevelIndex).toBe(8);

    // 4. Meta edge branches: maxLevel cap, already-unlocked item, Boss settlement, parser errors
    const nearCapSave = {
      ...createDefaultSaveV4(),
      coins: 99_999,
      unlockedItems: [...createDefaultSaveV4().unlockedItems, "pearl_latte" as const],
      facilities: {
        ...createDefaultSaveV4().facilities,
        teabar: { level: 19, segmentsLit: 4 as const },
      },
    };
    const capped = upgradeFacilitySegment(nearCapSave, "teabar", CATALOG);
    expect(capped.nextSave.facilities.teabar).toEqual({ level: 20, segmentsLit: 5 });
    expect(capped.triggeredUnlockItemId).toBeNull();
    expect(upgradeFacilitySegment(nearCapSave, "missing" as "teabar", CATALOG).reason).toBe(
      "MISSING_CONFIG",
    );
    expect(unlockOrToggleDecor(nearCapSave, "missing" as "mint_awning", CATALOG).action).toBe(
      "missing",
    );

    const bossVic = applyStageVictoryToSave(nearCapSave, {
      clearedLevel: { ...EIGHT_DISTINCT_LEVEL, isBoss: true },
      stepsUsed: 30,
      revivesUsed: 1,
      maxSlotOccupancy: 7,
    });
    expect(bossVic.starsEarned).toBe(1);
    expect(bossVic.bossGiftGranted).toBe(true);

    expect(() =>
      parseAsciiLevel({
        ...EIGHT_DISTINCT_LEVEL,
        cols: 3,
        rows: 1,
        layers: [["A+9 A A"]],
      }),
    ).toThrow();
    expect(() =>
      parseAsciiLevel({
        ...EIGHT_DISTINCT_LEVEL,
        cols: 3,
        rows: 1,
        layers: [["A A Z"]],
      }),
    ).toThrow();
    expect(() =>
      parseAsciiLevel({
        ...EIGHT_DISTINCT_LEVEL,
        sideStackCount: 2,
        sideStacks: { left: ["A"], right: ["A", "A"] },
      }),
    ).toThrow();
    expect(() =>
      parseAsciiLevel({
        ...EIGHT_DISTINCT_LEVEL,
        sideStacks: { left: ["A"], right: ["A", "A"] },
      }),
    ).toThrow();
  });

  it("verifies v4.0.1 obstacle zIndex/coords, daily task Day-2 reset, passive revenue, PRNG, and daily desk", () => {
    // 1. SeededPRNG remaining methods
    const prng = new SeededPRNG(0);
    expect(prng.getState()).toBe(0x6d2b79f5);
    expect(prng.nextInt(5, 5)).toBe(5);
    expect(() => prng.pick([])).toThrow();
    expect(prng.pick(["milktea"])).toBe("milktea");
    expect(prng.fork(7).getState()).toBeGreaterThan(0);

    // 2. Daily desk determinism & solvability across dates
    expect(hashIsoDateSeed("2026-12-10")).toBe(hashIsoDateSeed("2026-12-10"));
    const d1 = generateDailyDesk("2026-12-11");
    expect(d1.optimalSteps).toBe(72);
    expect(solveLevel(d1.config).solvable).toBe(true);
    expect(solveLevel(buildFallbackDailyConfig("2026-12-11")).solvable).toBe(true);

    // 3. Obstacle coordinates & layer-accurate zIndex above lower board layers
    const obsLevel: AsciiLevelConfig = {
      id: "test-obs-z",
      index: 48,
      chapter: 4,
      stageNumber: 49,
      title: "小鸭打个盹",
      adProtected: false,
      cols: 4,
      rows: 4,
      layers: [
        ["A A A .", "B B B .", ". . . .", ". . . ."],
        [". # .", ". @ .", ". . ."],
        [". . . .", ". . . .", ". . . .", ". . . ."],
        [". Z2 .", ". . .", ". . ."],
      ],
      legend: { A: "cloud_milktea", B: "warm_bento" },
      difficultyBand: { minBotWinRate: 0.2, maxBotWinRate: 0.9 },
    };
    const obsDesk = parseAsciiLevel(obsLevel);
    const duck = obsDesk.obstacles.find((o) => o.kind === "napping_duck");
    const rack = obsDesk.obstacles.find((o) => o.kind === "tray_rack");
    const coaster = obsDesk.obstacles.find((o) => o.kind === "coaster");
    expect(duck).toBeDefined();
    expect(rack).toBeDefined();
    expect(coaster).toBeDefined();
    const maxItemZ = Math.max(...obsDesk.items.map((i) => i.zIndex));
    expect(duck?.zIndex).toBeGreaterThan(maxItemZ);
    expect(duck?.x).toBe(171);

    // 4. Persisted dailyTaskState across reloads & strict Day-2 reset to 0
    let s = createDefaultSaveV4();
    expect(isDailyCheckInClaimable(s, "2026-12-10")).toBe(true);
    expect(isAnyDailyTaskClaimable(s, "2026-12-10")).toBe(false);
    s = recordDailyTaskDelta(s, "2026-12-10", { stagesCleared: 1, triosMatched: 24 });
    expect(isAnyDailyTaskClaimable(s, "2026-12-10")).toBe(true);
    s = claimDailyTask(s, "clear_1_stage", "2026-12-10").nextSave;
    const reloaded = resolveDualSlotLoad(wrapSaveEnvelope(s, 1), "").save;
    expect(resolveDailyTaskState(reloaded, "2026-12-10").triosMatched).toBe(24);
    expect(resolveDailyTaskState(reloaded, "2026-12-11")).toEqual({
      date: "2026-12-11",
      stagesCleared: 0,
      segmentsUpgraded: 0,
      triosMatched: 0,
    });

    // 5. Passive tea-shop counter revenue accrual & claim
    const anchored = ensureShopRevenueAnchor(reloaded, 100_000);
    expect(computeShopCoinsPerMinute(anchored, CATALOG)).toBeGreaterThanOrEqual(6);
    expect(computePendingShopRevenue(anchored, 110_000, CATALOG)).toBeLessThan(15);
    expect(claimShopPassiveRevenue(anchored, 110_000, CATALOG).ok).toBe(false);
    const pendingAfter10Min = computePendingShopRevenue(anchored, 100_000 + 10 * 60_000, CATALOG);
    expect(pendingAfter10Min).toBeGreaterThanOrEqual(60);
    const claimedRev = claimShopPassiveRevenue(anchored, 100_000 + 10 * 60_000, CATALOG);
    expect(claimedRev.ok).toBe(true);
    expect(claimedRev.nextSave.coins).toBe(anchored.coins + pendingAfter10Min);
    expect(computePendingShopRevenue(claimedRev.nextSave, 100_000 + 10 * 60_000, CATALOG)).toBe(0);
  });
});
